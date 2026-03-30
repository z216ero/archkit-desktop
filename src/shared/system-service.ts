import type {
  ApiEndpoint,
  BackendInfo,
  ConfigEntry,
  DatabaseInfo,
  DeploymentInfo,
  EntityMetadata,
  IntegrationInfo,
  JobInfo,
  Note,
  Project,
  RepositoryInfo,
  RuntimeInfo,
  StoredProcedureInfo,
  System,
  SystemCriticality,
  SystemDoc,
  SystemStatus,
  SystemType,
} from './domain';
import { ProjectModelError } from './errors';
import {
  createApiEndpoint,
  createConfigEntry,
  createDatabaseInfo,
  createDefaultBackendInfo,
  createDefaultConfigUsageRefs,
  createDefaultDeploymentInfo,
  createDefaultRepositoryInfo,
  createDefaultRuntimeInfo,
  createDefaultStoredProcedureCallerRefs,
  createIntegrationInfo,
  createJobInfo,
  createNote,
  createStoredProcedureInfo,
  createSystem,
  createSystemDoc,
} from './factory';

function now() {
  return new Date().toISOString();
}

function touchProject(project: Project): Project {
  return {
    ...project,
    updatedAt: now(),
  };
}

function replaceById<T extends { id: string }>(items: T[], item: T): T[] {
  return items.map((existing) => (existing.id === item.id ? item : existing));
}

function updateEntity<T extends { id: string; updatedAt: string }>(
  items: T[],
  id: string,
  patch: Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>,
): T[] {
  const index = items.findIndex((item) => item.id === id);

  if (index === -1) {
    throw new ProjectModelError(`Entity with id "${id}" was not found.`);
  }

  const updated = {
    ...items[index],
    ...patch,
    updatedAt: now(),
  } as T;

  return replaceById(items, updated);
}

function updateSystemEntity(project: Project, systemId: string, updater: (system: System) => System): Project {
  const index = project.systems.findIndex((system) => system.id === systemId);

  if (index === -1) {
    throw new ProjectModelError(`System with id "${systemId}" was not found.`);
  }

  const currentSystem = project.systems[index];
  const updatedSystem = updater(currentSystem);

  return normalizeProjectOperationalReferences(
    touchProject({
      ...project,
      systems: replaceById(project.systems, {
        ...updatedSystem,
        updatedAt: now(),
      }),
    }),
  );
}

function addToSystemCollection<T extends { id: string }>(
  project: Project,
  systemId: string,
  key:
    | 'docs'
    | 'apiEndpoints'
    | 'databases'
    | 'procedures'
    | 'jobs'
    | 'configs'
    | 'integrations'
    | 'notes',
  item: T,
): Project {
  return updateSystemEntity(project, systemId, (system) => ({
    ...system,
    [key]: [...((system[key] as unknown) as T[]), item],
  }));
}

function updateSystemCollectionItem<T extends { id: string; updatedAt: string }>(
  project: Project,
  systemId: string,
  key:
    | 'docs'
    | 'apiEndpoints'
    | 'databases'
    | 'procedures'
    | 'jobs'
    | 'configs'
    | 'integrations'
    | 'notes',
  itemId: string,
  patch: Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>,
): Project {
  return updateSystemEntity(project, systemId, (system) => ({
    ...system,
    [key]: updateEntity((system[key] as unknown) as T[], itemId, patch),
  }));
}

function deleteSystemCollectionItem<T extends { id: string }>(
  project: Project,
  systemId: string,
  key:
    | 'docs'
    | 'apiEndpoints'
    | 'databases'
    | 'procedures'
    | 'jobs'
    | 'configs'
    | 'integrations'
    | 'notes',
  itemId: string,
): Project {
  return updateSystemEntity(project, systemId, (system) => {
    const items = (system[key] as unknown) as T[];
    const nextItems = items.filter((item) => item.id !== itemId);

    if (nextItems.length === items.length) {
      throw new ProjectModelError(`Entity with id "${itemId}" was not found.`);
    }

    return {
      ...system,
      [key]: nextItems,
    };
  });
}

function filterIds(ids: string[], validIds: Set<string>) {
  return ids.filter((id) => validIds.has(id));
}

