import { create } from 'zustand';
import type {
  ApiEndpoint,
  BusinessProcess,
  BackendInfo,
  ConfigEntry,
  DatabaseInfo,
  IntegrationInfo,
  JobInfo,
  Note,
  ProcessBlock,
  ProcessLink,
  Project,
  RelationDirection,
  RelationType,
  StoredProcedureInfo,
  System,
  SystemCriticality,
  SystemDoc,
  SystemStatus,
  SystemType,
} from '../shared/domain';
import type { ApplicationCommand, ApplicationCommandHost, ApplicationStatePatch, CommandResult } from '../shared/application-command';
import { createApplicationCommandDispatcher } from '../shared/application-dispatcher';
import { createEmptyProject } from '../shared/factory';
import {
  closeTab as closeWorkspaceTab,
  createLandscapeTab,
  createSystemTab,
  findSystemTab,
  findTabById,
  getDefaultTabs,
  LANDSCAPE_TAB_ID,
  reorderTabs as reorderWorkspaceTabs,
  openTab,
  type Tab,
  type SystemDetailsTab,
} from './tab-state';
import type { ConnectionDraftState } from './editor-state';
import type { CanvasHandleId } from './graph-utils';
import {
  loadAppSettings,
  mergeAppSettings,
  saveAppSettings,
  type AppSettings,
} from './app-settings';
import { loadProjectUiSession, saveProjectUiSession } from './ui-session';

export type { SystemDetailsTab } from './tab-state';

type AppStatus =
  | { kind: 'idle'; message: string }
  | { kind: 'ready'; message: string }
  | { kind: 'loading'; message: string }
  | { kind: 'saving'; message: string }
  | { kind: 'error'; message: string };

type PendingCloseRequest = {
  requestId: string;
};

