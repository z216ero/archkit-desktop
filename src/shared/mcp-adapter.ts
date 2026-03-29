import { z } from 'zod';
import type {
  ApplicationCommand,
  ApplicationCommandDispatcher,
  ApplicationCommandHost,
  CommandResult,
  McpToolDefinition,
  ToolExecutionResult,
  UpdateRelationChanges,
  UpdateSystemChanges,
} from './application-command';
import type { Project, Relation, System } from './domain';
import type { SystemDetailsTab } from './workspace';

const systemTypeSchema = z.enum(['backend', 'frontend', 'database', 'external', 'job', 'file-storage']);
const relationTypeSchema = z.enum(['http', 'db', 'file', 'queue', 'config', 'stored-proc', 'manual']);
const relationDirectionSchema = z.enum(['forward', 'bidirectional']);
const systemDetailsTabSchema = z.enum([
  'overview',
  'docs',
  'backend',
  'api',
  'database',
  'procedures',
  'jobs',
  'configs',
  'integrations',
  'notes',
]);

const createSystemToolArgsSchema = z
  .object({
    name: z.string().trim().min(1),
    type: systemTypeSchema.optional(),
    description: z.string().optional(),
    tags: z.array(z.string()).optional(),
  })
  .strict();

const updateSystemToolArgsSchema = z
  .object({
    systemId: z.string().min(1),
    changes: z.record(z.string(), z.unknown()),
  })
  .strict()
  .transform((value) => ({
    systemId: value.systemId,
    changes: value.changes as UpdateSystemChanges,
  }));

const deleteSystemToolArgsSchema = z
  .object({
    systemId: z.string().min(1),
  })
  .strict();

const createRelationToolArgsSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    sourceSystemId: z.string().min(1),
    targetSystemId: z.string().min(1),
    type: relationTypeSchema.optional(),
    direction: relationDirectionSchema.optional(),
    description: z.string().optional(),
  })
  .strict();

const updateRelationToolArgsSchema = z
  .object({
    relationId: z.string().min(1),
    changes: z.record(z.string(), z.unknown()),
  })
  .strict()
  .transform((value) => ({
    relationId: value.relationId,
    changes: value.changes as UpdateRelationChanges,
  }));

const deleteRelationToolArgsSchema = z
  .object({
    relationId: z.string().min(1),
  })
  .strict();

const openSystemTabToolArgsSchema = z
  .object({
    systemId: z.string().min(1),
    tab: systemDetailsTabSchema.optional(),
  })
  .strict();

const setActiveTabToolArgsSchema = z
  .object({
    tabId: z.string().min(1),
  })
  .strict();

const updateProjectMetadataArgsSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    description: z.string().optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Нужно передать хотя бы одно изменение.',
  });

const systemIdArgsSchema = z
  .object({
    systemId: z.string().min(1),
  })
  .strict();

const systemNameArgsSchema = z
  .object({
    name: z.string().trim().min(1),
  })
  .strict();

const getSystemByNameArgsSchema = z
  .object({
    name: z.string().trim().min(1),
  })
  .strict();

