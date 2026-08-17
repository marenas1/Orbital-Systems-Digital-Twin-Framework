import { z } from 'zod';

/** The confidence of a claim in the digital twin. */
export const EvidenceLevel = z.enum(['low', 'medium', 'high']);
export type EvidenceLevel = z.infer<typeof EvidenceLevel>;

export const EvidenceKind = z.enum([
  'document',
  'telemetry',
  'test-result',
  'operator-note',
  'simulation',
]);
export type EvidenceKind = z.infer<typeof EvidenceKind>;

/** Source-state labels used by system-specific graph fixtures.  They remain
 * separate from applicability: a historical fact can still be documented,
 * while a current simulation value is explicitly simulated. */
export const TruthClass = z.enum(['documented', 'inferred', 'simulated', 'illustrative']);
export type TruthClass = z.infer<typeof TruthClass>;

export const ApplicabilityStatus = z.enum(['current', 'historical', 'configuration-limited']);
export type ApplicabilityStatus = z.infer<typeof ApplicabilityStatus>;

/** Domain IDs are stable, URL-safe, and intentionally boring. */
export const DomainId = z
  .string()
  .min(1)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'must be a kebab-case domain ID');
export type DomainId = z.infer<typeof DomainId>;

/** A traceable source for a domain fact or graph relationship. */
export const EvidenceRecord = z.object({
  id: DomainId,
  title: z.string().min(1),
  kind: EvidenceKind,
  level: EvidenceLevel,
  source: z.string().min(1),
  uri: z.string().url().optional(),
  locator: z.string().optional(),
  excerpt: z.string().optional(),
  retrievedAt: z.string().datetime().optional(),
});
export type EvidenceRecord = z.infer<typeof EvidenceRecord>;

const EntityBase = {
  id: DomainId,
  name: z.string().min(1),
  description: z.string().optional(),
  evidence: z.array(EvidenceRecord).default([]),
};

export const System = z.object({
  ...EntityBase,
  kind: z.literal('System'),
});
export type System = z.infer<typeof System>;

export const Subsystem = z.object({
  ...EntityBase,
  kind: z.literal('Subsystem'),
  systemId: DomainId,
});
export type Subsystem = z.infer<typeof Subsystem>;

export const Component = z.object({
  ...EntityBase,
  kind: z.literal('Component'),
  subsystemId: DomainId,
  partNumber: z.string().optional(),
  criticality: z.enum(['low', 'medium', 'high', 'critical']).default('medium'),
  lifecycleStatus: z
    .enum(['current', 'historic', 'proposed', 'assumed', 'simulated'])
    .default('current'),
});
export type Component = z.infer<typeof Component>;

export const Resource = z.object({
  ...EntityBase,
  kind: z.literal('Resource'),
  unit: z.string().min(1),
  resourceType: z.enum(['consumable', 'capacity', 'environmental']),
  quantity: z.number().nonnegative().optional(),
  quantityUnit: z.string().min(1).optional(),
});
export type Resource = z.infer<typeof Resource>;

export const Requirement = z.object({
  ...EntityBase,
  kind: z.literal('Requirement'),
  statement: z.string().min(1),
  verificationMethod: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'critical']).default('high'),
  status: z.enum(['proposed', 'active', 'verified', 'deferred']).default('active'),
  verificationStatus: z.enum(['unverified', 'planned', 'verified']).default('unverified'),
});
export type Requirement = z.infer<typeof Requirement>;

export const TelemetryChannel = z.object({
  ...EntityBase,
  kind: z.literal('TelemetryChannel'),
  metric: z.string().min(1),
  unit: z.string().min(1),
  nominalRange: z
    .object({ min: z.number(), max: z.number() })
    .refine((range) => range.min <= range.max, 'minimum must not exceed maximum'),
  cadenceSeconds: z.number().positive().optional(),
  isSimulated: z.boolean().default(false),
});
export type TelemetryChannel = z.infer<typeof TelemetryChannel>;

export const FailureScenario = z.object({
  ...EntityBase,
  kind: z.literal('FailureScenario'),
  trigger: z.string().min(1),
  effects: z.array(z.string().min(1)).min(1),
  mitigations: z.array(z.string().min(1)).default([]),
  severity: z.enum(['low', 'medium', 'high', 'critical']).default('high'),
  mitigationReferences: z.array(DomainId).default([]),
});
export type FailureScenario = z.infer<typeof FailureScenario>;