interface AppState {
  currentProject: Project | null;
  currentProjectPath: string | null;
  selectedSystemId: string | null;
  selectedSystemIds: string[];
  selectedRelationId: string | null;
  connectionDraft: ConnectionDraftState | null;
  tabs: Tab[];
  activeTabId: string;
  systemTabs: Record<string, SystemDetailsTab>;
  systemEntityFocus: Record<string, Partial<Record<SystemDetailsTab, string>>>;
  sidebarCollapsed: boolean;
  detailsCollapsed: boolean;
  status: AppStatus;
  isDirty: boolean;
  appSettings: AppSettings;
  settingsDialogOpen: boolean;
  appInitialized: boolean;
  pendingCloseRequest: PendingCloseRequest | null;
  initializeApp: () => Promise<void>;
  newProject: () => void;
  openProject: () => Promise<void>;
  loadProject: (filePath: string) => Promise<void>;
  saveProject: () => Promise<boolean>;
  openSettingsDialog: () => void;
  closeSettingsDialog: () => void;
  updateAppSettings: (patch: Partial<AppSettings>) => void;
  handleAppCloseRequest: (requestId: string) => Promise<void>;
  resolvePendingCloseRequest: (action: 'save' | 'discard' | 'cancel', rememberChoice: boolean) => Promise<void>;
  openLandscapeTab: () => void;
  openProjectWorkspaceTab: () => void;
  openSystemTab: (systemId: string, tab?: SystemDetailsTab) => void;
  closeTab: (tabId: string) => void;
  reorderTabs: (fromTabId: string, toTabId: string) => void;
  setActiveTab: (tabId: string) => void;
  goToLandscape: () => void;
  setActiveSystemTab: (tab: SystemDetailsTab) => void;
  focusSystemEntity: (systemId: string, tab: SystemDetailsTab, entityId: string) => void;
  consumeSystemEntityFocus: (systemId: string, tab: SystemDetailsTab) => string | null;
  selectSystem: (systemId: string | null, options?: { additive?: boolean; toggle?: boolean }) => void;
  openSystemDetails: (systemId?: string | null, tab?: SystemDetailsTab) => void;
  selectRelation: (relationId: string | null) => void;
  beginConnectionFromSelection: (systemId?: string | null, sourceHandleId?: CanvasHandleId | null) => void;
  cancelConnectionDraft: () => void;
  completeConnectionDraft: (targetSystemId: string, targetHandleId?: CanvasHandleId | null) => void;
  createSystem: (input?: {
    name?: string;
    description?: string;
    type?: SystemType;
    tags?: string[];
    position?: { x: number; y: number };
  }) => void;
  editSystem: (
    systemId: string,
    patch: {
      name?: string;
      description?: string;
      type?: SystemType;
      tags?: string[];
      position?: { x: number; y: number };
      owners?: string[];
      environments?: string[];
      repository?: Partial<System['repository']>;
      runtime?: Partial<System['runtime']>;
      deployment?: Partial<System['deployment']>;
      criticality?: SystemCriticality;
      status?: SystemStatus;
      lastUpdatedAt?: string;
    },
  ) => void;
  updateSystemBackendInfo: (systemId: string, patch: Partial<BackendInfo>) => void;
  removeSystem: (systemId: string) => void;
  createRelation: (
    input?: {
      name?: string;
      sourceSystemId?: string;
      targetSystemId?: string;
      sourceHandleId?: string;
      targetHandleId?: string;
      type?: RelationType;
      direction?: RelationDirection;
      description?: string;
    },
  ) => void;
  editRelation: (
    relationId: string,
    patch: {
      name?: string;
      description?: string;
      type?: RelationType;
      direction?: RelationDirection;
      sourceSystemId?: string;
      targetSystemId?: string;
    },
  ) => void;
  removeRelation: (relationId: string) => void;
  createSystemDoc: (systemId: string) => Promise<string | null>;
  editSystemDoc: (systemId: string, docId: string, patch: Partial<Omit<SystemDoc, 'id' | 'createdAt' | 'updatedAt'>>) => void;
  removeSystemDoc: (systemId: string, docId: string) => void;
  createApiEndpoint: (systemId: string) => Promise<string | null>;
  editApiEndpoint: (
    systemId: string,
    endpointId: string,
    patch: Partial<Omit<ApiEndpoint, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => void;
  removeApiEndpoint: (systemId: string, endpointId: string) => void;
  createDatabase: (systemId: string) => Promise<string | null>;
  editDatabase: (
    systemId: string,
    databaseId: string,
    patch: Partial<Omit<DatabaseInfo, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => void;
  removeDatabase: (systemId: string, databaseId: string) => void;
  createProcedure: (systemId: string) => Promise<string | null>;
  editProcedure: (
    systemId: string,
    procedureId: string,
    patch: Partial<Omit<StoredProcedureInfo, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => void;
  removeProcedure: (systemId: string, procedureId: string) => void;
  createJob: (systemId: string) => Promise<string | null>;
  editJob: (systemId: string, jobId: string, patch: Partial<Omit<JobInfo, 'id' | 'createdAt' | 'updatedAt'>>) => void;
  removeJob: (systemId: string, jobId: string) => void;
  createConfigEntry: (systemId: string) => Promise<string | null>;
  editConfigEntry: (
    systemId: string,
    configId: string,
    patch: Partial<Omit<ConfigEntry, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => void;
  removeConfigEntry: (systemId: string, configId: string) => void;
  createIntegration: (systemId: string) => Promise<string | null>;
  editIntegration: (
    systemId: string,
    integrationId: string,
    patch: Partial<Omit<IntegrationInfo, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => void;
  removeIntegration: (systemId: string, integrationId: string) => void;
  createSystemNote: (systemId: string) => Promise<string | null>;
  editSystemNote: (
    systemId: string,
    noteId: string,
    patch: Partial<Omit<Note, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => void;
  removeSystemNote: (systemId: string, noteId: string) => void;
  createProjectNote: () => Promise<string | null>;
  editProjectNote: (noteId: string, patch: Partial<Omit<Note, 'id' | 'createdAt' | 'updatedAt'>>) => void;
  removeProjectNote: (noteId: string) => void;
  createBusinessProcess: () => Promise<string | null>;
  editBusinessProcess: (
    processId: string,
    patch: Partial<Omit<BusinessProcess, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => void;
  removeBusinessProcess: (processId: string) => void;
  createProcessNote: (processId: string) => Promise<string | null>;
  editProcessNote: (
    processId: string,
    noteId: string,
    patch: Partial<Omit<Note, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => void;
  removeProcessNote: (processId: string, noteId: string) => void;
  createProcessBlock: (
    processId: string,
    input?: Partial<Omit<ProcessBlock, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => Promise<string | null>;
  editProcessBlock: (
    processId: string,
    blockId: string,
    patch: Partial<Omit<ProcessBlock, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => void;
  removeProcessBlock: (processId: string, blockId: string) => void;
  createProcessLink: (
    processId: string,
    input: Omit<ProcessLink, 'id' | 'createdAt' | 'updatedAt'>,
  ) => Promise<string | null>;
  editProcessLink: (
    processId: string,
    linkId: string,
    patch: Partial<Omit<ProcessLink, 'id' | 'createdAt' | 'updatedAt'>>,
  ) => void;
  removeProcessLink: (processId: string, linkId: string) => void;
  toggleSidebar: () => void;
  toggleDetails: () => void;
  updateProjectName: (name: string) => void;
  updateProjectDescription: (description: string) => void;
  seedDemoSystem: () => void;
}

function getRuntime() {
  if (!window.archkit) {
    throw new Error('API preload ArchKit недоступен.');
  }

  return window.archkit;
}

function persistAppSettings(
  set: (partial: Partial<AppState> | ((state: AppState) => Partial<AppState>)) => void,
  patch: Partial<AppSettings>,
) {
  set((state) => {
    const nextSettings = mergeAppSettings(state.appSettings, patch);
    saveAppSettings(nextSettings);
    return { appSettings: nextSettings };
  });
}

function getDefaultSystemPosition(project: Project) {
  const index = project.systems.length;
  const column = index % 3;
  const row = Math.floor(index / 3);

  return {
    x: 120 + column * 320,
    y: 120 + row * 220,
  };
}

function getDefaultRelationEndpoints(project: Project, selectedSystemId: string | null) {
  if (selectedSystemId) {
    const target = project.systems.find((system) => system.id !== selectedSystemId);

    if (target) {
      return {
        sourceSystemId: selectedSystemId,
        targetSystemId: target.id,
      };
    }
  }

  return {
    sourceSystemId: project.systems[0]?.id ?? '',
    targetSystemId: project.systems[1]?.id ?? project.systems[0]?.id ?? '',
  };
}

function setLoadedProject(project: Project, filePath: string | null) {
  return {
    currentProject: project,
    currentProjectPath: filePath,
    selectedSystemId: project.systems[0]?.id ?? null,
    selectedSystemIds: project.systems[0]?.id ? [project.systems[0].id] : [],
    selectedRelationId: project.relations[0]?.id ?? null,
    connectionDraft: null,
    tabs: getDefaultTabs(),
    activeTabId: LANDSCAPE_TAB_ID,
    systemTabs: {},
    systemEntityFocus: {},
    status: {
      kind: 'ready',
      message: filePath ? `Загружен файл ${filePath}` : 'Проект готов',
    } as AppStatus,
    isDirty: false,
  };
}

function pruneSystemTabs(systemTabs: Record<string, SystemDetailsTab>, removedSystemId: string) {
  const next = { ...systemTabs };
  delete next[removedSystemId];
  return next;
}

function createConnectionDraft(sourceSystemId: string, sourceSystemName: string, sourceHandleId: CanvasHandleId): ConnectionDraftState {
  return {
    sourceSystemId,
    sourceSystemName,
    sourceHandleId,
    phase: 'choose-target',
  };
}

function syncStateWithActiveTab(partial: Partial<AppState>, project: Project | null) {
  const tabs = partial.tabs ?? getDefaultTabs();
  const activeTabId = partial.activeTabId ?? LANDSCAPE_TAB_ID;
  const activeTab = findTabById(tabs, activeTabId);

  if (!activeTab) {
    return {
      ...partial,
      tabs: getDefaultTabs(),
      activeTabId: LANDSCAPE_TAB_ID,
    };
  }

  if (activeTab.type !== 'system') {
    return partial;
  }

  const systemExists = project?.systems.some((system) => system.id === activeTab.systemId) ?? false;
  if (!systemExists) {
    const nextTabsState = closeWorkspaceTab(tabs, activeTabId, activeTab.id);
    return {
      ...partial,
      ...nextTabsState,
    };
  }

  return {
    ...partial,
    selectedSystemId: activeTab.systemId,
    selectedSystemIds: [activeTab.systemId],
    selectedRelationId: null,
  };
}

function applyCommandState(
  get: () => AppState,
  set: (partial: Partial<AppState> | ((state: AppState) => Partial<AppState>)) => void,
  patch: ApplicationStatePatch,
) {
  const nextProject = patch.currentProject ?? get().currentProject;
  const selectionChanged = typeof patch.selectedSystemId !== 'undefined' || typeof patch.selectedRelationId !== 'undefined';
  const nextConnectionDraft = selectionChanged ? null : get().connectionDraft;
  const nextSelectedSystemIds = typeof patch.selectedSystemId !== 'undefined'
    ? (patch.selectedSystemId ? [patch.selectedSystemId] : [])
    : get().selectedSystemIds;
  set(
    syncStateWithActiveTab(
      {
        tabs: get().tabs,
        activeTabId: get().activeTabId,
        selectedSystemId: get().selectedSystemId,
        selectedSystemIds: nextSelectedSystemIds,
        selectedRelationId: get().selectedRelationId,
        connectionDraft: nextConnectionDraft,
        ...(patch as Partial<AppState>),
      },
      nextProject,
    ),
  );
}

function persistCurrentUiSession(get: () => AppState, filePathOverride?: string | null) {
  const filePath = filePathOverride ?? get().currentProjectPath;
  const projectId = get().currentProject?.id;
  if (!filePath) {
    return;
  }
  if (!projectId) {
    return;
  }

  saveProjectUiSession(filePath, projectId, {
    tabs: get().tabs,
    activeTabId: get().activeTabId,
    systemTabs: get().systemTabs,
  });
}

function createCommandHost(
  get: () => AppState,
  set: (partial: Partial<AppState> | ((state: AppState) => Partial<AppState>)) => void,
): ApplicationCommandHost {
  return {
    getState: () => ({
      currentProject: get().currentProject,
      currentProjectPath: get().currentProjectPath,
      selectedSystemId: get().selectedSystemId,
      selectedRelationId: get().selectedRelationId,
      tabs: get().tabs,
      activeTabId: get().activeTabId,
      systemTabs: get().systemTabs,
      isDirty: get().isDirty,
    }),
    applyState: (patch) => applyCommandState(get, set, patch),
    loadProject: async (filePath) => {
      const runtime = getRuntime();
      return runtime.project.load(filePath);
    },
    saveProject: async (project, filePath) => {
      const runtime = getRuntime();
      await runtime.project.save(project, filePath);
    },
  };
}

async function saveCurrentProject(
  get: () => AppState,
  set: (partial: Partial<AppState> | ((state: AppState) => Partial<AppState>)) => void,
) {
  const runtime = getRuntime();
  const { currentProject, currentProjectPath } = get();

  if (!currentProject) {
    set({ status: { kind: 'error', message: 'Нечего сохранять: проект отсутствует.' } });
    return false;
  }

  let filePath = currentProjectPath;

  if (!filePath) {
    const result = await runtime.dialogs.saveProject();
    if (result.canceled || !result.filePath) {
      return false;
    }

    filePath = result.filePath;
  }

  const commandResult = await executeApplicationCommand(get, set, { type: 'saveProject', payload: { filePath } }, {
    pendingStatus: { kind: 'saving', message: 'Сохранение проекта...' },
    fallbackSuccessMessage: `Сохранено в ${filePath}`,
    onSuccess: () => {
      persistCurrentUiSession(get, filePath);
      persistAppSettings(set, { lastProjectPath: filePath });
    },
    onFailure: async (result) => {
      await runtime.diagnostics.showError(result.message ?? 'Не удалось сохранить проект.');
    },
  });

  return commandResult.success;
}

function getCommandStatus(result: CommandResult, fallbackSuccessMessage: string): AppStatus | null {
  if (result.success) {
    return {
      kind: 'ready',
      message: result.message ?? fallbackSuccessMessage,
    };
  }

  return result.message
    ? {
        kind: 'error',
        message: result.message,
      }
    : null;
}

function getCreatedEntityId(result: Extract<CommandResult, { success: true }>) {
  return (result.data as { id?: string } | undefined)?.id ?? null;
}

async function executeApplicationCommand(
  get: () => AppState,
  set: (partial: Partial<AppState> | ((state: AppState) => Partial<AppState>)) => void,
  command: ApplicationCommand,
  options?: {
    pendingStatus?: AppStatus;
    fallbackSuccessMessage?: string;
    onSuccess?: (result: Extract<CommandResult, { success: true }>) => void;
    onFailure?: (result: Extract<CommandResult, { success: false }>) => Promise<void> | void;
  },
) {
  if (options?.pendingStatus) {
    set({ status: options.pendingStatus });
  }

  const dispatcher = createApplicationCommandDispatcher(createCommandHost(get, set));
  const result = await dispatcher.execute(command);
  const status = getCommandStatus(result, options?.fallbackSuccessMessage ?? 'Команда выполнена.');

  if (status) {
    set({ status });
  }

  if (result.success) {
    options?.onSuccess?.(result);
    return result;
  }

  await options?.onFailure?.(result);
  return result;
}

const initialAppSettings = loadAppSettings();

export const useAppStore = create<AppState>((set, get) => ({
  currentProject: createEmptyProject(),
  currentProjectPath: null,
  selectedSystemId: null,
  selectedSystemIds: [],
  selectedRelationId: null,
  connectionDraft: null,
  tabs: getDefaultTabs(),
  activeTabId: LANDSCAPE_TAB_ID,
  systemTabs: {},
  systemEntityFocus: {},
  sidebarCollapsed: false,
  detailsCollapsed: false,
  status: { kind: 'idle', message: 'Каркас приложения готов' },
  isDirty: false,
  appSettings: initialAppSettings,
  settingsDialogOpen: false,
  appInitialized: false,
  pendingCloseRequest: null,
  initializeApp: async () => {
    if (get().appInitialized) {
      return;
    }

    set({ appInitialized: true });

    const { autoOpenLastProject, lastProjectPath } = get().appSettings;
    if (autoOpenLastProject && lastProjectPath) {
      await get().loadProject(lastProjectPath);
    }
  },
  newProject: () => {
    void executeApplicationCommand(get, set, { type: 'createProject', payload: {} }, {
      fallbackSuccessMessage: 'Создан новый пустой проект.',
    });
  },
  openProject: async () => {
    const { dialogs } = getRuntime();
    const result = await dialogs.openProject();

    if (!result.canceled && result.filePath) {
      await get().loadProject(result.filePath);
    }
  },
  loadProject: async (filePath: string) => {
    const runtime = getRuntime();
    await executeApplicationCommand(get, set, { type: 'openProject', payload: { filePath } }, {
      pendingStatus: { kind: 'loading', message: 'Загрузка файла проекта...' },
      fallbackSuccessMessage: `Загружен файл ${filePath}`,
      onSuccess: () => {
        const project = get().currentProject;
        if (!project) {
          return;
        }

        const restoredSession = loadProjectUiSession(filePath, project);
        set(
          syncStateWithActiveTab(
            {
              ...restoredSession,
            },
            project,
          ),
        );
        persistCurrentUiSession(get, filePath);
        persistAppSettings(set, { lastProjectPath: filePath });
      },
      onFailure: async (commandResult) => {
        await runtime.diagnostics.showError(commandResult.message ?? 'Не удалось загрузить файл проекта.');
      },
    });
  },
  saveProject: async () => saveCurrentProject(get, set),
  openSettingsDialog: () => {
    set({ settingsDialogOpen: true });
  },
  closeSettingsDialog: () => {
    set({ settingsDialogOpen: false });
  },
  updateAppSettings: (patch) => {
    persistAppSettings(set, patch);
  },
  handleAppCloseRequest: async (requestId) => {
    const runtime = getRuntime();
    const { isDirty, appSettings } = get();

    if (!isDirty) {
      await runtime.app.respondToCloseRequest({ requestId, allowClose: true });
      return;
    }

    if (appSettings.closeUnsavedBehavior === 'save') {
      const saved = await saveCurrentProject(get, set);
      await runtime.app.respondToCloseRequest({ requestId, allowClose: saved });
      return;
    }

    if (appSettings.closeUnsavedBehavior === 'discard') {
      await runtime.app.respondToCloseRequest({ requestId, allowClose: true });
      return;
    }

    set({ pendingCloseRequest: { requestId } });
  },
  resolvePendingCloseRequest: async (action, rememberChoice) => {
    const runtime = getRuntime();
    const pendingCloseRequest = get().pendingCloseRequest;

    if (!pendingCloseRequest) {
      return;
    }

    let allowClose = false;

    if (action === 'save') {
      allowClose = await saveCurrentProject(get, set);
      if (allowClose && rememberChoice) {
        persistAppSettings(set, { closeUnsavedBehavior: 'save' });
      }
    } else if (action === 'discard') {
      allowClose = true;
      if (rememberChoice) {
        persistAppSettings(set, { closeUnsavedBehavior: 'discard' });
      }
    }

    set({ pendingCloseRequest: null });
    await runtime.app.respondToCloseRequest({
      requestId: pendingCloseRequest.requestId,
      allowClose,
    });
  },
  openLandscapeTab: () => {
    void executeApplicationCommand(get, set, { type: 'openLandscapeTab', payload: {} }, {
      fallbackSuccessMessage: 'Карта открыта.',
      onSuccess: () => {
        persistCurrentUiSession(get);
      },
    });
  },
  openProjectWorkspaceTab: () => {
    void executeApplicationCommand(get, set, { type: 'openProjectWorkspaceTab', payload: {} }, {
      fallbackSuccessMessage: 'Рабочее пространство аналитики открыто.',
      onSuccess: () => {
        persistCurrentUiSession(get);
      },
    });
  },
  openSystemTab: (systemId, tab) => {
    void executeApplicationCommand(get, set, { type: 'openSystemTab', payload: { systemId, tab } }, {
      fallbackSuccessMessage: 'Вкладка системы открыта.',
      onSuccess: () => {
        persistCurrentUiSession(get);
      },
    });
  },
  closeTab: (tabId) => {
    void executeApplicationCommand(get, set, { type: 'closeTab', payload: { tabId } }, {
      fallbackSuccessMessage: 'Вкладка закрыта.',
      onSuccess: () => {
        persistCurrentUiSession(get);
      },
    });
  },
  reorderTabs: (fromTabId, toTabId) => {
    const nextTabsState = reorderWorkspaceTabs(get().tabs, get().activeTabId, fromTabId, toTabId);
    set(nextTabsState);
    persistCurrentUiSession(get);
  },
  setActiveTab: (tabId) => {
    void executeApplicationCommand(get, set, { type: 'setActiveTab', payload: { tabId } }, {
      fallbackSuccessMessage: 'Активная вкладка изменена.',
      onSuccess: () => {
        persistCurrentUiSession(get);
      },
    });
  },
  goToLandscape: () => {
    get().openLandscapeTab();
  },
  setActiveSystemTab: (tab) => {
    const activeTab = findTabById(get().tabs, get().activeTabId);
    if (!activeTab || activeTab.type !== 'system') {
      return;
    }

    set({
      systemTabs: {
        ...get().systemTabs,
        [activeTab.systemId]: tab,
      },
    });
    persistCurrentUiSession(get);
  },
  focusSystemEntity: (systemId, tab, entityId) => {
    set((state) => ({
      systemEntityFocus: {
        ...state.systemEntityFocus,
        [systemId]: {
          ...(state.systemEntityFocus[systemId] ?? {}),
          [tab]: entityId,
        },
      },
    }));
  },
  consumeSystemEntityFocus: (systemId, tab) => {
    const focus = get().systemEntityFocus[systemId]?.[tab] ?? null;
    if (!focus) {
      return null;
    }

    set((state) => {
      const nextSystemFocus = { ...(state.systemEntityFocus[systemId] ?? {}) };
      delete nextSystemFocus[tab];

      const nextFocus = { ...state.systemEntityFocus };
      if (Object.keys(nextSystemFocus).length === 0) {
        delete nextFocus[systemId];
      } else {
        nextFocus[systemId] = nextSystemFocus;
      }

      return { systemEntityFocus: nextFocus };
    });

    return focus;
  },
  selectSystem: (systemId, options) => {
    if (systemId === null) {
      set({
        selectedSystemId: null,
        selectedSystemIds: [],
        selectedRelationId: null,
        connectionDraft: null,
      });
      return;
    }

    const currentSelection = get().selectedSystemIds;

    if (options?.toggle) {
      const exists = currentSelection.includes(systemId);
      const nextSelection = exists ? currentSelection.filter((id) => id !== systemId) : [...currentSelection, systemId];

      set({
        selectedSystemId: nextSelection[0] ?? null,
        selectedSystemIds: nextSelection,
        selectedRelationId: null,
        connectionDraft: null,
      });
      return;
    }

    if (options?.additive) {
      const nextSelection = currentSelection.includes(systemId) ? currentSelection : [...currentSelection, systemId];
      set({
        selectedSystemId: nextSelection[0] ?? null,
        selectedSystemIds: nextSelection,
        selectedRelationId: null,
        connectionDraft: null,
      });
      return;
    }

    set({
      selectedSystemId: systemId,
      selectedSystemIds: [systemId],
      selectedRelationId: null,
      connectionDraft: null,
    });
  },
  openSystemDetails: (systemId, tab) => {
    const resolvedSystemId = systemId ?? get().selectedSystemId;
    if (!resolvedSystemId) {
      set({
        status: { kind: 'error', message: 'Сначала выберите систему для просмотра деталей.' },
      });
      return;
    }

    get().openSystemTab(resolvedSystemId, tab);
  },
  selectRelation: (relationId) => {
    set({
      selectedRelationId: relationId,
      selectedSystemId: null,
      selectedSystemIds: [],
      connectionDraft: null,
    });
  },
  beginConnectionFromSelection: (systemId, sourceHandleId) => {
    const project = get().currentProject;
    if (!project) {
      return;
    }

    const sourceId = systemId ?? get().selectedSystemId ?? project.systems[0]?.id ?? null;
    if (!sourceId) {
      set({ status: { kind: 'error', message: 'Выберите систему, чтобы начать создание связи.' } });
      return;
    }

    const sourceSystem = project.systems.find((system) => system.id === sourceId);
    if (!sourceSystem) {
      set({ status: { kind: 'error', message: 'Система-источник не найдена.' } });
      return;
    }

    set({
      connectionDraft: createConnectionDraft(sourceSystem.id, sourceSystem.name, sourceHandleId ?? 'top'),
      selectedSystemId: sourceSystem.id,
      selectedSystemIds: [sourceSystem.id],
      selectedRelationId: null,
      tabs: openTab(get().tabs, createLandscapeTab()).tabs,
      activeTabId: LANDSCAPE_TAB_ID,
    });
  },
  cancelConnectionDraft: () => {
    set({
      connectionDraft: null,
    });
  },
  completeConnectionDraft: (targetSystemId, targetHandleId) => {
    const project = get().currentProject;
    const draft = get().connectionDraft;

    if (!project || !draft) {
      return;
    }

    if (draft.sourceSystemId === targetSystemId) {
      set({ status: { kind: 'error', message: 'Нельзя создавать связь на ту же самую систему.' } });
      return;
    }

    void executeApplicationCommand(get, set, {
      type: 'createRelation',
      payload: {
        sourceSystemId: draft.sourceSystemId,
        targetSystemId,
        sourceHandleId: draft.sourceHandleId,
        targetHandleId: targetHandleId ?? 'top',
      },
    }, {
      fallbackSuccessMessage: 'Связь создана.',
      onSuccess: () => {
        set({
          connectionDraft: null,
        });
      },
    });
  },
  createSystem: (input) => {
    void executeApplicationCommand(get, set, { type: 'createSystem', payload: input ?? {} }, {
      fallbackSuccessMessage: 'Добавлена новая система.',
    });
  },
  editSystem: (systemId, patch) => {
    void executeApplicationCommand(get, set, { type: 'updateSystem', payload: { systemId, changes: patch } }, {
      fallbackSuccessMessage: 'Система обновлена.',
    });
  },
  updateSystemBackendInfo: (systemId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateSystem',
      payload: {
        systemId,
        changes: {
          backendInfo: patch,
        },
      },
    }, {
      fallbackSuccessMessage: 'Backend info обновлён.',
    });
  },
  removeSystem: (systemId) => {
    void executeApplicationCommand(get, set, { type: 'deleteSystem', payload: { systemId } }, {
      fallbackSuccessMessage: 'Система удалена.',
    });
  },
  createRelation: (input) => {
    void executeApplicationCommand(get, set, { type: 'createRelation', payload: input ?? {} }, {
      fallbackSuccessMessage: 'Добавлена новая связь.',
    });
  },
  editRelation: (relationId, patch) => {
    void executeApplicationCommand(get, set, { type: 'updateRelation', payload: { relationId, changes: patch } }, {
      fallbackSuccessMessage: 'Связь обновлена.',
    });
  },
  removeRelation: (relationId) => {
    void executeApplicationCommand(get, set, { type: 'deleteRelation', payload: { relationId } }, {
      fallbackSuccessMessage: 'Связь удалена.',
    });
  },
  createSystemDoc: async (systemId) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addSystemDoc',
      payload: { systemId },
    }, {
      fallbackSuccessMessage: 'Документ добавлен',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editSystemDoc: (systemId, docId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateSystemDoc',
      payload: { systemId, docId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Документ обновлён',
    });
  },
  removeSystemDoc: (systemId, docId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteSystemDoc',
      payload: { systemId, docId },
    }, {
      fallbackSuccessMessage: 'Документ удалён',
    });
  },
  createApiEndpoint: async (systemId) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addApiEndpoint',
      payload: { systemId },
    }, {
      fallbackSuccessMessage: 'Endpoint добавлен',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editApiEndpoint: (systemId, endpointId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateApiEndpoint',
      payload: { systemId, endpointId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Endpoint обновлён',
    });
  },
  removeApiEndpoint: (systemId, endpointId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteApiEndpoint',
      payload: { systemId, endpointId },
    }, {
      fallbackSuccessMessage: 'Endpoint удалён',
    });
  },
  createDatabase: async (systemId) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addDatabase',
      payload: { systemId },
    }, {
      fallbackSuccessMessage: 'База данных добавлена',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editDatabase: (systemId, databaseId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateDatabase',
      payload: { systemId, databaseId, changes: patch },
    }, {
      fallbackSuccessMessage: 'База данных обновлена',
    });
  },
  removeDatabase: (systemId, databaseId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteDatabase',
      payload: { systemId, databaseId },
    }, {
      fallbackSuccessMessage: 'База данных удалена',
    });
  },
  createProcedure: async (systemId) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addProcedure',
      payload: { systemId },
    }, {
      fallbackSuccessMessage: 'Процедура добавлена',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editProcedure: (systemId, procedureId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateProcedure',
      payload: { systemId, procedureId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Процедура обновлена',
    });
  },
  removeProcedure: (systemId, procedureId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteProcedure',
      payload: { systemId, procedureId },
    }, {
      fallbackSuccessMessage: 'Процедура удалена',
    });
  },
  createJob: async (systemId) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addJob',
      payload: { systemId },
    }, {
      fallbackSuccessMessage: 'Job добавлена',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editJob: (systemId, jobId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateJob',
      payload: { systemId, jobId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Job обновлена',
    });
  },
  removeJob: (systemId, jobId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteJob',
      payload: { systemId, jobId },
    }, {
      fallbackSuccessMessage: 'Job удалена',
    });
  },
  createConfigEntry: async (systemId) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addConfigEntry',
      payload: { systemId },
    }, {
      fallbackSuccessMessage: 'Конфиг добавлен',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editConfigEntry: (systemId, configId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateConfigEntry',
      payload: { systemId, configId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Конфиг обновлён',
    });
  },
  removeConfigEntry: (systemId, configId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteConfigEntry',
      payload: { systemId, configId },
    }, {
      fallbackSuccessMessage: 'Конфиг удалён',
    });
  },
  createIntegration: async (systemId) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addIntegration',
      payload: { systemId },
    }, {
      fallbackSuccessMessage: 'Интеграция добавлена',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editIntegration: (systemId, integrationId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateIntegration',
      payload: { systemId, integrationId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Интеграция обновлена',
    });
  },
  removeIntegration: (systemId, integrationId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteIntegration',
      payload: { systemId, integrationId },
    }, {
      fallbackSuccessMessage: 'Интеграция удалена',
    });
  },
  createSystemNote: async (systemId) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addSystemNote',
      payload: { systemId },
    }, {
      fallbackSuccessMessage: 'Заметка добавлена',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editSystemNote: (systemId, noteId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateSystemNote',
      payload: { systemId, noteId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Заметка обновлена',
    });
  },
  removeSystemNote: (systemId, noteId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteSystemNote',
      payload: { systemId, noteId },
    }, {
      fallbackSuccessMessage: 'Заметка удалена',
    });
  },
  createProjectNote: async () => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addProjectNote',
      payload: {},
    }, {
      fallbackSuccessMessage: 'Проектная заметка добавлена',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editProjectNote: (noteId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateProjectNote',
      payload: { noteId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Проектная заметка обновлена',
    });
  },
  removeProjectNote: (noteId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteProjectNote',
      payload: { noteId },
    }, {
      fallbackSuccessMessage: 'Проектная заметка удалена',
    });
  },
  createBusinessProcess: async () => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addBusinessProcess',
      payload: {},
    }, {
      fallbackSuccessMessage: 'Процесс добавлен',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editBusinessProcess: (processId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateBusinessProcess',
      payload: { processId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Процесс обновлён',
    });
  },
  removeBusinessProcess: (processId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteBusinessProcess',
      payload: { processId },
    }, {
      fallbackSuccessMessage: 'Процесс удалён',
    });
  },
  createProcessNote: async (processId) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addProcessNote',
      payload: { processId },
    }, {
      fallbackSuccessMessage: 'РЗР°РјРµС‚РєР° РїСЂРѕС†РµСЃСЃР° РґРѕР±Р°РІР»РµРЅР°',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editProcessNote: (processId, noteId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateProcessNote',
      payload: { processId, noteId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Р—Р°РјРµС‚РєР° РїСЂРѕС†РµСЃСЃР° РѕР±РЅРѕРІР»РµРЅР°',
    });
  },
  removeProcessNote: (processId, noteId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteProcessNote',
      payload: { processId, noteId },
    }, {
      fallbackSuccessMessage: 'Р—Р°РјРµС‚РєР° РїСЂРѕС†РµСЃСЃР° СѓРґР°Р»РµРЅР°',
    });
  },
  createProcessBlock: async (processId, input) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addProcessBlock',
      payload: { processId, ...(input ?? {}) },
    }, {
      fallbackSuccessMessage: 'Блок процесса добавлен',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editProcessBlock: (processId, blockId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateProcessBlock',
      payload: { processId, blockId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Блок процесса обновлён',
    });
  },
  removeProcessBlock: (processId, blockId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteProcessBlock',
      payload: { processId, blockId },
    }, {
      fallbackSuccessMessage: 'Блок процесса удалён',
    });
  },
  createProcessLink: async (processId, input) => {
    const result = await executeApplicationCommand(get, set, {
      type: 'addProcessLink',
      payload: { processId, ...input },
    }, {
      fallbackSuccessMessage: 'Связь процесса добавлена',
    });
    return result.success ? getCreatedEntityId(result) : null;
  },
  editProcessLink: (processId, linkId, patch) => {
    void executeApplicationCommand(get, set, {
      type: 'updateProcessLink',
      payload: { processId, linkId, changes: patch },
    }, {
      fallbackSuccessMessage: 'Связь процесса обновлена',
    });
  },
  removeProcessLink: (processId, linkId) => {
    void executeApplicationCommand(get, set, {
      type: 'deleteProcessLink',
      payload: { processId, linkId },
    }, {
      fallbackSuccessMessage: 'Связь процесса удалена',
    });
  },
  toggleSidebar: () => {
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
  },
  toggleDetails: () => {
    set((state) => ({ detailsCollapsed: !state.detailsCollapsed }));
  },
  updateProjectName: (name: string) => {
    void executeApplicationCommand(get, set, {
      type: 'updateProjectMetadata',
      payload: { name },
    }, {
      fallbackSuccessMessage: 'Название проекта обновлено.',
    });
  },
  updateProjectDescription: (description: string) => {
    void executeApplicationCommand(get, set, {
      type: 'updateProjectMetadata',
      payload: { description },
    }, {
      fallbackSuccessMessage: 'Описание проекта обновлено.',
    });
  },
  seedDemoSystem: () => {
    const project = get().currentProject;
    if (!project) {
      return;
    }

    void executeApplicationCommand(get, set, {
      type: 'createSystem',
      payload: {
        name: 'Демо-система',
        description: 'Заглушка системы для проверки паспорта и детализации.',
        type: 'backend',
        tags: ['demo'],
        position: getDefaultSystemPosition(project),
      },
    }, {
      fallbackSuccessMessage: 'Добавлена демо-система',
    });
  },
})); 

