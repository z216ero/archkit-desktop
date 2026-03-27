import { useEffect } from 'react';
import type { Project, Relation, System } from '../shared/domain';
import { useAppStore } from './store';

function formatCount(count: number, label: string) {
  return `${count} ${label}${count === 1 ? '' : 's'}`;
}

function StatusPill() {
  const status = useAppStore((state) => state.status);

  return (
    <div className={`status-pill status-${status.kind}`}>
      <span />
      {status.message}
    </div>
  );
}

function Sidebar() {
  const project = useAppStore((state) => state.currentProject);
  const activeView = useAppStore((state) => state.activeView);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const selectSystem = useAppStore((state) => state.selectSystem);
  const setActiveView = useAppStore((state) => state.setActiveView);
  const newProject = useAppStore((state) => state.newProject);
  const openProject = useAppStore((state) => state.openProject);
  const saveProject = useAppStore((state) => state.saveProject);
  const seedDemoSystem = useAppStore((state) => state.seedDemoSystem);

  return (
    <aside className="sidebar">
      <div className="brand-block">
        <div>
          <div className="eyebrow">ArchKit Desktop</div>
          <h1>Knowledge map foundation</h1>
        </div>
        <p>
          Phase 0 shell for project files, navigation, persistence, and future scanner / AI modules.
        </p>
      </div>

      <div className="action-row">
        <button type="button" className="primary" onClick={newProject}>
          New
        </button>
        <button type="button" onClick={() => void openProject()}>
          Open
        </button>
        <button type="button" onClick={() => void saveProject()}>
          Save
        </button>
      </div>

      <div className="action-row action-row-wrap">
        <button
          type="button"
          className={activeView === 'landscape' ? 'pill active' : 'pill'}
          onClick={() => setActiveView('landscape')}
        >
          Landscape
        </button>
        <button
          type="button"
          className={activeView === 'system-details' ? 'pill active' : 'pill'}
          onClick={() => setActiveView('system-details')}
        >
          System Details
        </button>
      </div>

      <div className="summary-card">
        <div className="summary-grid">
          <div>
            <span>Systems</span>
            <strong>{project ? formatCount(project.systems.length, 'system') : '0 systems'}</strong>
          </div>
          <div>
            <span>Relations</span>
            <strong>{project ? formatCount(project.relations.length, 'relation') : '0 relations'}</strong>
          </div>
          <div>
            <span>Notes</span>
            <strong>{project ? formatCount(project.notes.length, 'note') : '0 notes'}</strong>
          </div>
          <div>
            <span>Tags</span>
            <strong>{project ? formatCount(project.tags.length, 'tag') : '0 tags'}</strong>
          </div>
        </div>
      </div>

      <div className="list-header">
        <h2>Systems</h2>
        <button type="button" className="ghost" onClick={seedDemoSystem}>
          Insert demo
        </button>
      </div>

      <div className="system-list">
        {project?.systems.length ? (
          project.systems.map((system) => (
            <button
              key={system.id}
              type="button"
              className={selectedSystemId === system.id ? 'system-item active' : 'system-item'}
              onClick={() => selectSystem(system.id)}
              onDoubleClick={() => {
                selectSystem(system.id);
                setActiveView('system-details');
              }}
            >
              <strong>{system.name}</strong>
              <span>{system.description || 'No description yet'}</span>
            </button>
          ))
        ) : (
          <div className="empty-state compact">
            <strong>Empty project</strong>
            <span>Create or open a `.archkit` file to populate the landscape.</span>
          </div>
        )}
      </div>
    </aside>
  );
}