function normalizeSystemOperationalReferences(system: System, allSystemIds: Set<string>): System {
  const databaseIds = new Set(system.databases.map((database) => database.id));
  const databaseById = new Map(system.databases.map((database) => [database.id, database]));
  const procedureIds = new Set(system.procedures.map((procedure) => procedure.id));
  const configIds = new Set(system.configs.map((config) => config.id));
  const integrationIds = new Set(system.integrations.map((integration) => integration.id));
  const jobIds = new Set(system.jobs.map((job) => job.id));
  const apiIds = new Set(system.apiEndpoints.map((api) => api.id));

  return {
    ...system,
    databases: system.databases.map((database) => ({
      ...database,
      connectionConfigId: database.connectionConfigId && configIds.has(database.connectionConfigId) ? database.connectionConfigId : '',
      connectionConfigKey:
        database.connectionConfigId && configIds.has(database.connectionConfigId)
          ? database.connectionConfigKey
          : database.connectionConfigKey,
    })),
    procedures: system.procedures.map((procedure) => ({
      ...procedure,
      linkedDatabaseId:
        procedure.linkedDatabaseId && databaseIds.has(procedure.linkedDatabaseId) ? procedure.linkedDatabaseId : '',
      linkedDatabaseName:
        procedure.linkedDatabaseId && databaseIds.has(procedure.linkedDatabaseId)
          ? databaseById.get(procedure.linkedDatabaseId)?.name ?? procedure.linkedDatabaseName
          : procedure.linkedDatabaseName,
      calledBy: createDefaultStoredProcedureCallerRefs({
        jobIds: filterIds(procedure.calledBy.jobIds, jobIds),
        integrationIds: filterIds(procedure.calledBy.integrationIds, integrationIds),
        backendRefs: procedure.calledBy.backendRefs,
      }),
    })),
    jobs: system.jobs.map((job) => ({
      ...job,
      relatedSystems: filterIds(job.relatedSystems, allSystemIds),
      relatedDatabases: filterIds(job.relatedDatabases, databaseIds),
      relatedProcedures: filterIds(job.relatedProcedures, procedureIds),
      relatedConfigs: filterIds(job.relatedConfigs, configIds),
    })),
    configs: system.configs.map((config) => ({
      ...config,
      usedBy: createDefaultConfigUsageRefs({
        integrationIds: filterIds(config.usedBy.integrationIds, integrationIds),
        databaseIds: filterIds(config.usedBy.databaseIds, databaseIds),
        jobIds: filterIds(config.usedBy.jobIds, jobIds),
        backendRefs: config.usedBy.backendRefs,
        textRefs: config.usedBy.textRefs,
      }),
    })),
    integrations: system.integrations.map((integration) => ({
      ...integration,
      targetSystemId: integration.targetSystemId && allSystemIds.has(integration.targetSystemId) ? integration.targetSystemId : '',
      relatedConfigs: filterIds(integration.relatedConfigs, configIds),
      relatedApis: filterIds(integration.relatedApis, apiIds),
    })),
  };
}

function normalizeProjectOperationalReferences(project: Project): Project {
  const systemIds = new Set(project.systems.map((system) => system.id));

  return {
    ...project,
    systems: project.systems.map((system) => normalizeSystemOperationalReferences(system, systemIds)),
    processes: project.processes.map((process) => ({
      ...process,
      relatedSystemIds: process.relatedSystemIds.filter((id) => systemIds.has(id)),
      blocks: process.blocks.map((block) => ({
        ...block,
        relatedSystemIds: block.relatedSystemIds.filter((id) => systemIds.has(id)),
      })),
    })),
  };
}

function getSystemOrThrow(project: Project, systemId: string) {
  const system = project.systems.find((item) => item.id === systemId);
  if (!system) {
    throw new ProjectModelError(`System with id "${systemId}" was not found.`);
  }

  return system;
}

export function resolveSystemName(project: Project, systemId: string) {
  return project.systems.find((system) => system.id === systemId)?.name ?? '';
}

export function resolveDatabaseName(system: System, databaseId: string) {
  return system.databases.find((database) => database.id === databaseId)?.name ?? '';
}

export function resolveProcedureName(system: System, procedureId: string) {
  return system.procedures.find((procedure) => procedure.id === procedureId)?.name ?? '';
}

export function resolveConfigKey(system: System, configId: string) {
  return system.configs.find((config) => config.id === configId)?.key ?? '';
}

export function resolveApiName(system: System, apiId: string) {
  const api = system.apiEndpoints.find((item) => item.id === apiId);
  return api ? `${api.method} ${api.route || api.name}` : '';
}

