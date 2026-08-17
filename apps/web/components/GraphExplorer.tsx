import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
  type NodeMouseHandler,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { GraphSnapshot } from '@orbital/domain';
import type { SimulationState } from '@orbital/domain';
import { eclssSeedGraph, epsSeedGraph, filterEpsGraph, EPS_SYSTEM_ID } from '@orbital/graph-data';
import SimulationPanel from './SimulationPanel';
import PowerBudgetPanel from './PowerBudgetPanel';
import ImpactPanel from './ImpactPanel';
import type { ImpactAnalysis } from '@orbital/impact';
import { impactHighlight, isHighlighted } from '../src/impact-highlight';
import { resolveHotspotByEntity, currentPowerLandmarkCatalog, stationHotspotCatalog } from '@orbital/station-context';

const API_QUERY = `query SystemGraph($systemId: ID!, $applicability: String!) {
  systemSnapshot(systemId: $systemId, applicability: $applicability) {
    nodes { id label name entityType truthClass applicability evidence { id title kind level source uri locator excerpt retrievedAt } properties }
    edges { id source target relationship label truthClass applicability evidence { id title kind level source uri locator excerpt retrievedAt } properties }
  }
}`;

type GraphExplorerProps = { initialSystemId?: string };
type Applicability = 'current' | 'historical' | 'configuration-limited' | 'all';

