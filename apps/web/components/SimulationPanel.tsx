import { useEffect, useMemo, useRef, useState } from 'react';
import type { RequirementEvaluation, ScenarioDefinition, SimulationAlert, SimulationState } from '@orbital/domain';
import { eclssSeedGraph, epsSeedGraph, EPS_SYSTEM_ID } from '@orbital/graph-data';
import { SimulationEngine, defaultEpsSimulationDefinition } from '@orbital/simulation';
import { formatSimulationTime, formatSimulationValue } from '../src/simulation-format';

type SimulationResponse = {
  simulationState: SimulationState;
  simulationScenarios: ScenarioDefinition[];
};

type SimulationPanelProps = {
  systemId?: string;
  onStateChange?: (state: SimulationState, source: 'api' | 'fixture') => void;
};

type SimulationAlertView = SimulationAlert & {
  thresholdBasis: string;
  thresholdRequirementId?: string | null;
  thresholdRationale?: string;
};

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/graphql';
const STATE_FIELDS = `
  status simulationTimeSeconds activeScenarioId source isSimulated
  scenario { id name failureScenarioId description durationSeconds expectedAlertIds expectedRequirementIds effects { channelId mode startValue endValue stepValue afterSeconds } }
  samples { channelId metric value unit simulationTimeSeconds scenarioId status source isSimulated }
  alerts { id channelId severity message simulationTimeSeconds scenarioId acknowledged source thresholdBasis thresholdRequirementId thresholdRationale }
  evaluations { requirementId state evaluatedAtSimulationTimeSeconds supportingChannelIds explanation source }
`;

const INITIAL_QUERY = `query SimulationBootstrap($systemId: ID!) {
  simulationState(systemId: $systemId) { ${STATE_FIELDS} }
  simulationScenarios(systemId: $systemId) { id name failureScenarioId description durationSeconds expectedAlertIds expectedRequirementIds effects { channelId mode startValue endValue stepValue afterSeconds } }
}`;

function simulationMutation(name: string, fields = STATE_FIELDS): string {
  return `mutation SimulationCommand($systemId: ID!) { ${name}(systemId: $systemId) { ${fields} } }`;
}

function scenarioMutation(): string {
  return `mutation ActivateFailureScenario($systemId: ID!, $scenarioId: ID!) { activateFailureScenario(systemId: $systemId, scenarioId: $scenarioId) { ${STATE_FIELDS} } }`;
}

function advanceMutation(): string {
  return `mutation AdvanceSimulation($systemId: ID!, $steps: Int!) { advanceSimulation(systemId: $systemId, steps: $steps) { ${STATE_FIELDS} } }`;
}

function severityClass(severity: string): string {
  return severity === 'critical' ? 'border-rose-400/50 bg-rose-400/10 text-rose-100' : 'border-amber-400/50 bg-amber-400/10 text-amber-100';
}

function nominalRange(channelId: string): string {
  const node = [...eclssSeedGraph.nodes, ...epsSeedGraph.nodes].find((candidate) => candidate.id === channelId && candidate.entityType === 'TelemetryChannel');
  const range = node?.properties.nominalRange as { min?: unknown; max?: unknown } | undefined;
  return typeof range?.min === 'number' && typeof range.max === 'number' ? `${range.min}–${range.max}` : '—';
}

