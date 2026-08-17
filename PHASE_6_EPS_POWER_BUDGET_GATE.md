# Phase 6 EPS Power-Budget Validation and Handoff

**Gate decision: `PHASE_GO`**  
**Review date:** 2026-08-14  
**Scope:** Deterministic ISS Electrical Power System (EPS) generation and
power-budget MVP; current-source graph and Atmosphere compatibility preserved.

## Result

The active EPS operational view is now a small fixed-step power-budget model.
It uses source-backed identity/count context for **Solar Panels (8)** and
**iROSA Solar Panels (6)**, while every capacity, load, reserve, efficiency,
lighting, availability, status, and generated power number is an explicit
simulation assumption. The model does not require historical EPS channels,
battery records, PMAD topology, or undocumented rack locations.

The implementation is deterministic, resettable, and available through both
GraphQL and the web fixture fallback. Every `PowerBudgetState` and
`PowerBudgetScenario` carries `source: "simulation"` and
`isSimulated: true`. Historical EPS records remain auditable through explicit
applicability filters, but are excluded from the default current view and from
the power-budget engine.

## Demo contract

| Element | MVP behavior | Boundary |
| --- | --- | --- |
| Solar Panels (8) | Illustrative 72 kW nominal generation input | NASA sources establish identity/count, not a public live output or per-panel rating |
| iROSA Solar Panels (6) | Illustrative 48 kW nominal augmentation input | NASA sources establish six-group augmentation context, not live output or channel assignment |
| Modeled station load | Abstract 70 kW demand sink; 1.25× load-surge overlay | No complete current ISS load inventory is claimed |
| Abstract storage reserve | 100 kWh bucket, initialized at 50%, clamped to 0–100% | Not a current battery unit, battery chemistry, or certified reserve limit |
| Power-path efficiency | Fixed 90% loss factor | Not a measured ISS conversion/distribution efficiency |
| Eclipse | Sunlight fraction 0 for at most 2,100 simulated seconds | No orbit geometry or current eclipse schedule is modeled |

The complete parameter register, rationale, and scenario-to-assumption mapping
are in [`references/electrical/power-budget-assumptions.json`](references/electrical/power-budget-assumptions.json)
and its human-readable companion
[`references/electrical/power-budget-assumptions.md`](references/electrical/power-budget-assumptions.md).

## Acceptance evidence

| Gate check | Result | Evidence |
| --- | --- | --- |
| Assumption/source boundary | Pass | `pnpm validate:eps-assumptions`; 20 finite assumptions, four scenarios, five current source claims |
| Power-budget contracts and engine | Pass | `packages/domain` and `packages/simulation` tests; arithmetic, bounds, scenario, reset, and replay assertions |
| API GraphQL contract | Pass | `apps/api/src/index.test.ts`; query/mutation, invalid input, fixture fallback, and simulated provenance assertions |
| Current graph/evidence compatibility | Pass | `packages/graph-data` tests and API current/all applicability queries |
| Web fixture/API behavior | Pass | `apps/web` tests; panel uses API when available and deterministic local engine otherwise |
| Workspace typechecks | Pass | `pnpm typecheck` |
| Workspace tests | Pass | `pnpm test` |
| Workspace lint scripts | Pass | `pnpm lint` (package lint hooks currently report pending rules) |
| API production build | Pass | `pnpm --filter @orbital/api build` |
| Web production build | Pass | `pnpm --filter @orbital/web build` |
| Assumption/scenario docs | Pass | `references/electrical/README.md`, `power-budget-assumptions.md`, this gate |
| Smoke checklist | Pass | [`references/electrical/phase-5-smoke-checklist.md`](references/electrical/phase-5-smoke-checklist.md) covers API and fixture paths |
| Compose configuration | Pass | `docker compose config` |
| Diff hygiene | Pass | `git diff --check` |
| Live Neo4j seed | Environment-pending | Docker daemon access was unavailable in the validation environment; scoped command and fixture parity are documented, but no live seed result is claimed |

## Determinism and provenance review

- Replaying identical scenario activation and fixed-step commands produces
  byte-equivalent state JSON in unit and API tests.
- `totalGenerationKw` is always the sum of the main and iROSA outputs; reserve
  is clamped to the configured 0–100% display bounds.
- Eclipse, main-array-unavailable, and load-surge overlays change modeled
  inputs only; they do not mutate graph entities, evidence, or source claims.
- The UI displays **Simulated data — not live ISS telemetry** and marks fixture
  fallback when the API is unavailable.
- Current graph records and station landmarks retain their evidence IDs,
  applicability, and illustrative spatial scope. Historical/configuration-
  limited records require an explicit filter and are not active-model inputs.

## Known limitations

1. Capacities, station load, storage size/reserve, efficiency, lighting, and
   status bands are illustrative assumptions rather than NASA measurements.
2. The model has no live ISS telemetry feed, command/control capability, or
   certified electrical limits. A runtime value must not be quoted as current
   ISS output or an operating recommendation.
3. Storage is an abstract energy bucket. Battery chemistry, charge/discharge
   limits, thermal behavior, degradation, and replacement inventory are out of
   scope.
4. The model does not solve a current electrical circuit, channel assignment,
   PMAD topology, orbit/attitude geometry, thermal coupling, or named station
   load inventory.
5. The station GLB remains visual context. EPS marker coordinates are
   illustrative navigation anchors, not equipment-level engineering locations.
6. Workspace lint commands currently act as package placeholders; they pass but
   do not replace a future shared lint configuration.
7. Live Neo4j seed verification requires a local Docker daemon. The API and web
   fixture path is the reproducible fallback when that service is unavailable.

## Deferred calibration and expansion

The following work is intentionally deferred until an approved engineering
source and review process are available:

- calibrate array, load, storage, and efficiency parameters against an
  authorized current data set;
- ingest live telemetry only after a permitted feed, retention policy, and
  provenance contract are approved;
- replace the abstract reserve bucket with reviewed battery and charge-path
  behavior;
- add current PMAD/channel/load topology only with locator-bearing primary
  sources;
- add orbit-derived sunlight/eclipse timing and thermal coupling;
- introduce calibration fixtures and uncertainty ranges without relabeling
  simulation outputs as source facts.

## Handoff checklist

The next feature may consume these stable boundaries:

1. Current EPS graph/evidence snapshots and explicit applicability filters.
2. `PowerBudgetState`/`PowerBudgetScenario` Zod contracts and GraphQL operations.
3. Deterministic scenario state with `source: simulation` and `isSimulated: true`.
4. Source/assumption tables and the smoke checklist in
   [`references/electrical/`](references/electrical/).

Any future calibration must update the source manifest, claim audit,
assumption register, tests, and this gate together. Until then, the product is
an evidence-linked demonstrator—not a live or certified ISS power model.
