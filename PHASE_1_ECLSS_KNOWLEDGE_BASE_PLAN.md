# Phase 1 — Atmosphere System Knowledge Base Implementation Plan

This plan turns the current 8-node ECLSS fixture into a reviewed, internally
consistent Atmosphere System knowledge base. It is a data and validation phase only. It does not
add simulation, impact analysis, AI, document ingestion, or the glTF viewer.

## Objective

Create a source-traceable Atmosphere System graph that can support the next phases without
requiring the UI or API to change its core entity contract.

## Current Baseline

- The graph currently contains 8 nodes and 7 relationships.
- Nodes cover the ISS, ECLSS, two components, two resources, one telemetry
  channel, and one failure scenario.
- The API can seed Neo4j, fall back to a deterministic fixture, and return
  bounded GraphQL neighborhoods.
- Evidence records exist, but the fixture still uses a small synthetic source
  set and does not represent the complete ECLSS domain.

## Target Scope

### Domain coverage (approved scope)

The model covers one scoped Atmosphere System with two areas:

1. Atmosphere Control and Supply (ACS)
2. Atmosphere Revitalization (AR)

Oxygen generation and carbon-dioxide/oxygen recovery are included only where
the approved Atmosphere System sources support those functions. Water Recovery
and Management is explicitly out of scope; an OGA feed-water resource is not
Water Recovery hardware.

### Target inventory

| Entity type | Target | Purpose |
|---|---:|---|
| System | 1 | Scoped Atmosphere System root context |
| Subsystem | 2 | Atmosphere Control and Supply and Atmosphere Revitalization |
| Component/resource nodes | 25–50 | Operational graph surface |
| Relationships | 60–150 | Flow, containment, dependency, monitoring, and failure links |
| Requirements | 10–20 | Mission or subsystem expectations |
| Telemetry channels | 15–30 | Nominal values and simulation inputs for Phase 2 |
| Failure scenarios | 5–10 | Reviewed failure starting points |
| Evidence records | At least one per node and edge | Provenance and confidence |

### Minimum named inventory

The first complete dataset should include, at minimum:

**Atmosphere Control and Supply**

- Cabin Pressure Control Assembly
- Overpressure Relief Valve
- Pressure Equalization Interface
- Nitrogen and Oxygen Supply Manifolds and High-Pressure Tanks
- NORS Resupply Interface
- Oxygen Generation Assembly
- Oxygen and Hydrogen Outlets

**Atmosphere Revitalization**

- Carbon Dioxide Removal Assembly
- Desiccant Adsorbent Bed and Air Selector Valves (historical context)
- Trace Contaminant Control System
- Molecular Sieve Bed and Catalytic Oxidizer
- Common Cabin Air Assembly and Charcoal/HEPA Particle Scrubber
- Cabin Air Sample Distribution System and Major Constituent Analyzer
- Air Quality Monitor and ANITA-2 In-flight Analyzer
- Carbon Dioxide Reduction Assembly / Sabatier Reactor
- Four-Bed and Thermal-Amine Scrubbers (proposed technology context)
- Plasma Pyrolysis Assembly (proposed oxygen-recovery research; not current hardware)

The remaining target nodes should represent resources, requirements, telemetry,
failure scenarios, supporting interfaces, and cross-area dependencies rather
than arbitrary filler nodes.

## Work Packages

### WP1 — Freeze identifiers and entity conventions

- Define stable kebab-case IDs for every entity.
- Define the ownership rules for `systemId`, `subsystemId`, and relationship
  endpoints.
- Define which values belong in typed fields versus the flexible `properties`
  map.
- Define display labels and relationship labels separately from IDs.
- Record the conventions in the data package README or this plan before adding
  the larger dataset.

**Completion check:** No two entities share an ID, every component/resource has
an owning area, and every relationship endpoint resolves to a known ID.

### WP2 — Close schema gaps

Review `packages/domain/src/index.ts` against the Phase 1 inventory and add only
fields needed to represent the reviewed data:

- Component criticality and lifecycle/status metadata.
- Resource quantity/unit metadata where a value is meaningful.
- Requirement priority, status, and verification information.
- Telemetry nominal range, cadence, and simulation marker.
- Failure scenario severity, effects, and mitigation references.
- Relationship metadata for direction, evidence, and assumptions.

Every added schema must export an inferred TypeScript type and preserve evidence
records. Keep optional fields optional when the source does not provide them.

**Completion check:** Valid Phase 1 records parse; malformed IDs, ranges,
evidence, and relationship endpoints fail validation with useful errors.

### WP3 — Establish the evidence registry

