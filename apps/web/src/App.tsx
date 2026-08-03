import GraphExplorer from '../components/GraphExplorer';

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
            Station hotspot placeholder
          </a>
        </div>
      </div>
    </main>
  );
}

function StationPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-8 py-16 text-slate-100">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-slate-900 p-8">
        <p className="text-sm uppercase tracking-[0.25em] text-amber-300">Hotspot placeholder</p>
        <h1 className="mt-3 text-3xl font-semibold">ISS ECLSS station view</h1>
        <p className="mt-4 text-slate-300">
          The glTF model is intentionally deferred until a distributable asset and loader are
          approved. This manually positioned hotspot demonstrates the navigation contract.
        </p>
        <a
          className="mt-8 inline-flex rounded-lg bg-cyan-400 px-4 py-2 font-medium text-slate-950"
          href="/graph?node=component-oxygen-generation-assembly"
        >
          Select oxygen generator hotspot
        </a>
      </div>
    </main>
  );
}

export default function App() {
  const path = window.location.pathname;
  if (path === '/graph') return <GraphExplorer />;
  if (path === '/station') return <StationPage />;
  return <HomePage />;
}
