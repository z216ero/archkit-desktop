import type { ArchkitProjectFile, Project } from './domain';

export interface DialogResult {
  canceled: boolean;
  filePath: string | null;
}

export interface AppCloseRequest {
  requestId: string;
}

export interface AppCloseResponse {
  requestId: string;
  allowClose: boolean;
}

export interface ProjectRepositoryValidationResult {
  success: boolean;
  issues: string[];
  data?: ArchkitProjectFile;
}

export interface ArchkitPreloadApi {
  app: {
    onCloseRequest: (listener: (payload: AppCloseRequest) => void) => () => void;
    respondToCloseRequest: (payload: AppCloseResponse) => Promise<boolean>;
  };
  dialogs: {
    openProject: () => Promise<DialogResult>;
    saveProject: () => Promise<DialogResult>;
    selectDirectory: (defaultPath?: string) => Promise<DialogResult>;
  };
  fs: {
    readTextFile: (filePath: string) => Promise<string>;
    writeTextFile: (filePath: string, contents: string) => Promise<boolean>;
  };
  project: {
    load: (filePath: string) => Promise<Project>;
    save: (project: Project, filePath: string) => Promise<boolean>;
    validate: (data: unknown) => Promise<ProjectRepositoryValidationResult>;
  };
  diagnostics: {
    showError: (message: string) => Promise<boolean>;
  };
}

