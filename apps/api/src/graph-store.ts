import neo4j, { type Driver, type Node, type Relationship } from 'neo4j-driver';
import {
  GraphEdge,
  GraphNode,
  GraphSnapshot,
  NeighborhoodInput,
} from '@orbital/domain';
import { eclssEdges, eclssNodes, resetStatements, seedStatements, validateEclssGraph, eclssSeedGraph, verificationStatements } from '@orbital/graph-data';
import { ATMOSPHERE_SYSTEM_ID } from '@orbital/impact';

export type GraphStore = {
  getSystemSnapshot(systemId: string): Promise<GraphSnapshot>;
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

  async getSystemSnapshot(systemId: string): Promise<GraphSnapshot> {
    if (systemId !== ATMOSPHERE_SYSTEM_ID) throw new Error(`Unknown graph system: ${systemId}`);
    const session = this.driver.session({ database: this.database });
    try {
      // This is fixed application Cypher: the system ID is parameterized and the
      // traversal is intentionally unbounded only within the one approved graph
      // component. No user-controlled relationship, label, or depth is accepted.
      const result = await session.run(SYSTEM_SNAPSHOT_QUERY, { systemId });
      const record = result.records[0];
      if (!record) return { nodes: [], edges: [] };
      const nodes = ((record.get('nodes') as Node[]) ?? []).map(mapNode);
      const relationships = ((record.get('relationships') as Relationship[]) ?? []).map((relationship) =>
        mapRelationship(
          relationship,
          String((relationship as Relationship & { startNodeElementId?: string }).startNodeElementId ?? ''),
          String((relationship as Relationship & { endNodeElementId?: string }).endNodeElementId ?? ''),
        ),
      );
      return GraphSnapshot.parse({ nodes: dedupeNodes(nodes), edges: dedupeEdges(relationships) });
    } finally {
      await session.close();
    }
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

const SYSTEM_SNAPSHOT_QUERY = `
MATCH (system:Entity {id: $systemId, entityType: "System"})
MATCH path = (system)-[:RELATES_TO*0..100]-(member:Entity)
WITH system, collect(DISTINCT member) AS collectedMembers
WITH [system] + collectedMembers AS members
UNWIND members AS member
WITH collect(DISTINCT member) AS nodes
UNWIND nodes AS source
UNWIND nodes AS target
OPTIONAL MATCH (source)-[r:RELATES_TO]->(target)
WITH nodes, collect(DISTINCT r) AS relationships
RETURN nodes, [relationship IN relationships WHERE relationship IS NOT NULL] AS relationships`;

function neighborhoodQuery(depth: 1 | 2 | 3): string {
  return `MATCH (root:Entity {id: $id, entityType: "Component"})-[:RELATES_TO*1..${depth}]-(neighbor:Entity)
WITH root, collect(DISTINCT neighbor) AS neighbors
WITH neighbors, [n IN neighbors | n.id] + [root.id] AS ids
MATCH (source:Entity)-[r:RELATES_TO]-(target:Entity)
WHERE source.id IN ids AND target.id IN ids
RETURN neighbors AS nodes, collect(DISTINCT r) AS relationships`;
}

export function createNeo4jStore(settings = neo4jSettingsFromEnv()): Neo4jGraphStore {
  const driver = neo4j.driver(settings.uri, neo4j.auth.basic(settings.username, settings.password));
  return new Neo4jGraphStore(driver, settings.database);
}

/** A deterministic local fallback used when Neo4j is not running. */
export class FixtureGraphStore implements GraphStore {
  async getSystemSnapshot(systemId: string): Promise<GraphSnapshot> {
    if (systemId !== ATMOSPHERE_SYSTEM_ID) throw new Error(`Unknown graph system: ${systemId}`);
    return cloneSnapshot(eclssSeedGraph);
  }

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

function cloneSnapshot(snapshot: GraphSnapshot): GraphSnapshot {
  return GraphSnapshot.parse(JSON.parse(JSON.stringify(snapshot)));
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
  const quality = validateEclssGraph(eclssSeedGraph);
  if (!quality.valid) throw new Error(`Refusing to seed invalid Atmosphere System graph:\n${quality.errors.join('\n')}`);
  const driver = neo4j.driver(settings.uri, neo4j.auth.basic(settings.username, settings.password));
  const session = driver.session({ database: settings.database });
  try {
    if (reset) await session.run(resetStatements[0]);
    await session.run(seedStatements[0]);
    await session.run(seedStatements[1], { nodes: eclssNodes.map(serializeNode) });
    await session.run(seedStatements[2], { edges: eclssEdges.map(serializeEdge) });
    const nodeCounts = (await session.run(verificationStatements.nodeCounts)).records[0];
    const edgeCounts = (await session.run(verificationStatements.edgeCounts)).records[0];
    const nodes = toNumber(nodeCounts?.get('nodes'));
    const evidencedNodes = toNumber(nodeCounts?.get('evidencedNodes'));
    const edges = toNumber(edgeCounts?.get('edges'));
    const evidencedEdges = toNumber(edgeCounts?.get('evidencedEdges'));
    const exact = reset;
    const expected = quality.counts;
    if ((exact ? nodes !== expected.nodes : nodes < expected.nodes) || (exact ? edges !== expected.edges : edges < expected.edges) || evidencedNodes < expected.nodes || evidencedEdges < expected.edges) {
      throw new Error(`Neo4j seed verification failed (nodes ${nodes}/${expected.nodes}, edges ${edges}/${expected.edges}, evidenced nodes ${evidencedNodes}, evidenced edges ${evidencedEdges})`);
    }
  } finally {
    await session.close();
    await driver.close();
  }
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (value && typeof (value as { toNumber?: unknown }).toNumber === 'function') return (value as { toNumber: () => number }).toNumber();
  return Number(value ?? 0);
}

function serializeNode(node: GraphNode): Record<string, unknown> {
  return {
    id: node.id,
    name: node.name,
    entityType: node.entityType,
    properties: serializeProperties(node.properties),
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
    direction: edge.direction,
    rationale: edge.rationale ?? null,
    assumptions: edge.assumptions,
  };
}

function mapNode(node: Node): GraphNode {
  const properties = restoreProperties(node.properties as Record<string, unknown>);
  return GraphNode.parse({
    id: String(properties.id ?? node.elementId),
    name: String(properties.name ?? properties.id ?? node.elementId),
    label: String(properties.entityType ?? node.labels[0] ?? 'Entity'),
    entityType: String(properties.entityType ?? node.labels[0] ?? 'Component'),
    evidence: parseEvidence(properties.evidence),
    properties,
  });
}

/** Neo4j node properties cannot contain nested maps. Preserve those values as
 * JSON strings at the storage boundary and restore them for the shared API
 * contract (currently nominal telemetry ranges are the nested value). */
function serializeProperties(properties: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(properties)
      .filter(([, value]) => value !== undefined)
      .map(([key, value]) => [key, value && typeof value === 'object' && !Array.isArray(value) ? JSON.stringify(value) : value]),
  );
}

function restoreProperties(properties: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(properties).map(([key, value]) => {
      if (typeof value !== 'string' || (!value.startsWith('{') && !value.startsWith('['))) return [key, value];
      try {
        return [key, JSON.parse(value)];
      } catch {
        return [key, value];
      }
    }),
  );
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
    direction: properties.direction === 'undirected' ? 'undirected' : 'directed',
    rationale: typeof properties.rationale === 'string' ? properties.rationale : undefined,
    assumptions: Array.isArray(properties.assumptions) ? properties.assumptions : [],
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
