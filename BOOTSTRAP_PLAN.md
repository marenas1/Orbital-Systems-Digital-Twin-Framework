# Orbital Twin Bootstrap Plan

This is the living checklist for the first usable vertical slice. Update the
status, validation log, and decisions in this file as implementation proceeds.
It is intended to be the project handoff document for the bootstrap work, so
the current state should be understandable without referring back to chat.

## Goal

Prove this path with a deliberately small ECLSS graph:

```text
3D station hotspot → frontend route → GraphQL API → Neo4j → React Flow → evidence panel
```

The initial graph contained 5–10 ECLSS nodes. The bootstrap path now feeds the
Phase 1 Atmosphere System catalog (ACS + AR) with 71 nodes and 103 relationships;
Water Recovery remains explicitly out of scope.

## Status legend

- `[ ]` Not started
- `[-]` In progress or partial
- `[x]` Complete and verified

## Work checklist

### 1. Monorepo and local development

- `[x]` Initialize Git on `main`.
- `[x]` Create the pnpm workspace layout.
- `[x]` Add `apps/web` with React, Vite, TypeScript, and Tailwind.
- `[x]` Add `apps/api` with Node.js, TypeScript, and GraphQL Yoga.
- `[x]` Add `packages/domain` for shared types and schemas.
- `[x]` Add `packages/graph-data` for seed data.
- `[x]` Add root `dev`, `lint`, `format`, `typecheck`, and `test` scripts.
- `[x]` Add Docker Compose for Neo4j Community Edition.
- `[ ]` Install pnpm and run `pnpm install`.
- `[x]` Run the root lint, format, typecheck, and test commands successfully.

### 2. Shared domain contract

- `[x]` Define the initial `GraphNode` and evidence-level schema.
- `[x]` Define schemas/types for `System`, `Subsystem`, `Component`, and `Resource`.
- `[x]` Define schemas/types for `Requirement`, `TelemetryChannel`, `FailureScenario`, and `EvidenceRecord`.
- `[x]` Define graph edge/relationship types, including relationship labels and source references.
- `[x]` Export inferred TypeScript types from every Zod schema.
- `[-]` Add schema tests for valid data, invalid data, defaults, and evidence metadata (tests are checked in; dependency execution is pending).

### 3. Neo4j client and small ECLSS graph

- `[x]` Add a Neo4j driver dependency and environment-based connection settings.
- `[x]` Implement a reusable Neo4j client module.
- `[x]` Add health-check and graceful shutdown handling.
- `[x]` Use parameterized queries and prohibit raw user-generated Cypher.
- `[x]` Add seed commands for the reviewed Atmosphere System graph.
- `[x]` Include relationships and evidence metadata on every seeded node/edge.
- `[x]` Add a repeatable reset/reseed workflow for local development.
- `[x]` Verify the graph through Neo4j Browser and an automated health/seed check.

### 4. GraphQL read API

- `[x]` Keep the API health query as a smoke-test endpoint.
- `[x]` Add a subsystem-details query.
- `[x]` Add a component-neighborhood query with a bounded traversal depth.
- `[x]` Validate GraphQL inputs using the shared domain contract.
- `[x]` Map Neo4j records to stable GraphQL response shapes.
- `[-]` Add API tests for happy paths, missing IDs, invalid depth, and database errors (fixture tests cover happy/missing/invalid; live database error coverage is pending).

### 5. React Flow explorer and evidence panel

- `[x]` Add React Flow and the graph-view route.
- `[x]` Render API nodes and edges with relationship labels.
- `[x]` Support node selection and selected-node state.
- `[x]` Add an evidence side panel for the selected entity.
- `[x]` Add loading, empty, and error states.
- `[x]` Add a small fixture/API-backed integration path for the 8-node graph.

### 6. End-to-end vertical slice

- `[x]` Render NASA’s ISS (B) GLB through React Three Fiber with source, attribution, checksum, and rendering metadata recorded in `@orbital/station-context`.
- `[x]` Add a reviewed Atmosphere System hotspot catalog with stable IDs and illustrative coordinates.
- `[x]` Make hotspot selection open the graph and preselect the matching entity.
- `[x]` Verify the complete path from hotspot to evidence panel locally.
- `[ ]` Record a short demo script or screenshot once the path is stable.

### 7. EPS vertical slice and Phase 5 gate

- `[x]` Register current and historical EPS sources with applicability and
  locator-bearing candidate claims.
- `[x]` Validate the 27-node/39-edge EPS fixture with approved-claim coverage,
  truth classes, applicability filters, and no orphan/duplicate IDs.
- `[x]` Expose EPS through scoped GraphQL, Neo4j seed/reset, deterministic
  fixture fallback, simulation, bounded impact analysis, and `/eps`/
  `/station?system=eps`.
- `[x]` Mark all EPS telemetry values simulated and all EPS station coordinates
  illustrative; preserve the Atmosphere compatibility route.
