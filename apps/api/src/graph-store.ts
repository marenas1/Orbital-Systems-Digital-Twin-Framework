import neo4j, { type Driver, type Node, type Relationship } from 'neo4j-driver';
import {
  GraphEdge,
  GraphNode,
  GraphSnapshot,
  NeighborhoodInput,
} from '@orbital/domain';
import { eclssEdges, eclssNodes, resetStatements, seedStatements } from '@orbital/graph-data';

export type GraphStore = {
  getSubsystem(id: string): Promise<GraphSnapshot | null>;
  getNeighborhood(componentId: string, depth: number): Promise<GraphSnapshot>;
  close(): Promise<void>;
};

export type Neo4jSettings = {
  uri: string;
  username: string;
  password: string;
  database: string;
};

export function neo4jSettingsFromEnv(env: NodeJS.ProcessEnv = process.env): Neo4jSettings {
  return {
    uri: env.NEO4J_URI ?? 'bolt://localhost:7687',
    username: env.NEO4J_USER ?? 'neo4j',
    password: env.NEO4J_PASSWORD ?? 'password',
    database: env.NEO4J_DATABASE ?? 'neo4j',
  };
}

export class Neo4jGraphStore implements GraphStore {
  constructor(private readonly driver: Driver, private readonly database: string) {}

  async verifyConnectivity(): Promise<void> {
    await this.driver.verifyConnectivity();
  }

  async getSubsystem(id: string): Promise<GraphSnapshot | null> {
    const session = this.driver.session({ database: this.database });
    try {
      const rootResult = await session.run(
        'MATCH (n:Entity {id: $id, entityType: "Subsystem"}) RETURN n LIMIT 1',
        { id },
      );
      if (rootResult.records.length === 0) return null;
      const root = mapNode(rootResult.records[0].get('n') as Node);
      const relationResult = await session.run(
        'MATCH (root:Entity {id: $id, entityType: "Subsystem"})-[r:RELATES_TO]-(neighbor:Entity) RETURN neighbor, r, startNode(r).id AS source, endNode(r).id AS target',
        { id },
      );
      const nodes = [root];
      const edges: GraphEdge[] = [];
      for (const record of relationResult.records) {
        nodes.push(mapNode(record.get('neighbor') as Node));
        edges.push(mapRelationship(record.get('r') as Relationship, String(record.get('source')), String(record.get('target'))));
      }
      return GraphSnapshot.parse({ nodes: dedupeNodes(nodes), edges: dedupeEdges(edges) });
    } finally {
      await session.close();
    }
  }

  async getNeighborhood(componentId: string, depth: number): Promise<GraphSnapshot> {
    const input = NeighborhoodInput.parse({ componentId, depth });
    const session = this.driver.session({ database: this.database });
    try {
      const rootResult = await session.run(
        'MATCH (n:Entity {id: $id, entityType: "Component"}) RETURN n LIMIT 1',
        { id: input.componentId },
      );
      if (rootResult.records.length === 0) return { nodes: [], edges: [] };
      const root = mapNode(rootResult.records[0].get('n') as Node);
      const query = NEIGHBORHOOD_QUERIES[input.depth];
      const result = await session.run(query, { id: input.componentId });
      const nodes = [root];
      const edges: GraphEdge[] = [];
      for (const record of result.records) {
        const foundNodes = (record.get('nodes') as Node[]) ?? [];
        nodes.push(...foundNodes.map(mapNode));
        const relationships = (record.get('relationships') as Relationship[]) ?? [];
        edges.push(
          ...relationships.map((relationship) =>
            mapRelationship(
              relationship,
              String((relationship as Relationship & { startNodeElementId?: string }).startNodeElementId ?? ''),
              String((relationship as Relationship & { endNodeElementId?: string }).endNodeElementId ?? ''),
            ),
          ),
        );
      }
      return GraphSnapshot.parse({ nodes: dedupeNodes(nodes), edges: dedupeEdges(edges) });
    } finally {
      await session.close();
    }
  }

  async close(): Promise<void> {
    await this.driver.close();
  }
}

const NEIGHBORHOOD_QUERIES: Record<number, string> = {
  1: neighborhoodQuery(1),
  2: neighborhoodQuery(2),
  3: neighborhoodQuery(3),
};

function neighborhoodQuery(depth: 1 | 2 | 3): string {
  return `MATCH (root:Entity {id: $id, entityType: "Component"})-[relationships:RELATES_TO*1..${depth}]-(neighbor:Entity)
WITH collect(DISTINCT neighbor) AS nodes, collect(DISTINCT relationships) AS relationshipPaths
UNWIND relationshipPaths AS relationshipPath
UNWIND relationshipPath AS relationship
RETURN nodes, collect(DISTINCT relationship) AS relationships`;
}