const registry: Record<string, McpToolDefinition<any>> = {
  create_system: {
    name: 'create_system',
    description: 'Создать систему в текущем проекте.',
    inputSchema: createSystemToolArgsSchema,
    mappedCommand: 'createSystem',
    readOnly: false,
  },
  update_system: {
    name: 'update_system',
    description: 'Обновить существующую систему.',
    inputSchema: updateSystemToolArgsSchema,
    mappedCommand: 'updateSystem',
    readOnly: false,
  },
  delete_system: {
    name: 'delete_system',
    description: 'Удалить систему из проекта.',
    inputSchema: deleteSystemToolArgsSchema,
    mappedCommand: 'deleteSystem',
    readOnly: false,
  },
  create_relation: {
    name: 'create_relation',
    description: 'Создать связь между системами.',
    inputSchema: createRelationToolArgsSchema,
    mappedCommand: 'createRelation',
    readOnly: false,
  },
  update_relation: {
    name: 'update_relation',
    description: 'Обновить существующую связь.',
    inputSchema: updateRelationToolArgsSchema,
    mappedCommand: 'updateRelation',
    readOnly: false,
  },
  delete_relation: {
    name: 'delete_relation',
    description: 'Удалить связь из проекта.',
    inputSchema: deleteRelationToolArgsSchema,
    mappedCommand: 'deleteRelation',
    readOnly: false,
  },
  open_landscape_tab: {
    name: 'open_landscape_tab',
    description: 'Открыть вкладку карты.',
    inputSchema: z.object({}).strict(),
    mappedCommand: 'openLandscapeTab',
    readOnly: false,
  },
  open_system_tab: {
    name: 'open_system_tab',
    description: 'Открыть вкладку системы.',
    inputSchema: openSystemTabToolArgsSchema,
    mappedCommand: 'openSystemTab',
    readOnly: false,
  },
  close_tab: {
    name: 'close_tab',
    description: 'Закрыть вкладку.',
    inputSchema: z.object({ tabId: z.string().min(1) }).strict(),
    mappedCommand: 'closeTab',
    readOnly: false,
  },
  set_active_tab: {
    name: 'set_active_tab',
    description: 'Сделать вкладку активной.',
    inputSchema: setActiveTabToolArgsSchema,
    mappedCommand: 'setActiveTab',
    readOnly: false,
  },
  update_project_metadata: {
    name: 'update_project_metadata',
    description: 'Обновить имя, описание или metadata проекта.',
    inputSchema: updateProjectMetadataArgsSchema,
    mappedCommand: 'updateProjectMetadata',
    readOnly: false,
  },
  add_system_doc: {
    name: 'add_system_doc',
    description: 'Добавить документ в паспорт системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        title: z.string().trim().min(1).optional(),
        content: z.string().optional(),
      })
      .strict(),
    mappedCommand: 'addSystemDoc',
    readOnly: false,
  },
  update_system_doc: {
    name: 'update_system_doc',
    description: 'Обновить документ системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        docId: z.string().min(1),
        changes: z.record(z.string(), z.unknown()),
      })
      .strict(),
    mappedCommand: 'updateSystemDoc',
    readOnly: false,
  },
  delete_system_doc: {
    name: 'delete_system_doc',
    description: 'Удалить документ системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        docId: z.string().min(1),
      })
      .strict(),
    mappedCommand: 'deleteSystemDoc',
    readOnly: false,
  },
  add_config_entry: {
    name: 'add_config_entry',
    description: 'Добавить конфиг в паспорт системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        key: z.string().trim().min(1).optional(),
        description: z.string().optional(),
        environment: z.string().optional(),
      })
      .strict(),
    mappedCommand: 'addConfigEntry',
    readOnly: false,
  },
  update_config_entry: {
    name: 'update_config_entry',
    description: 'Обновить конфиг системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        configId: z.string().min(1),
        changes: z.record(z.string(), z.unknown()),
      })
      .strict(),
    mappedCommand: 'updateConfigEntry',
    readOnly: false,
  },
  delete_config_entry: {
    name: 'delete_config_entry',
    description: 'Удалить конфиг системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        configId: z.string().min(1),
      })
      .strict(),
    mappedCommand: 'deleteConfigEntry',
    readOnly: false,
  },
  add_job: {
    name: 'add_job',
    description: 'Добавить job в паспорт системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        name: z.string().trim().min(1).optional(),
      })
      .strict(),
    mappedCommand: 'addJob',
    readOnly: false,
  },
  update_job: {
    name: 'update_job',
    description: 'Обновить job системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        jobId: z.string().min(1),
        changes: z.record(z.string(), z.unknown()),
      })
      .strict(),
    mappedCommand: 'updateJob',
    readOnly: false,
  },
  delete_job: {
    name: 'delete_job',
    description: 'Удалить job системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        jobId: z.string().min(1),
      })
      .strict(),
    mappedCommand: 'deleteJob',
    readOnly: false,
  },
  add_integration: {
    name: 'add_integration',
    description: 'Добавить интеграцию в паспорт системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        name: z.string().trim().min(1).optional(),
      })
      .strict(),
    mappedCommand: 'addIntegration',
    readOnly: false,
  },
  update_integration: {
    name: 'update_integration',
    description: 'Обновить интеграцию системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        integrationId: z.string().min(1),
        changes: z.record(z.string(), z.unknown()),
      })
      .strict(),
    mappedCommand: 'updateIntegration',
    readOnly: false,
  },
  delete_integration: {
    name: 'delete_integration',
    description: 'Удалить интеграцию системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        integrationId: z.string().min(1),
      })
      .strict(),
    mappedCommand: 'deleteIntegration',
    readOnly: false,
  },
  add_database: {
    name: 'add_database',
    description: 'Добавить базу данных в паспорт системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        name: z.string().trim().min(1).optional(),
      })
      .strict(),
    mappedCommand: 'addDatabase',
    readOnly: false,
  },
  update_database: {
    name: 'update_database',
    description: 'Обновить базу данных системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        databaseId: z.string().min(1),
        changes: z.record(z.string(), z.unknown()),
      })
      .strict(),
    mappedCommand: 'updateDatabase',
    readOnly: false,
  },
  delete_database: {
    name: 'delete_database',
    description: 'Удалить базу данных системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        databaseId: z.string().min(1),
      })
      .strict(),
    mappedCommand: 'deleteDatabase',
    readOnly: false,
  },
  add_procedure: {
    name: 'add_procedure',
    description: 'Добавить процедуру в паспорт системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        name: z.string().trim().min(1).optional(),
      })
      .strict(),
    mappedCommand: 'addProcedure',
    readOnly: false,
  },
  update_procedure: {
    name: 'update_procedure',
    description: 'Обновить процедуру системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        procedureId: z.string().min(1),
        changes: z.record(z.string(), z.unknown()),
      })
      .strict(),
    mappedCommand: 'updateProcedure',
    readOnly: false,
  },
  delete_procedure: {
    name: 'delete_procedure',
    description: 'Удалить процедуру системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        procedureId: z.string().min(1),
      })
      .strict(),
    mappedCommand: 'deleteProcedure',
    readOnly: false,
  },
  add_system_note: {
    name: 'add_system_note',
    description: 'Добавить заметку к системе.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        name: z.string().trim().min(1).optional(),
      })
      .strict(),
    mappedCommand: 'addSystemNote',
    readOnly: false,
  },
  update_system_note: {
    name: 'update_system_note',
    description: 'Обновить заметку системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        noteId: z.string().min(1),
        changes: z.record(z.string(), z.unknown()),
      })
      .strict(),
    mappedCommand: 'updateSystemNote',
    readOnly: false,
  },
  delete_system_note: {
    name: 'delete_system_note',
    description: 'Удалить заметку системы.',
    inputSchema: z
      .object({
        systemId: z.string().min(1),
        noteId: z.string().min(1),
      })
      .strict(),
    mappedCommand: 'deleteSystemNote',
    readOnly: false,
  },
  get_project_summary: {
    name: 'get_project_summary',
    description: 'Получить краткую сводку проекта.',
    inputSchema: z.object({}).strict(),
    readOnly: true,
  },
  list_systems: {
    name: 'list_systems',
    description: 'Получить список систем проекта.',
    inputSchema: z.object({}).strict(),
    readOnly: true,
  },
  get_system_by_id: {
    name: 'get_system_by_id',
    description: 'Получить систему по id.',
    inputSchema: systemIdArgsSchema,
    readOnly: true,
  },
  get_system_by_name: {
    name: 'get_system_by_name',
    description: 'Получить систему по имени.',
    inputSchema: getSystemByNameArgsSchema,
    readOnly: true,
  },
  list_relations: {
    name: 'list_relations',
    description: 'Получить список связей проекта.',
    inputSchema: z.object({}).strict(),
    readOnly: true,
  },
  get_open_tabs: {
    name: 'get_open_tabs',
    description: 'Получить список открытых вкладок.',
    inputSchema: z.object({}).strict(),
    readOnly: true,
  },
  get_system_details: {
    name: 'get_system_details',
    description: 'Получить полные детали системы.',
    inputSchema: systemIdArgsSchema,
    readOnly: true,
  },
};

