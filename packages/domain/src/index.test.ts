import { strict as assert } from 'node:assert';
import {
  Component,
  EvidenceRecord,
  GraphNode,
  GraphEdge,
  NeighborhoodInput,
  PowerBudgetInput,
  PowerBudgetScenario,
  PowerBudgetState,
  TelemetryChannel,
} from './index.js';

const evidence = EvidenceRecord.parse({
  id: 'ev-1',
  title: 'ECLSS design note',
  kind: 'document',
  level: 'high',
  source: 'NASA ECLSS reference',
});

assert.equal(evidence.level, 'high');
assert.deepEqual(NeighborhoodInput.parse({ componentId: 'cmp-1' }), {
  componentId: 'cmp-1',
  depth: 1,
});
assert.throws(() =>
  Component.parse({
    kind: 'Component',
    id: 'cmp-1',
    name: 'Pump',
    subsystemId: 'eclss',
    evidence: [{ ...evidence, level: 'unknown' }],
  }),
);
assert.throws(() =>
  TelemetryChannel.parse({
    kind: 'TelemetryChannel',
    id: 'tm-1',
    name: 'Pressure',
    metric: 'pressure',
    unit: 'kPa',
    nominalRange: { min: 10, max: 1 },
  }),
);
assert.deepEqual(
  GraphNode.parse({
    id: 'cmp-1',
    label: 'Component',
    name: 'Pump',
    entityType: 'Component',
  }).evidence,
  [],
);
assert.equal(Component.parse({ kind: 'Component', id: 'component-pump', name: 'Pump', subsystemId: 'subsystem-acs' }).criticality, 'medium');
assert.equal(Component.parse({ kind: 'Component', id: 'component-pump', name: 'Pump', subsystemId: 'subsystem-acs' }).lifecycleStatus, 'current');
assert.equal(GraphEdge.parse({ id: 'edge-a-b', source: 'component-a', target: 'resource-b', relationship: 'SUPPLIES', label: 'SUPPLIES' }).direction, 'directed');
assert.throws(() => GraphNode.parse({ id: 'not a kebab id', label: 'Component', name: 'Bad', entityType: 'Component' }));
assert.throws(() => GraphEdge.parse({ id: 'edge-a-b', source: 'component-a', target: 'resource-b', relationship: 'SUPPLIES', label: 'SUPPLIES', assumptions: [''] }));

const powerInput = PowerBudgetInput.parse({
  sunlightFraction: 1,
  mainAvailabilityFraction: 1,
  irosaAvailabilityFraction: 1,
  stationLoadKw: 70,
  timestepSeconds: 60,
});
assert.equal(powerInput.timestepSeconds, 60);
assert.throws(() => PowerBudgetInput.parse({ ...powerInput, sunlightFraction: 1.01 }));
assert.throws(() => PowerBudgetInput.parse({ ...powerInput, mainAvailabilityFraction: -0.01 }));
assert.throws(() => PowerBudgetInput.parse({ ...powerInput, stationLoadKw: Number.POSITIVE_INFINITY }));
assert.throws(() => PowerBudgetInput.parse({ ...powerInput, timestepSeconds: 3_601 }));

const nominalPowerScenario = PowerBudgetScenario.parse({
  id: 'scenario-eps-power-budget-nominal',
  mode: 'nominal',
  name: 'Nominal sunlit operation',
  description: 'Both documented array groups are available in the sunlit mode.',
  source: 'simulation',
  isSimulated: true,
});
assert.equal(nominalPowerScenario.maxDurationSeconds, 3_600);
assert.equal(nominalPowerScenario.basis, 'simulation-assumption');
assert.throws(() =>
  PowerBudgetScenario.parse({
    ...nominalPowerScenario,
    mode: 'eclipse',
    sunlightFraction: undefined,
  }),
);
assert.throws(() =>
  PowerBudgetScenario.parse({
    id: 'scenario-eps-power-budget-load-surge',
    mode: 'load-surge',
    name: 'Station load surge',
    description: 'Demand stress overlay.',
    source: 'simulation',
    isSimulated: true,
  }),
);
assert.throws(() => PowerBudgetScenario.parse({ ...nominalPowerScenario, source: 'telemetry' }));
assert.throws(() => PowerBudgetScenario.parse({ ...nominalPowerScenario, isSimulated: false }));

const nominalPowerState = PowerBudgetState.parse({
  mode: 'nominal',
  scenarioId: nominalPowerScenario.id,
  simulationTimeSeconds: 0,
  sunlightFraction: 1,
  mainAvailabilityFraction: 1,
  irosaAvailabilityFraction: 1,
  mainOutputKw: 64.8,
  irosaOutputKw: 43.2,
  totalGenerationKw: 108,
  stationLoadKw: 70,
  netPowerKw: 38,
  storageSoc: 50,
  status: 'nominal',
  basis: 'simulation-assumption',
  explanation: 'Deterministic power-budget state; not live ISS telemetry.',
  source: 'simulation',
  isSimulated: true,
});
assert.equal(nominalPowerState.storageSoc, 50);
assert.equal(nominalPowerState.source, 'simulation');
assert.equal(nominalPowerState.isSimulated, true);
assert.throws(() => PowerBudgetState.parse({ ...nominalPowerState, storageSoc: 100.1 }));
assert.throws(() => PowerBudgetState.parse({ ...nominalPowerState, simulationTimeSeconds: 3_601 }));
assert.throws(() => PowerBudgetState.parse({ ...nominalPowerState, source: 'telemetry' }));
assert.throws(() => PowerBudgetState.parse({ ...nominalPowerState, isSimulated: false }));
assert.throws(() => PowerBudgetState.parse({ ...nominalPowerState, totalGenerationKw: 107 }));
assert.throws(() => PowerBudgetState.parse({ ...nominalPowerState, netPowerKw: 37 }));
