import { useEffect, useMemo, useState } from 'react';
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
import { eclssSeedGraph } from '@orbital/graph-data';
import SimulationPanel from './SimulationPanel';

const API_QUERY = `query EclssNeighborhood($componentId: ID!, $depth: Int!) {
  componentNeighborhood(componentId: $componentId, depth: $depth) {
    nodes { id label name entityType evidence { id title kind level source uri locator excerpt retrievedAt } properties }
    edges { id source target relationship label evidence { id title kind level source uri locator excerpt retrievedAt } properties }
  }
}`;

export default function GraphExplorer() {
  const [snapshot, setSnapshot] = useState<GraphSnapshot | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [usingFixture, setUsingFixture] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initialId = new URLSearchParams(window.location.search).get('node');
    if (initialId) setSelectedId(initialId);
    const controller = new AbortController();
    void fetch(import.meta.env.VITE_API_URL ?? 'http://localhost:4000/graphql', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        query: API_QUERY,
        variables: { componentId: initialId ?? 'component-oxygen-generation-assembly', depth: 2 },
      }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`API returned ${response.status}`);
        const payload = (await response.json()) as {
          data?: { componentNeighborhood?: GraphSnapshot };
          errors?: { message: string }[];
        };
        if (payload.errors?.length || !payload.data?.componentNeighborhood) {
          throw new Error(payload.errors?.[0]?.message ?? 'API returned no graph');
        }
        setSnapshot(payload.data.componentNeighborhood);
        setStatus('ready');
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;
        setSnapshot(eclssSeedGraph);
        setUsingFixture(true);
        setStatus('ready');
        setError(reason instanceof Error ? reason.message : 'API unavailable');
      });
    return () => controller.abort();
  }, []);

  const nodes = useMemo<Node[]>(
    () =>
      (snapshot?.nodes ?? []).map((node, index) => ({
        id: node.id,
        position: { x: (index % 3) * 240, y: Math.floor(index / 3) * 140 },
        data: { label: `${node.name}\n${node.entityType}` },
        style: {
          border: node.id === selectedId ? '2px solid #22d3ee' : '1px solid #475569',
          borderRadius: 10,
          background: '#0f172a',
          color: '#e2e8f0',
          padding: 10,
          width: 190,
          whiteSpace: 'pre-line',
        },
      })),
    [selectedId, snapshot],
  );
  const edges = useMemo<Edge[]>(
    () =>
      (snapshot?.edges ?? []).map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.label,
        animated: edge.source === selectedId || edge.target === selectedId,
        style: { stroke: '#64748b' },
        labelStyle: { fill: '#cbd5e1', fontSize: 11 },
      })),
    [selectedId, snapshot],
  );
  const selectedNode = snapshot?.nodes.find((node) => node.id === selectedId) ?? null;
  const onNodeClick: NodeMouseHandler = (_event, node) => setSelectedId(node.id);

  if (status === 'loading') return <div className="p-8 text-slate-200">Loading ECLSS graph…</div>;
  if (status === 'error' || !snapshot) {
    return <div className="p-8 text-rose-300">Unable to load the graph: {error ?? 'unknown error'}</div>;
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">ECLSS Explorer</p>
          <h1 className="text-xl font-semibold">Subsystem neighborhood</h1>
        </div>
        {usingFixture && <span className="rounded-full bg-amber-400/15 px-3 py-1 text-xs text-amber-200">Fixture data</span>}
      </div>
      {error && <p className="border-b border-amber-500/30 bg-amber-400/10 px-6 py-2 text-sm text-amber-100">API unavailable ({error}); showing the local fixture.</p>}
      <div className="grid min-h-[calc(100vh-89px)] grid-cols-[1fr_320px]">
        <div className="col-span-2">
          <SimulationPanel />
        </div>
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
              <dl className="mt-6 space-y-4">
                {selectedNode.evidence.length === 0 ? (
                  <p className="text-sm text-slate-400">No evidence records attached.</p>
                ) : selectedNode.evidence.map((record) => (
                  <div key={record.id} className="border-t border-slate-800 pt-3">
                    <dt className="font-medium">{record.title}</dt>
                    <dd className="mt-1 text-xs text-slate-400">{record.kind} · {record.level} · {record.source}</dd>
                    {record.locator && <dd className="mt-1 text-xs text-slate-500">{record.locator}</dd>}
                  </div>
                ))}
              </dl>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
