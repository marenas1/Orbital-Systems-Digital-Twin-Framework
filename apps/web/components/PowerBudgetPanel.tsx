import { useCallback, useEffect, useRef, useState } from 'react';
import type { PowerBudgetScenario, PowerBudgetState } from '@orbital/domain';
import { PowerBudgetEngine, createPowerBudgetEngine } from '@orbital/simulation';
import { formatSimulationTime } from '../src/simulation-format';

type PowerBudgetResponse = {
  powerBudgetState: PowerBudgetState;
  powerBudgetScenarios: PowerBudgetScenario[];
};

type PowerBudgetPanelProps = {
  systemId: string;
  onStateChange?: (state: PowerBudgetState, source: 'api' | 'fixture') => void;
};

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/graphql';
const STATE_FIELDS = `
  mode scenarioId simulationTimeSeconds sunlightFraction mainAvailabilityFraction
  irosaAvailabilityFraction mainOutputKw irosaOutputKw totalGenerationKw
  stationLoadKw netPowerKw storageSoc status source isSimulated basis explanation
`;
const BOOTSTRAP_QUERY = `query PowerBudgetBootstrap($systemId: ID!) {
  powerBudgetState(systemId: $systemId) { ${STATE_FIELDS} }
  powerBudgetScenarios(systemId: $systemId) {
    id mode name description sunlightFraction mainAvailabilityFraction
    irosaAvailabilityFraction stationLoadMultiplier maxDurationSeconds
    source isSimulated basis explanation
  }
}`;

function mutation(name: string, fields = STATE_FIELDS): string {
  return `mutation PowerBudgetCommand($systemId: ID!) { ${name}(systemId: $systemId) { ${fields} } }`;
}

const ADVANCE_MUTATION = `mutation AdvancePowerBudget($systemId: ID!, $steps: Int!) {
  advancePowerBudget(systemId: $systemId, steps: $steps) { ${STATE_FIELDS} }
}`;
const SCENARIO_MUTATION = `mutation ActivatePowerBudgetScenario($systemId: ID!, $scenarioId: ID!) {
  activatePowerBudgetScenario(systemId: $systemId, scenarioId: $scenarioId) { ${STATE_FIELDS} }
}`;

function formatKw(value: number): string {
  return `${value.toFixed(1)} kW`;
}

function statusClass(status: PowerBudgetState['status']): string {
  if (status === 'critical') return 'border-rose-400/50 bg-rose-400/10 text-rose-100';
  if (status === 'warning') return 'border-amber-400/50 bg-amber-400/10 text-amber-100';
  return 'border-emerald-400/40 bg-emerald-400/10 text-emerald-100';
}

/**
 * Focused EPS generation demonstrator.  It intentionally does not use the
 * historical channel simulator: every number comes from PowerBudgetState and
 * is explicitly marked as simulation data.
 */