type RegisteredTool = McpToolDefinition<any>;

function toToolErrorCode(code?: string) {
  switch (code) {
    case 'validation_error':
      return 'validation_error';
    case 'not_found':
      return 'not_found';
    case 'duplicate_entity':
      return 'duplicate_entity';
    case 'invalid_operation':
      return 'invalid_operation';
    case 'persistence_error':
      return 'persistence_error';
    default:
      return 'internal_error';
  }
}

function createFailureResult<TData = unknown>(
  toolName: string,
  code: ToolExecutionResult['code'],
  errors: string[],
  warnings: string[] = [],
  commandType?: ApplicationCommand['type'] | string,
): ToolExecutionResult<TData> {
  return {
    success: false,
    toolName,
    commandType,
    code,
    errors,
    warnings,
  };
}

function mapCommandResult<TData>(
  toolName: string,
  commandType: ApplicationCommand['type'],
  result: CommandResult<TData>,
): ToolExecutionResult<TData> {
  if (result.success) {
    return {
      success: true,
      toolName,
      commandType,
      data: result.data,
      warnings: result.warnings ?? [],
    };
  }

  return {
    success: false,
    toolName,
    commandType,
    code: toToolErrorCode(result.errors[0]?.code),
    warnings: result.warnings ?? [],
    errors: result.errors.map((error) => error.message),
  };
}

