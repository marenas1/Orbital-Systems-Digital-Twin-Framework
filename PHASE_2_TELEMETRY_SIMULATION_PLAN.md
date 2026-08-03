# Phase 2 — Telemetry and Deterministic Simulation

This plan adds a small, deterministic operational layer to the approved
Atmosphere System graph. It introduces simulated telemetry, scenario effects,
alerts, and requirement evaluations without changing the reviewed graph model
or implying access to live ISS data.

## Objective

Let a user reset, run, pause, and replay an Atmosphere System scenario while
clearly seeing the difference between:

- documented facts and requirements;
- modeled relationships and assumptions; and
- generated simulation values, alerts, and requirement evaluations.

The result should be useful for demonstrating system behavior and preparing for
Phase 3 impact analysis, not for predicting flight operations.

## Phase 1 handoff

Phase 1 completed with `PHASE_GO`:

- scope is limited to Atmosphere Control and Supply (ACS) and Atmosphere
  Revitalization (AR);
- Water Recovery, thermal/humidity hardware, fire hardware, and propulsion are
  excluded;
- the reviewed graph contains 71 nodes, 103 evidence-backed relationships,
  15 simulation-marked telemetry channels, 10 requirements, and 5 failure
  scenarios;
- stable kebab-case domain IDs and GraphQL graph response shapes are in place;
- fixture/Neo4j parity, typechecks, tests, builds, and clean seed/reset pass.

Phase 2 must consume those definitions rather than create a second telemetry
catalog. The existing `TelemetryChannel` nodes are definitions; runtime samples
belong to simulation state and must not overwrite graph properties.

## Scope and boundaries

### In scope

- an API-owned, in-memory simulation engine;
- a fixed-step deterministic clock;
- nominal samples for the existing 15 telemetry channels;
- three bounded Atmosphere System scenarios;
- warning/critical alerts derived from explicit simulation thresholds;
- runtime requirement evaluations separate from reviewed requirement status;
- GraphQL queries/mutations for simulation state;
- a compact Vite simulation panel next to the graph/evidence workflow;
- deterministic unit, API, and UI regression checks.

### Out of scope

- live ISS telemetry or external telemetry ingestion;
- physics-grade atmosphere, fluid, thermal, or chemical simulation;
- random or probabilistic failure prediction;
- flight control, commanding, or safety certification;
- modifying Neo4j graph topology during a run;
- automatic changes to evidence records or approved requirements;
- Phase 3 downstream impact traversal and path highlighting;
- document ingestion, AI, 3D assets, authentication, or collaboration.

## Operating decisions

These decisions remove ambiguity for implementation:

1. The API owns simulation state. The browser sends commands and renders
   snapshots; it does not own the authoritative clock.
2. The engine advances in explicit fixed steps (default: 60 seconds). Tests use
   `advanceSimulation` rather than wall-clock timers.
3. Resetting a system creates the same initial state every time. No randomness,
   current time, or machine-specific state may affect a result.
4. A scenario is an overlay on nominal telemetry. It does not mutate the graph,
   evidence registry, telemetry definitions, or reviewed requirement records.
5. Every sample, alert, and evaluation carries `source: simulation`,
   `isSimulated: true`, `scenarioId`, and simulation time.
6. Thresholds are a separate simulation configuration. A value derived from a
   NASA requirement may reference that requirement; an illustrative threshold
   must be labeled as a project assumption and must not be presented as a NASA
   limit.
7. The initial implementation supports one active scenario at a time. Scenario
   composition is deferred until the effect model is proven.

## Runtime model

The pure engine should be testable without Neo4j or a browser. A suggested
runtime shape is:

```text
SimulationEngine
  ├── SimulationDefinition
  │     ├── telemetry definitions (from approved graph IDs)
  │     ├── threshold profiles (source/assumption labeled)
  │     └── scenario definitions (approved failure IDs)
  ├── SimulationState
  │     ├── status: idle | running | paused
  │     ├── simulationTimeSeconds
  │     ├── activeScenarioId
  │     ├── telemetry samples
  │     ├── alerts
  │     └── requirement evaluations
  └── commands: reset, start, pause, advance, activateScenario
```

