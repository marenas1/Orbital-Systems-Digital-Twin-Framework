import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping, AdditiveBlending, Box3, BufferGeometry, EquirectangularReflectionMapping, Float32BufferAttribute, MeshBasicMaterial, Object3D, Points, ShaderMaterial, SRGBColorSpace, Sphere, TextureLoader, Vector3 } from 'three';
import { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ImpactAnalysis, ImpactAnalysisInput, analyzeImpact, ATMOSPHERE_SYSTEM_ID, EPS_SYSTEM_ID } from '@orbital/impact';
import { eclssSeedGraph, epsSeedGraph } from '@orbital/graph-data';
import {
  ACS_SUBSYSTEM_ID,
  AR_SUBSYSTEM_ID,
  EPS_SUBSYSTEM_IDS,
  StationAssetState,
  entityName,
  entityType,
  filterHotspots,
  filterPowerLandmarks,
  currentPowerLandmarkCatalog,
  resolveHotspotByEntity,
  stationHotspotCatalog,
  stationAssetManifest,
  type StationAssetManifest,
  type StationHotspot,
} from '@orbital/station-context';
import { impactHighlight } from '../src/impact-highlight';
import { configureStationLoader, stationAssetUrl } from '../src/station-asset-loader';

const API_URL = typeof import.meta.env !== 'undefined' && import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL
  : 'http://localhost:4000/graphql';
const NASA_ENVIRONMENT_MAP_PATH = '/assets/station/jpl-gltf-lighting-env-map-generic.png';
const HOTSPOT_COLORS = {
  system: '#f59e0b',
  [ACS_SUBSYSTEM_ID]: '#38bdf8',
  [AR_SUBSYSTEM_ID]: '#c084fc',
  powerSystem: '#f472b6',
  [EPS_SUBSYSTEM_IDS.generation]: '#34d399',
  [EPS_SUBSYSTEM_IDS.storage]: '#fb923c',
  [EPS_SUBSYSTEM_IDS.pmad]: '#f472b6',
} as const;
const IMPACT_QUERY = `query StationImpact($input: ImpactAnalysisInput!) {
  impactAnalysis(input: $input) {
    systemId mode scenarioId basis source isSimulated truncated explanation
    root { id name entityType pathDepth criticality role isScenarioAffected }
    paths { id nodeIds edgeIds relationships depth terminalNodeId terminalEntityType isScenarioAffected basis }
    affectedNodes { id name entityType pathDepth criticality role isScenarioAffected }
    affectedResourceIds affectedRequirementIds affectedTelemetryChannelIds
    summary { componentCount resourceCount requirementCount telemetryCount criticalCount maxDepthReached }
  }
}`;

type Filter = 'all' | typeof ACS_SUBSYSTEM_ID | typeof AR_SUBSYSTEM_ID | (typeof EPS_SUBSYSTEM_IDS)[keyof typeof EPS_SUBSYSTEM_IDS];

function markerColor(item: StationHotspot): string {
  if (item.entityId === ATMOSPHERE_SYSTEM_ID) return HOTSPOT_COLORS.system;
  if (item.entityId === EPS_SYSTEM_ID) return HOTSPOT_COLORS.powerSystem;
  return HOTSPOT_COLORS[item.subsystemId as keyof typeof HOTSPOT_COLORS] ?? '#fbbf24';
}

export function assetBadge(kind: 'approved-asset' | 'project-proxy', state: StationAssetState): string {
  if (state === 'loading') return 'Loading asset…';
  if (state === 'unavailable') return 'Asset unavailable';
  if (state === 'error') return 'Asset error';
  return kind === 'project-proxy' ? 'Project proxy · illustrative' : 'NASA IGOAL asset';
}

