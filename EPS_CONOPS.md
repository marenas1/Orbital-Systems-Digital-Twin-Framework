# ISS Electrical Power System - Concept of Operations

This CONOPS establishes the operational boundary for replacing the next project
focus with a source-grounded ISS Electrical Power System (EPS) vertical slice.
The existing Atmosphere System work remains preserved as a completed reference
slice and is not deleted.

## Table of Contents

- [Purpose](#purpose)
- [Problem Statement](#problem-statement)
- [Stakeholders & Roles](#stakeholders--roles)
- [System Overview](#system-overview)
- [Part 1: Source-grounded EPS knowledge](#part-1-source-grounded-eps-knowledge)
- [Part 2: Power-flow exploration and analysis](#part-2-power-flow-exploration-and-analysis)
- [Part 2A: Focused generation and power-budget MVP](#part-2a-focused-generation-and-power-budget-mvp)
- [Part 3: Station power context](#part-3-station-power-context)
- [Schema / Data Model Additions](#schema--data-model-additions)
- [Implementation Phases](#implementation-phases)
  - [Phase 0: Scope and evidence intake](#phase-0-scope-and-evidence-intake)
  - [Phase 1: EPS graph foundation](#phase-1-eps-graph-foundation)
  - [Phase 2: API and database integration](#phase-2-api-and-database-integration)
  - [Phase 3: Simulation and impact behavior](#phase-3-simulation-and-impact-behavior)
  - [Phase 4: Web and station context](#phase-4-web-and-station-context)
  - [Phase 5: Validation and handoff](#phase-5-validation-and-handoff)
  - [Phase 6: Generation and power-budget MVP](#phase-6-generation-and-power-budget-mvp)
- [Design Decisions](#design-decisions)
- [Test Strategy](#test-strategy)
- [Open Questions](#open-questions)

## Purpose

- Replace the next modeling focus with a real ISS electrical-power architecture.
- Make every EPS node, relationship, and parameter traceable to a source.
- Give users a small, understandable path from solar generation to station loads.
- Keep simulated values and visual assumptions visibly separate from documented facts.

## Problem Statement

| Problem | Observed Impact |
|---|---|
| **Confirmed:** The repository currently contains 1 source-backed system graph: Atmosphere. | EPS has 0 graph nodes, relationships, or source claims today. |
| **Confirmed:** The station view currently contains 7 illustrative hotspots. | None of those markers establishes a verified electrical location. |
| **Confirmed:** NASA describes the ISS EPS as generation, storage, power management, and distribution. | The application has no corresponding EPS taxonomy or query contract. |
| **Projected:** Adding power concepts without an applicability date would mix historical and current ISS configurations. | A source may be technically correct for one configuration while misleading for another. |
| **Projected:** Public sources provide architecture and rated values more readily than live ISS telemetry. | Electrical telemetry will need explicit `simulated` labeling unless a public data feed is approved. |

## Stakeholders & Roles

| Stakeholder | Role | What They Need From This System |
|---|---|---|
| Project developer | Builds and extends the digital twin | Stable source, graph, simulation, and UI contracts. |
| Systems learner or reviewer | Explores ISS power relationships | A small graph with evidence and clear uncertainty labels. |
| Future AI assistant | Answers bounded power questions | Source-linked entities, claims, parameters, and failure paths. |

## System Overview

```text
NASA EPS sources + applicability dates
              │
              ▼
     reviewed claims and evidence
              │
              ▼
       EPS system graph ───────► Graph / evidence UI
              │
              ├────────────────► deterministic simulation
              │
              └────────────────► station power landmarks
```

The user explores a bounded electrical-power model rather than an unrestricted
ISS database. The API serves source-backed graph data and clearly labeled
simulation state. The station view provides spatial context for arrays, truss
channels, and other power landmarks only when their placement is supported by a
source; the visual GLB remains context, not certified engineering geometry.

## Part 1: Source-grounded EPS knowledge

### Concept

Users can inspect how the ISS generates, stores, manages, and distributes
electrical power. Each entity opens an evidence view that explains which source
supports its identity, role, rating, installation context, or historical status.

The first slice covers solar-array generation, battery storage, and power
management/distribution. It does not attempt to model every station load or
reconstruct a complete flight-qualified electrical schematic.

### Why This Approach

An evidence-first graph is preferred over a broad hand-authored model because it
keeps the project useful while the source set is still small. A full circuit
solver was considered, but it would imply electrical parameters and topology that
the approved sources do not yet provide. A generic spacecraft EPS template was
also considered, but it would blur ISS-specific facts with design assumptions.

### Operational Scenarios

**Sunny day**

1. A user opens the EPS graph.
2. The user selects an iROSA or legacy Solar Array Wing.
3. The evidence panel shows its source, installation/channel context, and
   applicability date.
4. The user follows power-flow edges toward storage, distribution, and a station
   load.

**Failure modes**

| Failure | Behavior |
|---|---|
| Source is historical or configuration-limited | Show the applicability period and prevent a current-state claim. |
| A relationship lacks evidence | Keep it out of the reviewed graph or label it as an explicit inference. |
| Neo4j is unavailable | Use the deterministic EPS fixture only when the UI labels the fallback. |
| A user asks for unsupported hardware detail | Return a qualified answer rather than inventing a rack or rating. |

### Implementation Touch Points

- `references/electrical/` - source manifest, reviewed claims, and extraction notes.
- `packages/domain/` - truth class, applicability, and evidence-linked entity fields.
- `packages/graph-data/` - bounded EPS nodes, edges, claims, and validation.
- `packages/station-context/` - source-backed power landmark metadata.

### Expected Impact

The first gate targets a deterministic EPS graph with at least 20 reviewed nodes,
30 reviewed relationships, and zero unreferenced published claims. Exact counts
may be lower if the source review rejects candidates; the gate then records the
smaller approved boundary instead of filling gaps with guesses.

## Part 2: Power-flow exploration and analysis

### Concept

Users can trace a documented path from a generation asset through a power
channel, storage or management equipment, and a consuming load. They can also
activate a bounded electrical scenario and see which graph entities are affected.

Simulation results are deliberately presented as modeled outcomes. They do not
pretend to be live ISS telemetry or an operational recommendation.

### Why This Approach

A fixed-step deterministic simulation matches the existing project behavior and
makes tests and explanations reproducible. A live telemetry integration is
deferred because no approved public ISS EPS telemetry feed is currently in the
scope. A general-purpose electrical network solver is also deferred until the
source set contains the parameters needed to justify one.

### Operational Scenarios

**Sunny day**

1. The user activates the nominal EPS state.
2. The user advances one or more fixed steps.
3. The UI shows array generation, battery state, bus state, and load state with a
   simulated badge.
4. The user opens the evidence that defines each modeled range or relationship.

**Failure modes**

| Failure | Behavior |
|---|---|
| One power channel is unavailable | Highlight documented downstream paths and label the scenario as simulated. |
| Battery state reaches a configured boundary | Produce a visible alert tied to the modeled requirement or source parameter. |
| A distribution unit is unavailable | Bound traversal at the known graph depth and explain what is not modeled. |
| Simulation input is invalid | Reject it with a structured validation error and preserve the previous state. |

### Implementation Touch Points

- `packages/simulation/` - EPS fixed-step state and scenarios.
- `packages/impact/` - bounded EPS failure-path analysis.
- `apps/api/src/graphql.ts` - multi-system query and mutation contract.
- `apps/web/components/` - EPS graph, telemetry, and impact presentation.

### Expected Impact

The simulation gate targets at least three bounded scenarios, deterministic
replay for identical inputs, and an explicit `isSimulated` indicator on every
modeled result. No scenario will claim to predict current station operations.

## Part 2A: Focused generation and power-budget MVP

The active EPS demonstrator is a deliberately small generation-and-budget
model. It is not the historical channel simulator and it is not a circuit
solver. Current NASA sources establish the identity/count of **Solar Panels
(8)** and **iROSA Solar Panels (6)** plus the augmentation relationship. They
do not provide a public live output feed, a complete current load inventory, or
certified storage parameters. Those missing values are held in the versioned
assumption register at
[`references/electrical/power-budget-assumptions.json`](references/electrical/power-budget-assumptions.json).

### Fixed-step model

For each one-minute step, the engine applies the same deterministic equations:

```text
mainOutput = mainCapacity × sunlight × mainAvailability × efficiency
irosaOutput = irosaCapacity × sunlight × irosaAvailability × efficiency
totalGeneration = mainOutput + irosaOutput
netPower = totalGeneration − stationLoad
reserve = clamp(previousReserve + netPower × timestep × 100 /
                (secondsPerHour × storageCapacity), 0, 100)
```

The default demonstration assumptions are 72 kW for the main-panel group,
48 kW for iROSA, a 70 kW abstract station load, 90% path efficiency, and a
100 kWh abstract reserve bucket initialized at 50%. These numbers are not NASA
measurements or ISS limits. Every generated state and scenario carries
`source: simulation`, `isSimulated: true`, and a simulation-assumption basis.

### Demo scenarios

| Scenario | Overlay | What the user should learn |
| --- | --- | --- |
| Nominal sunlit operation | Both fleets available; baseline modeled load | Generation exceeds the modeled load and reserve rises. |
| Eclipse | Sunlight fraction set to 0 for at most 2,100 s | The abstract reserve depletes when solar generation is unavailable. |
| Main solar-panel group unavailable | Solar Panels (8) contribution set to zero | iROSA remains visible as an augmentation source; net power changes. |
| Station load surge | Modeled load multiplied by 1.25 | Demand stress can reduce net power without changing source identity. |

Scenarios are demonstrations of state transitions, not failure predictions,
operating recommendations, or claims about the current ISS state. The engine
is wall-clock-free, resettable, and replayable. The GraphQL API exposes
`powerBudgetState`, `powerBudgetScenarios`, `advancePowerBudget`,
`activatePowerBudgetScenario`, and `resetPowerBudget`; the web panel keeps the
same contract when the API is unavailable by using the deterministic fixture.

### Resume/demo boundary

When presenting this work, describe the source-backed graph facts first, then
describe modeled outputs as assumptions. The station load, reserve, sunlight,
availability, efficiency, status bands, and all kW/% values are simulation
outputs. Historical battery, PMAD, channel, and rack records remain auditable
evidence but are not inputs to the active power-budget model. For the complete
assumption/scenario table and smoke steps, see
[`references/electrical/README.md`](references/electrical/README.md) and
[`PHASE_6_EPS_POWER_BUDGET_GATE.md`](PHASE_6_EPS_POWER_BUDGET_GATE.md).

## Part 3: Station power context

### Concept

The station view adds a small set of electrical landmarks: solar-array groups,
truss power-channel anchors, and other externally identifiable power elements.
Selecting one opens its EPS graph entity and evidence.

The view is a navigation aid. It does not infer internal rack positions from
mesh proximity and does not convert a 2D diagram into certified 3D coordinates.

### Why This Approach

Using large, externally visible power landmarks gives the user useful spatial
orientation while respecting source limits. Placing OGA, CDRA, or internal
distribution hardware by visual guess was considered and rejected because those
locations require rack-level evidence. A separate power context layer also keeps
the current Atmosphere hotspot slice intact for later reuse.

### Operational Scenarios

**Sunny day**

1. The user opens the station power context.
2. Array and truss landmarks appear with a power-specific key.
3. Selecting an array opens its source-backed EPS record.
4. The user can return to the EPS graph without losing evidence context.

**Failure modes**

| Failure | Behavior |
|---|---|
| The GLB asset is unavailable | The accessible power-landmark list remains usable. |
| A source only supports module-level placement | Render a module anchor and label its granularity. |
| A landmark is absent from the GLB revision | Keep the evidence record but mark the visual asset as unavailable for that landmark. |
| Coordinates are approximate | Display the spatial confidence and retain the source locator. |

### Implementation Touch Points

- `apps/web/components/StationExplorer.tsx` - power context and landmark controls.
- `packages/station-context/src/` - EPS landmark catalog and spatial confidence.
- `apps/web/public/assets/README.md` - visual asset and source provenance.

### Expected Impact

The station gate targets at least four source-backed power landmarks and zero
markers whose metadata claims equipment-level precision without equipment-level
evidence.

## Schema / Data Model Additions

The EPS model extends the existing entity/evidence pattern without allowing
unscoped edges:

```text
EPSSystem
  ├─ EPSSubsystem (generation | storage | PMAD)
  ├─ PowerAsset (SAW | iROSA | battery | DCSU | MBSU | RPCM | load)
  ├─ PowerChannel
  ├─ EPSRequirement
  ├─ EPSTelemetryChannel
  └─ EPSFailureMode

Relationships:
  CONTAINS, GENERATES, CHARGES, ROUTES_THROUGH, DISTRIBUTES_TO,
  POWERS, MONITORS, HAS_REQUIREMENT, HAS_FAILURE_MODE
```

Every published node or edge carries evidence IDs, a truth class, and an
applicability status such as `current`, `historical`, or `configuration-limited`.
Spatial records additionally carry granularity, confidence, and a source locator.

## Implementation Phases

### Phase 0: Scope and evidence intake

- Objective: Freeze the EPS boundary and register a reviewable source set.
- Deliverables: EPS source manifest, extraction notes, approved/secondary source
  labels, and archive note for the Atmosphere vertical slice.
- Dependencies: `EPS_CONOPS.md` and current Phase 4 baseline.
- Gate for Phase 1: Every planned EPS concept has a source candidate or is marked
  as an explicit open question.

### Phase 1: EPS graph foundation

- Objective: Build a source-backed EPS domain and deterministic graph fixture.
- Deliverables: EPS IDs, evidence-linked claims, nodes, edges, validation, and
  graph-data tests.
- Dependencies: Phase 0.
- Gate for Phase 2: The graph validates with no orphaned IDs or unreferenced
  reviewed claims.

### Phase 2: API and database integration

- Objective: Serve EPS and Atmosphere graphs through one bounded multi-system API.
- Deliverables: system-aware GraphQL queries, Neo4j seed/reset for EPS, fixture
  fallback, and API tests for both systems.
- Dependencies: Phase 1.
- Gate for Phase 3: Clean Neo4j seed and fixture fallback return equivalent EPS
  snapshots and preserve existing Atmosphere tests.

### Phase 3: Simulation and impact behavior

- Objective: Add deterministic EPS state, scenarios, and bounded impact paths.
- Deliverables: EPS telemetry definitions, three scenarios, simulation labels,
  reset/replay behavior, and impact tests.
- Dependencies: Phase 2.
- Gate for Phase 4: Same inputs produce the same outputs; every modeled value is
  labeled simulated; documented and scenario paths remain distinguishable.

### Phase 4: Web and station context

- Objective: Make EPS the new primary exploration path without removing the
  Atmosphere compatibility route.
- Deliverables: EPS graph route, evidence panel, simulation/impact controls, and
  source-backed array/truss landmark controls in the station view.
- Dependencies: Phase 3 and the registered NASA visual asset.
- Gate for Phase 5: Browser smoke checks show source links, system switching,
  EPS simulation labels, impact highlighting, and accessible landmark controls.

### Phase 5: Validation and handoff

- Objective: Close the EPS gate and document what remains unsupported.
- Deliverables: full checks, source provenance updates, README/roadmap update,
  EPS acceptance report, and explicit next-phase handoff.
- Dependencies: Phase 4.
- Gate: `PHASE_GO` only when all reviewed data is traceable, all simulation is
  labeled, and no visual marker overstates spatial certainty.

The gate is recorded in [`PHASE_5_EPS_GATE.md`](PHASE_5_EPS_GATE.md). The
machine-readable and narrative claim dispositions are in
[`references/electrical/phase-5-claim-audit.json`](references/electrical/phase-5-claim-audit.json)
and [`references/electrical/phase-5-claim-audit.md`](references/electrical/phase-5-claim-audit.md).
Phase 5 accepts 11 direct source claims, retains inferred records with explicit
warnings, labels all four telemetry channels simulated, and marks all five EPS
 station coordinates illustrative. The next handoff is the focused generation
 and power-budget MVP in the Phase 6 plan; a grounded AI assistant remains
 future work after that gate and is not implemented or implied here.

### Phase 6: Generation and power-budget MVP

- Objective: Replace the historical channel-oriented demonstration as the
  active EPS operational view with a small, deterministic generation and
  power-budget model.
- Deliverables: versioned simulation assumptions, Zod contracts, fixed-step
  engine, four bounded scenarios, GraphQL queries/mutations, fixture fallback,
  focused web panel, smoke checklist, and validation gate.
- Dependencies: EPS Phases 0–5.
- Gate: [`PHASE_6_EPS_POWER_BUDGET_GATE.md`](PHASE_6_EPS_POWER_BUDGET_GATE.md)
  records full checks and known limitations. It is `PHASE_GO` only when every
  operational number is explicitly simulated and the current-source graph,
  evidence, and station routes remain usable.

## Design Decisions

| Decision | Rationale |
|---|---|
| Preserve Atmosphere instead of deleting it | The existing graph and tests remain a reusable, source-backed reference slice. |
| Add EPS as a bounded system with a new system ID | It avoids corrupting Atmosphere contracts and allows system switching. |
| Prefer NASA primary sources | The project needs traceability and applicability dates, not generic spacecraft facts. |
| Retain historical EPS documents with dates | Older sources explain architecture but may not describe the current post-iROSA configuration. |
| Separate documented, inferred, simulated, and illustrative data | Users must be able to tell what is known from what is modeled or assumed. |
| Use a fixed-step EPS simulation | It is reproducible and honest about the absence of a public live telemetry feed. |
| Defer a complete circuit solver | The initial source set does not justify all electrical parameters or a certified analysis. |
| Add external power landmarks before internal equipment markers | Arrays and trusses are visibly identifiable; rack positions need more evidence. |
| Keep the existing NASA GLB as visual context | Replacing the asset is unnecessary for the EPS graph and would expand scope. |
| Keep AI assistant work after the EPS gate | The assistant should consume a stable, source-backed EPS contract. |

## Test Strategy

**Phase 0**

- Source manifest validation - Pass: every source has URL, authority, date,
  applicability, and review status.

**Phase 1**

- EPS graph validation - Pass: no orphan IDs, duplicate IDs, or claims without
  evidence; fixture snapshot is deterministic.

**Phase 2**

- API/Neo4j parity - Pass: clean seed and fixture fallback return the same EPS
  entity/edge IDs and existing Atmosphere tests remain green.

**Phase 3**

- Simulation and impact - Pass: three scenarios replay deterministically, reset
  fully, and mark every modeled result as simulated.

**Phase 4**

- Web and accessibility smoke - Pass: EPS graph, evidence links, impact paths,
  and keyboard-accessible station landmarks work with and without WebGL.

**Phase 5**

- Full repository checks - Pass: typecheck, tests, lint, API build, web build, and
  `git diff --check` succeed; source and assumption audits report no unreviewed
  EPS claims.

**Phase 6**

- Power-budget validation - Pass: assumption validator, contract/engine/API
  tests, fixture/API smoke, deterministic replay, provenance checks, typechecks,
  builds, lint, and `git diff --check` succeed. Live Neo4j seed remains an
  environment-dependent optional smoke step when Docker is reachable.

## Open Questions

- Which public NASA source provides the most current detailed EPS rack/channel
  inventory? Deferred until the initial architecture graph is stable.
- Should the electrical graph include Russian-segment power hardware in the first
  slice, or begin with the USOS EPS? Deferred to keep the first source set bounded.
- Is a public, current ISS EPS telemetry feed available for project use? Until
  approved, all telemetry remains deterministic simulation.
- Should power landmarks become a separate station route or a filter within the
  existing station route? The first implementation can choose the lower-risk
  route after the graph contract is complete.
- Which loads are important enough to model first without inventing a complete
  station load inventory? Deferred until source review identifies named loads.
