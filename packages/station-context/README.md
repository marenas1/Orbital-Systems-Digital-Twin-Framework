# Station context package

`@orbital/station-context` owns the reviewed boundary between the Atmosphere
System graph and the client-only Three.js station view.

## Asset status

The current manifest is `stationAssetManifest`. It registers the textured
`ISS_stationary.glb` asset used by NASA's Solar System Exploration viewer 2378
at `apps/web/public/assets/station/iss-stationary.glb`, with the NASA source
page, attribution, retrieval timestamp, SHA-256 checksum, scale, scene offset,
and coordinate conventions recorded in the manifest. NASA's media guidance
applies; the app does not imply NASA endorsement and does not use the model as
certified engineering geometry.

The complete asset provenance table, including the environment map, retained
fallback, decoder files, and checksums, is in
[`apps/web/public/assets/README.md`](../../apps/web/public/assets/README.md).

The previous `stationProxyManifest` export remains only as a compatibility alias
for callers from the proxy phase. The current route loads the NASA asset.

## Spatial assumptions

Hotspot coordinates use a small illustrative meter-scale frame with `y` up and
positive `z` forward. Coordinates are navigation anchors only. Source evidence
supports the component function and subsystem scope; it does not support these
positions. Do not infer graph relationships, impact, or engineering values from
mesh proximity.

## Hotspot maintenance

Add a hotspot only when its `entityId`, `subsystemId`, and `evidenceIds` resolve
against the approved local graph/evidence catalog. Keep IDs stable, provide a
rationale and explicit assumption, and update the deterministic tests. The
accessible HTML list is the authoritative interaction path when WebGL is not
available.
