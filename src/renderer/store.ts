import { create } from 'zustand';
import { addSystem, buildProject, createEmptyProject, updateProject } from '../shared/core';
import type { Project } from '../shared/domain';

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
  toggleSidebar: () => void;
  toggleDetails: () => void;
  updateProjectName: (name: string) => void;
  updateProjectDescription: (description: string) => void;
  seedDemoSystem: () => void;
}

function getRuntime() {
  if (!window.archkit) {
    throw new Error('ArchKit preload API is not available.');
  }

  return window.archkit;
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
      message: filePath ? `Loaded ${filePath}` : 'Project ready',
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
  status: { kind: 'idle', message: 'Foundation shell ready' },
  isDirty: false,
  newProject: () => {
    const project = buildProject();

    set({
      currentProject: project,
      currentProjectPath: null,
      selectedSystemId: null,
      selectedRelationId: null,
      activeView: 'landscape',
      status: { kind: 'ready', message: 'Created a new empty project' },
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
    set({ status: { kind: 'loading', message: 'Loading project file...' } });

    try {
      const project = await runtime.project.load(filePath);
      set(setLoadedProject(project, filePath));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load project file.';
      set({ status: { kind: 'error', message } });
      await runtime.diagnostics.showError(message);
    }
  },
  saveProject: async () => {
    const runtime = getRuntime();
    const { currentProject, currentProjectPath } = get();

    if (!currentProject) {
      set({ status: { kind: 'error', message: 'There is no project to save.' } });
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

    set({ status: { kind: 'saving', message: 'Saving project...' } });

    try {
      await runtime.project.save(currentProject, filePath);
      set({
        currentProjectPath: filePath,
        status: { kind: 'ready', message: `Saved to ${filePath}` },
        isDirty: false,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save project.';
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

    set({
      currentProject: addSystem(project, {
        name: 'Demo system',
        description: 'Placeholder system available in the foundation shell.',
      }),
      isDirty: true,
      status: { kind: 'ready', message: 'Inserted a demo system' },
    });
  },
}));
