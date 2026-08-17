import { createSchema } from 'graphql-yoga';
import {
  AdvanceSimulationInput,
  ActivateFailureScenarioInput,
  GraphSnapshot,
  NeighborhoodInput,
  PowerBudgetState,
  PowerBudgetScenario,
  SimulationState,
  SimulationSystemInput,
} from '@orbital/domain';
import { DEFAULT_IMPACT_DEPTH, DEFAULT_IMPACT_PATHS, EPS_SYSTEM_ID as IMPACT_EPS_SYSTEM_ID, ImpactAnalysisInput, analyzeImpact } from '@orbital/impact';
import {
  ATMOSPHERE_SYSTEM_ID,
  EPS_SYSTEM_ID,
  PowerBudgetEngine,
  SimulationEngine,
  createPowerBudgetEngine,
  defaultEpsSimulationDefinition,
  getPowerBudgetScenarioDefinitions,
  getScenarioDefinitions,
} from '@orbital/simulation';
import { APPROVED_SYSTEM_IDS, assertApplicability, type GraphApplicability, type GraphStore } from './graph-store.js';

export const typeDefs = /* GraphQL */ `
  type EvidenceRecord {
    id: ID!
    title: String!
    kind: String!
    level: String!
    source: String!
    uri: String
    locator: String
    excerpt: String
    retrievedAt: String
  }
  type GraphNode {
    id: ID!
    label: String!
    name: String!
    entityType: String!
    evidence: [EvidenceRecord!]!
    properties: JSON!
    source: String
    truthClass: String
    applicability: String
  }
  type GraphEdge {
    id: ID!
    source: ID!
    target: ID!
    relationship: String!
    label: String!
    evidence: [EvidenceRecord!]!
    properties: JSON!
    direction: String!
    rationale: String
    assumptions: [String!]!
    evidenceSource: String
    truthClass: String
    applicability: String
  }
  type GraphSnapshot {
    nodes: [GraphNode!]!
    edges: [GraphEdge!]!
    source: String!
    isFallback: Boolean!
  }
  type SystemRecord {
    id: ID!
    name: String!
    entityType: String!
    evidence: [EvidenceRecord!]!
    properties: JSON!
    source: String
    truthClass: String
    applicability: String
    graphSource: String!
    isFallback: Boolean!
  }
  type ImpactNode {
    id: ID!
    name: String!
    entityType: String!
    pathDepth: Int!
    criticality: String
    role: String!
    isScenarioAffected: Boolean!
  }
  type ImpactPath {
    id: ID!
    nodeIds: [ID!]!
    edgeIds: [ID!]!
    relationships: [String!]!
    depth: Int!
    terminalNodeId: ID!
    terminalEntityType: String!
    isScenarioAffected: Boolean!
    basis: String!
  }
  type ImpactSummary {
    componentCount: Int!
    resourceCount: Int!
    requirementCount: Int!
    telemetryCount: Int!
    criticalCount: Int!
    maxDepthReached: Int!
  }
  type ImpactAnalysis {
    systemId: ID!
    root: ImpactNode!
    mode: String!
    scenarioId: ID
    paths: [ImpactPath!]!
    affectedNodes: [ImpactNode!]!
    affectedResourceIds: [ID!]!
    affectedRequirementIds: [ID!]!
    affectedTelemetryChannelIds: [ID!]!
    summary: ImpactSummary!
    truncated: Boolean!
    explanation: String!
    basis: String!
    source: String!
    isSimulated: Boolean!
  }
  type TelemetrySample {
    channelId: ID!
    metric: String!
    value: Float!
    unit: String!
    simulationTimeSeconds: Int!
    scenarioId: ID
    status: String!
    basis: String!
    explanation: String!
    source: String!
    isSimulated: Boolean!
  }
  type SimulationThreshold {
    channelId: ID!
    basis: String!
    requirementId: ID
    rationale: String!
  }
  type SimulationAlert {
    id: ID!
    channelId: ID!
    severity: String!
    message: String!
    simulationTimeSeconds: Int!
    scenarioId: ID
    acknowledged: Boolean!
    source: String!
    thresholdBasis: String!
    thresholdRequirementId: ID
    thresholdRationale: String!
  }
  type RequirementEvaluation {
    requirementId: ID!
    state: String!
    evaluatedAtSimulationTimeSeconds: Int!
    supportingChannelIds: [ID!]!
    explanation: String!
    source: String!
  }
  type ScenarioEffect {
    channelId: ID!
    mode: String!
    startValue: Float
    endValue: Float
    stepValue: Float
    afterSeconds: Int
  }
  type ScenarioDefinition {
    id: ID!
    name: String!
    failureScenarioId: ID!
    description: String!
    durationSeconds: Int
    effects: [ScenarioEffect!]!
    expectedAlertIds: [ID!]!
    expectedRequirementIds: [ID!]!
  }
  type SimulationState {
    status: String!
    simulationTimeSeconds: Int!
    activeScenarioId: ID
    scenario: ScenarioDefinition
    samples: [TelemetrySample!]!
    alerts: [SimulationAlert!]!
    evaluations: [RequirementEvaluation!]!
    basis: String!
    explanation: String!
    source: String!
    isSimulated: Boolean!
  }
  type PowerBudgetState {
    mode: String!
    scenarioId: ID
    simulationTimeSeconds: Int!
    sunlightFraction: Float!
    mainAvailabilityFraction: Float!
    irosaAvailabilityFraction: Float!
    mainOutputKw: Float!
    irosaOutputKw: Float!
    totalGenerationKw: Float!
    stationLoadKw: Float!
    netPowerKw: Float!
    storageSoc: Float!
    status: String!
    source: String!
    isSimulated: Boolean!
    basis: String!
    explanation: String!
  }
  type PowerBudgetScenario {
    id: ID!
    mode: String!
    name: String!
    description: String!
    sunlightFraction: Float
    mainAvailabilityFraction: Float
    irosaAvailabilityFraction: Float
    stationLoadMultiplier: Float
    maxDurationSeconds: Int!
    source: String!
    isSimulated: Boolean!
    basis: String!
    explanation: String!
  }
  scalar JSON
  input ImpactAnalysisInput {
    systemId: ID!
    rootId: ID!
    mode: String!
    scenarioId: ID
    maxDepth: Int = ${DEFAULT_IMPACT_DEPTH}
    maxPaths: Int = ${DEFAULT_IMPACT_PATHS}
  }
  type Query {
    health: String!
    systems: [SystemRecord!]!
    systemDiscovery: [SystemRecord!]!
    systemSnapshot(systemId: ID!, applicability: String = "current"): GraphSnapshot!
    subsystem(id: ID!, systemId: ID, applicability: String = "all"): GraphSnapshot
    componentNeighborhood(componentId: ID!, depth: Int = 1, systemId: ID, applicability: String = "all"): GraphSnapshot!
    impactAnalysis(input: ImpactAnalysisInput!): ImpactAnalysis!
    simulationState(systemId: ID!): SimulationState!
    telemetrySnapshot(systemId: ID!): [TelemetrySample!]!
    activeAlerts(systemId: ID!): [SimulationAlert!]!
    simulationScenarios(systemId: ID!): [ScenarioDefinition!]!
    powerBudgetState(systemId: ID!): PowerBudgetState!
    powerBudgetScenarios(systemId: ID!): [PowerBudgetScenario!]!
  }
  type Mutation {
    startSimulation(systemId: ID!): SimulationState!
    pauseSimulation(systemId: ID!): SimulationState!
    advanceSimulation(systemId: ID!, steps: Int = 1): SimulationState!
    activateFailureScenario(systemId: ID!, scenarioId: ID!): SimulationState!
    resetSimulation(systemId: ID!): SimulationState!
    advancePowerBudget(systemId: ID!, steps: Int = 1): PowerBudgetState!
    activatePowerBudgetScenario(systemId: ID!, scenarioId: ID!): PowerBudgetState!
    resetPowerBudget(systemId: ID!): PowerBudgetState!
  }
`;