function Canvas({ project }: { project: Project | null }) {
  const setActiveView = useAppStore((state) => state.setActiveView);
  const selectSystem = useAppStore((state) => state.selectSystem);

  return (
    <main className="canvas">
      <div className="canvas-header">
        <div>
          <div className="eyebrow">Main canvas</div>
          <h2>{project?.name ?? 'Untitled project'}</h2>
        </div>
        <div className="canvas-actions">
          <button type="button" className="ghost" onClick={() => setActiveView('landscape')}>
            Overview
          </button>
          <button type="button" className="ghost" onClick={() => setActiveView('system-details')}>
            Focus details
          </button>
        </div>
      </div>

      <section className="canvas-surface">
        <div className="canvas-surface__glow" />
        <div className="canvas-copy">
          <div className="eyebrow">Phase 0</div>
          <h3>Foundation shell, persistence, and navigation stubs</h3>
          <p>
            The renderer is intentionally light. The next phases will replace this placeholder canvas with
            system graphs, details, and relation editing without changing the persistence foundation.
          </p>
        </div>

        <div className="cards-grid">
          {(project?.systems ?? []).slice(0, 6).map((system) => (
            <article key={system.id} className="system-card" onDoubleClick={() => selectSystem(system.id)}>
              <span className="system-card__label">System</span>
              <h4>{system.name}</h4>
              <p>{system.description || 'No description yet.'}</p>
            </article>
          ))}
          {(!project || project.systems.length === 0) && (
            <div className="empty-state">
              <strong>Nothing to visualize yet</strong>
              <span>
                New projects start empty. Open a file with systems or insert a demo system from the sidebar.
              </span>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

function DetailsPanel() {
  const project = useAppStore((state) => state.currentProject);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const selectedRelationId = useAppStore((state) => state.selectedRelationId);
  const updateProjectName = useAppStore((state) => state.updateProjectName);
  const updateProjectDescription = useAppStore((state) => state.updateProjectDescription);

  const selectedSystem = project?.systems.find((system) => system.id === selectedSystemId) ?? null;
  const selectedRelation = project?.relations.find((relation) => relation.id === selectedRelationId) ?? null;

  return (
    <aside className="details-panel">
      <div className="list-header">
        <h2>Details</h2>
        <span className="subtle">{selectedSystem ? 'System' : selectedRelation ? 'Relation' : 'Project'}</span>
      </div>

      <section className="details-block">
        <label htmlFor="project-name">Project name</label>
        <input
          id="project-name"
          type="text"
          value={project?.name ?? ''}
          onChange={(event) => updateProjectName(event.target.value)}
          placeholder="Untitled project"
        />

        <label htmlFor="project-description">Project description</label>
        <textarea
          id="project-description"
          value={project?.description ?? ''}
          onChange={(event) => updateProjectDescription(event.target.value)}
          placeholder="Describe the architecture map, scope, or team ownership."
          rows={8}
        />
      </section>

      <section className="details-block">
        {selectedSystem ? (
          <SystemDetails system={selectedSystem} />
        ) : selectedRelation ? (
          <RelationDetails relation={selectedRelation} />
        ) : (
          <ProjectDetails project={project} />
        )}
      </section>
    </aside>
  );
}

function ProjectDetails({ project }: { project: Project | null }) {
  if (!project) {
    return null;
  }

  return (
    <>
      <h3>Project metadata</h3>
      <div className="kv-list">
        <div>
          <span>ID</span>
          <strong>{project.id}</strong>
        </div>
        <div>
          <span>Created</span>
          <strong>{new Date(project.createdAt).toLocaleString()}</strong>
        </div>
        <div>
          <span>Updated</span>
          <strong>{new Date(project.updatedAt).toLocaleString()}</strong>
        </div>
      </div>
      <p className="subtle">
        Project file format is versioned and ready for future extension without breaking the current shell.
      </p>
    </>
  );
}

function SystemDetails({ system }: { system: System }) {
  return (
    <>
      <h3>{system.name}</h3>
      <div className="kv-list">
        <div>
          <span>ID</span>
          <strong>{system.id}</strong>
        </div>
        <div>
          <span>Created</span>
          <strong>{new Date(system.createdAt).toLocaleString()}</strong>
        </div>
        <div>
          <span>Updated</span>
          <strong>{new Date(system.updatedAt).toLocaleString()}</strong>
        </div>
      </div>
      <p>{system.description || 'No system description yet.'}</p>
      <p className="subtle">
        System editing is intentionally deferred to Phase 1 and Phase 2. The shell already knows how to
        select and inspect imported systems.
      </p>
    </>
  );
}

function RelationDetails({ relation }: { relation: Relation }) {
  return (
    <>
      <h3>{relation.name}</h3>
      <div className="kv-list">
        <div>
          <span>Type</span>
          <strong>{relation.kind}</strong>
        </div>
        <div>
          <span>Source</span>
          <strong>{relation.sourceSystemId}</strong>
        </div>
        <div>
          <span>Target</span>
          <strong>{relation.targetSystemId}</strong>
        </div>
      </div>
      <p>{relation.description || 'No relation description yet.'}</p>
    </>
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
        <div className="eyebrow">Current view</div>
        <strong>{activeView === 'landscape' ? 'Landscape' : 'System Details'}</strong>
      </div>
      <div className="topbar__meta">
        <span>{project?.name ?? 'Untitled project'}</span>
        <span>{projectPath ?? 'Unsaved project'}</span>
        <span>{isDirty ? 'Unsaved changes' : 'All changes saved'}</span>
        <button type="button" className="ghost" onClick={toggleDetails}>
          {detailsCollapsed ? 'Show details' : 'Hide details'}
        </button>
      </div>
      <StatusPill />
    </header>
  );
}

export function App() {
  const project = useAppStore((state) => state.currentProject);
  const detailsCollapsed = useAppStore((state) => state.detailsCollapsed);
  const toggleDetails = useAppStore((state) => state.toggleDetails);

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
        <Canvas project={project} />
        {!detailsCollapsed && <DetailsPanel />}
      </div>
    </div>
  );
}

export default App;
