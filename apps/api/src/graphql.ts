import { createSchema } from 'graphql-yoga';
import { AdvanceSimulationInput, ActivateFailureScenarioInput, GraphSnapshot, NeighborhoodInput, SimulationState, SimulationSystemInput } from '@orbital/domain';
import { DEFAULT_IMPACT_DEPTH, DEFAULT_IMPACT_PATHS, ImpactAnalysisInput, analyzeImpact } from '@orbital/impact';
import { ATMOSPHERE_SYSTEM_ID, SimulationEngine, getScenarioDefinitions, getThresholdForChannel } from '@orbital/simulation';
import type { GraphStore } from './graph-store.js';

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
  }
  type GraphSnapshot {
    nodes: [GraphNode!]!
    edges: [GraphEdge!]!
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
    source: String!
    isSimulated: Boolean!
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
    systemSnapshot(systemId: ID!): GraphSnapshot!
    subsystem(id: ID!): GraphSnapshot
    componentNeighborhood(componentId: ID!, depth: Int = 1): GraphSnapshot!
    impactAnalysis(input: ImpactAnalysisInput!): ImpactAnalysis!
    simulationState(systemId: ID!): SimulationState!
    telemetrySnapshot(systemId: ID!): [TelemetrySample!]!
    activeAlerts(systemId: ID!): [SimulationAlert!]!
    simulationScenarios(systemId: ID!): [ScenarioDefinition!]!
  }
  type Mutation {
    startSimulation(systemId: ID!): SimulationState!
    pauseSimulation(systemId: ID!): SimulationState!
    advanceSimulation(systemId: ID!, steps: Int = 1): SimulationState!
    activateFailureScenario(systemId: ID!, scenarioId: ID!): SimulationState!
    resetSimulation(systemId: ID!): SimulationState!
  }
`;

export function createApiSchema(store: GraphStore) {
  const simulation = new SimulationEngine();
  const getSimulation = (systemId: string) => {
    const parsed = SimulationSystemInput.parse({ systemId });
    if (parsed.systemId !== ATMOSPHERE_SYSTEM_ID) throw new Error(`Unknown simulation system: ${parsed.systemId}`);
    return simulation;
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
        systemSnapshot: async (_parent: unknown, args: { systemId: string }) => {
          const parsed = SimulationSystemInput.parse({ systemId: args.systemId });
          if (parsed.systemId !== ATMOSPHERE_SYSTEM_ID) throw new Error(`Unknown graph system: ${parsed.systemId}`);
          return GraphSnapshot.parse(await store.getSystemSnapshot(parsed.systemId));
        },
        subsystem: async (_parent: unknown, args: { id: string }) => {
          if (!args.id || args.id.length > 200) throw new Error('id is invalid');
          const snapshot = await store.getSubsystem(args.id);
          return snapshot ? GraphSnapshot.parse(snapshot) : null;
        },
        componentNeighborhood: async (
          _parent: unknown,
          args: { componentId: string; depth?: number | null },
        ) => {
          const input = NeighborhoodInput.parse({
            componentId: args.componentId,
            depth: args.depth ?? 1,
          });
          return GraphSnapshot.parse(await store.getNeighborhood(input.componentId, input.depth));
        },
        impactAnalysis: async (_parent: unknown, args: { input: unknown }) => {
          const input = ImpactAnalysisInput.parse(args.input);
          if (input.mode === 'documented-graph') {
            const snapshot = GraphSnapshot.parse(await store.getSystemSnapshot(input.systemId));
            return analyzeImpact({ input, snapshot });
          }
          const engine = getSimulation(input.systemId);
          const state = engine.getState();
          const scenario = engine.definition.scenarios.find((candidate) => candidate.id === input.scenarioId);
          if (!scenario) throw new Error(`Unknown simulation scenario: ${input.scenarioId}`);
          if (state.activeScenarioId !== input.scenarioId || !state.scenario) throw new Error(`scenario ${input.scenarioId} is not active in the API-owned simulation state`);
          const snapshot = GraphSnapshot.parse(await store.getSystemSnapshot(input.systemId));
          return analyzeImpact({ input, snapshot, simulationState: state, scenario, scenarios: engine.definition.scenarios });
        },
        simulationState: (_parent: unknown, args: { systemId: string }) => SimulationState.parse(getSimulation(args.systemId).getState()),
        telemetrySnapshot: (_parent: unknown, args: { systemId: string }) => getSimulation(args.systemId).getState().samples,
        activeAlerts: (_parent: unknown, args: { systemId: string }) => getSimulation(args.systemId).getState().alerts,
        simulationScenarios: (_parent: unknown, args: { systemId: string }) => getScenarioDefinitions(getSimulation(args.systemId).definition),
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
      },
      SimulationAlert: {
        thresholdBasis: (alert: { channelId: string }) => getThresholdForChannel(alert.channelId)?.basis ?? 'simulation-assumption',
        thresholdRequirementId: (alert: { channelId: string }) => getThresholdForChannel(alert.channelId)?.requirementId ?? null,
        thresholdRationale: (alert: { channelId: string }) => getThresholdForChannel(alert.channelId)?.rationale ?? 'No configured threshold.',
      },
    },
  });
}
