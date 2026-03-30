import { useAppStore } from './store';
import { TreeExplorer } from './TreeExplorer';

export function Sidebar() {
  const project = useAppStore((state) => state.currentProject);
  const openProjectWorkspaceTab = useAppStore((state) => state.openProjectWorkspaceTab);

  return (
    <aside className="sidebar">
      {project ? (
        <>
          <div className="action-row action-row-wrap">
            <button type="button" className="primary" onClick={openProjectWorkspaceTab}>
              Аналитика проекта
            </button>
          </div>
          <TreeExplorer project={project} />
        </>
      ) : (
        <div className="empty-state compact">
          <strong>Проект не загружен</strong>
          <span>Создайте новый `.archkit` или откройте существующий проект, чтобы построить дерево.</span>
        </div>
      )}
    </aside>
  );
}
