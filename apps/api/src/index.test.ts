import { strict as assert } from 'node:assert';
import { createYoga } from 'graphql-yoga';
import { FixtureGraphStore } from './graph-store.js';
import type { GraphSnapshot } from '@orbital/domain';
import { createApiSchema } from './graphql.js';
import { eclssSeedGraph, epsSeedGraph } from '@orbital/graph-data';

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

const systems = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ systems { id name source truthClass applicability } }' }),
});
const systemsPayload = (await systems.json()) as { data?: { systems: { id: string; source: string; truthClass: string }[] }; errors?: unknown[] };
assert.equal(systemsPayload.errors, undefined);
assert.deepEqual(systemsPayload.data?.systems.map((system) => system.id), ['system-atmosphere', 'system-electrical-power']);
assert.ok(systemsPayload.data?.systems.every((system) => system.source && system.truthClass));

const epsSnapshot = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: '{ systemSnapshot(systemId: "system-electrical-power", applicability: "all") { source isFallback nodes { id truthClass applicability source } edges { id truthClass applicability evidenceSource } } }',
  }),
});
const epsPayload = (await epsSnapshot.json()) as {
  data?: { systemSnapshot: { source: string; isFallback: boolean; nodes: { id: string; truthClass: string; applicability: string; source: string }[]; edges: { id: string; truthClass: string; applicability: string; evidenceSource: string }[] } };
  errors?: unknown[];
};
assert.equal(epsPayload.errors, undefined);
assert.equal(epsPayload.data?.systemSnapshot.source, 'fixture-fallback');
assert.equal(epsPayload.data?.systemSnapshot.isFallback, true);
assert.deepEqual(epsPayload.data?.systemSnapshot.nodes.map((node) => node.id), epsSeedGraph.nodes.map((node) => node.id));
assert.deepEqual(epsPayload.data?.systemSnapshot.edges.map((edge) => edge.id), epsSeedGraph.edges.map((edge) => edge.id));
assert.ok(epsPayload.data?.systemSnapshot.nodes.every((node) => node.truthClass && node.applicability && node.source));
assert.ok(epsPayload.data?.systemSnapshot.edges.every((edge) => edge.truthClass && edge.applicability && edge.evidenceSource));

const epsCurrent = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ systemSnapshot(systemId: "system-electrical-power", applicability: "current") { nodes { id applicability } edges { id } } }' }),
});
const epsCurrentPayload = (await epsCurrent.json()) as { data?: { systemSnapshot: { nodes: { id: string; applicability: string }[]; edges: { id: string }[] } }; errors?: unknown[] };
assert.equal(epsCurrentPayload.errors, undefined);
assert.ok(epsCurrentPayload.data?.systemSnapshot.nodes.length);
assert.ok(epsCurrentPayload.data?.systemSnapshot.nodes.every((node) => node.applicability === 'current'));
assert.ok(!epsCurrentPayload.data?.systemSnapshot.nodes.some((node) => node.id === 'component-eps-dcsu'));

const epsHistorical = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ systemSnapshot(systemId: "system-electrical-power", applicability: "historical") { nodes { id applicability } } }' }),
});
const epsHistoricalPayload = (await epsHistorical.json()) as { data?: { systemSnapshot: { nodes: { id: string; applicability: string }[] } }; errors?: unknown[] };
assert.equal(epsHistoricalPayload.errors, undefined);
assert.ok(epsHistoricalPayload.data?.systemSnapshot.nodes.some((node) => node.id === 'component-eps-dcsu'));
assert.ok(epsHistoricalPayload.data?.systemSnapshot.nodes.every((node) => node.applicability === 'historical'));

const epsSimulation = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `query { simulationState(systemId: "system-electrical-power") {
      status simulationTimeSeconds basis explanation source isSimulated
      samples { channelId value basis explanation source isSimulated status }
      alerts { id channelId thresholdBasis source }
    } }`,
  }),
});
const epsSimulationPayload = (await epsSimulation.json()) as { data?: { simulationState: { samples: { channelId: string; basis: string; explanation: string; source: string; isSimulated: boolean }[] } }; errors?: unknown[] };
assert.equal(epsSimulationPayload.errors, undefined);
assert.equal(epsSimulationPayload.data?.simulationState.samples.length, 4);
assert.ok(epsSimulationPayload.data?.simulationState.samples.every((sample) => sample.source === 'simulation' && sample.isSimulated && sample.basis && sample.explanation));

