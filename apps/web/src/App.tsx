import { useEffect } from 'react';
import GraphExplorer from '../components/GraphExplorer';
import StationExplorer from '../components/StationExplorer';
import { preloadStationAsset } from './station-asset-loader';

type IdleWindow = Window & {
  requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
  cancelIdleCallback?: (handle: number) => void;
};

function useStationPreload() {
  useEffect(() => {
    // The station route loads the same asset through Suspense; avoid starting
    // a second scheduling path there.
    if (window.location.pathname === '/station') return undefined;

    const connection = (navigator as Navigator & {
      connection?: { effectiveType?: string; saveData?: boolean };
    }).connection;
    if (connection?.saveData || connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g') {
      return undefined;
    }

    const idleWindow = window as IdleWindow;
    let cancelled = false;
    const start = () => {
      if (!cancelled) preloadStationAsset();
    };
    const idleHandle = idleWindow.requestIdleCallback?.(start, { timeout: 4000 });
    const timeoutHandle = idleHandle === undefined ? window.setTimeout(start, 1500) : undefined;

    return () => {
      cancelled = true;
      if (idleHandle !== undefined) idleWindow.cancelIdleCallback?.(idleHandle);
      if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
    };
  }, []);
}

function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 px-8 py-16 text-slate-100">
      <div className="mx-auto max-w-4xl">
        <p className="mb-3 text-sm uppercase tracking-[0.3em] text-cyan-300">Orbital Systems</p>
        <h1 className="text-4xl font-semibold tracking-tight">Electrical Power System workbench</h1>
        <p className="mt-4 max-w-2xl text-slate-300">
          Explore the source-grounded ISS Electrical Power System graph and its 3D station context
          with traceable evidence. Local fixtures keep the workbench usable when the API or Neo4j is unavailable.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a className="rounded-lg bg-violet-400 px-4 py-2 font-medium text-slate-950" href="/eps">
            Open EPS workbench
          </a>
          <a className="rounded-lg border border-slate-700 px-4 py-2" href="/station?system=eps">
            Open EPS station context
          </a>
        </div>
      </div>
    </main>
  );
}

export default function App() {
  useStationPreload();
  const path = window.location.pathname;
  if (path === '/graph') return <GraphExplorer />;
  if (path === '/eps' || path === '/power') return <GraphExplorer initialSystemId="system-electrical-power" />;
  if (path === '/station') return <StationExplorer />;
  return <HomePage />;
}
