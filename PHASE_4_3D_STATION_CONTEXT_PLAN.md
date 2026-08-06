# Phase 4 — Three.js Station Context

This plan replaces the `/station` hotspot placeholder with an actual 3D
station context using Three.js through React Three Fiber. The view is a spatial
entry point into the reviewed Atmosphere System graph; it is not a CAD viewer,
flight simulator, or source of new engineering claims.

## Objective

Let a user open a locally reproducible 3D station view, orient themselves with
orbit controls, select an Atmosphere System hotspot, and move directly to the
corresponding graph entity and evidence panel. The scene must remain useful
when the approved model asset is unavailable and must visibly distinguish real
asset provenance from project-created geometry and spatial assumptions.

## Phase 3 handoff

Phase 3 completed with `PHASE_GO`:

- bounded documented and scenario-adjusted impact analysis is available;
- the graph UI can highlight returned nodes and edges;
- stable domain IDs, evidence records, subsystem ownership, and simulation
  markers are already defined;
- the `/station` route remains a navigation placeholder with one oxygen
  generator link.

Phase 4 may consume selected graph entities, impact results, and scenario
  markers for spatial highlighting. It must not infer topology from mesh
  proximity, mutate graph data, or make unsupported claims about the location
  of ISS hardware.

## Scope and boundaries

### In scope

- a Vite client-only 3D route using Three.js and React Three Fiber;
- one approved, locally reproducible glTF/glb station asset, or a clearly
  labeled project-created proxy while asset approval is pending;
- a versioned asset manifest containing provenance, redistribution status,
  checksum, scale/orientation assumptions, and retrieval metadata;
- a small stable hotspot catalog for the scoped Atmosphere System entities;
- orbit, pan, zoom, reset-camera, loading, error, and unavailable-asset states;
- subsystem filtering and selected/impact-highlighted hotspot states;
- navigation between station hotspots, `/graph?node=...`, evidence, and impact
  analysis without a second frontend runtime;
- deterministic schema, helper, build, and manual browser checks.

### Out of scope

- CAD-level dimensional accuracy or complete ISS module coverage;
- live spacecraft pose, telemetry-driven animation, crew movement, or physics;
- arbitrary mesh-to-component inference or automatic hotspot placement;
- editing spatial coordinates in the browser;
- asset downloads during CI, authentication, collaboration, or persistence;
- Phase 5 AI tools, document ingestion, and command/control behavior.

## Asset approval gate

Do not silently bundle a model copied from an unverified website. Before the
scene is considered complete, choose one of these explicit paths:

1. **Preferred — distributable source asset.** Obtain a glTF/glb asset whose
   source, license/redistribution terms, version, download date, checksum, and
   local file path can be documented in the manifest. Keep the original source
   URL and attribution in the repository README.
2. **Fallback — project-created proxy.** Create a deliberately low-detail
   station proxy from primitives or project-owned geometry. Label it in the
   UI and manifest as `project-proxy`, not as an ISS representation, and keep
   the spatial mapping explicitly illustrative.

An external URL alone is not a reproducible asset and must not be the only
runtime path. If neither option is approved, the route must render an
unavailable-asset state and preserve the existing graph navigation link.

## Operating decisions

1. Use React Three Fiber (`@react-three/fiber`) with Three.js and a small
   helper layer such as `@react-three/drei` for `Canvas`, orbit controls,
   bounds, and loading helpers. Pin versions compatible with the existing
   React/Vite toolchain; do not add a second framework or SSR runtime.
2. Load the asset on the client only. `/station` must not block `/graph`, the
   API, or the evidence workflow while a model is loading.
3. Keep scene coordinates in a station-context package. Coordinates are
   project spatial assumptions unless a future source explicitly supports them;
   every hotspot carries a rationale and assumption marker.
4. Hotspot IDs and linked entity IDs are stable domain IDs. A hotspot click
   navigates to `/graph?node=<entityId>`; it never creates or edits graph data.
