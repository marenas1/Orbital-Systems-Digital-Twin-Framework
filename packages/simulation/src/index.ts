import {
  DomainId,
  RequirementEvaluation,
  ScenarioDefinition,
  SimulationAlert,
  SimulationDefinition,
  SimulationState,
  SimulationTelemetryDefinition,
  SimulationThreshold,
  TelemetrySample,
} from '@orbital/domain';
import type { GraphNode, GraphSnapshot } from '@orbital/domain';
import { eclssSeedGraph, epsSeedGraph, EPS_SYSTEM_ID } from '@orbital/graph-data';

export const ATMOSPHERE_SYSTEM_ID = 'system-atmosphere';
export { EPS_SYSTEM_ID };
export const DEFAULT_STEP_SECONDS = 60;
export const MAX_ADVANCE_STEPS = 60;
export const MAX_SIMULATION_TIME_SECONDS = 3600;

const REQUIREMENTS = {
  diluent: 'requirement-atmosphere-diluent-gas',
  oxygen: 'requirement-atmosphere-oxygen-partial-pressure',
  carbonDioxide: 'requirement-atmosphere-carbon-dioxide',
  totalPressure: 'requirement-atmosphere-total-pressure',
  pressureRate: 'requirement-atmosphere-pressure-change-rate',
  contamination: 'requirement-atmosphere-gaseous-contamination',
  particulate: 'requirement-atmosphere-particulate-matter',
  microbial: 'requirement-atmosphere-microbial-safety',
  singleFailure: 'requirement-atmosphere-single-failure-tolerance',
  twoFailure: 'requirement-atmosphere-two-failure-tolerance',
} as const;

const TELEMETRY = {
  totalPressure: 'telemetry-cabin-total-pressure',
  oxygen: 'telemetry-oxygen-partial-pressure',
  carbonDioxide: 'telemetry-carbon-dioxide-partial-pressure',
  nitrogen: 'telemetry-nitrogen-partial-pressure',
  hydrogen: 'telemetry-hydrogen-partial-pressure',
  methane: 'telemetry-methane-partial-pressure',
  traceContaminant: 'telemetry-trace-contaminant-load',
  cdraDifferential: 'telemetry-cdra-differential-pressure',
  ogaProduction: 'telemetry-oga-oxygen-production',
  humidity: 'telemetry-cabin-humidity',
  temperature: 'telemetry-cabin-temperature',
  particulate: 'telemetry-particulate-load',
  smoke: 'telemetry-smoke-detection-status',
  pressureRate: 'telemetry-pressure-change-rate',
  airQuality: 'telemetry-air-quality-monitor-status',
} as const;

export const simulationChannelRoles: Readonly<Record<string, 'direct' | 'derived' | 'nominal'>> = {
  [TELEMETRY.ogaProduction]: 'direct',
  [TELEMETRY.cdraDifferential]: 'direct',
  [TELEMETRY.pressureRate]: 'direct',
  [TELEMETRY.oxygen]: 'derived',
  [TELEMETRY.carbonDioxide]: 'derived',
  [TELEMETRY.totalPressure]: 'derived',
  [TELEMETRY.nitrogen]: 'nominal',
  [TELEMETRY.hydrogen]: 'nominal',
  [TELEMETRY.methane]: 'nominal',
  [TELEMETRY.traceContaminant]: 'nominal',
  [TELEMETRY.humidity]: 'nominal',
  [TELEMETRY.temperature]: 'nominal',
  [TELEMETRY.particulate]: 'nominal',
  [TELEMETRY.smoke]: 'nominal',
  [TELEMETRY.airQuality]: 'nominal',
};

function threshold(
  channelId: string,
  warning: { min?: number; max?: number },
  critical: { min?: number; max?: number },
  basis: SimulationThreshold['basis'],
  rationale: string,
  requirementId?: string,
): SimulationThreshold {
  return SimulationThreshold.parse({ channelId, warning, critical, basis, rationale, requirementId });
}