export function createApiSchema(store: GraphStore) {
  const simulations = new Map<string, SimulationEngine>([
    [ATMOSPHERE_SYSTEM_ID, new SimulationEngine()],
    [EPS_SYSTEM_ID, new SimulationEngine(defaultEpsSimulationDefinition)],
  ]);
  // Power-budget state is intentionally separate from the historical channel
  // simulator.  The API owns one deterministic engine per EPS system ID, so
  // mutations persist for the lifetime of this schema while graph/source
  // records remain immutable.
  const powerBudgets = new Map<string, PowerBudgetEngine>([
    [EPS_SYSTEM_ID, createPowerBudgetEngine()],
  ]);
  const getSimulation = (systemId: string) => {
    const parsed = SimulationSystemInput.parse({ systemId });
    const engine = simulations.get(parsed.systemId);
    if (!engine) throw new Error(`Unknown simulation system: ${parsed.systemId}`);
    return engine;
  };
  const getPowerBudget = (systemId: string) => {
    const parsed = SimulationSystemInput.parse({ systemId });
    const engine = powerBudgets.get(parsed.systemId);
    if (!engine) throw new Error(`Unknown power-budget system: ${parsed.systemId}`);
    return engine;
  };
  return createSchema({
    typeDefs,
    resolvers: {
      JSON: {
        serialize: (value: unknown) => value,
        parseValue: (value: unknown) => value,
        parseLiteral: () => null,
      },
      Query: {
        health: () => 'ok',
        systems: async () => (await store.getSystems()).map((system) => systemRecord(system, store)),
        systemDiscovery: async () => (await store.getSystems()).map((system) => systemRecord(system, store)),
        systemSnapshot: async (_parent: unknown, args: { systemId: string; applicability?: string | null }) => {
          const parsed = SimulationSystemInput.parse({ systemId: args.systemId });
          assertSystemId(parsed.systemId);
          const applicability = parseApplicability(args.applicability ?? 'current');
          return annotateSnapshot(GraphSnapshot.parse(await store.getSystemSnapshot(parsed.systemId, applicability)), store);
        },
        subsystem: async (_parent: unknown, args: { id: string; systemId?: string | null; applicability?: string | null }) => {
          if (!args.id || args.id.length > 200) throw new Error('id is invalid');
          if (args.systemId !== undefined && args.systemId !== null) assertSystemId(args.systemId);
          const applicability = parseApplicability(args.applicability ?? 'all');
          const snapshot = await store.getSubsystem(args.id, args.systemId ?? undefined, applicability);
          return snapshot ? annotateSnapshot(GraphSnapshot.parse(snapshot), store) : null;
        },
        componentNeighborhood: async (
          _parent: unknown,
          args: { componentId: string; depth?: number | null; systemId?: string | null; applicability?: string | null },
        ) => {
          const input = NeighborhoodInput.parse({
            componentId: args.componentId,
            depth: args.depth ?? 1,
          });
          if (args.systemId !== undefined && args.systemId !== null) assertSystemId(args.systemId);
          const applicability = parseApplicability(args.applicability ?? 'all');
          return annotateSnapshot(GraphSnapshot.parse(await store.getNeighborhood(input.componentId, input.depth, args.systemId ?? undefined, applicability)), store);
        },
        impactAnalysis: async (_parent: unknown, args: { input: unknown }) => {
          const input = ImpactAnalysisInput.parse(args.input);
          if (input.mode === 'documented-graph') {
            const snapshot = GraphSnapshot.parse(await store.getSystemSnapshot(input.systemId, input.systemId === IMPACT_EPS_SYSTEM_ID ? 'all' : 'current'));
            return analyzeImpact({ input, snapshot });
          }
          const engine = getSimulation(input.systemId);
          const state = engine.getState();
          const scenario = engine.definition.scenarios.find((candidate) => candidate.id === input.scenarioId);
          if (!scenario) throw new Error(`Unknown simulation scenario: ${input.scenarioId}`);
          if (state.activeScenarioId !== input.scenarioId || !state.scenario) throw new Error(`scenario ${input.scenarioId} is not active in the API-owned simulation state`);
          const snapshot = GraphSnapshot.parse(await store.getSystemSnapshot(input.systemId, input.systemId === IMPACT_EPS_SYSTEM_ID ? 'all' : 'current'));
          return analyzeImpact({ input, snapshot, simulationState: state, scenario, scenarios: engine.definition.scenarios });
        },
        simulationState: (_parent: unknown, args: { systemId: string }) => SimulationState.parse(getSimulation(args.systemId).getState()),
        telemetrySnapshot: (_parent: unknown, args: { systemId: string }) => getSimulation(args.systemId).getState().samples,
        activeAlerts: (_parent: unknown, args: { systemId: string }) => getSimulation(args.systemId).getState().alerts,
        simulationScenarios: (_parent: unknown, args: { systemId: string }) => getScenarioDefinitions(getSimulation(args.systemId).definition),
        powerBudgetState: (_parent: unknown, args: { systemId: string }) => PowerBudgetState.parse(getPowerBudget(args.systemId).getState()),
        powerBudgetScenarios: (_parent: unknown, args: { systemId: string }) =>
          getPowerBudgetScenarioDefinitions(getPowerBudget(args.systemId).scenarios).map((scenario) => PowerBudgetScenario.parse(scenario)),
      },
      Mutation: {
        startSimulation: (_parent: unknown, args: { systemId: string }) => getSimulation(args.systemId).start(),
        pauseSimulation: (_parent: unknown, args: { systemId: string }) => getSimulation(args.systemId).pause(),
        advanceSimulation: (_parent: unknown, args: { systemId: string; steps?: number | null }) => {
          const input = AdvanceSimulationInput.parse({ systemId: args.systemId, steps: args.steps ?? 1 });
          return getSimulation(input.systemId).advance(input.steps);
        },
        activateFailureScenario: (_parent: unknown, args: { systemId: string; scenarioId: string }) => {
          const input = ActivateFailureScenarioInput.parse(args);
          return getSimulation(input.systemId).activateScenario(input.scenarioId);
        },
        resetSimulation: (_parent: unknown, args: { systemId: string }) => getSimulation(args.systemId).reset(),
        advancePowerBudget: (_parent: unknown, args: { systemId: string; steps?: number | null }) => {
          const input = AdvanceSimulationInput.parse({ systemId: args.systemId, steps: args.steps ?? 1 });
          return PowerBudgetState.parse(getPowerBudget(input.systemId).advance(input.steps));
        },
        activatePowerBudgetScenario: (_parent: unknown, args: { systemId: string; scenarioId: string }) => {
          const input = ActivateFailureScenarioInput.parse(args);
          return PowerBudgetState.parse(getPowerBudget(input.systemId).activateScenario(input.scenarioId));
        },
        resetPowerBudget: (_parent: unknown, args: { systemId: string }) => PowerBudgetState.parse(getPowerBudget(args.systemId).reset()),
      },
      SimulationAlert: {
        thresholdBasis: (alert: { channelId: string }) => thresholdForChannel(alert.channelId, simulations)?.basis ?? 'simulation-assumption',
        thresholdRequirementId: (alert: { channelId: string }) => thresholdForChannel(alert.channelId, simulations)?.requirementId ?? null,
        thresholdRationale: (alert: { channelId: string }) => thresholdForChannel(alert.channelId, simulations)?.rationale ?? 'No configured threshold.',
      },
      GraphNode: {
        source: graphSource,
        truthClass: graphTruthClass,
        applicability: graphApplicability,
      },
      GraphEdge: {
        evidenceSource: graphSource,
        truthClass: graphTruthClass,
        applicability: graphApplicability,
      },
      SystemRecord: {
        source: graphSource,
        truthClass: graphTruthClass,
        applicability: graphApplicability,
        graphSource: (_system: unknown) => {
          // The parent object carries this marker so discovery is visibly
          // labeled when the API is using the local fixture fallback.
          return (_system as { __graphSource?: string }).__graphSource ?? 'unknown';
        },
        isFallback: (system: { __graphSource?: string }) => system.__graphSource === 'fixture-fallback',
      },
    },
  });
}

