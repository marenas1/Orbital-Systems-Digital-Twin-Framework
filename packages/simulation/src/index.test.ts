import { strict as assert } from 'node:assert';
import { eclssSeedGraph } from '@orbital/graph-data';
import { SimulationState, SimulationThreshold } from '@orbital/domain';
import {
  SimulationEngine,
  createSimulationDefinition,
  defaultEpsSimulationDefinition,
  defaultSimulationDefinition,
  getScenarioDefinitions,
  validateSimulationDefinition,
} from './index.js';

const definition = createSimulationDefinition();
assert.equal(definition.telemetryDefinitions.length, 15);
assert.equal(getScenarioDefinitions().length, 3);
assert.deepEqual(definition.telemetryDefinitions.map((item) => item.channelId), defaultSimulationDefinition.telemetryDefinitions.map((item) => item.channelId));

assert.throws(() => SimulationThreshold.parse({
  channelId: 'telemetry-cabin-total-pressure',
  warning: {},
  critical: { max: 1 },
  basis: 'requirement',
  requirementId: 'requirement-atmosphere-total-pressure',
  rationale: 'bad threshold',
}));
assert.throws(() => SimulationThreshold.parse({
  channelId: 'telemetry-cabin-total-pressure',
  warning: { max: 12 },
  critical: { max: 10 },
  basis: 'simulation-assumption',
  rationale: 'warning is broader than critical',
}));
assert.throws(() => SimulationState.parse({
  status: 'idle',
  simulationTimeSeconds: -1,
  activeScenarioId: null,
  scenario: null,
  samples: [],
  alerts: [],
  evaluations: [],
  source: 'simulation',
  isSimulated: true,
}));

const nominal = new SimulationEngine();
const first = nominal.getState();
assert.equal(first.status, 'idle');
assert.equal(first.samples.length, 15);
assert.ok(first.samples.every((sample) => sample.source === 'simulation' && sample.isSimulated));
assert.deepEqual(first, new SimulationEngine().getState());

nominal.start();
assert.equal(nominal.getState().evaluations.length, 10);
const advanced = nominal.advance(1);
assert.equal(advanced.status, 'running');
assert.equal(advanced.simulationTimeSeconds, 60);
assert.deepEqual(advanced, nominal.getState());
nominal.pause();
assert.equal(nominal.getState().status, 'paused');
assert.throws(() => nominal.advance(61), /between 1 and 60/);
const bounded = new SimulationEngine();
assert.equal(bounded.advance(60).simulationTimeSeconds, 3600);
assert.throws(() => bounded.advance(1), /cannot exceed 3600/);

const oga = new SimulationEngine();
const ogaState = oga.activateScenario('scenario-oga-shutdown');
assert.equal(ogaState.activeScenarioId, 'scenario-oga-shutdown');
assert.equal(ogaState.scenario?.failureScenarioId, 'failure-oga-shutdown');
const ogaAfter = oga.advance(10);
assert.ok(ogaAfter.samples.find((sample) => sample.channelId === 'telemetry-oxygen-partial-pressure')!.value < 145);
assert.ok(ogaAfter.alerts.some((alert) => alert.channelId === 'telemetry-oxygen-partial-pressure'));
assert.ok(ogaAfter.evaluations.find((evaluation) => evaluation.requirementId === 'requirement-atmosphere-oxygen-partial-pressure')?.supportingChannelIds.includes('telemetry-oxygen-partial-pressure'));
oga.reset();
assert.equal(oga.getState().activeScenarioId, null);
assert.deepEqual(oga.getState().alerts, []);
assert.deepEqual(oga.getState().evaluations, []);

const ogaThresholds = new SimulationEngine();
ogaThresholds.activateScenario('scenario-oga-shutdown');
const ogaWarning = ogaThresholds.advance(4);
assert.equal(ogaWarning.samples.find((sample) => sample.channelId === 'telemetry-oxygen-partial-pressure')?.status, 'warning');
const ogaCritical = ogaThresholds.advance(6);
assert.equal(ogaCritical.samples.find((sample) => sample.channelId === 'telemetry-oxygen-partial-pressure')?.status, 'critical');