export const simulationThresholds: SimulationThreshold[] = [
  threshold(TELEMETRY.totalPressure, { min: 34.5, max: 103 }, { min: 30, max: 110 }, 'requirement', 'Critical and warning bounds demonstrate the reviewed total-pressure requirement.', REQUIREMENTS.totalPressure),
  threshold(TELEMETRY.oxygen, { min: 145, max: 155 }, { min: 140, max: 160 }, 'requirement', 'The critical range follows the reviewed oxygen partial-pressure target; warning is an illustrative early margin.', REQUIREMENTS.oxygen),
  threshold(TELEMETRY.carbonDioxide, { max: 2.5 }, { max: 3 }, 'requirement', 'The critical maximum follows the reviewed 3 mmHg CO2 requirement; warning is an illustrative early margin.', REQUIREMENTS.carbonDioxide),
  threshold(TELEMETRY.pressureRate, { max: 10 }, { max: 13.5 }, 'requirement', 'The critical maximum follows the reviewed pressure-change-rate limit; warning is an illustrative early margin.', REQUIREMENTS.pressureRate),
  threshold(TELEMETRY.traceContaminant, { max: 2.5 }, { max: 3 }, 'simulation-assumption', 'Illustrative demonstration threshold; applicable contaminant limits are not collapsed into one value.', REQUIREMENTS.contamination),
  threshold(TELEMETRY.particulate, { max: 2.5 }, { max: 3 }, 'requirement', 'The critical maximum follows the reviewed total-dust threshold; warning is an illustrative early margin.', REQUIREMENTS.particulate),
  threshold(TELEMETRY.ogaProduction, { min: 0.25 }, { min: 0.1 }, 'simulation-assumption', 'Illustrative production-availability alert for the simulated OGA shutdown overlay.'),
  threshold(TELEMETRY.cdraDifferential, { max: 7 }, { max: 9 }, 'simulation-assumption', 'Illustrative CDRA degradation thresholds; no certification limit is claimed.'),
];

const expectedAlert = (scenario: string, channel: string, severity: 'warning' | 'critical') =>
  `alert-${scenario.replace(/^scenario-/, '')}-${channel.replace(/^telemetry-/, '')}-${severity}`;

export const simulationScenarios: ScenarioDefinition[] = [
  ScenarioDefinition.parse({
    id: 'scenario-oga-shutdown',
    name: 'Simulated OGA shutdown',
    failureScenarioId: 'failure-oga-shutdown',
    description: 'A bounded demonstration overlay that stops simulated OGA production and lowers oxygen partial pressure.',
    durationSeconds: 600,
    effects: [
      { channelId: TELEMETRY.ogaProduction, mode: 'step', stepValue: 0 },
      { channelId: TELEMETRY.oxygen, mode: 'ramp', startValue: 150, endValue: 130, afterSeconds: 60 },
    ],
    expectedAlertIds: [
      expectedAlert('scenario-oga-shutdown', TELEMETRY.oxygen, 'warning'),
      expectedAlert('scenario-oga-shutdown', TELEMETRY.oxygen, 'critical'),
    ],
    expectedRequirementIds: [REQUIREMENTS.oxygen],
  }),
  ScenarioDefinition.parse({
    id: 'scenario-cdra-degradation',
    name: 'Simulated CDRA degradation',
    failureScenarioId: 'failure-cdra-differential-pressure',
    description: 'A bounded demonstration overlay that raises CDRA differential pressure and carbon dioxide partial pressure.',
    durationSeconds: 600,
    effects: [
      { channelId: TELEMETRY.cdraDifferential, mode: 'ramp', startValue: 4, endValue: 10, afterSeconds: 60 },
      { channelId: TELEMETRY.carbonDioxide, mode: 'ramp', startValue: 1.5, endValue: 4, afterSeconds: 60 },
    ],
    expectedAlertIds: [
      expectedAlert('scenario-cdra-degradation', TELEMETRY.carbonDioxide, 'warning'),
      expectedAlert('scenario-cdra-degradation', TELEMETRY.carbonDioxide, 'critical'),
    ],
    expectedRequirementIds: [REQUIREMENTS.carbonDioxide],
  }),
  ScenarioDefinition.parse({
    id: 'scenario-rapid-depressurization',
    name: 'Simulated rapid depressurization',
    failureScenarioId: 'failure-acs-rapid-depressurization',
    description: 'A deterministic demonstration overlay that creates a pressure-rate excursion and lowers cabin and oxygen pressure.',
    durationSeconds: 600,
    effects: [
      { channelId: TELEMETRY.pressureRate, mode: 'step', stepValue: 20 },
      { channelId: TELEMETRY.totalPressure, mode: 'ramp', startValue: 101, endValue: 20, afterSeconds: 60 },
      { channelId: TELEMETRY.oxygen, mode: 'ramp', startValue: 150, endValue: 25.5, afterSeconds: 60 },
    ],
    expectedAlertIds: [
      expectedAlert('scenario-rapid-depressurization', TELEMETRY.pressureRate, 'critical'),
      expectedAlert('scenario-rapid-depressurization', TELEMETRY.totalPressure, 'warning'),
      expectedAlert('scenario-rapid-depressurization', TELEMETRY.totalPressure, 'critical'),
    ],
    expectedRequirementIds: [REQUIREMENTS.pressureRate, REQUIREMENTS.totalPressure, REQUIREMENTS.oxygen],
  }),
];

