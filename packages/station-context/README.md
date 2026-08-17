# Station context package

`@orbital/station-context` owns the reviewed boundary between the Atmosphere and
Electrical Power System graphs and the client-only Three.js station view.

## Asset status

The current manifest is `stationAssetManifest`. It registers NASA/JSC's
textured IGOAL ISS (D) model at
`apps/web/public/assets/station/iss-igoal.glb`, with the NASA source page,
attribution, retrieval timestamp, SHA-256 checksum, scale, scene offset, and
coordinate conventions recorded in the manifest. The model includes the
updated iROSA geometry. NASA's media guidance applies; the app does not imply
NASA endorsement and does not use the model as certified engineering geometry.

The older Solar System Exploration viewer asset remains checked in as a
rollback-only fallback.

The complete asset provenance table, including the environment map, retained
fallback, decoder files, and checksums, is in
[`apps/web/public/assets/README.md`](../../apps/web/public/assets/README.md).

The previous `stationProxyManifest` export remains only as a compatibility alias
for callers from the proxy phase. The current route loads the NASA asset.

## Spatial assumptions

Hotspot coordinates use the NASA IGOAL presentation frame with `y` up and
positive `z` forward. The manifest applies a `0.11` display scale to the
approximately 108-unit-long source mesh. The EPS array markers use one
representative panel segment: the legacy marker is placed on the lower array
layer and the iROSA marker on the overlaid `IROSA` material layer. These are
group navigation anchors, not individual wing, mast, channel, or equipment
coordinates. Source evidence supports the component function and subsystem
scope; it does not certify these positions. Do not infer graph relationships,
impact, or engineering values from mesh proximity.

## Hotspot maintenance

Add a hotspot only when its `entityId`, `subsystemId`, and `evidenceIds` resolve
against the approved local graph/evidence catalog. Keep IDs stable, provide a
rationale and explicit assumption, and update the deterministic tests. The
accessible HTML list is the authoritative interaction path when WebGL is not
available.

`powerLandmarkCatalog` provides EPS station-context anchors for the
source-documented legacy array fleet and iROSA augmentation group plus the
historical channel/storage navigation points. Array landmarks are external
source-backed groups; channel and storage landmarks are explicitly
module-level illustrative anchors. No catalog entry claims an internal rack,
equipment coordinate, or current hardware state from visual proximity.

The catalog has five reviewed landmarks. Every EPS coordinate is independently
marked `truthClass: illustrative` (the underlying graph entity may still be
`documented`), carries an applicability value, and resolves to evidence IDs.
`validatePowerLandmarkCatalog` rejects a missing spatial truth class or
applicability so a future marker cannot silently present an illustrative point
as an engineering fact. The accessible landmark list remains usable when WebGL
or the GLB asset is unavailable.
