import { contextBridge, ipcRenderer } from 'electron';
import type { ArchkitPreloadApi, DialogResult, ProjectRepositoryValidationResult } from '../shared/bridge';
import type { Project } from '../shared/domain';

const api = {
  dialogs: {
    openProject: (): Promise<DialogResult> => ipcRenderer.invoke('dialog:open-project'),
    saveProject: (): Promise<DialogResult> => ipcRenderer.invoke('dialog:save-project'),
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