5. Use a small HTML overlay/list for accessible hotspot controls in addition to
   3D markers. Mesh raycasting is an optional visual convenience, not the only
   keyboard-accessible interaction.
6. Impact highlighting is an annotation layer. A hotspot is highlighted when
   its entity ID appears in the Phase 3 impact result; the model geometry and
   graph paths remain unchanged.
7. The scene reports its asset state explicitly: `approved-asset`,
   `project-proxy`, `loading`, `unavailable`, or `error`. Never label a proxy as
   a live ISS model.
8. Normalize imported model scale/orientation in one documented loader boundary
   rather than scattering conversion constants through React components.

## Runtime model

```text
Station route
  ├── asset manifest + hotspot catalog (@orbital/station-context)
  ├── StationScene (Canvas, camera, lights, asset loader)
  ├── HotspotLayer (3D markers + accessible HTML controls)
  ├── StationToolbar (filter, reset camera, asset badge)
  └── fallback/error boundary

Hotspot click ──> stable entity ID ──> /graph?node=... ──> evidence/impact UI
Graph selection/impact result ──> /station?node=... ──> selected/highlighted hotspot
```

## Data contracts

Add Zod schemas and inferred TypeScript types in a small
`packages/station-context` package.

### Asset manifest

```text
StationAssetManifest
  id: DomainId
  displayName: string
  kind: approved-asset | project-proxy
  filePath: string
  sourceUri?: string
  license: string
  attribution: string
  version?: string
  sha256?: string
  retrievedAt?: ISO timestamp
  units: meters | centimeters | unknown
  upAxis: x | y | z
  forwardAxis: positive-x | negative-x | positive-y | negative-y |
               positive-z | negative-z
  scale: positive finite number
  status: approved | pending-review | unavailable
  notes: string
```

Rules:

- `approved-asset` requires a source URI, license, attribution, and checksum;
- `project-proxy` requires an explicit project-created attribution and cannot
  be described as an ISS asset;
- `pending-review` assets may be used only in a developer-only preview and must
  render a review badge;
- file paths are repository-relative and may not escape the web public/assets
  boundary.

### Hotspot

```text
StationHotspot
  id: DomainId
  entityId: DomainId
  label: string
  subsystemId: DomainId
  position: [number, number, number]
  markerScale: positive finite number
  visibleByDefault: boolean
  rationale: string
  assumptions: string[]
  evidenceIds: DomainId[]
```

The initial catalog should include a small, reviewed set: the Atmosphere
System, ACS and AR subsystems, Oxygen Generation Assembly, Carbon Dioxide
Removal Assembly, cabin pressure control assembly, and air quality monitor.
Every `entityId`, `subsystemId`, and `evidenceId` must resolve against the
approved local graph/evidence catalog. Coordinates are illustrative unless
asset documentation explicitly supports them.

### Runtime view state

```text
StationViewState
  selectedHotspotId: DomainId | null
  selectedEntityId: DomainId | null
  visibleSubsystemIds: DomainId[]
  highlightedEntityIds: DomainId[]
  assetState: loading | ready | unavailable | error
  cameraPreset: overview | atmosphere | custom
```

This is browser UI state only. It must not be persisted to Neo4j or sent as
reviewed evidence.

## Work packages

### WP1 — Approve and register the 3D asset

- Select the distributable glTF/glb source or create the explicitly labeled
  project proxy.
- Add the asset, manifest, attribution, checksum, and license notes under a
  repository path that is safe for Vite public assets.
- Verify the file is present, non-empty, and within an agreed size budget;
  document any compression/decoder requirement.
- Record scale, up-axis, forward-axis, and camera framing assumptions.
- Add a deterministic manifest test that rejects missing provenance for an
  approved asset and rejects paths outside the public asset root.

**Completion check:** A new contributor can identify the asset source and
license, reproduce the local file, and understand whether it is approved
geometry or a project proxy.

### WP2 — Freeze station-context schemas and catalog