The engine may live in a small `packages/simulation` package if that keeps it
pure and reusable. API state ownership and GraphQL resolvers remain in
`apps/api`; do not put simulation rules in React components or GraphQL resolver
closures.

## Data contracts

### Telemetry sample

Add a runtime-only schema, preserving the existing graph `TelemetryChannel`
definition:

```text
TelemetrySample
  channelId: DomainId
  metric: string
  value: number
  unit: string
  simulationTimeSeconds: non-negative integer
  scenarioId: DomainId or null
  status: nominal | warning | critical
  source: "simulation"
  isSimulated: true
```

The sample must validate its channel ID, unit, status, and timestamp. The engine
must reject unknown channel IDs rather than creating implicit channels.

### Threshold profile

```text
SimulationThreshold
  channelId: DomainId
  warning: { min?: number, max?: number }
  critical: { min?: number, max?: number }
  basis: "requirement" | "simulation-assumption"
  requirementId?: DomainId
  rationale: string
```

Threshold ranges must be explicit and ordered. The `basis` and optional
`requirementId` are displayed wherever an alert or requirement evaluation is
shown.

### Alert

```text
Alert
  id: DomainId
  channelId: DomainId
  severity: warning | critical
  message: string
  simulationTimeSeconds: non-negative integer
  scenarioId: DomainId or null
  acknowledged: boolean
  source: "simulation"
```

Alert IDs must be deterministic for the same scenario, channel, severity, and
simulation time. Acknowledgement is UI/runtime state, not graph evidence.

### Requirement evaluation

Do not overload the reviewed `Requirement.status` or
`Requirement.verificationStatus` fields. Add a runtime result:

```text
RequirementEvaluation
  requirementId: DomainId
  state: satisfied | warning | violated | not-evaluated
  evaluatedAtSimulationTimeSeconds: non-negative integer
  supportingChannelIds: DomainId[]
  explanation: string
  source: "simulation"
```

The evaluation explains that it is a simulated check against a reviewed
requirement; it does not certify compliance.

### Scenario definition

```text
ScenarioDefinition
  id: DomainId
  name: string
  failureScenarioId: DomainId
  description: string
  durationSeconds?: positive integer
  effects: ScenarioEffect[]
  expectedAlertIds: DomainId[]
  expectedRequirementIds: DomainId[]
```

An effect should be declarative and bounded:

```text
ScenarioEffect
  channelId: DomainId
  mode: hold | ramp | step
  startValue?: number
  endValue?: number
  stepValue?: number
  afterSeconds?: non-negative integer
```

Effects are simulation assumptions, not claims about actual ISS response.

## Starter scenarios

Implement exactly three scenarios first. They cover both scoped subsystems and
exercise distinct alert behavior.

### `scenario-oga-shutdown`

- failure reference: `failure-oga-shutdown`;
- direct effect: `telemetry-oga-oxygen-production` steps to zero;
- derived effect: `telemetry-oxygen-partial-pressure` ramps downward;
- expected result: oxygen warning/critical alert and an affected oxygen
  requirement evaluation;
- label: simulated OGA shutdown, not a live operational event.

### `scenario-cdra-degradation`

- failure reference: `failure-cdra-differential-pressure`;
- direct effect: `telemetry-cdra-differential-pressure` ramps upward;
- derived effect: `telemetry-carbon-dioxide-partial-pressure` ramps upward;
- expected result: CO2 warning/critical alert and an affected CO2 requirement
  evaluation;
- label: simulated degradation based on the reviewed historical failure context.

### `scenario-rapid-depressurization`

- failure reference: `failure-acs-rapid-depressurization`;
- direct effects: `telemetry-cabin-pressure-change-rate` steps above its limit and
  `telemetry-cabin-total-pressure` ramps downward;
- derived effect: `telemetry-oxygen-partial-pressure` follows the configured
  pressure profile;
