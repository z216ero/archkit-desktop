import { create } from 'zustand';
import type { Project, RelationDirection, RelationType, SystemType } from '../shared/domain';
import { addRelation, deleteRelation, updateRelation } from '../shared/relation-service';
import { createEmptyProject } from '../shared/factory';
import { addSystem, deleteSystem, updateSystem } from '../shared/system-service';
import { buildProject, updateProject } from '../shared/project-service';

type ViewMode = 'landscape' | 'system-details';

type AppStatus =
  | { kind: 'idle'; message: string }
  | { kind: 'ready'; message: string }
  | { kind: 'loading'; message: string }
  | { kind: 'saving'; message: string }
  | { kind: 'error'; message: string };

interface AppState {
  currentProject: Project | null;
  currentProjectPath: string | null;
  selectedSystemId: string | null;
  selectedRelationId: string | null;
  activeView: ViewMode;
  sidebarCollapsed: boolean;
  detailsCollapsed: boolean;
  status: AppStatus;
  isDirty: boolean;
  newProject: () => void;
  openProject: () => Promise<void>;
  loadProject: (filePath: string) => Promise<void>;
  saveProject: () => Promise<void>;
  setActiveView: (view: ViewMode) => void;
  selectSystem: (systemId: string | null) => void;
  selectRelation: (relationId: string | null) => void;
  createSystem: (input?: {
    name?: string;
    description?: string;
    type?: SystemType;
    tags?: string[];
  }) => void;
  editSystem: (
    systemId: string,
    patch: {
      name?: string;
      description?: string;
      type?: SystemType;
      tags?: string[];
      position?: { x: number; y: number };
    },
  ) => void;
  removeSystem: (systemId: string) => void;
  createRelation: (
    input?: {
      name?: string;
      sourceSystemId?: string;
      targetSystemId?: string;
      type?: RelationType;
      direction?: RelationDirection;
      description?: string;
    },
  ) => void;
  prepareRelationCreation: () => void;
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
    selectedRelationId: project.relations[0]?.id ?? null,
    activeView: project.systems.length > 0 ? ('system-details' as const) : ('landscape' as const),
    status: {
      kind: 'ready',
      message: filePath ? `Загружен файл ${filePath}` : 'Проект готов',
    } as AppStatus,
    isDirty: false,
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  currentProject: createEmptyProject(),
  currentProjectPath: null,
  selectedSystemId: null,
  selectedRelationId: null,
  activeView: 'landscape',
  sidebarCollapsed: false,
  detailsCollapsed: false,
  status: { kind: 'idle', message: 'Каркас приложения готов' },
  isDirty: false,
  newProject: () => {
    const project = buildProject();

    set({
      currentProject: project,
      currentProjectPath: null,
      selectedSystemId: null,
      selectedRelationId: null,
      activeView: 'landscape',
      status: { kind: 'ready', message: 'Создан новый пустой проект' },
      isDirty: false,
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
    set({ status: { kind: 'loading', message: 'Загрузка файла проекта...' } });

    try {
      const project = await runtime.project.load(filePath);
      set(setLoadedProject(project, filePath));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось загрузить файл проекта.';
      set({ status: { kind: 'error', message } });
      await runtime.diagnostics.showError(message);
    }
  },
  saveProject: async () => {
    const runtime = getRuntime();
    const { currentProject, currentProjectPath } = get();

    if (!currentProject) {
      set({ status: { kind: 'error', message: 'Нечего сохранять: проект отсутствует.' } });
      return;
    }

    let filePath = currentProjectPath;

    if (!filePath) {
      const result = await runtime.dialogs.saveProject();
      if (result.canceled || !result.filePath) {
        return;
      }

      filePath = result.filePath;
    }

    set({ status: { kind: 'saving', message: 'Сохранение проекта...' } });

    try {
      await runtime.project.save(currentProject, filePath);
      set({
        currentProjectPath: filePath,
        status: { kind: 'ready', message: `Сохранено в ${filePath}` },
        isDirty: false,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Не удалось сохранить проект.';
      set({ status: { kind: 'error', message } });
      await runtime.diagnostics.showError(message);
    }
  },
  setActiveView: (view) => {
    set({ activeView: view });
  },
  selectSystem: (systemId) => {
    set({
      selectedSystemId: systemId,
      selectedRelationId: null,
      activeView: systemId ? 'system-details' : get().activeView,
    });
  },
  selectRelation: (relationId) => {
    set({
      selectedRelationId: relationId,
      selectedSystemId: null,
    });
  },
  createSystem: (input) => {
    const project = get().currentProject;
    if (!project) {
      return;
    }

    const nextProject = addSystem(project, {
      name: input?.name?.trim() || `Система ${project.systems.length + 1}`,
      description: input?.description ?? '',
      type: input?.type ?? 'backend',
      tags: input?.tags ?? [],
      position: getDefaultSystemPosition(project),
    });

    set({
      currentProject: nextProject,
      selectedSystemId: nextProject.systems.at(-1)?.id ?? null,
      selectedRelationId: null,
      activeView: 'landscape',
      isDirty: true,
      status: { kind: 'ready', message: 'Добавлена новая система' },
    });
  },
  editSystem: (systemId, patch) => {
    const project = get().currentProject;
    if (!project) {
      return;
    }

    set({
      currentProject: updateSystem(project, systemId, patch),
      isDirty: true,
    });
  },
  removeSystem: (systemId) => {
    const project = get().currentProject;
    if (!project) {
      return;
    }

    set((state) => {
      const nextProject = deleteSystem(project, systemId);
      const nextSelectedSystemId =
        state.selectedSystemId === systemId ? nextProject.systems[0]?.id ?? null : state.selectedSystemId;
      const nextSelectedRelationId =
        state.selectedRelationId &&
        nextProject.relations.some((relation) => relation.id === state.selectedRelationId)
          ? state.selectedRelationId
          : null;

      return {
        currentProject: nextProject,
        selectedSystemId: nextSelectedSystemId,
        selectedRelationId: nextSelectedRelationId,
        activeView: nextSelectedSystemId ? 'system-details' : 'landscape',
        isDirty: true,
        status: { kind: 'ready', message: 'Система удалена' },
      };
    });
  },
  createRelation: (input) => {
    const project = get().currentProject;
    if (!project || project.systems.length < 2) {
      set({ status: { kind: 'error', message: 'Для создания связи нужны минимум две системы.' } });
      return;
    }

    const defaults = getDefaultRelationEndpoints(project, get().selectedSystemId);
    const sourceSystemId = input?.sourceSystemId ?? defaults.sourceSystemId;
    const targetSystemId = input?.targetSystemId ?? defaults.targetSystemId;

    if (!sourceSystemId || !targetSystemId || sourceSystemId === targetSystemId) {
      set({ status: { kind: 'error', message: 'Нельзя создать связь без разных исходной и целевой систем.' } });
      return;
    }

    const nextProject = addRelation(project, {
      name: input?.name?.trim() || 'Новая связь',
      sourceSystemId,
      targetSystemId,
      type: input?.type ?? 'manual',
      direction: input?.direction ?? 'forward',
      description: input?.description ?? '',
    });

    set({
      currentProject: nextProject,
      selectedSystemId: null,
      selectedRelationId: nextProject.relations.at(-1)?.id ?? null,
      activeView: 'landscape',
      isDirty: true,
      status: { kind: 'ready', message: 'Добавлена новая связь' },
    });
  },
  prepareRelationCreation: () => {
    const project = get().currentProject;
    if (!project || project.systems.length < 2) {
      set({ status: { kind: 'error', message: 'Для создания связи нужны минимум две системы.' } });
      return;
    }

    const selectedSystemId = get().selectedSystemId ?? project.systems[0]?.id ?? null;

    set({
      selectedSystemId,
      selectedRelationId: null,
      activeView: 'landscape',
      status: {
        kind: 'ready',
        message: 'Откройте форму создания связи справа и выберите источник и цель.',
      },
    });
  },
  editRelation: (relationId, patch) => {
    const project = get().currentProject;
    if (!project) {
      return;
    }

    set({
      currentProject: updateRelation(project, relationId, patch),
      isDirty: true,
    });
  },
  removeRelation: (relationId) => {
    const project = get().currentProject;
    if (!project) {
      return;
    }

    set((state) => ({
      currentProject: deleteRelation(project, relationId),
      selectedRelationId: state.selectedRelationId === relationId ? null : state.selectedRelationId,
      isDirty: true,
      status: { kind: 'ready', message: 'Связь удалена' },
    }));
  },
  toggleSidebar: () => {
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
  },
  toggleDetails: () => {
    set((state) => ({ detailsCollapsed: !state.detailsCollapsed }));
  },
  updateProjectName: (name: string) => {
    const project = get().currentProject;
    if (!project) {
      return;
    }

    set({
      currentProject: updateProject(project, { name }),
      isDirty: true,
    });
  },
  updateProjectDescription: (description: string) => {
    const project = get().currentProject;
    if (!project) {
      return;
    }

    set({
      currentProject: updateProject(project, { description }),
      isDirty: true,
    });
  },
  seedDemoSystem: () => {
    const project = get().currentProject;
    if (!project) {
      return;
    }

    const nextProject = addSystem(project, {
      name: 'Демо-система',
      description: 'Заглушка системы, доступная в каркасе Phase 0.',
      type: 'backend',
      tags: ['demo'],
      position: getDefaultSystemPosition(project),
    });

    set({
      currentProject: nextProject,
      selectedSystemId: nextProject.systems.at(-1)?.id ?? null,
      activeView: 'system-details',
      isDirty: true,
      status: { kind: 'ready', message: 'Добавлена демо-система' },
    });
  },
}));
