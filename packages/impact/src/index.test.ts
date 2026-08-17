import { strict as assert } from 'node:assert';
import { eclssSeedGraph, epsSeedGraph } from '@orbital/graph-data';
import { SimulationEngine, defaultEpsSimulationDefinition } from '@orbital/simulation';
import {
  ATMOSPHERE_SYSTEM_ID,
  ImpactAnalysis,
  ImpactAnalysisInput,
  analyzeImpact,
  EPS_SYSTEM_ID,
} from './index.ts';

const base = { systemId: ATMOSPHERE_SYSTEM_ID, rootId: 'component-oxygen-generation-assembly', mode: 'documented-graph' as const };
const oga = analyzeImpact({ input: base, snapshot: eclssSeedGraph });
assert.equal(oga.source, 'graph');
assert.equal(oga.isSimulated, false);
assert.throws(() => ImpactAnalysis.parse({ ...oga, source: 'simulation' }), /source must match mode/);
assert.ok(oga.paths.some((path) => path.terminalNodeId === 'resource-oxygen'));
assert.ok(oga.paths.some((path) => path.terminalNodeId === 'requirement-atmosphere-oxygen-partial-pressure'));
assert.ok(oga.paths.every((path) => path.depth <= 3));
assert.ok(oga.paths.every((path) => path.relationships.every((relationship) => ['SUPPLIES', 'CONNECTS_TO', 'DEPENDS_ON', 'HAS_REQUIREMENT', 'HAS_TELEMETRY'].includes(relationship))));
assert.deepEqual(oga, analyzeImpact({ input: base, snapshot: eclssSeedGraph }));
const reorderedSnapshot = { nodes: [...eclssSeedGraph.nodes].reverse(), edges: [...eclssSeedGraph.edges].reverse() };
assert.deepEqual(oga, analyzeImpact({ input: base, snapshot: reorderedSnapshot }));

const depthOne = analyzeImpact({ input: { ...base, maxDepth: 1 }, snapshot: eclssSeedGraph });
assert.ok(depthOne.paths.every((path) => path.depth === 1));
assert.ok(!depthOne.paths.some((path) => path.terminalNodeId === 'resource-oxygen'));
const truncated = analyzeImpact({ input: { ...base, maxPaths: 1 }, snapshot: eclssSeedGraph });
assert.equal(truncated.paths.length, 1);
assert.equal(truncated.truncated, true);
assert.match(truncated.explanation, /capped at 1/);

const failure = analyzeImpact({ input: { ...base, rootId: 'failure-oga-shutdown' }, snapshot: eclssSeedGraph });
assert.equal(failure.root.entityType, 'FailureScenario');
assert.ok(failure.explanation.includes('edge-failure-4'));
assert.ok(failure.paths.some((path) => path.nodeIds[0] === 'component-oxygen-generation-assembly'));

const disconnected = analyzeImpact({ input: { ...base, rootId: 'resource-trace-contaminants' }, snapshot: eclssSeedGraph });
assert.equal(disconnected.paths.length, 0);
assert.equal(disconnected.summary.maxDepthReached, 0);
assert.throws(() => ImpactAnalysisInput.parse({ ...base, mode: 'scenario-simulation' }), /scenarioId/);
assert.throws(() => ImpactAnalysisInput.parse({ ...base, scenarioId: 'scenario-oga-shutdown' }), /only valid/);
assert.throws(() => ImpactAnalysisInput.parse({ ...base, maxDepth: 4 }), /less than or equal to 3/);
assert.throws(() => analyzeImpact({ input: { ...base, rootId: 'missing-root' }, snapshot: eclssSeedGraph }), /not found/);
assert.throws(() => analyzeImpact({ input: { ...base, rootId: 'system-atmosphere' }, snapshot: eclssSeedGraph }), /must be/);

const engine = new SimulationEngine();
const state = engine.activateScenario('scenario-oga-shutdown');
engine.advance(10);
const replay = analyzeImpact({
  input: { ...base, mode: 'scenario-simulation', scenarioId: 'scenario-oga-shutdown' },
  snapshot: eclssSeedGraph,
  simulationState: engine.getState(),
  scenario: state.scenario,
  scenarios: engine.definition.scenarios,
});
assert.equal(replay.source, 'simulation');
assert.equal(replay.isSimulated, true);
assert.ok(replay.paths.some((path) => path.isScenarioAffected));
assert.ok(replay.affectedTelemetryChannelIds.includes('telemetry-oxygen-partial-pressure'));
assert.ok(replay.affectedRequirementIds.includes('requirement-atmosphere-oxygen-partial-pressure'));
assert.ok(replay.affectedNodes.some((node) => node.id === 'component-oxygen-generation-assembly' && node.isScenarioAffected));
const graphBefore = JSON.stringify(eclssSeedGraph);
const stateBefore = JSON.stringify(engine.getState());
analyzeImpact({ input: { ...base, mode: 'scenario-simulation', scenarioId: 'scenario-oga-shutdown' }, snapshot: eclssSeedGraph, simulationState: engine.getState(), scenarios: engine.definition.scenarios });
assert.equal(JSON.stringify(eclssSeedGraph), graphBefore);
assert.equal(JSON.stringify(engine.getState()), stateBefore);
assert.throws(() => analyzeImpact({ input: { ...base, mode: 'scenario-simulation', scenarioId: 'scenario-oga-shutdown' }, snapshot: eclssSeedGraph, simulationState: new SimulationEngine().getState(), scenarios: engine.definition.scenarios }), /not active/);

const epsBase = { systemId: EPS_SYSTEM_ID, rootId: 'component-eps-power-channel-model', mode: 'documented-graph' as const, maxDepth: 3, maxPaths: 100 };
const epsDocumented = analyzeImpact({ input: epsBase, snapshot: epsSeedGraph });
assert.equal(epsDocumented.source, 'graph');
assert.equal(epsDocumented.isSimulated, false);
assert.ok(epsDocumented.paths.some((path) => path.terminalNodeId === 'component-eps-rpcm'));
assert.ok(epsDocumented.paths.every((path) => path.relationships.every((relationship) => ['GENERATES', 'ROUTES_THROUGH', 'DISTRIBUTES_TO', 'POWERS', 'CHARGES', 'HAS_REQUIREMENT', 'HAS_TELEMETRY', 'SUPPLIES', 'CONNECTS_TO', 'DEPENDS_ON'].includes(relationship))));

const epsEngine = new SimulationEngine(defaultEpsSimulationDefinition);
const epsScenarioState = epsEngine.activateScenario('scenario-eps-distribution-unit-unavailable');
const epsScenario = analyzeImpact({
  input: { ...epsBase, mode: 'scenario-simulation', scenarioId: 'scenario-eps-distribution-unit-unavailable' },
  snapshot: epsSeedGraph,
  simulationState: epsScenarioState,
  scenario: epsScenarioState.scenario,
  scenarios: epsEngine.definition.scenarios,
});
assert.equal(epsScenario.source, 'simulation');
assert.equal(epsScenario.isSimulated, true);
assert.ok(epsScenario.paths.some((path) => path.isScenarioAffected));
assert.ok(epsScenario.affectedTelemetryChannelIds.includes('telemetry-eps-bus-voltage'));
assert.ok(epsScenario.explanation.includes('documented graph relationships'));
