import { ZodError, z, type ZodType } from 'zod';
import {
  closeTabCommandPayloadSchema,
  createProjectCommandPayloadSchema,
  apiEndpointCreateSchema,
  apiEndpointUpdateSchema,
  configCreateSchema,
  configUpdateSchema,
  databaseCreateSchema,
  databaseUpdateSchema,
  businessProcessCreateSchema,
  businessProcessUpdateSchema,
  integrationCreateSchema,
  integrationUpdateSchema,
  jobCreateSchema,
  jobUpdateSchema,
  openProjectWorkspaceTabCommandPayloadSchema,
  noteCreateSchema,
  noteUpdateSchema,
  projectNoteCreateSchema,
  projectNoteUpdateSchema,
  processNoteCreateSchema,
  processNoteUpdateSchema,
  processBlockCreateSchema,
  processBlockUpdateSchema,
  processLinkCreateSchema,
  processLinkUpdateSchema,
  procedureCreateSchema,
  procedureUpdateSchema,
  createRelationCommandPayloadSchema,
  createSystemCommandPayloadSchema,
  deleteRelationCommandPayloadSchema,
  deleteSystemCommandPayloadSchema,
  openProjectCommandPayloadSchema,
  openLandscapeTabCommandPayloadSchema,
  openSystemTabCommandPayloadSchema,
  saveProjectCommandPayloadSchema,
  setActiveTabCommandPayloadSchema,
  updateProjectMetadataCommandPayloadSchema,
  systemDocCreateSchema,
  systemDocUpdateSchema,
  updateRelationCommandPayloadSchema,
  updateSystemCommandPayloadSchema,
  type ApplicationCommand,
  type ApplicationCommandDispatcher,
  type ApplicationCommandHost,
  type ApplicationStatePatch,
  type ApplicationStateSnapshot,
  type CommandError,
  type CommandResult,
} from './application-command';
import { ProjectFormatError, ProjectModelError } from './errors';
import {
  addBusinessProcess,
  addProcessBlock,
  addProcessLink,
  addProcessNote,
  addProjectNote,
  buildProject,
  deleteBusinessProcess,
  deleteProcessBlock,
  deleteProcessLink,
  deleteProcessNote,
  deleteProjectNote,
  updateBusinessProcess,
  updateProcessBlock,
  updateProcessLink,
  updateProcessNote,
  updateProject,
  updateProjectNote,
} from './project-service';
import { addRelation, deleteRelation, updateRelation } from './relation-service';
import {
  addApiEndpointToSystem,
  addConfigEntryToSystem,
  addDatabaseToSystem,
  addIntegrationToSystem,
  addJobToSystem,
  addStoredProcedureToSystem,
  addSystem,
  addSystemDoc,
  addSystemNote,
  deleteApiEndpointFromSystem,
  deleteConfigEntryFromSystem,
  deleteDatabaseFromSystem,
  deleteIntegrationFromSystem,
  deleteJobFromSystem,
  deleteStoredProcedureFromSystem,
  deleteSystem,
  deleteSystemDoc,
  deleteSystemNote,
  updateApiEndpointInSystem,
  updateConfigEntryInSystem,
  updateDatabaseInSystem,
  updateIntegrationInSystem,
  updateJobInSystem,
  updateStoredProcedureInSystem,
  updateSystem,
  updateSystemDoc,
  updateSystemNote,
} from './system-service';
import {
  closeTab,
  createLandscapeTab,
  createProjectTab,
  createSystemTab,
  findSystemTab,
  findTabById,
  getDefaultTabs,
  LANDSCAPE_TAB_ID,
  openTab,
} from './workspace';

type ValidatedCommand = ApplicationCommand;

function getDefaultSystemPosition(project: NonNullable<ApplicationStateSnapshot['currentProject']>) {
  const index = project.systems.length;
  const column = index % 3;
  const row = Math.floor(index / 3);

  return {
    x: 120 + column * 320,
    y: 120 + row * 220,
  };
}

function getDefaultRelationEndpoints(
  project: NonNullable<ApplicationStateSnapshot['currentProject']>,
  selectedSystemId: string | null,
) {
  if (selectedSystemId) {
    const target = project.systems.find((system) => system.id !== selectedSystemId);

    if (target) {
      return {
        sourceSystemId: selectedSystemId,
        targetSystemId: target.id,
      };
    }
  }

  return {
    sourceSystemId: project.systems[0]?.id ?? '',
    targetSystemId: project.systems[1]?.id ?? project.systems[0]?.id ?? '',
  };
}

function pruneSystemTabs(systemTabs: ApplicationStateSnapshot['systemTabs'], removedSystemId: string) {
  const next = { ...systemTabs };
  delete next[removedSystemId];
  return next;
}

function buildLoadedProjectPatch(
  project: NonNullable<ApplicationStateSnapshot['currentProject']>,
  filePath: string | null,
): ApplicationStatePatch {
  return {
    currentProject: project,
    currentProjectPath: filePath,
    selectedSystemId: project.systems[0]?.id ?? null,
    selectedRelationId: project.relations[0]?.id ?? null,
    tabs: getDefaultTabs(),
    activeTabId: LANDSCAPE_TAB_ID,
    systemTabs: {},
    isDirty: false,
  };
}

function syncSelectionWithActiveTab(
  patch: ApplicationStatePatch,
  snapshot: ApplicationStateSnapshot,
  projectOverride?: ApplicationStateSnapshot['currentProject'],
): ApplicationStatePatch {
  const tabs = patch.tabs ?? snapshot.tabs;
  const activeTabId = patch.activeTabId ?? snapshot.activeTabId;
  const project = projectOverride ?? patch.currentProject ?? snapshot.currentProject;
  const activeTab = findTabById(tabs, activeTabId);

  if (!activeTab) {
    return {
      ...patch,
      tabs: getDefaultTabs(),
      activeTabId: LANDSCAPE_TAB_ID,
      selectedSystemId: project?.systems[0]?.id ?? null,
      selectedRelationId: patch.selectedRelationId ?? null,
    };
  }

  if (activeTab.type !== 'system') {
    return patch;
  }

  const systemExists = project?.systems.some((system) => system.id === activeTab.systemId) ?? false;
  if (!systemExists) {
    const nextTabsState = closeTab(tabs, activeTabId, activeTab.id);
    return {
      ...patch,
      ...nextTabsState,
      selectedSystemId: project?.systems[0]?.id ?? null,
      selectedRelationId: null,
    };
  }

  return {
    ...patch,
    selectedSystemId: activeTab.systemId,
    selectedRelationId: null,
  };
}

