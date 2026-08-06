import GraphExplorer from '../components/GraphExplorer';
import StationExplorer from '../components/StationExplorer';

function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 px-8 py-16 text-slate-100">
      <div className="mx-auto max-w-4xl">
        <p className="mb-3 text-sm uppercase tracking-[0.3em] text-cyan-300">Orbital Systems</p>
        <h1 className="text-4xl font-semibold tracking-tight">Digital Twin Bootstrap</h1>
        <p className="mt-4 max-w-2xl text-slate-300">
          Explore a deliberately small ECLSS graph with traceable evidence. The fixture is used
          automatically when the local API or Neo4j instance is unavailable.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a className="rounded-lg bg-cyan-400 px-4 py-2 font-medium text-slate-950" href="/graph">
            Open ECLSS graph
          </a>
          <a className="rounded-lg border border-slate-700 px-4 py-2" href="/station">
            Open 3D station context
          </a>
        </div>
      </div>
    </main>
  );
}

export default function App() {
  const path = window.location.pathname;
  if (path === '/graph') return <GraphExplorer />;
  if (path === '/station') return <StationExplorer />;
  return <HomePage />;
}
