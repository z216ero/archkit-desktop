import { z } from 'zod';
import type { Project, RelationDirection, RelationType, System, SystemCriticality, SystemStatus, SystemType } from './domain';
import { RELATION_DIRECTIONS, RELATION_TYPES, SYSTEM_CRITICALITIES, SYSTEM_STATUSES, SYSTEM_TYPES } from './domain';
import type { SystemDetailsTab, WorkspaceTab } from './workspace';

const positionSchema = z.object({
  x: z.number(),
  y: z.number(),
});

const repositoryInfoPatchSchema = z
  .object({
    url: z.string().optional(),
    branch: z.string().optional(),
  })
  .strict();

const runtimeInfoPatchSchema = z
  .object({
    platform: z.string().optional(),
    framework: z.string().optional(),
    hosting: z.string().optional(),
  })
  .strict();

const deploymentInfoPatchSchema = z
  .object({
    server: z.string().optional(),
    path: z.string().optional(),
    site: z.string().optional(),
    appPool: z.string().optional(),
  })
  .strict();

function hasOwnKeys(value: Record<string, unknown>) {
  return Object.keys(value).length > 0;
}

export const createProjectCommandPayloadSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    description: z.string().optional(),
  })
  .strict();

export const openProjectCommandPayloadSchema = z
  .object({
    filePath: z.string().min(1),
  })
  .strict();

export const saveProjectCommandPayloadSchema = z
  .object({
    filePath: z.string().min(1).optional(),
  })
  .strict();

export const createSystemCommandPayloadSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    description: z.string().optional(),
    type: z.enum(SYSTEM_TYPES).optional(),
    tags: z.array(z.string()).optional(),
    position: positionSchema.optional(),
  })
  .strict();

export const updateSystemChangesSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    description: z.string().optional(),
    type: z.enum(SYSTEM_TYPES).optional(),
    tags: z.array(z.string()).optional(),
    position: positionSchema.optional(),
    owners: z.array(z.string()).optional(),
    environments: z.array(z.string()).optional(),
    repository: repositoryInfoPatchSchema.optional(),
    runtime: runtimeInfoPatchSchema.optional(),
    deployment: deploymentInfoPatchSchema.optional(),
    backendInfo: z
      .object({
        solutionPath: z.string().optional(),
        projectPaths: z.array(z.string()).optional(),
        techStack: z.array(z.string()).optional(),
        entryPoints: z.array(z.string()).optional(),
        backgroundServices: z.array(z.string()).optional(),
        comments: z.string().optional(),
      })
      .strict()
      .optional(),
    criticality: z.enum(SYSTEM_CRITICALITIES).optional(),
    status: z.enum(SYSTEM_STATUSES).optional(),
    lastUpdatedAt: z.string().optional(),
  })
  .strict()
  .refine(hasOwnKeys, {
    message: 'Нужно передать хотя бы одно изменение.',
  });

export const updateSystemCommandPayloadSchema = z
  .object({
    systemId: z.string().min(1),
    changes: updateSystemChangesSchema,
  })
  .strict();

export const deleteSystemCommandPayloadSchema = z
  .object({
    systemId: z.string().min(1),
  })
  .strict();

export const createRelationCommandPayloadSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    sourceSystemId: z.string().min(1).optional(),
    targetSystemId: z.string().min(1).optional(),
    sourceHandleId: z.string().min(1).optional(),
    targetHandleId: z.string().min(1).optional(),
    type: z.enum(RELATION_TYPES).optional(),
    direction: z.enum(RELATION_DIRECTIONS).optional(),
    description: z.string().optional(),
  })
  .strict();

export const updateRelationChangesSchema = z
  .object({
    name: z.string().optional(),
    description: z.string().optional(),
    type: z.enum(RELATION_TYPES).optional(),
    direction: z.enum(RELATION_DIRECTIONS).optional(),
    sourceSystemId: z.string().min(1).optional(),
    targetSystemId: z.string().min(1).optional(),
    sourceHandleId: z.string().min(1).optional(),
    targetHandleId: z.string().min(1).optional(),
  })
  .strict()
  .refine(hasOwnKeys, {
    message: 'Нужно передать хотя бы одно изменение.',
  });

