import { readFile, writeFile } from 'fs/promises';
import type { ArchkitProjectFile, Project } from './domain';
import { archkitProjectFileSchema, SUPPORTED_FORMAT_VERSION } from './domain';
import { ProjectFormatError } from './errors';
import { createEmptyProjectFile } from './factory';

export interface ProjectRepositoryValidationResult {
  success: boolean;
  issues: string[];
  data?: ArchkitProjectFile;
}

export interface ProjectTextFileSystem {
  readTextFile(filePath: string): Promise<string>;
  writeTextFile(filePath: string, contents: string): Promise<void>;
}

export interface ProjectRepository {
  load(filePath: string): Promise<Project>;
  save(project: Project, filePath: string): Promise<void>;
  validate(data: unknown): ProjectRepositoryValidationResult;
}

class NodeProjectTextFileSystem implements ProjectTextFileSystem {
  async readTextFile(filePath: string): Promise<string> {
    return readFile(filePath, 'utf8');
  }

  async writeTextFile(filePath: string, contents: string): Promise<void> {
    await writeFile(filePath, contents, 'utf8');
  }
}

export class FileProjectRepository implements ProjectRepository {
  constructor(private readonly fileSystem: ProjectTextFileSystem = new NodeProjectTextFileSystem()) {}

  validate(data: unknown): ProjectRepositoryValidationResult {
    const parsed = archkitProjectFileSchema.safeParse(data);

    if (!parsed.success) {
      return {
        success: false,
        issues: parsed.error.issues.map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`),
      };
    }

    if (parsed.data.formatVersion !== SUPPORTED_FORMAT_VERSION) {
      return {
        success: false,
        issues: [
          `Unsupported formatVersion ${parsed.data.formatVersion}. This build supports formatVersion ${SUPPORTED_FORMAT_VERSION} only.`,
        ],
      };
    }

    return {
      success: true,
      issues: [],
      data: parsed.data,
    };
  }

  async load(filePath: string): Promise<Project> {
    let rawContent: string;

    try {
      rawContent = await this.fileSystem.readTextFile(filePath);
    } catch (error) {
      throw new ProjectFormatError(`Unable to read project file: ${filePath}`, error);
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(rawContent);
    } catch (error) {
      throw new ProjectFormatError(`Project file is not valid JSON: ${filePath}`, error);
    }

    const validation = this.validate(parsed);

    if (!validation.success || !validation.data) {
      throw new ProjectFormatError(`Project file is invalid: ${validation.issues.join('; ')}`);
    }

    return validation.data.project;
  }

  async save(project: Project, filePath: string): Promise<void> {
    const file = createEmptyProjectFile(project);
    const validation = this.validate(file);

    if (!validation.success) {
      throw new ProjectFormatError(`Unable to save invalid project: ${validation.issues.join('; ')}`);
    }

    const serialized = `${JSON.stringify(file, null, 2)}\n`;

    try {
      await this.fileSystem.writeTextFile(filePath, serialized);
    } catch (error) {
      throw new ProjectFormatError(`Unable to write project file: ${filePath}`, error);
    }
  }
}
