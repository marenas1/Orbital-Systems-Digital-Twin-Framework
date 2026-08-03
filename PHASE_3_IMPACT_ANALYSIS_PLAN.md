# Phase 3 — Bounded Impact Analysis

This plan adds a traceable impact-analysis workflow to the reviewed Atmosphere
System graph and the deterministic simulation from Phase 2. It lets a user
select a failed or degraded component, inspect bounded downstream paths, and
see which resources and requirements are affected without turning the product
into an arbitrary query console or an engineering recommendation system.

## Objective

Let a user select a component or failure-linked component and answer:

- Which modeled components, resources, and requirements are downstream of it?
- Which documented graph paths explain that result?
- When a Phase 2 scenario is active, which of those paths are affected by the
  simulated telemetry and requirement evaluations?

The result must distinguish reviewed graph relationships from scenario-derived
annotations. Impact analysis is explanatory and bounded; it is not a flight
rule, hazard certification, or automatic mitigation recommendation.

## Phase 2 handoff

Phase 2 completed with `PHASE_GO`:

- the graph remains a reviewed, evidence-backed Atmosphere System model;
- the API owns deterministic process-local simulation state;
- all 15 telemetry channels, three starter scenarios, alerts, and requirement
  evaluations are available through shared contracts and GraphQL;
- generated simulation values carry `source: simulation` and
  `isSimulated: true`;
- Neo4j graph and evidence state are not mutated by simulation commands.

Phase 3 consumes those definitions. It must not create a second relationship
catalog, modify graph topology during analysis, or overwrite reviewed
requirements and evidence.

## Scope and boundaries

### In scope

- a pure, deterministic impact analyzer over an approved `GraphSnapshot`;
- an API-owned graph snapshot boundary for fixture and Neo4j parity;
- one bounded GraphQL impact query with validated inputs;
- documented-graph and scenario-adjusted analysis modes;
- path, depth, criticality, resource, requirement, and truncation metadata;
- React Flow node/edge highlighting and a compact impact summary panel;
- deterministic unit, API, and UI regression checks;
- documentation of traversal semantics and simulation distinctions.

### Out of scope

- arbitrary Cypher, free-form graph queries, or user-supplied relationship
  expressions;
- unbounded traversal, all-pairs analysis, or cross-system joins;
- automated engineering recommendations, hazard certification, or flight
  control/commanding;
- changing Neo4j nodes, edges, evidence records, or reviewed requirement
  status;
- physical propagation, crew physiology, uncertainty quantification, or
  probabilistic failure prediction;
- Phase 4 3D assets, Phase 5 AI tools, document ingestion, authentication,
  persistence, and collaboration.

## Operating decisions

1. The API owns the authoritative graph snapshot and scenario state. The
   browser requests an analysis and renders the returned paths; it does not
   implement an alternate traversal algorithm.
2. The analyzer is pure and reusable. It accepts a validated graph snapshot,
   a root ID, a bounded depth, and an optional simulation context. It performs
   no network, timer, Neo4j, or browser work.
3. A documented analysis reports only modeled graph relationships. Its output
   has `basis: documented-graph`, `source: graph`, and `isSimulated: false`.
4. A scenario-adjusted analysis uses the same documented paths and overlays
   Phase 2 scenario metadata: non-nominal telemetry channels, simulated
   requirement evaluations, and the scenario-linked failure. It does not
   invent new graph edges. Its output has `basis: scenario-simulation`,
   `source: simulation`, and `isSimulated: true`.
5. Only one scenario may be associated with an analysis. Scenario mode
   requires a known scenario ID; the API must not silently use an unrelated
   active scenario.
6. Traversal defaults to depth `3` and a maximum of `100` paths. The accepted
   depth range is `1..3`; the accepted path limit is `1..100`. Results are
   deterministic in node, edge, and path ordering.
7. Downstream traversal follows only these directed relationship types:
   `SUPPLIES`, `CONNECTS_TO`, `DEPENDS_ON`, `HAS_REQUIREMENT`, and
   `HAS_TELEMETRY`. `CONTAINS`, `MONITORS`, and `HAS_FAILURE_MODE` remain
   context relationships and are not traversed as downstream impact paths.
8. An undirected edge may be followed to the adjacent node only when its
   relationship is explicitly allowed; the current fixture has no such
   impact edge. The path records the original direction and relationship.
