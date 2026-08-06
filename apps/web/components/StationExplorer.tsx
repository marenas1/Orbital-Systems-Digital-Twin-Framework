import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping, AdditiveBlending, Box3, BufferGeometry, EquirectangularReflectionMapping, Float32BufferAttribute, MeshBasicMaterial, Object3D, Points, ShaderMaterial, SRGBColorSpace, Sphere, TextureLoader, Vector3 } from 'three';
import { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ImpactAnalysis, ImpactAnalysisInput, analyzeImpact, ATMOSPHERE_SYSTEM_ID } from '@orbital/impact';
import { eclssSeedGraph } from '@orbital/graph-data';
import {
  ACS_SUBSYSTEM_ID,
  AR_SUBSYSTEM_ID,
  StationAssetState,
  entityName,
  entityType,
  filterHotspots,
  resolveHotspotByEntity,
  stationHotspotCatalog,
  stationAssetManifest,
  type StationAssetManifest,
  type StationHotspot,
} from '@orbital/station-context';
import { impactHighlight } from '../src/impact-highlight';

const API_URL = typeof import.meta.env !== 'undefined' && import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL
  : 'http://localhost:4000/graphql';
const DRACO_DECODER_PATH = '/assets/draco/';
const NASA_ENVIRONMENT_MAP_PATH = '/assets/station/jpl-gltf-lighting-env-map-generic.png';
const HOTSPOT_COLORS = {
  system: '#f59e0b',
  [ACS_SUBSYSTEM_ID]: '#38bdf8',
  [AR_SUBSYSTEM_ID]: '#c084fc',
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

type Filter = 'all' | typeof ACS_SUBSYSTEM_ID | typeof AR_SUBSYSTEM_ID;

export function assetBadge(kind: 'approved-asset' | 'project-proxy', state: StationAssetState): string {
  if (state === 'loading') return 'Loading asset…';
  if (state === 'unavailable') return 'Asset unavailable';
  if (state === 'error') return 'Asset error';
  return kind === 'project-proxy' ? 'Project proxy · illustrative' : 'NASA viewer asset';
}

function HotspotMarkers({ hotspots, selectedId, highlightedIds, onSelect }: { hotspots: ReadonlyArray<StationHotspot>; selectedId: string | null; highlightedIds: Set<string>; onSelect: (hotspot: StationHotspot) => void }) {
  return (
    <group>
      {hotspots.map((item) => {
        const isSelected = item.id === selectedId;
        const isHighlighted = highlightedIds.has(item.entityId);
        const baseColor = item.entityId === ATMOSPHERE_SYSTEM_ID ? HOTSPOT_COLORS.system : HOTSPOT_COLORS[item.subsystemId as typeof ACS_SUBSYSTEM_ID | typeof AR_SUBSYSTEM_ID] ?? '#fbbf24';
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
  return useLoader(GLTFLoader, `/${manifest.filePath}`, (loader) => {
    const draco = new DRACOLoader();
    draco.setDecoderPath(DRACO_DECODER_PATH);
    loader.setDRACOLoader(draco);
  }) as LoadedStationModel;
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

function ApprovedStationScene({ manifest, hotspots, selectedId, highlightedIds, onSelect, resetToken }: { manifest: StationAssetManifest; hotspots: ReadonlyArray<StationHotspot>; selectedId: string | null; highlightedIds: Set<string>; onSelect: (hotspot: StationHotspot) => void; resetToken: number }) {
  const model = useStationModel(manifest);
  return (
    <SceneFrame hotspots={hotspots} selectedId={selectedId} highlightedIds={highlightedIds} onSelect={onSelect} resetToken={resetToken} focusObject={model.scene}>
      <ApprovedStationAsset manifest={manifest} model={model} />
    </SceneFrame>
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
  const initialEntityId = new URLSearchParams(window.location.search).get('node');
  const initialHotspot = resolveHotspotByEntity(initialEntityId ?? '') ?? stationHotspotCatalog.find((item) => item.entityId === 'component-oxygen-generation-assembly')!;
  const [selectedId, setSelectedId] = useState(initialHotspot.id);
  const [filter, setFilter] = useState<Filter>('all');
  const [assetState, setAssetState] = useState<StationAssetState>('loading');
  const [impact, setImpact] = useState<ImpactAnalysis | null>(null);
  const [resetToken, setResetToken] = useState(0);
  const [impactStatus, setImpactStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [impactError, setImpactError] = useState<string | null>(null);
  const selected = stationHotspotCatalog.find((item) => item.id === selectedId) ?? initialHotspot;

  useEffect(() => {
    if (stationAssetManifest.kind === 'project-proxy') {
      setAssetState('ready');
      return;
    }
    let cancelled = false;
    void fetch(`/${stationAssetManifest.filePath}`, { method: 'HEAD' }).then((response) => {
      if (cancelled) return;
      setAssetState(response.ok ? 'ready' : 'unavailable');
    }).catch(() => { if (!cancelled) setAssetState('error'); });
    return () => { cancelled = true; };
  }, []);

  const hotspots = useMemo(() => filter === 'all' ? stationHotspotCatalog : filterHotspots(filter), [filter]);
  const highlight = useMemo(() => impactHighlight(impact), [impact]);

  useEffect(() => {
    if (!selected?.entityId) return;
    let cancelled = false;
    setImpactStatus('loading');
    setImpactError(null);
    const input = ImpactAnalysisInput.parse({ systemId: ATMOSPHERE_SYSTEM_ID, rootId: selected.entityId, mode: 'documented-graph', maxDepth: 2, maxPaths: 50 });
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
        const fallback = analyzeImpact({ input, snapshot: eclssSeedGraph });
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
  }, [selected?.entityId]);

  const selectHotspot = (item: StationHotspot) => {
    setSelectedId(item.id);
    window.history.replaceState({}, '', `/station?node=${encodeURIComponent(item.entityId)}`);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-6 py-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">Station context</p>
          <h1 className="text-xl font-semibold">Atmosphere System spatial view</h1>
          <p className="mt-1 text-xs text-slate-400">Illustrative spatial assumptions only; graph evidence remains authoritative.</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className={`rounded-full px-3 py-1 ${assetState === 'ready' ? 'bg-amber-400/15 text-amber-200' : assetState === 'error' ? 'bg-rose-400/15 text-rose-200' : 'bg-slate-700 text-slate-200'}`} role="status">{assetBadge(stationAssetManifest.kind, assetState)}</span>
          <a className="rounded border border-slate-700 px-3 py-1 text-slate-200 hover:border-cyan-400" href="/graph">Open graph</a>
        </div>
      </header>
      <section className="grid gap-4 border-b border-slate-800 bg-slate-900/70 p-4 lg:grid-cols-[1fr_280px]" aria-label="Station context controls">
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-slate-400" htmlFor="station-subsystem">Subsystem filter</label>
          <select id="station-subsystem" className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs" value={filter} onChange={(event) => setFilter(event.target.value as Filter)}>
            <option value="all">ACS + AR</option>
            <option value={ACS_SUBSYSTEM_ID}>Atmosphere Control and Supply</option>
            <option value={AR_SUBSYSTEM_ID}>Atmosphere Revitalization</option>
          </select>
          <button className="rounded border border-slate-700 px-3 py-1 text-xs hover:border-cyan-400" onClick={() => { setFilter('all'); setResetToken((value) => value + 1); selectHotspot(stationHotspotCatalog[0]); }}>Reset view</button>
          <span className="text-xs text-slate-500">{hotspots.length} reviewed hotspots</span>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 text-xs text-slate-400">
          <span className="text-slate-500">Marker key</span>
          <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: HOTSPOT_COLORS[ACS_SUBSYSTEM_ID] }} />ACS</span>
          <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: HOTSPOT_COLORS[AR_SUBSYSTEM_ID] }} />AR</span>
          <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: HOTSPOT_COLORS.system }} />system</span>
          <span className="inline-flex items-center gap-1"><i className="h-2 w-2 rounded-full" style={{ backgroundColor: '#facc15' }} />impact</span>
          <span>{impactStatus === 'loading' ? 'Loading documented impact…' : impactStatus === 'ready' ? `${impact?.paths.length ?? 0} documented paths highlighted` : 'Impact highlights unavailable'}</span>
        </div>
      </section>
      {impactError && <p className="border-b border-amber-500/30 bg-amber-400/10 px-6 py-2 text-xs text-amber-100">{impactError}</p>}
      <div className="grid min-h-[calc(100vh-190px)] lg:grid-cols-[1fr_340px]">
        <section className="relative min-h-[560px] bg-slate-950" aria-label="Three dimensional station context">
          {assetState === 'loading' && <div className="absolute inset-0 z-10 grid place-items-center bg-slate-950/80 text-sm text-slate-300">Loading station context…</div>}
          {assetState === 'unavailable' && <div className="absolute inset-0 z-10 grid place-items-center p-8 text-center text-sm text-amber-200">The approved station asset is unavailable. Graph and accessible hotspot controls remain available.</div>}
          {assetState === 'error' && <div className="absolute inset-0 z-10 grid place-items-center p-8 text-center text-sm text-rose-200">The station asset could not be loaded. Return to the graph or use the hotspot list.</div>}
          {assetState === 'ready' && <SceneErrorBoundary onError={() => setAssetState('error')}><Canvas shadows camera={{ position: [0, 0, 15], fov: 45 }} dpr={[1, 1.5]} onCreated={({ gl }) => { gl.toneMapping = ACESFilmicToneMapping; gl.toneMappingExposure = 1; gl.outputColorSpace = SRGBColorSpace; }} fallback={<div className="p-8 text-rose-200">WebGL is unavailable; use the hotspot list.</div>}><Suspense fallback={null}>{stationAssetManifest.kind === 'approved-asset' ? <ApprovedStationScene manifest={stationAssetManifest} hotspots={hotspots} selectedId={selectedId} highlightedIds={highlight.nodeIds} onSelect={selectHotspot} resetToken={resetToken} /> : <ProxyStation hotspots={hotspots} selectedId={selectedId} highlightedIds={highlight.nodeIds} onSelect={selectHotspot} resetToken={resetToken} />}</Suspense></Canvas></SceneErrorBoundary>}
          <p className="pointer-events-none absolute bottom-3 left-4 rounded bg-white/75 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-600">NASA Solar System viewer asset · spatial hotspots are illustrative</p>
        </section>
        <aside className="border-l border-slate-800 bg-slate-900/90 p-5" aria-label="Accessible station hotspots">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">Atmosphere hotspots</h2>
          <p className="mt-1 text-xs text-slate-500">Select a hotspot to inspect its graph evidence.</p>
          <ul className="mt-4 space-y-2" aria-label="Hotspot list">
            {hotspots.map((item) => <li key={item.id}><button className={`w-full rounded border px-3 py-2 text-left text-sm ${item.id === selectedId ? 'border-cyan-400 bg-cyan-400/10 text-cyan-100' : highlight.nodeIds.has(item.entityId) ? 'border-violet-400/70 bg-violet-400/10 text-violet-100' : 'border-slate-700 text-slate-200 hover:border-cyan-500'}`} aria-pressed={item.id === selectedId} onClick={() => selectHotspot(item)}><span className="block font-medium"><i className="mr-2 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: item.entityId === ATMOSPHERE_SYSTEM_ID ? HOTSPOT_COLORS.system : item.subsystemId === ACS_SUBSYSTEM_ID ? HOTSPOT_COLORS[ACS_SUBSYSTEM_ID] : HOTSPOT_COLORS[AR_SUBSYSTEM_ID] }} />{item.label}</span><span className="mt-1 block text-[10px] uppercase tracking-wider text-slate-500">{item.subsystemId === ACS_SUBSYSTEM_ID ? 'ACS' : 'AR'}{highlight.nodeIds.has(item.entityId) ? ' · impact path' : ''}</span></button></li>)}
          </ul>
          <div className="mt-5 border-t border-slate-800 pt-4">
            <p className="text-lg font-medium">{selected.label}</p>
            <p className="mt-1 text-xs uppercase text-cyan-300">{entityType(selected.entityId) ?? 'Entity'} · {entityName(selected.entityId)}</p>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">{selected.rationale}</p>
            <p className="mt-3 text-xs font-medium text-slate-300">Assumptions</p>
            <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-slate-500">{selected.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}</ul>
            <div className="mt-4 flex flex-wrap gap-2"><a className="rounded bg-cyan-400 px-3 py-2 text-xs font-medium text-slate-950" href={`/graph?node=${encodeURIComponent(selected.entityId)}`}>Open graph entity</a><span className="rounded border border-slate-700 px-3 py-2 text-[10px] uppercase tracking-wider text-amber-200">{assetBadge(stationAssetManifest.kind, assetState)}</span></div>
            <p className="mt-4 text-[10px] text-slate-500">Evidence IDs: {selected.evidenceIds.join(', ')}</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
