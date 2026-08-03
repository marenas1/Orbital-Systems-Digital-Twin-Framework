import { strict as assert } from 'node:assert';
import { createYoga } from 'graphql-yoga';
import { FixtureGraphStore } from './graph-store.js';
import type { GraphSnapshot } from '@orbital/domain';
import { createApiSchema } from './graphql.js';
import { eclssSeedGraph } from '@orbital/graph-data';

const yoga = createYoga({ schema: createApiSchema(new FixtureGraphStore()) });

/** A Neo4j-shaped parity double: same validated records, storage order reversed. */
class Neo4jShapedStore extends FixtureGraphStore {
  override async getSystemSnapshot(systemId: string): Promise<GraphSnapshot> {
    const snapshot = await super.getSystemSnapshot(systemId);
    return { nodes: [...snapshot.nodes].reverse(), edges: [...snapshot.edges].reverse() };
  }
}

const health = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ health }' }),
});
assert.deepEqual((await health.json()) as unknown, { data: { health: 'ok' } });

const neighborhood = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `query ($id: ID!, $depth: Int!) {
      componentNeighborhood(componentId: $id, depth: $depth) { nodes { id } edges { id relationship } }
    }`,
    variables: { id: 'component-oxygen-generation-assembly', depth: 1 },
  }),
});
const neighborhoodPayload = (await neighborhood.json()) as { data?: { componentNeighborhood: { nodes: { id: string }[] } } };
assert.ok(neighborhoodPayload.data?.componentNeighborhood.nodes.some((node) => node.id === 'component-oxygen-generation-assembly'));

const invalidDepth = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: '{ componentNeighborhood(componentId: "component-oxygen-generation-assembly", depth: 4) { nodes { id } } }',
  }),
});
assert.ok(((await invalidDepth.json()) as { errors?: unknown[] }).errors?.length);

const missingSubsystem = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ subsystem(id: "missing") { nodes { id } } }' }),
});
assert.deepEqual((await missingSubsystem.json()) as unknown, { data: { subsystem: null } });

const simulationState = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `query ($systemId: ID!) {
      simulationState(systemId: $systemId) {
        status simulationTimeSeconds source isSimulated activeScenarioId
        samples { channelId value unit simulationTimeSeconds source isSimulated status }
        alerts { id severity thresholdBasis source }
        evaluations { requirementId state supportingChannelIds source }
      }
    }`,
    variables: { systemId: 'system-atmosphere' },
  }),
});
const simulationPayload = (await simulationState.json()) as { data?: { simulationState: { samples: { source: string; isSimulated: boolean }[]; alerts: unknown[] } }; errors?: unknown[] };
assert.equal(simulationPayload.errors, undefined);
assert.equal(simulationPayload.data?.simulationState.samples.length, 15);
assert.ok(simulationPayload.data?.simulationState.samples.every((sample) => sample.source === 'simulation' && sample.isSimulated));

const activated = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `mutation { activateFailureScenario(systemId: "system-atmosphere", scenarioId: "scenario-rapid-depressurization") {
      activeScenarioId simulationTimeSeconds samples { channelId status } alerts { channelId severity source thresholdBasis } evaluations { requirementId state source }
    } }`,
  }),
});
const activatedPayload = (await activated.json()) as { data?: { activateFailureScenario: { activeScenarioId: string; alerts: { channelId: string; severity: string; source: string }[] } }; errors?: unknown[] };
assert.equal(activatedPayload.errors, undefined);
assert.equal(activatedPayload.data?.activateFailureScenario.activeScenarioId, 'scenario-rapid-depressurization');
assert.ok(activatedPayload.data?.activateFailureScenario.alerts.some((alert) => alert.channelId === 'telemetry-pressure-change-rate' && alert.severity === 'critical' && alert.source === 'simulation'));

const advancedSimulation = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: `mutation { advanceSimulation(systemId: "system-atmosphere", steps: 1) { simulationTimeSeconds samples { channelId value } } }` }),
});
const advancedPayload = (await advancedSimulation.json()) as { data?: { advanceSimulation: { simulationTimeSeconds: number } }; errors?: unknown[] };
assert.equal(advancedPayload.errors, undefined);
assert.equal(advancedPayload.data?.advanceSimulation.simulationTimeSeconds, 60);

const invalidSimulation = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: `mutation { advanceSimulation(systemId: "system-atmosphere", steps: 61) { simulationTimeSeconds } }` }),
});
assert.ok(((await invalidSimulation.json()) as { errors?: unknown[] }).errors?.length);

const unknownScenario = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: `mutation { activateFailureScenario(systemId: "system-atmosphere", scenarioId: "scenario-missing") { activeScenarioId } }` }),
});
assert.ok(((await unknownScenario.json()) as { errors?: unknown[] }).errors?.length);

const unknownSystem = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: `query { simulationState(systemId: "system-propulsion") { status } }` }),
});
assert.ok(((await unknownSystem.json()) as { errors?: unknown[] }).errors?.length);

const systemSnapshot = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ systemSnapshot(systemId: "system-atmosphere") { nodes { id } edges { id source target relationship } } }' }),
});
const snapshotPayload = (await systemSnapshot.json()) as { data?: { systemSnapshot: { nodes: { id: string }[]; edges: { relationship: string }[] } }; errors?: unknown[] };
assert.equal(snapshotPayload.errors, undefined);
assert.equal(snapshotPayload.data?.systemSnapshot.nodes.length, eclssSeedGraph.nodes.length);
assert.equal(snapshotPayload.data?.systemSnapshot.edges.length, eclssSeedGraph.edges.length);

