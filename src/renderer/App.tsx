import { useEffect, useRef, useState } from 'react';
import { CloseProjectDialog } from './CloseProjectDialog';
import { DetailsPanel } from './DetailsPanel';
import { GraphCanvas } from './GraphCanvas';
import { Icon } from './icons';
import { ProjectAnalysisView } from './ProjectAnalysisView';
import { SettingsDialog } from './SettingsDialog';
import { ShortcutHelpDialog } from './ShortcutHelpDialog';
import { Sidebar } from './Sidebar';
import { SystemDetailsView } from './SystemDetailsView';
import { TabsBar } from './TabsBar';
import { useAppStore } from './store';

function getFileName(filePath: string | null, fallbackName: string | undefined) {
  if (!filePath) {
    return fallbackName ?? 'Безымянный проект';
  }

  const normalized = filePath.replace(/\\/g, '/');
  return normalized.split('/').pop() ?? filePath;
}

function activateAdjacentTab(offset: number) {
  const { tabs, activeTabId, setActiveTab } = useAppStore.getState();
  if (tabs.length <= 1) {
    return;
  }

  const currentIndex = tabs.findIndex((tab) => tab.id === activeTabId);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;
  const nextIndex = (safeIndex + offset + tabs.length) % tabs.length;
  setActiveTab(tabs[nextIndex]!.id);
}