export const EntityKind = z.enum([
  'System',
  'Subsystem',
  'Component',
  'Resource',
  'Requirement',
  'TelemetryChannel',
  'FailureScenario',
]);
export type EntityKind = z.infer<typeof EntityKind>;

export const RelationshipType = z.enum([
  'CONTAINS',
  'CONNECTS_TO',
  'SUPPLIES',
  // EPS power-flow relationships.  Atmosphere consumers can continue to use
  // the original relationship vocabulary; these additions are intentionally
  // generic so the shared graph contract can represent reviewed electrical
  // paths without introducing a second edge schema.
  'GENERATES',
  'CHARGES',
  'ROUTES_THROUGH',
  'DISTRIBUTES_TO',
  'POWERS',
  'MONITORS',
  'DEPENDS_ON',
  'HAS_REQUIREMENT',
  'HAS_TELEMETRY',
  'HAS_FAILURE_MODE',
]);
export type RelationshipType = z.infer<typeof RelationshipType>;

/** The stable node shape returned by the API and consumed by the graph UI. */
export const GraphNode = z.object({
  id: DomainId,
  label: z.string().min(1),
  name: z.string().min(1),
  entityType: EntityKind,
  evidence: z.array(EvidenceRecord).default([]),
  /** Optional top-level provenance fields; legacy Atmosphere records continue
   * to carry their metadata in `properties`. */
  truthClass: TruthClass.optional(),
  applicability: ApplicabilityStatus.optional(),
  properties: z.record(z.unknown()).default({}),
});
export type GraphNode = z.infer<typeof GraphNode>;

export const GraphEdge = z.object({
  id: DomainId,
  source: DomainId,
  target: DomainId,
  relationship: RelationshipType,
  label: z.string().min(1),
  evidence: z.array(EvidenceRecord).default([]),
  truthClass: TruthClass.optional(),
  applicability: ApplicabilityStatus.optional(),
  properties: z.record(z.unknown()).default({}),
  direction: z.enum(['directed', 'undirected']).default('directed'),
  rationale: z.string().optional(),
  assumptions: z.array(z.string().min(1)).default([]),
});
export type GraphEdge = z.infer<typeof GraphEdge>;

export const GraphSnapshot = z.object({
  nodes: z.array(GraphNode),
  edges: z.array(GraphEdge),
});
export type GraphSnapshot = z.infer<typeof GraphSnapshot>;

export const NeighborhoodInput = z.object({
  componentId: DomainId,
  depth: z.number().int().min(1).max(3).default(1),
});
export type NeighborhoodInput = z.infer<typeof NeighborhoodInput>;

/** Runtime-only simulation contracts. These never replace reviewed graph entities. */
export const SimulationSource = z.literal('simulation');
export type SimulationSource = z.infer<typeof SimulationSource>;

export const TelemetrySampleStatus = z.enum(['nominal', 'warning', 'critical']);
export type TelemetrySampleStatus = z.infer<typeof TelemetrySampleStatus>;

export const TelemetrySample = z.object({
  channelId: DomainId,
  metric: z.string().min(1),
  value: z.number().finite(),
  unit: z.string().min(1),
  simulationTimeSeconds: z.number().int().nonnegative(),
  scenarioId: DomainId.nullable(),
  status: TelemetrySampleStatus,
  /** Provenance for the generated value; this is never a live telemetry feed. */
  basis: z.string().min(1).default('simulation-assumption'),
  explanation: z.string().min(1).default('Deterministic simulation sample; not live ISS telemetry.'),
  source: SimulationSource,
  isSimulated: z.literal(true),
});
export type TelemetrySample = z.infer<typeof TelemetrySample>;

const ThresholdRange = z
  .object({
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
  })
  .superRefine((range, context) => {
    if (range.min === undefined && range.max === undefined) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'at least one threshold bound is required' });
    }
    if (range.min !== undefined && range.max !== undefined && range.min > range.max) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'threshold minimum must not exceed maximum' });
    }
  });

