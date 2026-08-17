# Deterministic Atmosphere and EPS Simulation

This package is a pure, runtime-only simulation layer for the reviewed
Atmosphere and Electrical Power System (EPS) graphs. The active EPS MVP is the
focused `PowerBudgetEngine` described below; the older channel-oriented EPS
simulator remains only as a compatibility surface for historical tests and
impact flows. Both engines consume bounded definitions and never write to
Neo4j, evidence records, or reviewed requirements. Every generated value is
explicitly `source: simulation` and `isSimulated: true`; no value is live ISS
telemetry.

## Assumptions and threshold basis

- The fixed clock advances in 60-second steps. `start` and `pause` only change
  state; callers explicitly request `advance` steps so tests and replays do not
  depend on wall-clock timers. Each command is limited to 60 steps and a run is
  limited to 3,600 simulated seconds.
- Nominal values are the midpoint of each approved simulated channel range.
  These values are illustrative seed values, not ISS telemetry.
- Scenario effects are bounded overlays. A `step` holds a value after its
  offset; a `ramp` interpolates from its start to end over the scenario duration;
  a `hold` keeps its start value. No gas conservation, crew physiology,
  response latency, or probabilistic behavior is modeled.
- Thresholds with `basis: requirement` reference the reviewed requirement ID.
  Thresholds with `basis: simulation-assumption` are project demonstration
  choices and are not NASA limits. Every alert and requirement evaluation is
  marked `source: simulation` and is not a compliance certification.

## Historical EPS channel compatibility

The compatibility definition (`createEpsSimulationDefinition`) uses four bounded channels:
array output (0–120 kW), channel current (0–200 A), battery state of charge
(0–100%), and bus voltage (100–140 V). The range metadata records the source
context or an explicit simulation assumption; it does not assert current
hardware inventory, a circuit rating, or certified electrical behavior.

## Starter scenarios

Exactly three bounded overlays are included: simulated OGA shutdown, simulated
CDRA degradation, and deterministic rapid depressurization. Only one scenario
can be active at a time. Reset always returns the same nominal JSON state.

The compatibility EPS simulator adds exactly three bounded overlays: one
modeled power channel unavailable, battery storage unavailable at the modeled
state-of-charge boundary, and one distribution-unit path unavailable. These
historical-channel overlays alter only telemetry samples; impact analysis
reuses reviewed graph edges and labels the result as scenario simulation. They
are not inputs to the active power-budget engine.

## Focused EPS power-budget engine

`PowerBudgetEngine` is the active EPS MVP simulator. It is deliberately
independent of `GraphSnapshot` and Neo4j: the current source set establishes
the identity/count of Solar Panels (8) and iROSA Solar Panels (6), while all
capacities, station load, efficiency, reserve behavior, lighting factors, and
scenario overlays are explicit assumptions in
[`references/electrical/power-budget-assumptions.json`](../../references/electrical/power-budget-assumptions.json).

The fixed-step equations are:

```text
mainOutput = mainCapacity × sunlight × mainAvailability × efficiency
irosaOutput = irosaCapacity × sunlight × irosaAvailability × efficiency
totalGeneration = mainOutput + irosaOutput
netPower = totalGeneration − stationLoad
reserve = clamp(previousReserve + netPower × timestep × 100 /
                (secondsPerHour × storageCapacity), 0, 100)
```

The engine ships with four bounded scenarios: nominal sunlit operation,
eclipse, main Solar Panels (8) unavailable, and station load surge. `reset`,
`advance`, and scenario activation are deterministic and wall-clock-free.
Every generated state carries `source: simulation` and `isSimulated: true`;
the values are not live ISS telemetry and do not depend on historical EPS
channel, battery, PMAD, or rack nodes.

## Power-budget and compatibility handoff contract

The active power-budget engine is independent of `epsSeedGraph` and exposes
generation, load, net power, and abstract reserve state. The compatibility EPS
engine is constructed from `epsSeedGraph` and exposes four channels:
array output, channel current, battery state of charge, and bus voltage. Every
sample, alert, and requirement evaluation is validated with `source:
simulation` and `isSimulated: true`; `basis` and `explanation` state whether a
threshold is a simulation assumption or references a reviewed requirement.
The compatibility scenario IDs are stable and deterministic. Reset returns the
same nominal state for identical inputs and neither engine mutates graph
evidence or source claims.

This package intentionally does not provide live telemetry, command/control,
flight recommendations, or certified electrical limits. Those are deferred in
the [Phase 6 power-budget gate record](../../PHASE_6_EPS_POWER_BUDGET_GATE.md).