export function addSystem(
  project: Project,
  input: {
    name: string;
    description?: string;
    metadata?: EntityMetadata;
    type?: SystemType;
    tags?: string[];
    position?: { x: number; y: number };
    owners?: string[];
    environments?: string[];
    repository?: Partial<RepositoryInfo>;
    runtime?: Partial<RuntimeInfo>;
    deployment?: Partial<DeploymentInfo>;
    criticality?: SystemCriticality;
    status?: SystemStatus;
    lastUpdatedAt?: string;
    backendInfo?: Partial<BackendInfo>;
  },
): Project {
  const system = createSystem(input);

  return normalizeProjectOperationalReferences(
    touchProject({
      ...project,
      systems: [...project.systems, system],
    }),
  );
}

export function updateSystem(
  project: Project,
  systemId: string,
  patch: {
    name?: string;
    description?: string;
    metadata?: EntityMetadata;
    type?: SystemType;
    tags?: string[];
    position?: { x: number; y: number };
    owners?: string[];
    environments?: string[];
    repository?: Partial<RepositoryInfo>;
    runtime?: Partial<RuntimeInfo>;
    deployment?: Partial<DeploymentInfo>;
    backendInfo?: Partial<BackendInfo>;
    criticality?: SystemCriticality;
    status?: SystemStatus;
    lastUpdatedAt?: string;
  },
): Project {
  return updateSystemEntity(project, systemId, (system) => ({
    ...system,
    ...patch,
    repository: patch.repository ? createDefaultRepositoryInfo({ ...system.repository, ...patch.repository }) : system.repository,
    runtime: patch.runtime ? createDefaultRuntimeInfo({ ...system.runtime, ...patch.runtime }) : system.runtime,
    deployment: patch.deployment
      ? createDefaultDeploymentInfo({ ...system.deployment, ...patch.deployment })
      : system.deployment,
    backendInfo: patch.backendInfo ? createDefaultBackendInfo({ ...system.backendInfo, ...patch.backendInfo }) : system.backendInfo,
  }));
}

export function updateSystemBackendInfo(project: Project, systemId: string, patch: Partial<BackendInfo>): Project {
  return updateSystemEntity(project, systemId, (system) => ({
    ...system,
    backendInfo: createDefaultBackendInfo({
      ...system.backendInfo,
      ...patch,
    }),
  }));
}

export function deleteSystem(project: Project, systemId: string): Project {
  const removedSystem = getSystemOrThrow(project, systemId);
  const nextSystems = project.systems
    .filter((system) => system.id !== systemId)
    .map((system) => ({
      ...system,
      jobs: system.jobs.map((job) => ({
        ...job,
        relatedSystems: job.relatedSystems.filter((id) => id !== systemId),
      })),
      integrations: system.integrations.map((integration) =>
        integration.targetSystemId === systemId
          ? {
              ...integration,
              targetSystemId: '',
              targetDisplayName: integration.targetDisplayName || removedSystem.name,
            }
          : integration,
      ),
    }));

  if (nextSystems.length === project.systems.length) {
    throw new ProjectModelError(`System with id "${systemId}" was not found.`);
  }

  return normalizeProjectOperationalReferences(
    touchProject({
      ...project,
      systems: nextSystems,
      processes: project.processes.map((process) => ({
        ...process,
        relatedSystemIds: process.relatedSystemIds.filter((id) => id !== systemId),
        blocks: process.blocks.map((block) => ({
          ...block,
          relatedSystemIds: block.relatedSystemIds.filter((id) => id !== systemId),
        })),
      })),
      relations: project.relations.filter(
        (relation) => relation.sourceSystemId !== systemId && relation.targetSystemId !== systemId,
      ),
    }),
  );
}

export function addSystemDoc(project: Project, systemId: string, input?: Partial<Omit<SystemDoc, 'id' | 'createdAt' | 'updatedAt'>>) {
  const item = createSystemDoc(input);
  return { project: addToSystemCollection(project, systemId, 'docs', item), item };
}

export function updateSystemDoc(
  project: Project,
  systemId: string,
  docId: string,
  patch: Partial<Omit<SystemDoc, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  return updateSystemCollectionItem<SystemDoc>(project, systemId, 'docs', docId, patch);
}

export function deleteSystemDoc(project: Project, systemId: string, docId: string) {
  return deleteSystemCollectionItem<SystemDoc>(project, systemId, 'docs', docId);
}