const cdra = new SimulationEngine();
cdra.activateScenario('scenario-cdra-degradation');
const cdraAfter = cdra.advance(10);
assert.ok(cdraAfter.samples.find((sample) => sample.channelId === 'telemetry-carbon-dioxide-partial-pressure')!.value > 2.5);
assert.ok(cdraAfter.alerts.some((alert) => alert.channelId === 'telemetry-carbon-dioxide-partial-pressure'));
const cdraThresholds = new SimulationEngine();
cdraThresholds.activateScenario('scenario-cdra-degradation');
assert.equal(cdraThresholds.advance(6).samples.find((sample) => sample.channelId === 'telemetry-carbon-dioxide-partial-pressure')?.status, 'warning');
assert.equal(cdraThresholds.advance(4).samples.find((sample) => sample.channelId === 'telemetry-carbon-dioxide-partial-pressure')?.status, 'critical');

const depress = new SimulationEngine();
const depressState = depress.activateScenario('scenario-rapid-depressurization');
assert.equal(depressState.samples.find((sample) => sample.channelId === 'telemetry-pressure-change-rate')?.status, 'critical');
const depressAfter = depress.advance(10);
assert.ok(depressAfter.samples.find((sample) => sample.channelId === 'telemetry-cabin-total-pressure')!.value < 34.5);
assert.ok(depressAfter.alerts.some((alert) => alert.channelId === 'telemetry-cabin-total-pressure'));

const replayA = new SimulationEngine();
replayA.activateScenario('scenario-cdra-degradation');
replayA.advance(5);
const replayB = new SimulationEngine();
replayB.activateScenario('scenario-cdra-degradation');
replayB.advance(5);
assert.deepEqual(replayA.getState(), replayB.getState());

const graphBefore = JSON.stringify(eclssSeedGraph);
new SimulationEngine().activateScenario('scenario-oga-shutdown');
assert.equal(JSON.stringify(eclssSeedGraph), graphBefore);

assert.throws(() => validateSimulationDefinition({
  ...defaultSimulationDefinition,
  thresholds: [{ ...defaultSimulationDefinition.thresholds[0], channelId: 'unknown-channel' }],
}), /unknown channel/);
assert.throws(() => createSimulationDefinition({
  ...eclssSeedGraph,
  nodes: eclssSeedGraph.nodes.map((node) => node.id === 'telemetry-oxygen-partial-pressure' ? { ...node, properties: { ...node.properties, isSimulated: false } } : node),
}), /isSimulated/);

const eps = new SimulationEngine(defaultEpsSimulationDefinition);
assert.equal(eps.definition.systemId, 'system-electrical-power');
assert.equal(eps.getState().samples.length, 4);
assert.ok(eps.getState().samples.every((sample) => sample.isSimulated && sample.source === 'simulation' && sample.basis && sample.explanation));
const epsChannel = eps.activateScenario('scenario-eps-power-channel-unavailable');
assert.equal(epsChannel.activeScenarioId, 'scenario-eps-power-channel-unavailable');
assert.ok(epsChannel.alerts.some((alert) => alert.channelId === 'telemetry-eps-channel-current' && alert.severity === 'critical'));
const epsAdvanced = eps.advance(10);
assert.ok(epsAdvanced.samples.find((sample) => sample.channelId === 'telemetry-eps-array-output')!.value < 30);
assert.deepEqual(epsAdvanced, eps.getState());
const epsReplay = new SimulationEngine(defaultEpsSimulationDefinition);
epsReplay.activate('scenario-eps-power-channel-unavailable');
epsReplay.advance(10);
assert.deepEqual(epsAdvanced, epsReplay.getState());
eps.reset();
assert.equal(eps.getState().activeScenarioId, null);
assert.equal(eps.getState().simulationTimeSeconds, 0);
assert.deepEqual(eps.getState().alerts, []);

// Keep the focused EPS power-budget engine in the package-level test command
// while retaining the legacy channel simulation coverage above.
await import('./power-budget.test.js');
