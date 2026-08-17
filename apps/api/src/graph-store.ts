import neo4j, { type Driver, type Node, type Relationship } from 'neo4j-driver';
import {
  GraphEdge,
  GraphNode,
  GraphSnapshot,
  NeighborhoodInput,
} from '@orbital/domain';
import {
  eclssEdges,
  eclssNodes,
  epsEdges,
  epsNodes,
  epsSeedGraph,
  filterEpsGraph,
  seedStatements,
  validateEclssGraph,
  validateEpsGraph,
  eclssSeedGraph,
  epsSystemIds,
} from '@orbital/graph-data';
import { ATMOSPHERE_SYSTEM_ID } from '@orbital/impact';

export const EPS_SYSTEM_ID = epsSystemIds.system;
export const APPROVED_SYSTEM_IDS = [ATMOSPHERE_SYSTEM_ID, EPS_SYSTEM_ID] as const;
export type ApprovedSystemId = (typeof APPROVED_SYSTEM_IDS)[number];
export const GRAPH_APPLICABILITY_VALUES = ['current', 'historical', 'configuration-limited', 'all'] as const;
export type GraphApplicability = (typeof GRAPH_APPLICABILITY_VALUES)[number];

export type GraphSystem = GraphNode & { entityType: 'System' };

export type GraphStore = {
  readonly source?: 'neo4j' | 'fixture-fallback';
  getSystems(): Promise<GraphSystem[]>;
  getSystemSnapshot(systemId: string, applicability?: GraphApplicability): Promise<GraphSnapshot>;
  getSubsystem(id: string, systemId?: string, applicability?: GraphApplicability): Promise<GraphSnapshot | null>;
  getNeighborhood(componentId: string, depth: number, systemId?: string, applicability?: GraphApplicability): Promise<GraphSnapshot>;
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
  readonly source = 'neo4j' as const;

  constructor(private readonly driver: Driver, private readonly database: string) {}

  async verifyConnectivity(): Promise<void> {
    await this.driver.verifyConnectivity();
  }

  async getSystems(): Promise<GraphSystem[]> {
    const session = this.driver.session({ database: this.database });
    try {
      const result = await session.run(SYSTEM_DISCOVERY_QUERY, { systemIds: [...APPROVED_SYSTEM_IDS] });
      return result.records
        .map((record) => mapNode(record.get('system') as Node))
        .filter((node): node is GraphSystem => node.entityType === 'System')
        .sort((left, right) => left.id.localeCompare(right.id));
    } finally {
      await session.close();
    }
  }

  async getSystemSnapshot(systemId: string, applicability: GraphApplicability = 'current'): Promise<GraphSnapshot> {
    assertApprovedSystem(systemId);
    assertApplicability(applicability);
    const effectiveApplicability = systemId === ATMOSPHERE_SYSTEM_ID ? 'all' : applicability;
    const nodeIds = systemFixtureNodeIds(systemId);
    const session = this.driver.session({ database: this.database });
    try {
      // This is fixed application Cypher: the system ID is parameterized and the
      // traversal is intentionally unbounded only within the one approved graph
      // component. No user-controlled relationship, label, or depth is accepted.
      const result = await session.run(SYSTEM_SNAPSHOT_QUERY, { systemId, nodeIds, applicability: effectiveApplicability });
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

  async getSubsystem(id: string, systemId?: string, applicability: GraphApplicability = 'all'): Promise<GraphSnapshot | null> {
    if (systemId !== undefined) assertApprovedSystem(systemId);
    assertApplicability(applicability);
    const nodeIds = systemId === undefined ? [...eclssNodes.map((node) => node.id), ...epsNodes.map((node) => node.id)] : systemFixtureNodeIds(systemId);
    const session = this.driver.session({ database: this.database });
    try {
      const rootResult = await session.run(
        systemId === undefined
          ? 'MATCH (n:Entity {id: $id, entityType: "Subsystem"}) RETURN n LIMIT 1'
          : `MATCH (system:Entity {id: $systemId, entityType: "System"}), (n:Entity {id: $id, entityType: "Subsystem"})
             WHERE n.id IN $nodeIds AND ($applicability = "all" OR n.applicability = $applicability)
             RETURN n LIMIT 1`,
        systemId === undefined ? { id } : { id, systemId, nodeIds, applicability },
      );
      if (rootResult.records.length === 0) return null;
      const root = mapNode(rootResult.records[0].get('n') as Node);
      const relationResult = await session.run(
        `MATCH (root:Entity {id: $id, entityType: "Subsystem"})-[r:RELATES_TO]-(neighbor:Entity)
         WHERE neighbor.id IN $nodeIds
           AND ($applicability = "all" OR (neighbor.applicability = $applicability AND root.applicability = $applicability))
         RETURN neighbor, r, startNode(r).id AS source, endNode(r).id AS target`,
        { id, nodeIds, applicability },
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

  async getNeighborhood(componentId: string, depth: number, systemId?: string, applicability: GraphApplicability = 'all'): Promise<GraphSnapshot> {
    const input = NeighborhoodInput.parse({ componentId, depth });
    if (systemId !== undefined) assertApprovedSystem(systemId);
    assertApplicability(applicability);
    const session = this.driver.session({ database: this.database });
    try {
      const rootResult = await session.run(
        systemId === undefined
          ? 'MATCH (n:Entity {id: $id, entityType: "Component"}) RETURN n LIMIT 1'
          : `MATCH (system:Entity {id: $systemId, entityType: "System"}), (n:Entity {id: $id, entityType: "Component"})
             WHERE n.id IN $nodeIds AND ($applicability = "all" OR n.applicability = $applicability)
             RETURN n LIMIT 1`,
        systemId === undefined ? { id: input.componentId } : { id: input.componentId, systemId, nodeIds: systemFixtureNodeIds(systemId), applicability },
      );
      if (rootResult.records.length === 0) return { nodes: [], edges: [] };
      const root = mapNode(rootResult.records[0].get('n') as Node);
      const query = NEIGHBORHOOD_QUERIES[input.depth];
      const result = await session.run(query, { id: input.componentId, nodeIds: systemFixtureNodeIds(systemId ?? inferSystemForNode(input.componentId)), applicability });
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

const SYSTEM_DISCOVERY_QUERY = `
MATCH (system:Entity {entityType: "System"})
WHERE system.id IN $systemIds
RETURN system
ORDER BY system.id`;

const SYSTEM_SNAPSHOT_QUERY = `
MATCH (system:Entity {id: $systemId, entityType: "System"})
MATCH (member:Entity)
WHERE member.id IN $nodeIds
WITH system, collect(DISTINCT member) AS collectedMembers
WITH [system] + [member IN collectedMembers WHERE $applicability = "all" OR member.applicability = $applicability] AS members
UNWIND members AS member
WITH collect(DISTINCT member) AS nodes
UNWIND nodes AS source
UNWIND nodes AS target
OPTIONAL MATCH (source)-[r:RELATES_TO]->(target)
WITH nodes, collect(DISTINCT r) AS relationships
RETURN nodes, [relationship IN relationships WHERE relationship IS NOT NULL] AS relationships`;

function neighborhoodQuery(depth: 1 | 2 | 3): string {
  return `MATCH (root:Entity {id: $id, entityType: "Component"})-[:RELATES_TO*1..${depth}]-(neighbor:Entity)
WHERE neighbor.id IN $nodeIds
WITH root, collect(DISTINCT neighbor) AS neighbors
WITH root, [n IN neighbors WHERE $applicability = "all" OR n.applicability = $applicability] AS filteredNeighbors
WITH filteredNeighbors, [n IN filteredNeighbors | n.id] + [root.id] AS ids
MATCH (source:Entity)-[r:RELATES_TO]-(target:Entity)
WHERE source.id IN ids AND target.id IN ids
RETURN filteredNeighbors AS nodes, collect(DISTINCT r) AS relationships`;
}

export function createNeo4jStore(settings = neo4jSettingsFromEnv()): Neo4jGraphStore {
  const driver = neo4j.driver(settings.uri, neo4j.auth.basic(settings.username, settings.password));
  return new Neo4jGraphStore(driver, settings.database);
}

/** A deterministic local fallback used when Neo4j is not running. */
export class FixtureGraphStore implements GraphStore {
  readonly source = 'fixture-fallback' as const;

  async getSystems(): Promise<GraphSystem[]> {
    return [eclssSeedGraph, epsSeedGraph]
      .flatMap((graph) => graph.nodes)
      .filter((node): node is GraphSystem => node.entityType === 'System')
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((node) => GraphNode.parse(JSON.parse(JSON.stringify(node))) as GraphSystem);
  }

  async getSystemSnapshot(systemId: string, applicability: GraphApplicability = 'current'): Promise<GraphSnapshot> {
    assertApprovedSystem(systemId);
    assertApplicability(applicability);
    if (systemId === ATMOSPHERE_SYSTEM_ID) return cloneSnapshot(eclssSeedGraph);
    return cloneSnapshot(filterEpsGraph({ applicability, graph: epsSeedGraph }));
  }

  async getSubsystem(id: string, systemId?: string, applicability: GraphApplicability = 'all'): Promise<GraphSnapshot | null> {
    assertApplicability(applicability);
    const selectedSystem = systemId ?? inferSystemForNode(id);
    assertApprovedSystem(selectedSystem);
    const graph = selectedSystem === EPS_SYSTEM_ID ? filterEpsGraph({ applicability, graph: epsSeedGraph }) : eclssSeedGraph;
    const sourceNodes = selectedSystem === EPS_SYSTEM_ID ? epsNodes : eclssNodes;
    const root = graph.nodes.find((node) => node.id === id && node.entityType === 'Subsystem');
    if (!root) return null;
    const related = graph.edges.filter((edge) => edge.source === id || edge.target === id);
    const ids = new Set([id, ...related.flatMap((edge) => [edge.source, edge.target])]);
    return GraphSnapshot.parse({
      nodes: sourceNodes.filter((node) => ids.has(node.id) && graph.nodes.some((candidate) => candidate.id === node.id)),
      edges: related,
    });
  }

  async getNeighborhood(componentId: string, depth: number, systemId?: string, applicability: GraphApplicability = 'all'): Promise<GraphSnapshot> {
    const input = NeighborhoodInput.parse({ componentId, depth });
    assertApplicability(applicability);
    const selectedSystem = systemId ?? inferSystemForNode(input.componentId);
    assertApprovedSystem(selectedSystem);
    const graph = selectedSystem === EPS_SYSTEM_ID ? filterEpsGraph({ applicability, graph: epsSeedGraph }) : eclssSeedGraph;
    if (!graph.nodes.some((node) => node.id === input.componentId && node.entityType === 'Component')) {
      return { nodes: [], edges: [] };
    }
    const visited = new Set([input.componentId]);
    let frontier = new Set([input.componentId]);
    for (let step = 0; step < input.depth; step += 1) {
      const next = new Set<string>();
      for (const edge of graph.edges) {
        if (frontier.has(edge.source)) next.add(edge.target);
        if (frontier.has(edge.target)) next.add(edge.source);
      }
      next.forEach((id) => visited.add(id));
      frontier = next;
    }
    return GraphSnapshot.parse({
      nodes: graph.nodes.filter((node) => visited.has(node.id)),
      edges: graph.edges.filter((edge) => visited.has(edge.source) && visited.has(edge.target)),
    });
  }

  async close(): Promise<void> {}
}

function inferSystemForNode(id: string): ApprovedSystemId {
  if (eclssSeedGraph.nodes.some((node) => node.id === id)) return ATMOSPHERE_SYSTEM_ID;
  if (epsSeedGraph.nodes.some((node) => node.id === id)) return EPS_SYSTEM_ID;
  // Preserve the old missing-node behavior (an empty snapshot/null) while
  // keeping all actual traversals system-bounded.
  return ATMOSPHERE_SYSTEM_ID;
}

function cloneSnapshot(snapshot: GraphSnapshot): GraphSnapshot {
  return GraphSnapshot.parse(JSON.parse(JSON.stringify(snapshot)));
}

export async function createResilientGraphStore(): Promise<GraphStore> {
  if (process.env.NEO4J_MODE === 'mock') return new FixtureGraphStore();
  const store = createNeo4jStore();
  try {
    await store.verifyConnectivity();
    // A reachable database with no reviewed EPS root is not a usable Phase 2
    // graph. Treat it like an unavailable seed so explicit Neo4j mode fails
    // clearly while the default mode can use the labeled fixture fallback.
    const systems = await store.getSystems();
    if (!systems.some((system) => system.id === EPS_SYSTEM_ID)) {
      throw new Error(`Neo4j EPS seed unavailable: expected ${EPS_SYSTEM_ID}`);
    }
    return store;
  } catch (error) {
    await store.close();
    if (process.env.NEO4J_MODE === 'neo4j') {
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`Neo4j graph is required but unavailable (connection or seed check failed): ${message}`, { cause: error });
    }
    console.warn('Neo4j unavailable; using fixture fallback graph (source=fixture-fallback). Set NEO4J_MODE=neo4j to require Neo4j.', error);
    return new FixtureGraphStore();
  }
}

export async function seedNeo4j(
  settings = neo4jSettingsFromEnv(),
  reset = false,
  systemId: ApprovedSystemId = ATMOSPHERE_SYSTEM_ID,
): Promise<void> {
  await seedSystemNeo4j(systemId, settings, reset);
}

export async function seedEpsNeo4j(settings = neo4jSettingsFromEnv(), reset = false): Promise<void> {
  await seedSystemNeo4j(EPS_SYSTEM_ID, settings, reset);
}

/** Seed one approved system. Reset is deliberately scoped to that system. */
export async function seedSystemNeo4j(systemId: ApprovedSystemId, settings = neo4jSettingsFromEnv(), reset = false): Promise<void> {
  assertApprovedSystem(systemId);
  const graph = systemId === EPS_SYSTEM_ID ? epsSeedGraph : eclssSeedGraph;
  const quality = systemId === EPS_SYSTEM_ID ? validateEpsGraph(graph) : validateEclssGraph(graph);
  if (!quality.valid) throw new Error(`Refusing to seed invalid ${systemId} graph:\n${quality.errors.join('\n')}`);
  const driver = neo4j.driver(settings.uri, neo4j.auth.basic(settings.username, settings.password));
  const session = driver.session({ database: settings.database });
  try {
    const nodeIds = systemFixtureNodeIds(systemId);
    if (reset) await session.run(RESET_SYSTEM_QUERY, { nodeIds });
    await session.run(seedStatements[0]);
    const seedNodes = systemId === EPS_SYSTEM_ID ? epsNodes : eclssNodes;
    const seedEdges = systemId === EPS_SYSTEM_ID ? epsEdges : eclssEdges;
    await session.run(seedStatements[1], { nodes: seedNodes.map(serializeNode) });
    await session.run(seedStatements[2], { edges: seedEdges.map(serializeEdge) });
    const nodeCounts = (await session.run(SYSTEM_NODE_COUNTS_QUERY, { nodeIds })).records[0];
    const edgeCounts = (await session.run(SYSTEM_EDGE_COUNTS_QUERY, { nodeIds })).records[0];
    const nodes = toNumber(nodeCounts?.get('nodes'));
    const evidencedNodes = toNumber(nodeCounts?.get('evidencedNodes'));
    const edges = toNumber(edgeCounts?.get('edges'));
    const evidencedEdges = toNumber(edgeCounts?.get('evidencedEdges'));
    const exact = reset;
    const expected = quality.counts;
    if ((exact ? nodes !== expected.nodes : nodes < expected.nodes) || (exact ? edges !== expected.edges : edges < expected.edges) || evidencedNodes < expected.nodes || evidencedEdges < expected.edges) {
      throw new Error(`${systemId} Neo4j seed verification failed (nodes ${nodes}/${expected.nodes}, edges ${edges}/${expected.edges}, evidenced nodes ${evidencedNodes}, evidenced edges ${evidencedEdges})`);
    }
  } finally {
    await session.close();
    await driver.close();
  }
}

const RESET_SYSTEM_QUERY = `
MATCH (member:Entity)
WHERE member.id IN $nodeIds
DETACH DELETE member`;

const SYSTEM_NODE_COUNTS_QUERY = `
MATCH (member:Entity)
WHERE member.id IN $nodeIds
RETURN count(DISTINCT member) AS nodes, count(CASE WHEN member.evidence IS NOT NULL THEN 1 END) AS evidencedNodes`;

const SYSTEM_EDGE_COUNTS_QUERY = `
MATCH (source:Entity), (target:Entity)
WHERE source.id IN $nodeIds AND target.id IN $nodeIds
OPTIONAL MATCH (source)-[r:RELATES_TO]->(target)
RETURN count(DISTINCT r) AS edges, count(DISTINCT CASE WHEN r.evidence IS NOT NULL THEN r END) AS evidencedEdges`;

function assertApprovedSystem(systemId: string): asserts systemId is ApprovedSystemId {
  if (!(APPROVED_SYSTEM_IDS as readonly string[]).includes(systemId)) throw new Error(`Unknown graph system: ${systemId}`);
}

function systemFixtureNodeIds(systemId: ApprovedSystemId): string[] {
  return (systemId === EPS_SYSTEM_ID ? epsNodes : eclssNodes).map((node) => node.id);
}

export function assertApplicability(value: string): asserts value is GraphApplicability {
  if (!(GRAPH_APPLICABILITY_VALUES as readonly string[]).includes(value)) {
    throw new Error(`Invalid graph applicability: ${value}`);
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
    properties: serializeProperties(edge.properties),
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