/** EPS telemetry IDs are intentionally kept separate from the atmosphere
 * catalog. Their ranges are bounded simulation assumptions derived from the
 * source-backed architecture metadata; they are not ISS telemetry limits. */
export const EPS_TELEMETRY = {
  arrayOutput: 'telemetry-eps-array-output',
  channelCurrent: 'telemetry-eps-channel-current',
  batterySoc: 'telemetry-eps-battery-state-of-charge',
  busVoltage: 'telemetry-eps-bus-voltage',
} as const;

export const EPS_REQUIREMENTS = {
  architecture: 'requirement-eps-architecture-boundary',
  applicability: 'requirement-eps-applicability-filter',
  batteryTransition: 'requirement-eps-battery-transition',
} as const;

export const epsSimulationThresholds: SimulationThreshold[] = [
  threshold(EPS_TELEMETRY.arrayOutput, { min: 30 }, { min: 10 }, 'simulation-assumption', 'Illustrative output-availability bounds for deterministic EPS demonstration.', EPS_REQUIREMENTS.architecture),
  threshold(EPS_TELEMETRY.channelCurrent, { min: 30 }, { min: 10 }, 'simulation-assumption', 'Illustrative channel-current bounds derived from the reviewed historical channel model; no certified electrical limit is claimed.', EPS_REQUIREMENTS.architecture),
  threshold(EPS_TELEMETRY.batterySoc, { min: 30 }, { min: 15 }, 'simulation-assumption', 'Illustrative storage state-of-charge boundary for deterministic scenario testing; no live battery inventory is asserted.', EPS_REQUIREMENTS.batteryTransition),
  threshold(EPS_TELEMETRY.busVoltage, { min: 110, max: 130 }, { min: 105, max: 135 }, 'simulation-assumption', 'Illustrative bus-voltage bounds for a bounded PMAD path; this is not certified electrical analysis.', EPS_REQUIREMENTS.architecture),
];