9. A root may be a `Component`, `Resource`, or `FailureScenario`. A failure
   root resolves through `HAS_FAILURE_MODE` to its linked component for impact
   traversal, while retaining the failure node as context. Unknown IDs and
   roots with no valid downstream path return a valid, explicit empty result.

## Runtime model

```text
ImpactAnalyzer (pure)
  ├── GraphSnapshot
  ├── ImpactInput
  ├── documented paths
  └── optional SimulationState / ScenarioDefinition
          └── scenario annotations

API GraphStore ── getSystemSnapshot(systemId) ── Neo4j or fixture
API SimulationEngine ── current state for scenario mode
GraphQL impactAnalysis ── validated response
Vite GraphExplorer ── highlighted paths + impact panel
```

The existing `getSubsystem` and `getNeighborhood` queries remain unchanged.
The new internal graph-store method must return the complete, validated
Atmosphere System snapshot for the allowlisted system ID. It must use a
parameterized, system-scoped Neo4j query and preserve the same node/edge
shapes as the fixture; it must not expose arbitrary Cypher through GraphQL.

## Data contracts

Add shared Zod schemas and inferred TypeScript types. Keep these separate from
reviewed `GraphNode`, `GraphEdge`, `Requirement`, and `SimulationState` shapes.

### Impact input

```text
ImpactAnalysisInput
  systemId: DomainId
  rootId: DomainId
  mode: documented-graph | scenario-simulation
  scenarioId?: DomainId
  maxDepth: integer 1..3 (default 3)
  maxPaths: integer 1..100 (default 100)
```

Validation rules:

- `systemId` must be the approved Atmosphere System ID;
- `rootId` must be a valid domain ID and resolve in the graph;
- scenario mode requires a known `scenarioId` and documented mode rejects it;
- malformed IDs, depth, path limits, and unknown scenarios fail with targeted
  diagnostics before traversal.

### Impact node

```text
ImpactNode
  id: DomainId
  name: string
  entityType: EntityKind
  pathDepth: non-negative integer
  criticality: low | medium | high | critical | null
  role: root | component | resource | requirement | telemetry | context
  isScenarioAffected: boolean
```

The node is a projection of a reviewed graph node. `isScenarioAffected` is
false for documented mode and is true only when a scenario alert/evaluation or
scenario-linked failure directly identifies the node.

### Impact path

```text
ImpactPath
  id: DomainId
  nodeIds: DomainId[]
  edgeIds: DomainId[]
  relationships: string[]
  depth: positive integer
  terminalNodeId: DomainId
  terminalEntityType: EntityKind
  isScenarioAffected: boolean
  basis: documented-graph | scenario-simulation
```

Path IDs are deterministic hashes/keys derived from ordered node and edge IDs;
do not use timestamps or random UUIDs. Paths contain no duplicate nodes and
must not exceed `maxDepth`.

### Impact result

```text
ImpactAnalysis
  systemId: DomainId
  root: ImpactNode
  mode: documented-graph | scenario-simulation
  scenarioId: DomainId | null
  paths: ImpactPath[]
  affectedNodes: ImpactNode[]
  affectedResourceIds: DomainId[]
  affectedRequirementIds: DomainId[]
  affectedTelemetryChannelIds: DomainId[]
  summary: {
    componentCount: non-negative integer
    resourceCount: non-negative integer
    requirementCount: non-negative integer
    telemetryCount: non-negative integer
    criticalCount: non-negative integer
    maxDepthReached: non-negative integer
  }
  truncated: boolean
  explanation: string
  basis: documented-graph | scenario-simulation
  source: graph | simulation
  isSimulated: boolean
```

`affectedRequirementIds` and `affectedResourceIds` are projections of terminal
nodes reached through the approved relationship set. They do not change the
reviewed requirement status. Scenario mode explains which requirement
evaluations/alerts caused a node to be marked affected.

## Traversal semantics

The analyzer must:

1. Parse and validate the input and graph snapshot.
2. Resolve a failure root to its linked component using a context-only
   `HAS_FAILURE_MODE` edge; reject ambiguous failure roots deterministically.
3. Traverse outgoing edges in a stable sorted order, allowing only the
   relationship types listed in the operating decisions.
4. Stop at `maxDepth`, never revisit a node on the same path, and deduplicate
   identical node/edge sequences.
5. Sort paths by depth, terminal entity type, terminal ID, then path ID. Sort
   nodes and ID arrays lexicographically where no graph order is meaningful.
6. Mark a path affected in scenario mode when it contains a node linked to a
   non-nominal simulation channel, a simulated warning/violated evaluation, or
   the scenario-linked failure/component.
