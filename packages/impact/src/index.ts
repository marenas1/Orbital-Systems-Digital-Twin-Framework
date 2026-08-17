import {
  DomainId,
  GraphEdge,
  GraphNode,
  GraphSnapshot,
  SimulationState,
  ScenarioDefinition,
} from '@orbital/domain';
import type {
  EntityKind,
  RelationshipType,
} from '@orbital/domain';
import { z } from 'zod';

export const ATMOSPHERE_SYSTEM_ID = 'system-atmosphere';
export const EPS_SYSTEM_ID = 'system-electrical-power';
export const DEFAULT_IMPACT_DEPTH = 3;
export const DEFAULT_IMPACT_PATHS = 100;
export const IMPACT_DEPTH_RANGE = { min: 1, max: 3 } as const;
export const IMPACT_PATH_RANGE = { min: 1, max: 100 } as const;

export const IMPACT_TRAVERSAL_RELATIONSHIPS = [
  'SUPPLIES',
  'CONNECTS_TO',
  'DEPENDS_ON',
  'HAS_REQUIREMENT',
  'HAS_TELEMETRY',
  // EPS-only reviewed power-flow relationships. These are explicit rather
  // than a generic graph walk so scenarios cannot invent electrical edges.
  'GENERATES',
  'ROUTES_THROUGH',
  'DISTRIBUTES_TO',
  'POWERS',
  'CHARGES',
] as const satisfies readonly RelationshipType[];
export type ImpactTraversalRelationship = (typeof IMPACT_TRAVERSAL_RELATIONSHIPS)[number];
const traversalSet = new Set<string>(IMPACT_TRAVERSAL_RELATIONSHIPS);

export const ImpactMode = z.enum(['documented-graph', 'scenario-simulation']);
export type ImpactMode = z.infer<typeof ImpactMode>;
export const ImpactBasis = z.enum(['documented-graph', 'scenario-simulation']);
export type ImpactBasis = z.infer<typeof ImpactBasis>;
export const ImpactSource = z.enum(['graph', 'simulation']);
export type ImpactSource = z.infer<typeof ImpactSource>;
export const ImpactNodeRole = z.enum(['root', 'component', 'resource', 'requirement', 'telemetry', 'context']);
export type ImpactNodeRole = z.infer<typeof ImpactNodeRole>;

const BoundedDepth = z.number().int().min(IMPACT_DEPTH_RANGE.min).max(IMPACT_DEPTH_RANGE.max).default(DEFAULT_IMPACT_DEPTH);
const BoundedPaths = z.number().int().min(IMPACT_PATH_RANGE.min).max(IMPACT_PATH_RANGE.max).default(DEFAULT_IMPACT_PATHS);

export const ImpactAnalysisInput = z.object({
  systemId: DomainId,
  rootId: DomainId,
  mode: ImpactMode,
  scenarioId: DomainId.optional(),
  maxDepth: BoundedDepth,
  maxPaths: BoundedPaths,
}).superRefine((input, context) => {
  if (input.systemId !== ATMOSPHERE_SYSTEM_ID && input.systemId !== EPS_SYSTEM_ID) context.addIssue({ code: z.ZodIssueCode.custom, path: ['systemId'], message: `only ${ATMOSPHERE_SYSTEM_ID} and ${EPS_SYSTEM_ID} are approved` });
  if (input.mode === 'scenario-simulation' && !input.scenarioId) context.addIssue({ code: z.ZodIssueCode.custom, path: ['scenarioId'], message: 'scenarioId is required for scenario-simulation mode' });
  if (input.mode === 'documented-graph' && input.scenarioId) context.addIssue({ code: z.ZodIssueCode.custom, path: ['scenarioId'], message: 'scenarioId is only valid for scenario-simulation mode' });
});
export type ImpactAnalysisInput = z.infer<typeof ImpactAnalysisInput>;