function getPayloadSchema(commandType: ApplicationCommand['type']): ZodType {
  switch (commandType) {
    case 'createProject':
      return createProjectCommandPayloadSchema;
    case 'openProject':
      return openProjectCommandPayloadSchema;
    case 'saveProject':
      return saveProjectCommandPayloadSchema;
    case 'updateProjectMetadata':
      return updateProjectMetadataCommandPayloadSchema;
    case 'createSystem':
      return createSystemCommandPayloadSchema;
    case 'updateSystem':
      return updateSystemCommandPayloadSchema;
    case 'deleteSystem':
      return deleteSystemCommandPayloadSchema;
    case 'createRelation':
      return createRelationCommandPayloadSchema;
    case 'updateRelation':
      return updateRelationCommandPayloadSchema;
    case 'deleteRelation':
      return deleteRelationCommandPayloadSchema;
    case 'openLandscapeTab':
      return openLandscapeTabCommandPayloadSchema;
    case 'openProjectWorkspaceTab':
      return openProjectWorkspaceTabCommandPayloadSchema;
    case 'openSystemTab':
      return openSystemTabCommandPayloadSchema;
    case 'closeTab':
      return closeTabCommandPayloadSchema;
    case 'setActiveTab':
      return setActiveTabCommandPayloadSchema;
    case 'addSystemDoc':
      return systemDocCreateSchema;
    case 'updateSystemDoc':
      return systemDocUpdateSchema;
    case 'deleteSystemDoc':
      return z
        .object({
          systemId: z.string().min(1),
          docId: z.string().min(1),
        })
        .strict();
    case 'addApiEndpoint':
      return apiEndpointCreateSchema;
    case 'updateApiEndpoint':
      return apiEndpointUpdateSchema;
    case 'deleteApiEndpoint':
      return z
        .object({
          systemId: z.string().min(1),
          endpointId: z.string().min(1),
        })
        .strict();
    case 'addDatabase':
      return databaseCreateSchema;
    case 'updateDatabase':
      return databaseUpdateSchema;
    case 'deleteDatabase':
      return z
        .object({
          systemId: z.string().min(1),
          databaseId: z.string().min(1),
        })
        .strict();
    case 'addProcedure':
      return procedureCreateSchema;
    case 'updateProcedure':
      return procedureUpdateSchema;
    case 'deleteProcedure':
      return z
        .object({
          systemId: z.string().min(1),
          procedureId: z.string().min(1),
        })
        .strict();
    case 'addJob':
      return jobCreateSchema;
    case 'updateJob':
      return jobUpdateSchema;
    case 'deleteJob':
      return z
        .object({
          systemId: z.string().min(1),
          jobId: z.string().min(1),
        })
        .strict();
    case 'addConfigEntry':
      return configCreateSchema;
    case 'updateConfigEntry':
      return configUpdateSchema;
    case 'deleteConfigEntry':
      return z
        .object({
          systemId: z.string().min(1),
          configId: z.string().min(1),
        })
        .strict();
    case 'addIntegration':
      return integrationCreateSchema;
    case 'updateIntegration':
      return integrationUpdateSchema;
    case 'deleteIntegration':
      return z
        .object({
          systemId: z.string().min(1),
          integrationId: z.string().min(1),
        })
        .strict();
    case 'addSystemNote':
      return noteCreateSchema;
    case 'updateSystemNote':
      return noteUpdateSchema;
    case 'deleteSystemNote':
      return z
        .object({
          systemId: z.string().min(1),
          noteId: z.string().min(1),
        })
        .strict();
    case 'addProjectNote':
      return projectNoteCreateSchema;
    case 'updateProjectNote':
      return projectNoteUpdateSchema;
    case 'deleteProjectNote':
      return z
        .object({
          noteId: z.string().min(1),
        })
        .strict();
    case 'addBusinessProcess':
      return businessProcessCreateSchema;
    case 'updateBusinessProcess':
      return businessProcessUpdateSchema;
    case 'deleteBusinessProcess':
      return z
        .object({
          processId: z.string().min(1),
        })
        .strict();
    case 'addProcessNote':
      return processNoteCreateSchema;
    case 'updateProcessNote':
      return processNoteUpdateSchema;
    case 'deleteProcessNote':
      return z
        .object({
          processId: z.string().min(1),
          noteId: z.string().min(1),
        })
        .strict();
    case 'addProcessBlock':
      return processBlockCreateSchema;
    case 'updateProcessBlock':
      return processBlockUpdateSchema;
    case 'deleteProcessBlock':
      return z
        .object({
          processId: z.string().min(1),
          blockId: z.string().min(1),
        })
        .strict();
    case 'addProcessLink':
      return processLinkCreateSchema;
    case 'updateProcessLink':
      return processLinkUpdateSchema;
    case 'deleteProcessLink':
      return z
        .object({
          processId: z.string().min(1),
          linkId: z.string().min(1),
        })
        .strict();
  }
}

function validateCommand(command: ApplicationCommand): ValidatedCommand {
  const payloadSchema = getPayloadSchema(command.type);
  const payload = payloadSchema.parse(command.payload);

  return {
    ...command,
    payload,
  } as ValidatedCommand;
}

function successResult<TData>(result: Omit<Extract<CommandResult<TData>, { success: true }>, 'success'>): CommandResult<TData> {
  return {
    success: true,
    warnings: [],
    ...result,
  };
}

function failureResult<TData>(message: string, errors: CommandError[], warnings: string[] = []): CommandResult<TData> {
  return {
    success: false,
    message,
    warnings,
    errors,
  };
}