- Add `@orbital/station-context` with manifest, hotspot, runtime-state, and
  asset-state schemas.
- Add the initial Atmosphere System hotspot catalog with stable domain IDs,
  finite coordinates, subsystem filters, rationale, and assumptions.
- Validate entity/evidence references against `@orbital/graph-data`.
- Add helper functions to resolve hotspot by entity and produce deterministic
  visible/highlighted lists.
- Add tests for unknown IDs, invalid coordinates, invalid asset metadata,
  duplicate hotspot/entity IDs, and unsupported subsystem filters.

**Completion check:** Corrupt or unreviewed spatial data fails before the scene
mounts; no component uses a hard-coded entity ID outside the catalog.

### WP3 — Implement the React Three Fiber scene

- Add Three.js, React Three Fiber, and only the smallest required helper
  dependencies to `apps/web`.
- Replace the `/station` placeholder with a lazy/client-only `StationScene`.
- Add a `Canvas`, camera, lights, orbit controls, bounds/framing, and a reset
  camera action.
- Load the manifest-selected glTF/glb through one loader boundary; normalize
  scale/orientation there and expose loading/progress/error state.
- Render accessible 3D markers and an HTML hotspot list/toolbar.
- Keep the graph route and API usable while the scene is loading or failed.

**Completion check:** The approved asset or labeled proxy renders locally with
orbit controls; loading/error/unavailable states are intentional and do not
crash the app; the scene is client-only and does not add a second runtime.

### WP4 — Connect hotspots to graph, evidence, and impact state

- Select a hotspot by click, keyboard, list control, or URL query parameter.
- Navigate from a hotspot to `/graph?node=<entityId>` and preserve selection.
- Add a return path from graph selection to `/station?node=<entityId>`.
- Show the selected entity name, type, subsystem, asset state, rationale, and
  assumptions in a compact side panel.
- Add subsystem filters for ACS and AR and a clear all/reset action.
- Consume Phase 3 impact results when available and highlight matching
  hotspots; show a documented/simulation badge consistent with the result.
- Never infer impact from 3D distance or mesh adjacency.

**Completion check:** The oxygen generator and CDRA hotspots navigate to the
  expected graph entities and evidence; filters and impact highlights are
  deterministic; a proxy/asset badge is visible throughout the flow.

### WP5 — Performance, accessibility, and regression validation

Add tests and checks without requiring a GPU in CI:

- manifest/hotspot schema acceptance and rejection;
- deterministic hotspot lookup, filtering, selection, URL parsing, and impact
  highlight mapping;
- missing asset, invalid manifest, and loader-error fallback behavior;
- web typecheck, build, and existing graph/simulation/impact tests;
- static asset existence/checksum/size check where the approved asset is
  checked into the repository;
- keyboard focus/activation and accessible labels for hotspot controls;
- graph/evidence route remains available when the 3D asset fails.

Manual browser smoke path:

```text
/station → wait for asset → orbit/zoom/pan → select OGA hotspot
→ inspect spatial panel → open graph → inspect evidence/impact
→ return to /station?node=... → filter ACS/AR → reset camera
→ rename/remove asset locally → confirm clear unavailable/error fallback
```

**Completion check:** The 3D route works on a normal local browser, keyboard
controls are usable, and all existing API/web checks remain green without a
GPU-specific test dependency.

### WP6 — Documentation and Phase 4 gate

- Add `packages/station-context/README.md` with asset provenance, spatial
  assumptions, coordinate conventions, and hotspot maintenance rules.
- Update `SYSTEMS_IMPLEMENTATION_ROADMAP.md` with Phase 4 status, asset choice,
  gate evidence, and the Phase 5 handoff.
- Update `BOOTSTRAP_PLAN.md` with the `/station` 3D smoke path, fallback
  behavior, and asset-manifest location.
- Update the Phase 4 checklist and change log with the final asset status.
- Keep Phase 5 AI and future spatial editing explicitly out of scope.