export default function SimulationPanel({ systemId = 'system-atmosphere', onStateChange }: SimulationPanelProps) {
  const fixtureEngine = useRef<SimulationEngine | null>(null);
  const [state, setState] = useState<SimulationState | null>(null);
  const [scenarios, setScenarios] = useState<ScenarioDefinition[]>([]);
  const [source, setSource] = useState<'api' | 'fixture'>('api');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState('');
  const [advanceSteps, setAdvanceSteps] = useState(1);

  const fetchGraphql = async <T,>(query: string, variables: Record<string, unknown>): Promise<T> => {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
    if (!response.ok) throw new Error(`API returned ${response.status}`);
    const payload = (await response.json()) as { data?: T; errors?: { message: string }[] };
    if (payload.errors?.length || !payload.data) throw new Error(payload.errors?.[0]?.message ?? 'API returned no simulation state');
    return payload.data;
  };

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setState(null);
    setError(null);
    fixtureEngine.current = null;
    void fetchGraphql<SimulationResponse>(INITIAL_QUERY, { systemId })
      .then((data) => {
        if (cancelled) return;
        setState(data.simulationState);
        onStateChange?.(data.simulationState, 'api');
        setScenarios(data.simulationScenarios);
        setSelectedScenarioId(data.simulationScenarios[0]?.id ?? '');
        setSource('api');
        setStatus('ready');
        setError(null);
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        const engine = new SimulationEngine(systemId === EPS_SYSTEM_ID ? defaultEpsSimulationDefinition : undefined);
        fixtureEngine.current = engine;
        const localScenarios = engine.definition.scenarios;
        setState(engine.getState());
        onStateChange?.(engine.getState(), 'fixture');
        setScenarios(localScenarios);
        setSelectedScenarioId(localScenarios[0]?.id ?? '');
        setSource('fixture');
        setStatus('ready');
        setError(reason instanceof Error ? reason.message : 'Simulation API unavailable');
      });
    return () => {
      cancelled = true;
    };
  }, [onStateChange, systemId]);

  const command = async (query: string, variables: Record<string, unknown> = { systemId }) => {
    if (source === 'fixture' && fixtureEngine.current) {
      const engine = fixtureEngine.current;
      const next = query.includes('startSimulation')
        ? engine.start()
        : query.includes('pauseSimulation')
          ? engine.pause()
          : query.includes('resetSimulation')
            ? engine.reset()
            : query.includes('advanceSimulation')
              ? engine.advance(Number(variables.steps ?? 1))
              : query.includes('activateFailureScenario')
                ? engine.activateScenario(String(variables.scenarioId))
                : engine.getState();
      setState(next);
      onStateChange?.(next, 'fixture');
      return;
    }
    try {
      const data = await fetchGraphql<{ [key: string]: SimulationState }>(query, variables);
      const next = Object.values(data)[0];
      if (next) {
        setState(next);
        onStateChange?.(next, 'api');
      }
      setError(null);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Simulation command failed');
    }
  };

  const selectedScenario = useMemo(() => scenarios.find((scenario) => scenario.id === selectedScenarioId) ?? null, [scenarios, selectedScenarioId]);
  const samples = state?.samples ?? [];
  const alerts = state?.alerts ?? [];
  const evaluations = state?.evaluations ?? [];

  if (status === 'loading') return <section className="border-b border-slate-800 bg-slate-900/80 p-4 text-sm text-slate-300">Loading simulation controls…</section>;
  if (status === 'error' || !state) return <section className="border-b border-rose-500/30 bg-rose-400/10 p-4 text-sm text-rose-100">Simulation unavailable: {error ?? 'unknown error'}</section>;

  return (
    <section className="border-b border-slate-800 bg-slate-900/80 p-4" aria-label={`${systemId === EPS_SYSTEM_ID ? 'EPS' : 'Atmosphere'} simulation panel`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-200">{systemId === EPS_SYSTEM_ID ? 'EPS simulation' : 'Atmosphere simulation'}</h2>
            <span className="rounded-full bg-violet-400/20 px-2 py-1 text-[10px] uppercase tracking-wider text-violet-100">Simulated data · not live telemetry</span>
            {source === 'fixture' && <span className="rounded-full bg-amber-400/15 px-2 py-1 text-[10px] uppercase tracking-wider text-amber-100">Fixture simulation</span>}
          </div>
          <p className="mt-1 text-xs text-slate-400">{source === 'api' ? 'API-owned' : 'Fixture'} fixed clock · {state.status} · {formatSimulationTime(state.simulationTimeSeconds)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Failure scenario"
            className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
            value={selectedScenarioId}
            onChange={(event) => setSelectedScenarioId(event.target.value)}
          >
            <option value="">Select scenario</option>
            {scenarios.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}
          </select>
          <button className="rounded bg-violet-400 px-2 py-1 text-xs font-medium text-slate-950 disabled:opacity-40" disabled={!selectedScenarioId} onClick={() => void command(scenarioMutation(), { systemId, scenarioId: selectedScenarioId })}>Activate</button>
          <button className="rounded bg-emerald-400 px-2 py-1 text-xs font-medium text-slate-950" onClick={() => void command(simulationMutation('startSimulation'))}>Start</button>
          <button className="rounded bg-slate-700 px-2 py-1 text-xs text-slate-100" onClick={() => void command(simulationMutation('pauseSimulation'))}>Pause</button>
          <input aria-label="Advance steps" className="w-12 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200" min={1} max={60} type="number" value={advanceSteps} onChange={(event) => setAdvanceSteps(Math.min(60, Math.max(1, Number(event.target.value) || 1)))} />
          <button className="rounded bg-cyan-400 px-2 py-1 text-xs font-medium text-slate-950" onClick={() => void command(advanceMutation(), { systemId, steps: advanceSteps })}>Advance</button>
          <button className="rounded border border-slate-600 px-2 py-1 text-xs text-slate-200" onClick={() => void command(simulationMutation('resetSimulation'))}>Reset</button>
        </div>
      </div>
      {error && <p className="mt-2 text-xs text-amber-200">{source === 'fixture' ? `API unavailable (${error}); using the deterministic local fixture. Outputs remain simulated.` : `Simulation API error (${error}); the last API-owned state is preserved.`}</p>}
      {selectedScenario && state.activeScenarioId === selectedScenario.id && <p className="mt-2 text-xs text-violet-200">Active scenario: {selectedScenario.name} — {selectedScenario.description}</p>}
      <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_320px]">
        <div className="overflow-x-auto rounded border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/70 text-slate-400"><tr><th className="px-2 py-2">Channel</th><th className="px-2 py-2">Value</th><th className="px-2 py-2">Nominal range</th><th className="px-2 py-2">Status</th></tr></thead>
            <tbody>{samples.map((sample) => <tr key={sample.channelId} className="border-t border-slate-800"><td className="px-2 py-1.5 text-slate-300">{sample.metric}</td><td className="px-2 py-1.5 text-slate-100">{formatSimulationValue(sample)}</td><td className="px-2 py-1.5 text-slate-400">{nominalRange(sample.channelId)} {sample.unit}</td><td className={`px-2 py-1.5 uppercase ${sample.status === 'critical' ? 'text-rose-300' : sample.status === 'warning' ? 'text-amber-300' : 'text-emerald-300'}`}>{sample.status}</td></tr>)}</tbody>
          </table>
        </div>
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Active alerts</h3>
          {alerts.length === 0 ? <p className="text-xs text-slate-500">No active simulated alerts.</p> : alerts.map((alert) => {
            const view = alert as SimulationAlertView;
            return <div key={view.id} className={`rounded border p-2 text-xs ${severityClass(view.severity)}`}><p className="font-medium">{view.severity.toUpperCase()} · {view.message}</p><p className="mt-1 text-[10px] opacity-80">{view.thresholdBasis}{view.thresholdRequirementId ? ` · ${view.thresholdRequirementId}` : ''}</p></div>;
          })}
          <h3 className="pt-2 text-xs font-semibold uppercase tracking-wider text-slate-400">Requirement evaluations</h3>
          {evaluations.filter((evaluation: RequirementEvaluation) => evaluation.state !== 'not-evaluated').length === 0 ? <p className="text-xs text-slate-500">No evaluated requirements for this state.</p> : evaluations.filter((evaluation: RequirementEvaluation) => evaluation.state !== 'not-evaluated').map((evaluation: RequirementEvaluation) => <div key={evaluation.requirementId} className="rounded border border-slate-800 p-2 text-xs"><p className="font-medium text-slate-200">{evaluation.requirementId} · {evaluation.state}</p><p className="mt-1 text-[10px] text-slate-400">{evaluation.explanation}</p></div>)}
        </div>
      </div>
    </section>
  );
}
