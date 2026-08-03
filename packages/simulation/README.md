# Deterministic Atmosphere Simulation

This package is a pure, runtime-only simulation layer for the reviewed
Atmosphere System graph. It consumes the 15 graph-defined telemetry channels
and never writes to Neo4j, evidence records, or reviewed requirements.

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

## Starter scenarios

Exactly three bounded overlays are included: simulated OGA shutdown, simulated
CDRA degradation, and deterministic rapid depressurization. Only one scenario
can be active at a time. Reset always returns the same nominal JSON state.
