import {
  POWER_BUDGET_MAX_SIMULATION_TIME_SECONDS,
  PowerBudgetInput,
  PowerBudgetScenario,
  PowerBudgetScenarioMode,
  PowerBudgetState,
  type PowerBudgetInput as PowerBudgetInputType,
  type PowerBudgetScenario as PowerBudgetScenarioType,
  type PowerBudgetState as PowerBudgetStateType,
} from '@orbital/domain';

/** Seconds in one hour.  Power-budget inputs are kW and storage is kWh. */
const SECONDS_PER_HOUR = 3_600;

/**
 * Numeric assumptions used by the deterministic EPS demonstration.
 *
 * The current NASA source set establishes the identity and count of the two
 * array fleets; it does not publish a live output feed or a complete current
 * load inventory.  Consequently every value in this object is an explicit
 * simulation assumption and must not be presented as ISS telemetry.
 */
export interface PowerBudgetAssumptionSet {
  mainArrayNominalCapacityKw: number;
  irosaNominalCapacityKw: number;
  baselineStationLoadKw: number;
  loadSurgeMultiplier: number;
  nominalStorageCapacityKwh: number;
  initialReservePercent: number;
  minimumReservePercent: number;
  maximumReservePercent: number;
  powerPathEfficiency: number;
  timestepSeconds: number;
  maxStepsPerAdvance: number;
  maxSimulationDurationSeconds: number;
  sunlitFraction: number;
  eclipseFraction: number;
  maximumEclipseDurationSeconds: number;
  nominalAvailabilityFraction: number;
  unavailableArrayFraction: number;
  warningReservePercent: number;
  criticalReservePercent: number;
}

/** The values mirror references/electrical/power-budget-assumptions.json. */
export const DEFAULT_POWER_BUDGET_ASSUMPTIONS: Readonly<PowerBudgetAssumptionSet> = Object.freeze({
  mainArrayNominalCapacityKw: 72,
  irosaNominalCapacityKw: 48,
  baselineStationLoadKw: 70,
  loadSurgeMultiplier: 1.25,
  nominalStorageCapacityKwh: 100,
  initialReservePercent: 50,
  minimumReservePercent: 0,
  maximumReservePercent: 100,
  powerPathEfficiency: 0.9,
  timestepSeconds: 60,
  maxStepsPerAdvance: 60,
  maxSimulationDurationSeconds: POWER_BUDGET_MAX_SIMULATION_TIME_SECONDS,
  sunlitFraction: 1,
  eclipseFraction: 0,
  maximumEclipseDurationSeconds: 2_100,
  nominalAvailabilityFraction: 1,
  unavailableArrayFraction: 0,
  // These two display thresholds are simulation-only status bands, not
  // certified battery limits or current ISS operating constraints.
  warningReservePercent: 25,
  criticalReservePercent: 10,
});

/** Lower-case aliases are convenient for callers that use package constants. */
export const defaultPowerBudgetAssumptions = DEFAULT_POWER_BUDGET_ASSUMPTIONS;

export const DEFAULT_POWER_BUDGET_INPUT: PowerBudgetInputType = PowerBudgetInput.parse({
  sunlightFraction: DEFAULT_POWER_BUDGET_ASSUMPTIONS.sunlitFraction,
  mainAvailabilityFraction: DEFAULT_POWER_BUDGET_ASSUMPTIONS.nominalAvailabilityFraction,
  irosaAvailabilityFraction: DEFAULT_POWER_BUDGET_ASSUMPTIONS.nominalAvailabilityFraction,
  stationLoadKw: DEFAULT_POWER_BUDGET_ASSUMPTIONS.baselineStationLoadKw,
  timestepSeconds: DEFAULT_POWER_BUDGET_ASSUMPTIONS.timestepSeconds,
});

export const defaultPowerBudgetInput = DEFAULT_POWER_BUDGET_INPUT;

const simulationExplanation =
  'Deterministic EPS generation and power-budget state; values are simulation assumptions and not live ISS telemetry.';

type PowerBudgetScenarioInput = Omit<PowerBudgetScenarioType, 'source' | 'isSimulated' | 'basis' | 'explanation' | 'maxDurationSeconds'> & {
  maxDurationSeconds?: number;
};