export const updateRelationCommandPayloadSchema = z
  .object({
    relationId: z.string().min(1),
    changes: updateRelationChangesSchema,
  })
  .strict();

export const deleteRelationCommandPayloadSchema = z
  .object({
    relationId: z.string().min(1),
  })
  .strict();

export const openSystemTabCommandPayloadSchema = z
  .object({
    systemId: z.string().min(1),
    tab: z
      .enum(['overview', 'docs', 'backend', 'api', 'database', 'procedures', 'jobs', 'configs', 'integrations', 'notes'])
      .optional(),
  })
  .strict();

export const closeTabCommandPayloadSchema = z
  .object({
    tabId: z.string().min(1),
  })
  .strict();

export const setActiveTabCommandPayloadSchema = z
  .object({
    tabId: z.string().min(1),
  })
  .strict();

export const openLandscapeTabCommandPayloadSchema = z.object({}).strict();

export const entityMetadataSchema = z.record(z.string(), z.unknown()).optional();

export const systemDocCreateSchema = z
  .object({
    systemId: z.string().min(1),
    title: z.string().trim().min(1).optional(),
    content: z.string().optional(),
  })
  .strict();

export const systemDocUpdateSchema = z
  .object({
    systemId: z.string().min(1),
    docId: z.string().min(1),
    changes: z
      .object({
        title: z.string().trim().min(1).optional(),
        content: z.string().optional(),
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const apiEndpointCreateSchema = z
  .object({
    systemId: z.string().min(1),
    name: z.string().trim().min(1).optional(),
    method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).optional(),
    route: z.string().optional(),
    description: z.string().optional(),
    requestSummary: z.string().optional(),
    responseSummary: z.string().optional(),
    authRequired: z.boolean().optional(),
    tags: z.array(z.string()).optional(),
  })
  .strict();

export const apiEndpointUpdateSchema = z
  .object({
    systemId: z.string().min(1),
    endpointId: z.string().min(1),
    changes: z
      .object({
        name: z.string().trim().min(1).optional(),
        method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).optional(),
        route: z.string().optional(),
        description: z.string().optional(),
        requestSummary: z.string().optional(),
        responseSummary: z.string().optional(),
        authRequired: z.boolean().optional(),
        tags: z.array(z.string()).optional(),
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const databaseCreateSchema = z
  .object({
    systemId: z.string().min(1),
    name: z.string().trim().min(1).optional(),
    engine: z.string().optional(),
    description: z.string().optional(),
    hostOrServer: z.string().optional(),
    databaseName: z.string().optional(),
    schemas: z.array(z.string()).optional(),
    connectionConfigId: z.string().optional(),
    connectionConfigKey: z.string().optional(),
    purpose: z.string().optional(),
    environment: z.string().optional(),
    owner: z.string().optional(),
    backupNotes: z.string().optional(),
    accessNotes: z.string().optional(),
    notes: z.string().optional(),
  })
  .strict();

export const databaseUpdateSchema = z
  .object({
    systemId: z.string().min(1),
    databaseId: z.string().min(1),
    changes: z
      .object({
        name: z.string().trim().min(1).optional(),
        engine: z.string().optional(),
        description: z.string().optional(),
        hostOrServer: z.string().optional(),
        databaseName: z.string().optional(),
        schemas: z.array(z.string()).optional(),
        connectionConfigId: z.string().optional(),
        connectionConfigKey: z.string().optional(),
        purpose: z.string().optional(),
        environment: z.string().optional(),
        owner: z.string().optional(),
        backupNotes: z.string().optional(),
        accessNotes: z.string().optional(),
        notes: z.string().optional(),
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const procedureCreateSchema = z
  .object({
    systemId: z.string().min(1),
    name: z.string().trim().min(1).optional(),
    linkedDatabaseId: z.string().optional(),
    linkedDatabaseName: z.string().optional(),
    description: z.string().optional(),
    parametersSummary: z.string().optional(),
    resultSummary: z.string().optional(),
    usageType: z.enum(['read', 'write', 'mixed', 'unknown']).optional(),
    riskLevel: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    notes: z.string().optional(),
  })
  .strict();

export const procedureUpdateSchema = z
  .object({
    systemId: z.string().min(1),
    procedureId: z.string().min(1),
    changes: z
      .object({
        name: z.string().trim().min(1).optional(),
        linkedDatabaseId: z.string().optional(),
        linkedDatabaseName: z.string().optional(),
        description: z.string().optional(),
        parametersSummary: z.string().optional(),
        resultSummary: z.string().optional(),
        usageType: z.enum(['read', 'write', 'mixed', 'unknown']).optional(),
        riskLevel: z.enum(['low', 'medium', 'high', 'critical']).optional(),
        notes: z.string().optional(),
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const jobCreateSchema = z
  .object({
    systemId: z.string().min(1),
    name: z.string().trim().min(1).optional(),
    type: z.enum(['sql-agent', 'windows-task', 'hangfire', 'quartz', 'service', 'cron', 'custom']).optional(),
    schedule: z.string().optional(),
    description: z.string().optional(),
    criticality: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    status: z.string().optional(),
    runsOn: z.string().optional(),
    triggerType: z.enum(['scheduled', 'manual', 'event-based', 'startup', 'unknown']).optional(),
    relatedSystems: z.array(z.string()).optional(),
    relatedDatabases: z.array(z.string()).optional(),
    relatedProcedures: z.array(z.string()).optional(),
    relatedConfigs: z.array(z.string()).optional(),
    failureImpact: z.string().optional(),
    recoveryNotes: z.string().optional(),
    loggingNotes: z.string().optional(),
    owner: z.string().optional(),
    notes: z.string().optional(),
  })
  .strict();

export const jobUpdateSchema = z
  .object({
    systemId: z.string().min(1),
    jobId: z.string().min(1),
    changes: z
      .object({
        name: z.string().trim().min(1).optional(),
        type: z.enum(['sql-agent', 'windows-task', 'hangfire', 'quartz', 'service', 'cron', 'custom']).optional(),
        schedule: z.string().optional(),
        description: z.string().optional(),
        criticality: z.enum(['low', 'medium', 'high', 'critical']).optional(),
        status: z.string().optional(),
        runsOn: z.string().optional(),
        triggerType: z.enum(['scheduled', 'manual', 'event-based', 'startup', 'unknown']).optional(),
        relatedSystems: z.array(z.string()).optional(),
        relatedDatabases: z.array(z.string()).optional(),
        relatedProcedures: z.array(z.string()).optional(),
        relatedConfigs: z.array(z.string()).optional(),
        failureImpact: z.string().optional(),
        recoveryNotes: z.string().optional(),
        loggingNotes: z.string().optional(),
        owner: z.string().optional(),
        notes: z.string().optional(),
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const configCreateSchema = z
  .object({
    systemId: z.string().min(1),
    key: z.string().trim().min(1).optional(),
    description: z.string().optional(),
    environment: z.string().optional(),
    required: z.boolean().optional(),
    secret: z.boolean().optional(),
    sampleValue: z.string().optional(),
    source: z.string().optional(),
    category: z.enum(['database', 'api', 'auth', 'file-path', 'scheduler', 'feature-flag', 'messaging', 'other']).optional(),
    formatHint: z.string().optional(),
    defaultValueExample: z.string().optional(),
    notes: z.string().optional(),
  })
  .strict();

export const configUpdateSchema = z
  .object({
    systemId: z.string().min(1),
    configId: z.string().min(1),
    changes: z
      .object({
        key: z.string().trim().min(1).optional(),
        description: z.string().optional(),
        environment: z.string().optional(),
        required: z.boolean().optional(),
        secret: z.boolean().optional(),
        sampleValue: z.string().optional(),
        source: z.string().optional(),
        category: z.enum(['database', 'api', 'auth', 'file-path', 'scheduler', 'feature-flag', 'messaging', 'other']).optional(),
        formatHint: z.string().optional(),
        defaultValueExample: z.string().optional(),
        notes: z.string().optional(),
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const integrationCreateSchema = z
  .object({
    systemId: z.string().min(1),
    name: z.string().trim().min(1).optional(),
    targetSystemId: z.string().optional(),
    targetDisplayName: z.string().optional(),
    protocol: z.enum(['http', 'https', 'db', 'file', 'ftp', 'sftp', 'queue', 'email', 'manual', 'other']).optional(),
    direction: z.enum(['inbound', 'outbound', 'bidirectional']).optional(),
    endpointOrPath: z.string().optional(),
    operationName: z.string().optional(),
    description: z.string().optional(),
    payloadSummary: z.string().optional(),
    authType: z.string().optional(),
    relatedConfigs: z.array(z.string()).optional(),
    relatedApis: z.array(z.string()).optional(),
    failureImpact: z.string().optional(),
    retryBehavior: z.string().optional(),
    timeoutNotes: z.string().optional(),
    criticality: z.enum(['low', 'medium', 'high', 'critical']).optional(),
    notes: z.string().optional(),
  })
  .strict();

export const integrationUpdateSchema = z
  .object({
    systemId: z.string().min(1),
    integrationId: z.string().min(1),
    changes: z
      .object({
        name: z.string().trim().min(1).optional(),
        targetSystemId: z.string().optional(),
        targetDisplayName: z.string().optional(),
        protocol: z.enum(['http', 'https', 'db', 'file', 'ftp', 'sftp', 'queue', 'email', 'manual', 'other']).optional(),
        direction: z.enum(['inbound', 'outbound', 'bidirectional']).optional(),
        endpointOrPath: z.string().optional(),
        operationName: z.string().optional(),
        description: z.string().optional(),
        payloadSummary: z.string().optional(),
        authType: z.string().optional(),
        relatedConfigs: z.array(z.string()).optional(),
        relatedApis: z.array(z.string()).optional(),
        failureImpact: z.string().optional(),
        retryBehavior: z.string().optional(),
        timeoutNotes: z.string().optional(),
        criticality: z.enum(['low', 'medium', 'high', 'critical']).optional(),
        notes: z.string().optional(),
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const noteCreateSchema = z
  .object({
    systemId: z.string().min(1),
    name: z.string().trim().min(1).optional(),
    description: z.string().optional(),
    tags: z.array(z.string()).optional(),
    metadata: entityMetadataSchema,
  })
  .strict();

export const noteUpdateSchema = z
  .object({
    systemId: z.string().min(1),
    noteId: z.string().min(1),
    changes: z
      .object({
        name: z.string().trim().min(1).optional(),
        description: z.string().optional(),
        tags: z.array(z.string()).optional(),
        metadata: entityMetadataSchema,
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const projectNoteCreateSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    description: z.string().optional(),
    tags: z.array(z.string()).optional(),
    metadata: entityMetadataSchema,
  })
  .strict();

export const projectNoteUpdateSchema = z
  .object({
    noteId: z.string().min(1),
    changes: z
      .object({
        name: z.string().trim().min(1).optional(),
        description: z.string().optional(),
        tags: z.array(z.string()).optional(),
        metadata: entityMetadataSchema,
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const businessProcessCreateSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    description: z.string().optional(),
    relatedSystemIds: z.array(z.string()).optional(),
    metadata: entityMetadataSchema,
  })
  .strict();

export const businessProcessUpdateSchema = z
  .object({
    processId: z.string().min(1),
    changes: z
      .object({
        name: z.string().trim().min(1).optional(),
        description: z.string().optional(),
        relatedSystemIds: z.array(z.string()).optional(),
        metadata: entityMetadataSchema,
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const processNoteCreateSchema = z
  .object({
    processId: z.string().min(1),
    name: z.string().trim().min(1).optional(),
    description: z.string().optional(),
    tags: z.array(z.string()).optional(),
    metadata: entityMetadataSchema,
  })
  .strict();

export const processNoteUpdateSchema = z
  .object({
    processId: z.string().min(1),
    noteId: z.string().min(1),
    changes: z
      .object({
        name: z.string().trim().min(1).optional(),
        description: z.string().optional(),
        tags: z.array(z.string()).optional(),
        metadata: entityMetadataSchema,
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'РќСѓР¶РЅРѕ РїРµСЂРµРґР°С‚СЊ С…РѕС‚СЏ Р±С‹ РѕРґРЅРѕ РёР·РјРµРЅРµРЅРёРµ.',
      }),
  })
  .strict();

export const processBlockCreateSchema = z
  .object({
    processId: z.string().min(1),
    title: z.string().trim().min(1).optional(),
    content: z.string().optional(),
    kind: z.enum(['step', 'decision', 'note', 'action']).optional(),
    position: z
      .object({
        x: z.number(),
        y: z.number(),
      })
      .optional(),
    width: z.number().positive().optional(),
    height: z.number().positive().optional(),
    relatedSystemIds: z.array(z.string()).optional(),
    tags: z.array(z.string()).optional(),
  })
  .strict();

export const processBlockUpdateSchema = z
  .object({
    processId: z.string().min(1),
    blockId: z.string().min(1),
    changes: z
      .object({
        title: z.string().trim().min(1).optional(),
        content: z.string().optional(),
        kind: z.enum(['step', 'decision', 'note', 'action']).optional(),
        position: z
          .object({
            x: z.number(),
            y: z.number(),
          })
          .optional(),
        width: z.number().positive().optional(),
        height: z.number().positive().optional(),
        relatedSystemIds: z.array(z.string()).optional(),
        tags: z.array(z.string()).optional(),
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const processLinkCreateSchema = z
  .object({
    processId: z.string().min(1),
    sourceBlockId: z.string().min(1),
    targetBlockId: z.string().min(1),
    label: z.string().optional(),
    description: z.string().optional(),
    kind: z.enum(['flow', 'decision', 'handoff', 'manual']).optional(),
  })
  .strict();

export const processLinkUpdateSchema = z
  .object({
    processId: z.string().min(1),
    linkId: z.string().min(1),
    changes: z
      .object({
        label: z.string().optional(),
        description: z.string().optional(),
        sourceBlockId: z.string().min(1).optional(),
        targetBlockId: z.string().min(1).optional(),
        kind: z.enum(['flow', 'decision', 'handoff', 'manual']).optional(),
      })
      .strict()
      .refine(hasOwnKeys, {
        message: 'Нужно передать хотя бы одно изменение.',
      }),
  })
  .strict();

export const openProjectWorkspaceTabCommandPayloadSchema = z.object({}).strict();

export const updateProjectMetadataCommandPayloadSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    description: z.string().optional(),
    metadata: entityMetadataSchema,
  })
  .strict()
  .refine(hasOwnKeys, {
    message: 'Нужно передать хотя бы одно изменение.',
  });

export type CreateProjectCommandPayload = z.infer<typeof createProjectCommandPayloadSchema>;
export type OpenProjectCommandPayload = z.infer<typeof openProjectCommandPayloadSchema>;
export type SaveProjectCommandPayload = z.infer<typeof saveProjectCommandPayloadSchema>;
export type UpdateProjectMetadataCommandPayload = z.infer<typeof updateProjectMetadataCommandPayloadSchema>;
export type CreateSystemCommandPayload = z.infer<typeof createSystemCommandPayloadSchema>;
export type UpdateSystemChanges = z.infer<typeof updateSystemChangesSchema>;
export type UpdateSystemCommandPayload = z.infer<typeof updateSystemCommandPayloadSchema>;
export type DeleteSystemCommandPayload = z.infer<typeof deleteSystemCommandPayloadSchema>;
export type CreateRelationCommandPayload = z.infer<typeof createRelationCommandPayloadSchema>;
export type UpdateRelationChanges = z.infer<typeof updateRelationChangesSchema>;
export type UpdateRelationCommandPayload = z.infer<typeof updateRelationCommandPayloadSchema>;
export type DeleteRelationCommandPayload = z.infer<typeof deleteRelationCommandPayloadSchema>;
export type OpenLandscapeTabCommandPayload = z.infer<typeof openLandscapeTabCommandPayloadSchema>;
export type OpenSystemTabCommandPayload = z.infer<typeof openSystemTabCommandPayloadSchema>;
export type CloseTabCommandPayload = z.infer<typeof closeTabCommandPayloadSchema>;
export type SetActiveTabCommandPayload = z.infer<typeof setActiveTabCommandPayloadSchema>;
export type AddSystemDocCommandPayload = z.infer<typeof systemDocCreateSchema>;
export type UpdateSystemDocCommandPayload = z.infer<typeof systemDocUpdateSchema>;
export type DeleteSystemDocCommandPayload = {
  systemId: string;
  docId: string;
};
export type AddApiEndpointCommandPayload = z.infer<typeof apiEndpointCreateSchema>;
export type UpdateApiEndpointCommandPayload = z.infer<typeof apiEndpointUpdateSchema>;
export type DeleteApiEndpointCommandPayload = {
  systemId: string;
  endpointId: string;
};
export type AddDatabaseCommandPayload = z.infer<typeof databaseCreateSchema>;
export type UpdateDatabaseCommandPayload = z.infer<typeof databaseUpdateSchema>;
export type DeleteDatabaseCommandPayload = {
  systemId: string;
  databaseId: string;
};
export type AddProcedureCommandPayload = z.infer<typeof procedureCreateSchema>;
export type UpdateProcedureCommandPayload = z.infer<typeof procedureUpdateSchema>;
export type DeleteProcedureCommandPayload = {
  systemId: string;
  procedureId: string;
};
export type AddJobCommandPayload = z.infer<typeof jobCreateSchema>;
export type UpdateJobCommandPayload = z.infer<typeof jobUpdateSchema>;
export type DeleteJobCommandPayload = {
  systemId: string;
  jobId: string;
};
export type AddConfigEntryCommandPayload = z.infer<typeof configCreateSchema>;
export type UpdateConfigEntryCommandPayload = z.infer<typeof configUpdateSchema>;
export type DeleteConfigEntryCommandPayload = {
  systemId: string;
  configId: string;
};
export type AddIntegrationCommandPayload = z.infer<typeof integrationCreateSchema>;
export type UpdateIntegrationCommandPayload = z.infer<typeof integrationUpdateSchema>;
export type DeleteIntegrationCommandPayload = {
  systemId: string;
  integrationId: string;
};
export type AddSystemNoteCommandPayload = z.infer<typeof noteCreateSchema>;
export type UpdateSystemNoteCommandPayload = z.infer<typeof noteUpdateSchema>;
export type DeleteSystemNoteCommandPayload = {
  systemId: string;
  noteId: string;
};
export type AddProjectNoteCommandPayload = z.infer<typeof projectNoteCreateSchema>;
export type UpdateProjectNoteCommandPayload = z.infer<typeof projectNoteUpdateSchema>;
export type DeleteProjectNoteCommandPayload = {
  noteId: string;
};
export type AddBusinessProcessCommandPayload = z.infer<typeof businessProcessCreateSchema>;
export type UpdateBusinessProcessCommandPayload = z.infer<typeof businessProcessUpdateSchema>;
export type DeleteBusinessProcessCommandPayload = {
  processId: string;
};
export type AddProcessNoteCommandPayload = z.infer<typeof processNoteCreateSchema>;
export type UpdateProcessNoteCommandPayload = z.infer<typeof processNoteUpdateSchema>;
export type DeleteProcessNoteCommandPayload = {
  processId: string;
  noteId: string;
};
export type AddProcessBlockCommandPayload = z.infer<typeof processBlockCreateSchema>;
export type UpdateProcessBlockCommandPayload = z.infer<typeof processBlockUpdateSchema>;
export type DeleteProcessBlockCommandPayload = {
  processId: string;
  blockId: string;
};
export type AddProcessLinkCommandPayload = z.infer<typeof processLinkCreateSchema>;
export type UpdateProcessLinkCommandPayload = z.infer<typeof processLinkUpdateSchema>;
export type DeleteProcessLinkCommandPayload = {
  processId: string;
  linkId: string;
};
export type OpenProjectWorkspaceTabCommandPayload = z.infer<typeof openProjectWorkspaceTabCommandPayloadSchema>;

export type ApplicationCommand =
  | { type: 'createProject'; payload: CreateProjectCommandPayload }
  | { type: 'openProject'; payload: OpenProjectCommandPayload }
  | { type: 'saveProject'; payload: SaveProjectCommandPayload }
  | { type: 'updateProjectMetadata'; payload: UpdateProjectMetadataCommandPayload }
  | { type: 'createSystem'; payload: CreateSystemCommandPayload }
  | { type: 'updateSystem'; payload: UpdateSystemCommandPayload }
  | { type: 'deleteSystem'; payload: DeleteSystemCommandPayload }
  | { type: 'createRelation'; payload: CreateRelationCommandPayload }
  | { type: 'updateRelation'; payload: UpdateRelationCommandPayload }
  | { type: 'deleteRelation'; payload: DeleteRelationCommandPayload }
  | { type: 'openLandscapeTab'; payload: OpenLandscapeTabCommandPayload }
  | { type: 'openSystemTab'; payload: OpenSystemTabCommandPayload }
  | { type: 'closeTab'; payload: CloseTabCommandPayload }
  | { type: 'setActiveTab'; payload: SetActiveTabCommandPayload }
  | { type: 'addSystemDoc'; payload: AddSystemDocCommandPayload }
  | { type: 'updateSystemDoc'; payload: UpdateSystemDocCommandPayload }
  | { type: 'deleteSystemDoc'; payload: DeleteSystemDocCommandPayload }
  | { type: 'addApiEndpoint'; payload: AddApiEndpointCommandPayload }
  | { type: 'updateApiEndpoint'; payload: UpdateApiEndpointCommandPayload }
  | { type: 'deleteApiEndpoint'; payload: DeleteApiEndpointCommandPayload }
  | { type: 'addDatabase'; payload: AddDatabaseCommandPayload }
  | { type: 'updateDatabase'; payload: UpdateDatabaseCommandPayload }
  | { type: 'deleteDatabase'; payload: DeleteDatabaseCommandPayload }
  | { type: 'addProcedure'; payload: AddProcedureCommandPayload }
  | { type: 'updateProcedure'; payload: UpdateProcedureCommandPayload }
  | { type: 'deleteProcedure'; payload: DeleteProcedureCommandPayload }
  | { type: 'addJob'; payload: AddJobCommandPayload }
  | { type: 'updateJob'; payload: UpdateJobCommandPayload }
  | { type: 'deleteJob'; payload: DeleteJobCommandPayload }
  | { type: 'addConfigEntry'; payload: AddConfigEntryCommandPayload }
  | { type: 'updateConfigEntry'; payload: UpdateConfigEntryCommandPayload }
  | { type: 'deleteConfigEntry'; payload: DeleteConfigEntryCommandPayload }
  | { type: 'addIntegration'; payload: AddIntegrationCommandPayload }
  | { type: 'updateIntegration'; payload: UpdateIntegrationCommandPayload }
  | { type: 'deleteIntegration'; payload: DeleteIntegrationCommandPayload }
  | { type: 'addSystemNote'; payload: AddSystemNoteCommandPayload }
  | { type: 'updateSystemNote'; payload: UpdateSystemNoteCommandPayload }
  | { type: 'deleteSystemNote'; payload: DeleteSystemNoteCommandPayload }
  | { type: 'addProjectNote'; payload: AddProjectNoteCommandPayload }
  | { type: 'updateProjectNote'; payload: UpdateProjectNoteCommandPayload }
  | { type: 'deleteProjectNote'; payload: DeleteProjectNoteCommandPayload }
  | { type: 'addBusinessProcess'; payload: AddBusinessProcessCommandPayload }
  | { type: 'updateBusinessProcess'; payload: UpdateBusinessProcessCommandPayload }
  | { type: 'deleteBusinessProcess'; payload: DeleteBusinessProcessCommandPayload }
  | { type: 'addProcessNote'; payload: AddProcessNoteCommandPayload }
  | { type: 'updateProcessNote'; payload: UpdateProcessNoteCommandPayload }
  | { type: 'deleteProcessNote'; payload: DeleteProcessNoteCommandPayload }
  | { type: 'addProcessBlock'; payload: AddProcessBlockCommandPayload }
  | { type: 'updateProcessBlock'; payload: UpdateProcessBlockCommandPayload }
  | { type: 'deleteProcessBlock'; payload: DeleteProcessBlockCommandPayload }
  | { type: 'addProcessLink'; payload: AddProcessLinkCommandPayload }
  | { type: 'updateProcessLink'; payload: UpdateProcessLinkCommandPayload }
  | { type: 'deleteProcessLink'; payload: DeleteProcessLinkCommandPayload }
  | { type: 'openProjectWorkspaceTab'; payload: OpenProjectWorkspaceTabCommandPayload };

export type CommandErrorCode =
  | 'validation_error'
  | 'not_found'
  | 'duplicate_entity'
  | 'invalid_operation'
  | 'persistence_error'
  | 'internal_error';

export interface CommandError {
  code: CommandErrorCode;
  message: string;
  path?: string;
}

export interface CommandEntityRefs {
  projectId?: string;
  systemId?: string;
  relationId?: string;
  tabId?: string;
  noteId?: string;
  processId?: string;
  blockId?: string;
  linkId?: string;
}

export interface ApplicationStateSnapshot {
  currentProject: Project | null;
  currentProjectPath: string | null;
  selectedSystemId: string | null;
  selectedRelationId: string | null;
  tabs: WorkspaceTab[];
  activeTabId: string;
  systemTabs: Record<string, SystemDetailsTab>;
  isDirty: boolean;
}

export type ApplicationStatePatch = Partial<ApplicationStateSnapshot>;

interface CommandResultBase<TData> {
  message?: string;
  warnings?: string[];
  data?: TData;
  entityRefs?: CommandEntityRefs;
  sideEffects?: string[];
}

export type CommandResult<TData = unknown> =
  | (CommandResultBase<TData> & {
      success: true;
      statePatch?: ApplicationStatePatch;
    })
  | (CommandResultBase<TData> & {
      success: false;
      errors: CommandError[];
    });

export interface ApplicationCommandHost {
  getState(): ApplicationStateSnapshot;
  applyState(patch: ApplicationStatePatch): void;
  loadProject(filePath: string): Promise<Project>;
  saveProject(project: Project, filePath: string): Promise<void>;
}

export interface ApplicationCommandDispatcher {
  execute<TData = unknown>(command: ApplicationCommand): Promise<CommandResult<TData>>;
}

export type ToolErrorCode = CommandErrorCode | 'unsupported_tool';

export interface ToolExecutionResult<TData = unknown> {
  success: boolean;
  data?: TData;
  warnings?: string[];
  errors?: string[];
  code?: ToolErrorCode;
  toolName?: string;
  commandType?: ApplicationCommand['type'] | string;
}

export interface McpToolDefinition<TArgs = unknown> {
  name: string;
  description: string;
  inputSchema: z.ZodType<TArgs>;
  mappedCommand?: ApplicationCommand['type'];
  readOnly: boolean;
}

export type SystemMutationPatch = Partial<
  Pick<
    System,
    | 'name'
    | 'description'
    | 'type'
    | 'tags'
    | 'position'
    | 'owners'
    | 'environments'
    | 'repository'
    | 'runtime'
    | 'deployment'
    | 'backendInfo'
    | 'criticality'
    | 'status'
    | 'lastUpdatedAt'
  >
>;

export type RelationMutationPatch = {
  name?: string;
  description?: string;
  type?: RelationType;
  direction?: RelationDirection;
  sourceSystemId?: string;
  targetSystemId?: string;
};

export type SystemMutationType = SystemType;
export type SystemMutationCriticality = SystemCriticality;
export type SystemMutationStatus = SystemStatus;
