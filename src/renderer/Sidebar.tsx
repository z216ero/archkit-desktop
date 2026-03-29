import { useAppStore } from './store';
import { TreeExplorer } from './TreeExplorer';

export function Sidebar() {
  const project = useAppStore((state) => state.currentProject);

  return (
    <aside className="sidebar">
      {project ? (
        <TreeExplorer project={project} />
      ) : (
        <div className="empty-state compact">
          <strong>Проект не загружен</strong>
          <span>Создайте новый `.archkit` или откройте существующий проект, чтобы построить дерево.</span>
        </div>
      )}
    </aside>
  );
}