export const epsSimulationScenarios: ScenarioDefinition[] = [
  ScenarioDefinition.parse({
    id: 'scenario-eps-power-channel-unavailable',
    name: 'Simulated EPS power channel unavailable',
    failureScenarioId: 'failure-eps-power-channel-unavailable',
    description: 'A bounded deterministic overlay that makes one modeled generation channel unavailable while preserving only reviewed EPS graph paths.',
    durationSeconds: 600,
    effects: [
      { channelId: EPS_TELEMETRY.channelCurrent, mode: 'step', stepValue: 0 },
      { channelId: EPS_TELEMETRY.arrayOutput, mode: 'ramp', startValue: 60, endValue: 20, afterSeconds: 60 },
    ],
    expectedAlertIds: [
      expectedAlert('scenario-eps-power-channel-unavailable', EPS_TELEMETRY.channelCurrent, 'critical'),
      expectedAlert('scenario-eps-power-channel-unavailable', EPS_TELEMETRY.arrayOutput, 'warning'),
      expectedAlert('scenario-eps-power-channel-unavailable', EPS_TELEMETRY.arrayOutput, 'critical'),
    ],
    expectedRequirementIds: [EPS_REQUIREMENTS.architecture],
  }),
  ScenarioDefinition.parse({
    id: 'scenario-eps-battery-storage-unavailable',
    name: 'Simulated EPS battery storage unavailable',
    failureScenarioId: 'failure-eps-battery-storage-unavailable',
    description: 'A bounded deterministic overlay that drives modeled battery state of charge to its storage-unavailable boundary.',
    durationSeconds: 600,
    effects: [
      { channelId: EPS_TELEMETRY.batterySoc, mode: 'step', stepValue: 0 },
      { channelId: EPS_TELEMETRY.busVoltage, mode: 'ramp', startValue: 120, endValue: 108, afterSeconds: 60 },
    ],
    expectedAlertIds: [
      expectedAlert('scenario-eps-battery-storage-unavailable', EPS_TELEMETRY.batterySoc, 'critical'),
      expectedAlert('scenario-eps-battery-storage-unavailable', EPS_TELEMETRY.busVoltage, 'warning'),
    ],
    expectedRequirementIds: [EPS_REQUIREMENTS.batteryTransition],
  }),
  ScenarioDefinition.parse({
    id: 'scenario-eps-distribution-unit-unavailable',
    name: 'Simulated EPS distribution unit unavailable',
    failureScenarioId: 'failure-eps-distribution-unit-unavailable',
    description: 'A bounded deterministic overlay that interrupts the modeled DCSU/MBSU/RPCM path to the abstract station load.',
    durationSeconds: 600,
    effects: [
      { channelId: EPS_TELEMETRY.busVoltage, mode: 'step', stepValue: 0 },
      { channelId: EPS_TELEMETRY.channelCurrent, mode: 'ramp', startValue: 100, endValue: 0, afterSeconds: 60 },
    ],
    expectedAlertIds: [
      expectedAlert('scenario-eps-distribution-unit-unavailable', EPS_TELEMETRY.busVoltage, 'critical'),
      expectedAlert('scenario-eps-distribution-unit-unavailable', EPS_TELEMETRY.channelCurrent, 'warning'),
      expectedAlert('scenario-eps-distribution-unit-unavailable', EPS_TELEMETRY.channelCurrent, 'critical'),
    ],
    expectedRequirementIds: [EPS_REQUIREMENTS.architecture],
  }),
];

function telemetryDefinition(node: GraphNode): SimulationTelemetryDefinition {
  const range = node.properties.nominalRange;
  return SimulationTelemetryDefinition.parse({
    channelId: node.id,
    metric: node.properties.metric,
    unit: node.properties.unit,
    nominalRange: range,
    role: simulationChannelRoles[node.id] ?? 'nominal',
    basis: typeof node.properties.rangeBasis === 'string' ? node.properties.rangeBasis : 'simulation-assumption',
    explanation: typeof node.properties.truthExplanation === 'string' ? node.properties.truthExplanation : 'Deterministic simulation range; not live ISS telemetry.',
  });
}

/** Build a definition from the reviewed graph and reject malformed catalogs before startup. */
export function createSimulationDefinition(graph: GraphSnapshot = eclssSeedGraph): SimulationDefinition {
  const telemetryNodes = graph.nodes.filter((node) => node.entityType === 'TelemetryChannel');
  const graphIds = new Set(graph.nodes.map((node) => node.id));
  if (telemetryNodes.some((node) => node.properties.isSimulated !== true)) throw new Error('Simulation requires every telemetry channel to be marked isSimulated');
  const telemetryDefinitions = telemetryNodes.map(telemetryDefinition);
  if (telemetryDefinitions.length !== 15) throw new Error(`Simulation requires exactly 15 telemetry channels (found ${telemetryDefinitions.length})`);
  const channelIds = new Set(telemetryDefinitions.map((item) => item.channelId));
  if (channelIds.size !== telemetryDefinitions.length) throw new Error('Simulation telemetry definitions contain duplicate channel IDs');
  for (const item of simulationThresholds) if (!channelIds.has(item.channelId)) throw new Error(`Simulation threshold references unknown channel ${item.channelId}`);
  const requirementIds = [...new Set(simulationThresholds.map((item) => item.requirementId).filter((id): id is string => Boolean(id)))];
  const definition = SimulationDefinition.parse({
    systemId: ATMOSPHERE_SYSTEM_ID,
    telemetryDefinitions,
    thresholds: simulationThresholds,
    requirementIds: [...new Set([...requirementIds, ...Object.values(REQUIREMENTS)])],
    scenarios: simulationScenarios,
    stepSeconds: DEFAULT_STEP_SECONDS,
    maxAdvanceSteps: MAX_ADVANCE_STEPS,
    maxSimulationTimeSeconds: MAX_SIMULATION_TIME_SECONDS,
  });
  for (const requirementId of definition.requirementIds) if (!graphIds.has(requirementId)) throw new Error(`Simulation requirement references unknown graph node ${requirementId}`);
  for (const scenario of definition.scenarios) if (!graphIds.has(scenario.failureScenarioId)) throw new Error(`Simulation scenario references unknown failure node ${scenario.failureScenarioId}`);
  validateSimulationDefinition(definition);
  return definition;
}