export default function GraphExplorer({ initialSystemId = 'system-atmosphere' }: GraphExplorerProps = {}) {
  const [systemId, setSystemId] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('system');
    return requested === EPS_SYSTEM_ID || requested === 'system-atmosphere' ? requested : initialSystemId;
  });
  const [applicability, setApplicability] = useState<Applicability>('current');
  const [snapshot, setSnapshot] = useState<GraphSnapshot | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [usingFixture, setUsingFixture] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [impact, setImpact] = useState<ImpactAnalysis | null>(null);
  const [impactError, setImpactError] = useState<string | null>(null);
  const [simulationState, setSimulationState] = useState<SimulationState | null>(null);
  const [simulationSource, setSimulationSource] = useState<'api' | 'fixture'>('api');
  const highlight = useMemo(() => impactHighlight(impact), [impact]);
  const isEps = systemId === EPS_SYSTEM_ID;
  const fallbackGraph = useMemo(() => (isEps ? filterEpsGraph({ applicability, graph: epsSeedGraph }) : eclssSeedGraph), [applicability, isEps]);
  const landmarkCatalog = isEps ? currentPowerLandmarkCatalog : stationHotspotCatalog;

  useEffect(() => {
    const initialId = new URLSearchParams(window.location.search).get('node');
    setSelectedId(initialId ?? (isEps ? 'component-eps-legacy-solar-array-wings' : 'component-oxygen-generation-assembly'));
    setSimulationState(null);
    setImpact(null);
    setUsingFixture(false);
    setError(null);
    setStatus('loading');
    const controller = new AbortController();
    void fetch(import.meta.env.VITE_API_URL ?? 'http://localhost:4000/graphql', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query: API_QUERY,
        variables: { systemId, applicability },
      }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`API returned ${response.status}`);
        const payload = (await response.json()) as {
          data?: { systemSnapshot?: GraphSnapshot };
          errors?: { message: string }[];
        };
        if (payload.errors?.length || !payload.data?.systemSnapshot) {
          throw new Error(payload.errors?.[0]?.message ?? 'API returned no graph');
        }
        setSnapshot(payload.data.systemSnapshot);
        setStatus('ready');
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setSnapshot(fallbackGraph);
        setUsingFixture(true);
        setStatus('ready');
        setError(reason instanceof Error ? reason.message : 'API unavailable');
      });
    return () => controller.abort();
  }, [applicability, fallbackGraph, isEps, systemId]);

  const nodes = useMemo<Node[]>(
    () =>
      (snapshot?.nodes ?? []).map((node, index) => ({
        id: node.id,
        position: { x: (index % 3) * 240, y: Math.floor(index / 3) * 140 },
        data: { label: `${node.name}\n${node.entityType}` },
        style: {
          border: node.id === selectedId ? '2px solid #22d3ee' : isHighlighted(highlight, 'node', node.id) ? '2px solid #a78bfa' : '1px solid #475569',
          borderRadius: 10,
          background: isHighlighted(highlight, 'node', node.id) ? '#2e1065' : '#0f172a',
          color: '#e2e8f0',
          padding: 10,
          width: 190,
          whiteSpace: 'pre-line',
        },
      })),
    [highlight, selectedId, snapshot],
  );
  const edges = useMemo<Edge[]>(
    () =>
      (snapshot?.edges ?? []).map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        animated: edge.source === selectedId || edge.target === selectedId || isHighlighted(highlight, 'edge', edge.id),
        style: { stroke: isHighlighted(highlight, 'edge', edge.id) ? '#a78bfa' : '#64748b', strokeWidth: isHighlighted(highlight, 'edge', edge.id) ? 2.5 : 1 },
        labelStyle: { fill: '#cbd5e1', fontSize: 11 },
      })),
    [highlight, selectedId, snapshot],
  );
  const selectedNode = snapshot?.nodes.find((node) => node.id === selectedId) ?? null;
  const onNodeClick: NodeMouseHandler = (_event, node) => setSelectedId(node.id);
  const onImpactResult = useCallback((result: ImpactAnalysis | null) => setImpact(result), []);
  const onImpactError = useCallback((message: string | null) => setImpactError(message), []);
  const onSimulationStateChange = useCallback((next: SimulationState, source: 'api' | 'fixture') => {
    setSimulationState(next);
    setSimulationSource(source);
    if (next.status === 'idle' && next.simulationTimeSeconds === 0 && next.activeScenarioId === null) setImpact(null);
  }, []);

  const selectSystem = (next: string) => {
    if (next !== EPS_SYSTEM_ID && next !== 'system-atmosphere') return;
    setSystemId(next);
    setApplicability('current');
    const path = next === EPS_SYSTEM_ID ? '/eps' : '/graph';
    window.history.replaceState({}, '', `${path}?system=${encodeURIComponent(next)}`);
  };

  if (status === 'loading') return <div className="p-8 text-slate-200">Loading {isEps ? 'EPS' : 'Atmosphere'} graph…</div>;
  if (status === 'error' || !snapshot) {
    return <div className="p-8 text-rose-300">Unable to load the graph: {error ?? 'unknown error'}</div>;
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">{isEps ? 'EPS Workbench' : 'ECLSS Explorer'}</p>
          <h1 className="text-xl font-semibold">{isEps ? 'Electrical Power System graph' : 'Atmosphere System graph'}</h1>
          <p className="mt-1 text-xs text-slate-400">Source-backed graph evidence is authoritative; spatial context remains illustrative.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isEps && <>
            <label className="text-xs text-slate-400" htmlFor="system-select">System</label>
            <select id="system-select" className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs" value={systemId} onChange={(event) => selectSystem(event.target.value)}>
              <option value="system-electrical-power">Electrical Power System (EPS)</option>
              <option value="system-atmosphere">Atmosphere System</option>
            </select>
          </>}
          {isEps && <span className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs text-emerald-200">Current source set</span>}
          {usingFixture && <span className="rounded-full bg-amber-400/15 px-3 py-1 text-xs text-amber-200">Fixture data</span>}
        </div>
      </div>
      {error && <p className="border-b border-amber-500/30 bg-amber-400/10 px-6 py-2 text-sm text-amber-100">API unavailable ({error}); showing the local fixture.</p>}
      {isEps ? <PowerBudgetPanel systemId={systemId} /> : <SimulationPanel systemId={systemId} onStateChange={onSimulationStateChange} />}
      {!isEps && <ImpactPanel systemId={systemId} rootId={selectedId} simulationState={simulationState} simulationSource={simulationSource} onResult={onImpactResult} onError={onImpactError} />}
      {impactError && <p className="border-b border-amber-500/30 bg-amber-400/10 px-6 py-2 text-sm text-amber-100">Impact analysis unavailable: {impactError}</p>}
      {impact && <div className="border-b border-slate-800 bg-slate-950/80 px-6 py-3 text-xs text-slate-300"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-1 uppercase tracking-wider ${impact.source === 'simulation' ? 'bg-violet-400/15 text-violet-100' : 'bg-cyan-400/15 text-cyan-100'}`}>{impact.basis}</span><span>Paths {impact.paths.length}{impact.truncated ? ' (truncated)' : ''}</span><span>Depth ≤ {impact.summary.maxDepthReached}</span><span>Components {impact.summary.componentCount}</span><span>Resources {impact.summary.resourceCount}</span><span>Requirements {impact.summary.requirementCount}</span><span>Telemetry {impact.summary.telemetryCount}</span><span>Critical {impact.summary.criticalCount}</span></div><p className="mt-2 text-slate-400">{impact.explanation}</p><div className="mt-2 grid gap-2 text-[11px] text-slate-400 md:grid-cols-3"><span><strong className="text-slate-300">Resources:</strong> {impact.affectedResourceIds.length ? impact.affectedResourceIds.join(', ') : 'none'}</span><span><strong className="text-slate-300">Requirements:</strong> {impact.affectedRequirementIds.length ? impact.affectedRequirementIds.join(', ') : 'none'}</span><span><strong className="text-slate-300">Telemetry:</strong> {impact.affectedTelemetryChannelIds.length ? impact.affectedTelemetryChannelIds.join(', ') : 'none'}</span></div></div>}
      <div className="grid min-h-[calc(100vh-260px)] grid-cols-[1fr_320px]">
        <div className="min-h-[620px]">
          {nodes.length === 0 ? (
            <div className="p-8 text-slate-300">No graph entities found.</div>
          ) : (
            <ReactFlow nodes={nodes} edges={edges} onNodeClick={onNodeClick} fitView>
              <Background color="#334155" gap={24} />
              <Controls />
              <MiniMap nodeColor="#22d3ee" />
            </ReactFlow>
          )}
        </div>
        <aside className="border-l border-slate-800 bg-slate-900/70 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Evidence</h2>
          {!selectedNode ? (
            <p className="mt-4 text-sm text-slate-400">Select a node to inspect its evidence.</p>
          ) : (
            <>
              <p className="mt-4 text-lg font-medium">{selectedNode.name}</p>
              <p className="mt-1 text-xs uppercase text-cyan-300">{selectedNode.entityType}</p>
              <div className="mt-3 flex flex-wrap gap-2">
              {resolveHotspotByEntity(selectedNode.id, landmarkCatalog) && <a className="inline-flex rounded border border-cyan-500/50 px-3 py-2 text-xs text-cyan-200 hover:border-cyan-300" href={isEps ? `/station?system=eps&node=${encodeURIComponent(selectedNode.id)}` : `/station?node=${encodeURIComponent(selectedNode.id)}`}>
                View station context
              </a>}
              {selectedNode.applicability && <span className={`rounded border px-3 py-2 text-[10px] uppercase tracking-wider ${selectedNode.applicability === 'historical' ? 'border-amber-500/40 text-amber-200' : selectedNode.applicability === 'current' ? 'border-emerald-500/40 text-emerald-200' : 'border-violet-500/40 text-violet-200'}`}>{selectedNode.applicability}</span>}
              {selectedNode.truthClass && <span className="rounded border border-slate-700 px-3 py-2 text-[10px] uppercase tracking-wider text-slate-300">{selectedNode.truthClass}</span>}
              </div>
              {isEps && selectedNode.applicability && selectedNode.applicability !== 'current' && <p className="mt-3 rounded border border-amber-500/30 bg-amber-400/10 p-2 text-xs text-amber-100">{selectedNode.applicability === 'historical' ? 'Historical source context.' : 'Configuration-limited context.'} This record must not be read as current ISS hardware.</p>}
              <dl className="mt-6 space-y-4">
                {selectedNode.evidence.length === 0 ? (
                  <p className="text-sm text-slate-400">No evidence records attached.</p>
                ) : selectedNode.evidence.map((record) => (
                  <div key={record.id} className="border-t border-slate-800 pt-3">
                    <dt className="font-medium">{record.title}</dt>
                    <dd className="mt-1 text-xs text-slate-400">{record.kind} · {record.level} · {record.source}</dd>
                    {record.locator && <dd className="mt-1 text-xs text-slate-500">{record.locator}</dd>}
                    {record.uri && <dd className="mt-2"><a className="text-xs text-cyan-300 underline decoration-cyan-500/40 underline-offset-2 hover:text-cyan-100" href={record.uri} target="_blank" rel="noreferrer">Open source evidence ↗</a></dd>}
                  </div>
                ))}
              </dl>
              {isEps && Array.isArray(selectedNode.properties.sourceClaimIds) && <p className="mt-4 text-[10px] text-slate-500">Reviewed claim IDs: {(selectedNode.properties.sourceClaimIds as string[]).join(', ')}</p>}
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
