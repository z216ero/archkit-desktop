import { useMemo } from 'react';
import { getSystemIconName, type IconName } from '../shared/icon-ids';
import { Icon } from './icons';
import { useAppStore } from './store';

export function TabsBar() {
  const project = useAppStore((state) => state.currentProject);
  const tabs = useAppStore((state) => state.tabs);
  const activeTabId = useAppStore((state) => state.activeTabId);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const closeTab = useAppStore((state) => state.closeTab);
  const reorderTabs = useAppStore((state) => state.reorderTabs);

  const systems = useMemo(() => {
    const items = project?.systems ?? [];
    return new Map(items.map((system) => [system.id, { name: system.name, type: system.type }]));
  }, [project?.systems]);

  return (
    <div className="tabs-bar" role="tablist" aria-label="Навигация по вкладкам">
      {tabs.map((tab) => {
        const systemInfo = tab.type === 'system' ? systems.get(tab.systemId) : null;
        const isActive = tab.id === activeTabId;
        const title = tab.type === 'landscape' ? 'Карта' : tab.type === 'project' ? 'Аналитика' : systemInfo?.name ?? 'Система';
        const iconName: IconName =
          tab.type === 'landscape'
            ? 'landscape'
            : tab.type === 'project'
              ? 'notes'
              : systemInfo
                ? getSystemIconName(systemInfo.type)
                : 'system';
        const canClose = tabs.length > 1;

        return (
          <div
            key={tab.id}
            className={isActive ? 'workspace-tab active' : 'workspace-tab'}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('text/plain', tab.id);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
            }}
            onDrop={(event) => {
              event.preventDefault();
              const fromTabId = event.dataTransfer.getData('text/plain');
              if (fromTabId) {
                reorderTabs(fromTabId, tab.id);
              }
            }}
          >
            <button
              type="button"
              className="workspace-tab__button"
              onClick={() => setActiveTab(tab.id)}
              role="tab"
              aria-selected={isActive}
            >
              <Icon name={iconName} />
              <span>{title}</span>
            </button>
            {canClose ? (
              <button
                type="button"
                className="workspace-tab__close"
                aria-label={`Закрыть вкладку ${title}`}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  closeTab(tab.id);
                }}
                onMouseDown={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                }}
                onDragStart={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                }}
              >
                <Icon name="close" />
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