function scenario(value: PowerBudgetScenarioInput): PowerBudgetScenarioType {
  return PowerBudgetScenario.parse({
    ...value,
    source: 'simulation',
    isSimulated: true,
    basis: 'simulation-assumption',
    explanation: simulationExplanation,
  });
}

/** Stable scenarios for the focused EPS workbench. */
export const POWER_BUDGET_SCENARIOS: readonly PowerBudgetScenarioType[] = Object.freeze([
  scenario({
    id: 'scenario-eps-power-budget-nominal',
    mode: 'nominal',
    name: 'Nominal sunlit operation',
    description: 'Both documented array groups are available in sunlight with the baseline modeled station load.',
  }),
  scenario({
    id: 'scenario-eps-power-budget-eclipse',
    mode: 'eclipse',
    name: 'Eclipse',
    description: 'Direct modeled solar input is removed for a bounded interval so abstract storage reserve responds to station demand.',
    sunlightFraction: DEFAULT_POWER_BUDGET_ASSUMPTIONS.eclipseFraction,
    maxDurationSeconds: DEFAULT_POWER_BUDGET_ASSUMPTIONS.maximumEclipseDurationSeconds,
  }),
  scenario({
    id: 'scenario-eps-power-budget-main-array-unavailable',
    mode: 'array-unavailable',
    name: 'Main solar-panel group unavailable',
    description: 'The Solar Panels (8) contribution is removed while iROSA generation remains available in sunlight.',
    mainAvailabilityFraction: DEFAULT_POWER_BUDGET_ASSUMPTIONS.unavailableArrayFraction,
  }),
  scenario({
    id: 'scenario-eps-power-budget-load-surge',
    mode: 'load-surge',
    name: 'Station load surge',
    description: 'The baseline modeled station load is multiplied for a bounded stress case while both array groups remain available.',
    stationLoadMultiplier: DEFAULT_POWER_BUDGET_ASSUMPTIONS.loadSurgeMultiplier,
  }),
]);