export const SimulationThreshold = z
  .object({
    channelId: DomainId,
    warning: ThresholdRange,
    critical: ThresholdRange,
    basis: z.enum(['requirement', 'simulation-assumption']),
    requirementId: DomainId.optional(),
    rationale: z.string().min(1),
  })
  .superRefine((threshold, context) => {
    if (threshold.warning.min !== undefined && threshold.critical.min !== undefined && threshold.warning.min < threshold.critical.min) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['warning', 'min'], message: 'warning minimum must be at or above critical minimum' });
    }
    if (threshold.warning.max !== undefined && threshold.critical.max !== undefined && threshold.warning.max > threshold.critical.max) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ['warning', 'max'], message: 'warning maximum must be at or below critical maximum' });
    }
  });
export type SimulationThreshold = z.infer<typeof SimulationThreshold>;

export const AlertSeverity = z.enum(['warning', 'critical']);
export type AlertSeverity = z.infer<typeof AlertSeverity>;

export const SimulationAlert = z.object({
  id: DomainId,
  channelId: DomainId,
  severity: AlertSeverity,
  message: z.string().min(1),
  simulationTimeSeconds: z.number().int().nonnegative(),
  scenarioId: DomainId.nullable(),
  acknowledged: z.boolean(),
  source: SimulationSource,
});
export type SimulationAlert = z.infer<typeof SimulationAlert>;

export const RequirementEvaluationState = z.enum(['satisfied', 'warning', 'violated', 'not-evaluated']);
export type RequirementEvaluationState = z.infer<typeof RequirementEvaluationState>;

export const RequirementEvaluation = z.object({
  requirementId: DomainId,
  state: RequirementEvaluationState,
  evaluatedAtSimulationTimeSeconds: z.number().int().nonnegative(),
  supportingChannelIds: z.array(DomainId),
  explanation: z.string().min(1),
  source: SimulationSource,
});
export type RequirementEvaluation = z.infer<typeof RequirementEvaluation>;

export const ScenarioEffectMode = z.enum(['hold', 'ramp', 'step']);
export type ScenarioEffectMode = z.infer<typeof ScenarioEffectMode>;

export const ScenarioEffect = z
  .object({
    channelId: DomainId,
    mode: ScenarioEffectMode,
    startValue: z.number().finite().optional(),
    endValue: z.number().finite().optional(),
    stepValue: z.number().finite().optional(),
    afterSeconds: z.number().int().nonnegative().optional(),
  })
  .superRefine((effect, context) => {
    if (effect.mode === 'ramp' && (effect.startValue === undefined || effect.endValue === undefined)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'ramp effects require startValue and endValue' });
    }
    if (effect.mode === 'step' && effect.stepValue === undefined) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: 'step effects require stepValue' });
    }
  });
export type ScenarioEffect = z.infer<typeof ScenarioEffect>;

export const ScenarioDefinition = z.object({
  id: DomainId,
  name: z.string().min(1),
  failureScenarioId: DomainId,
  description: z.string().min(1),
  durationSeconds: z.number().int().positive().optional(),
  effects: z.array(ScenarioEffect).min(1),
  expectedAlertIds: z.array(DomainId),
  expectedRequirementIds: z.array(DomainId),
});
export type ScenarioDefinition = z.infer<typeof ScenarioDefinition>;

export const SimulationTelemetryRole = z.enum(['direct', 'derived', 'nominal']);
export type SimulationTelemetryRole = z.infer<typeof SimulationTelemetryRole>;

export const SimulationTelemetryDefinition = z.object({
  channelId: DomainId,
  metric: z.string().min(1),
  unit: z.string().min(1),
  nominalRange: z
    .object({ min: z.number().finite(), max: z.number().finite() })
    .refine((range) => range.min <= range.max, 'nominal minimum must not exceed maximum'),
  role: SimulationTelemetryRole,
  /** Range provenance is explicit so source-backed architecture is not confused
   * with generated values. */
  basis: z.string().min(1).default('simulation-assumption'),
  explanation: z.string().min(1).default('Nominal range is a deterministic simulation assumption.'),
  source: SimulationSource.default('simulation'),
});
export type SimulationTelemetryDefinition = z.infer<typeof SimulationTelemetryDefinition>;

