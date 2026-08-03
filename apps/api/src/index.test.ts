import { strict as assert } from 'node:assert';
import { createYoga } from 'graphql-yoga';
import { FixtureGraphStore } from './graph-store.js';
import { createApiSchema } from './graphql.js';

const yoga = createYoga({ schema: createApiSchema(new FixtureGraphStore()) });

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