export default function PowerBudgetPanel({ systemId, onStateChange }: PowerBudgetPanelProps) {
  const fixtureEngine = useRef<PowerBudgetEngine | null>(null);
  const runTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [state, setState] = useState<PowerBudgetState | null>(null);
  const [scenarios, setScenarios] = useState<PowerBudgetScenario[]>([]);
  const [selectedScenarioId, setSelectedScenarioId] = useState('');
  const [source, setSource] = useState<'api' | 'fixture'>('api');
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [advanceSteps, setAdvanceSteps] = useState(1);

  const publish = useCallback((next: PowerBudgetState, nextSource: 'api' | 'fixture') => {
    setState(next);
    setSource(nextSource);
    onStateChange?.(next, nextSource);
  }, [onStateChange]);

  const fetchGraphql = useCallback(async <T,>(query: string, variables: Record<string, unknown>): Promise<T> => {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query, variables }),
    });
    if (!response.ok) throw new Error(`API returned ${response.status}`);
    const payload = (await response.json()) as { data?: T; errors?: { message: string }[] };
    if (payload.errors?.length || !payload.data) throw new Error(payload.errors?.[0]?.message ?? 'API returned no power budget state');
    return payload.data;
  }, []);

  const useFixture = useCallback((reason: unknown) => {
    const engine = fixtureEngine.current ?? createPowerBudgetEngine();
    fixtureEngine.current = engine;
    setScenarios(engine.scenarios.map((item) => ({ ...item })));
    setSelectedScenarioId((current) => current || engine.scenarios[0]?.id || '');
    publish(engine.getState(), 'fixture');
    setStatus('ready');
    setError(reason instanceof Error ? reason.message : 'Power-budget API unavailable');
  }, [publish]);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setState(null);
    setError(null);
    setRunning(false);
    fixtureEngine.current = null;
    void fetchGraphql<PowerBudgetResponse>(BOOTSTRAP_QUERY, { systemId })
      .then((data) => {
        if (cancelled) return;
        setScenarios(data.powerBudgetScenarios);
        setSelectedScenarioId(data.powerBudgetScenarios[0]?.id ?? '');
        publish(data.powerBudgetState, 'api');
        setStatus('ready');
      })
      .catch((reason: unknown) => { if (!cancelled) useFixture(reason); });
    return () => {
      cancelled = true;
      if (runTimer.current) clearInterval(runTimer.current);
      runTimer.current = null;
    };
  }, [fetchGraphql, publish, systemId, useFixture]);

  const command = useCallback(async (query: string, variables: Record<string, unknown> = { systemId }) => {
    if (source === 'fixture' && fixtureEngine.current) {
      const engine = fixtureEngine.current;
      try {
        const next = query === ADVANCE_MUTATION
          ? engine.advance(Number(variables.steps ?? 1))
          : query === SCENARIO_MUTATION
            ? engine.activateScenario(String(variables.scenarioId))
            : query.includes('resetPowerBudget')
              ? engine.reset()
              : engine.getState();
        publish(next, 'fixture');
        setError(null);
      } catch (reason: unknown) {
        setError(reason instanceof Error ? reason.message : 'Fixture command failed');
        setRunning(false);
      }
      return;
    }
    try {
      const data = await fetchGraphql<{ [key: string]: PowerBudgetState }>(query, variables);
      const next = Object.values(data)[0];
      if (next) publish(next, 'api');
      setError(null);
    } catch (reason: unknown) {
      // A running demo should remain usable if the API is stopped after load.
      useFixture(reason);
      setRunning(false);
    }
  }, [fetchGraphql, publish, source, systemId, useFixture]);

  useEffect(() => {
    if (!running || !state) return undefined;
    runTimer.current = setInterval(() => { void command(ADVANCE_MUTATION, { systemId, steps: 1 }); }, 1_000);
    return () => {
      if (runTimer.current) clearInterval(runTimer.current);
      runTimer.current = null;
    };
  }, [command, running, state, systemId]);

  if (status === 'loading' || !state) {
    return <section className="border-b border-slate-800 bg-slate-900/80 p-4 text-sm text-slate-300" aria-label="EPS power budget">Loading EPS power budget…</section>;
  }

  const selectedScenario = scenarios.find((scenario) => scenario.id === selectedScenarioId);
  const metrics = [
    ['Solar Panels (8)', state.mainOutputKw, 'mainOutputKw'],
    ['iROSA Solar Panels (6)', state.irosaOutputKw, 'irosaOutputKw'],
    ['Total generation', state.totalGenerationKw, 'totalGenerationKw'],
    ['Modeled station load', state.stationLoadKw, 'stationLoadKw'],
    ['Net power', state.netPowerKw, 'netPowerKw'],
  ] as const;

  return (
    <section className="border-b border-slate-800 bg-slate-900/90 p-4" aria-label="EPS power budget panel">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-200">EPS generation and power budget</h2>
            <span className="rounded-full bg-violet-400/20 px-2 py-1 text-[10px] uppercase tracking-wider text-violet-100">Simulated data — not live ISS telemetry</span>
            {source === 'fixture' && <span className="rounded-full bg-amber-400/15 px-2 py-1 text-[10px] uppercase tracking-wider text-amber-100">Fixture fallback</span>}
          </div>
          <p className="mt-1 text-xs text-slate-400">{source === 'api' ? 'API-owned' : 'Local'} deterministic model · {state.mode} · {formatSimulationTime(state.simulationTimeSeconds)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="power-budget-scenario">Power-budget scenario</label>
          <select id="power-budget-scenario" aria-label="Power-budget scenario" className="rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200" value={selectedScenarioId} onChange={(event) => setSelectedScenarioId(event.target.value)}>
            <option value="">Select scenario</option>
            {scenarios.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}
          </select>
          <button className="rounded bg-violet-400 px-2 py-1 text-xs font-medium text-slate-950 disabled:opacity-40" disabled={!selectedScenarioId} onClick={() => void command(SCENARIO_MUTATION, { systemId, scenarioId: selectedScenarioId })}>Activate</button>
          <button className="rounded bg-emerald-400 px-2 py-1 text-xs font-medium text-slate-950" aria-pressed={running} onClick={() => setRunning(true)}>Start</button>
          <button className="rounded bg-slate-700 px-2 py-1 text-xs text-slate-100" onClick={() => setRunning(false)}>Pause</button>
          <label className="sr-only" htmlFor="power-budget-steps">Advance steps</label>
          <input id="power-budget-steps" aria-label="Advance steps" className="w-12 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200" min={1} max={60} type="number" value={advanceSteps} onChange={(event) => setAdvanceSteps(Math.min(60, Math.max(1, Number(event.target.value) || 1)))} />
          <button className="rounded bg-cyan-400 px-2 py-1 text-xs font-medium text-slate-950" onClick={() => void command(ADVANCE_MUTATION, { systemId, steps: advanceSteps })}>Advance</button>
          <button className="rounded border border-slate-600 px-2 py-1 text-xs text-slate-200" onClick={() => { setRunning(false); void command(mutation('resetPowerBudget')); }}>Reset</button>
        </div>
      </div>
      {error && <p className="mt-2 text-xs text-amber-200">API unavailable ({error}); using the deterministic local fixture. Outputs remain simulated.</p>}
      {selectedScenario && state.scenarioId === selectedScenario.id && <p className="mt-2 text-xs text-violet-200">Active scenario: {selectedScenario.name} — {selectedScenario.description}</p>}
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {metrics.map(([label, value, key]) => (
          <div key={key} className="rounded border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-[10px] uppercase tracking-wider text-slate-500">{label}</p>
            <p className={`mt-1 text-lg font-semibold ${key === 'netPowerKw' && value < 0 ? 'text-rose-200' : 'text-slate-100'}`}>{formatKw(value)}</p>
            <p className="mt-1 text-[10px] text-slate-500">source: simulation</p>
          </div>
        ))}
        <div className={`rounded border p-3 ${statusClass(state.status)}`}>
          <p className="text-[10px] uppercase tracking-wider opacity-75">Storage reserve</p>
          <p className="mt-1 text-lg font-semibold">{state.storageSoc.toFixed(1)}%</p>
          <p className="mt-1 text-[10px] uppercase tracking-wider">{state.status} · {formatSimulationTime(state.simulationTimeSeconds)}</p>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-slate-500">Sunlight {Math.round(state.sunlightFraction * 100)}% · main availability {Math.round(state.mainAvailabilityFraction * 100)}% · iROSA availability {Math.round(state.irosaAvailabilityFraction * 100)}% · timestep 60s · all runtime values are generated assumptions.</p>
    </section>
  );
}
