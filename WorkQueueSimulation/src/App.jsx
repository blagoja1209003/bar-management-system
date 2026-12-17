import { PosSimulator } from './pages/PosSimulator.jsx';
import { WorkQueue } from './pages/WorkQueue.jsx';

export function App() {
  const view = new URLSearchParams(window.location.search).get('view');
  const showingPos = view === 'pos';

  return (
    <>
      <nav className="simulation-nav" aria-label="Simulation screens">
        <div>
          <strong>Bar System Simulation</strong>
          <span className="development-badge">Development only</span>
        </div>

        <div className="nav-links">
          <a className={!showingPos ? 'active' : ''} href="/?view=worker">
            Worker tablet
          </a>
          <a className={showingPos ? 'active' : ''} href="/?view=pos">
            POS simulator
          </a>
        </div>
      </nav>

      {showingPos ? <PosSimulator /> : <WorkQueue />}
    </>
  );
}