export const defaultSimulationDefinition = createSimulationDefinition();

/** Build the EPS definition from the reviewed EPS fixture. */
export function createEpsSimulationDefinition(graph: GraphSnapshot = epsSeedGraph): SimulationDefinition {
  const telemetryNodes = graph.nodes.filter((node) => node.entityType === 'TelemetryChannel');
  const graphIds = new Set(graph.nodes.map((node) => node.id));
  if (telemetryNodes.some((node) => node.properties.isSimulated !== true)) throw new Error('EPS simulation requires every telemetry channel to be marked isSimulated');
  const telemetryDefinitions = telemetryNodes.map(telemetryDefinition);
  if (telemetryDefinitions.length !== 4) throw new Error(`EPS simulation requires exactly 4 telemetry channels (found ${telemetryDefinitions.length})`);
  const definition = SimulationDefinition.parse({
    systemId: EPS_SYSTEM_ID,
    telemetryDefinitions,
    thresholds: epsSimulationThresholds,
    requirementIds: Object.values(EPS_REQUIREMENTS),
    scenarios: epsSimulationScenarios,
    stepSeconds: DEFAULT_STEP_SECONDS,
    maxAdvanceSteps: MAX_ADVANCE_STEPS,
    maxSimulationTimeSeconds: MAX_SIMULATION_TIME_SECONDS,
  });
  for (const requirementId of definition.requirementIds) if (!graphIds.has(requirementId)) throw new Error(`EPS simulation requirement references unknown graph node ${requirementId}`);
  for (const scenario of definition.scenarios) if (!graphIds.has(scenario.failureScenarioId)) throw new Error(`EPS simulation scenario references unknown failure node ${scenario.failureScenarioId}`);
  validateSimulationDefinition(definition);
  return definition;
}

export const defaultEpsSimulationDefinition = createEpsSimulationDefinition();

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function midpoint(range: { min: number; max: number }): number {
  return (range.min + range.max) / 2;
}

function outside(value: number, range: { min?: number; max?: number }): boolean {
  return (range.min !== undefined && value < range.min) || (range.max !== undefined && value > range.max);
}

function effectValue(effect: ScenarioDefinition['effects'][number], time: number, duration: number, nominal: number): number {
  const after = effect.afterSeconds ?? 0;
  if (time < after) return nominal;
  if (effect.mode === 'step') return effect.stepValue ?? nominal;
  const start = effect.startValue ?? nominal;
  if (effect.mode === 'hold') return start;
  const end = effect.endValue ?? start;
  const rampDuration = Math.max(1, duration - after);
  const ratio = Math.min(1, Math.max(0, (time - after) / rampDuration));
  return start + (end - start) * ratio;
}

function alertId(scenarioId: string | null, channelId: string, severity: 'warning' | 'critical'): string {
  if (!scenarioId) return `alert-nominal-${channelId.replace(/^telemetry-/, '')}-${severity}`;
  return expectedAlert(scenarioId, channelId, severity);
}

function buildAlert(
  sample: TelemetrySample,
  severity: 'warning' | 'critical',
  simulationThreshold: SimulationThreshold,
): SimulationAlert {
  const basis = simulationThreshold.basis === 'requirement' ? `reviewed requirement ${simulationThreshold.requirementId}` : 'project simulation assumption';
  return {
    id: alertId(sample.scenarioId, sample.channelId, severity),
    channelId: sample.channelId,
    severity,
    message: `${sample.metric} is ${severity} at ${sample.value} ${sample.unit}; basis: ${basis}.`,
    simulationTimeSeconds: sample.simulationTimeSeconds,
    scenarioId: sample.scenarioId,
    acknowledged: false,
    source: 'simulation',
  };
}