The initial manual source manifest is now at
`references/atmosphere/source-manifest.json`. Its extraction and review statuses
are tracked per source. The first pass extracted pages 2 and 6 from
`nasa-ecls-overview-events-2023` into `references/atmosphere/claims.json`. A
targeted pass over the remaining manifest sources is in
`references/atmosphere/claims-additional.json`. The project owner accepted all
45 extracted claims; they are approved for domain-ID mapping but have not yet
been published to graph seed data.

Create a small registry of source records before populating claims:

- Give each source a stable evidence ID.
- Record title, source name, URI when available, locator/page, retrieval date,
  and evidence level.
- Keep direct quotes or concise summaries short and attributable.
- Distinguish public documentation from project assumptions and simulated values.
- Do not add a high-confidence claim when the source only supports an inference.

The first pass may use reviewed public documentation plus clearly labeled project
assumptions. It must not fabricate NASA or partner citations.

**Completion check:** Every node and relationship points to at least one
evidence record; every simulated or assumed value is visibly labeled, and
proposed or historical hardware is not represented as current ISS hardware.

### WP4 — Build the expanded Atmosphere System catalog

Replace the minimal fixture with a structured dataset grouped by the approved
ACS and AR areas:

- Add the system and two-subsystem hierarchy.
- Add the minimum named ACS/AR inventory and supporting atmosphere resources.
- Add requirements and their relationship to owning subsystem/components.
- Add telemetry channels and their monitored entity relationships.
- Add failure scenarios and their affected component/requirement relationships.
- Add cross-area dependencies only when a source or explicit assumption supports
  them.

Keep the data declarative in `packages/graph-data`; do not embed the catalog in
GraphQL resolvers or UI components.

**Completion check:** The seed dataset reaches the target counts without
duplicate IDs, orphan references, or unexplained placeholder entities.

### WP5 — Build the relationship map

Use only the approved relationship types unless the domain review identifies a
missing type. Expected relationships include:

- `CONTAINS`: system/subsystem/component hierarchy.
- `SUPPLIES`: component to resource.
- `MONITORS`: telemetry to resource/component.
- `HAS_REQUIREMENT`: subsystem/component to requirement.
- `HAS_TELEMETRY`: component/resource to telemetry channel.
- `HAS_FAILURE_MODE`: component to failure scenario.
- `DEPENDS_ON`: component or subsystem dependency.
- `CONNECTS_TO`: physical or logical interface where justified.

For every edge, record direction, relationship label, evidence, and an optional
short rationale in `properties`.

**Completion check:** Every edge has two valid endpoints, a supported type, and
evidence metadata. Reverse traversal does not create contradictory semantics.

### WP6 — Add deterministic data-quality validation

Add checks that run without Neo4j and fail before seeding:

- Entity IDs are unique.
- Relationship IDs are unique.
- Relationship endpoints exist.
- Entity kinds match their expected properties.
- Required evidence is present.
- Evidence levels and source fields are valid.
- Telemetry ranges have `min <= max`.
- Requirements, telemetry, and failure references point to existing entities.
- Counts fall within the Phase 1 target ranges.
- No placeholder or synthetic source is presented as a documented fact.

**Completion check:** A deliberately corrupted fixture fails with a targeted
diagnostic; the complete fixture passes deterministically.

### WP7 — Seed and verify Neo4j

Update the seed/reset workflow only after fixture validation passes:

- Reset and reseed the complete graph.
- Preserve the unique entity constraint.
- Store stable domain IDs on nodes and relationships.
- Verify node, edge, and evidence counts through a health/data check.
- Confirm live GraphQL responses use domain IDs rather than Neo4j internal IDs.
- Confirm the fixture fallback returns the same graph shape as Neo4j for the
  tested queries.

**Completion check:** A clean Docker Neo4j instance can be reset, seeded, queried,
and reseeded without manual browser edits.

### WP8 — Preserve the existing UI/API contract

Keep the first UI behavior stable while the data grows:

- GraphQL subsystem and neighborhood queries remain bounded.
- React Flow renders the larger graph without hard-coded node lists.
- Evidence selection shows source and evidence level for the selected entity.
- Empty, missing, and invalid entities remain clear to the user.
- The Vite frontend still builds against the shared domain package.

**Completion check:** The existing `/graph` and `/station` smoke paths work with
the expanded fixture and with live Neo4j.

## Files and Responsibilities