7. Preserve relationship labels, assumptions, and evidence on the source graph
   for the UI to inspect; the result must not fabricate evidence.
8. Set `truncated: true` when the path ceiling suppresses additional paths and
   explain the ceiling in `explanation`.

The analyzer should live in a small `packages/impact` package unless the
existing package boundaries make a smaller pure module clearer. API state and
GraphQL resolver closures must not contain traversal rules.

## Work packages

### WP1 — Freeze impact contracts and traversal policy

- Add Zod schemas/types for input, nodes, paths, result, mode, basis, source,
  and bounded limits.
- Add stable constants for the Atmosphere System ID, allowed traversal
  relationships, and defaults.
- Add targeted validation tests for malformed inputs, unknown roots/scenarios,
  invalid modes, depth/path limits, and failure-root resolution.
- Document the distinction between documented paths and scenario annotations.

**Completion check:** Invalid inputs fail before graph traversal; every output
field validates; relationship policy is centralized rather than duplicated in
the API or React components.

### WP2 — Implement the pure bounded analyzer

- Add deterministic traversal over a `GraphSnapshot`.
- Return affected components, resources, requirements, telemetry channels,
  paths, summaries, and truncation metadata.
- Handle disconnected roots and roots with no downstream impact without
  throwing or inventing paths.
- Preserve graph immutability and produce byte-equivalent JSON for repeated
  equivalent calls.
- Add scenario annotation support from a supplied `SimulationState` and
  `ScenarioDefinition` without mutating the state or graph.

**Completion check:** Fixture tests return expected OGA, CDRA, and rapid
depressurization paths; depth and path ceilings are enforced; documented and
scenario modes differ only by explicit simulation annotations.

### WP3 — Add the API graph and GraphQL boundary

- Extend `GraphStore` with a system snapshot operation implemented by both
  `FixtureGraphStore` and `Neo4jGraphStore`.
- Validate the system ID and return the complete scoped graph with the same
  `GraphSnapshot` schema in both modes.
- Add a bounded GraphQL operation:

```graphql
impactAnalysis(input: ImpactAnalysisInput!): ImpactAnalysis!
```

- Expose all result metadata needed by the UI: paths, node projections,
  affected IDs, summary, scenario/basis/source markers, and truncation.
- For scenario mode, require the requested scenario to match the API-owned
  simulation state; return a clear error when it is inactive or unknown.
- Keep GraphQL errors actionable and prevent arbitrary relationship/depth
  arguments from bypassing shared validation.

**Completion check:** Fixture and Neo4j-shaped store tests produce equivalent
results; documented queries do not require simulation state; scenario queries
include simulation markers and never mutate graph/evidence snapshots.

### WP4 — Add graph highlighting and impact summary UI

- Add an impact panel to the existing `/graph` route beside the simulation and
  evidence workflow.
- Use the selected graph node as the default root and provide documented
  analysis controls with bounded depth.
- Provide scenario analysis only when a known Phase 2 scenario is selected;
  explain inactive/unavailable state instead of silently falling back.
- Highlight returned path nodes and edges in React Flow while preserving
  selection and evidence inspection.
- Show mode/basis/source badges, path depth, affected components/resources/
  requirements, criticality counts, truncation warnings, and a concise
  explanation.
- Clear highlights on reset, new root selection, or a failed analysis.
- Keep fixture fallback explicit; fixture graph data must never be labeled as
  scenario-simulation unless a valid simulation state is present.

**Completion check:** A user can select OGA or CDRA, run documented analysis,
see the returned paths highlighted, activate a Phase 2 scenario, run scenario
analysis, and distinguish simulated annotations from reviewed graph facts.

### WP5 — Deterministic regression and parity validation

Add tests without requiring a live Neo4j server:

- schema acceptance/rejection for every impact contract;
- expected downstream paths and terminal resources/requirements for OGA, CDRA,
  and rapid depressurization roots;
- relationship allowlist and direction behavior;
- depth/path ceilings, deterministic ordering, cycle prevention, and
  truncation explanation;
- missing, disconnected, ambiguous, and non-component roots;
- documented mode remains non-simulated and graph-only;
- scenario mode marks only explicit scenario-affected paths/nodes;
- repeated analysis and reset/replay preserve byte-equivalent results;
- graph, evidence, and simulation state remain unchanged;
- GraphQL valid/invalid input behavior and fixture/Neo4j-shaped parity;
- UI helper tests for highlight mapping, clear/reset behavior, and source-aware
  badges.

