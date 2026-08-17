# EPS Source Intake

This directory is the Phase 0 evidence boundary for the ISS Electrical Power
System (EPS). The scope and operating assumptions are defined in
[`EPS_CONOPS.md`](../../EPS_CONOPS.md), and the source-backed phase deliverables
are defined in [`PHASE_5_EPS_IMPLEMENTATION_PLAN.md`](../../PHASE_5_EPS_IMPLEMENTATION_PLAN.md).

`source-manifest.json` contains the seven approved initial URLs from the EPS
source-intake plan.
`claims.json` contains candidate claims only; a source appearing in the
manifest does not make every statement in that source approved graph data.
The Phase 5 disposition is recorded in
[`phase-5-claim-audit.md`](phase-5-claim-audit.md) and the machine-readable
[`phase-5-claim-audit.json`](phase-5-claim-audit.json). The acceptance and smoke
evidence are summarized in [`PHASE_5_EPS_GATE.md`](../../PHASE_5_EPS_GATE.md)
and [`phase-5-smoke-checklist.md`](phase-5-smoke-checklist.md).

The power-budget implementation and final validation are tracked separately
from the source audit:

- [`PHASE_6_EPS_POWER_BUDGET_IMPLEMENTATION_PLAN.md`](../../PHASE_6_EPS_POWER_BUDGET_IMPLEMENTATION_PLAN.md)
  defines the six implementation phases.
- [`PHASE_6_EPS_POWER_BUDGET_GATE.md`](../../PHASE_6_EPS_POWER_BUDGET_GATE.md)
  records the end-to-end checks, demo contract, known limits, and calibration
  handoff for the power-budget MVP.

## Current and historical boundary

- `current` is limited to post-iROSA station context explicitly supported by
  the current NASA pages. It may describe array groups, counts, augmentation,
  and page-level assembly context, but it does not establish equipment-level
  locations or live output.
- `historical` covers the reference-guide EPS architecture, battery replacement
  history, model-validation context, and secondary cross-checks. Historical
  DCSU/MBSU/RPCM, SAW, battery, or channel facts must remain labeled historical
  unless a separate current source supports them.
- Truth class and applicability are independent. `documented` means directly
  supported by the claim's locator; `inferred`, `simulated`, and `illustrative`
  records require an explanation and are not direct source facts.

## Manual retrieval and review workflow

1. Retrieve one URL from `source-manifest.json` and record its page publication
   or update date. If it cannot be verified, retain the literal value `unknown`.
2. Read the source page, PDF page, figure, table, or image caption in context.
3. Add a candidate claim with a stable `sourceId`, a specific `locator`, an
  `applicability` value (`current` or `historical`), and a `truthClass`.
4. Mark the claim `candidate` and describe the required review action. Do not
   add candidate records to the graph, API, simulation, or station markers.
5. A reviewer promotes only claims whose locator, authority, date context, and
  applicability are confirmed. Rejected or deferred claims remain auditable.
   Phase 5 promotes only the 11 IDs listed in the claim audit; all other
   candidates remain out of the graph.

## Published EPS boundary

The reviewed EPS fixture has 27 nodes and 39 edges. Direct source claims are
limited to the 11 accepted IDs in the audit. Inferred records carry an explicit
explanation, simulated records carry `source: simulation` and
`isSimulated: true`, and every station power coordinate is marked
`truthClass: illustrative` even when the underlying array/group identity is
documented. Historical and configuration-limited records require an explicit
applicability filter in API/UI consumers.

Do not use this intake set for live ISS telemetry, command/control, certified
electrical analysis, or guessed rack/component locations. Modeled telemetry in
later phases must be labeled `simulated`, and visual station context must be
labeled `illustrative` unless an approved source supports the stated spatial
granularity.

## Active product view

The active web model is current-only: the EPS graph requests the `current`
applicability partition and the station view shows only current-source power
landmarks. Historical and configuration-limited records remain in this intake
boundary for provenance and future review, but are not part of the default
product surface.

## Power-budget simulation boundary

The deterministic generation and power-budget work uses the explicit
assumption register in
[`power-budget-assumptions.json`](power-budget-assumptions.json), with the
human-readable boundary and scenario notes in
[`power-budget-assumptions.md`](power-budget-assumptions.md). Current NASA
claims continue to establish only the EPS generation context, the eight main
Solar Panels, and six iROSA Solar Panels plus their augmentation relationship.
Panel capacities, station load, reserve behavior, efficiency, eclipse factors,
availability overlays, and all generated values are simulation-only and must
never be presented as NASA measurements or live telemetry.

Validate the register with:

```bash
pnpm validate:eps-assumptions
```

The validator checks finite/bounded numeric values, a rationale and
`source: "simulation-assumption"` marker for every parameter, scenario-to-
assumption references, and continued use of the accepted current EPS claim IDs
and graph entities.

## Resume/demo reference table

Use this table when presenting the MVP. The source-grounded identity/count
column must stay separate from the modeled behavior column.

| Demo element | Source-grounded context | Simulation behavior | Provenance label |
| --- | --- | --- | --- |
| Solar Panels (8) | Main array fleet identity and count | Illustrative 72 kW nominal capacity, sunlight and availability overlays | Current entity; runtime values `source: simulation` |
| iROSA Solar Panels (6) | Six-group augmentation identity and relationship | Illustrative 48 kW nominal capacity, sunlight and availability overlays | Current entity; runtime values `source: simulation` |
| Station load | No complete current load inventory in the approved source set | Abstract 70 kW demand sink; 1.25× load-surge scenario | Inferred context; runtime values `source: simulation` |
| Storage reserve | Historical battery evidence is retained but not used as current capacity | Abstract 100 kWh reserve bucket, initialized at 50%, clamped to 0–100% | Historical evidence excluded; runtime values `source: simulation` |
| Eclipse | No orbit-specific lighting calculation is claimed | Sunlight fraction becomes 0 for a bounded 2,100 s scenario | `scenario-simulation` |
| Array unavailable | No live failure state is claimed | Main array contribution is set to zero while iROSA remains available | `scenario-simulation` |

The UI exposes this boundary with `Simulated data — not live ISS telemetry` and
the API returns `source: simulation` and `isSimulated: true` on every power,
load, reserve, status, and scenario record.

## Atmosphere archive boundary

The completed Atmosphere System slice remains in place as a reusable reference
at [commit `18a6c0d`](https://github.com/marenas1/Orbital-Systems-Digital-Twin-Framework/commit/18a6c0d). Phase 0 does not move, delete, or invalidate its graph data or source records.