function getProjectSummary(project: Project | null) {
  if (!project) {
    return null;
  }

  return {
    id: project.id,
    name: project.name,
    description: project.description,
    systemCount: project.systems.length,
    relationCount: project.relations.length,
    noteCount: project.notes.length,
    tagCount: project.tags.length,
    updatedAt: project.updatedAt,
  };
}

function getSystemSummary(system: System) {
  return {
    id: system.id,
    name: system.name,
    description: system.description,
    type: system.type,
    criticality: system.criticality,
    status: system.status,
    docs: system.docs.length,
    apiEndpoints: system.apiEndpoints.length,
    databases: system.databases.length,
    procedures: system.procedures.length,
    jobs: system.jobs.length,
    configs: system.configs.length,
    integrations: system.integrations.length,
    notes: system.notes.length,
  };
}

function buildTools(host: ApplicationCommandHost, dispatcher: ApplicationCommandDispatcher) {
  return registry;
}

export class McpCommandAdapter {
  constructor(
    private readonly host: ApplicationCommandHost,
    private readonly dispatcher: ApplicationCommandDispatcher,
    private readonly tools = buildTools(host, dispatcher),
  ) {}

  listTools(): RegisteredTool[] {
    return Object.values(this.tools);
  }

  async executeTool(toolName: string, args: unknown): Promise<ToolExecutionResult> {
    const definition = this.tools[toolName as keyof typeof this.tools];

    if (!definition) {
      return createFailureResult(toolName, 'unsupported_tool', [`Инструмент "${toolName}" не зарегистрирован.`]);
    }

    const parsed = definition.inputSchema.safeParse(args);
    if (!parsed.success) {
      return createFailureResult(
        toolName,
        'validation_error',
        parsed.error.issues.map((issue) => issue.message),
        [],
        definition.mappedCommand,
      );
    }

    if (definition.readOnly) {
      return this.executeReadOnly(toolName, definition, parsed.data);
    }

    if (!definition.mappedCommand) {
      return createFailureResult(toolName, 'internal_error', ['Для инструмента не задан mapped command.']);
    }

    const command = this.buildCommand(definition.mappedCommand, parsed.data);
    const result = await this.dispatcher.execute(command);
    return mapCommandResult(toolName, command.type, result);
  }

