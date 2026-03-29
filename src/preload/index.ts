import { contextBridge, ipcRenderer } from 'electron';
import type {
  AppCloseRequest,
  ArchkitPreloadApi,
  DialogResult,
  ProjectRepositoryValidationResult,
} from '../shared/bridge';
import type { Project } from '../shared/domain';

const closeRequestListeners = new Set<(payload: AppCloseRequest) => void>();

ipcRenderer.on('app:close-request', (_, payload: AppCloseRequest) => {
  for (const listener of closeRequestListeners) {
    listener(payload);
  }
});

const api = {
  app: {
    onCloseRequest: (listener: (payload: AppCloseRequest) => void) => {
      closeRequestListeners.add(listener);
      return () => closeRequestListeners.delete(listener);
    },
    respondToCloseRequest: (payload: { requestId: string; allowClose: boolean }) =>
      ipcRenderer.invoke('app:close-response', payload),
  },
  dialogs: {
    openProject: (): Promise<DialogResult> => ipcRenderer.invoke('dialog:open-project'),
    saveProject: (): Promise<DialogResult> => ipcRenderer.invoke('dialog:save-project'),
    selectDirectory: (defaultPath?: string): Promise<DialogResult> =>
      ipcRenderer.invoke('dialog:select-directory', defaultPath),
  },
  fs: {
    readTextFile: (filePath: string): Promise<string> => ipcRenderer.invoke('fs:read-text-file', filePath),
    writeTextFile: (filePath: string, contents: string): Promise<boolean> =>
      ipcRenderer.invoke('fs:write-text-file', { filePath, contents }),
  },
  project: {
    load: (filePath: string): Promise<Project> => ipcRenderer.invoke('project:load', filePath),
    save: (project: Project, filePath: string): Promise<boolean> =>
      ipcRenderer.invoke('project:save', { project, filePath }),
    validate: (data: unknown): Promise<ProjectRepositoryValidationResult> =>
      ipcRenderer.invoke('project:validate', data),
  },
  diagnostics: {
    showError: (message: string): Promise<boolean> => ipcRenderer.invoke('dialog:error', message),
  },
} as const;

contextBridge.exposeInMainWorld('archkit', api);

export type { ArchkitPreloadApi, DialogResult, ProjectRepositoryValidationResult };