const documentedImpact = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `query ($input: ImpactAnalysisInput!) { impactAnalysis(input: $input) {
      systemId mode scenarioId basis source isSimulated truncated
      root { id entityType role isScenarioAffected }
      paths { id nodeIds edgeIds relationships depth terminalNodeId terminalEntityType isScenarioAffected basis }
      affectedNodes { id entityType pathDepth role isScenarioAffected }
      affectedResourceIds affectedRequirementIds affectedTelemetryChannelIds
      summary { componentCount resourceCount requirementCount telemetryCount criticalCount maxDepthReached }
      explanation
    } }`,
    variables: { input: { systemId: 'system-atmosphere', rootId: 'component-oxygen-generation-assembly', mode: 'documented-graph', maxDepth: 3, maxPaths: 100 } },
  }),
});
const documentedPayload = (await documentedImpact.json()) as { data?: { impactAnalysis: { source: string; isSimulated: boolean; affectedResourceIds: string[]; affectedRequirementIds: string[]; paths: { id: string; nodeIds: string[]; edgeIds: string[]; relationships: string[] }[] } }; errors?: unknown[] };
assert.equal(documentedPayload.errors, undefined);
assert.equal(documentedPayload.data?.impactAnalysis.source, 'graph');
assert.equal(documentedPayload.data?.impactAnalysis.isSimulated, false);
assert.ok(documentedPayload.data?.impactAnalysis.affectedResourceIds.includes('resource-oxygen'));
assert.ok(documentedPayload.data?.impactAnalysis.affectedRequirementIds.includes('requirement-atmosphere-oxygen-partial-pressure'));
assert.ok(documentedPayload.data?.impactAnalysis.paths.every((path) => path.relationships.every((relationship) => ['SUPPLIES', 'CONNECTS_TO', 'DEPENDS_ON', 'HAS_REQUIREMENT', 'HAS_TELEMETRY'].includes(relationship))));

const neo4jShapedYoga = createYoga({ schema: createApiSchema(new Neo4jShapedStore()) });
const neo4jShapedImpact = await neo4jShapedYoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `query ($input: ImpactAnalysisInput!) { impactAnalysis(input: $input) { source isSimulated paths { id nodeIds edgeIds } affectedResourceIds affectedRequirementIds } }`,
    variables: { input: { systemId: 'system-atmosphere', rootId: 'component-oxygen-generation-assembly', mode: 'documented-graph', maxDepth: 3, maxPaths: 100 } },
  }),
});
const neo4jShapedPayload = (await neo4jShapedImpact.json()) as { data?: { impactAnalysis: unknown }; errors?: unknown[] };
assert.equal(neo4jShapedPayload.errors, undefined);
assert.deepEqual(neo4jShapedPayload.data?.impactAnalysis, {
  source: documentedPayload.data?.impactAnalysis.source,
  isSimulated: documentedPayload.data?.impactAnalysis.isSimulated,
  paths: documentedPayload.data?.impactAnalysis.paths.map((path) => ({ id: path.id, nodeIds: path.nodeIds, edgeIds: path.edgeIds })),
  affectedResourceIds: documentedPayload.data?.impactAnalysis.affectedResourceIds,
  affectedRequirementIds: documentedPayload.data?.impactAnalysis.affectedRequirementIds,
});

const inactiveScenarioImpact = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `query ($input: ImpactAnalysisInput!) { impactAnalysis(input: $input) { mode source isSimulated } }`,
    variables: { input: { systemId: 'system-atmosphere', rootId: 'component-oxygen-generation-assembly', mode: 'scenario-simulation', scenarioId: 'scenario-oga-shutdown' } },
  }),
});
assert.ok(((await inactiveScenarioImpact.json()) as { errors?: unknown[] }).errors?.length);

const activateForImpact = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: `mutation { activateFailureScenario(systemId: "system-atmosphere", scenarioId: "scenario-oga-shutdown") { activeScenarioId } }` }),
});
assert.equal(((await activateForImpact.json()) as { data?: { activateFailureScenario: { activeScenarioId: string } } }).data?.activateFailureScenario.activeScenarioId, 'scenario-oga-shutdown');
const scenarioImpact = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `query ($input: ImpactAnalysisInput!) { impactAnalysis(input: $input) { mode basis source isSimulated scenarioId paths { isScenarioAffected } affectedNodes { id isScenarioAffected } } }`,
    variables: { input: { systemId: 'system-atmosphere', rootId: 'failure-oga-shutdown', mode: 'scenario-simulation', scenarioId: 'scenario-oga-shutdown', maxDepth: 3, maxPaths: 100 } },
  }),
});
const scenarioPayload = (await scenarioImpact.json()) as { data?: { impactAnalysis: { mode: string; basis: string; source: string; isSimulated: boolean; scenarioId: string; paths: { isScenarioAffected: boolean }[] } }; errors?: unknown[] };
assert.equal(scenarioPayload.errors, undefined);
assert.equal(scenarioPayload.data?.impactAnalysis.mode, 'scenario-simulation');
assert.equal(scenarioPayload.data?.impactAnalysis.basis, 'scenario-simulation');
assert.equal(scenarioPayload.data?.impactAnalysis.source, 'simulation');
assert.equal(scenarioPayload.data?.impactAnalysis.isSimulated, true);
assert.equal(scenarioPayload.data?.impactAnalysis.scenarioId, 'scenario-oga-shutdown');
assert.ok(scenarioPayload.data?.impactAnalysis.paths.some((path) => path.isScenarioAffected));
