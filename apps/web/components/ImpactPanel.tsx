import { useEffect, useMemo, useState } from 'react';
import type { ScenarioDefinition, SimulationState } from '@orbital/domain';
import { eclssSeedGraph, epsSeedGraph, EPS_SYSTEM_ID } from '@orbital/graph-data';
import { SimulationEngine, defaultEpsSimulationDefinition } from '@orbital/simulation';
import { ImpactAnalysis, ImpactAnalysisInput, analyzeImpact, ATMOSPHERE_SYSTEM_ID } from '@orbital/impact';

type ImpactPanelProps = {
  rootId: string | null;
  systemId?: string;
  simulationState?: SimulationState | null;
  simulationSource?: 'api' | 'fixture';
  onResult: (result: ImpactAnalysis | null) => void;
  onError: (message: string | null) => void;
};

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/graphql';
const BOOTSTRAP_QUERY = `query ImpactBootstrap($systemId: ID!) {
  simulationState(systemId: $systemId) { status simulationTimeSeconds activeScenarioId source isSimulated scenario { id name failureScenarioId description durationSeconds expectedAlertIds expectedRequirementIds effects { channelId mode startValue endValue stepValue afterSeconds } } samples { channelId metric value unit simulationTimeSeconds scenarioId status source isSimulated } alerts { id channelId severity message simulationTimeSeconds scenarioId acknowledged source } evaluations { requirementId state evaluatedAtSimulationTimeSeconds supportingChannelIds explanation source } }
  simulationScenarios(systemId: $systemId) { id name failureScenarioId description durationSeconds expectedAlertIds expectedRequirementIds effects { channelId mode startValue endValue stepValue afterSeconds } }
}`;
const IMPACT_QUERY = `query ImpactAnalysis($input: ImpactAnalysisInput!) {
  impactAnalysis(input: $input) {
    systemId mode scenarioId basis source isSimulated truncated explanation
    root { id name entityType pathDepth criticality role isScenarioAffected }
    paths { id nodeIds edgeIds relationships depth terminalNodeId terminalEntityType isScenarioAffected basis }
    affectedNodes { id name entityType pathDepth criticality role isScenarioAffected }
    affectedResourceIds affectedRequirementIds affectedTelemetryChannelIds
    summary { componentCount resourceCount requirementCount telemetryCount criticalCount maxDepthReached }
  }
}`;

type Bootstrap = { simulationState: SimulationState; simulationScenarios: ScenarioDefinition[] };

