import { z } from 'zod';

export const SUPPORTED_FORMAT_VERSION = 5 as const;

export const SYSTEM_TYPES = ['backend', 'frontend', 'database', 'external', 'job', 'file-storage'] as const;
export const RELATION_TYPES = ['http', 'db', 'file', 'queue', 'config', 'stored-proc', 'manual'] as const;
export const RELATION_DIRECTIONS = ['forward', 'bidirectional'] as const;
export const SYSTEM_CRITICALITIES = ['low', 'medium', 'high', 'critical'] as const;
export const SYSTEM_STATUSES = ['draft', 'active', 'maintenance', 'deprecated'] as const;
export const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
export const PROCEDURE_USAGE_TYPES = ['read', 'write', 'mixed', 'unknown'] as const;
export const JOB_TYPES = ['sql-agent', 'windows-task', 'hangfire', 'quartz', 'service', 'cron', 'custom'] as const;
export const JOB_TRIGGER_TYPES = ['scheduled', 'manual', 'event-based', 'startup', 'unknown'] as const;
export const CONFIG_CATEGORIES = [
  'database',
  'api',
  'auth',
  'file-path',
  'scheduler',
  'feature-flag',
  'messaging',
  'other',
] as const;
export const INTEGRATION_PROTOCOLS = [
  'http',
  'https',
  'db',
  'file',
  'ftp',
  'sftp',
  'queue',
  'email',
  'manual',
  'other',
] as const;
export const INTEGRATION_DIRECTIONS = ['inbound', 'outbound', 'bidirectional'] as const;

export type EntityMetadata = Record<string, unknown>;
export type SystemType = (typeof SYSTEM_TYPES)[number];
export type RelationType = (typeof RELATION_TYPES)[number];
export type RelationDirection = (typeof RELATION_DIRECTIONS)[number];
export type SystemCriticality = (typeof SYSTEM_CRITICALITIES)[number];
export type SystemStatus = (typeof SYSTEM_STATUSES)[number];
export type HttpMethod = (typeof HTTP_METHODS)[number];
export type ProcedureUsageType = (typeof PROCEDURE_USAGE_TYPES)[number];
export type JobType = (typeof JOB_TYPES)[number];
export type JobTriggerType = (typeof JOB_TRIGGER_TYPES)[number];
export type ConfigCategory = (typeof CONFIG_CATEGORIES)[number];
export type IntegrationProtocol = (typeof INTEGRATION_PROTOCOLS)[number];
export type IntegrationDirection = (typeof INTEGRATION_DIRECTIONS)[number];

const isoDateSchema = z.string().datetime({ offset: true });
const idSchema = z.string().min(1);
const metadataSchema = z.record(z.string(), z.unknown()).default({});
const stringArraySchema = z.array(z.string()).default([]);

const positionSchema = z.object({
  x: z.number(),
  y: z.number(),
});

const systemTypeSchema = z.enum(SYSTEM_TYPES);
const relationTypeSchema = z.enum(RELATION_TYPES);
const relationDirectionSchema = z.enum(RELATION_DIRECTIONS);
const criticalitySchema = z.enum(SYSTEM_CRITICALITIES);
const systemStatusSchema = z.enum(SYSTEM_STATUSES);
const httpMethodSchema = z.enum(HTTP_METHODS);
const procedureUsageTypeSchema = z.enum(PROCEDURE_USAGE_TYPES);
const jobTypeSchema = z.enum(JOB_TYPES);
const jobTriggerTypeSchema = z.enum(JOB_TRIGGER_TYPES);
const configCategorySchema = z.enum(CONFIG_CATEGORIES);
const integrationProtocolSchema = z.enum(INTEGRATION_PROTOCOLS);
const integrationDirectionSchema = z.enum(INTEGRATION_DIRECTIONS);

const procedureCallerRefsSchema = z
  .object({
    jobIds: stringArraySchema,
    integrationIds: stringArraySchema,
    backendRefs: stringArraySchema,
  })
  .default({
    jobIds: [],
    integrationIds: [],
    backendRefs: [],
  });

const configUsageRefsSchema = z
  .object({
    integrationIds: stringArraySchema,
    databaseIds: stringArraySchema,
    jobIds: stringArraySchema,
    backendRefs: stringArraySchema,
    textRefs: stringArraySchema,
  })
  .default({
    integrationIds: [],
    databaseIds: [],
    jobIds: [],
    backendRefs: [],
    textRefs: [],
  });

export const timestampedEntitySchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    description: z.string().default(''),
    metadata: metadataSchema,
    createdAt: isoDateSchema,
    updatedAt: isoDateSchema,
  })
  .passthrough();

const recordSchema = z.object({
  id: idSchema,
  createdAt: isoDateSchema,
  updatedAt: isoDateSchema,
});

export const noteSchema = timestampedEntitySchema.extend({
  tags: stringArraySchema,
});

