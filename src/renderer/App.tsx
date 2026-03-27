import { useEffect } from 'react';
import { DetailsPanel } from './DetailsPanel';
import { GraphCanvas } from './GraphCanvas';
import { Sidebar } from './Sidebar';
import { useAppStore } from './store';

function StatusPill() {
  const status = useAppStore((state) => state.status);

  return (
    <div className={`status-pill status-${status.kind}`}>
      <span />
      {status.message}
    </div>
  );
}

function HeaderBar() {
  const project = useAppStore((state) => state.currentProject);
  const projectPath = useAppStore((state) => state.currentProjectPath);
  const isDirty = useAppStore((state) => state.isDirty);
  const activeView = useAppStore((state) => state.activeView);
  const detailsCollapsed = useAppStore((state) => state.detailsCollapsed);
  const toggleDetails = useAppStore((state) => state.toggleDetails);

  return (
    <header className="topbar">
      <div className="topbar__title">
        <div className="eyebrow">Текущий вид</div>
        <strong>{activeView === 'landscape' ? 'Карта систем' : 'Детали системы'}</strong>
      </div>
      <div className="topbar__meta">
        <span>{project?.name ?? 'Безымянный проект'}</span>
        <span>{projectPath ?? 'Проект не сохранён'}</span>
        <span>{isDirty ? 'Есть несохранённые изменения' : 'Все изменения сохранены'}</span>
        <button type="button" className="ghost" onClick={toggleDetails}>
          {detailsCollapsed ? 'Показать детали' : 'Скрыть детали'}
        </button>
      </div>
      <StatusPill />
    </header>
  );
}

export function App() {
  const detailsCollapsed = useAppStore((state) => state.detailsCollapsed);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        void useAppStore.getState().saveProject();
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'o') {
        event.preventDefault();
        void useAppStore.getState().openProject();
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        useAppStore.getState().newProject();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <div className="app-shell">
      <HeaderBar />
      <div className="workspace">
        <Sidebar />
        <main className="canvas">
          <div className="canvas-header">
            <div>
              <div className="eyebrow">Граф систем</div>
              <h2>Визуальная карта</h2>
            </div>
            <div className="canvas-actions">
              <span className="subtle">Zoom, pan, drag и направленные связи</span>
            </div>
          </div>
          <GraphCanvas />
        </main>
        {!detailsCollapsed && <DetailsPanel />}
      </div>
    </div>
  );
}

export default App;
