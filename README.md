# Orbital Systems Digital Twin Framework

## Development

Install pnpm 9+ (for example, `corepack enable`), then run `pnpm install`.
Start Neo4j with `docker compose up -d neo4j`; use `pnpm dev` for web/API.

The API reads Neo4j using `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`, and
`NEO4J_DATABASE` (defaults target the local Compose service). Seed the reviewed
Atmosphere System (ACS + AR) fixture with `pnpm --filter @orbital/api seed`; use
`pnpm --filter @orbital/api seed:reset` to clear and reseed it. If Neo4j is not
reachable, the API and web graph visibly fall back to the checked-in fixture;
set `NEO4J_MODE=neo4j` when a missing database should fail startup instead.

The graph explorer is available at `/graph`. The `/station` route is a
manually positioned hotspot/navigation placeholder; the ISS glTF asset is
deferred until an approved, distributable model is available.

Root checks: `pnpm lint`, `pnpm format`, `pnpm typecheck`, and `pnpm test`.

See [BOOTSTRAP_PLAN.md](BOOTSTRAP_PLAN.md) for the living implementation checklist,
definition of done, validation log, and architecture decisions.

See [SYSTEMS_IMPLEMENTATION_ROADMAP.md](SYSTEMS_IMPLEMENTATION_ROADMAP.md) for the
remaining capability phases and their implementation gates.

The detailed next-phase plan is [PHASE_1_ECLSS_KNOWLEDGE_BASE_PLAN.md](PHASE_1_ECLSS_KNOWLEDGE_BASE_PLAN.md).

The Phase 2 telemetry and simulation plan is [PHASE_2_TELEMETRY_SIMULATION_PLAN.md](PHASE_2_TELEMETRY_SIMULATION_PLAN.md).

The current Atmosphere System source manifest is [references/atmosphere/source-manifest.json](references/atmosphere/source-manifest.json), with its manual extraction workflow documented in [references/atmosphere/README.md](references/atmosphere/README.md). Candidate evidence is in [references/atmosphere/claims.json](references/atmosphere/claims.json) and [references/atmosphere/claims-additional.json](references/atmosphere/claims-additional.json).
