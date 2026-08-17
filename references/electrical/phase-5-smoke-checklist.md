# EPS Power-Budget Smoke Checklist

This checklist covers the active EPS generation and power-budget MVP. Run the
fixture path on every machine. Run the API/Neo4j path when Docker is available.
The historical channel simulator and Atmosphere route are compatibility
surfaces; they are not inputs to the active power-budget model.

## Automated checks

From the repository root:

```bash
pnpm validate:eps-assumptions
pnpm typecheck
pnpm test
pnpm lint
pnpm --filter @orbital/api build
pnpm --filter @orbital/web build
git diff --check
docker compose config
```

Expected results:

- Assumption validation reports 20 finite, bounded parameters, four scenarios,
  and five current source claims.
- Unit and API tests prove arithmetic balance, bounded reserve, scenario effects,
  invalid-input rejection, provenance labels, and deterministic replay.
- Web typecheck/build complete without relying on Neo4j or a browser GPU.
- `git diff --check` reports no whitespace errors.

## Fixture-only path (API unavailable)

1. Start only the web app with `pnpm --filter @orbital/web dev`.
2. Open `http://localhost:5173/eps`.
3. Confirm the header says **EPS Workbench** and the panel says
   **Simulated data — not live ISS telemetry**.
4. Confirm the panel shows the deterministic nominal values: Solar Panels (8),
   iROSA Solar Panels (6), total generation, modeled load, net power, and
   storage reserve. The panel should show **Fixture fallback** when the API is
   stopped.
5. Select **Eclipse**, activate it, advance one step, and confirm generation is
   zero, net power is negative, and reserve decreases. Select **Main solar-panel
   group unavailable** and confirm only the main contribution is removed.
6. Reset and confirm mode is nominal, scenario is empty, time is zero, and
   reserve returns to 50%.
7. Select Solar Panels (8) and iROSA Solar Panels (6) in the graph. Confirm the
   evidence panel still shows current claim IDs and source links; no power
   number is shown as evidence.
8. Open `http://localhost:5173/station?system=eps`. Confirm current EPS power
   landmarks, the accessible landmark list, graph links, and the
   `spatial illustrative` warning remain usable even if the GLB cannot load.

## API-available path (GraphQL + Vite)

1. Start the API and web apps with `pnpm dev` (or start them separately).
2. Open `/eps` and confirm the panel source reads **API-owned**. The API query
   `powerBudgetState(systemId: "system-electrical-power")` must return
   `source: "simulation"` and `isSimulated: true`.
3. Query `powerBudgetScenarios` and confirm the stable modes are, in order:
   `nominal`, `eclipse`, `array-unavailable`, `load-surge`.
4. Activate a scenario with
   `activatePowerBudgetScenario`, advance with `advancePowerBudget`, and reset
   with `resetPowerBudget`. Repeating the same command sequence must produce
   byte-equivalent JSON state sequences.
5. Verify `totalGenerationKw` equals `mainOutputKw + irosaOutputKw`, reserve
   remains between 0 and 100, and every state/scenario carries the simulation
   provenance fields.
6. Stop the API after the panel has loaded. The web panel should switch to the
   same deterministic fixture behavior and visibly label the fallback.

## Optional Neo4j seed path

```bash
docker compose up -d neo4j
pnpm --filter @orbital/api seed:eps:reset
NEO4J_MODE=neo4j pnpm --filter @orbital/api dev
```

The EPS reset is scoped to EPS IDs and does not delete Atmosphere. With Neo4j
available, `systemSnapshot(systemId: "system-electrical-power",
applicability: "current")` should contain only current source context, while
`applicability: "all"` remains available for evidence auditing. If the Docker
daemon is unavailable, record that as an environment limitation; do not claim
that a live seed was verified.

## Compatibility checks

- `/graph` remains an explicit Atmosphere compatibility route, but it is not
  linked from the EPS landing page.
- `/station?system=atmosphere` remains an explicit archive route; bare `/station`
  defaults to EPS.
- Historical EPS records can be audited with an explicit applicability filter,
  but they must not appear in the default current EPS view or be used by the
  power-budget engine.
