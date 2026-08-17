# `@orbital/impact`

This package contains the pure, deterministic bounded impact analyzer used by
the API and Vite graph explorer. It consumes a validated `GraphSnapshot` and
returns paths without changing graph nodes, edges, evidence, requirements, or
simulation state.

## Traversal policy

Only outgoing `SUPPLIES`, `CONNECTS_TO`, `DEPENDS_ON`, `HAS_REQUIREMENT`, and
`HAS_TELEMETRY` relationships are downstream Atmosphere impact edges. EPS also
allows the reviewed `GENERATES`, `ROUTES_THROUGH`, `DISTRIBUTES_TO`, `POWERS`,
and `CHARGES` power-flow relationships. `CONTAINS`, `MONITORS`, and
`HAS_FAILURE_MODE` remain context relationships. A failure root
must resolve through exactly one incoming `HAS_FAILURE_MODE` edge to its linked
component; that context edge is reported in the explanation and is not counted
as downstream depth.

The analyzer accepts Component, Resource, and FailureScenario roots. Depth is
bounded to 1–3 (default 3), paths to 1–100 (default 100), and traversal never
revisits a node on one path. Paths, nodes, and ID arrays are sorted
deterministically. A path ceiling sets `truncated: true` and explains what was
suppressed.

## Documented and scenario modes

Documented mode follows only the reviewed graph and returns:

```text
basis: documented-graph
source: graph
isSimulated: false
```

Scenario-adjusted mode requires a known scenario that is active in the
API-owned `SimulationState`. It reuses exactly the same documented paths and
marks only explicit non-nominal channels, simulation alerts/evaluations, and
the scenario-linked failure/component. It never invents graph edges or changes
reviewed data:

```text
basis: scenario-simulation
source: simulation
isSimulated: true
```

The output is explanatory, not a safety certification, mitigation
recommendation, or flight-control command.

For EPS, scenario paths are bounded to the reviewed `GENERATES`,
`ROUTES_THROUGH`, `DISTRIBUTES_TO`, `POWERS`, and `CHARGES` relationships. The
analyzer does not create a missing current channel or rack load. The EPS gate
and claim dispositions are recorded in
[`PHASE_5_EPS_GATE.md`](../../PHASE_5_EPS_GATE.md) and
[`references/electrical/phase-5-claim-audit.md`](../../references/electrical/phase-5-claim-audit.md).

## Reproduce locally

Run the pure package tests with `pnpm --filter @orbital/impact test`. The API
operation is `impactAnalysis(input: ImpactAnalysisInput!)`; the `/graph` route
provides documented and active-scenario controls, highlights returned IDs, and
keeps the evidence panel available for the selected node.