export const powerBudgetScenarios = POWER_BUDGET_SCENARIOS;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function assertFinitePositive(name: string, value: number): void {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be finite and positive`);
}

function validateAssumptions(assumptions: PowerBudgetAssumptionSet): PowerBudgetAssumptionSet {
  assertFinitePositive('mainArrayNominalCapacityKw', assumptions.mainArrayNominalCapacityKw);
  assertFinitePositive('irosaNominalCapacityKw', assumptions.irosaNominalCapacityKw);
  assertFinitePositive('baselineStationLoadKw', assumptions.baselineStationLoadKw);
  assertFinitePositive('nominalStorageCapacityKwh', assumptions.nominalStorageCapacityKwh);
  assertFinitePositive('timestepSeconds', assumptions.timestepSeconds);
  assertFinitePositive('maxStepsPerAdvance', assumptions.maxStepsPerAdvance);
  assertFinitePositive('maxSimulationDurationSeconds', assumptions.maxSimulationDurationSeconds);
  assertFinitePositive('maximumEclipseDurationSeconds', assumptions.maximumEclipseDurationSeconds);
  if (!Number.isInteger(assumptions.timestepSeconds) || !Number.isInteger(assumptions.maxStepsPerAdvance) || !Number.isInteger(assumptions.maxSimulationDurationSeconds) || !Number.isInteger(assumptions.maximumEclipseDurationSeconds)) {
    throw new Error('time assumptions must be integers');
  }
  for (const [name, value] of [
    ['powerPathEfficiency', assumptions.powerPathEfficiency],
    ['sunlitFraction', assumptions.sunlitFraction],
    ['eclipseFraction', assumptions.eclipseFraction],
    ['nominalAvailabilityFraction', assumptions.nominalAvailabilityFraction],
    ['unavailableArrayFraction', assumptions.unavailableArrayFraction],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error(`${name} must be a finite fraction between 0 and 1`);
  }
  if (!Number.isFinite(assumptions.loadSurgeMultiplier) || assumptions.loadSurgeMultiplier < 0) throw new Error('loadSurgeMultiplier must be finite and non-negative');
  for (const [name, value] of [
    ['initialReservePercent', assumptions.initialReservePercent],
    ['minimumReservePercent', assumptions.minimumReservePercent],
    ['maximumReservePercent', assumptions.maximumReservePercent],
    ['warningReservePercent', assumptions.warningReservePercent],
    ['criticalReservePercent', assumptions.criticalReservePercent],
  ] as const) {
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error(`${name} must be a finite percentage between 0 and 100`);
  }
  if (assumptions.minimumReservePercent > assumptions.maximumReservePercent) throw new Error('minimumReservePercent must not exceed maximumReservePercent');
  if (assumptions.criticalReservePercent > assumptions.warningReservePercent) throw new Error('criticalReservePercent must not exceed warningReservePercent');
  if (assumptions.initialReservePercent < assumptions.minimumReservePercent || assumptions.initialReservePercent > assumptions.maximumReservePercent) throw new Error('initialReservePercent must be within reserve bounds');
  return assumptions;
}

function modeForScenario(scenarioDefinition: PowerBudgetScenarioType | null): PowerBudgetScenarioMode {
  return scenarioDefinition?.mode ?? 'nominal';
}

export interface PowerBudgetEngineOptions {
  assumptions?: PowerBudgetAssumptionSet;
  input?: PowerBudgetInputType;
  scenarios?: readonly PowerBudgetScenarioType[];
}

/**
 * Fixed-step EPS generation and power-budget simulator.
 *
 * It is intentionally independent from GraphSnapshot/Neo4j.  The engine only
 * consumes reviewed numeric assumptions and never mutates graph fixtures.
 */
export class PowerBudgetEngine {
  readonly assumptions: Readonly<PowerBudgetAssumptionSet>;
  readonly input: PowerBudgetInputType;
  readonly scenarios: readonly PowerBudgetScenarioType[];
  private state: PowerBudgetStateType;
  private activeScenario: PowerBudgetScenarioType | null = null;

  constructor(options: PowerBudgetEngineOptions = {}) {
    const assumptions = options.assumptions ?? DEFAULT_POWER_BUDGET_ASSUMPTIONS;
    validateAssumptions(assumptions);
    this.assumptions = Object.freeze({ ...assumptions });
    this.input = PowerBudgetInput.parse(options.input ?? {
      sunlightFraction: assumptions.sunlitFraction,
      mainAvailabilityFraction: assumptions.nominalAvailabilityFraction,
      irosaAvailabilityFraction: assumptions.nominalAvailabilityFraction,
      stationLoadKw: assumptions.baselineStationLoadKw,
      timestepSeconds: assumptions.timestepSeconds,
    });
    this.scenarios = Object.freeze([...(options.scenarios ?? POWER_BUDGET_SCENARIOS)].map((item) => PowerBudgetScenario.parse(item)));
    if (this.scenarios.length === 0) throw new Error('Power-budget engine requires at least one scenario');
    this.state = this.buildState(0, assumptions.initialReservePercent, null, false);
  }

  private inputForScenario(scenarioDefinition: PowerBudgetScenarioType | null): PowerBudgetInputType {
    const scenarioSunlight = scenarioDefinition?.sunlightFraction;
    const scenarioMainAvailability = scenarioDefinition?.mainAvailabilityFraction;
    const scenarioIrosaAvailability = scenarioDefinition?.irosaAvailabilityFraction;
    const stationLoadMultiplier = scenarioDefinition?.stationLoadMultiplier ?? 1;
    return PowerBudgetInput.parse({
      sunlightFraction: scenarioSunlight ?? this.input.sunlightFraction,
      mainAvailabilityFraction: scenarioMainAvailability ?? this.input.mainAvailabilityFraction,
      irosaAvailabilityFraction: scenarioIrosaAvailability ?? this.input.irosaAvailabilityFraction,
      stationLoadKw: this.input.stationLoadKw * stationLoadMultiplier,
      timestepSeconds: this.input.timestepSeconds,
    });
  }

  private buildState(
    timeSeconds: number,
    previousStorageSoc: number,
    scenarioDefinition: PowerBudgetScenarioType | null,
    applyStorageDelta = true,
  ): PowerBudgetStateType {
    const input = this.inputForScenario(scenarioDefinition);
    const mainOutputKw = this.assumptions.mainArrayNominalCapacityKw * input.sunlightFraction * input.mainAvailabilityFraction * this.assumptions.powerPathEfficiency;
    const irosaOutputKw = this.assumptions.irosaNominalCapacityKw * input.sunlightFraction * input.irosaAvailabilityFraction * this.assumptions.powerPathEfficiency;
    const totalGenerationKw = mainOutputKw + irosaOutputKw;
    const netPowerKw = totalGenerationKw - input.stationLoadKw;
    const reserveDeltaPercent = (netPowerKw * input.timestepSeconds * 100) / (SECONDS_PER_HOUR * this.assumptions.nominalStorageCapacityKwh);
    const storageSoc = clamp(
      previousStorageSoc + (applyStorageDelta ? reserveDeltaPercent : 0),
      this.assumptions.minimumReservePercent,
      this.assumptions.maximumReservePercent,
    );
    const status = storageSoc <= this.assumptions.criticalReservePercent
      ? 'critical'
      : storageSoc <= this.assumptions.warningReservePercent
        ? 'warning'
        : 'nominal';
    const mode = modeForScenario(scenarioDefinition);
    return PowerBudgetState.parse({
      mode,
      scenarioId: scenarioDefinition?.id ?? null,
      simulationTimeSeconds: timeSeconds,
      sunlightFraction: input.sunlightFraction,
      mainAvailabilityFraction: input.mainAvailabilityFraction,
      irosaAvailabilityFraction: input.irosaAvailabilityFraction,
      mainOutputKw,
      irosaOutputKw,
      totalGenerationKw,
      stationLoadKw: input.stationLoadKw,
      netPowerKw,
      storageSoc,
      status,
      source: 'simulation',
      isSimulated: true,
      basis: 'simulation-assumption',
      explanation: scenarioDefinition
        ? `${simulationExplanation} Active scenario: ${scenarioDefinition.name}.`
        : simulationExplanation,
    });
  }

  getState(): PowerBudgetStateType {
    return clone(this.state);
  }

  reset(): PowerBudgetStateType {
    this.activeScenario = null;
    this.state = this.buildState(0, this.assumptions.initialReservePercent, null, false);
    return this.getState();
  }

  activateScenario(scenarioId: string): PowerBudgetStateType {
    const selected = this.scenarios.find((candidate) => candidate.id === scenarioId);
    if (!selected) throw new Error(`Unknown power-budget scenario: ${scenarioId}`);
    this.activeScenario = selected;
    this.state = this.buildState(0, this.assumptions.initialReservePercent, selected, false);
    return this.getState();
  }

  /** Alias used by the existing simulation workbench conventions. */
  activate(scenarioId: string): PowerBudgetStateType {
    return this.activateScenario(scenarioId);
  }

  advance(steps = 1): PowerBudgetStateType {
    if (!Number.isInteger(steps) || steps < 1 || steps > this.assumptions.maxStepsPerAdvance) {
      throw new Error(`advance steps must be an integer between 1 and ${this.assumptions.maxStepsPerAdvance}`);
    }
    const durationLimit = Math.min(
      this.assumptions.maxSimulationDurationSeconds,
      this.activeScenario?.maxDurationSeconds ?? this.assumptions.maxSimulationDurationSeconds,
    );
    const requestedTime = this.state.simulationTimeSeconds + steps * this.input.timestepSeconds;
    if (requestedTime > durationLimit) throw new Error(`simulation time cannot exceed ${durationLimit} seconds for the active power-budget scenario`);

    let next = this.state;
    for (let index = 0; index < steps; index += 1) {
      const nextTime = next.simulationTimeSeconds + this.input.timestepSeconds;
      next = this.buildState(nextTime, next.storageSoc, this.activeScenario);
    }
    this.state = next;
    return this.getState();
  }
}

export const defaultPowerBudgetEngine = new PowerBudgetEngine();

export function createPowerBudgetEngine(options: PowerBudgetEngineOptions = {}): PowerBudgetEngine {
  return new PowerBudgetEngine(options);
}

export function getPowerBudgetScenarioDefinitions(
  scenarios: readonly PowerBudgetScenarioType[] = POWER_BUDGET_SCENARIOS,
): PowerBudgetScenarioType[] {
  return scenarios.map((item) => clone(item));
}