// The focused EPS power-budget API is independent from the historical
// channel simulator above. Its fixture-backed schema exposes the same
// Zod-shaped state and scenario contract as an API-backed request.
const powerBudgetBootstrap = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `query { powerBudgetState(systemId: "system-electrical-power") {
      mode scenarioId simulationTimeSeconds sunlightFraction mainAvailabilityFraction irosaAvailabilityFraction
      mainOutputKw irosaOutputKw totalGenerationKw stationLoadKw netPowerKw storageSoc status source isSimulated basis explanation
    }
    powerBudgetScenarios(systemId: "system-electrical-power") {
      id mode name description sunlightFraction mainAvailabilityFraction irosaAvailabilityFraction stationLoadMultiplier
      maxDurationSeconds source isSimulated basis explanation
    }
  }`,
  }),
});
const powerBudgetPayload = (await powerBudgetBootstrap.json()) as {
  data?: {
    powerBudgetState: {
      mode: string;
      scenarioId: string | null;
      simulationTimeSeconds: number;
      totalGenerationKw: number;
      mainOutputKw: number;
      irosaOutputKw: number;
      netPowerKw: number;
      source: string;
      isSimulated: boolean;
    };
    powerBudgetScenarios: { id: string; mode: string; source: string; isSimulated: boolean }[];
  };
  errors?: unknown[];
};
assert.equal(powerBudgetPayload.errors, undefined);
assert.equal(powerBudgetPayload.data?.powerBudgetState.mode, 'nominal');
assert.equal(powerBudgetPayload.data?.powerBudgetState.scenarioId, null);
assert.equal(powerBudgetPayload.data?.powerBudgetState.simulationTimeSeconds, 0);
assert.equal(powerBudgetPayload.data?.powerBudgetState.totalGenerationKw, 108);
assert.equal(
  powerBudgetPayload.data?.powerBudgetState.totalGenerationKw,
  (powerBudgetPayload.data?.powerBudgetState.mainOutputKw ?? 0) + (powerBudgetPayload.data?.powerBudgetState.irosaOutputKw ?? 0),
);
assert.equal(powerBudgetPayload.data?.powerBudgetState.netPowerKw, 38);
assert.equal(powerBudgetPayload.data?.powerBudgetState.source, 'simulation');
assert.equal(powerBudgetPayload.data?.powerBudgetState.isSimulated, true);
assert.deepEqual(powerBudgetPayload.data?.powerBudgetScenarios.map((scenario) => scenario.mode), ['nominal', 'eclipse', 'array-unavailable', 'load-surge']);
assert.ok(powerBudgetPayload.data?.powerBudgetScenarios.every((scenario) => scenario.source === 'simulation' && scenario.isSimulated));

const powerBudgetEclipse = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `mutation { activatePowerBudgetScenario(systemId: "system-electrical-power", scenarioId: "scenario-eps-power-budget-eclipse") {
      mode scenarioId simulationTimeSeconds totalGenerationKw stationLoadKw netPowerKw storageSoc source isSimulated
    } }`,
  }),
});
const powerBudgetEclipsePayload = (await powerBudgetEclipse.json()) as {
  data?: { activatePowerBudgetScenario: { mode: string; scenarioId: string; totalGenerationKw: number; netPowerKw: number; source: string; isSimulated: boolean } };
  errors?: unknown[];
};
assert.equal(powerBudgetEclipsePayload.errors, undefined);
assert.equal(powerBudgetEclipsePayload.data?.activatePowerBudgetScenario.mode, 'eclipse');
assert.equal(powerBudgetEclipsePayload.data?.activatePowerBudgetScenario.scenarioId, 'scenario-eps-power-budget-eclipse');
assert.equal(powerBudgetEclipsePayload.data?.activatePowerBudgetScenario.totalGenerationKw, 0);
assert.equal(powerBudgetEclipsePayload.data?.activatePowerBudgetScenario.netPowerKw, -70);
assert.equal(powerBudgetEclipsePayload.data?.activatePowerBudgetScenario.source, 'simulation');
assert.equal(powerBudgetEclipsePayload.data?.activatePowerBudgetScenario.isSimulated, true);

const powerBudgetAdvanced = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `mutation { advancePowerBudget(systemId: "system-electrical-power", steps: 2) {
      mode scenarioId simulationTimeSeconds totalGenerationKw stationLoadKw netPowerKw storageSoc source isSimulated
    } }`,
  }),
});
const powerBudgetAdvancedPayload = (await powerBudgetAdvanced.json()) as { data?: { advancePowerBudget: { simulationTimeSeconds: number; storageSoc: number; source: string; isSimulated: boolean } }; errors?: unknown[] };
assert.equal(powerBudgetAdvancedPayload.errors, undefined);
assert.equal(powerBudgetAdvancedPayload.data?.advancePowerBudget.simulationTimeSeconds, 120);
assert.ok((powerBudgetAdvancedPayload.data?.advancePowerBudget.storageSoc ?? 100) < 50);
assert.equal(powerBudgetAdvancedPayload.data?.advancePowerBudget.source, 'simulation');
assert.equal(powerBudgetAdvancedPayload.data?.advancePowerBudget.isSimulated, true);