export const tagSchema = timestampedEntitySchema.extend({
  color: z.string().min(1).optional(),
});

const processBlockKindSchema = z.enum(['step', 'decision', 'note', 'action']);
const processLinkKindSchema = z.enum(['flow', 'decision', 'handoff', 'manual']);

export const repositoryInfoSchema = z.object({
  url: z.string().default(''),
  branch: z.string().default(''),
});

export const runtimeInfoSchema = z.object({
  platform: z.string().default(''),
  framework: z.string().default(''),
  hosting: z.string().default(''),
});

export const deploymentInfoSchema = z.object({
  server: z.string().default(''),
  path: z.string().default(''),
  site: z.string().default(''),
  appPool: z.string().default(''),
});

export const systemDocSchema = recordSchema.extend({
  title: z.string().min(1),
  content: z.string().default(''),
});

export const backendInfoSchema = z.object({
  solutionPath: z.string().default(''),
  projectPaths: stringArraySchema,
  techStack: stringArraySchema,
  entryPoints: stringArraySchema,
  backgroundServices: stringArraySchema,
  comments: z.string().default(''),
});

export const apiEndpointSchema = recordSchema.extend({
  name: z.string().min(1),
  method: httpMethodSchema.default('GET'),
  route: z.string().default(''),
  description: z.string().default(''),
  requestSummary: z.string().default(''),
  responseSummary: z.string().default(''),
  authRequired: z.boolean().default(false),
  tags: stringArraySchema,
});

export const databaseInfoSchema = recordSchema.extend({
  name: z.string().min(1),
  engine: z.string().default(''),
  description: z.string().default(''),
  hostOrServer: z.string().default(''),
  databaseName: z.string().default(''),
  schemas: stringArraySchema,
  connectionConfigId: z.string().default(''),
  connectionConfigKey: z.string().default(''),
  purpose: z.string().default(''),
  environment: z.string().default(''),
  owner: z.string().default(''),
  backupNotes: z.string().default(''),
  accessNotes: z.string().default(''),
  notes: z.string().default(''),
});

export const storedProcedureInfoSchema = recordSchema.extend({
  name: z.string().min(1),
  linkedDatabaseId: z.string().default(''),
  linkedDatabaseName: z.string().default(''),
  description: z.string().default(''),
  parametersSummary: z.string().default(''),
  resultSummary: z.string().default(''),
  usageType: procedureUsageTypeSchema.default('unknown'),
  calledBy: procedureCallerRefsSchema,
  riskLevel: criticalitySchema.default('medium'),
  notes: z.string().default(''),
});

export const jobInfoSchema = recordSchema.extend({
  name: z.string().min(1),
  type: jobTypeSchema.default('custom'),
  schedule: z.string().default(''),
  description: z.string().default(''),
  criticality: criticalitySchema.default('medium'),
  status: z.string().default(''),
  runsOn: z.string().default(''),
  triggerType: jobTriggerTypeSchema.default('unknown'),
  relatedSystems: stringArraySchema,
  relatedDatabases: stringArraySchema,
  relatedProcedures: stringArraySchema,
  relatedConfigs: stringArraySchema,
  failureImpact: z.string().default(''),
  recoveryNotes: z.string().default(''),
  loggingNotes: z.string().default(''),
  owner: z.string().default(''),
  notes: z.string().default(''),
});

export const configEntrySchema = recordSchema.extend({
  key: z.string().min(1),
  description: z.string().default(''),
  environment: z.string().default(''),
  required: z.boolean().default(false),
  secret: z.boolean().default(false),
  sampleValue: z.string().default(''),
  source: z.string().default(''),
  category: configCategorySchema.default('other'),
  usedBy: configUsageRefsSchema,
  formatHint: z.string().default(''),
  defaultValueExample: z.string().default(''),
  notes: z.string().default(''),
});

export const integrationInfoSchema = recordSchema.extend({
  name: z.string().min(1),
  targetSystemId: z.string().default(''),
  targetDisplayName: z.string().default(''),
  protocol: integrationProtocolSchema.default('other'),
  direction: integrationDirectionSchema.default('outbound'),
  endpointOrPath: z.string().default(''),
  operationName: z.string().default(''),
  description: z.string().default(''),
  payloadSummary: z.string().default(''),
  authType: z.string().default(''),
  relatedConfigs: stringArraySchema,
  relatedApis: stringArraySchema,
  failureImpact: z.string().default(''),
  retryBehavior: z.string().default(''),
  timeoutNotes: z.string().default(''),
  criticality: criticalitySchema.default('medium'),
  notes: z.string().default(''),
});

export const relationSchema = z
  .object({
    id: idSchema,
    name: z.string(),
    description: z.string().default(''),
    metadata: metadataSchema,
    createdAt: isoDateSchema,
    updatedAt: isoDateSchema,
    sourceSystemId: idSchema,
    targetSystemId: idSchema,
    sourceHandleId: z.string().min(1).optional(),
    targetHandleId: z.string().min(1).optional(),
    type: relationTypeSchema.default('manual'),
    direction: relationDirectionSchema.default('forward'),
    kind: z.string().min(1).optional(),
  })
  .passthrough();