- `[x]` Record the Phase 5 gate, claim audit, smoke checklist, known limits, and
  Phase 6 generation/power-budget handoff.
- `[-]` Run live Neo4j seed smoke when a Docker daemon is available (fixture and
  scoped-reset paths are covered; this sandbox cannot access the daemon socket).

## Definition of done

Bootstrap is complete when all of the following are true:

1. A new developer can install dependencies and start Neo4j, the API, and web app
   using the documented commands.
2. The API reads a repeatable, source-traceable Atmosphere System graph from Neo4j.
3. The frontend renders that graph, supports selection, and displays evidence.
4. The shared Zod schemas are used at the API/data boundary and have tests.
5. One ISS hotspot navigates to the corresponding graph entity.
6. Root validation commands pass, or any environment-only limitation is recorded
   in the validation log below.

## Validation log

| Date | Check | Result | Notes |
|---|---|---|---|
| 2026-07-31 | Package JSON parsing | Pass | All workspace package manifests parse. |
| 2026-07-31 | `docker compose config` | Pass | Neo4j service and persistent volume are valid. |
| 2026-07-31 | Domain/API/web implementation review | Pass | Schemas, bounded GraphQL reads, fixture fallback, React Flow view, evidence panel, and hotspot navigation are present. |
| 2026-07-31 | `pnpm install` | Pass | Workspace dependencies installed and `pnpm-lock.yaml` was generated. |
| 2026-07-31 | `pnpm typecheck` | Pass | Domain, API, and Vite web packages typecheck successfully. |
| 2026-07-31 | `pnpm test` | Pass | Domain and API fixture tests pass; invalid depth is rejected as expected. |
| 2026-07-31 | `pnpm lint` | Pass | All workspace lint scripts complete successfully; dedicated lint rules remain pending. |
| 2026-07-31 | API/web production builds | Pass | TypeScript API build and Vite frontend build complete successfully. |
| 2026-08-03 | Phase 1 fixture validation | Pass | Deterministic graph-data validation passes for ACS + AR (71 nodes, 103 relationships); Water Recovery scope guard passes. |
| 2026-08-03 | Live Neo4j reset/reseed and parity | Pass | Clean reset/reseed verified 71 nodes and 103 relationships with evidence on every record; live GraphQL uses domain IDs and matches fixture at neighborhood depths 1–3 and both scoped subsystem queries. |
| 2026-07-31 | Vite dev server | Pass | `http://localhost:5173/graph` returns successfully. Browser interaction remains a manual check. |
| 2026-07-31 | Browser vertical-slice check | Pass | Station hotspot navigates to the graph, the oxygen generator is selected, and evidence can be inspected. |

## Local validation runbook

Run these commands from the repository root on a machine with Node.js, Docker,
and network access to the package registry:

```bash
# Install the pinned package manager, then dependencies.
corepack enable
corepack prepare pnpm@9.15.0 --activate
pnpm install

# Static and automated checks.
pnpm typecheck
pnpm test
pnpm lint

# Start Neo4j and seed the small ECLSS graph.
docker compose up -d neo4j
pnpm --filter @orbital/api seed:reset

# In terminal 1, require the live Neo4j connection.
NEO4J_MODE=neo4j pnpm --filter @orbital/api dev

# In terminal 2, start the Vite frontend.
pnpm --filter @orbital/web dev
```

Expected smoke checks:

- Open `http://localhost:7474` and log in with `neo4j` / `password`.
- Query API health: `curl -s http://localhost:4000/graphql -H 'content-type: application/json' --data '{"query":"{ health }"}'`.
- Open `http://localhost:5173/graph`, select a node, and confirm its evidence appears.
- Open `http://localhost:5173/eps`, select a current array and a historical PMAD
  record through the applicability filter, and confirm source/truth badges and
  claim IDs remain visible.
- Open `http://localhost:5173/station?system=eps`, confirm five power landmarks
  show spatial `illustrative` status, assumptions, applicability, and evidence;
  use the accessible list if WebGL or the asset is unavailable.
- Open `http://localhost:5173/station`, orbit/zoom the NASA ISS (B) visual model, use the keyboard-accessible hotspot list, and confirm the OGA link opens `/graph?node=component-oxygen-generation-assembly` with evidence selected. Use the ACS/AR filter and reset view controls.
- If WebGL or the NASA asset is unavailable, confirm the station route shows a clear fallback while the hotspot list and graph links remain usable.
- On `/graph`, choose a simulation scenario, click `Activate`, then `Start` and
  `Advance`; confirm the simulated data badge, telemetry status, alerts, and
  requirement explanations update. Click `Reset` and confirm time, scenario,
  alerts, and runtime evaluations clear. If the API is unavailable, the panel
  explicitly labels its deterministic fixture fallback.

If Neo4j is intentionally unavailable, omit `NEO4J_MODE=neo4j`; the API will use
the deterministic fixture fallback and label the graph accordingly.