**Completion check:** A new contributor can run the station view, identify the
asset’s provenance, navigate to evidence, understand coordinate assumptions,
and reproduce the fallback path without consulting chat history.

## Implementation sequence

```text
WP1 asset approval
  → WP2 station contracts/catalog
  → WP3 Three.js scene
  → WP4 graph/evidence/impact navigation
  → WP5 regression and accessibility
  → WP6 documentation and gate
```

Do not call the phase complete if the model is unlicensed, mislabeled, or only
available from an external URL. A labeled project proxy is a valid interim
implementation, but the UI and manifest must make that limitation obvious.

## Acceptance criteria

Phase 4 is complete when:

- an approved glTF/glb asset or clearly labeled project proxy renders locally;
- the asset manifest records provenance, license, checksum/status, scale, and
  coordinate conventions;
- the Vite app uses Three.js through React Three Fiber with orbit controls and
  a reset-camera action;
- stable Atmosphere System hotspots select and navigate to graph entities;
- graph selection, evidence, and Phase 3 impact highlighting remain usable;
- ACS/AR filtering and selected/highlighted states are deterministic;
- loading, unavailable, invalid-asset, and loader-error states are explicit;
- hotspot controls have accessible keyboard/list alternatives;
- `pnpm typecheck`, `pnpm test`, `pnpm lint`, API build, and web build pass;
- the manual station smoke path passes with the asset and with the fallback;
- the roadmap, bootstrap handoff, package README, and this plan record the gate.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Model licensing or redistribution is unclear | Require manifest provenance/license/checksum and provide a labeled proxy path. |
| Large or complex glTF hurts local startup | Set a size budget, lazy-load the route, normalize once, and defer decoder complexity until needed. |
| Spatial dots look like certified hardware locations | Mark coordinates as assumptions, show rationale, and never infer relationships from proximity. |
| WebGL/device support is missing | Keep HTML hotspot list and graph navigation usable; render a clear fallback. |
| 3D work creates a second frontend architecture | Keep one Vite app, one `/station` route, and shared domain/context packages. |
| Mesh picking becomes inaccessible or brittle | Provide keyboard-accessible HTML controls and stable URL selection. |
| Impact highlights drift from graph results | Highlight only returned domain IDs; do not recalculate impact in the scene. |

## Open decisions for later phases

- Whether to adopt Draco or Meshopt compression after the first approved asset;
- whether future approved assets need module-level loading or progressive LOD;
- whether spatial annotations should receive a formal review workflow;
- whether Phase 5 assistant responses should link to station locations;
- whether a future station view needs a versioned coordinate frame or replay
  snapshots.

## Working checklist

- `[x]` Register NASA’s ISS (B) GLB with provenance, attribution, checksum, and rendering metadata; retain the proxy marker only as historical fallback metadata.
- `[x]` Add station manifest, hotspot schemas, catalog, and validation tests.
- `[x]` Add the React Three Fiber scene, loader boundary, orbit controls, and fallbacks.
- `[x]` Connect hotspots to graph/evidence/impact navigation and ACS/AR filters.
- `[x]` Run deterministic accessibility-helper, typecheck, test, lint, build, and diff checks.
- `[x]` Record the Phase 4 gate and update roadmap/bootstrap/package handoff documentation.

## Change log

- 2026-08-03: Drafted the Phase 4 Three.js station-context plan after the
  approved Phase 3 impact-analysis gate.
- 2026-08-03: Executed Phase 4 with a project-created primitive proxy, explicit
  asset manifest state, stable Atmosphere System hotspots, React Three Fiber
  orbit view, accessible list controls, graph/evidence links, and Phase 3
  documented-impact highlighting. An approved glTF/glb remains optional future
  work and is not represented as current ISS geometry.
- 2026-08-03: Replaced the proxy route asset with NASA’s International Space
  Station (ISS) (B) GLB, recording the official source, attribution, checksum,
  rendering scale/offset, and imported-model hotspot behavior.