export const ImpactNode = z.object({
  id: DomainId,
  name: z.string().min(1),
  entityType: z.enum(['System', 'Subsystem', 'Component', 'Resource', 'Requirement', 'TelemetryChannel', 'FailureScenario']),
  pathDepth: z.number().int().nonnegative(),
  criticality: z.enum(['low', 'medium', 'high', 'critical']).nullable(),
  role: ImpactNodeRole,
  isScenarioAffected: z.boolean(),
});
export type ImpactNode = z.infer<typeof ImpactNode>;

export const ImpactPath = z.object({
  id: DomainId,
  nodeIds: z.array(DomainId).min(1),
  edgeIds: z.array(DomainId),
  relationships: z.array(z.string().min(1)),
  depth: z.number().int().positive(),
  terminalNodeId: DomainId,
  terminalEntityType: z.enum(['System', 'Subsystem', 'Component', 'Resource', 'Requirement', 'TelemetryChannel', 'FailureScenario']),
  isScenarioAffected: z.boolean(),
  basis: ImpactBasis,
});
export type ImpactPath = z.infer<typeof ImpactPath>;

export const ImpactSummary = z.object({
  componentCount: z.number().int().nonnegative(),
  resourceCount: z.number().int().nonnegative(),
  requirementCount: z.number().int().nonnegative(),
  telemetryCount: z.number().int().nonnegative(),
  criticalCount: z.number().int().nonnegative(),
  maxDepthReached: z.number().int().nonnegative(),
});
export type ImpactSummary = z.infer<typeof ImpactSummary>;

export const ImpactAnalysis = z.object({
  systemId: DomainId,
  root: ImpactNode,
  mode: ImpactMode,
  scenarioId: DomainId.nullable(),
  paths: z.array(ImpactPath),
  affectedNodes: z.array(ImpactNode),
  affectedResourceIds: z.array(DomainId),
  affectedRequirementIds: z.array(DomainId),
  affectedTelemetryChannelIds: z.array(DomainId),
  summary: ImpactSummary,
  truncated: z.boolean(),
  explanation: z.string().min(1),
  basis: ImpactBasis,
  source: ImpactSource,
  isSimulated: z.boolean(),
}).superRefine((result, context) => {
  const simulated = result.mode === 'scenario-simulation';
  if (result.basis !== result.mode) context.addIssue({ code: z.ZodIssueCode.custom, path: ['basis'], message: 'basis must match mode' });
  if (result.source !== (simulated ? 'simulation' : 'graph')) context.addIssue({ code: z.ZodIssueCode.custom, path: ['source'], message: 'source must match mode' });
  if (result.isSimulated !== simulated) context.addIssue({ code: z.ZodIssueCode.custom, path: ['isSimulated'], message: 'isSimulated must match mode' });
  if (simulated && !result.scenarioId) context.addIssue({ code: z.ZodIssueCode.custom, path: ['scenarioId'], message: 'scenarioId is required for scenario-simulation results' });
  if (!simulated && result.scenarioId) context.addIssue({ code: z.ZodIssueCode.custom, path: ['scenarioId'], message: 'documented-graph results cannot include a scenarioId' });
  if (result.paths.some((path) => path.basis !== result.basis)) context.addIssue({ code: z.ZodIssueCode.custom, path: ['paths'], message: 'every path basis must match the analysis basis' });
});
export type ImpactAnalysis = z.infer<typeof ImpactAnalysis>;

export type ImpactAnalyzerOptions = {
  input: unknown;
  snapshot: unknown;
  simulationState?: unknown;
  scenario?: unknown;
  scenarios?: readonly unknown[];
};

type PathState = { nodeIds: string[]; edgeIds: string[]; relationships: string[] };
type ScenarioContext = {
  scenario: ScenarioDefinition;
  state: SimulationState;
  affectedIds: Set<string>;
};

function nodeCriticality(node: GraphNode): ImpactNode['criticality'] {
  const value = node.properties.criticality;
  return value === 'low' || value === 'medium' || value === 'high' || value === 'critical' ? value : null;
}