Phase 3 impact smoke path:

- On `/graph`, select OGA, CDRA, or a failure scenario and click `Analyze
  impact`. Confirm bounded documented paths are highlighted while the selected
  entity's evidence remains visible.
- Activate a Phase 2 scenario, choose `Scenario-adjusted`, and confirm the
  result is marked `basis: scenario-simulation`, `source: simulation`, and
  `isSimulated: true`.
- Reset the simulation or select a new root and confirm impact highlights and
  errors clear.

Phase 5 gate detail and the complete browser/Neo4j runbook are maintained in
[PHASE_5_EPS_GATE.md](PHASE_5_EPS_GATE.md) and
[references/electrical/phase-5-smoke-checklist.md](references/electrical/phase-5-smoke-checklist.md).

## Decisions and constraints

- Keep the approved Atmosphere System graph bounded; correctness, provenance,
  and navigation matter more than unsupported breadth.
- TypeScript is the primary language across web, API, and shared packages.
- Zod is the runtime contract at boundaries; inferred TypeScript types are the
  compile-time contract.
- Neo4j access stays behind approved backend operations and parameterized Cypher.
- AI, automated document ingestion, and large-scale simulation are explicitly
  deferred until this vertical slice is working.
- The current station asset is NASA’s International Space Station (ISS) (B)
  visual GLB. Its source, attribution, checksum, scale, scene offset, and
  coordinate metadata are recorded in `@orbital/station-context`; hotspot
  coordinates remain illustrative and do not claim engineering-certified
  hardware locations.
- `FixtureGraphStore` is a deterministic local fallback. Set `NEO4J_MODE=neo4j`
  to fail startup when Neo4j is unavailable.
- Vite is the frontend build tool because this MVP is a client-heavy visualization
  with a separate API; Next.js server-rendering features are not needed yet.

## Change log

- 2026-07-31: Created the initial workspace scaffold and this living plan.
- 2026-07-31: Added shared Zod domain schemas/tests, an 8-node ECLSS fixture with parameterized Neo4j seed/reset commands, bounded GraphQL reads, React Flow explorer with evidence selection, and a documented hotspot placeholder. Runtime checks remain pending because pnpm/network tooling is unavailable.
- 2026-07-31: Replaced the Next.js frontend scaffold with a smaller React + Vite app while preserving the graph, evidence panel, and hotspot routes.
- 2026-07-31: Corrected the Neo4j JavaScript dependency/import from the nonexistent `@neo4j/driver` package to `neo4j-driver`.
- 2026-07-31: Completed live Neo4j/API verification and corrected Neo4j relationship endpoint mapping to use domain IDs for React Flow edges.
- 2026-08-03: Phase 1 expanded the fixture to the approved Atmosphere Control
  and Supply + Atmosphere Revitalization scope, added deterministic data-quality
  checks, and preserved the GraphQL/UI contracts. Water Recovery is excluded.
- 2026-08-03: Phase 2 added an API-owned deterministic simulation engine,
  bounded scenario mutations, and a compact Vite simulation panel with an
  explicitly labeled fixture fallback.
- 2026-08-03: Phase 3 added the pure bounded impact analyzer, complete scoped
  graph snapshot access, GraphQL impact analysis, scenario-aware annotations,
  deterministic regression tests, and React Flow highlighting with an impact
  summary panel. Phase 4 may consume impact paths for spatial highlighting.
- 2026-08-03: Phase 4 replaced the station placeholder with a client-only
  React Three Fiber project proxy, stable Atmosphere System hotspots, graph and
  impact navigation, accessible list controls, and explicit asset fallbacks.
- 2026-08-03: Replaced the Phase 4 proxy with NASA’s ISS (B) GLB, recording the
  official source, attribution, checksum, rendering scale, and scene offset;
  imported-model hotspots and orbit controls remain available.

- 2026-08-14: Completed the EPS Phase 5 gate. The source/claim audit records
  11 accepted direct claims, explicit inferred/simulated/illustrative records,
  deferred/rejected candidates, deterministic fallback evidence, and the Phase
  6 generation/power-budget handoff. EPS station coordinates are explicitly illustrative
  independently of documented graph facts.

## Current phase result

`PHASE_GO`: The core bootstrap vertical slice remains implemented and the Phase
1 Atmosphere System catalog is validated from clean Neo4j through GraphQL to the
Vite graph/evidence UI. Phase 4 adds a NASA ISS (B) Three.js visual context;
hotspots remain illustrative spatial mappings and do not claim certified
component locations. EPS Phase 5 is also `PHASE_GO`; see
[PHASE_5_EPS_GATE.md](PHASE_5_EPS_GATE.md) for the source/claim audit and Phase
6 handoff. The power-budget implementation is gated separately in
[PHASE_6_EPS_POWER_BUDGET_GATE.md](PHASE_6_EPS_POWER_BUDGET_GATE.md).