function mapError(error: unknown): CommandResult {
  if (error instanceof ZodError) {
    return failureResult(
      'Ошибка валидации команды.',
      error.issues.map((issue) => ({
        code: 'validation_error',
        message: issue.message,
        path: issue.path.join('.'),
      })),
    );
  }

  if (error instanceof ProjectModelError) {
    const message = error.message;

    return failureResult(message, [
      {
        code: message.includes('was not found') ? 'not_found' : 'invalid_operation',
        message,
      },
    ]);
  }

  if (error instanceof ProjectFormatError) {
    return failureResult(error.message, [
      {
        code: 'persistence_error',
        message: error.message,
      },
    ]);
  }

  if (error instanceof Error) {
    return failureResult(error.message, [
      {
        code: 'internal_error',
        message: error.message,
      },
    ]);
  }

  return failureResult('Неизвестная ошибка выполнения команды.', [
    {
      code: 'internal_error',
      message: 'Неизвестная ошибка выполнения команды.',
    },
  ]);
}

async function dispatchCommand(host: ApplicationCommandHost, command: ValidatedCommand): Promise<CommandResult> {
  const snapshot = host.getState();

  switch (command.type) {
    case 'createProject': {
      const project = buildProject({
        name: command.payload.name,
        description: command.payload.description,
      });

      return successResult({
        message: 'Создан новый проект.',
        data: { projectId: project.id },
        entityRefs: { projectId: project.id },
        sideEffects: ['project.created'],
        statePatch: buildLoadedProjectPatch(project, null),
      });
    }

    case 'openProject': {
      const project = await host.loadProject(command.payload.filePath);

      return successResult({
        message: `Проект загружен из ${command.payload.filePath}.`,
        data: {
          projectId: project.id,
          filePath: command.payload.filePath,
        },
        entityRefs: { projectId: project.id },
        sideEffects: ['project.loaded'],
        statePatch: buildLoadedProjectPatch(project, command.payload.filePath),
      });
    }

    case 'saveProject': {
      if (!snapshot.currentProject) {
        return failureResult('Нечего сохранять: проект не открыт.', [
          {
            code: 'invalid_operation',
            message: 'Нечего сохранять: проект не открыт.',
          },
        ]);
      }

      const filePath = command.payload.filePath ?? snapshot.currentProjectPath;
      if (!filePath) {
        return failureResult('Не указан путь для сохранения проекта.', [
          {
            code: 'invalid_operation',
            message: 'Не указан путь для сохранения проекта.',
          },
        ]);
      }

      await host.saveProject(snapshot.currentProject, filePath);

      return successResult({
        message: `Проект сохранен в ${filePath}.`,
        data: {
          projectId: snapshot.currentProject.id,
          filePath,
        },
        entityRefs: { projectId: snapshot.currentProject.id },
        sideEffects: ['project.saved'],
        statePatch: {
          currentProjectPath: filePath,
          isDirty: false,
        },
      });
    }

    case 'updateProjectMetadata': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить проект без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить проект без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateProject(snapshot.currentProject, command.payload);

      return successResult({
        message: 'Проект обновлён.',
        entityRefs: { projectId: nextProject.id },
        sideEffects: ['project.updated'],
        statePatch: {
          currentProject: nextProject,
          isDirty: true,
        },
      });
    }

    case 'createSystem': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя создать систему без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя создать систему без открытого проекта.',
          },
        ]);
      }

      const nextProject = addSystem(snapshot.currentProject, {
        name: command.payload.name?.trim() || `Система ${snapshot.currentProject.systems.length + 1}`,
        description: command.payload.description ?? '',
        type: command.payload.type ?? 'backend',
        tags: command.payload.tags ?? [],
        position: command.payload.position ?? getDefaultSystemPosition(snapshot.currentProject),
      });
      const createdSystem = nextProject.systems.at(-1);

      return successResult({
        message: 'Система создана.',
        data: createdSystem,
        entityRefs: {
          projectId: nextProject.id,
          systemId: createdSystem?.id,
        },
        sideEffects: ['project.system.created'],
        statePatch: {
          currentProject: nextProject,
          selectedSystemId: createdSystem?.id ?? null,
          selectedRelationId: null,
          isDirty: true,
        },
      });
    }

    case 'updateSystem': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить систему без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить систему без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateSystem(snapshot.currentProject, command.payload.systemId, command.payload.changes);
      const updatedSystem = nextProject.systems.find((system) => system.id === command.payload.systemId);

      return successResult({
        message: 'Система обновлена.',
        data: updatedSystem,
        entityRefs: {
          projectId: nextProject.id,
          systemId: command.payload.systemId,
        },
        sideEffects: ['project.system.updated'],
        statePatch: {
          currentProject: nextProject,
          isDirty: true,
        },
      });
    }

    case 'deleteSystem': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить систему без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить систему без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteSystem(snapshot.currentProject, command.payload.systemId);
      const systemTab = findSystemTab(snapshot.tabs, command.payload.systemId);
      const nextTabsState = systemTab
        ? closeTab(snapshot.tabs, snapshot.activeTabId, systemTab.id)
        : { tabs: snapshot.tabs, activeTabId: snapshot.activeTabId };
      const nextActiveTab = findTabById(nextTabsState.tabs, nextTabsState.activeTabId);
      const nextSelectedSystemId =
        nextActiveTab?.type === 'system'
          ? nextActiveTab.systemId
          : snapshot.selectedSystemId === command.payload.systemId
            ? nextProject.systems[0]?.id ?? null
            : snapshot.selectedSystemId;
      const nextSelectedRelationId =
        snapshot.selectedRelationId && nextProject.relations.some((relation) => relation.id === snapshot.selectedRelationId)
          ? snapshot.selectedRelationId
          : null;

      return successResult({
        message: 'Система удалена.',
        entityRefs: {
          projectId: nextProject.id,
          systemId: command.payload.systemId,
        },
        sideEffects: ['project.system.deleted'],
        statePatch: syncSelectionWithActiveTab(
          {
            currentProject: nextProject,
            tabs: nextTabsState.tabs,
            activeTabId: nextTabsState.activeTabId,
            systemTabs: pruneSystemTabs(snapshot.systemTabs, command.payload.systemId),
            selectedSystemId: nextSelectedSystemId,
            selectedRelationId: nextSelectedRelationId,
            isDirty: true,
          },
          snapshot,
          nextProject,
        ),
      });
    }

    case 'createRelation': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя создать связь без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя создать связь без открытого проекта.',
          },
        ]);
      }

      if (snapshot.currentProject.systems.length < 2) {
        return failureResult('Для создания связи нужны минимум две системы.', [
          {
            code: 'invalid_operation',
            message: 'Для создания связи нужны минимум две системы.',
          },
        ]);
      }

      const defaults = getDefaultRelationEndpoints(snapshot.currentProject, snapshot.selectedSystemId);
      const sourceSystemId = command.payload.sourceSystemId ?? defaults.sourceSystemId;
      const targetSystemId = command.payload.targetSystemId ?? defaults.targetSystemId;

      if (!sourceSystemId || !targetSystemId || sourceSystemId === targetSystemId) {
        return failureResult('Нельзя создать связь без разных исходной и целевой систем.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя создать связь без разных исходной и целевой систем.',
          },
        ]);
      }

      const nextProject = addRelation(snapshot.currentProject, {
        name: command.payload.name?.trim() || 'Новая связь',
        sourceSystemId,
        targetSystemId,
        sourceHandleId: command.payload.sourceHandleId,
        targetHandleId: command.payload.targetHandleId,
        type: command.payload.type ?? 'manual',
        direction: command.payload.direction ?? 'forward',
        description: command.payload.description ?? '',
      });
      const createdRelation = nextProject.relations.at(-1);

      return successResult({
        message: 'Связь создана.',
        data: createdRelation,
        entityRefs: {
          projectId: nextProject.id,
          relationId: createdRelation?.id,
        },
        sideEffects: ['project.relation.created'],
        statePatch: {
          currentProject: nextProject,
          selectedSystemId: null,
          selectedRelationId: createdRelation?.id ?? null,
          tabs: openTab(snapshot.tabs, createLandscapeTab()).tabs,
          activeTabId: LANDSCAPE_TAB_ID,
          isDirty: true,
        },
      });
    }

    case 'updateRelation': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить связь без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить связь без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateRelation(snapshot.currentProject, command.payload.relationId, command.payload.changes);
      const updatedRelation = nextProject.relations.find((relation) => relation.id === command.payload.relationId);

      return successResult({
        message: 'Связь обновлена.',
        data: updatedRelation,
        entityRefs: {
          projectId: nextProject.id,
          relationId: command.payload.relationId,
        },
        sideEffects: ['project.relation.updated'],
        statePatch: {
          currentProject: nextProject,
          isDirty: true,
        },
      });
    }

    case 'deleteRelation': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить связь без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить связь без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteRelation(snapshot.currentProject, command.payload.relationId);

      return successResult({
        message: 'Связь удалена.',
        entityRefs: {
          projectId: nextProject.id,
          relationId: command.payload.relationId,
        },
        sideEffects: ['project.relation.deleted'],
        statePatch: {
          currentProject: nextProject,
          selectedRelationId: snapshot.selectedRelationId === command.payload.relationId ? null : snapshot.selectedRelationId,
          isDirty: true,
        },
      });
    }

    case 'addSystemDoc': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить документ без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить документ без открытого проекта.',
          },
        ]);
      }

      const result = addSystemDoc(snapshot.currentProject, command.payload.systemId, {
        title: command.payload.title,
        content: command.payload.content,
      });

      return successResult({
        message: 'Документ добавлен.',
        data: result.item,
        entityRefs: {
          projectId: result.project.id,
          systemId: command.payload.systemId,
        },
        sideEffects: ['project.system.doc.created'],
        statePatch: {
          currentProject: result.project,
          isDirty: true,
        },
      });
    }

    case 'updateSystemDoc': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить документ без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить документ без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateSystemDoc(snapshot.currentProject, command.payload.systemId, command.payload.docId, command.payload.changes);
      const updatedDoc = nextProject.systems
        .find((system) => system.id === command.payload.systemId)
        ?.docs.find((doc) => doc.id === command.payload.docId);

      return successResult({
        message: 'Документ обновлён.',
        data: updatedDoc,
        entityRefs: {
          projectId: nextProject.id,
          systemId: command.payload.systemId,
        },
        sideEffects: ['project.system.doc.updated'],
        statePatch: {
          currentProject: nextProject,
          isDirty: true,
        },
      });
    }

    case 'deleteSystemDoc': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить документ без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить документ без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteSystemDoc(snapshot.currentProject, command.payload.systemId, command.payload.docId);

      return successResult({
        message: 'Документ удалён.',
        entityRefs: {
          projectId: nextProject.id,
          systemId: command.payload.systemId,
        },
        sideEffects: ['project.system.doc.deleted'],
        statePatch: {
          currentProject: nextProject,
          isDirty: true,
        },
      });
    }

    case 'addApiEndpoint': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить endpoint без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить endpoint без открытого проекта.',
          },
        ]);
      }

      const result = addApiEndpointToSystem(snapshot.currentProject, command.payload.systemId, {
        name: command.payload.name,
        method: command.payload.method,
        route: command.payload.route,
        description: command.payload.description,
        requestSummary: command.payload.requestSummary,
        responseSummary: command.payload.responseSummary,
        authRequired: command.payload.authRequired,
        tags: command.payload.tags,
      });

      return successResult({
        message: 'Endpoint добавлен.',
        data: result.item,
        entityRefs: { projectId: result.project.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.api.created'],
        statePatch: { currentProject: result.project, isDirty: true },
      });
    }

    case 'updateApiEndpoint': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить endpoint без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить endpoint без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateApiEndpointInSystem(
        snapshot.currentProject,
        command.payload.systemId,
        command.payload.endpointId,
        command.payload.changes,
      );
      const updatedEndpoint = nextProject.systems
        .find((system) => system.id === command.payload.systemId)
        ?.apiEndpoints.find((endpoint) => endpoint.id === command.payload.endpointId);

      return successResult({
        message: 'Endpoint обновлён.',
        data: updatedEndpoint,
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.api.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteApiEndpoint': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить endpoint без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить endpoint без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteApiEndpointFromSystem(snapshot.currentProject, command.payload.systemId, command.payload.endpointId);
      return successResult({
        message: 'Endpoint удалён.',
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.api.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addDatabase': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить базу данных без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить базу данных без открытого проекта.',
          },
        ]);
      }

      const result = addDatabaseToSystem(snapshot.currentProject, command.payload.systemId, {
        name: command.payload.name,
        engine: command.payload.engine,
        description: command.payload.description,
        hostOrServer: command.payload.hostOrServer,
        databaseName: command.payload.databaseName,
        schemas: command.payload.schemas,
        connectionConfigId: command.payload.connectionConfigId,
        connectionConfigKey: command.payload.connectionConfigKey,
        purpose: command.payload.purpose,
        environment: command.payload.environment,
        owner: command.payload.owner,
        backupNotes: command.payload.backupNotes,
        accessNotes: command.payload.accessNotes,
        notes: command.payload.notes,
      });

      return successResult({
        message: 'База данных добавлена.',
        data: result.item,
        entityRefs: { projectId: result.project.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.database.created'],
        statePatch: { currentProject: result.project, isDirty: true },
      });
    }

    case 'updateDatabase': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить базу данных без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить базу данных без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateDatabaseInSystem(
        snapshot.currentProject,
        command.payload.systemId,
        command.payload.databaseId,
        command.payload.changes,
      );
      const updatedDatabase = nextProject.systems
        .find((system) => system.id === command.payload.systemId)
        ?.databases.find((database) => database.id === command.payload.databaseId);

      return successResult({
        message: 'База данных обновлена.',
        data: updatedDatabase,
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.database.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteDatabase': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить базу данных без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить базу данных без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteDatabaseFromSystem(snapshot.currentProject, command.payload.systemId, command.payload.databaseId);
      return successResult({
        message: 'База данных удалена.',
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.database.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addProcedure': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить процедуру без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить процедуру без открытого проекта.',
          },
        ]);
      }

      const result = addStoredProcedureToSystem(snapshot.currentProject, command.payload.systemId, {
        name: command.payload.name,
        linkedDatabaseId: command.payload.linkedDatabaseId,
        linkedDatabaseName: command.payload.linkedDatabaseName,
        description: command.payload.description,
        parametersSummary: command.payload.parametersSummary,
        resultSummary: command.payload.resultSummary,
        usageType: command.payload.usageType,
        riskLevel: command.payload.riskLevel,
        notes: command.payload.notes,
      });

      return successResult({
        message: 'Процедура добавлена.',
        data: result.item,
        entityRefs: { projectId: result.project.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.procedure.created'],
        statePatch: { currentProject: result.project, isDirty: true },
      });
    }

    case 'updateProcedure': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить процедуру без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить процедуру без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateStoredProcedureInSystem(
        snapshot.currentProject,
        command.payload.systemId,
        command.payload.procedureId,
        command.payload.changes,
      );
      const updatedProcedure = nextProject.systems
        .find((system) => system.id === command.payload.systemId)
        ?.procedures.find((procedure) => procedure.id === command.payload.procedureId);

      return successResult({
        message: 'Процедура обновлена.',
        data: updatedProcedure,
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.procedure.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteProcedure': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить процедуру без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить процедуру без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteStoredProcedureFromSystem(snapshot.currentProject, command.payload.systemId, command.payload.procedureId);
      return successResult({
        message: 'Процедура удалена.',
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.procedure.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addJob': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить job без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить job без открытого проекта.',
          },
        ]);
      }

      const result = addJobToSystem(snapshot.currentProject, command.payload.systemId, {
        name: command.payload.name,
        type: command.payload.type,
        schedule: command.payload.schedule,
        description: command.payload.description,
        criticality: command.payload.criticality,
        status: command.payload.status,
        runsOn: command.payload.runsOn,
        triggerType: command.payload.triggerType,
        relatedSystems: command.payload.relatedSystems,
        relatedDatabases: command.payload.relatedDatabases,
        relatedProcedures: command.payload.relatedProcedures,
        relatedConfigs: command.payload.relatedConfigs,
        failureImpact: command.payload.failureImpact,
        recoveryNotes: command.payload.recoveryNotes,
        loggingNotes: command.payload.loggingNotes,
        owner: command.payload.owner,
        notes: command.payload.notes,
      });

      return successResult({
        message: 'Job добавлен.',
        data: result.item,
        entityRefs: { projectId: result.project.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.job.created'],
        statePatch: { currentProject: result.project, isDirty: true },
      });
    }

    case 'updateJob': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить job без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить job без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateJobInSystem(snapshot.currentProject, command.payload.systemId, command.payload.jobId, command.payload.changes);
      const updatedJob = nextProject.systems.find((system) => system.id === command.payload.systemId)?.jobs.find((job) => job.id === command.payload.jobId);

      return successResult({
        message: 'Job обновлён.',
        data: updatedJob,
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.job.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteJob': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить job без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить job без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteJobFromSystem(snapshot.currentProject, command.payload.systemId, command.payload.jobId);
      return successResult({
        message: 'Job удалён.',
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.job.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addConfigEntry': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить конфиг без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить конфиг без открытого проекта.',
          },
        ]);
      }

      const result = addConfigEntryToSystem(snapshot.currentProject, command.payload.systemId, {
        key: command.payload.key,
        description: command.payload.description,
        environment: command.payload.environment,
        required: command.payload.required,
        secret: command.payload.secret,
        sampleValue: command.payload.sampleValue,
        source: command.payload.source,
        category: command.payload.category,
        formatHint: command.payload.formatHint,
        defaultValueExample: command.payload.defaultValueExample,
        notes: command.payload.notes,
      });

      return successResult({
        message: 'Конфиг добавлен.',
        data: result.item,
        entityRefs: { projectId: result.project.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.config.created'],
        statePatch: { currentProject: result.project, isDirty: true },
      });
    }

    case 'updateConfigEntry': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить конфиг без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить конфиг без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateConfigEntryInSystem(snapshot.currentProject, command.payload.systemId, command.payload.configId, command.payload.changes);
      const updatedConfig = nextProject.systems
        .find((system) => system.id === command.payload.systemId)
        ?.configs.find((config) => config.id === command.payload.configId);

      return successResult({
        message: 'Конфиг обновлён.',
        data: updatedConfig,
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.config.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteConfigEntry': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить конфиг без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить конфиг без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteConfigEntryFromSystem(snapshot.currentProject, command.payload.systemId, command.payload.configId);
      return successResult({
        message: 'Конфиг удалён.',
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.config.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addIntegration': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить интеграцию без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить интеграцию без открытого проекта.',
          },
        ]);
      }

      const result = addIntegrationToSystem(snapshot.currentProject, command.payload.systemId, {
        name: command.payload.name,
        targetSystemId: command.payload.targetSystemId,
        targetDisplayName: command.payload.targetDisplayName,
        protocol: command.payload.protocol,
        direction: command.payload.direction,
        endpointOrPath: command.payload.endpointOrPath,
        operationName: command.payload.operationName,
        description: command.payload.description,
        payloadSummary: command.payload.payloadSummary,
        authType: command.payload.authType,
        relatedConfigs: command.payload.relatedConfigs,
        relatedApis: command.payload.relatedApis,
        failureImpact: command.payload.failureImpact,
        retryBehavior: command.payload.retryBehavior,
        timeoutNotes: command.payload.timeoutNotes,
        criticality: command.payload.criticality,
        notes: command.payload.notes,
      });

      return successResult({
        message: 'Интеграция добавлена.',
        data: result.item,
        entityRefs: { projectId: result.project.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.integration.created'],
        statePatch: { currentProject: result.project, isDirty: true },
      });
    }

    case 'updateIntegration': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить интеграцию без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить интеграцию без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateIntegrationInSystem(
        snapshot.currentProject,
        command.payload.systemId,
        command.payload.integrationId,
        command.payload.changes,
      );
      const updatedIntegration = nextProject.systems
        .find((system) => system.id === command.payload.systemId)
        ?.integrations.find((integration) => integration.id === command.payload.integrationId);

      return successResult({
        message: 'Интеграция обновлена.',
        data: updatedIntegration,
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.integration.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteIntegration': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить интеграцию без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить интеграцию без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteIntegrationFromSystem(snapshot.currentProject, command.payload.systemId, command.payload.integrationId);
      return successResult({
        message: 'Интеграция удалена.',
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.integration.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addSystemNote': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить заметку без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить заметку без открытого проекта.',
          },
        ]);
      }

      const result = addSystemNote(snapshot.currentProject, command.payload.systemId, {
        name: command.payload.name,
        description: command.payload.description,
        tags: command.payload.tags,
      });

      return successResult({
        message: 'Заметка добавлена.',
        data: result.item,
        entityRefs: { projectId: result.project.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.note.created'],
        statePatch: { currentProject: result.project, isDirty: true },
      });
    }

    case 'updateSystemNote': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить заметку без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить заметку без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateSystemNote(snapshot.currentProject, command.payload.systemId, command.payload.noteId, command.payload.changes);
      const updatedNote = nextProject.systems.find((system) => system.id === command.payload.systemId)?.notes.find((note) => note.id === command.payload.noteId);

      return successResult({
        message: 'Заметка обновлена.',
        data: updatedNote,
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.note.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteSystemNote': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить заметку без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить заметку без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteSystemNote(snapshot.currentProject, command.payload.systemId, command.payload.noteId);
      return successResult({
        message: 'Заметка удалена.',
        entityRefs: { projectId: nextProject.id, systemId: command.payload.systemId },
        sideEffects: ['project.system.note.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addProjectNote': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить проектную заметку без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить проектную заметку без открытого проекта.',
          },
        ]);
      }

      const nextProject = addProjectNote(snapshot.currentProject, {
        name: command.payload.name?.trim() || 'Новая заметка',
        description: command.payload.description ?? '',
        tags: command.payload.tags ?? [],
        metadata: command.payload.metadata ?? {},
      });
      const createdNote = nextProject.notes.at(-1);

      return successResult({
        message: 'Проектная заметка добавлена.',
        data: createdNote,
        entityRefs: { projectId: nextProject.id, noteId: createdNote?.id },
        sideEffects: ['project.note.created'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'updateProjectNote': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить проектную заметку без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить проектную заметку без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateProjectNote(snapshot.currentProject, command.payload.noteId, command.payload.changes);
      const updatedNote = nextProject.notes.find((note) => note.id === command.payload.noteId);

      return successResult({
        message: 'Проектная заметка обновлена.',
        data: updatedNote,
        entityRefs: { projectId: nextProject.id, noteId: command.payload.noteId },
        sideEffects: ['project.note.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteProjectNote': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить проектную заметку без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить проектную заметку без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteProjectNote(snapshot.currentProject, command.payload.noteId);
      return successResult({
        message: 'Проектная заметка удалена.',
        entityRefs: { projectId: nextProject.id, noteId: command.payload.noteId },
        sideEffects: ['project.note.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addBusinessProcess': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить процесс без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить процесс без открытого проекта.',
          },
        ]);
      }

      const nextProject = addBusinessProcess(snapshot.currentProject, {
        name: command.payload.name?.trim() || 'Новый процесс',
        description: command.payload.description ?? '',
        relatedSystemIds: command.payload.relatedSystemIds ?? [],
        metadata: command.payload.metadata ?? {},
      });
      const createdProcess = nextProject.processes.at(-1);

      return successResult({
        message: 'Процесс добавлен.',
        data: createdProcess,
        entityRefs: { projectId: nextProject.id, processId: createdProcess?.id },
        sideEffects: ['project.process.created'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'updateBusinessProcess': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить процесс без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить процесс без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateBusinessProcess(snapshot.currentProject, command.payload.processId, command.payload.changes);
      const updatedProcess = nextProject.processes.find((process) => process.id === command.payload.processId);

      return successResult({
        message: 'Процесс обновлён.',
        data: updatedProcess,
        entityRefs: { projectId: nextProject.id, processId: command.payload.processId },
        sideEffects: ['project.process.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteBusinessProcess': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить процесс без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить процесс без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteBusinessProcess(snapshot.currentProject, command.payload.processId);
      return successResult({
        message: 'Процесс удалён.',
        entityRefs: { projectId: nextProject.id, processId: command.payload.processId },
        sideEffects: ['project.process.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addProcessNote': {
      if (!snapshot.currentProject) {
        return failureResult('РќРµР»СЊР·СЏ РґРѕР±Р°РІРёС‚СЊ Р·Р°РјРµС‚РєСѓ РїСЂРѕС†РµСЃСЃР° Р±РµР· РѕС‚РєСЂС‹С‚РѕРіРѕ РїСЂРѕРµРєС‚Р°.', [
          {
            code: 'invalid_operation',
            message: 'РќРµР»СЊР·СЏ РґРѕР±Р°РІРёС‚СЊ Р·Р°РјРµС‚РєСѓ РїСЂРѕС†РµСЃСЃР° Р±РµР· РѕС‚РєСЂС‹С‚РѕРіРѕ РїСЂРѕРµРєС‚Р°.',
          },
        ]);
      }

      const result = addProcessNote(snapshot.currentProject, command.payload.processId, {
        name: command.payload.name,
        description: command.payload.description,
        tags: command.payload.tags,
      });

      return successResult({
        message: 'Р—Р°РјРµС‚РєР° РїСЂРѕС†РµСЃСЃР° РґРѕР±Р°РІР»РµРЅР°.',
        data: result.item,
        entityRefs: { projectId: result.project.id, processId: command.payload.processId, noteId: result.item.id },
        sideEffects: ['project.process.note.created'],
        statePatch: { currentProject: result.project, isDirty: true },
      });
    }

    case 'updateProcessNote': {
      if (!snapshot.currentProject) {
        return failureResult('РќРµР»СЊР·СЏ РѕР±РЅРѕРІРРёС‚СЊ Р·Р°РјРµС‚РєСѓ РїСЂРѕС†РµСЃСЃР° Р±РµР· РѕС‚РєСЂС‹С‚РѕРіРѕ РїСЂРѕРµРєС‚Р°.', [
          {
            code: 'invalid_operation',
            message: 'РќРµР»СЊР·СЏ РѕР±РЅРѕРІРРёС‚СЊ Р·Р°РјРµС‚РєСѓ РїСЂРѕС†РµСЃСЃР° Р±РµР· РѕС‚РєСЂС‹С‚РѕРіРѕ РїСЂРѕРµРєС‚Р°.',
          },
        ]);
      }

      const nextProject = updateProcessNote(snapshot.currentProject, command.payload.processId, command.payload.noteId, command.payload.changes);
      const updatedNote = nextProject.processes.find((process) => process.id === command.payload.processId)?.notes.find((note) => note.id === command.payload.noteId);

      return successResult({
        message: 'Р—Р°РјРµС‚РєР° РїСЂРѕС†РµСЃСЃР° РѕР±РЅРѕРІР»РµРЅР°.',
        data: updatedNote,
        entityRefs: { projectId: nextProject.id, processId: command.payload.processId, noteId: command.payload.noteId },
        sideEffects: ['project.process.note.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteProcessNote': {
      if (!snapshot.currentProject) {
        return failureResult('РќРµР»СЊР·СЏ СѓРґР°Р»РёС‚СЊ Р·Р°РјРµС‚РєСѓ РїСЂРѕС†РµСЃСЃР° Р±РµР· РѕС‚РєСЂС‹С‚РѕРіРѕ РїСЂРѕРµРєС‚Р°.', [
          {
            code: 'invalid_operation',
            message: 'РќРµР»СЊР·СЏ СѓРґР°Р»РёС‚СЊ Р·Р°РјРµС‚РєСѓ РїСЂРѕС†РµСЃСЃР° Р±РµР· РѕС‚РєСЂС‹С‚РѕРіРѕ РїСЂРѕРµРєС‚Р°.',
          },
        ]);
      }

      const nextProject = deleteProcessNote(snapshot.currentProject, command.payload.processId, command.payload.noteId);
      return successResult({
        message: 'Р—Р°РјРµС‚РєР° РїСЂРѕС†РµСЃСЃР° СѓРґР°Р»РµРЅР°.',
        entityRefs: { projectId: nextProject.id, processId: command.payload.processId, noteId: command.payload.noteId },
        sideEffects: ['project.process.note.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addProcessBlock': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить блок без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить блок без открытого проекта.',
          },
        ]);
      }

      const result = addProcessBlock(snapshot.currentProject, command.payload.processId, {
        title: command.payload.title,
        content: command.payload.content,
        kind: command.payload.kind,
        position: command.payload.position,
        width: command.payload.width,
        height: command.payload.height,
        relatedSystemIds: command.payload.relatedSystemIds,
        tags: command.payload.tags,
      });

      return successResult({
        message: 'Блок процесса добавлен.',
        data: result.item,
        entityRefs: { projectId: result.project.id, processId: command.payload.processId, blockId: result.item.id },
        sideEffects: ['project.process.block.created'],
        statePatch: { currentProject: result.project, isDirty: true },
      });
    }

    case 'updateProcessBlock': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить блок без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить блок без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateProcessBlock(snapshot.currentProject, command.payload.processId, command.payload.blockId, command.payload.changes);
      const updatedBlock = nextProject.processes.find((process) => process.id === command.payload.processId)?.blocks.find((block) => block.id === command.payload.blockId);

      return successResult({
        message: 'Блок процесса обновлён.',
        data: updatedBlock,
        entityRefs: { projectId: nextProject.id, processId: command.payload.processId, blockId: command.payload.blockId },
        sideEffects: ['project.process.block.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteProcessBlock': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить блок без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить блок без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteProcessBlock(snapshot.currentProject, command.payload.processId, command.payload.blockId);
      return successResult({
        message: 'Блок процесса удалён.',
        entityRefs: { projectId: nextProject.id, processId: command.payload.processId, blockId: command.payload.blockId },
        sideEffects: ['project.process.block.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'addProcessLink': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя добавить связь между блоками без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя добавить связь между блоками без открытого проекта.',
          },
        ]);
      }

      const result = addProcessLink(snapshot.currentProject, command.payload.processId, {
        sourceBlockId: command.payload.sourceBlockId,
        targetBlockId: command.payload.targetBlockId,
        label: command.payload.label,
        description: command.payload.description,
        kind: command.payload.kind,
      });

      return successResult({
        message: 'Связь процесса добавлена.',
        data: result.item,
        entityRefs: { projectId: result.project.id, processId: command.payload.processId, linkId: result.item.id },
        sideEffects: ['project.process.link.created'],
        statePatch: { currentProject: result.project, isDirty: true },
      });
    }

    case 'updateProcessLink': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя обновить связь процесса без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя обновить связь процесса без открытого проекта.',
          },
        ]);
      }

      const nextProject = updateProcessLink(snapshot.currentProject, command.payload.processId, command.payload.linkId, command.payload.changes);
      const updatedLink = nextProject.processes.find((process) => process.id === command.payload.processId)?.links.find((link) => link.id === command.payload.linkId);

      return successResult({
        message: 'Связь процесса обновлена.',
        data: updatedLink,
        entityRefs: { projectId: nextProject.id, processId: command.payload.processId, linkId: command.payload.linkId },
        sideEffects: ['project.process.link.updated'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'deleteProcessLink': {
      if (!snapshot.currentProject) {
        return failureResult('Нельзя удалить связь процесса без открытого проекта.', [
          {
            code: 'invalid_operation',
            message: 'Нельзя удалить связь процесса без открытого проекта.',
          },
        ]);
      }

      const nextProject = deleteProcessLink(snapshot.currentProject, command.payload.processId, command.payload.linkId);
      return successResult({
        message: 'Связь процесса удалена.',
        entityRefs: { projectId: nextProject.id, processId: command.payload.processId, linkId: command.payload.linkId },
        sideEffects: ['project.process.link.deleted'],
        statePatch: { currentProject: nextProject, isDirty: true },
      });
    }

    case 'openLandscapeTab': {
      return successResult({
        message: 'Карта открыта.',
        sideEffects: ['workspace.tab.opened'],
        statePatch: syncSelectionWithActiveTab(
          {
            tabs: openTab(snapshot.tabs, createLandscapeTab()).tabs,
            activeTabId: LANDSCAPE_TAB_ID,
            selectedRelationId: null,
          },
          snapshot,
        ),
      });
    }

    case 'openProjectWorkspaceTab': {
      const nextTabsState = openTab(snapshot.tabs, createProjectTab());

      return successResult({
        message: 'Рабочее пространство аналитики открыто.',
        sideEffects: ['workspace.tab.opened'],
        statePatch: syncSelectionWithActiveTab(
          {
            ...nextTabsState,
            selectedRelationId: null,
          },
          snapshot,
        ),
      });
    }

    case 'openSystemTab': {
      const project = snapshot.currentProject;
      const targetExists = project?.systems.some((system) => system.id === command.payload.systemId) ?? false;

      if (!targetExists) {
        return failureResult('Система для открытия вкладки не найдена.', [
          {
            code: 'not_found',
            message: 'Система для открытия вкладки не найдена.',
          },
        ]);
      }

      const nextTabsState = openTab(snapshot.tabs, createSystemTab(command.payload.systemId));

      return successResult({
        message: 'Вкладка системы открыта.',
        entityRefs: {
          projectId: project?.id,
          systemId: command.payload.systemId,
          tabId: nextTabsState.activeTabId,
        },
        sideEffects: ['workspace.tab.opened'],
        statePatch: syncSelectionWithActiveTab(
          {
            ...nextTabsState,
            systemTabs: command.payload.tab
              ? { ...snapshot.systemTabs, [command.payload.systemId]: command.payload.tab }
              : snapshot.systemTabs,
          },
          snapshot,
        ),
      });
    }

    case 'closeTab': {
      const closingTab = findTabById(snapshot.tabs, command.payload.tabId);
      const nextTabsState = closeTab(snapshot.tabs, snapshot.activeTabId, command.payload.tabId);
      const nextSystemTabs =
        closingTab?.type === 'system' ? pruneSystemTabs(snapshot.systemTabs, closingTab.systemId) : snapshot.systemTabs;
      const nextActiveTab = findTabById(nextTabsState.tabs, nextTabsState.activeTabId);
      const nextSelectedSystemId =
        nextActiveTab?.type === 'system'
          ? nextActiveTab.systemId
          : closingTab?.type === 'system' && snapshot.selectedSystemId === closingTab.systemId
            ? snapshot.currentProject?.systems.find((system) => system.id !== closingTab.systemId)?.id ?? null
            : snapshot.selectedSystemId;

      return successResult({
        message: 'Вкладка закрыта.',
        entityRefs: {
          tabId: command.payload.tabId,
        },
        sideEffects: ['workspace.tab.closed'],
        statePatch: syncSelectionWithActiveTab(
          {
            ...nextTabsState,
            systemTabs: nextSystemTabs,
            selectedSystemId: nextSelectedSystemId,
          },
          snapshot,
        ),
      });
    }

    case 'setActiveTab': {
      const tab = findTabById(snapshot.tabs, command.payload.tabId);
      if (!tab) {
        return failureResult('Вкладка не найдена.', [
          {
            code: 'not_found',
            message: 'Вкладка не найдена.',
          },
        ]);
      }

      return successResult({
        message: 'Активная вкладка изменена.',
        entityRefs: {
          tabId: tab.id,
          systemId: tab.type === 'system' ? tab.systemId : undefined,
        },
        sideEffects: ['workspace.tab.activated'],
        statePatch: syncSelectionWithActiveTab(
          {
            activeTabId: command.payload.tabId,
          },
          snapshot,
        ),
      });
    }
  }
}

class DefaultApplicationCommandDispatcher implements ApplicationCommandDispatcher {
  constructor(private readonly host: ApplicationCommandHost) {}

  async execute<TData = unknown>(command: ApplicationCommand): Promise<CommandResult<TData>> {
    try {
      const validatedCommand = validateCommand(command);
      const result = await dispatchCommand(this.host, validatedCommand);

      if (result.success && result.statePatch) {
        this.host.applyState(result.statePatch);
      }

      return result as CommandResult<TData>;
    } catch (error) {
      return mapError(error) as CommandResult<TData>;
    }
  }
}

export function createApplicationCommandDispatcher(host: ApplicationCommandHost): ApplicationCommandDispatcher {
  return new DefaultApplicationCommandDispatcher(host);
}
