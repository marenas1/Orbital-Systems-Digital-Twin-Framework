# Orbital Systems Digital Twin Framework

## Development

Install pnpm 9+ (for example, `corepack enable`), then run `pnpm install`.
Start Neo4j with `docker compose up -d neo4j`; use `pnpm dev` for web/API.

The API reads Neo4j using `NEO4J_URI`, `NEO4J_USER`, `NEO4J_PASSWORD`, and
`NEO4J_DATABASE` (defaults target the local Compose service). Seed the small
ECLSS fixture with `pnpm --filter @orbital/api seed`; use
`pnpm --filter @orbital/api seed:reset` to clear and reseed it. If Neo4j is not
reachable, the API and web graph visibly fall back to the checked-in fixture;
set `NEO4J_MODE=neo4j` when a missing database should fail startup instead.

The graph explorer is available at `/graph`. The `/station` route is a
manually positioned hotspot/navigation placeholder; the ISS glTF asset is
deferred until an approved, distributable model is available.

Root checks: `pnpm lint`, `pnpm format`, `pnpm typecheck`, and `pnpm test`.

See [BOOTSTRAP_PLAN.md](BOOTSTRAP_PLAN.md) for the living implementation checklist,
definition of done, validation log, and architecture decisions.
