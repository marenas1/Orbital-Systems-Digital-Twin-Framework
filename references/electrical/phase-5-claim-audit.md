# EPS Phase 5 Source and Claim Audit

This audit records what was accepted into the EPS vertical slice and what was
kept out. It is intentionally separate from [`claims.json`](claims.json),
which remains a candidate-intake file and must not be interpreted as published
graph data by itself.

## Disposition rules

- **Accepted:** direct source claims with an approved source, locator, authority,
  date context, and current/historical applicability. These IDs are the only
  direct claims promoted to `epsSeedGraph`.
- **Inferred:** bounded interpretations over accepted claims. They are allowed
  only with a rationale, source claim IDs, and `truthClass: inferred`; they are
  never presented as direct source statements.
- **Simulated:** deterministic runtime values or scenario overlays. They carry
  simulation provenance and are never evidence or live telemetry.
- **Illustrative:** station coordinates and visual anchors. They carry source
  evidence for the entity/function but explicitly mark the spatial record
  illustrative.
- **Deferred:** useful candidates requiring a better locator, current source, or
  broader review. They are absent from the graph and UI.
- **Rejected:** candidates that would overstate the source set or violate the
  EPS scope boundary. They are absent from all runtime paths.

## Accepted direct claims

| Claim IDs | Applicability | Source coverage |
| --- | --- | --- |
| `eps-current-001` … `eps-current-005` | Current post-iROSA context | NASA array article, NASA assembly-elements page, and NASA ROSA impact story; each has a section/paragraph or caption locator |
| `eps-historical-001` … `eps-historical-006` | Historical or configuration-limited | NASA EPS reference guide, NASA NTRS battery status, NASA NTRS model validation, and secondary elements guide; each has a named section/abstract locator |

All 11 IDs are referenced by at least one published node or edge. The graph
validator also verifies that each claim is paired with its registered evidence
record and that a current claim is never attached to a historical-only node or
edge.

## Inferred records that are published with warnings

| Runtime IDs | Inference boundary |
| --- | --- |
| `resource-eps-station-load-capacity`, `requirement-eps-applicability-filter`, `failure-eps-power-channel-unavailable`, `failure-eps-battery-storage-unavailable`, `failure-eps-distribution-unit-unavailable` | Bounded context or scenario contract derived from accepted claims; no live load, failure prediction, or compliance claim |
| `edge-eps-saw-generates-channel`, `edge-eps-irosa-generates-channel`, `edge-eps-rpcm-load`, `edge-eps-filter-requirement`, `edge-eps-failure-channel`, `edge-eps-failure-battery`, `edge-eps-failure-distribution` | Navigation/impact interpretation over reviewed edges; channel assignments and circuit certification are explicitly not asserted |

## Deferred candidates

| Candidate | Why deferred |
| --- | --- |
| `defer-eps-live-telemetry` | No approved public ISS EPS telemetry feed in scope |
| `defer-eps-current-pmad-topology` | Current post-iROSA DCSU/MBSU/RPCM topology needs a current primary locator |
| `defer-eps-equipment-rack-locations` | Approved sources do not provide rack/equipment coordinates at the required granularity |
| `defer-eps-rated-electrical-limits` | Public source set does not justify certified channel-current, bus-voltage, or load limits |
| `defer-eps-full-load-inventory` | Full named station-load inventory is outside the bounded slice |
| `defer-eps-russian-segment` | Russian-segment EPS is outside the first-slice scope boundary |

## Rejected candidates

| Candidate | Rejection reason |
| --- | --- |
| `reject-eps-live-output-claim` | A deterministic sample cannot be presented as current ISS output |
| `reject-eps-rack-proximity-claim` | GLB mesh proximity is not a source locator for internal equipment |
| `reject-eps-certified-network-solver` | Sources and parameters do not support flight-qualified electrical analysis |
| `reject-eps-unsourced-load-edge` | A plausible load path without a claim/locator would violate source coverage |
| `reject-eps-current-historical-merge` | Historical architecture cannot be relabeled current without separate evidence |

## Audit summary

The machine-readable disposition and published-coverage counts are in
[`phase-5-claim-audit.json`](phase-5-claim-audit.json). The final graph has no
unreviewed EPS node, edge, telemetry parameter, or spatial marker. Any future
promotion must add a source-manifest record, a locator-bearing candidate claim,
an applicability decision, and a validator/test update in the same change.