const powerBudgetReset = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: `mutation { resetPowerBudget(systemId: "system-electrical-power") { mode scenarioId simulationTimeSeconds storageSoc source isSimulated } }` }),
});
const powerBudgetResetPayload = (await powerBudgetReset.json()) as { data?: { resetPowerBudget: { mode: string; scenarioId: string | null; simulationTimeSeconds: number; storageSoc: number; source: string; isSimulated: boolean } }; errors?: unknown[] };
assert.equal(powerBudgetResetPayload.errors, undefined);
assert.deepEqual(powerBudgetResetPayload.data?.resetPowerBudget, {
  mode: 'nominal',
  scenarioId: null,
  simulationTimeSeconds: 0,
  storageSoc: 50,
  source: 'simulation',
  isSimulated: true,
});

const invalidPowerBudgetSteps = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: `mutation { advancePowerBudget(systemId: "system-electrical-power", steps: 61) { simulationTimeSeconds } }` }),
});
assert.ok(((await invalidPowerBudgetSteps.json()) as { errors?: unknown[] }).errors?.length);

const invalidPowerBudgetScenario = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: `mutation { activatePowerBudgetScenario(systemId: "system-electrical-power", scenarioId: "scenario-missing") { scenarioId } }` }),
});
assert.ok(((await invalidPowerBudgetScenario.json()) as { errors?: unknown[] }).errors?.length);

const nonEpsPowerBudget = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: `query { powerBudgetState(systemId: "system-atmosphere") { simulationTimeSeconds } }` }),
});
assert.ok(((await nonEpsPowerBudget.json()) as { errors?: unknown[] }).errors?.length);

const epsActivation = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: 'mutation { activateFailureScenario(systemId: "system-electrical-power", scenarioId: "scenario-eps-distribution-unit-unavailable") { activeScenarioId simulationTimeSeconds samples { channelId value status } alerts { channelId severity thresholdBasis source } } }' }),
});
const epsActivationPayload = (await epsActivation.json()) as { data?: { activateFailureScenario: { activeScenarioId: string; alerts: { channelId: string; severity: string; source: string }[] } }; errors?: unknown[] };
assert.equal(epsActivationPayload.errors, undefined);
assert.equal(epsActivationPayload.data?.activateFailureScenario.activeScenarioId, 'scenario-eps-distribution-unit-unavailable');
assert.ok(epsActivationPayload.data?.activateFailureScenario.alerts.some((alert) => alert.channelId === 'telemetry-eps-bus-voltage' && alert.severity === 'critical' && alert.source === 'simulation'));

const epsImpact = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    query: `query ($input: ImpactAnalysisInput!) { impactAnalysis(input: $input) {
      systemId mode basis source isSimulated scenarioId explanation
      paths { relationships isScenarioAffected basis }
      affectedTelemetryChannelIds
    } }`,
    variables: { input: { systemId: 'system-electrical-power', rootId: 'component-eps-mbsu', mode: 'scenario-simulation', scenarioId: 'scenario-eps-distribution-unit-unavailable', maxDepth: 3, maxPaths: 100 } },
  }),
});
const epsImpactPayload = (await epsImpact.json()) as { data?: { impactAnalysis: { systemId: string; mode: string; basis: string; source: string; isSimulated: boolean; scenarioId: string; explanation: string; paths: { relationships: string[]; isScenarioAffected: boolean; basis: string }[]; affectedTelemetryChannelIds: string[] } }; errors?: unknown[] };
assert.equal(epsImpactPayload.errors, undefined);
assert.equal(epsImpactPayload.data?.impactAnalysis.systemId, 'system-electrical-power');
assert.equal(epsImpactPayload.data?.impactAnalysis.source, 'simulation');
assert.equal(epsImpactPayload.data?.impactAnalysis.isSimulated, true);
assert.ok(epsImpactPayload.data?.impactAnalysis.paths.some((path) => path.isScenarioAffected));
assert.ok(epsImpactPayload.data?.impactAnalysis.affectedTelemetryChannelIds.includes('telemetry-eps-bus-voltage'));
assert.ok(epsImpactPayload.data?.impactAnalysis.explanation.includes('documented graph relationships'));

const epsReset = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: 'mutation { resetSimulation(systemId: "system-electrical-power") { activeScenarioId simulationTimeSeconds alerts { id } } }' }),
});
const epsResetPayload = (await epsReset.json()) as { data?: { resetSimulation: { activeScenarioId: string | null; simulationTimeSeconds: number; alerts: unknown[] } }; errors?: unknown[] };
assert.equal(epsResetPayload.errors, undefined);
assert.equal(epsResetPayload.data?.resetSimulation.activeScenarioId, null);
assert.equal(epsResetPayload.data?.resetSimulation.simulationTimeSeconds, 0);
assert.deepEqual(epsResetPayload.data?.resetSimulation.alerts, []);

const invalidGraphSystem = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ systemSnapshot(systemId: "system-propulsion") { nodes { id } } }' }),
});
assert.ok(((await invalidGraphSystem.json()) as { errors?: unknown[] }).errors?.length);

const invalidApplicability = await yoga.fetch('http://localhost/graphql', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ query: '{ systemSnapshot(systemId: "system-electrical-power", applicability: "live-now") { nodes { id } } }' }),
});
assert.ok(((await invalidApplicability.json()) as { errors?: unknown[] }).errors?.length);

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