export function addApiEndpointToSystem(
  project: Project,
  systemId: string,
  input?: Partial<Omit<ApiEndpoint, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  const item = createApiEndpoint(input);
  return { project: addToSystemCollection(project, systemId, 'apiEndpoints', item), item };
}

export function updateApiEndpointInSystem(
  project: Project,
  systemId: string,
  endpointId: string,
  patch: Partial<Omit<ApiEndpoint, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  return updateSystemCollectionItem<ApiEndpoint>(project, systemId, 'apiEndpoints', endpointId, patch);
}

export function deleteApiEndpointFromSystem(project: Project, systemId: string, endpointId: string) {
  return updateSystemEntity(project, systemId, (system) => ({
    ...system,
    apiEndpoints: system.apiEndpoints.filter((endpoint) => endpoint.id !== endpointId),
    integrations: system.integrations.map((integration) => ({
      ...integration,
      relatedApis: integration.relatedApis.filter((id) => id !== endpointId),
    })),
  }));
}

export function addDatabaseToSystem(
  project: Project,
  systemId: string,
  input?: Partial<Omit<DatabaseInfo, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  const item = createDatabaseInfo(input);
  return { project: addToSystemCollection(project, systemId, 'databases', item), item };
}

export function updateDatabaseInSystem(
  project: Project,
  systemId: string,
  databaseId: string,
  patch: Partial<Omit<DatabaseInfo, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  return updateSystemCollectionItem<DatabaseInfo>(project, systemId, 'databases', databaseId, patch);
}

export function deleteDatabaseFromSystem(project: Project, systemId: string, databaseId: string) {
  const system = getSystemOrThrow(project, systemId);
  const database = system.databases.find((item) => item.id === databaseId);
  if (!database) {
    throw new ProjectModelError(`Entity with id "${databaseId}" was not found.`);
  }

  return updateSystemEntity(project, systemId, (currentSystem) => ({
    ...currentSystem,
    databases: currentSystem.databases.filter((item) => item.id !== databaseId),
    procedures: currentSystem.procedures.map((procedure) =>
      procedure.linkedDatabaseId === databaseId
        ? {
            ...procedure,
            linkedDatabaseId: '',
            linkedDatabaseName: procedure.linkedDatabaseName || database.name,
          }
        : procedure,
    ),
    jobs: currentSystem.jobs.map((job) => ({
      ...job,
      relatedDatabases: job.relatedDatabases.filter((id) => id !== databaseId),
    })),
    configs: currentSystem.configs.map((config) => ({
      ...config,
      usedBy: createDefaultConfigUsageRefs({
        ...config.usedBy,
        databaseIds: config.usedBy.databaseIds.filter((id) => id !== databaseId),
      }),
    })),
  }));
}

export function addStoredProcedureToSystem(
  project: Project,
  systemId: string,
  input?: Partial<Omit<StoredProcedureInfo, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  const item = createStoredProcedureInfo(input);
  return { project: addToSystemCollection(project, systemId, 'procedures', item), item };
}

export function updateStoredProcedureInSystem(
  project: Project,
  systemId: string,
  procedureId: string,
  patch: Partial<Omit<StoredProcedureInfo, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  return updateSystemCollectionItem<StoredProcedureInfo>(project, systemId, 'procedures', procedureId, patch);
}

export function deleteStoredProcedureFromSystem(project: Project, systemId: string, procedureId: string) {
  return updateSystemEntity(project, systemId, (system) => ({
    ...system,
    procedures: system.procedures.filter((procedure) => procedure.id !== procedureId),
    jobs: system.jobs.map((job) => ({
      ...job,
      relatedProcedures: job.relatedProcedures.filter((id) => id !== procedureId),
    })),
  }));
}

export function addJobToSystem(project: Project, systemId: string, input?: Partial<Omit<JobInfo, 'id' | 'createdAt' | 'updatedAt'>>) {
  const item = createJobInfo(input);
  return { project: addToSystemCollection(project, systemId, 'jobs', item), item };
}

export function updateJobInSystem(
  project: Project,
  systemId: string,
  jobId: string,
  patch: Partial<Omit<JobInfo, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  return updateSystemCollectionItem<JobInfo>(project, systemId, 'jobs', jobId, patch);
}