function evaluateRequirements(
  definition: SimulationDefinition,
  samples: TelemetrySample[],
): RequirementEvaluation[] {
  const evaluations: RequirementEvaluation[] = [];
  for (const requirementId of definition.requirementIds) {
    const thresholds = definition.thresholds.filter((item) => item.requirementId === requirementId);
    const supportingChannelIds = thresholds.map((item) => item.channelId);
    const relatedSamples = samples.filter((sample) => supportingChannelIds.includes(sample.channelId));
    if (relatedSamples.length === 0) {
      evaluations.push({
        requirementId,
        state: 'not-evaluated',
        evaluatedAtSimulationTimeSeconds: samples[0]?.simulationTimeSeconds ?? 0,
        supportingChannelIds,
        explanation: 'Simulated check not evaluated because no configured supporting channel is available.',
        source: 'simulation',
      });
      continue;
    }
    const worst = relatedSamples.some((sample) => sample.status === 'critical') ? 'violated' : relatedSamples.some((sample) => sample.status === 'warning') ? 'warning' : 'satisfied';
    const bases = thresholds.map((item) => item.basis).join(', ');
    evaluations.push({
      requirementId,
      state: worst,
      evaluatedAtSimulationTimeSeconds: relatedSamples[0].simulationTimeSeconds,
      supportingChannelIds,
      explanation: `Simulated check against reviewed requirement ${requirementId}; threshold basis: ${bases}. This result is not a compliance certification.`,
      source: 'simulation',
    });
  }
  return evaluations;
}

function deriveRuntime(
  definition: SimulationDefinition,
  scenario: ScenarioDefinition | null,
  time: number,
): Pick<SimulationState, 'samples' | 'alerts' | 'evaluations'> {
  const effects = new Map((scenario?.effects ?? []).map((effect) => [effect.channelId, effect]));
  const samples = definition.telemetryDefinitions.map((channel): TelemetrySample => {
    const nominal = midpoint(channel.nominalRange);
    const effect = effects.get(channel.channelId);
    const value = effect && scenario ? effectValue(effect, time, scenario.durationSeconds ?? definition.stepSeconds, nominal) : nominal;
    const configured = definition.thresholds.find((item) => item.channelId === channel.channelId);
    const status: TelemetrySample['status'] = configured && outside(value, configured.critical) ? 'critical' : configured && outside(value, configured.warning) ? 'warning' : 'nominal';
    return {
      channelId: channel.channelId,
      metric: channel.metric,
      value,
      unit: channel.unit,
      simulationTimeSeconds: time,
      scenarioId: scenario?.id ?? null,
      status,
      basis: channel.basis,
      explanation: scenario
        ? `${channel.explanation} Scenario ${scenario.id} applies a bounded ${scenario.effects.find((item) => item.channelId === channel.channelId)?.mode ?? 'overlay'} effect; result is not live ISS telemetry.`
        : `${channel.explanation} Result is deterministic and not live ISS telemetry.`,
      source: channel.source,
      isSimulated: true,
    };
  });
  const alerts = samples.flatMap((sample) => {
    const configured = definition.thresholds.find((item) => item.channelId === sample.channelId);
    if (!configured || sample.status === 'nominal' || !scenario) return [];
    return [buildAlert(sample, sample.status, configured)];
  });
  return { samples, alerts, evaluations: evaluateRequirements(definition, samples) };
}

export class SimulationEngine {
  private state: SimulationState;
  readonly definition: SimulationDefinition;

  constructor(definition: SimulationDefinition = defaultSimulationDefinition) {
    this.definition = SimulationDefinition.parse(definition);
    validateSimulationDefinition(this.definition);
    this.state = this.initialStateForDefinition();
  }

  private initialStateForDefinition(): SimulationState {
    const runtime = deriveRuntime(this.definition, null, 0);
    return SimulationState.parse({
      status: 'idle',
      simulationTimeSeconds: 0,
      activeScenarioId: null,
      scenario: null,
      samples: runtime.samples,
      alerts: [],
      evaluations: [],
      basis: 'simulation-assumption',
      explanation: 'Deterministic simulation state; not live ISS telemetry.',
      source: 'simulation',
      isSimulated: true,
    });
  }

  getState(): SimulationState {
    return clone(this.state);
  }

  reset(): SimulationState {
    this.state = this.initialStateForDefinition();
    return this.getState();
  }

  start(): SimulationState {
    const runtime = deriveRuntime(this.definition, this.state.scenario, this.state.simulationTimeSeconds);
    this.state = SimulationState.parse({ ...this.state, status: 'running', ...runtime });
    return this.getState();
  }