export function createNeo4jStore(settings = neo4jSettingsFromEnv()): Neo4jGraphStore {
  const driver = neo4j.driver(settings.uri, neo4j.auth.basic(settings.username, settings.password));
  return new Neo4jGraphStore(driver, settings.database);
}

/** A deterministic local fallback used when Neo4j is not running. */
export class FixtureGraphStore implements GraphStore {
  async getSubsystem(id: string): Promise<GraphSnapshot | null> {
    const root = eclssNodes.find((node) => node.id === id && node.entityType === 'Subsystem');
    if (!root) return null;
    const related = eclssEdges.filter((edge) => edge.source === id || edge.target === id);
    const ids = new Set([id, ...related.flatMap((edge) => [edge.source, edge.target])]);
    return GraphSnapshot.parse({
      nodes: eclssNodes.filter((node) => ids.has(node.id)),
      edges: related,
    });
  }

  async getNeighborhood(componentId: string, depth: number): Promise<GraphSnapshot> {
    const input = NeighborhoodInput.parse({ componentId, depth });
    if (!eclssNodes.some((node) => node.id === input.componentId && node.entityType === 'Component')) {
      return { nodes: [], edges: [] };
    }
    const visited = new Set([input.componentId]);
    let frontier = new Set([input.componentId]);
    for (let step = 0; step < input.depth; step += 1) {
      const next = new Set<string>();
      for (const edge of eclssEdges) {
        if (frontier.has(edge.source)) next.add(edge.target);
        if (frontier.has(edge.target)) next.add(edge.source);
      }
      next.forEach((id) => visited.add(id));
      frontier = next;
    }
    return GraphSnapshot.parse({
      nodes: eclssNodes.filter((node) => visited.has(node.id)),
      edges: eclssEdges.filter((edge) => visited.has(edge.source) && visited.has(edge.target)),
    });
  }

  async close(): Promise<void> {}
}

export async function createResilientGraphStore(): Promise<GraphStore> {
  if (process.env.NEO4J_MODE === 'mock') return new FixtureGraphStore();
  const store = createNeo4jStore();
  try {
    await store.verifyConnectivity();
    return store;
  } catch (error) {
    await store.close();
    if (process.env.NEO4J_MODE === 'neo4j') throw error;
    console.warn('Neo4j unavailable; using fixture graph. Set NEO4J_MODE=neo4j to require Neo4j.', error);
    return new FixtureGraphStore();
  }
}

export async function seedNeo4j(settings = neo4jSettingsFromEnv(), reset = false): Promise<void> {
  const driver = neo4j.driver(settings.uri, neo4j.auth.basic(settings.username, settings.password));
  const session = driver.session({ database: settings.database });
  try {
    if (reset) await session.run(resetStatements[0]);
    await session.run(seedStatements[0]);
    await session.run(seedStatements[1], { nodes: eclssNodes.map(serializeNode) });
    await session.run(seedStatements[2], { edges: eclssEdges.map(serializeEdge) });
  } finally {
    await session.close();
    await driver.close();
  }
}

function serializeNode(node: GraphNode): Record<string, unknown> {
  return {
    id: node.id,
    name: node.name,
    entityType: node.entityType,
    properties: node.properties,
    evidence: JSON.stringify(node.evidence),
  };
}

function serializeEdge(edge: GraphEdge): Record<string, unknown> {
  return {
    id: edge.id,
    source: edge.source,
    target: edge.target,
    relationship: edge.relationship,
    label: edge.label,
    evidence: JSON.stringify(edge.evidence),
  };
}

function mapNode(node: Node): GraphNode {
  const properties = node.properties as Record<string, unknown>;
  return GraphNode.parse({
    id: String(properties.id ?? node.elementId),
    name: String(properties.name ?? properties.id ?? node.elementId),
    label: String(properties.entityType ?? node.labels[0] ?? 'Entity'),
    entityType: String(properties.entityType ?? node.labels[0] ?? 'Component'),
    evidence: parseEvidence(properties.evidence),
    properties,
  });
}

function mapRelationship(relationship: Relationship, source: string, target: string): GraphEdge {
  const properties = relationship.properties as Record<string, unknown>;
  const relationshipType = String(properties.relationship ?? 'CONNECTS_TO');
  return GraphEdge.parse({
    id: String(properties.id ?? relationship.elementId),
    source: String(properties.source ?? source),
    target: String(properties.target ?? target),
    relationship: relationshipType,
    label: String(properties.label ?? relationshipType.replace(/_/g, ' ')),
    evidence: parseEvidence(properties.evidence),
    properties,
  });
}

function parseEvidence(value: unknown) {
  if (typeof value !== 'string') return [];
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
}

function dedupeNodes(nodes: GraphNode[]): GraphNode[] {
  return [...new Map(nodes.map((node) => [node.id, node])).values()];
}

function dedupeEdges(edges: GraphEdge[]): GraphEdge[] {
  return [...new Map(edges.map((edge) => [edge.id, edge])).values()];
}