export const processBlockSchema = recordSchema.extend({
  title: z.string().min(1),
  content: z.string().default(''),
  kind: processBlockKindSchema.default('step'),
  position: positionSchema.default({ x: 0, y: 0 }),
  width: z.number().positive().default(260),
  height: z.number().positive().default(160),
  relatedSystemIds: stringArraySchema,
  tags: stringArraySchema,
});

export const processLinkSchema = recordSchema.extend({
  label: z.string().default(''),
  description: z.string().default(''),
  sourceBlockId: idSchema,
  targetBlockId: idSchema,
  kind: processLinkKindSchema.default('flow'),
});

export const businessProcessSchema = timestampedEntitySchema.extend({
  relatedSystemIds: stringArraySchema,
  blocks: z.array(processBlockSchema).default([]),
  links: z.array(processLinkSchema).default([]),
  notes: z.array(noteSchema).default([]),
});

export const systemSchema = timestampedEntitySchema.extend({
  type: systemTypeSchema.default('backend'),
  tags: stringArraySchema,
  position: positionSchema.default({ x: 0, y: 0 }),
  owners: stringArraySchema,
  environments: stringArraySchema,
  repository: repositoryInfoSchema.default({ url: '', branch: '' }),
  runtime: runtimeInfoSchema.default({ platform: '', framework: '', hosting: '' }),
  deployment: deploymentInfoSchema.default({ server: '', path: '', site: '', appPool: '' }),
  criticality: criticalitySchema.default('medium'),
  status: systemStatusSchema.default('draft'),
  lastUpdatedAt: z.string().default(''),
  docs: z.array(systemDocSchema).default([]),
  backendInfo: backendInfoSchema.default({
    solutionPath: '',
    projectPaths: [],
    techStack: [],
    entryPoints: [],
    backgroundServices: [],
    comments: '',
  }),
  apiEndpoints: z.array(apiEndpointSchema).default([]),
  databases: z.array(databaseInfoSchema).default([]),
  procedures: z.array(storedProcedureInfoSchema).default([]),
  jobs: z.array(jobInfoSchema).default([]),
  configs: z.array(configEntrySchema).default([]),
  integrations: z.array(integrationInfoSchema).default([]),
  notes: z.array(noteSchema).default([]),
});

export const projectSchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    description: z.string().default(''),
    metadata: metadataSchema,
    createdAt: isoDateSchema,
    updatedAt: isoDateSchema,
    systems: z.array(systemSchema).default([]),
    relations: z.array(relationSchema).default([]),
    processes: z.array(businessProcessSchema).default([]),
    notes: z.array(noteSchema).default([]),
    tags: z.array(tagSchema).default([]),
  })
  .passthrough();

export const archkitProjectFileSchema = z
  .object({
    formatVersion: z.number().int().positive(),
    project: projectSchema,
  })
  .passthrough();

export type Note = z.infer<typeof noteSchema>;
export type Tag = z.infer<typeof tagSchema>;
export type ProcessBlockKind = z.infer<typeof processBlockKindSchema>;
export type ProcessLinkKind = z.infer<typeof processLinkKindSchema>;
export type ProcessBlock = z.infer<typeof processBlockSchema>;
export type ProcessLink = z.infer<typeof processLinkSchema>;
export type BusinessProcess = z.infer<typeof businessProcessSchema>;
export type RepositoryInfo = z.infer<typeof repositoryInfoSchema>;
export type RuntimeInfo = z.infer<typeof runtimeInfoSchema>;
export type DeploymentInfo = z.infer<typeof deploymentInfoSchema>;
export type SystemDoc = z.infer<typeof systemDocSchema>;
export type BackendInfo = z.infer<typeof backendInfoSchema>;
export type ApiEndpoint = z.infer<typeof apiEndpointSchema>;
export type DatabaseInfo = z.infer<typeof databaseInfoSchema>;
export type StoredProcedureCallerRefs = z.infer<typeof procedureCallerRefsSchema>;
export type StoredProcedureInfo = z.infer<typeof storedProcedureInfoSchema>;
export type JobInfo = z.infer<typeof jobInfoSchema>;
export type ConfigUsageRefs = z.infer<typeof configUsageRefsSchema>;
export type ConfigEntry = z.infer<typeof configEntrySchema>;
export type IntegrationInfo = z.infer<typeof integrationInfoSchema>;
export type System = z.infer<typeof systemSchema>;
export type Relation = z.infer<typeof relationSchema>;
export type Project = z.infer<typeof projectSchema>;
export type ArchkitProjectFile = z.infer<typeof archkitProjectFileSchema>;
