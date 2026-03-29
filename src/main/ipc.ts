import { dialog, ipcMain } from 'electron';
import path from 'path';
import { FileProjectRepository, type Project, type ProjectTextFileSystem } from '../shared';
import { NodeTextFileSystem } from './file-system';

const fileSystem: ProjectTextFileSystem = new NodeTextFileSystem();
const projectRepository = new FileProjectRepository(fileSystem);

function normalizeArchkitPath(inputPath: string) {
  const parsed = path.parse(inputPath);
  return path.join(parsed.dir, `${parsed.name}.archkit`);
}

function serializeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
    };
  }

  return {
    name: 'Error',
    message: 'Unknown error',
  };
}

export function registerIpcHandlers() {
  ipcMain.handle('dialog:open-project', async () => {
    const result = await dialog.showOpenDialog({
      title: 'Открыть проект ArchKit',
      properties: ['openFile'],
      filters: [{ name: 'Проект ArchKit', extensions: ['archkit'] }],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true, filePath: null };
    }

    return {
      canceled: false,
      filePath: result.filePaths[0] ?? null,
    };
  });

  ipcMain.handle('dialog:save-project', async () => {
    const result = await dialog.showSaveDialog({
      title: 'Сохранить проект ArchKit',
      defaultPath: 'Безымянный проект.archkit',
      filters: [{ name: 'Проект ArchKit', extensions: ['archkit'] }],
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true, filePath: null };
    }

    return {
      canceled: false,
      filePath: normalizeArchkitPath(result.filePath),
    };
  });

  ipcMain.handle('dialog:select-directory', async (_, defaultPath?: string) => {
    const result = await dialog.showOpenDialog({
      title: 'Выбрать папку для локального сканирования',
      defaultPath,
      properties: ['openDirectory'],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true, filePath: null };
    }

    return {
      canceled: false,
      filePath: result.filePaths[0] ?? null,
    };
  });

  ipcMain.handle('fs:read-text-file', async (_, filePath: string) => {
    return fileSystem.readTextFile(filePath);
  });

  ipcMain.handle('fs:write-text-file', async (_, payload: { filePath: string; contents: string }) => {
    await fileSystem.writeTextFile(payload.filePath, payload.contents);
    return true;
  });

  ipcMain.handle('project:load', async (_, filePath: string) => {
    return projectRepository.load(filePath);
  });

  ipcMain.handle('project:save', async (_, payload: { project: Project; filePath: string }) => {
    await projectRepository.save(payload.project, payload.filePath);
    return true;
  });

  ipcMain.handle('project:validate', async (_, data: unknown) => {
    return projectRepository.validate(data);
  });

  ipcMain.handle('dialog:error', async (_, message: string) => {
    dialog.showErrorBox('ArchKit', message);
    return true;
  });
}

export function toSerializableError(error: unknown) {
  return serializeError(error);
}