export function deleteJobFromSystem(project: Project, systemId: string, jobId: string) {
  return updateSystemEntity(project, systemId, (system) => ({
    ...system,
    jobs: system.jobs.filter((job) => job.id !== jobId),
    procedures: system.procedures.map((procedure) => ({
      ...procedure,
      calledBy: createDefaultStoredProcedureCallerRefs({
        ...procedure.calledBy,
        jobIds: procedure.calledBy.jobIds.filter((id) => id !== jobId),
      }),
    })),
    configs: system.configs.map((config) => ({
      ...config,
      usedBy: createDefaultConfigUsageRefs({
        ...config.usedBy,
        jobIds: config.usedBy.jobIds.filter((id) => id !== jobId),
      }),
    })),
  }));
}

export function addConfigEntryToSystem(
  project: Project,
  systemId: string,
  input?: Partial<Omit<ConfigEntry, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  const item = createConfigEntry(input);
  return { project: addToSystemCollection(project, systemId, 'configs', item), item };
}

export function updateConfigEntryInSystem(
  project: Project,
  systemId: string,
  configId: string,
  patch: Partial<Omit<ConfigEntry, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  return updateSystemCollectionItem<ConfigEntry>(project, systemId, 'configs', configId, patch);
}

export function deleteConfigEntryFromSystem(project: Project, systemId: string, configId: string) {
  const system = getSystemOrThrow(project, systemId);
  const config = system.configs.find((item) => item.id === configId);
  if (!config) {
    throw new ProjectModelError(`Entity with id "${configId}" was not found.`);
  }

  return updateSystemEntity(project, systemId, (currentSystem) => ({
    ...currentSystem,
    configs: currentSystem.configs.filter((item) => item.id !== configId),
    databases: currentSystem.databases.map((database) =>
      database.connectionConfigId === configId
        ? {
            ...database,
            connectionConfigId: '',
            connectionConfigKey: database.connectionConfigKey || config.key,
          }
        : database,
    ),
    jobs: currentSystem.jobs.map((job) => ({
      ...job,
      relatedConfigs: job.relatedConfigs.filter((id) => id !== configId),
    })),
    integrations: currentSystem.integrations.map((integration) => ({
      ...integration,
      relatedConfigs: integration.relatedConfigs.filter((id) => id !== configId),
    })),
  }));
}

export function addIntegrationToSystem(
  project: Project,
  systemId: string,
  input?: Partial<Omit<IntegrationInfo, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  const item = createIntegrationInfo(input);
  return { project: addToSystemCollection(project, systemId, 'integrations', item), item };
}

export function updateIntegrationInSystem(
  project: Project,
  systemId: string,
  integrationId: string,
  patch: Partial<Omit<IntegrationInfo, 'id' | 'createdAt' | 'updatedAt'>>,
) {
  return updateSystemCollectionItem<IntegrationInfo>(project, systemId, 'integrations', integrationId, patch);
}

export function deleteIntegrationFromSystem(project: Project, systemId: string, integrationId: string) {
  return updateSystemEntity(project, systemId, (system) => ({
    ...system,
    integrations: system.integrations.filter((integration) => integration.id !== integrationId),
    procedures: system.procedures.map((procedure) => ({
      ...procedure,
      calledBy: createDefaultStoredProcedureCallerRefs({
        ...procedure.calledBy,
        integrationIds: procedure.calledBy.integrationIds.filter((id) => id !== integrationId),
      }),
    })),
    configs: system.configs.map((config) => ({
      ...config,
      usedBy: createDefaultConfigUsageRefs({
        ...config.usedBy,
        integrationIds: config.usedBy.integrationIds.filter((id) => id !== integrationId),
      }),
    })),
  }));
}

export function addSystemNote(project: Project, systemId: string, input?: { name?: string; description?: string; tags?: string[] }) {
  const item = createNote({
    name: input?.name ?? 'Новая заметка',
    description: input?.description ?? '',
    tags: input?.tags ?? [],
  });
  return { project: addToSystemCollection(project, systemId, 'notes', item), item };
}

export function updateSystemNote(
  project: Project,
  systemId: string,
  noteId: string,
  patch: Partial<Omit<Note, 'id' | 'createdAt' | 'updatedAt' | 'metadata'>> & { metadata?: EntityMetadata },
) {
  return updateSystemCollectionItem<Note>(project, systemId, 'notes', noteId, patch);
}

export function deleteSystemNote(project: Project, systemId: string, noteId: string) {
  return deleteSystemCollectionItem<Note>(project, systemId, 'notes', noteId);
}
