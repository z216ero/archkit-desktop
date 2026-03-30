import type {
  ApiEndpoint,
  BackendInfo,
  BusinessProcess,
  ConfigEntry,
  ConfigUsageRefs,
  DatabaseInfo,
  DeploymentInfo,
  EntityMetadata,
  IntegrationInfo,
  JobInfo,
  Note,
  Project,
  Relation,
  ProcessBlock,
  ProcessLink,
  RepositoryInfo,
  RuntimeInfo,
  StoredProcedureCallerRefs,
  StoredProcedureInfo,
  System,
  SystemCriticality,
  SystemDoc,
  SystemStatus,
  Tag,
} from './domain';
import { INTEGRATION_PROTOCOLS, SUPPORTED_FORMAT_VERSION } from './domain';
import type {
  ConfigCategory,
  HttpMethod,
  IntegrationDirection,
  IntegrationProtocol,
  JobTriggerType,
  JobType,
  ProcedureUsageType,
  RelationDirection,
  RelationType,
  SystemType,
} from './domain';

function now() {
  return new Date().toISOString();
}

function generateId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return `archkit_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function createEntityBase(name: string, description = '', metadata: EntityMetadata = {}) {
  const timestamp = now();

  return {
    id: generateId(),
    name,
    description,
    metadata,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function createRecordBase() {
  const timestamp = now();

  return {
    id: generateId(),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createDefaultRepositoryInfo(input?: Partial<RepositoryInfo>): RepositoryInfo {
  return {
    url: input?.url ?? '',
    branch: input?.branch ?? '',
  };
}

export function createDefaultRuntimeInfo(input?: Partial<RuntimeInfo>): RuntimeInfo {
  return {
    platform: input?.platform ?? '',
    framework: input?.framework ?? '',
    hosting: input?.hosting ?? '',
  };
}

export function createDefaultDeploymentInfo(input?: Partial<DeploymentInfo>): DeploymentInfo {
  return {
    server: input?.server ?? '',
    path: input?.path ?? '',
    site: input?.site ?? '',
    appPool: input?.appPool ?? '',
  };
}

export function createDefaultBackendInfo(input?: Partial<BackendInfo>): BackendInfo {
  return {
    solutionPath: input?.solutionPath ?? '',
    projectPaths: [...(input?.projectPaths ?? [])],
    techStack: [...(input?.techStack ?? [])],
    entryPoints: [...(input?.entryPoints ?? [])],
    backgroundServices: [...(input?.backgroundServices ?? [])],
    comments: input?.comments ?? '',
  };
}

export function createDefaultStoredProcedureCallerRefs(
  input?: Partial<StoredProcedureCallerRefs>,
): StoredProcedureCallerRefs {
  return {
    jobIds: [...(input?.jobIds ?? [])],
    integrationIds: [...(input?.integrationIds ?? [])],
    backendRefs: [...(input?.backendRefs ?? [])],
  };
}

export function createDefaultConfigUsageRefs(input?: Partial<ConfigUsageRefs>): ConfigUsageRefs {
  return {
    integrationIds: [...(input?.integrationIds ?? [])],
    databaseIds: [...(input?.databaseIds ?? [])],
    jobIds: [...(input?.jobIds ?? [])],
    backendRefs: [...(input?.backendRefs ?? [])],
    textRefs: [...(input?.textRefs ?? [])],
  };
}

export function createEmptyProject(input?: { name?: string; description?: string; metadata?: EntityMetadata }): Project {
  const base = createEntityBase(input?.name ?? 'Безымянный проект', input?.description ?? '', input?.metadata ?? {});

  return {
    ...base,
    systems: [],
    relations: [],
    processes: [],
    notes: [],
    tags: [],
  };
}

export function createProcessBlock(
  input?: Partial<Omit<ProcessBlock, 'id' | 'createdAt' | 'updatedAt'>>,
): ProcessBlock {
  return {
    ...createRecordBase(),
    title: input?.title ?? 'Новый блок',
    content: input?.content ?? '',
    kind: input?.kind ?? 'step',
    position: input?.position ?? { x: 0, y: 0 },
    width: input?.width ?? 260,
    height: input?.height ?? 160,
    relatedSystemIds: [...(input?.relatedSystemIds ?? [])],
    tags: [...(input?.tags ?? [])],
  };
}

export function createProcessLink(
  input: Partial<Omit<ProcessLink, 'id' | 'createdAt' | 'updatedAt'>> & {
    sourceBlockId: string;
    targetBlockId: string;
  },
): ProcessLink {
  return {
    ...createRecordBase(),
    label: input.label ?? '',
    description: input.description ?? '',
    sourceBlockId: input.sourceBlockId,
    targetBlockId: input.targetBlockId,
    kind: input.kind ?? 'flow',
  };
}

export function createBusinessProcess(
  input?: {
    name?: string;
    description?: string;
    metadata?: EntityMetadata;
    relatedSystemIds?: string[];
    blocks?: ProcessBlock[];
    links?: ProcessLink[];
    notes?: Note[];
  },
): BusinessProcess {
  return {
    ...createEntityBase(input?.name ?? 'Новый процесс', input?.description ?? '', input?.metadata ?? {}),
    relatedSystemIds: [...(input?.relatedSystemIds ?? [])],
    blocks: [...(input?.blocks ?? [])],
    links: [...(input?.links ?? [])],
    notes: [...(input?.notes ?? [])],
  };
}

export function createSystem(input: {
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
  docs?: SystemDoc[];
  backendInfo?: Partial<BackendInfo>;
  apiEndpoints?: ApiEndpoint[];
  databases?: DatabaseInfo[];
  procedures?: StoredProcedureInfo[];
  jobs?: JobInfo[];
  configs?: ConfigEntry[];
  integrations?: IntegrationInfo[];
  notes?: Note[];
}): System {
  return {
    ...createEntityBase(input.name, input.description ?? '', input.metadata ?? {}),
    type: input.type ?? 'backend',
    tags: [...(input.tags ?? [])],
    position: input.position ?? { x: 0, y: 0 },
    owners: [...(input.owners ?? [])],
    environments: [...(input.environments ?? [])],
    repository: createDefaultRepositoryInfo(input.repository),
    runtime: createDefaultRuntimeInfo(input.runtime),
    deployment: createDefaultDeploymentInfo(input.deployment),
    criticality: input.criticality ?? 'medium',
    status: input.status ?? 'draft',
    lastUpdatedAt: input.lastUpdatedAt ?? '',
    docs: [...(input.docs ?? [])],
    backendInfo: createDefaultBackendInfo(input.backendInfo),
    apiEndpoints: [...(input.apiEndpoints ?? [])],
    databases: [...(input.databases ?? [])],
    procedures: [...(input.procedures ?? [])],
    jobs: [...(input.jobs ?? [])],
    configs: [...(input.configs ?? [])],
    integrations: [...(input.integrations ?? [])],
    notes: [...(input.notes ?? [])],
  };
}

export function createNote(input: { name: string; description?: string; metadata?: EntityMetadata; tags?: string[] }): Note {
  return {
    ...createEntityBase(input.name, input.description ?? '', input.metadata ?? {}),
    tags: [...(input.tags ?? [])],
  };
}

export function createTag(input: { name: string; description?: string; metadata?: EntityMetadata; color?: string }): Tag {
  const base = createEntityBase(input.name, input.description ?? '', input.metadata ?? {});

  return {
    ...base,
    color: input.color,
  };
}

export function createRelation(input: {
  name: string;
  sourceSystemId: string;
  targetSystemId: string;
  sourceHandleId?: string;
  targetHandleId?: string;
  type?: RelationType;
  direction?: RelationDirection;
  description?: string;
  metadata?: EntityMetadata;
}): Relation {
  const base = createEntityBase(input.name, input.description ?? '', input.metadata ?? {});
  const type = input.type ?? 'manual';

  return {
    ...base,
    sourceSystemId: input.sourceSystemId,
    targetSystemId: input.targetSystemId,
    sourceHandleId: input.sourceHandleId,
    targetHandleId: input.targetHandleId,
    type,
    direction: input.direction ?? 'forward',
    kind: type,
  };
}

export function createSystemDoc(input?: Partial<Omit<SystemDoc, 'id' | 'createdAt' | 'updatedAt'>>): SystemDoc {
  return {
    ...createRecordBase(),
    title: input?.title ?? 'Новый документ',
    content: input?.content ?? '',
  };
}

export function createApiEndpoint(input?: Partial<Omit<ApiEndpoint, 'id' | 'createdAt' | 'updatedAt'>>): ApiEndpoint {
  return {
    ...createRecordBase(),
    name: input?.name ?? 'Новый endpoint',
    method: (input?.method as HttpMethod | undefined) ?? 'GET',
    route: input?.route ?? '',
    description: input?.description ?? '',
    requestSummary: input?.requestSummary ?? '',
    responseSummary: input?.responseSummary ?? '',
    authRequired: input?.authRequired ?? false,
    tags: [...(input?.tags ?? [])],
  };
}

export function createDatabaseInfo(input?: Partial<Omit<DatabaseInfo, 'id' | 'createdAt' | 'updatedAt'>>): DatabaseInfo {
  return {
    ...createRecordBase(),
    name: input?.name ?? 'Новая база данных',
    engine: input?.engine ?? '',
    description: input?.description ?? '',
    hostOrServer: input?.hostOrServer ?? '',
    databaseName: input?.databaseName ?? '',
    schemas: [...(input?.schemas ?? [])],
    connectionConfigId: input?.connectionConfigId ?? '',
    connectionConfigKey: input?.connectionConfigKey ?? '',
    purpose: input?.purpose ?? '',
    environment: input?.environment ?? '',
    owner: input?.owner ?? '',
    backupNotes: input?.backupNotes ?? '',
    accessNotes: input?.accessNotes ?? '',
    notes: input?.notes ?? '',
  };
}

export function createStoredProcedureInfo(
  input?: Partial<Omit<StoredProcedureInfo, 'id' | 'createdAt' | 'updatedAt'>>,
): StoredProcedureInfo {
  return {
    ...createRecordBase(),
    name: input?.name ?? 'Новая процедура',
    linkedDatabaseId: input?.linkedDatabaseId ?? '',
    linkedDatabaseName: input?.linkedDatabaseName ?? '',
    description: input?.description ?? '',
    parametersSummary: input?.parametersSummary ?? '',
    resultSummary: input?.resultSummary ?? '',
    usageType: (input?.usageType as ProcedureUsageType | undefined) ?? 'unknown',
    calledBy: createDefaultStoredProcedureCallerRefs(input?.calledBy),
    riskLevel: input?.riskLevel ?? 'medium',
    notes: input?.notes ?? '',
  };
}

export function createJobInfo(input?: Partial<Omit<JobInfo, 'id' | 'createdAt' | 'updatedAt'>>): JobInfo {
  return {
    ...createRecordBase(),
    name: input?.name ?? 'Новая job',
    type: (input?.type as JobType | undefined) ?? 'custom',
    schedule: input?.schedule ?? '',
    description: input?.description ?? '',
    criticality: input?.criticality ?? 'medium',
    status: input?.status ?? '',
    runsOn: input?.runsOn ?? '',
    triggerType: (input?.triggerType as JobTriggerType | undefined) ?? 'unknown',
    relatedSystems: [...(input?.relatedSystems ?? [])],
    relatedDatabases: [...(input?.relatedDatabases ?? [])],
    relatedProcedures: [...(input?.relatedProcedures ?? [])],
    relatedConfigs: [...(input?.relatedConfigs ?? [])],
    failureImpact: input?.failureImpact ?? '',
    recoveryNotes: input?.recoveryNotes ?? '',
    loggingNotes: input?.loggingNotes ?? '',
    owner: input?.owner ?? '',
    notes: input?.notes ?? '',
  };
}

export function createConfigEntry(input?: Partial<Omit<ConfigEntry, 'id' | 'createdAt' | 'updatedAt'>>): ConfigEntry {
  return {
    ...createRecordBase(),
    key: input?.key ?? 'NEW_KEY',
    description: input?.description ?? '',
    environment: input?.environment ?? '',
    required: input?.required ?? false,
    secret: input?.secret ?? false,
    sampleValue: input?.sampleValue ?? '',
    source: input?.source ?? '',
    category: (input?.category as ConfigCategory | undefined) ?? 'other',
    usedBy: createDefaultConfigUsageRefs(input?.usedBy),
    formatHint: input?.formatHint ?? '',
    defaultValueExample: input?.defaultValueExample ?? '',
    notes: input?.notes ?? '',
  };
}

export function createIntegrationInfo(
  input?: Partial<Omit<IntegrationInfo, 'id' | 'createdAt' | 'updatedAt'>>,
): IntegrationInfo {
  const normalizedProtocol = typeof input?.protocol === 'string' ? input.protocol.toLowerCase() : '';
  const rawDirection = input?.direction as string | undefined;
  const normalizedDirection =
    rawDirection === 'incoming'
      ? 'inbound'
      : rawDirection === 'outgoing'
        ? 'outbound'
        : rawDirection;

  return {
    ...createRecordBase(),
    name: input?.name ?? 'Новая интеграция',
    targetSystemId: input?.targetSystemId ?? '',
    targetDisplayName: input?.targetDisplayName ?? '',
    protocol: (INTEGRATION_PROTOCOLS.includes(normalizedProtocol as IntegrationProtocol)
      ? normalizedProtocol
      : 'other') as IntegrationProtocol,
    direction: (normalizedDirection as IntegrationDirection | undefined) ?? 'outbound',
    endpointOrPath: input?.endpointOrPath ?? '',
    operationName: input?.operationName ?? '',
    description: input?.description ?? '',
    payloadSummary: input?.payloadSummary ?? '',
    authType: input?.authType ?? '',
    relatedConfigs: [...(input?.relatedConfigs ?? [])],
    relatedApis: [...(input?.relatedApis ?? [])],
    failureImpact: input?.failureImpact ?? '',
    retryBehavior: input?.retryBehavior ?? '',
    timeoutNotes: input?.timeoutNotes ?? '',
    criticality: input?.criticality ?? 'medium',
    notes: input?.notes ?? '',
  };
}

export function createEmptyProjectFile(project: Project) {
  return {
    formatVersion: SUPPORTED_FORMAT_VERSION,
    project,
  };
}
