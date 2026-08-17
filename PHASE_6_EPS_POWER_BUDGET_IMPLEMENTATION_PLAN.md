# Phase 6: EPS Generation and Power-Budget Simulation

## Objective

Replace the historical channel-oriented EPS demonstration with a small,
deterministic power-budget simulator grounded in the current EPS source set.
The simulator will model the documented solar-panel groups and explicitly
simulated operational assumptions without claiming live ISS telemetry.

## Product boundary

The active model includes only current-source EPS context:

- Solar Panels (8), representing the main array fleet.
- iROSA Solar Panels (6), representing the augmentation fleet.
- EPS generation as the system boundary.

NASA sources establish identity, count, and augmentation relationships. They do
not provide a public live power feed or a complete current channel assignment.
All capacities, loads, efficiencies, storage behavior, and generated values in
this phase are therefore simulation assumptions and must be labeled as such.

Historical EPS channel, battery, PMAD, and topology records remain in the
evidence archive for provenance, but they are not dependencies of the active
power-budget model.

## Phase 0: Freeze assumptions and source boundary

### Objective

Create one auditable assumptions document and map each assumption to its use in
the simulator.

### Deliverables

- `references/electrical/power-budget-assumptions.json` with versioned,
  human-readable assumptions for panel capacity, iROSA capacity, baseline load,
  storage reserve, timestep, efficiency, eclipse behavior, and scenario limits.
- Documentation describing which fields are source-backed and which are
  simulation-only.
- Validation that assumptions are finite, positive where required, and carry a
  rationale and `source: simulation-assumption` marker.

### Go criteria

- Every numeric simulation parameter has a named assumption and rationale.
- No assumption is presented as a NASA measurement or current telemetry value.
- The current EPS graph entities and source claim IDs are referenced without
  changing their provenance.

### No-go criteria

- A value is presented as a certified ISS limit or live measurement.
- The simulator requires historical channel assignments or undocumented rack
  locations.

## Phase 1: Define the power-budget contracts

### Objective

Add Zod contracts for inputs, state, scenarios, and generated telemetry.

### Deliverables

- `PowerBudgetInput` schema for sunlight, availability, load, and timestep.
- `PowerBudgetState` schema for generation, load, net power, storage reserve,
  status, scenario, and simulation time.
- `PowerBudgetScenario` schema for nominal, eclipse, array-unavailable, and
  load-surge overlays.
- Provenance fields requiring `source: simulation` and `isSimulated: true` on
  generated operational values.
- Unit tests for valid, invalid, bounded, and provenance-labeled payloads.

### Go criteria

- Invalid ranges are rejected deterministically.
- Every generated state is parseable and explicitly simulated.
- Contract tests pass without changing the existing graph schemas.

### No-go criteria

- Simulation values can be parsed as evidence records or current source claims.
- A state can escape its configured storage or timestep bounds.

## Phase 2: Implement the deterministic power-budget engine

### Objective

Calculate solar generation, station load, net power, and bounded storage state
using a fixed-step deterministic engine.

### Deliverables

- `PowerBudgetEngine` or an equivalent EPS-specific engine built on the existing
  simulation primitives.
- Generation equations for main panels and iROSA panels using sunlight and
  availability factors.
- Net-power and storage-reserve update with explicit efficiency and clamping.
- Nominal, eclipse, main-array-unavailable, and station-load-surge scenarios.
- Deterministic reset, advance, and scenario activation behavior.
- Tests for replay determinism, energy-balance arithmetic, scenario effects,
  storage clamping, and status transitions.

### Go criteria

- `totalGeneration = mainOutput + irosaOutput` for every valid state.
- Eclipse and array-unavailable scenarios reduce the expected source output.
- Storage remains within 0–100% and reacts predictably to net power.
- Replaying the same inputs produces byte-equivalent state sequences.
- No historical EPS node is required by the engine.

### No-go criteria

- The engine claims physical fidelity beyond the documented assumptions.
- Results are nondeterministic or depend on wall-clock time.
- The engine mutates the reviewed graph fixture.

## Phase 3: Expose the simulator through the API and fixture fallback