| Area | Primary files | Phase 1 responsibility |
|---|---|---|
| Domain contract | `packages/domain/src/index.ts` | Add only the fields and validations needed by the catalog |
| Dataset | `packages/graph-data/src/index.ts` | Own nodes, edges, evidence registry, and seed statements |
| Data checks | `packages/graph-data/src/*.test.ts` or equivalent | Validate counts, references, evidence, and consistency |
| Neo4j boundary | `apps/api/src/graph-store.ts` | Keep seed/reset and live mapping parameterized and ID-safe |
| GraphQL | `apps/api/src/graphql.ts` | Preserve bounded response shapes and input validation |
| API tests | `apps/api/src/index.test.ts` | Verify fixture and live-compatible response contracts |
| Graph UI | `apps/web/components/GraphExplorer.tsx` | Render data-driven nodes and evidence without catalog knowledge |
| Living status | `BOOTSTRAP_PLAN.md` | Record verification results and accepted limitations |

## Implementation Sequence

Implement the work packages in this order:

```text
WP1 identifiers
  → WP2 schemas
  → WP3 evidence registry
  → WP4 catalog
  → WP5 relationships
  → WP6 data-quality checks
  → WP7 Neo4j seed verification
  → WP8 API/UI regression
```

Do not start Phase 2 simulation work until WP6 passes. Simulation thresholds
depend on stable telemetry and requirement IDs.

## Acceptance Criteria

Phase 1 is complete when:

- The expanded dataset covers ACS and AR and keeps Water Recovery out of scope.
- Every graph entity and relationship has evidence metadata.
- Documented, assumed, and simulated values are distinguishable.
- No relationship points to an unknown entity.
- The dataset passes deterministic validation before seeding.
- Neo4j reset/seed/health checks pass on a clean Docker volume.
- Fixture and live Neo4j responses use the same domain IDs and GraphQL shapes.
- `pnpm typecheck`, `pnpm test`, `pnpm --filter @orbital/api seed:reset`, and the
  web production build pass.
- `/graph` remains usable with the expanded graph and selected evidence.
- The changes and gate result are recorded in `SYSTEMS_IMPLEMENTATION_ROADMAP.md`
  and `BOOTSTRAP_PLAN.md`.

## Non-Goals

- Adding simulation clocks, alerts, or scenario execution.
- Implementing impact analysis or AI tool calling.
- Uploading or automatically extracting documents.
- Loading an ISS glTF model.
- Making claims about live ISS operations or certified aerospace performance.
- Modeling every ISS subsystem.

## Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Source material does not support a requested value | Keep the field optional or label the value assumed/simulated. |
| Dataset grows through copy/paste without consistency | Validate IDs, references, counts, and evidence before seeding. |
| Neo4j and fixture outputs diverge | Compare the same GraphQL queries against both stores. |
| More relationship types are added ad hoc | Require a domain review and schema/test update for each new type. |
| UI becomes coupled to catalog details | Keep display and traversal data-driven through GraphQL. |
| Phase 1 becomes a research project | Stop at the target counts and defer unsupported claims. |

## Open Decisions Before Implementation

- Which public documents will be the approved source set for each ECLSS area?
- Which component criticality vocabulary should be used: ordinal levels, numeric
  score, or both?
- Should evidence records be shared by multiple claims or copied per claim?
- Which telemetry values are illustrative enough for Phase 2 simulation?
- Should requirements be modeled as individual nodes now or introduced with the
  simulation/status phase?

## Working Checklist

- `[x]` Approve identifier and evidence conventions.
- `[x]` Approve the Phase 1 source set.
- `[x]` Update domain schemas.
- `[x]` Build the expanded two-area Atmosphere System catalog.
- `[x]` Build and validate the relationship map.
- `[x]` Add deterministic data-quality tests.
- `[x]` Seed and verify clean Neo4j.
- `[x]` Run API and UI regression checks.
- `[x]` Record the phase gate and update the roadmap.

## Change Log

- 2026-08-02: Created the Phase 1 implementation plan for the ECLSS knowledge base.
- 2026-08-03: Completed targeted extraction for all manifest sources and recorded
  project-owner approval for all 45 candidate claims; graph publication remains
  gated on domain-ID mapping.
- 2026-08-03: Scope gate applied: Phase 1 models only Atmosphere Control and
  Supply plus Atmosphere Revitalization. Water Recovery and Management is
  explicitly excluded; oxygen generation/recovery is limited to approved
  Atmosphere System source claims.

## Gate Result

`PHASE_GO` — 71 nodes and 103 relationships pass deterministic validation;
`pnpm typecheck`, `pnpm test`, API/web builds, clean Neo4j reset/reseed, and
live GraphQL checks pass. Fixture/live parity matches at bounded neighborhood
depths 1–3 and for both scoped subsystem queries. Water Recovery is excluded;
proposed and historical systems remain labeled.