export const SimulationDefinition = z.object({
  systemId: DomainId,
  telemetryDefinitions: z.array(SimulationTelemetryDefinition).min(1),
  thresholds: z.array(SimulationThreshold),
  requirementIds: z.array(DomainId),
  scenarios: z.array(ScenarioDefinition).min(1),
  stepSeconds: z.number().int().positive().default(60),
  maxAdvanceSteps: z.number().int().positive().max(60).default(60),
  maxSimulationTimeSeconds: z.number().int().positive().default(3600),
});
export type SimulationDefinition = z.infer<typeof SimulationDefinition>;

export const SimulationStatus = z.enum(['idle', 'running', 'paused']);
export type SimulationStatus = z.infer<typeof SimulationStatus>;

export const SimulationState = z.object({
  status: SimulationStatus,
  simulationTimeSeconds: z.number().int().nonnegative(),
  activeScenarioId: DomainId.nullable(),
  scenario: ScenarioDefinition.nullable(),
  samples: z.array(TelemetrySample),
  alerts: z.array(SimulationAlert),
  evaluations: z.array(RequirementEvaluation),
  basis: z.string().min(1).default('simulation-assumption'),
  explanation: z.string().min(1).default('Deterministic simulation state; not live ISS telemetry.'),
  source: SimulationSource,
  isSimulated: z.literal(true),
});
export type SimulationState = z.infer<typeof SimulationState>;

export const SimulationSystemInput = z.object({ systemId: DomainId });
export type SimulationSystemInput = z.infer<typeof SimulationSystemInput>;

export const AdvanceSimulationInput = z.object({
  systemId: DomainId,
  steps: z.number().int().min(1).max(60).default(1),
});
export type AdvanceSimulationInput = z.infer<typeof AdvanceSimulationInput>;

export const ActivateFailureScenarioInput = z.object({
  systemId: DomainId,
  scenarioId: DomainId,
});
export type ActivateFailureScenarioInput = z.infer<typeof ActivateFailureScenarioInput>;

/**
 * Contracts for the EPS generation and power-budget demonstration.
 *
 * These schemas intentionally live beside (rather than inside) the reviewed
 * graph contracts.  A power-budget state is generated runtime data; it is not
 * an EvidenceRecord, a GraphNode, or a source-backed telemetry claim.
 */
export const POWER_BUDGET_MAX_POWER_KW = 1_000;
export const POWER_BUDGET_MAX_TIMESTEP_SECONDS = 3_600;
export const POWER_BUDGET_MAX_SIMULATION_TIME_SECONDS = 3_600;
export const POWER_BUDGET_MAX_LOAD_MULTIPLIER = 4;

const PowerBudgetFraction = z.number().finite().min(0).max(1);
const PowerBudgetPercent = z.number().finite().min(0).max(100);
const PowerBudgetNonNegativePowerKw = z.number().finite().min(0).max(POWER_BUDGET_MAX_POWER_KW);
const PowerBudgetSignedPowerKw = z.number().finite().min(-POWER_BUDGET_MAX_POWER_KW).max(POWER_BUDGET_MAX_POWER_KW);

/** Inputs for one fixed-step power-budget calculation. */
export const PowerBudgetInput = z.object({
  /** Fraction of nominal solar input available to both documented fleets. */
  sunlightFraction: PowerBudgetFraction,
  /** Per-fleet availability overlays.  Zero means unavailable; one is nominal. */
  mainAvailabilityFraction: PowerBudgetFraction,
  irosaAvailabilityFraction: PowerBudgetFraction,
  /** Abstract modeled station demand, not a live ISS load measurement. */
  stationLoadKw: PowerBudgetNonNegativePowerKw,
  /** Fixed step duration.  The simulator separately bounds total run time. */
  timestepSeconds: z
    .number()
    .int()
    .positive()
    .max(POWER_BUDGET_MAX_TIMESTEP_SECONDS),
});
export type PowerBudgetInput = z.infer<typeof PowerBudgetInput>;

export const PowerBudgetScenarioMode = z.enum(['nominal', 'eclipse', 'array-unavailable', 'load-surge']);
export type PowerBudgetScenarioMode = z.infer<typeof PowerBudgetScenarioMode>;