function assertSystemId(systemId: string): asserts systemId is typeof APPROVED_SYSTEM_IDS[number] {
  if (!(APPROVED_SYSTEM_IDS as readonly string[]).includes(systemId)) throw new Error(`Unknown graph system: ${systemId}`);
}

function parseApplicability(value: string): GraphApplicability {
  assertApplicability(value);
  return value;
}

function annotateSnapshot(snapshot: GraphSnapshot, store: GraphStore) {
  const source = store.source ?? 'unknown';
  return { ...snapshot, source, isFallback: source === 'fixture-fallback' };
}

function systemRecord(system: { id: string; name: string; entityType: string; evidence: unknown[]; properties: Record<string, unknown> }, store: GraphStore) {
  return { ...system, __graphSource: store.source ?? 'unknown' };
}

function graphSource(value: { properties?: Record<string, unknown>; evidence?: Array<{ source?: string }> }) {
  const explicit = value.properties?.source;
  if (typeof explicit === 'string' && explicit.length > 0) return explicit;
  return value.evidence?.[0]?.source ?? null;
}

function graphTruthClass(value: { properties?: Record<string, unknown>; evidence?: unknown[] }) {
  const truthClass = value.properties?.truthClass;
  if (typeof truthClass === 'string') return truthClass;
  return value.evidence && value.evidence.length > 0 ? 'documented' : null;
}

function graphApplicability(value: { properties?: Record<string, unknown> }) {
  const applicability = value.properties?.applicability;
  return typeof applicability === 'string' ? applicability : null;
}

function thresholdForChannel(channelId: string, simulations: ReadonlyMap<string, SimulationEngine>) {
  for (const engine of simulations.values()) {
    const threshold = engine.definition.thresholds.find((item) => item.channelId === channelId);
    if (threshold) return threshold;
  }
  return undefined;
}