function roleFor(node: GraphNode, isRoot: boolean, context: boolean): ImpactNodeRole {
  if (isRoot) return 'root';
  if (context) return 'context';
  if (node.entityType === 'Component') return 'component';
  if (node.entityType === 'Resource') return 'resource';
  if (node.entityType === 'Requirement') return 'requirement';
  if (node.entityType === 'TelemetryChannel') return 'telemetry';
  return 'context';
}

function projectNode(node: GraphNode, depth: number, role: ImpactNodeRole, affected: boolean): ImpactNode {
  return ImpactNode.parse({
    id: node.id,
    name: node.name,
    entityType: node.entityType,
    pathDepth: depth,
    criticality: nodeCriticality(node),
    role,
    isScenarioAffected: affected,
  });
}

function stableHash(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

function pathId(path: PathState): string {
  return `impact-path-${stableHash(`${path.nodeIds.join('>')}|${path.edgeIds.join('>')}`)}`;
}

function validateSnapshot(snapshot: GraphSnapshot): Map<string, GraphNode> {
  const nodes = new Map<string, GraphNode>();
  for (const node of snapshot.nodes) {
    if (nodes.has(node.id)) throw new Error(`graph snapshot contains duplicate node ${node.id}`);
    nodes.set(node.id, node);
  }
  const edges = new Set<string>();
  for (const edge of snapshot.edges) {
    if (edges.has(edge.id)) throw new Error(`graph snapshot contains duplicate edge ${edge.id}`);
    edges.add(edge.id);
    if (!nodes.has(edge.source) || !nodes.has(edge.target)) throw new Error(`graph edge ${edge.id} has an unknown endpoint`);
  }
  return nodes;
}

function resolveScenario(input: ImpactAnalysisInput, scenarioValue: unknown, scenarios: readonly unknown[] | undefined, stateValue: unknown): ScenarioContext | undefined {
  if (input.mode === 'documented-graph') return undefined;
  if (stateValue === undefined) throw new Error('simulation state is required for scenario-simulation mode');
  const state = SimulationState.parse(stateValue);
  if (state.activeScenarioId !== input.scenarioId || !state.scenario) throw new Error(`scenario ${input.scenarioId} is not active in the API-owned simulation state`);
  const candidates = [scenarioValue, ...(scenarios ?? []), state.scenario]
    .filter((item): item is unknown => item !== undefined)
    .map((item) => ScenarioDefinition.parse(item));
  const scenario = candidates.find((item) => item.id === input.scenarioId);
  if (!scenario) throw new Error(`unknown simulation scenario: ${input.scenarioId}`);
  if (state.scenario.id !== scenario.id || state.scenario.failureScenarioId !== scenario.failureScenarioId) throw new Error(`simulation state does not match scenario ${input.scenarioId}`);
  const affectedIds = new Set<string>([scenario.failureScenarioId]);
  for (const sample of state.samples) if (sample.scenarioId === scenario.id && sample.status !== 'nominal') affectedIds.add(sample.channelId);
  for (const alert of state.alerts) if (alert.scenarioId === scenario.id) affectedIds.add(alert.channelId);
  for (const evaluation of state.evaluations) if ((evaluation.state === 'warning' || evaluation.state === 'violated') && evaluation.source === 'simulation') affectedIds.add(evaluation.requirementId);
  return { scenario, state, affectedIds };
}

function candidateEdges(snapshot: GraphSnapshot, current: string): GraphEdge[] {
  return snapshot.edges.filter((edge) => {
    if (!traversalSet.has(edge.relationship)) return false;
    if (edge.direction === 'undirected') return edge.source === current || edge.target === current;
    return edge.source === current;
  }).sort((left, right) => left.id.localeCompare(right.id));
}

function edgeTarget(edge: GraphEdge, current: string): string {
  return edge.source === current ? edge.target : edge.source;
}

function sortedUnique(values: Iterable<string>): string[] {
  return [...new Set(values)].sort((left, right) => left.localeCompare(right));
}

export function analyzeImpact(options: ImpactAnalyzerOptions): ImpactAnalysis {
  const input = ImpactAnalysisInput.parse(options.input);
  const snapshot = GraphSnapshot.parse(options.snapshot);
  const nodes = validateSnapshot(snapshot);
  const rootGraphNode = nodes.get(input.rootId);
  if (!rootGraphNode) throw new Error(`impact root ${input.rootId} was not found in the graph`);
  if (!['Component', 'Resource', 'FailureScenario'].includes(rootGraphNode.entityType)) throw new Error(`impact root ${input.rootId} must be a Component, Resource, or FailureScenario`);
  const scenarioContext = resolveScenario(input, options.scenario, options.scenarios, options.simulationState);
  if (scenarioContext) {
    const linkedFailureEdge = snapshot.edges.find((edge) => edge.relationship === 'HAS_FAILURE_MODE' && edge.target === scenarioContext.scenario.failureScenarioId);
    if (linkedFailureEdge) scenarioContext.affectedIds.add(linkedFailureEdge.source);
  }
  const rootAffected = scenarioContext?.affectedIds.has(rootGraphNode.id) ?? false;
  let traversalRoot = rootGraphNode;
  let failureContextEdge: GraphEdge | undefined;
  if (rootGraphNode.entityType === 'FailureScenario') {
    const links = snapshot.edges.filter((edge) => edge.relationship === 'HAS_FAILURE_MODE' && edge.target === rootGraphNode.id);
    if (links.length !== 1) throw new Error(`failure root ${rootGraphNode.id} must resolve through exactly one HAS_FAILURE_MODE edge`);
    failureContextEdge = links[0];
    const linked = nodes.get(failureContextEdge.source);
    if (!linked || linked.entityType !== 'Component') throw new Error(`failure root ${rootGraphNode.id} has no linked component`);
    traversalRoot = linked;
  }

  const rootProjection = projectNode(rootGraphNode, 0, 'root', rootAffected || Boolean(scenarioContext?.affectedIds.has(traversalRoot.id)));
  const paths: PathState[] = [];
  const queue: Array<{ current: string; path: PathState; depth: number }> = [{ current: traversalRoot.id, path: { nodeIds: [traversalRoot.id], edgeIds: [], relationships: [] }, depth: 0 }];
  const seenPaths = new Set<string>();
  while (queue.length > 0) {
    const item = queue.shift()!;
    if (item.depth >= input.maxDepth) continue;
    for (const edge of candidateEdges(snapshot, item.current)) {
      const target = edgeTarget(edge, item.current);
      if (item.path.nodeIds.includes(target)) continue;
      const next: PathState = {
        nodeIds: [...item.path.nodeIds, target],
        edgeIds: [...item.path.edgeIds, edge.id],
        relationships: [...item.path.relationships, edge.relationship],
      };
      const key = `${next.nodeIds.join('>')}|${next.edgeIds.join('>')}`;
      if (!seenPaths.has(key)) {
        seenPaths.add(key);
        paths.push(next);
      }
      queue.push({ current: target, path: next, depth: item.depth + 1 });
    }
  }

  const sortedPaths = paths.sort((left, right) => {
    const leftNode = nodes.get(left.nodeIds[left.nodeIds.length - 1])!;
    const rightNode = nodes.get(right.nodeIds[right.nodeIds.length - 1])!;
    return (left.nodeIds.length - right.nodeIds.length)
      || leftNode.entityType.localeCompare(rightNode.entityType)
      || leftNode.id.localeCompare(rightNode.id)
      || pathId(left).localeCompare(pathId(right));
  });
  const truncated = sortedPaths.length > input.maxPaths;
  const boundedPaths = sortedPaths.slice(0, input.maxPaths);
  const basis = input.mode;
  const affectedNodes = new Map<string, ImpactNode>();
  const pathResults = boundedPaths.map((path) => {
    const terminal = nodes.get(path.nodeIds[path.nodeIds.length - 1])!;
    const affected = path.nodeIds.some((id) => scenarioContext?.affectedIds.has(id) ?? false);
    for (const [depth, id] of path.nodeIds.entries()) {
      if (id === rootGraphNode.id && rootGraphNode.entityType === 'FailureScenario') continue;
      const node = nodes.get(id)!;
      const existing = affectedNodes.get(id);
      const projected = projectNode(node, depth, roleFor(node, false, id === rootGraphNode.id), scenarioContext?.affectedIds.has(id) ?? false);
      if (!existing || projected.pathDepth < existing.pathDepth) affectedNodes.set(id, projected);
    }
    return ImpactPath.parse({
      id: pathId(path),
      nodeIds: path.nodeIds,
      edgeIds: path.edgeIds,
      relationships: path.relationships,
      depth: path.nodeIds.length - 1,
      terminalNodeId: terminal.id,
      terminalEntityType: terminal.entityType,
      isScenarioAffected: affected,
      basis,
    });
  });
  if (traversalRoot.id !== rootGraphNode.id && !affectedNodes.has(traversalRoot.id)) {
    affectedNodes.set(traversalRoot.id, projectNode(traversalRoot, 0, 'context', scenarioContext?.affectedIds.has(traversalRoot.id) ?? false));
  }
  const affectedNodeList = [...affectedNodes.values()].sort((left, right) => left.id.localeCompare(right.id));
  const resources = sortedUnique(pathResults.filter((path) => path.terminalEntityType === 'Resource').map((path) => path.terminalNodeId));
  const requirements = sortedUnique(pathResults.filter((path) => path.terminalEntityType === 'Requirement').map((path) => path.terminalNodeId));
  const telemetry = sortedUnique(pathResults.filter((path) => path.terminalEntityType === 'TelemetryChannel').map((path) => path.terminalNodeId));
  const summary = ImpactSummary.parse({
    componentCount: affectedNodeList.filter((node) => node.entityType === 'Component').length,
    resourceCount: affectedNodeList.filter((node) => node.entityType === 'Resource').length,
    requirementCount: affectedNodeList.filter((node) => node.entityType === 'Requirement').length,
    telemetryCount: affectedNodeList.filter((node) => node.entityType === 'TelemetryChannel').length,
    criticalCount: affectedNodeList.filter((node) => node.criticality === 'critical').length,
    maxDepthReached: pathResults.reduce((max, path) => Math.max(max, path.depth), 0),
  });
  const contextMessage = failureContextEdge ? ` Failure root resolved through ${failureContextEdge.id}; the context relationship was not traversed as downstream impact.` : '';
  const truncationMessage = truncated ? ` Path output was capped at ${input.maxPaths}; increase only within the bounded 1–100 range.` : '';
  const explanation = input.mode === 'scenario-simulation'
    ? `Scenario-adjusted paths reuse only documented graph relationships and overlay explicit simulation alerts, non-nominal channels, evaluations, and the linked failure.${contextMessage}${truncationMessage}`
    : `Documented paths follow only the approved downstream relationship allowlist; no simulation state or recommendation is applied.${contextMessage}${truncationMessage}`;
  return ImpactAnalysis.parse({
    systemId: input.systemId,
    root: rootProjection,
    mode: input.mode,
    scenarioId: input.scenarioId ?? null,
    paths: pathResults,
    affectedNodes: affectedNodeList,
    affectedResourceIds: resources,
    affectedRequirementIds: requirements,
    affectedTelemetryChannelIds: telemetry,
    summary,
    truncated,
    explanation,
    basis,
    source: input.mode === 'scenario-simulation' ? 'simulation' : 'graph',
    isSimulated: input.mode === 'scenario-simulation',
  });
}

export const allowedImpactRelationships = IMPACT_TRAVERSAL_RELATIONSHIPS;