- expected result: pressure-rate and cabin-pressure alerts;
- label: deterministic demonstration scenario, not a flight rule or emergency
  procedure.

Do not model physical gas conservation, crew physiology, or response latency in
this phase. Those would require a separately reviewed model and evidence base.

## Work packages

### WP1 — Freeze simulation contracts

- Add Zod schemas and inferred TypeScript types for samples, thresholds, alerts,
  evaluations, scenario definitions, commands, and runtime state.
- Define stable IDs for the three starter scenarios.
- Define which existing telemetry channels are direct effects and which are
  derived outputs.
- Define the simulation source marker and reset semantics.

**Completion check:** Invalid IDs, units, statuses, negative times, malformed
thresholds, and unknown channels fail validation with targeted diagnostics.

### WP2 — Implement the deterministic engine

- Add a pure engine with `create`, `reset`, `start`, `pause`, `advance`, and
  `activateScenario` operations.
- Generate nominal values from the existing channel nominal ranges using fixed
  midpoint/seed values documented as simulation assumptions.
- Apply one scenario overlay at a time using fixed-step effects.
- Derive alert state and requirement evaluations after every state transition.
- Ensure reset and replay produce byte-equivalent JSON for equivalent commands.
- Ensure the engine never mutates graph nodes, edges, evidence, or definitions.

**Completion check:** The engine runs the nominal state and all three scenarios
without Neo4j, timers, network calls, or nondeterministic values.

### WP3 — Add API simulation boundary

Add bounded GraphQL operations while preserving the existing graph queries:

```graphql
simulationState(systemId: ID!): SimulationState!
telemetrySnapshot(systemId: ID!): [TelemetrySample!]!
activeAlerts(systemId: ID!): [Alert!]!

startSimulation(systemId: ID!): SimulationState!
pauseSimulation(systemId: ID!): SimulationState!
advanceSimulation(systemId: ID!, steps: Int = 1): SimulationState!
activateFailureScenario(systemId: ID!, scenarioId: ID!): SimulationState!
resetSimulation(systemId: ID!): SimulationState!
```

- Validate system ID, scenario ID, and step bounds with shared Zod schemas.
- Keep the API process-local for Phase 2; do not persist state in Neo4j.
- Return clear errors for unknown systems, unknown scenarios, invalid commands,
  and attempts to advance beyond a configured safety bound.
- Expose scenario metadata and simulation markers in every response.

**Completion check:** Two clients can query the same API state, commands are
serialized predictably, and no mutation changes the reviewed graph snapshot.

### WP4 — Add the simulation panel

- Add a compact panel to the existing graph route rather than a second frontend
  runtime or route tree.
- Show simulation status, active scenario, simulation time, and a simulated
  data badge.
- Provide Start, Pause, Advance, Reset, and scenario selection controls.
- Show a table or compact cards for the selected channels, current value, unit,
  nominal range, and status.
- Show active alerts and requirement evaluations with their basis and
  explanation.
- Keep the existing graph selection and evidence panel usable while simulation
  controls are active.
- Display a clear empty/error state if the API is unavailable; do not silently
  label fixture data as live simulation.

**Completion check:** A user can activate each starter scenario, advance it,
observe telemetry and alerts change, reset it, and still inspect graph evidence.

### WP5 — Deterministic validation and regression

Add tests without requiring Neo4j:

- schema acceptance/rejection for every runtime contract;
- nominal state is deterministic after reset;
- start/pause/advance transitions obey the fixed clock;
- each scenario changes the expected direct and derived channels;
- warning and critical thresholds produce expected alerts;
- requirement evaluations identify supporting channels and explain state;
- reset clears scenario, alerts, and runtime evaluations;
- graph snapshot and evidence registry remain unchanged after simulation;
- bounded GraphQL commands reject invalid IDs and excessive step counts;
- fixture fallback and API simulation responses preserve `isSimulated` markers.

Add the affected web build/typecheck and a manual smoke path:

```text
/graph → choose scenario → Start/Advance → inspect telemetry/alert → Reset
```

**Completion check:** A deliberately corrupted simulation definition fails before
runtime startup, and all nominal/scenario tests pass reproducibly.

### WP6 — Documentation and phase gate

- Record the simulation assumptions and threshold basis in the package README.
- Update `SYSTEMS_IMPLEMENTATION_ROADMAP.md` with the Phase 2 status and gate
  result.
- Update `BOOTSTRAP_PLAN.md` with the runnable simulation smoke path.
- Keep the Phase 3 impact-analysis handoff explicit: it may consume scenario
  state but is not implemented here.

**Completion check:** A new contributor can start the stack, run the simulation,
understand which values are simulated, reset state, and reproduce the tests
without consulting chat history.

## Implementation sequence

```text
WP1 contracts
  → WP2 pure deterministic engine
  → WP3 GraphQL API boundary
  → WP4 Vite simulation panel
  → WP5 tests and regression
  → WP6 documentation and gate
```

Do not begin Phase 3 impact traversal until WP5 passes. Impact analysis may read
the Phase 2 state after this gate but must not become a hidden dependency of the
simulation engine.

## Acceptance criteria

Phase 2 is complete when:

- nominal reset and replay are deterministic;
- all three starter scenarios produce expected telemetry changes;
- every generated value, alert, and evaluation is visibly simulated;
- threshold basis distinguishes sourced requirement references from assumptions;
- scenario commands cannot mutate the reviewed graph or evidence registry;
- GraphQL inputs are bounded and invalid operations fail clearly;
- the Vite UI exposes start/pause/advance/reset/scenario controls and preserves
  graph/evidence selection;
- fixture/API tests pass without Neo4j;
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, API build, and web build pass;
- the phase smoke path works with a live API and with the documented fixture
  fallback;
- the roadmap, bootstrap handoff, and this plan record the gate result.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Simulation values look like ISS telemetry | Require `isSimulated`, `source`, scenario, and time on every result; show a UI badge. |
| Thresholds are mistaken for NASA requirements | Store `basis`, optional requirement ID, rationale, and assumption evidence separately. |
| Timers make tests flaky | Use an API-owned fixed-step clock and explicit `advance` commands. |
| Scenario effects mutate reviewed graph data | Keep engine state separate from Neo4j and assert graph immutability in tests. |
| UI grows into a second operations console | Keep one compact panel and defer timelines, collaboration, and command capability. |
| More scenarios become an unbounded research project | Stop at three bounded scenarios and defer physics/uncertainty models. |

## Open decisions for later phases

- Whether simulation snapshots should be persisted after Phase 2;
- whether a replay file format is needed for Phase 3 impact analysis;
- whether multiple simultaneous scenarios are valuable after single-scenario
  semantics are stable;
- whether any future real dataset can be admitted without changing the
  `source`/evidence contract.

## Working checklist

- `[x]` Freeze simulation schemas, IDs, and threshold conventions.
- `[x]` Implement and test the deterministic engine.
- `[x]` Add bounded GraphQL simulation operations.
- `[x]` Add the Vite simulation panel.
- `[x]` Run deterministic, API, and UI regression checks.
- `[x]` Record the Phase 2 gate and update the roadmap/handoff documents.

## Change log

- 2026-08-03: Drafted the Phase 2 plan after the approved Atmosphere System
  Phase 1 gate.
- 2026-08-03: Implemented and verified the deterministic simulation contracts,
  engine, GraphQL boundary, Vite panel, fixture fallback, and regression suite.

## Phase 2 gate result

`PHASE_GO`: All three bounded scenarios run against the 15 reviewed telemetry
definitions with fixed-step, replayable state. Runtime samples, alerts, and
requirement evaluations carry simulation markers and never mutate the graph or
evidence registry. GraphQL commands are bounded and API-owned; the Vite panel
keeps graph/evidence selection available and labels fixture fallback output.
Typechecks, tests, lint, API build, and web build pass.
