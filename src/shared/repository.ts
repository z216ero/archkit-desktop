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

function upgradeSystemDetailsEntities(system: Record<string, unknown>) {
  const databases = Array.isArray(system.databases)
    ? system.databases.map((database) => {
        if (!database || typeof database !== 'object') {
          return database;
        }

        const item = database as Record<string, unknown>;
        return {
          ...item,
          hostOrServer: typeof item.hostOrServer === 'string' ? item.hostOrServer : '',
          databaseName: typeof item.databaseName === 'string' ? item.databaseName : '',
          connectionConfigId: typeof item.connectionConfigId === 'string' ? item.connectionConfigId : '',
          connectionConfigKey:
            typeof item.connectionConfigKey === 'string'
              ? item.connectionConfigKey
              : typeof item.connectionKey === 'string'
                ? item.connectionKey
                : '',
          purpose: typeof item.purpose === 'string' ? item.purpose : '',
          environment: typeof item.environment === 'string' ? item.environment : '',
          owner: typeof item.owner === 'string' ? item.owner : '',
          backupNotes: typeof item.backupNotes === 'string' ? item.backupNotes : '',
          accessNotes: typeof item.accessNotes === 'string' ? item.accessNotes : '',
        };
      })
    : system.databases;

  const procedures = Array.isArray(system.procedures)
    ? system.procedures.map((procedure) => {
        if (!procedure || typeof procedure !== 'object') {
          return procedure;
        }

        const item = procedure as Record<string, unknown>;
        const legacyUsedBy = Array.isArray(item.usedBy) ? item.usedBy.filter((entry) => typeof entry === 'string') : [];
        return {
          ...item,
          linkedDatabaseId:
            typeof item.linkedDatabaseId === 'string'
              ? item.linkedDatabaseId
              : typeof item.databaseId === 'string'
                ? item.databaseId
                : '',
          linkedDatabaseName:
            typeof item.linkedDatabaseName === 'string'
              ? item.linkedDatabaseName
              : typeof item.databaseName === 'string'
                ? item.databaseName
                : '',
          usageType: typeof item.usageType === 'string' ? item.usageType : 'unknown',
          calledBy:
            item.calledBy && typeof item.calledBy === 'object'
              ? item.calledBy
              : {
                  jobIds: [],
                  integrationIds: [],
                  backendRefs: legacyUsedBy,
                },
          riskLevel: typeof item.riskLevel === 'string' ? item.riskLevel : 'medium',
        };
      })
    : system.procedures;

  const jobs = Array.isArray(system.jobs)
    ? system.jobs.map((job) => {
        if (!job || typeof job !== 'object') {
          return job;
        }

        const item = job as Record<string, unknown>;
        return {
          ...item,
          type: typeof item.type === 'string' && item.type ? item.type : 'custom',
          status: typeof item.status === 'string' ? item.status : '',
          triggerType: typeof item.triggerType === 'string' ? item.triggerType : 'unknown',
          relatedSystems: Array.isArray(item.relatedSystems)
            ? item.relatedSystems
            : Array.isArray(item.touchesSystems)
              ? item.touchesSystems
              : [],
          relatedDatabases: Array.isArray(item.relatedDatabases) ? item.relatedDatabases : [],
          relatedProcedures: Array.isArray(item.relatedProcedures)
            ? item.relatedProcedures
            : Array.isArray(item.touchesProcedures)
              ? item.touchesProcedures
              : [],
          relatedConfigs: Array.isArray(item.relatedConfigs) ? item.relatedConfigs : [],
          failureImpact: typeof item.failureImpact === 'string' ? item.failureImpact : '',
          recoveryNotes: typeof item.recoveryNotes === 'string' ? item.recoveryNotes : '',
          loggingNotes: typeof item.loggingNotes === 'string' ? item.loggingNotes : '',
          owner: typeof item.owner === 'string' ? item.owner : '',
        };
      })
    : system.jobs;

  const configs = Array.isArray(system.configs)
    ? system.configs.map((config) => {
        if (!config || typeof config !== 'object') {
          return config;
        }

        const item = config as Record<string, unknown>;
        return {
          ...item,
          category: typeof item.category === 'string' ? item.category : 'other',
          usedBy:
            item.usedBy && typeof item.usedBy === 'object'
              ? item.usedBy
              : {
                  integrationIds: [],
                  databaseIds: [],
                  jobIds: [],
                  backendRefs: [],
                  textRefs: [],
                },
          formatHint: typeof item.formatHint === 'string' ? item.formatHint : '',
          defaultValueExample: typeof item.defaultValueExample === 'string' ? item.defaultValueExample : '',
        };
      })
    : system.configs;

  const integrations = Array.isArray(system.integrations)
    ? system.integrations.map((integration) => {
        if (!integration || typeof integration !== 'object') {
          return integration;
        }

        const item = integration as Record<string, unknown>;
        const protocol = typeof item.protocol === 'string' ? item.protocol.toLowerCase() : 'other';
        const direction =
          item.direction === 'incoming'
            ? 'inbound'
            : item.direction === 'outgoing'
              ? 'outbound'
              : typeof item.direction === 'string'
                ? item.direction
                : 'outbound';

        return {
          ...item,
          targetDisplayName: typeof item.targetDisplayName === 'string' ? item.targetDisplayName : '',
          protocol,
          direction,
          operationName: typeof item.operationName === 'string' ? item.operationName : '',
          authType: typeof item.authType === 'string' ? item.authType : '',
          relatedConfigs: Array.isArray(item.relatedConfigs) ? item.relatedConfigs : [],
          relatedApis: Array.isArray(item.relatedApis) ? item.relatedApis : [],
          retryBehavior: typeof item.retryBehavior === 'string' ? item.retryBehavior : '',
          timeoutNotes: typeof item.timeoutNotes === 'string' ? item.timeoutNotes : '',
          notes: typeof item.notes === 'string' ? item.notes : '',
        };
      })
    : system.integrations;

  return {
    ...system,
    databases,
    procedures,
    jobs,
    configs,
    integrations,
  };
}