### Objective

Make the power budget available through the API and usable without Neo4j or the
API process through the existing deterministic fixture pattern.

### Deliverables

- GraphQL query for current power-budget state and scenarios.
- GraphQL mutations for reset, advance, and scenario activation.
- API-owned engine lifecycle keyed to the EPS system ID.
- Fixture fallback with identical contract and deterministic behavior.
- API tests covering nominal state, scenario activation, invalid input, and
  simulated provenance.

### Go criteria

- API and fixture responses parse to the same Zod contracts.
- API responses never label generated values as source-backed telemetry.
- Existing Atmosphere routes and GraphQL behavior remain compatible.
- API tests pass with Neo4j unavailable.

### No-go criteria

- API output depends on a live NASA feed that is not available.
- The power-budget query returns historical EPS channel records as current
  operational inputs.

## Phase 4: Build the focused EPS workbench UI

### Objective

Present the power budget as a resume-ready operational demonstrator without
mixing it with historical EPS records.

### Deliverables

- Power-budget panel showing main output, iROSA output, total generation, load,
  net power, storage reserve, mode, and simulation time.
- Controls for start, pause, reset, advance, and scenario selection.
- Clear `Simulated data — not live ISS telemetry` labeling.
- Current-source evidence links for the two solar-panel groups.
- Graph/station integration that keeps only current EPS nodes and landmarks in
  the default view.
- Accessible text fallback for the 3D station context.

### Go criteria

- The UI works with the API stopped using the fixture fallback.
- The active graph and station view contain no historical/configuration-limited
  records.
- Scenario changes are visible in the panel and do not alter source evidence.
- A user can trace the solar-panel entities to their evidence records.

### No-go criteria

- Simulated values are visually indistinguishable from NASA facts.
- Historical channel or battery records appear in the default EPS workbench.

## Phase 5: Validation, documentation, and handoff

### Objective

Verify the end-to-end feature and document the boundary for future calibration.

### Deliverables

- Updated EPS README/CONOPS section describing the power-budget model.
- Assumption and scenario reference table for the resume/demo workflow.
- Unit, API, web typecheck, web build, and diff checks.
- A smoke checklist covering API-available and fixture-only operation.
- A final phase gate recording known limitations and deferred calibration work.

### Go criteria

- All package tests, typechecks, builds, and lint/diff checks pass.
- Repeated nominal and scenario runs are deterministic.
- Every operational number is marked simulated.
- Current-source graph, evidence, and station flows remain usable.
- Historical records remain auditable but are not part of the active model.

### No-go criteria

- Any output implies live telemetry, certified limits, or exact current channel
  topology.
- A test or build regression is left unresolved.

## Deferred work

- Calibration against an approved engineering data source.
- Live telemetry ingestion, if an authorized feed becomes available.
- Detailed battery, PMAD, channel, and rack-level modeling.
- Physics-grade solar-orbit and thermal coupling.
- Re-enabling historical EPS views as an explicitly selected archive mode.

## Execution status

| Phase | Status | Evidence |
| --- | --- | --- |
| 0. Freeze assumptions and source boundary | Complete | `references/electrical/power-budget-assumptions.json` and validator |
| 1. Define power-budget contracts | Complete | `@orbital/domain` schemas and simulation contract tests |
| 2. Implement deterministic engine | Complete | `PowerBudgetEngine` arithmetic, scenario, bounds, reset, and replay tests |
| 3. Expose API and fixture fallback | Complete | GraphQL query/mutation tests with simulated provenance and invalid-input coverage |
| 4. Build focused EPS workbench UI | Complete | `PowerBudgetPanel`, current-only graph/station flow, web tests/build |
| 5. Validate, document, and hand off | Complete | [`PHASE_6_EPS_POWER_BUDGET_GATE.md`](PHASE_6_EPS_POWER_BUDGET_GATE.md) |

All checks in the final gate pass in the fixture/API environment. Live Neo4j
seed verification remains an environment-dependent smoke step when a Docker
daemon is reachable; its absence does not change the deterministic fallback or
the source/model boundary.
