# `@orbital/graph-data`

This package owns the deterministic Atmosphere and EPS graph fixtures and their
pre-seed validators. The EPS fixture is deliberately bounded to source-supported
generation, storage, PMAD context, telemetry markers, requirements, and three
scenario roots.

## EPS Phase 5 contract

- `epsSeedGraph` contains 27 nodes and 39 edges.
- `validateEpsGraph` requires unique IDs, known endpoints, evidence locators,
  approved claim IDs, reviewed status, explicit truth class, and explicit
  applicability on every node and edge.
- `epsCurrentGraph`, `epsHistoricalGraph`, and `filterEpsGraph` make the
  current/historical boundary explicit. Consumers must request `all`,
  `historical`, or `configuration-limited` when they need more than current
  context.
- Direct source claims are the 11 IDs in `approvedEpsClaimIds`; see the
  [Phase 5 claim audit](../../references/electrical/phase-5-claim-audit.md) for
  accepted, inferred, simulated, deferred, and rejected dispositions.
- Inferred graph records carry a rationale and are not direct source facts.
  Simulated telemetry nodes/edges are navigation definitions only and do not
  contain live ISS measurements.

The fixture is shared by the API fallback, simulation, impact analyzer, and
station landmark validation. Additions require a locator-bearing source claim,
an applicability decision, evidence mapping, and deterministic test coverage in
the same change.

