# Orbital Systems Digital Twin Framework

## Development

Install pnpm 9+ (for example, `corepack enable`), then run `pnpm install`.
Start Neo4j with `docker compose up -d neo4j`; use `pnpm dev` for web/API.

The API reads Neo4j using `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`, and
`NEO4J_DATABASE` (defaults target the local Compose service). Seed the reviewed
Atmosphere System (ACS + AR) fixture with `pnpm --filter @orbital/api seed`; use
`pnpm --filter @orbital/api seed:reset` to clear and reseed it. Seed EPS without
deleting Atmosphere with `pnpm --filter @orbital/api seed:eps:reset`;
`seed:reset:all` is the explicit two-system reset. If Neo4j is not reachable,
the API and web graph visibly fall back to the checked-in fixture; set
`NEO4J_MODE=neo4j` when a missing database should fail startup instead.

The active product is the current-source EPS workbench at `/eps` (or `/power`)
and its power context at `/station?system=eps`. The focused panel is a
deterministic generation and power-budget demo for Solar Panels (8) and iROSA
Solar Panels (6); capacities, load, reserve, and all generated values are
simulation assumptions, never live ISS telemetry. Graph and station views show
truth class and applicability; station coordinates are explicitly illustrative.
The legacy Atmosphere route remains available explicitly at `/graph`, while
bare `/station` defaults to EPS. The `/station` route is a client-only
Three.js station-context view using the textured GLB and environment map loaded
by NASA's Solar System Exploration viewer 2378. Asset provenance, attribution,
checksums, and rendering assumptions are recorded in
[`apps/web/public/assets/README.md`](apps/web/public/assets/README.md) and
`@orbital/station-context`; hotspot coordinates remain illustrative project
mappings rather than certified hardware locations. Accessible hotspot controls
and graph navigation remain available when WebGL or the asset is unavailable.

Root checks: `pnpm validate:eps-assumptions`, `pnpm lint`, `pnpm format`,
`pnpm typecheck`, and `pnpm test`.

See [BOOTSTRAP_PLAN.md](BOOTSTRAP_PLAN.md) for the living implementation checklist,
definition of done, validation log, and architecture decisions.

See [SYSTEMS_IMPLEMENTATION_ROADMAP.md](SYSTEMS_IMPLEMENTATION_ROADMAP.md) for the
remaining capability phases and their implementation gates.

The detailed next-phase plan is [PHASE_1_ECLSS_KNOWLEDGE_BASE_PLAN.md](PHASE_1_ECLSS_KNOWLEDGE_BASE_PLAN.md).

The Phase 2 telemetry and simulation plan is [PHASE_2_TELEMETRY_SIMULATION_PLAN.md](PHASE_2_TELEMETRY_SIMULATION_PLAN.md).

The Phase 4 station-context plan is [PHASE_4_3D_STATION_CONTEXT_PLAN.md](PHASE_4_3D_STATION_CONTEXT_PLAN.md), with asset and hotspot contracts in [packages/station-context/README.md](packages/station-context/README.md).

The current Atmosphere System source manifest is [references/atmosphere/source-manifest.json](references/atmosphere/source-manifest.json), with its manual extraction workflow documented in [references/atmosphere/README.md](references/atmosphere/README.md). Candidate evidence is in [references/atmosphere/claims.json](references/atmosphere/claims.json) and [references/atmosphere/claims-additional.json](references/atmosphere/claims-additional.json).

The EPS pivot is governed by [EPS_CONOPS.md](EPS_CONOPS.md), the source-backed
plan [PHASE_5_EPS_IMPLEMENTATION_PLAN.md](PHASE_5_EPS_IMPLEMENTATION_PLAN.md),
and the generation/power-budget plan
[PHASE_6_EPS_POWER_BUDGET_IMPLEMENTATION_PLAN.md](PHASE_6_EPS_POWER_BUDGET_IMPLEMENTATION_PLAN.md).
Phase 0 source intake is recorded in
[references/electrical/README.md](references/electrical/README.md), with the
approved URL manifest in
[references/electrical/source-manifest.json](references/electrical/source-manifest.json)
and candidate claims in
[references/electrical/claims.json](references/electrical/claims.json).

Phase 5 is gated in [PHASE_5_EPS_GATE.md](PHASE_5_EPS_GATE.md), with the
source/claim disposition in
[references/electrical/phase-5-claim-audit.md](references/electrical/phase-5-claim-audit.md)
and the deterministic/browser smoke path in
[references/electrical/phase-5-smoke-checklist.md](references/electrical/phase-5-smoke-checklist.md).
The power-budget implementation is gated in
[PHASE_6_EPS_POWER_BUDGET_GATE.md](PHASE_6_EPS_POWER_BUDGET_GATE.md), with its
assumption/scenario reference table in
[references/electrical/README.md](references/electrical/README.md). A grounded
AI assistant remains future work and is not implicit in the EPS implementation.

Archive note: the completed Atmosphere System slice remains preserved at
[commit `18a6c0d`](https://github.com/marenas1/Orbital-Systems-Digital-Twin-Framework/commit/18a6c0d);
the EPS work does not move, delete, or invalidate its graph data.
