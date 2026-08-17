# Orbital Twin Remaining Systems — Implementation Roadmap

This document is the working plan for the capabilities after the bootstrap
vertical slice. Each phase is intentionally independent enough to implement,
test, and review on its own. Update the status and gate evidence as work moves
forward.

## Table of Contents

- [Purpose](#purpose)
- [Current Baseline](#current-baseline)
- [Operational Model](#operational-model)
- [Implementation Order](#implementation-order)
  - [EPS Phase 0: Scope and Evidence Intake](#eps-phase-0-scope-and-evidence-intake)
  - [Phase 1: Complete the ECLSS Knowledge Base](#phase-1-complete-the-eclss-knowledge-base)
  - [Phase 2: Add Telemetry and Simulation](#phase-2-add-telemetry-and-simulation)
  - [Phase 3: Add Impact Analysis](#phase-3-add-impact-analysis)
  - [Phase 4: Add the 3D Station Context](#phase-4-add-the-3d-station-context)
  - [EPS Phase 5: Validate and hand off](#eps-phase-5-validate-and-hand-off)
  - [EPS Phase 6: Power-Budget MVP](#eps-phase-6-power-budget-mvp)
  - [Phase 7: Add the Grounded AI Assistant](#phase-7-add-the-grounded-ai-assistant)
  - [Phase 8: Add Reviewed Document Ingestion](#phase-8-add-reviewed-document-ingestion)
  - [Phase 9: Expand Beyond ECLSS](#phase-9-expand-beyond-eclss)
  - [Phase 10: Add Operations and Collaboration](#phase-10-add-operations-and-collaboration)
- [Cross-Cutting Rules](#cross-cutting-rules)
- [Test Strategy](#test-strategy)
- [Open Questions](#open-questions)

## Purpose

- Turn the working ECLSS demonstration into a trustworthy digital-twin platform.
- Add one user-visible capability at a time with a measurable completion gate.
- Keep documented facts, simulated values, and model assumptions distinguishable.
- Delay broad platform features until the single-subsystem workflow is reliable.

## Current Baseline

The bootstrap slice is complete and runtime-verified:

- A pnpm monorepo with a Vite web app, Node/GraphQL API, shared Zod domain
  package, graph-data package, and Docker Compose Neo4j service.
- An 8-node ECLSS fixture with evidence metadata and parameterized Neo4j seed/reset.
- GraphQL health, subsystem, and bounded component-neighborhood queries.
- React Flow rendering, node selection, evidence panel, fixture fallback, and
  hotspot navigation at `/station`.
- Typechecks, tests, production builds, live Neo4j seed, and browser smoke checks.

The current implementation is a vertical slice, not yet a complete ECLSS model.
The station route uses the registered NASA ISS (B) GLB as visual context; its
hotspot coordinates are illustrative and not engineering geometry.

The EPS vertical slice is now the second reviewed system boundary. It is a
bounded 27-node/39-edge fixture with current, historical, configuration-limited,
inferred, simulated, and illustrative records kept distinct. It does not add
live telemetry or a certified electrical solver.

## Operational Model

```text
User
  │
  ▼
Vite Web App ───────────────┐
  │                         │
  │ GraphQL                 │ Approved assistant tools
  ▼                         ▼
Node/GraphQL API ─────── Grounded AI layer
  │      │       │
  │      │       └── Simulation and scenario state
  │      └────────── Evidence and reviewed documents
  └───────────────── Neo4j system graph
```

The web app is the user surface. The API owns graph access, simulation state,
impact traversals, and assistant tools. Neo4j stores the reviewed system model;
simulation state is explicitly labeled and may be reset or replayed.

## Implementation Order

| Phase | Capability | Status | Depends on |
|---|---|---|---|
| 1 | Complete the Atmosphere System knowledge base (ACS + AR) | Complete with gate | Bootstrap |
| 2 | Telemetry and simulation | Complete with gate | Phase 1 |
| 3 | Impact analysis | Complete with gate | Phase 1, Phase 2 optional for live effects |
| 4 | 3D station context | Complete with gate (NASA ISS GLB) | Bootstrap route contract; NASA ISS (B) asset registered |
| EPS 5 | EPS vertical-slice validation and handoff | Complete with gate (`PHASE_GO`) | EPS Phases 0–4 |
| EPS 6 | EPS generation and power-budget MVP | Complete with gate (`PHASE_GO`) | EPS Phases 0–5 |
| 7 | Grounded AI assistant | Not started; next handoff | EPS Phase 6 contracts and Phases 1–4 |
| 8 | Reviewed document ingestion | Not started | Evidence model and review workflow |
| 9 | Power and thermal expansion | Future | Stable ECLSS/EPS patterns |
| 10 | Operations and collaboration | Future | Multiple modeled subsystems |

---

## EPS Phase 0: Scope and Evidence Intake

The EPS pivot is specified in [EPS_CONOPS.md](EPS_CONOPS.md) and executed by
[PHASE_5_EPS_IMPLEMENTATION_PLAN.md](PHASE_5_EPS_IMPLEMENTATION_PLAN.md).
Phase 0 establishes the source-of-record and applicability boundary in
[`references/electrical/`](references/electrical/): current post-iROSA context
is kept separate from historical EPS architecture, and candidate claims remain
out of the graph until reviewed.

The completed Atmosphere System slice is preserved as an archive baseline at
[commit `18a6c0d`](https://github.com/marenas1/Orbital-Systems-Digital-Twin-Framework/commit/18a6c0d).
The EPS pivot does not move, delete, or invalidate its graph data.

---

## Phase 1: Complete the ECLSS Knowledge Base

Detailed execution plan: [PHASE_1_ECLSS_KNOWLEDGE_BASE_PLAN.md](PHASE_1_ECLSS_KNOWLEDGE_BASE_PLAN.md).

### Objective

Grow the fixture into a reviewed, internally consistent Atmosphere System model without
changing the user workflow.

### Deliverables

- Expand the graph from 8 nodes to 71 nodes and 103 evidence-backed edges.
- Cover Atmosphere Control and Supply and Atmosphere Revitalization. Oxygen
  generation/recovery appears only where approved Atmosphere System claims
  support it; Water Recovery and Management is excluded.
- Add 10–20 requirements, 15–30 telemetry channel definitions, and 5–10
  documented failure scenarios.
- Attach evidence records to every node and relationship.
- Add stable identifiers, criticality, subsystem ownership, and conservative
  properties to the domain schemas.
- Add data-quality checks for orphan nodes, missing evidence, duplicate IDs, and
  invalid relationship endpoints.
- Keep unsourced values marked as simulated or assumed.

### Dependencies

Bootstrap only. This phase does not require the 3D viewer or AI layer.

### Gate

The API can seed and reload the complete Atmosphere System graph, every edge resolves to two
known nodes, every modeled entity has evidence metadata, and the graph explorer
can render the larger dataset without manual data patching.

Phase 1 gate result: `PHASE_GO`. Fixture validation, typechecks, tests, API/web
builds, clean Neo4j reset/reseed, node/edge/evidence counts (71/103 and
71/71, 103/103), and live GraphQL checks pass. Fixture/live parity matches at
neighborhood depths 1–3 and for both scoped subsystem queries. No unsupported
Water Recovery nodes or claims are published.

### Explicitly out of scope

Complete ISS modeling, certified engineering values, live NASA telemetry, and
automated document extraction.

---

## Phase 2: Add Telemetry and Simulation

Detailed execution plan: [PHASE_2_TELEMETRY_SIMULATION_PLAN.md](PHASE_2_TELEMETRY_SIMULATION_PLAN.md).

### Objective

Provide a deterministic simulation that makes component state, telemetry, alerts,
and requirement status observable without implying real operational data.

### Deliverables

- Add an in-memory simulation engine with a defined clock and reset operation.
- Generate nominal telemetry for the modeled channels.
- Support exactly three bounded scenario overlays: simulated OGA shutdown,
  simulated CDRA degradation, and simulated rapid depressurization.
- Derive alerts and requirement status from explicit thresholds and relationships.
- Label every generated value as simulated and expose its scenario/time context.
- Add a small simulation panel with start, pause, reset, and scenario selection.
- Persist only approved scenario snapshots; do not treat simulation output as
  evidence.

### Dependencies

Phase 1 domain and graph data. Impact analysis may consume this phase but does not
block its implementation.

### Gate

Resetting the same scenario produces the same result; a scenario changes the
expected telemetry and alert state; the UI distinguishes simulated values from
documented facts; no simulation operation changes the reviewed graph model.

Phase 2 gate result: `PHASE_GO`. The API-owned fixed-step engine consumes all
15 Phase 1 telemetry definitions and supports exactly three bounded scenarios:
simulated OGA shutdown, simulated CDRA degradation, and simulated rapid
depressurization. Contract, engine, GraphQL, fixture fallback, and Vite panel
regressions pass; generated values, alerts, and evaluations are marked
`source: simulation` and `isSimulated: true`. Neo4j graph/evidence state remains
unchanged.

### Explicitly out of scope

Physics-grade simulation, real telemetry ingestion, flight control, and
probabilistic failure prediction.

---

## Phase 3: Add Impact Analysis

### Objective

Let a user select a failed or degraded component and see the affected downstream
components, resources, requirements, and paths.

Detailed execution plan: [PHASE_3_IMPACT_ANALYSIS_PLAN.md](PHASE_3_IMPACT_ANALYSIS_PLAN.md).

### Deliverables

- Add a bounded, predefined impact traversal in the API.
- Return affected node IDs, path depth, relationship labels, criticality, and
  affected requirements.
- Add a graph highlight mode for the returned paths.
- Add a concise impact summary beside the evidence panel.
- Support both documented graph impact and scenario-adjusted impact, with the
  distinction visible in the UI.
- Add traversal limits and predictable behavior for missing or disconnected nodes.

### Dependencies

Phase 1. Phase 2 is required for scenario-adjusted impact but not for the
documented-graph traversal.

### Gate

Known fixture scenarios return the expected affected nodes and paths; traversal
depth is bounded; a missing node returns a clear result; the UI highlights the
same paths returned by the API.

### Explicitly out of scope

Unbounded arbitrary Cypher, free-form user queries, and automated engineering
recommendations.

### Phase 3 gate result

`PHASE_GO`. The pure `@orbital/impact` analyzer enforces the centralized
relationship allowlist, 1–3 depth ceiling, 1–100 path ceiling, deterministic
ordering, cycle prevention, and failure-root context semantics. The API now
provides a scoped `systemSnapshot` boundary and `impactAnalysis` GraphQL
operation for documented and active-scenario modes. The Vite graph highlights
exactly returned node/edge IDs while preserving the evidence panel. Contract,
analyzer, API, fixture fallback, UI helper, typecheck, test, lint, and build
checks pass; reviewed graph/evidence/requirements and simulation definitions
remain immutable.

The Phase 4 handoff may consume returned paths for spatial highlighting, but no
3D assets or spatial assumptions are introduced by this phase.

---

## Phase 4: Add the 3D Station Context

Detailed execution plan: [PHASE_4_3D_STATION_CONTEXT_PLAN.md](PHASE_4_3D_STATION_CONTEXT_PLAN.md).

### Objective

Replace the hotspot placeholder with a usable spatial entry point into the graph.

### Deliverables

- Obtain and document an approved, distributable ISS glTF asset or a clearly
  labeled project-created proxy model.
- Load the asset in a dedicated Vite/React Three Fiber view.
- Add manually positioned ECLSS hotspots with stable domain IDs.
- Highlight or filter hotspots by subsystem and selection state.
- Preserve the route from hotspot to graph entity and evidence panel.
- Provide a loading fallback when the model asset is unavailable.

### Dependencies

Bootstrap navigation contract and an approved asset. This phase can proceed after
Phase 1 but should not block simulation or impact analysis.

### Gate

`PHASE_GO` (NASA ISS (B) GLB). The Vite app renders a client-only React Three
Fiber station context from NASA’s official ISS (B) visual model, with source,
attribution, checksum, rendering scale/offset, orbit controls, stable ACS/AR
hotspots, accessible list controls, graph/evidence navigation, and Phase 3
returned-ID impact highlighting. Asset unavailable/error states preserve hotspot
and graph navigation. Hotspot coordinates remain illustrative project mappings;
the model is not engineering-certified geometry.

### Explicitly out of scope

CAD-level accuracy, live spacecraft pose, command capability, and full ISS module
coverage.

### Phase 4 validation

- `pnpm typecheck`, `pnpm test`, `pnpm lint`, API build, and web build pass.
- Station-context schema/catalog and UI fallback tests are deterministic and do
  not require a GPU.
- `git diff --check` passes. Browser/WebGL smoke should be run locally at
  `/station`; the HTML hotspot list remains the non-WebGL fallback.

---

## EPS Phase 5: Validate and hand off

The EPS pivot is governed by [EPS_CONOPS.md](EPS_CONOPS.md) and
[PHASE_5_EPS_IMPLEMENTATION_PLAN.md](PHASE_5_EPS_IMPLEMENTATION_PLAN.md).
The completed gate record is [PHASE_5_EPS_GATE.md](PHASE_5_EPS_GATE.md), with
the source/claim audit in
[`references/electrical/phase-5-claim-audit.md`](references/electrical/phase-5-claim-audit.md)
and smoke evidence in
[`references/electrical/phase-5-smoke-checklist.md`](references/electrical/phase-5-smoke-checklist.md).

### Gate result

`PHASE_GO` on 2026-08-14. The EPS fixture contains 27 reviewed nodes and 39
reviewed edges, references all 11 accepted source claims, and keeps historical
and configuration-limited records behind explicit applicability filters. Four
telemetry channels and eight telemetry edges are deterministic and explicitly
simulated. Five station power landmarks carry evidence, applicability, and
`truthClass: illustrative`; no equipment-level coordinate is published. The
Atmosphere System routes/data remain intact and compatible.

The live Neo4j seed command is scoped (`seed:eps:reset`) and never clears
Atmosphere by default. Fixture fallback parity is automated; a Docker daemon is
required for the live seed smoke. The historical channel simulator remains a
compatibility surface; the active EPS operational view is the power-budget MVP
described below.

## EPS Phase 6: Power-Budget MVP

Detailed implementation plan:
[`PHASE_6_EPS_POWER_BUDGET_IMPLEMENTATION_PLAN.md`](PHASE_6_EPS_POWER_BUDGET_IMPLEMENTATION_PLAN.md).
The final gate is
[`PHASE_6_EPS_POWER_BUDGET_GATE.md`](PHASE_6_EPS_POWER_BUDGET_GATE.md).

### Gate result

`PHASE_GO` on 2026-08-14. The fixed-step `PowerBudgetEngine` models current
source-backed Solar Panels (8) and iROSA Solar Panels (6) context. Its
capacities, station load, reserve bucket, efficiency, sunlight, availability,
status bands, and generated values are explicit simulation assumptions. Four
scenarios (nominal, eclipse, main-array-unavailable, and load-surge) are
deterministic, resettable, and available through GraphQL and the fixture
fallback. Every runtime value carries `source: simulation` and
`isSimulated: true`; historical EPS channels, batteries, PMAD, and rack records
remain auditable but are not active-model inputs.

Typechecks, tests, lint scripts, API/web builds, assumption validation,
`docker compose config`, and `git diff --check` pass. Live Neo4j seed remains
environment-dependent when the Docker daemon is unavailable. Calibration,
telemetry ingestion, physics-grade orbit/thermal behavior, and current
channel/load topology remain deferred.

---

## Phase 7: Add the Grounded AI Assistant

### Objective

Answer system questions using approved graph, evidence, telemetry, scenario, and
impact tools while clearly separating facts from simulated effects.

### Deliverables

- Define a small allowlist of backend tools: selected entity, neighborhood,
  evidence, telemetry, scenario state, and impact analysis.
- Add structured assistant responses with citations to evidence records.
- Require the backend to gather context; do not give the model unrestricted
  database access.
- Distinguish documented facts, modeled relationships, simulated values, and
  uncertainty in the response format.
- Add conversation loading/error states and a compact source panel.
- Add refusal behavior for unsupported engineering or operational claims.
- Record tool calls and source IDs for reproducible debugging.

### Dependencies

EPS Phase 6 plus Phases 1–4. The assistant should not be treated as a substitute
for missing graph data or evidence.

### Gate

Representative questions return source-linked answers; unsupported questions are
qualified or declined; the model cannot issue arbitrary Cypher; simulated effects
are labeled; tool failures are visible and recoverable.

### Explicitly out of scope

Autonomous operations, command generation, unsupervised graph mutation, and
claims of certified engineering analysis.

---

## Phase 8: Add Reviewed Document Ingestion

### Objective

Turn source documents into reviewable evidence candidates without silently
changing the authoritative graph.

### Deliverables

- Add document upload and source-record storage.
- Extract text, page references, quotes, and candidate entities/relationships.
- Present extraction results in a human review queue.
- Allow reviewers to accept, edit, reject, or defer each candidate.
- Record reviewer, timestamp, source location, and change reason.
- Promote only approved candidates into the Neo4j model.
- Add duplicate detection and provenance links to imported records.

### Dependencies

Stable evidence schemas from Phase 1 and the assistant’s source model from Phase 7.
A Python extraction service is optional and should be introduced only when the
document workload justifies the second runtime.

### Gate

An uploaded document produces reviewable candidates; rejected candidates do not
modify the graph; accepted records remain traceable to document and page; a
reviewer can undo or supersede a previous decision.

### Explicitly out of scope

Fully automatic publication, unsupported source claims, and training a model on
unreviewed documents.

---

## Phase 9: Expand Beyond ECLSS

### Objective

Prove that the domain model and UI patterns support additional spacecraft
subsystems without copying ECLSS-specific logic.

### Deliverables

- Add Power and Thermal as separate modeled subsystems.
- Reuse the same evidence, requirement, telemetry, failure, and impact patterns.
- Add cross-subsystem relationships such as power dependencies on ECLSS hardware.
- Add subsystem filters and comparison views.
- Expand seed and fixture validation to cover cross-subsystem paths.

### Dependencies

Phases 1–3 and stable graph/UI contracts. Reviewed source workflows from Phase 8
are recommended before adding substantial scientific content.

### Gate

At least three subsystems render through the same explorer, cross-subsystem impact
paths resolve correctly, and no subsystem-specific fork of the core domain contract
is required.

### Explicitly out of scope

Complete ISS coverage and generalized user-authored spacecraft modeling.

---

## Phase 10: Add Operations and Collaboration

### Objective

Support longitudinal analysis, scenario comparison, and multiple users or models
only after the single-user system has stable semantics.

### Candidate deliverables

- Timeline and maintenance events.
- Scenario comparison and saved analysis sessions.
- Requirement coverage dashboards.
- Graph version history and auditable model changes.
- Collaborative annotations and review assignments.
- Multi-spacecraft or CubeSat templates.
- User-authored system models with scoped namespaces.

### Dependencies

Stable multi-subsystem model, evidence review, authentication/authorization
decisions, and a clear persistence strategy for user-owned state.

### Gate

Users can distinguish model versions, scenario snapshots, and annotations; changes
are attributable and reversible; one user’s model cannot silently alter another’s.

### Explicitly out of scope for the next implementation cycle

This phase is a future capability group, not the next coding task.

---

## Cross-Cutting Rules

- Keep the Neo4j boundary in the API and use parameterized, predefined traversals.
- Use Zod at API/data boundaries and export inferred TypeScript types.
- Attach evidence metadata to documented claims and label simulation separately.
- Prefer deterministic fixtures for tests and local fallback behavior.
- Keep the web app client-focused and avoid adding a second frontend runtime.
- Do not add AI, ingestion, or collaboration features to unblock missing core data.
- Update this roadmap and `BOOTSTRAP_PLAN.md` when a phase changes status.
- Every phase ends with a runnable demo path, automated checks, and a written gate result.

## Test Strategy

Each phase should pass these gates before the next phase starts:

1. Domain schemas reject invalid data and preserve evidence/provenance fields.
2. API tests cover valid requests, missing entities, bounded inputs, and database
   or tool failures.
3. Fixture tests reproduce the expected graph and scenario behavior without Neo4j.
4. Live checks run against Docker Neo4j when the phase changes graph persistence.
5. The web app builds and the affected user path is manually verified.
6. The phase gate is recorded here with the date, result, and any accepted limits.

Failure means either a broken user-visible path, an unbounded data/tool boundary,
an unlabeled simulated value, or a change that cannot be traced to its source.

## Open Questions

- Which ISS glTF asset can be legally and technically distributed with this project?
- Should the simulation clock be client-controlled, API-controlled, or replay-based?
- Which telemetry and threshold values are illustrative versus sourced from public
  documentation?
- Which model provider and deployment boundary should host the grounded assistant?
- When does document extraction justify introducing a Python service?
- What authentication and authorization model is needed before collaboration work?
- Should user-authored models share the core graph database or use isolated databases?
- Which Power and Thermal data sources are sufficiently reviewable for Phase 9?

## Change Log

- 2026-07-31: Created the roadmap for the remaining systems after the verified
  bootstrap vertical slice.
- 2026-08-03: Drafted the scoped Phase 2 telemetry and deterministic simulation
  plan for the approved Atmosphere System graph.
- 2026-08-03: Drafted the bounded Phase 3 impact-analysis plan for documented
  graph paths and scenario-adjusted annotations.
- 2026-08-03: Drafted the Phase 4 Three.js station-context plan with asset
  provenance, stable hotspots, graph navigation, and explicit fallbacks.
- 2026-08-03: Phase 4 completed with a labeled project-created proxy, shared
  station-context contracts, accessible React Three Fiber view, deterministic
  asset/hotspot tests, and graph/evidence/impact navigation. An approved
  distributable glTF/glb remains a future asset-registration decision.
- 2026-08-03: Registered NASA’s International Space Station (ISS) (B) GLB as
  the Phase 4 visual asset with source, attribution, checksum, and manifest
  rendering conventions; the project proxy remains only as historical metadata.