function HotspotMarkers({ hotspots, selectedId, highlightedIds, onSelect }: { hotspots: ReadonlyArray<StationHotspot>; selectedId: string | null; highlightedIds: Set<string>; onSelect: (hotspot: StationHotspot) => void }) {
  return (
    <group>
      {hotspots.map((item) => {
        const isSelected = item.id === selectedId;
        const isHighlighted = highlightedIds.has(item.entityId);
        const baseColor = markerColor(item);
        const color = isSelected ? '#f8fafc' : isHighlighted ? '#facc15' : baseColor;
        return (
          <mesh key={item.id} position={item.position} onClick={(event) => { event.stopPropagation(); onSelect(item); }}>
            <sphereGeometry args={[item.markerScale, 16, 12]} />
            <meshStandardMaterial color={color} emissive={isSelected ? baseColor : color} emissiveIntensity={isSelected || isHighlighted ? 1 : 0.35} />
          </mesh>
        );
      })}
    </group>
  );
}

function SpaceBackdrop() {
  const starField = useMemo(() => {
    const count = 320;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const sizes = new Float32Array(count);
    for (let index = 0; index < count; index += 1) {
      const angle = index * 2.399963;
      const latitude = ((index * 47) % 100) / 100 * 2 - 1;
      const radius = 22 + (index % 9) * 2.4;
      const planarRadius = Math.sqrt(1 - latitude * latitude) * radius;
      positions[index * 3] = Math.cos(angle) * planarRadius;
      positions[index * 3 + 1] = latitude * radius;
      positions[index * 3 + 2] = Math.sin(angle) * planarRadius;
      phases[index] = (index * 1.618) % (Math.PI * 2);
      sizes[index] = 0.28 + ((index * 13) % 16) / 100;
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aPhase', new Float32BufferAttribute(phases, 1));
    geometry.setAttribute('aSize', new Float32BufferAttribute(sizes, 1));
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        uniform float uTime;
        attribute float aPhase;
        attribute float aSize;
        varying float vPulse;
        void main() {
          vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
          vPulse = 0.68 + 0.32 * sin(uTime * (0.7 + aSize * 2.0) + aPhase);
          gl_PointSize = aSize * vPulse * (260.0 / max(1.0, -viewPosition.z));
          gl_Position = projectionMatrix * viewPosition;
        }
      `,
      fragmentShader: `
        varying float vPulse;
        void main() {
          float distanceFromCenter = length(gl_PointCoord - vec2(0.5));
          float softness = 1.0 - smoothstep(0.08, 0.5, distanceFromCenter);
          gl_FragColor = vec4(vec3(0.75, 0.88, 1.0), softness * vPulse);
        }
      `,
    });
    return { geometry, material, points: new Points(geometry, material) };
  }, []);

  useFrame(({ clock }) => {
    starField.material.uniforms.uTime.value = clock.getElapsedTime();
  });

  useEffect(() => () => {
    starField.geometry.dispose();
    starField.material.dispose();
  }, [starField]);

  return <primitive object={starField.points} />;
}

function SceneLighting() {
  const environment = useLoader(TextureLoader, NASA_ENVIRONMENT_MAP_PATH);
  const { scene } = useThree();
  useEffect(() => {
    environment.mapping = EquirectangularReflectionMapping;
    environment.colorSpace = SRGBColorSpace;
    environment.flipY = false;
    environment.needsUpdate = true;
    const previousEnvironment = scene.environment;
    scene.environment = environment;
    return () => { scene.environment = previousEnvironment; };
  }, [environment, scene]);
  return (
    <>
      <ambientLight intensity={0.2} />
      <directionalLight castShadow position={[4, 7, 5]} intensity={1.1} />
    </>
  );
}

function SceneFrame({ hotspots, selectedId, highlightedIds, onSelect, resetToken, focusObject, children }: { hotspots: ReadonlyArray<StationHotspot>; selectedId: string | null; highlightedIds: Set<string>; onSelect: (hotspot: StationHotspot) => void; resetToken: number; focusObject?: Object3D; children: React.ReactNode }) {
  return (
    <>
      <color attach="background" args={['#010617']} />
      <SpaceBackdrop />
      <SceneLighting />
      {children}
      <HotspotMarkers hotspots={hotspots} selectedId={selectedId} highlightedIds={highlightedIds} onSelect={onSelect} />
      <StationOrbitControls resetToken={resetToken} focusObject={focusObject} />
    </>
  );
}

function ProxyStation({ hotspots, selectedId, highlightedIds, onSelect, resetToken }: { hotspots: ReadonlyArray<StationHotspot>; selectedId: string | null; highlightedIds: Set<string>; onSelect: (hotspot: StationHotspot) => void; resetToken: number }) {
  return (
    <SceneFrame hotspots={hotspots} selectedId={selectedId} highlightedIds={highlightedIds} onSelect={onSelect} resetToken={resetToken}>
      <group>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.1, 1.1, 4.6, 20]} />
          <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.65} />
        </mesh>
        <mesh position={[-2.45, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[1.5, 1.35, 1.35]} />
          <meshStandardMaterial color="#164e63" metalness={0.25} roughness={0.75} />
        </mesh>
        <mesh position={[2.45, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[1.5, 1.35, 1.35]} />
          <meshStandardMaterial color="#164e63" metalness={0.25} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <boxGeometry args={[0.28, 4.8, 0.28]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.18, 7.2, 0.18]} />
          <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.45} />
        </mesh>
      </group>
    </SceneFrame>
  );
}

function StationOrbitControls({ resetToken, focusObject }: { resetToken: number; focusObject?: Object3D }) {
  const { camera, gl } = useThree();
  const controls = useMemo(() => new OrbitControlsImpl(camera, gl.domElement), [camera, gl]);
  useEffect(() => {
    controls.enableDamping = true;
    controls.minDistance = 2;
    controls.maxDistance = 80;
    if (focusObject) {
      const bounds = new Box3().setFromObject(focusObject);
      const center = bounds.getCenter(new Vector3());
      const sphere = bounds.getBoundingSphere(new Sphere());
      const fov = 'fov' in camera ? camera.fov : 45;
      const distance = Math.max(3, (sphere.radius / Math.sin((fov * Math.PI) / 360)) * 1.16);
      controls.target.copy(center);
      camera.position.set(center.x + distance * 0.72, center.y + distance * 0.34, center.z + distance);
      camera.near = Math.max(0.01, distance / 100);
      camera.far = distance * 100;
      camera.updateProjectionMatrix();
    } else {
      controls.target.set(0, -1.25, 0);
    }
    controls.update();
    controls.saveState();
    return () => controls.dispose();
  }, [camera, controls, focusObject]);
  useEffect(() => {
    if (resetToken > 0) controls.reset();
  }, [controls, resetToken]);
  useFrame(() => controls.update());
  return null;
}

type LoadedStationModel = { scene: Object3D & { scale: { setScalar: (value: number) => void }; rotation: { set: (x: number, y: number, z: number) => void }; position: { set: (x: number, y: number, z: number) => void } } };

function useStationModel(manifest: StationAssetManifest): LoadedStationModel {
  // `manifest` remains the source of truth for which asset is rendered. The
  // active NASA IGOAL manifest uses the shared URL so a background preload is
  // returned from the same R3F cache rather than fetched a second time.
  const url = `/${manifest.filePath}` === stationAssetUrl ? stationAssetUrl : `/${manifest.filePath}`;
  return useLoader(GLTFLoader, url, configureStationLoader) as LoadedStationModel;
}

function ApprovedStationAsset({ manifest, model }: { manifest: StationAssetManifest; model: LoadedStationModel }) {
  // Keep all imported-model normalization at this boundary. The current
  // asset's presentation scale and origin offset are manifest data rather
  // than hidden scene constants.
  const axisRotation = manifest.upAxis === 'x' ? [0, 0, Math.PI / 2] : manifest.upAxis === 'z' ? [-Math.PI / 2, 0, 0] : [0, 0, 0];
  model.scene.scale.setScalar(manifest.scale);
  model.scene.rotation.set(axisRotation[0], axisRotation[1], axisRotation[2]);
  model.scene.position.set(manifest.sceneOffset[0], manifest.sceneOffset[1], manifest.sceneOffset[2]);
  model.scene.traverse((object) => {
    if ('isMesh' in object && object.isMesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });
  return <primitive object={model.scene} />;
}

function ApprovedStationScene({ manifest, hotspots, selectedId, highlightedIds, onSelect, resetToken, onLoaded }: { manifest: StationAssetManifest; hotspots: ReadonlyArray<StationHotspot>; selectedId: string | null; highlightedIds: Set<string>; onSelect: (hotspot: StationHotspot) => void; resetToken: number; onLoaded: () => void }) {
  const model = useStationModel(manifest);
  useEffect(() => { onLoaded(); }, [model, onLoaded]);
  return (
    <SceneFrame hotspots={hotspots} selectedId={selectedId} highlightedIds={highlightedIds} onSelect={onSelect} resetToken={resetToken} focusObject={model.scene}>
      <ApprovedStationAsset manifest={manifest} model={model} />
    </SceneFrame>
  );
}

function LoadingMarker({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 z-10 grid place-items-center bg-slate-950/75" role="status" aria-live="polite">
      <div className="flex items-center gap-3 rounded-lg border border-slate-700 bg-slate-900/95 px-4 py-3 text-sm text-slate-200 shadow-xl">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-600 border-t-cyan-300" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </div>
  );
}

function SceneErrorBoundary({ children, onError }: { children: React.ReactNode; onError: () => void }) {
  // A local function boundary keeps future glTF loader errors inside /station.
  // The proxy path never throws, but an approved model must not crash the app.
  const [failed, setFailed] = useState(false);
  useEffect(() => { if (failed) onError(); }, [failed, onError]);
  if (failed) return null;
  return <SceneErrorCatcher onError={() => setFailed(true)}>{children}</SceneErrorCatcher>;
}

class SceneErrorCatcher extends React.Component<{ children: React.ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function StationExplorer() {
  // EPS is the active product surface. Atmosphere remains available only through
  // its explicit legacy query parameter so it is not shown during EPS work.
  const requestedSystem = new URLSearchParams(window.location.search).get('system');
  const isPower = requestedSystem !== 'atmosphere';
  const systemId = isPower ? EPS_SYSTEM_ID : ATMOSPHERE_SYSTEM_ID;
  const catalog = isPower ? currentPowerLandmarkCatalog : stationHotspotCatalog;
  const initialEntityId = new URLSearchParams(window.location.search).get('node');
  const initialHotspot = resolveHotspotByEntity(initialEntityId ?? '', catalog) ?? catalog[0];
  const [selectedId, setSelectedId] = useState(initialHotspot.id);
  const [filter, setFilter] = useState<Filter>('all');
  const [assetState, setAssetState] = useState<StationAssetState>('loading');
  const [modelLoaded, setModelLoaded] = useState(false);
  const [impact, setImpact] = useState<ImpactAnalysis | null>(null);
  const [resetToken, setResetToken] = useState(0);
  const [impactStatus, setImpactStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [impactError, setImpactError] = useState<string | null>(null);
  const selected = catalog.find((item) => item.id === selectedId) ?? initialHotspot;

  useEffect(() => {
    if (stationAssetManifest.kind === 'project-proxy') {
      setAssetState('ready');
      setModelLoaded(true);
      return;
    }
    let cancelled = false;
    void fetch(stationAssetUrl, { method: 'HEAD' }).then((response) => {
      if (cancelled) return;
      setAssetState(response.ok ? 'ready' : 'unavailable');
    }).catch(() => { if (!cancelled) setAssetState('error'); });
    return () => { cancelled = true; };
  }, []);

  const hotspots = useMemo(() => {
    if (filter === 'all') return catalog;
    return isPower ? filterPowerLandmarks(filter, catalog) : filterHotspots(filter, catalog);
  }, [catalog, filter, isPower]);
  const highlight = useMemo(() => impactHighlight(impact), [impact]);

  useEffect(() => {
    // The active EPS station view is current-source context only.  The
    // historical channel/battery impact graph remains available through the
    // archive routes but must not leak into the default station workbench.
    if (isPower) {
      setImpact(null);
      setImpactStatus('idle');
      setImpactError(null);
      return;
    }
    if (!selected?.entityId) return;
    let cancelled = false;
    setImpactStatus('loading');
    setImpactError(null);
    const input = ImpactAnalysisInput.parse({ systemId, rootId: selected.entityId, mode: 'documented-graph', maxDepth: 2, maxPaths: 50 });
    void fetch(API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: IMPACT_QUERY, variables: { input } }),
    }).then(async (response) => {
      if (!response.ok) throw new Error(`API returned ${response.status}`);
      const payload = (await response.json()) as { data?: { impactAnalysis?: unknown }; errors?: { message: string }[] };
      if (payload.errors?.length || !payload.data?.impactAnalysis) throw new Error(payload.errors?.[0]?.message ?? 'Impact analysis unavailable');
      if (!cancelled) { setImpact(ImpactAnalysis.parse(payload.data.impactAnalysis)); setImpactStatus('ready'); }
    }).catch((reason: unknown) => {
      if (cancelled) return;
      try {
        const fallback = analyzeImpact({ input, snapshot: isPower ? epsSeedGraph : eclssSeedGraph });
        setImpact(fallback);
        setImpactStatus('ready');
        setImpactError(reason instanceof Error ? `API unavailable; fixture impact shown (${reason.message})` : 'API unavailable; fixture impact shown');
      } catch (fallbackReason: unknown) {
        setImpact(null);
        setImpactStatus('error');
        setImpactError(fallbackReason instanceof Error ? fallbackReason.message : 'Impact analysis unavailable');
      }
    });
    return () => { cancelled = true; };
  }, [isPower, selected?.entityId, systemId]);

  const selectHotspot = (item: StationHotspot) => {
    setSelectedId(item.id);
    window.history.replaceState({}, '', `/station?system=${isPower ? 'eps' : 'atmosphere'}&node=${encodeURIComponent(item.entityId)}`);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Station context</p>
          <h1 className="text-xl font-semibold">{isPower ? 'EPS power landmark view' : 'Atmosphere System spatial view'}</h1>
          <p className="mt-1 text-xs text-slate-400">{isPower ? 'External power landmarks are source-backed or explicitly module-level illustrative anchors; no internal equipment location is claimed.' : 'Illustrative spatial assumptions only; graph evidence remains authoritative.'}</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className={`rounded-full px-3 py-1 ${assetState === 'ready' ? 'bg-amber-400/15 text-amber-200' : assetState === 'error' ? 'bg-rose-400/15 text-rose-200' : 'bg-slate-700 text-slate-200'}`} role="status">{assetBadge(stationAssetManifest.kind, assetState)}</span>
          <a className="rounded border border-slate-700 px-3 py-1 text-slate-200 hover:border-cyan-400" href={isPower ? '/eps' : '/graph'}>Open graph</a>
        </div>
      </header>
      <section className="grid gap-4 border-b border-slate-800 bg-slate-900/70 p-4 lg:grid-cols-[1fr_280px]" aria-label="Station context controls">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-slate-400" htmlFor="station-subsystem">Subsystem filter</label>
          <select id="station-subsystem" className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs" value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
            {isPower ? <>
              <option value="all">Current EPS landmarks</option>
              <option value={EPS_SUBSYSTEM_IDS.generation}>Generation</option>
            </> : <>
              <option value="all">ACS + AR</option>
              <option value={ACS_SUBSYSTEM_ID}>Atmosphere Control and Supply</option>
              <option value={AR_SUBSYSTEM_ID}>Atmosphere Revitalization</option>
            </>}
          </select>
          <button className="rounded border border-slate-700 px-3 py-1 text-xs hover:border-cyan-400" onClick={() => { setFilter('all'); setResetToken((value) => value + 1); selectHotspot(catalog[0]); }}>Reset view</button>
          <span className="text-xs text-slate-500">{hotspots.length} reviewed {isPower ? 'power landmarks' : 'hotspots'}</span>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 text-xs text-slate-400">
          <span className="text-slate-500">Marker key</span>
          {isPower ? <>
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: HOTSPOT_COLORS[EPS_SUBSYSTEM_IDS.generation] }} />EPS generation</span>
          </> : <>
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: HOTSPOT_COLORS[ACS_SUBSYSTEM_ID] }} />ACS</span>
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: HOTSPOT_COLORS[AR_SUBSYSTEM_ID] }} />AR</span>
            <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: HOTSPOT_COLORS.system }} />system</span>
          </>}
          {!isPower && <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: '#facc15' }} />impact</span>}
          {!isPower && <span>{impactStatus === 'loading' ? 'Loading documented impact…' : impactStatus === 'ready' ? `${impact?.paths.length ?? 0} documented paths highlighted` : 'Impact highlights unavailable'}</span>}
        </div>
      </section>
      {impactError && <p className="border-b border-amber-500/30 bg-amber-400/10 px-6 py-2 text-xs text-amber-100">{impactError}</p>}
      <div className="grid min-h-[calc(100vh-190px)] lg:grid-cols-[1fr_340px]">
        <section className="relative min-h-[560px] bg-slate-950" aria-label="Three dimensional station context">
          {assetState === 'loading' && <LoadingMarker label="Checking station asset…" />}
          {assetState === 'unavailable' && <div className="absolute inset-0 z-10 grid place-items-center p-8 text-center text-sm text-amber-200">The approved station asset is unavailable. Graph and accessible hotspot controls remain available.</div>}
          {assetState === 'error' && <div className="absolute inset-0 z-10 grid place-items-center p-8 text-center text-sm text-rose-200">The station asset could not be loaded. Return to the graph or use the hotspot list.</div>}
          {assetState === 'ready' && <SceneErrorBoundary onError={() => setAssetState('error')}><Canvas shadows camera={{ position: [0, 0, 15], fov: 45 }} dpr={[1, 1.5]} onCreated={({ gl }) => { gl.toneMapping = ACESFilmicToneMapping; gl.toneMappingExposure = 1; gl.outputColorSpace = SRGBColorSpace; }} fallback={<div className="p-8 text-rose-200">WebGL is unavailable; use the hotspot list.</div>}><Suspense fallback={null}>{stationAssetManifest.kind === 'approved-asset' ? <ApprovedStationScene manifest={stationAssetManifest} hotspots={hotspots} selectedId={selectedId} highlightedIds={highlight.nodeIds} onSelect={selectHotspot} resetToken={resetToken} onLoaded={() => setModelLoaded(true)} /> : <ProxyStation hotspots={hotspots} selectedId={selectedId} highlightedIds={highlight.nodeIds} onSelect={selectHotspot} resetToken={resetToken} />}</Suspense></Canvas></SceneErrorBoundary>}
          {assetState === 'ready' && stationAssetManifest.kind === 'approved-asset' && !modelLoaded && <LoadingMarker label="Loading NASA IGOAL model…" />}
          <p className="pointer-events-none absolute bottom-3 left-4 rounded bg-white/75 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-600">NASA IGOAL model · spatial hotspots are illustrative</p>
        </section>
        <aside className="border-l border-slate-800 bg-slate-900/90 p-5" aria-label="Accessible station hotspots">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">{isPower ? 'EPS power landmarks' : 'Atmosphere hotspots'}</h2>
          <p className="mt-1 text-xs text-slate-500">Select a hotspot to inspect its graph evidence.</p>
          <ul className="mt-4 space-y-2" aria-label="Hotspot list">
            {hotspots.map((item) => <li key={item.id}><button className={`w-full rounded border px-3 py-2 text-left text-sm ${item.id === selectedId ? 'border-cyan-400 bg-cyan-400/10 text-cyan-100' : highlight.nodeIds.has(item.entityId) ? 'border-violet-400/70 bg-violet-400/10 text-violet-100' : 'border-slate-700 text-slate-200 hover:border-cyan-500'}`} aria-pressed={item.id === selectedId} onClick={() => selectHotspot(item)}><span className="block font-medium"><i className="mr-2 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: markerColor(item) }} />{item.label}</span><span className="mt-1 block text-[10px] uppercase tracking-wider text-slate-500">{isPower ? (item.subsystemId === EPS_SUBSYSTEM_IDS.generation ? 'EPS generation' : item.subsystemId === EPS_SUBSYSTEM_IDS.storage ? 'EPS storage' : 'EPS PMAD') : item.subsystemId === ACS_SUBSYSTEM_ID ? 'ACS' : 'AR'}{highlight.nodeIds.has(item.entityId) ? ' · impact path' : ''}</span></button></li>)}
          </ul>
          <div className="mt-5 border-t border-slate-800 pt-4">
            <p className="text-lg font-medium">{selected.label}</p>
            <p className="mt-1 text-xs uppercase text-cyan-300">{entityType(selected.entityId) ?? 'Entity'} · {entityName(selected.entityId)}</p>
            <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-500">{selected.spatialScope.replace(/-/g, ' ')}{selected.applicability ? ` · ${selected.applicability}` : ''}{selected.truthClass ? ` · spatial ${selected.truthClass}` : ''}</p>
            {isPower && selected.applicability && selected.applicability !== 'current' && <p className="mt-2 rounded border border-amber-500/30 bg-amber-400/10 p-2 text-[11px] text-amber-100">{selected.applicability === 'historical' ? 'Historical source context.' : 'Configuration-limited context.'} This landmark is not a current equipment-location claim.</p>}
            <p className="mt-3 text-xs leading-relaxed text-slate-400">{selected.rationale}</p>
            <p className="mt-3 text-xs font-medium text-slate-300">Assumptions</p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-500">{selected.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}</ul>
            <div className="mt-4 flex flex-wrap gap-2"><a className="rounded bg-cyan-400 px-3 py-2 text-xs font-medium text-slate-950" href={`${isPower ? '/eps' : '/graph'}?node=${encodeURIComponent(selected.entityId)}`}>Open graph entity</a><span className="rounded border border-slate-700 px-3 py-2 text-[10px] uppercase tracking-wider text-amber-200">{assetBadge(stationAssetManifest.kind, assetState)}</span></div>
            <div className="mt-4 border-t border-slate-800 pt-3">
              <p className="text-[10px] uppercase tracking-wider text-slate-500">Current source evidence</p>
              <ul className="mt-2 space-y-1 text-[10px] text-slate-400">
                {selected.evidenceIds.map((evidenceId) => {
                  const evidence = (isPower ? epsSeedGraph : eclssSeedGraph).nodes.find((node) => node.id === selected.entityId)?.evidence.find((record) => record.id === evidenceId);
                  return <li key={evidenceId}>{evidence?.uri ? <a className="text-cyan-300 underline decoration-cyan-500/40 underline-offset-2 hover:text-cyan-100" href={evidence.uri} target="_blank" rel="noreferrer">{evidence.title} ↗</a> : evidenceId}</li>;
                })}
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