function closeActiveTab() {
  const { activeTabId, closeTab, tabs } = useAppStore.getState();
  if (tabs.length <= 1) {
    return;
  }

  closeTab(activeTabId);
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

function HeaderBar(props: { onOpenShortcuts: () => void; onOpenSettings: () => void }) {
  const project = useAppStore((state) => state.currentProject);
  const projectPath = useAppStore((state) => state.currentProjectPath);
  const isDirty = useAppStore((state) => state.isDirty);
  const openLandscapeTab = useAppStore((state) => state.openLandscapeTab);
  const newProject = useAppStore((state) => state.newProject);
  const openProject = useAppStore((state) => state.openProject);
  const saveProject = useAppStore((state) => state.saveProject);
  const [openMenu, setOpenMenu] = useState<string | null>(null);

  useEffect(() => {
    if (!openMenu) {
      return;
    }

    const handler = () => setOpenMenu(null);
    window.addEventListener('click', handler);
    return () => window.removeEventListener('click', handler);
  }, [openMenu]);

  const fileName = getFileName(projectPath, project?.name);
  const fileMenu = [
    { id: 'new', label: 'Новый проект', keys: 'Ctrl+N', action: () => newProject() },
    { id: 'open', label: 'Открыть файл', keys: 'Ctrl+O', action: () => void openProject() },
    { id: 'save', label: 'Сохранить файл', keys: 'Ctrl+S', action: () => void saveProject() },
  ];
  const tabMenu = [
    { id: 'landscape', label: 'Открыть карту', keys: 'Ctrl+Alt+L', action: () => openLandscapeTab() },
    { id: 'next', label: 'Следующая вкладка', keys: 'Ctrl+Tab', action: () => activateAdjacentTab(1) },
    { id: 'previous', label: 'Предыдущая вкладка', keys: 'Ctrl+Shift+Tab', action: () => activateAdjacentTab(-1) },
    { id: 'close', label: 'Закрыть вкладку', keys: 'Ctrl+W', action: () => closeActiveTab() },
  ];
  const helpMenu = [
    { id: 'settings', label: 'Настройки', keys: '', action: props.onOpenSettings },
    { id: 'shortcuts', label: 'Горячие клавиши', keys: 'Ctrl+K Ctrl+S', action: props.onOpenShortcuts },
  ];

  const menus = [
    { id: 'file', label: 'Файл', items: fileMenu },
    { id: 'tabs', label: 'Вкладки', items: tabMenu },
    { id: 'help', label: 'Справка', items: helpMenu },
  ];

  return (
    <header className="topbar">
      <div className="topbar__brand">
        <div className="app-logo">
          <Icon name="app-logo" label="Логотип ArchKit" />
        </div>
        <div className="topbar__brand-copy">
          <strong>ArchKit Desktop</strong>
          <span>{fileName}</span>
        </div>
      </div>

      <nav className="topbar__menu" aria-label="Главное меню">
        {menus.map((menu) => (
          <div key={menu.id} className="menu-group">
            <button
              type="button"
              className={openMenu === menu.id ? 'menu-button active' : 'menu-button'}
              onClick={(event) => {
                event.stopPropagation();
                setOpenMenu((current) => (current === menu.id ? null : menu.id));
              }}
            >
              {menu.label}
            </button>
            {openMenu === menu.id ? (
              <div className="menu-dropdown" onClick={(event) => event.stopPropagation()}>
                {menu.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="menu-item"
                    onClick={() => {
                      setOpenMenu(null);
                      item.action();
                    }}
                  >
                    <span>{item.label}</span>
                    {item.keys ? <kbd>{item.keys}</kbd> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </nav>

      <div className="topbar__meta">
        <span>{projectPath ?? 'Проект еще не сохранен'}</span>
        <span>{isDirty ? 'Есть несохраненные изменения' : 'Все изменения сохранены'}</span>
      </div>
      <StatusPill />
    </header>
  );
}

function LandscapeView() {
  const detailsCollapsed = useAppStore((state) => state.detailsCollapsed);

  return (
    <div className="landscape-layout">
      <main className="canvas">
        <div className="canvas-header">
          <div>
            <div className="eyebrow">Canvas-first editor</div>
            <h2>Визуальная карта</h2>
          </div>
          <div className="canvas-actions">
            <span className="subtle">ПКМ для быстрых действий, drag для перемещения, двойной клик для паспорта</span>
          </div>
        </div>
        <GraphCanvas />
      </main>
      {!detailsCollapsed ? <DetailsPanel /> : null}
    </div>
  );
}

function ActiveTabContent() {
  const tabs = useAppStore((state) => state.tabs);
  const activeTabId = useAppStore((state) => state.activeTabId);
  const project = useAppStore((state) => state.currentProject);
  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? null;

  if (!activeTab || activeTab.type === 'landscape') {
    return <LandscapeView />;
  }

  if (activeTab.type === 'project') {
    if (!project) {
      return <LandscapeView />;
    }

    return <ProjectAnalysisView project={project} />;
  }

  return <SystemDetailsView systemId={activeTab.systemId} />;
}

export function App() {
  const currentProject = useAppStore((state) => state.currentProject);
  const currentProjectPath = useAppStore((state) => state.currentProjectPath);
  const tabs = useAppStore((state) => state.tabs);
  const activeTabId = useAppStore((state) => state.activeTabId);
  const systemTabs = useAppStore((state) => state.systemTabs);
  const appSettings = useAppStore((state) => state.appSettings);
  const settingsDialogOpen = useAppStore((state) => state.settingsDialogOpen);
  const pendingCloseRequest = useAppStore((state) => state.pendingCloseRequest);
  const initializeApp = useAppStore((state) => state.initializeApp);
  const openSettingsDialog = useAppStore((state) => state.openSettingsDialog);
  const closeSettingsDialog = useAppStore((state) => state.closeSettingsDialog);
  const updateAppSettings = useAppStore((state) => state.updateAppSettings);
  const handleAppCloseRequest = useAppStore((state) => state.handleAppCloseRequest);
  const resolvePendingCloseRequest = useAppStore((state) => state.resolvePendingCloseRequest);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const chordRef = useRef<{ awaitingSecondKey: boolean; timerId: number | null }>({
    awaitingSecondKey: false,
    timerId: null,
  });

  useEffect(() => {
    void initializeApp();
  }, [initializeApp]);

  useEffect(() => {
    const unsubscribe = window.archkit.app.onCloseRequest((payload) => {
      void handleAppCloseRequest(payload.requestId);
    });

    return unsubscribe;
  }, [handleAppCloseRequest]);

  useEffect(() => {
    const fileName = getFileName(currentProjectPath, currentProject?.name);
    document.title = `${fileName} · ArchKit Desktop`;
  }, [currentProject?.name, currentProjectPath]);

  useEffect(() => {
    const clearChord = () => {
      if (chordRef.current.timerId !== null) {
        window.clearTimeout(chordRef.current.timerId);
      }

      chordRef.current.awaitingSecondKey = false;
      chordRef.current.timerId = null;
    };

    const startShortcutChord = () => {
      clearChord();
      chordRef.current.awaitingSecondKey = true;
      chordRef.current.timerId = window.setTimeout(clearChord, 1500);
    };

    const handler = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const withMeta = event.ctrlKey || event.metaKey;

      if (chordRef.current.awaitingSecondKey) {
        if (withMeta && key === 's') {
          event.preventDefault();
          clearChord();
          setShortcutsOpen(true);
          return;
        }

        clearChord();
      }

      if (withMeta && key === 'k') {
        event.preventDefault();
        startShortcutChord();
        return;
      }

      if (withMeta && key === 's') {
        event.preventDefault();
        void useAppStore.getState().saveProject();
        return;
      }

      if (withMeta && key === 'o') {
        event.preventDefault();
        void useAppStore.getState().openProject();
        return;
      }

      if (withMeta && key === 'n') {
        event.preventDefault();
        useAppStore.getState().newProject();
        return;
      }

      if (withMeta && key === 'w') {
        event.preventDefault();
        closeActiveTab();
        return;
      }

      if (withMeta && event.altKey && key === 'l') {
        event.preventDefault();
        useAppStore.getState().openLandscapeTab();
        return;
      }

      if (withMeta && key === 'tab') {
        event.preventDefault();
        activateAdjacentTab(event.shiftKey ? -1 : 1);
        return;
      }

      if (event.key === 'Escape') {
        setShortcutsOpen(false);
        if (settingsDialogOpen) {
          closeSettingsDialog();
        }
        if (pendingCloseRequest) {
          void resolvePendingCloseRequest('cancel', false);
        }
        const editor = useAppStore.getState();
        if (editor.connectionDraft) {
          editor.cancelConnectionDraft();
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => {
      clearChord();
      window.removeEventListener('keydown', handler);
    };
  }, [closeSettingsDialog, pendingCloseRequest, resolvePendingCloseRequest, settingsDialogOpen]);

  return (
    <div className="app-shell">
      <HeaderBar onOpenShortcuts={() => setShortcutsOpen(true)} onOpenSettings={openSettingsDialog} />
      <div className="workspace">
        <Sidebar />
        <section className="workspace-main">
          <TabsBar />
          <div className="workspace-content">
            <ActiveTabContent />
          </div>
        </section>
      </div>
      {shortcutsOpen ? <ShortcutHelpDialog onClose={() => setShortcutsOpen(false)} /> : null}
      {settingsDialogOpen ? (
        <SettingsDialog
          autoOpenLastProject={appSettings.autoOpenLastProject}
          closeUnsavedBehavior={appSettings.closeUnsavedBehavior}
          onClose={closeSettingsDialog}
          onToggleAutoOpen={(value) => updateAppSettings({ autoOpenLastProject: value })}
          onChangeCloseBehavior={(value) => updateAppSettings({ closeUnsavedBehavior: value })}
        />
      ) : null}
      {pendingCloseRequest ? (
        <CloseProjectDialog
          onCancel={() => void resolvePendingCloseRequest('cancel', false)}
          onConfirm={(action, rememberChoice) => void resolvePendingCloseRequest(action, rememberChoice)}
        />
      ) : null}
    </div>
  );
}

export default App;