  pause(): SimulationState {
    const runtime = deriveRuntime(this.definition, this.state.scenario, this.state.simulationTimeSeconds);
    this.state = SimulationState.parse({ ...this.state, status: 'paused', ...runtime });
    return this.getState();
  }

  activateScenario(scenarioId: string): SimulationState {
    DomainId.parse(scenarioId);
    const scenario = this.definition.scenarios.find((candidate) => candidate.id === scenarioId);
    if (!scenario) throw new Error(`Unknown simulation scenario: ${scenarioId}`);
    const runtime = deriveRuntime(this.definition, scenario, 0);
    this.state = SimulationState.parse({
      status: 'paused',
      simulationTimeSeconds: 0,
      activeScenarioId: scenario.id,
      scenario,
      ...runtime,
      basis: 'simulation-assumption',
      explanation: 'Deterministic simulation state; not live ISS telemetry.',
      source: 'simulation',
      isSimulated: true,
    });
    return this.getState();
  }

  /** Short command alias used by system workbenches; the API retains the
   * explicit `activateFailureScenario` mutation name for compatibility. */
  activate(scenarioId: string): SimulationState {
    return this.activateScenario(scenarioId);
  }

  advance(steps = 1): SimulationState {
    if (!Number.isInteger(steps) || steps < 1 || steps > this.definition.maxAdvanceSteps) {
      throw new Error(`advance steps must be an integer between 1 and ${this.definition.maxAdvanceSteps}`);
    }
    const time = this.state.simulationTimeSeconds + steps * this.definition.stepSeconds;
    if (time > this.definition.maxSimulationTimeSeconds) {
      throw new Error(`simulation time cannot exceed ${this.definition.maxSimulationTimeSeconds} seconds`);
    }
    const runtime = deriveRuntime(this.definition, this.state.scenario, time);
    this.state = SimulationState.parse({ ...this.state, simulationTimeSeconds: time, ...runtime });
    return this.getState();
  }
}

export function validateSimulationDefinition(definition: SimulationDefinition): void {
  if (definition.maxSimulationTimeSeconds < definition.stepSeconds) throw new Error('Simulation safety bound must be at least one fixed step');
  const channelIds = new Set(definition.telemetryDefinitions.map((channel) => channel.channelId));
  if (channelIds.size !== definition.telemetryDefinitions.length) throw new Error('Simulation definition has duplicate telemetry channel IDs');
  for (const thresholdDefinition of definition.thresholds) {
    if (!channelIds.has(thresholdDefinition.channelId)) throw new Error(`Simulation threshold references unknown channel ${thresholdDefinition.channelId}`);
    if (thresholdDefinition.basis === 'requirement' && !thresholdDefinition.requirementId) throw new Error(`Requirement threshold ${thresholdDefinition.channelId} is missing requirementId`);
    if (thresholdDefinition.requirementId && !definition.requirementIds.includes(thresholdDefinition.requirementId)) throw new Error(`Simulation threshold references unknown requirement ${thresholdDefinition.requirementId}`);
  }
  const scenarioIds = new Set<string>();
  for (const scenario of definition.scenarios) {
    if (scenarioIds.has(scenario.id)) throw new Error(`Simulation definition has duplicate scenario ID ${scenario.id}`);
    scenarioIds.add(scenario.id);
    for (const effect of scenario.effects) if (!channelIds.has(effect.channelId)) throw new Error(`Scenario ${scenario.id} references unknown channel ${effect.channelId}`);
    for (const requirementId of scenario.expectedRequirementIds) if (!definition.requirementIds.includes(requirementId)) throw new Error(`Scenario ${scenario.id} references unknown requirement ${requirementId}`);
  }
}

export function getScenarioDefinitions(definition: SimulationDefinition = defaultSimulationDefinition): ScenarioDefinition[] {
  return clone(definition.scenarios);
}

export function getThresholdForChannel(channelId: string, definition: SimulationDefinition = defaultSimulationDefinition): SimulationThreshold | undefined {
  return definition.thresholds.find((item) => item.channelId === channelId);
}

// The focused EPS generation/power-budget engine is intentionally separate
// from the legacy channel-oriented SimulationEngine above.  Re-exporting it
// here keeps the package entrypoint stable for API and web consumers.
export * from './power-budget.js';