Run the full project checks:

```text
pnpm typecheck
pnpm test
pnpm lint
pnpm --filter @orbital/api build
pnpm --filter @orbital/web build
```

Manual smoke path:

```text
/graph → select OGA → Analyze documented impact → inspect highlighted paths
→ choose OGA shutdown → advance simulation → Analyze scenario impact
→ inspect simulated annotations → Reset → confirm highlights clear
```

**Completion check:** All deterministic, API, UI, and build checks pass with
and without Neo4j; deliberately corrupted traversal policy fails validation
before serving an analysis.

### WP6 — Documentation and Phase 3 gate

- Add `packages/impact/README.md` describing traversal policy, assumptions,
  limits, and documented-versus-simulated semantics.
- Update `SYSTEMS_IMPLEMENTATION_ROADMAP.md` with the Phase 3 status and gate
  evidence.
- Update `BOOTSTRAP_PLAN.md` with the impact-analysis smoke path and API/UI
  entry points.
- Record the Phase 4 handoff: the 3D view may use impact results for spatial
  highlighting but is not implemented here.
- Mark this plan checklist and change log when the gate passes.

**Completion check:** A new contributor can reproduce documented and scenario
impact analyses, understand every limit and marker, and continue to Phase 4
without consulting chat history.

## Implementation sequence

```text
WP1 contracts/policy
  → WP2 pure analyzer
  → WP3 graph/API boundary
  → WP4 Vite highlighting and panel
  → WP5 deterministic regression
  → WP6 documentation and gate
```

Do not begin Phase 4 3D work until WP5 and the Phase 3 gate pass. Phase 4 may
consume the returned paths but must not become a hidden dependency of the
analyzer.

## Acceptance criteria

Phase 3 is complete when:

- documented analysis returns expected bounded paths for the approved fixture;
- scenario analysis overlays only explicit Phase 2 state and never mutates
  graph, evidence, requirements, or simulation definitions;
- every result reports basis/source/simulation markers correctly;
- traversal depth and path counts are bounded and deterministic;
- unknown, disconnected, and invalid inputs fail or return clear empty states;
- the GraphQL API exposes the same validated result for fixture and Neo4j-shaped
  stores;
- the Vite graph highlights exactly the nodes and edges returned by the API;
- the impact panel preserves evidence selection and explains truncation/errors;
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, API build, and web build pass;
- the manual smoke path works with the live API and documented fixture fallback;
- the roadmap, bootstrap handoff, package README, and this plan record the gate.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Traversal looks like a certified causal model | Label topology as reviewed/assumed and expose path evidence/assumptions. |
| Scenario annotations are mistaken for new graph edges | Return the same graph paths plus explicit simulation markers; never mutate topology. |
| A query becomes an unbounded graph search | Centralize relationship allowlist, depth ceiling, path ceiling, and deterministic ordering. |
| Neo4j and fixture results diverge | Share `GraphSnapshot` parsing and add parity tests against both store shapes. |
| UI hides evidence while highlighting paths | Keep the existing selection/evidence panel and clear highlight/error states. |
| Failure-root semantics are ambiguous | Resolve through one context edge, reject ambiguity, and test known failure roots. |

## Open decisions for later phases

- Whether impact results should be persisted as replay artifacts;
- whether users need comparison of two scenarios in one view;
- whether future subsystems require relationship-specific weighting;
- whether Phase 4 spatial assets can provide independently reviewed component
  coordinates;
- whether Phase 5 assistant tools should call impact analysis directly or use a
  restricted summary endpoint.

## Working checklist

- `[x]` Freeze impact schemas, traversal allowlist, limits, and scenario markers.
- `[x]` Implement and test the pure bounded analyzer.
- `[x]` Add complete graph snapshot access and bounded GraphQL impact query.
- `[x]` Add React Flow path highlighting and impact summary panel.
- `[x]` Run deterministic, API, UI, parity, and build regression checks.
- `[x]` Record the Phase 3 gate and update roadmap/handoff documentation.

## Change log

- 2026-08-03: Drafted the Phase 3 plan after the approved Atmosphere System
  Phase 2 gate.
- 2026-08-03: Implemented all six work packages. The Phase 3 gate is
  `PHASE_GO`; documented and scenario-adjusted analyses share reviewed paths,
  differ only by explicit simulation annotations, and remain bounded and
  deterministic.
