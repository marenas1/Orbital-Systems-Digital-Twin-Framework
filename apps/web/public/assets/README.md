# Station context asset provenance

The `/station` route uses the following checked-in visual assets. They are
presentation context only; none of them are engineering-certified geometry or
telemetry data.

| Local asset | Origin and attribution | Retrieved | SHA-256 |
| --- | --- | --- | --- |
| `station/iss-igoal.glb` | [NASA/JSC IGOAL ISS (D) model](https://science.nasa.gov/3d-resources/international-space-station-iss-d-igoal/); official NASA 3D Resources GLB with updated iROSA geometry | 2026-08-14 | `3b03742fb55f2a495c4a72aaa2cb175aaeff5ee38f4f42b95f92083e30a464ef` |
| `station/iss-stationary.glb` | [NASA Solar System Exploration viewer 2378](https://solarsystem.nasa.gov/gltf_embed/2378/), direct asset named `ISS_stationary.glb`; retained legacy fallback | 2026-08-04 | `26dba905b4b7555edbcb0c5f5a61b5c18659f5166076ab27dbb0e64025759fca` |
| `station/jpl-gltf-lighting-env-map-generic.png` | NASA/JPL environment image referenced by the same NASA viewer | 2026-08-04 | `347db1b64cebe7b2591fe416d131224ffe88b90c849b413f8e14d03140781718` |
| `station/iss-b.glb` | [NASA ISS (B) model page](https://science.nasa.gov/3d-resources/international-space-station-iss-b/), NASA / Michael D. Carbajal; retained fallback, not loaded by the current route | 2026-08-03 | `2ba4427413b0dd89a33d2acaf962dea8a96a3b1d8dceda05cc7aad547ffd3d16` |

## Decoder assets

`draco/draco_decoder.js`, `draco/draco_wasm_wrapper.js`, and
`draco/draco_decoder.wasm` are copied from the workspace's pinned Three.js
`0.175.0` package at `three/examples/jsm/libs/draco/gltf/`. They are retained so
future Draco-compressed glTF assets can load in both Vite development and static
builds.

| Local decoder | SHA-256 |
| --- | --- |
| `draco/draco_decoder.js` | `8625489da79a805f4f2a7d511c3e52d8b4085608a9d2a4d5f4f9de5db0aea04f` |
| `draco/draco_wasm_wrapper.js` | `8bb2952d2ba7d67e1414f8df819410cb0434a666be53f671fff75f68843d76f6` |
| `draco/draco_decoder.wasm` | `a680d927bed9cb864ddbd63521868891af2bfbe755092761b4837487618df8ac` |

Update the files and this note together when upgrading Three.js.

## Project-created context

`station-proxy.json` is a historical project-created fallback and is not loaded
by the current route. Hotspot positions, subsystem colors, and impact markers
are project presentation assumptions maintained in
`packages/station-context/src/index.ts`; the NASA source supports the visual
model, not those spatial coordinates or graph relationships. The active route
uses the NASA IGOAL model; the older viewer asset remains only for rollback.

NASA usage and attribution should follow the [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/).
Future assets may be added only after source, license, attribution, retrieval
date, SHA-256, scale, and coordinate conventions are recorded in the
`@orbital/station-context` manifest.

## Loading behavior

On the home, graph, and EPS workbench routes, the web app starts an idle-time
preload of the approved IGOAL GLB so navigation to `/station` can reuse the
React Three Fiber cache. The preload is skipped when the browser reports
Save-Data or a 2G/slow-2G connection. The station route itself loads the same
URL directly through the shared Draco-configured loader.