export default function ImpactPanel({ rootId, systemId = ATMOSPHERE_SYSTEM_ID, simulationState, simulationSource = 'api', onResult, onError }: ImpactPanelProps) {
  const [state, setState] = useState<SimulationState | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioDefinition[]>([]);
  const [mode, setMode] = useState<'documented-graph' | 'scenario-simulation'>('documented-graph');
  const [scenarioId, setScenarioId] = useState('');
  const [maxDepth, setMaxDepth] = useState(3);
  const [busy, setBusy] = useState(false);
  const fixtureEngine = useMemo(() => new SimulationEngine(systemId === EPS_SYSTEM_ID ? defaultEpsSimulationDefinition : undefined), [systemId]);

  useEffect(() => {
    let cancelled = false;
    setState(null);
    setScenarios([]);
    setScenarioId('');
    void fetch(API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: BOOTSTRAP_QUERY, variables: { systemId } }),
    }).then(async (response) => {
      if (!response.ok) throw new Error(`API returned ${response.status}`);
      const payload = (await response.json()) as { data?: Bootstrap; errors?: { message: string }[] };
      if (payload.errors?.length || !payload.data) throw new Error(payload.errors?.[0]?.message ?? 'API returned no simulation state');
      if (!cancelled) {
        setState(payload.data.simulationState);
        setScenarios(payload.data.simulationScenarios);
        setScenarioId(payload.data.simulationScenarios[0]?.id ?? '');
      }
    }).catch(() => {
      if (cancelled) return;
      setState(fixtureEngine.getState());
      setScenarios(fixtureEngine.definition.scenarios);
      setScenarioId(fixtureEngine.definition.scenarios[0]?.id ?? '');
    });
    return () => { cancelled = true; };
  }, [fixtureEngine, systemId]);

  const effectiveState = simulationState ?? state;
  const effectiveSource = simulationState ? simulationSource : (state ? 'fixture' : simulationSource);
  const selectedScenario = useMemo(() => scenarios.find((scenario) => scenario.id === scenarioId) ?? null, [scenarioId, scenarios]);
  const scenarioReady = mode === 'scenario-simulation'
    && Boolean(selectedScenario)
    && effectiveState?.activeScenarioId === scenarioId
    && effectiveState?.scenario?.id === scenarioId;

  useEffect(() => {
    onResult(null);
    onError(null);
  }, [rootId, onError, onResult]);

  const analyze = async () => {
    if (!rootId) {
      onError('Select a component, resource, or failure scenario before analyzing impact.');
      onResult(null);
      return;
    }
    if (mode === 'scenario-simulation' && !scenarioReady) {
      onError('Activate the selected known scenario in the simulation panel before running scenario analysis.');
      onResult(null);
      return;
    }
    const input = ImpactAnalysisInput.parse({ systemId, rootId, mode, ...(mode === 'scenario-simulation' ? { scenarioId } : {}), maxDepth, maxPaths: 100 });
    setBusy(true);
    onError(null);
    try {
      let result: ImpactAnalysis;
      if (effectiveSource === 'fixture') {
        result = analyzeImpact({ input, snapshot: systemId === EPS_SYSTEM_ID ? epsSeedGraph : eclssSeedGraph, simulationState: effectiveState ?? fixtureEngine.getState(), scenarios });
      } else {
        const response = await fetch(API_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ query: IMPACT_QUERY, variables: { input } }),
        });
        if (!response.ok) throw new Error(`API returned ${response.status}`);
        const payload = (await response.json()) as { data?: { impactAnalysis?: unknown }; errors?: { message: string }[] };
        if (payload.errors?.length || !payload.data?.impactAnalysis) throw new Error(payload.errors?.[0]?.message ?? 'API returned no impact analysis');
        result = ImpactAnalysis.parse(payload.data.impactAnalysis);
      }
      onResult(result);
    } catch (reason: unknown) {
      onResult(null);
      onError(reason instanceof Error ? reason.message : 'Impact analysis failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="border-b border-slate-800 bg-slate-900/90 p-4" aria-label="Bounded impact analysis panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-200">Bounded {systemId === EPS_SYSTEM_ID ? 'EPS' : 'Atmosphere'} impact analysis</h2>
          <p className="mt-1 text-xs text-slate-400">Reviewed graph paths only; scenario mode overlays explicit simulated state.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-slate-700 px-2 py-1 text-[10px] uppercase tracking-wider text-slate-200">Root: {rootId ?? 'none'}</span>
          <select aria-label="Impact mode" className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200" value={mode} onChange={(event) => { setMode(event.target.value as typeof mode); onResult(null); }}>
            <option value="documented-graph">Documented graph</option>
            <option value="scenario-simulation">Scenario-adjusted</option>
          </select>
          {mode === 'scenario-simulation' && <select aria-label="Impact scenario" className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200" value={scenarioId} onChange={(event) => setScenarioId(event.target.value)}>
            <option value="">Select scenario</option>
            {scenarios.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}
          </select>}
          <label className="text-xs text-slate-400">Depth <input aria-label="Impact depth" className="ml-1 w-12 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200" type="number" min={1} max={3} value={maxDepth} onChange={(event) => setMaxDepth(Math.min(3, Math.max(1, Number(event.target.value) || 1)))} /></label>
          <button className="rounded bg-cyan-400 px-3 py-1 text-xs font-medium text-slate-950 disabled:cursor-not-allowed disabled:opacity-40" disabled={!rootId || busy || (mode === 'scenario-simulation' && !scenarioReady)} onClick={() => void analyze()}>{busy ? 'Analyzing…' : 'Analyze impact'}</button>
        </div>
      </div>
      {mode === 'scenario-simulation' && !scenarioReady && <p className="mt-2 text-xs text-amber-200">Scenario analysis is unavailable until the selected known scenario is active in the {effectiveSource === 'fixture' ? 'fixture' : 'API-owned'} simulation state.</p>}
      {mode === 'scenario-simulation' && scenarioReady && <p className="mt-2 text-xs text-violet-200">Active scenario state: {selectedScenario?.name} · {effectiveState?.simulationTimeSeconds ?? 0}s · {effectiveSource === 'fixture' ? 'fixture simulation' : 'API-owned simulation'}</p>}
    </section>
  );
}