/**
 * A bounded, deterministic overlay for the power-budget engine.  Overlay
 * fields are optional so the nominal mode can leave the base input unchanged;
 * the mode-specific checks below require the field that makes each scenario
 * meaningful.
 */
export const PowerBudgetScenario = z
  .object({
    id: DomainId,
    mode: PowerBudgetScenarioMode,
    name: z.string().min(1),
    description: z.string().min(1),
    sunlightFraction: PowerBudgetFraction.optional(),
    mainAvailabilityFraction: PowerBudgetFraction.optional(),
    irosaAvailabilityFraction: PowerBudgetFraction.optional(),
    stationLoadMultiplier: z
      .number()
      .finite()
      .min(0)
      .max(POWER_BUDGET_MAX_LOAD_MULTIPLIER)
      .optional(),
    maxDurationSeconds: z
      .number()
      .int()
      .positive()
      .max(POWER_BUDGET_MAX_SIMULATION_TIME_SECONDS)
      .default(POWER_BUDGET_MAX_SIMULATION_TIME_SECONDS),
    /** Scenario definitions are simulation overlays, never source evidence. */
    source: SimulationSource,
    isSimulated: z.literal(true),
    basis: z.string().min(1).default('simulation-assumption'),
    explanation: z
      .string()
      .min(1)
      .default('Deterministic power-budget scenario overlay; not live ISS telemetry.'),
  })
  .superRefine((scenario, context) => {
    if (scenario.mode === 'eclipse' && scenario.sunlightFraction === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['sunlightFraction'],
        message: 'eclipse scenarios require a sunlightFraction overlay',
      });
    }
    if (scenario.mode === 'array-unavailable' && scenario.mainAvailabilityFraction === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mainAvailabilityFraction'],
        message: 'array-unavailable scenarios require a mainAvailabilityFraction overlay',
      });
    }
    if (scenario.mode === 'load-surge' && scenario.stationLoadMultiplier === undefined) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['stationLoadMultiplier'],
        message: 'load-surge scenarios require a stationLoadMultiplier overlay',
      });
    }
  });
export type PowerBudgetScenario = z.infer<typeof PowerBudgetScenario>;

/**
 * Generated state for one fixed step.  `storageSoc` is a percentage reserve
 * for the abstract storage bucket (0–100), not a current battery reading.
 * Arithmetic checks prevent malformed engine output from crossing the
 * configured power and simulation-time bounds.
 */
export const PowerBudgetState = z
  .object({
    mode: PowerBudgetScenarioMode,
    scenarioId: DomainId.nullable(),
    simulationTimeSeconds: z
      .number()
      .int()
      .min(0)
      .max(POWER_BUDGET_MAX_SIMULATION_TIME_SECONDS),
    sunlightFraction: PowerBudgetFraction,
    mainAvailabilityFraction: PowerBudgetFraction,
    irosaAvailabilityFraction: PowerBudgetFraction,
    mainOutputKw: PowerBudgetNonNegativePowerKw,
    irosaOutputKw: PowerBudgetNonNegativePowerKw,
    totalGenerationKw: PowerBudgetNonNegativePowerKw,
    stationLoadKw: PowerBudgetNonNegativePowerKw,
    netPowerKw: PowerBudgetSignedPowerKw,
    storageSoc: PowerBudgetPercent,
    status: TelemetrySampleStatus,
    /** Provenance is required for every generated operational value. */
    source: SimulationSource,
    isSimulated: z.literal(true),
    basis: z.string().min(1),
    explanation: z.string().min(1),
  })
  .superRefine((state, context) => {
    const generationDelta = Math.abs(state.totalGenerationKw - (state.mainOutputKw + state.irosaOutputKw));
    if (generationDelta > 1e-6) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['totalGenerationKw'],
        message: 'totalGenerationKw must equal mainOutputKw plus irosaOutputKw',
      });
    }
    const netPowerDelta = Math.abs(state.netPowerKw - (state.totalGenerationKw - state.stationLoadKw));
    if (netPowerDelta > 1e-6) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['netPowerKw'],
        message: 'netPowerKw must equal totalGenerationKw minus stationLoadKw',
      });
    }
  });
export type PowerBudgetState = z.infer<typeof PowerBudgetState>;
