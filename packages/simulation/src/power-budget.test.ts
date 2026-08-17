import { strict as assert } from 'node:assert';
import {
  DEFAULT_POWER_BUDGET_ASSUMPTIONS,
  DEFAULT_POWER_BUDGET_INPUT,
  POWER_BUDGET_SCENARIOS,
  PowerBudgetEngine,
  createPowerBudgetEngine,
} from './power-budget.js';

const nominal = new PowerBudgetEngine();
const initial = nominal.getState();

assert.equal(POWER_BUDGET_SCENARIOS.length, 4);
assert.equal(DEFAULT_POWER_BUDGET_INPUT.stationLoadKw, DEFAULT_POWER_BUDGET_ASSUMPTIONS.baselineStationLoadKw);
assert.equal(initial.mode, 'nominal');
assert.equal(initial.scenarioId, null);
assert.equal(initial.simulationTimeSeconds, 0);
assert.equal(initial.mainOutputKw, 64.8);
assert.equal(initial.irosaOutputKw, 43.2);
assert.equal(initial.totalGenerationKw, 108);
assert.equal(initial.stationLoadKw, 70);
assert.equal(initial.netPowerKw, 38);
assert.equal(initial.storageSoc, 50);
assert.equal(initial.status, 'nominal');
assert.equal(initial.source, 'simulation');
assert.equal(initial.isSimulated, true);

// The arithmetic contract is maintained for every state, including values
// produced after repeated fixed-step advances.
const assertBalance = (state: ReturnType<PowerBudgetEngine['getState']>) => {
  assert.ok(Math.abs(state.totalGenerationKw - (state.mainOutputKw + state.irosaOutputKw)) < 1e-9);
  assert.ok(Math.abs(state.netPowerKw - (state.totalGenerationKw - state.stationLoadKw)) < 1e-9);
  assert.ok(state.storageSoc >= 0 && state.storageSoc <= 100);
  assert.equal(state.source, 'simulation');
  assert.equal(state.isSimulated, true);
};
assertBalance(initial);
assertBalance(nominal.advance(1));
assert.equal(nominal.getState().simulationTimeSeconds, 60);

// Replaying the same commands must produce byte-equivalent state JSON.
const replayA = createPowerBudgetEngine();
const replayB = createPowerBudgetEngine();
replayA.activate('scenario-eps-power-budget-load-surge');
replayB.activate('scenario-eps-power-budget-load-surge');
const sequenceA = [replayA.getState(), replayA.advance(1), replayA.advance(5)];
const sequenceB = [replayB.getState(), replayB.advance(1), replayB.advance(5)];
assert.equal(JSON.stringify(sequenceA), JSON.stringify(sequenceB));

// Eclipse removes direct generation, so reserve decreases and eventually
// enters the warning/critical display bands.
const eclipse = new PowerBudgetEngine();
const eclipseInitial = eclipse.activateScenario('scenario-eps-power-budget-eclipse');
assert.equal(eclipseInitial.sunlightFraction, 0);
assert.equal(eclipseInitial.totalGenerationKw, 0);
assert.equal(eclipseInitial.netPowerKw, -70);
const eclipseAfter = eclipse.advance(22);
assert.equal(eclipseAfter.simulationTimeSeconds, 1_320);
assert.ok(eclipseAfter.storageSoc < eclipseInitial.storageSoc);
assert.equal(eclipseAfter.status, 'warning');
assertBalance(eclipseAfter);
assert.throws(() => eclipse.advance(26), /cannot exceed 2100/);

// The main-array-unavailable scenario only removes the main fleet. iROSA
// generation remains available and total generation is reduced accordingly.
const arrayUnavailable = new PowerBudgetEngine();
const arrayState = arrayUnavailable.activateScenario('scenario-eps-power-budget-main-array-unavailable');
assert.equal(arrayState.mainAvailabilityFraction, 0);
assert.equal(arrayState.irosaAvailabilityFraction, 1);
assert.equal(arrayState.mainOutputKw, 0);
assert.equal(arrayState.irosaOutputKw, 43.2);
assert.equal(arrayState.totalGenerationKw, 43.2);
assert.ok(Math.abs(arrayState.netPowerKw - (-26.8)) < 1e-9);
assertBalance(arrayState);

// Load surge preserves generation but raises the modeled station demand.
const loadSurge = new PowerBudgetEngine();
const surgeState = loadSurge.activateScenario('scenario-eps-power-budget-load-surge');
assert.equal(surgeState.totalGenerationKw, 108);
assert.equal(surgeState.stationLoadKw, 87.5);
assert.equal(surgeState.netPowerKw, 20.5);
assertBalance(surgeState);

// Storage clamps at both configured boundaries instead of escaping the
// abstract reserve bucket. A larger timestep makes the clamp easy to hit.
const charge = new PowerBudgetEngine({
  assumptions: { ...DEFAULT_POWER_BUDGET_ASSUMPTIONS, initialReservePercent: 99.9 },
});
assert.equal(charge.advance(1).storageSoc, 100);
const drain = new PowerBudgetEngine({
  assumptions: { ...DEFAULT_POWER_BUDGET_ASSUMPTIONS, initialReservePercent: 1 },
});
drain.activateScenario('scenario-eps-power-budget-eclipse');
assert.equal(drain.advance(1).storageSoc, 0);

// Reset clears the active scenario and restores the exact nominal state.
const reset = new PowerBudgetEngine();
reset.activateScenario('scenario-eps-power-budget-eclipse');
reset.advance(1);
assert.deepEqual(reset.reset(), new PowerBudgetEngine().getState());

assert.throws(() => nominal.advance(0), /between 1 and 60/);
assert.throws(() => nominal.activateScenario('scenario-eps-unknown'), /Unknown power-budget scenario/);

console.log('power-budget simulation tests passed');