  private buildCommand(commandType: ApplicationCommand['type'], args: any): ApplicationCommand {
    switch (commandType) {
      case 'createSystem':
        return { type: 'createSystem', payload: args };
      case 'updateSystem':
        return { type: 'updateSystem', payload: args };
      case 'deleteSystem':
        return { type: 'deleteSystem', payload: args };
      case 'createRelation':
        return { type: 'createRelation', payload: args };
      case 'updateRelation':
        return { type: 'updateRelation', payload: args };
      case 'deleteRelation':
        return { type: 'deleteRelation', payload: args };
      case 'openLandscapeTab':
        return { type: 'openLandscapeTab', payload: args };
      case 'openSystemTab':
        return { type: 'openSystemTab', payload: args };
      case 'closeTab':
        return { type: 'closeTab', payload: args };
      case 'setActiveTab':
        return { type: 'setActiveTab', payload: args };
      case 'updateProjectMetadata':
        return { type: 'updateProjectMetadata', payload: args };
      case 'addSystemDoc':
        return { type: 'addSystemDoc', payload: args };
      case 'updateSystemDoc':
        return { type: 'updateSystemDoc', payload: args };
      case 'deleteSystemDoc':
        return { type: 'deleteSystemDoc', payload: args };
      case 'addApiEndpoint':
        return { type: 'addApiEndpoint', payload: args };
      case 'updateApiEndpoint':
        return { type: 'updateApiEndpoint', payload: args };
      case 'deleteApiEndpoint':
        return { type: 'deleteApiEndpoint', payload: args };
      case 'addDatabase':
        return { type: 'addDatabase', payload: args };
      case 'updateDatabase':
        return { type: 'updateDatabase', payload: args };
      case 'deleteDatabase':
        return { type: 'deleteDatabase', payload: args };
      case 'addProcedure':
        return { type: 'addProcedure', payload: args };
      case 'updateProcedure':
        return { type: 'updateProcedure', payload: args };
      case 'deleteProcedure':
        return { type: 'deleteProcedure', payload: args };
      case 'addJob':
        return { type: 'addJob', payload: args };
      case 'updateJob':
        return { type: 'updateJob', payload: args };
      case 'deleteJob':
        return { type: 'deleteJob', payload: args };
      case 'addConfigEntry':
        return { type: 'addConfigEntry', payload: args };
      case 'updateConfigEntry':
        return { type: 'updateConfigEntry', payload: args };
      case 'deleteConfigEntry':
        return { type: 'deleteConfigEntry', payload: args };
      case 'addIntegration':
        return { type: 'addIntegration', payload: args };
      case 'updateIntegration':
        return { type: 'updateIntegration', payload: args };
      case 'deleteIntegration':
        return { type: 'deleteIntegration', payload: args };
      case 'addSystemNote':
        return { type: 'addSystemNote', payload: args };
      case 'updateSystemNote':
        return { type: 'updateSystemNote', payload: args };
      case 'deleteSystemNote':
        return { type: 'deleteSystemNote', payload: args };
      default:
        throw new Error(`Unsupported command type: ${commandType}`);
    }
  }

  private async executeReadOnly<TArgs>(toolName: string, definition: RegisteredTool, args: TArgs): Promise<ToolExecutionResult> {
    const snapshot = this.host.getState();
    const project = snapshot.currentProject;

    switch (toolName) {
      case 'get_project_summary':
        return {
          success: true,
          toolName,
          data: getProjectSummary(project),
          warnings: project ? [] : ['Проект не открыт.'],
        };
      case 'list_systems':
        return {
          success: true,
          toolName,
          data: project?.systems.map((system) => getSystemSummary(system)) ?? [],
          warnings: project ? [] : ['Проект не открыт.'],
        };
      case 'get_system_by_id': {
        const { systemId } = args as z.infer<typeof systemIdArgsSchema>;
        const system = project?.systems.find((item) => item.id === systemId) ?? null;
        if (!system) {
          return createFailureResult(toolName, 'not_found', ['Система не найдена.']);
        }

        return {
          success: true,
          toolName,
          data: system,
        };
      }
      case 'get_system_by_name': {
        const { name } = args as z.infer<typeof getSystemByNameArgsSchema>;
        const system = project?.systems.find((item) => item.name.trim().toLowerCase() === name.trim().toLowerCase()) ?? null;
        if (!system) {
          return createFailureResult(toolName, 'not_found', ['Система не найдена.']);
        }

        return {
          success: true,
          toolName,
          data: system,
        };
      }
      case 'list_relations':
        return {
          success: true,
          toolName,
          data: project?.relations ?? [],
          warnings: project ? [] : ['Проект не открыт.'],
        };
      case 'get_open_tabs':
        return {
          success: true,
          toolName,
          data: snapshot.tabs,
        };
      case 'get_system_details': {
        const { systemId } = args as z.infer<typeof systemIdArgsSchema>;
        const system = project?.systems.find((item) => item.id === systemId) ?? null;
        if (!system) {
          return createFailureResult(toolName, 'not_found', ['Система не найдена.']);
        }

        return {
          success: true,
          toolName,
          data: {
            system,
            summary: getSystemSummary(system),
            relations: project?.relations.filter(
              (relation) => relation.sourceSystemId === systemId || relation.targetSystemId === systemId,
            ),
          },
        };
      }
      default:
        return createFailureResult(toolName, 'unsupported_tool', [`Инструмент "${toolName}" не поддерживает чтение.`]);
    }
  }
}
