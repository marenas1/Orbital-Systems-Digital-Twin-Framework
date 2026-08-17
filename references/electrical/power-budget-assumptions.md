# EPS Power-Budget Assumptions

This document is the human-readable companion to
[`power-budget-assumptions.json`](./power-budget-assumptions.json). It freezes
the boundary for the deterministic EPS generation demo before the simulator is
implemented.

## What is grounded in current sources

The active model uses the current EPS graph entities and their reviewed claim
IDs without changing their provenance:

| Entity | Current source-backed context | Claim IDs |
| --- | --- | --- |
| `system-electrical-power` | EPS system boundary | `eps-current-001`–`eps-current-005` |
| `subsystem-eps-generation` | Solar-array generation context | `eps-current-001`–`eps-current-003` |
| `component-eps-legacy-solar-array-wings` (displayed as **Solar Panels (8)**) | Main array fleet identity and count | `eps-current-001`, `eps-current-004` |
| `component-eps-irosa-augmentation` (displayed as **iROSA Solar Panels (6)**) | Six-group augmentation identity and relationship to the existing fleet | `eps-current-002`, `eps-current-003`, `eps-current-005` |

These sources establish that the groups exist, their documented counts, and the
iROSA augmentation relationship. They do not provide a public live EPS power
feed, an individual panel rating, a current channel assignment, a complete
station load inventory, or certified storage parameters.

## What is simulation-only

Every numeric operational input in the JSON file is marked
`source: "simulation-assumption"`. The values are intentionally illustrative
and are used only to make a small deterministic power-budget demonstration:

| Assumption group | Parameters | Used for |
| --- | --- | --- |
| Generation | Main capacity, iROSA capacity, availability fractions | Array-output equations and array-failure overlays |
| Load | Baseline station load, load-surge multiplier | Net-power balance and stress scenario |
| Storage | Abstract capacity, initial reserve, 0–100% clamp | Eclipse/fault reserve response |
| Conversion | Fixed power-path efficiency | Transparent loss factor in generation and reserve equations |
| Time | Fixed timestep, advance limit, run-duration limit | Deterministic replay and bounded UI commands |
| Eclipse | Sunlit/eclipsed generation fractions, bounded eclipse duration | Eclipse scenario only; no orbit geometry is claimed |
| Availability | Nominal and unavailable factors | Main-array-unavailable and iROSA overlay behavior |
| Status | Warning and critical reserve display thresholds | UI state transitions for the abstract reserve bucket |

No number in this assumption set should be described as an ISS measurement,
certified limit, current battery inventory, or live telemetry. Generated values
must carry both `source: "simulation"` and `isSimulated: true` in later phase
contracts.

## Scenario boundary

The first implementation supports four deterministic overlays:

1. **Nominal sunlit operation** — both documented array groups available and
   the baseline modeled load.
2. **Eclipse** — direct modeled solar input is set to the bounded eclipse
   fraction so the abstract reserve responds to station demand.
3. **Main solar-panel group unavailable** — the `Solar Panels (8)` contribution
   is removed while the iROSA group remains available.
4. **Station load surge** — baseline modeled demand is multiplied for a bounded
   stress case.

These are scenario demonstrations, not failure predictions or operating
recommendations. They do not require historical EPS channel assignments,
battery chemistry records, PMAD topology, or undocumented rack locations.

## Arithmetic contract

The simulator will use the following fixed-step equations:

```text
mainOutput = mainCapacity × sunlight × mainAvailability × efficiency
irosaOutput = irosaCapacity × sunlight × irosaAvailability × efficiency
totalGeneration = mainOutput + irosaOutput
netPower = totalGeneration − stationLoad
reserve = clamp(previousReserve + netPower × timestep × 100 /
                (secondsPerHour × storageCapacity),
                minimumReserve, maximumReserve)
```

The equations are intentionally simple. They provide repeatable state
transitions for the UI and tests; they are not a physics-grade orbital,
thermal, battery, or PMAD model.

## Validation and change control

Run the assumptions validator after editing the JSON:

```bash
pnpm validate:eps-assumptions
```

The validator checks that every assumption has a name, finite numeric value,
rationale, `source: "simulation-assumption"`, and valid bounds. It also checks
that the current source claim IDs remain in the accepted EPS claim audit and
that the expected current graph entities are still referenced. A change to a
NASA-backed field belongs in the source manifest/claim review workflow, not in
this simulation-assumption file.