function upgradeArchkitProjectFile(data: unknown): unknown {
  if (!data || typeof data !== 'object') {
    return data;
  }

  const candidate = data as Record<string, unknown>;
  const formatVersion = typeof candidate.formatVersion === 'number' ? candidate.formatVersion : null;

  if (formatVersion === null || formatVersion >= SUPPORTED_FORMAT_VERSION) {
    return data;
  }

  const projectRecord =
    candidate.project && typeof candidate.project === 'object'
      ? (candidate.project as Record<string, unknown>)
      : null;

  const upgradedProject =
    projectRecord && Array.isArray(projectRecord.systems)
      ? {
          ...projectRecord,
          systems: projectRecord.systems.map((system) =>
            system && typeof system === 'object' ? upgradeSystemDetailsEntities(system as Record<string, unknown>) : system,
          ),
        }
      : candidate.project;

  return {
    ...candidate,
    formatVersion: SUPPORTED_FORMAT_VERSION,
    project: upgradedProject,
  };
}

export class FileProjectRepository implements ProjectRepository {
  constructor(private readonly fileSystem: ProjectTextFileSystem = new NodeProjectTextFileSystem()) {}

  validate(data: unknown): ProjectRepositoryValidationResult {
    if (data && typeof data === 'object') {
      const candidate = data as Record<string, unknown>;
      if (typeof candidate.formatVersion === 'number' && candidate.formatVersion > SUPPORTED_FORMAT_VERSION) {
        return {
          success: false,
          issues: [
            `Unsupported formatVersion ${candidate.formatVersion}. This build supports formatVersion up to ${SUPPORTED_FORMAT_VERSION}.`,
          ],
        };
      }
    }

    const upgraded = upgradeArchkitProjectFile(data);
    const parsed = archkitProjectFileSchema.safeParse(upgraded);

    if (!parsed.success) {
      return {
        success: false,
        issues: parsed.error.issues.map((issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`),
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
