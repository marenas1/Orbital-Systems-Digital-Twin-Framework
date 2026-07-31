import type { GraphEdge, GraphNode, EvidenceRecord } from '@orbital/domain';
import { GraphEdge as GraphEdgeSchema, GraphNode as GraphNodeSchema } from '@orbital/domain';

const designEvidence: EvidenceRecord = {
  id: 'ev-eclss-design',
  title: 'ECLSS functional design reference',
  kind: 'document',
  level: 'high',
  source: 'Orbital Twin bootstrap fixture',
  locator: 'eclss/design/overview',
};

const telemetryEvidence: EvidenceRecord = {
  id: 'ev-eclss-telemetry',
  title: 'Nominal telemetry channel definition',
  kind: 'telemetry',
  level: 'medium',
  source: 'Orbital Twin bootstrap fixture',
  locator: 'eclss/telemetry/cabin-o2',
};

export const eclssNodes: GraphNode[] = [
  {
    id: 'system-iss',
    label: 'System',
    name: 'International Space Station',
    entityType: 'System',
    evidence: [designEvidence],
    properties: { registryId: 'ISS' },
  },
  {
    id: 'subsystem-eclss',
    label: 'Subsystem',
    name: 'Environmental Control and Life Support System',
    entityType: 'Subsystem',
    evidence: [designEvidence],
    properties: { systemId: 'system-iss' },
  },
  {
    id: 'component-water-recovery',
    label: 'Component',
    name: 'Water Recovery Assembly',
    entityType: 'Component',
    evidence: [designEvidence],
    properties: { subsystemId: 'subsystem-eclss', partNumber: 'WRS-01' },
  },
  {
    id: 'component-oxygen-generator',
    label: 'Component',
    name: 'Oxygen Generation Assembly',
    entityType: 'Component',
    evidence: [designEvidence],
    properties: { subsystemId: 'subsystem-eclss', partNumber: 'OGA-01' },
  },
  {
    id: 'resource-water',
    label: 'Resource',
    name: 'Potable Water',
    entityType: 'Resource',
    evidence: [designEvidence],
    properties: { unit: 'L', resourceType: 'consumable' },
  },
  {
    id: 'resource-oxygen',
    label: 'Resource',
    name: 'Cabin Oxygen',
    entityType: 'Resource',
    evidence: [designEvidence],
    properties: { unit: 'kPa', resourceType: 'environmental' },
  },
  {
    id: 'telemetry-cabin-o2',
    label: 'TelemetryChannel',
    name: 'Cabin O₂ Partial Pressure',
    entityType: 'TelemetryChannel',
    evidence: [telemetryEvidence],
    properties: { metric: 'cabin_o2_partial_pressure', unit: 'kPa', nominalMin: 19, nominalMax: 23 },
  },
  {
    id: 'failure-oga-shutdown',
    label: 'FailureScenario',
    name: 'Oxygen generator shutdown',
    entityType: 'FailureScenario',
    evidence: [designEvidence],
    properties: { trigger: 'electrolysis stack fault', effects: ['oxygen production unavailable'] },
  },
];

export const eclssEdges: GraphEdge[] = [
  edge('edge-iss-eclss', 'system-iss', 'subsystem-eclss', 'CONTAINS'),
  edge('edge-eclss-wrs', 'subsystem-eclss', 'component-water-recovery', 'CONTAINS'),
  edge('edge-eclss-oga', 'subsystem-eclss', 'component-oxygen-generator', 'CONTAINS'),
  edge('edge-wrs-water', 'component-water-recovery', 'resource-water', 'SUPPLIES'),
  edge('edge-oga-o2', 'component-oxygen-generator', 'resource-oxygen', 'SUPPLIES'),
  edge('edge-o2-telemetry', 'telemetry-cabin-o2', 'resource-oxygen', 'MONITORS'),
  edge('edge-oga-failure', 'component-oxygen-generator', 'failure-oga-shutdown', 'HAS_FAILURE_MODE'),
];

function edge(id: string, source: string, target: string, relationship: GraphEdge['relationship']): GraphEdge {
  return GraphEdgeSchema.parse({
    id,
    source,
    target,
    relationship,
    label: relationship.replace(/_/g, ' '),
    evidence: [designEvidence],
    properties: {},
  });
}

export const eclssSeedGraph = {
  nodes: eclssNodes.map((node) => GraphNodeSchema.parse(node)),
  edges: eclssEdges,
};

/** Cypher is fixed application code; values are always supplied as parameters. */
export const seedStatements = [
  'CREATE CONSTRAINT entity_id IF NOT EXISTS FOR (n:Entity) REQUIRE n.id IS UNIQUE',
  'UNWIND $nodes AS item MERGE (n:Entity {id: item.id}) SET n += item.properties, n.name = item.name, n.entityType = item.entityType, n.evidence = item.evidence',
  'UNWIND $edges AS item MATCH (source:Entity {id: item.source}), (target:Entity {id: item.target}) MERGE (source)-[r:RELATES_TO {id: item.id}]->(target) SET r.source = item.source, r.target = item.target, r.relationship = item.relationship, r.label = item.label, r.evidence = item.evidence',
];

export const resetStatements = [
  'MATCH (n:Entity) DETACH DELETE n',
];
