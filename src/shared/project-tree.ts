import type { BackendInfo, DatabaseInfo, Project, StoredProcedureInfo, System, SystemType } from './domain';
import { getSystemIconName, type IconName } from './icon-ids';

export type ProjectTreeSection =
  | 'overview'
  | 'backend'
  | 'api'
  | 'database'
  | 'procedures'
  | 'integrations'
  | 'jobs'
  | 'configs'
  | 'docs'
  | 'notes'
  | 'processes'
  | 'global-notes';

export type ProjectTreeNodeType =
  | 'group'
  | 'system'
  | 'system-overview'
  | 'system-section'
  | 'api-endpoint'
  | 'database'
  | 'procedure'
  | 'integration'
  | 'job'
  | 'config'
  | 'doc'
  | 'system-note'
  | 'process'
  | 'project-note';

export type ProjectTreeGroupKind = 'project' | 'systems' | 'processes' | 'global-notes';

export interface ProjectTreeNode {
  id: string;
  type: ProjectTreeNodeType;
  label: string;
  icon: IconName;
  children: ProjectTreeNode[];
  searchText: string;
  meta?: string;
  count?: number;
  systemId?: string;
  entityId?: string;
  section?: ProjectTreeSection;
  groupKind?: ProjectTreeGroupKind;
  systemType?: SystemType;
  loadChildren?: () => Promise<ProjectTreeNode[]>;
}

type SortableNode = Pick<ProjectTreeNode, 'label'>;

const collator = new Intl.Collator('ru', { sensitivity: 'base', numeric: true });

function sortNodes<T extends SortableNode>(nodes: T[]) {
  return [...nodes].sort((left, right) => collator.compare(left.label, right.label));
}

function normalizeSearch(parts: Array<string | undefined>) {
  return parts
    .filter(Boolean)
    .join(' ')
    .trim()
    .toLowerCase();
}

function createGroupNode(input: {
  id: string;
  label: string;
  icon: IconName;
  children: ProjectTreeNode[];
  searchText?: string;
  meta?: string;
  count?: number;
  groupKind: ProjectTreeGroupKind;
  loadChildren?: () => Promise<ProjectTreeNode[]>;
}): ProjectTreeNode {
  return {
    id: input.id,
    type: 'group',
    label: input.label,
    icon: input.icon,
    children: input.children,
    searchText: normalizeSearch([input.label, input.meta, input.searchText, input.count ? String(input.count) : undefined]),
    meta: input.meta,
    count: input.count,
    groupKind: input.groupKind,
    loadChildren: input.loadChildren,
  };
}

function createEntityNode(input: {
  id: string;
  type: Exclude<ProjectTreeNodeType, 'group' | 'system'>;
  label: string;
  icon: IconName;
  systemId?: string;
  entityId?: string;
  section?: ProjectTreeSection;
  meta?: string;
  searchText?: string;
}): ProjectTreeNode {
  return {
    id: input.id,
    type: input.type,
    label: input.label,
    icon: input.icon,
    children: [],
    searchText: normalizeSearch([input.label, input.meta, input.searchText]),
    meta: input.meta,
    systemId: input.systemId,
    entityId: input.entityId,
    section: input.section,
  };
}

function createSystemSectionNode(input: {
  id: string;
  label: string;
  icon: IconName;
  count: number;
  children: ProjectTreeNode[];
  searchText?: string;
  meta?: string;
  loadChildren?: () => Promise<ProjectTreeNode[]>;
  systemId: string;
  section: Exclude<ProjectTreeSection, 'processes' | 'global-notes'>;
}): ProjectTreeNode {
  return {
    id: input.id,
    type: 'system-section',
    label: input.label,
    icon: input.icon,
    children: input.children,
    searchText: normalizeSearch([input.label, input.meta, input.searchText, String(input.count)]),
    meta: input.meta,
    count: input.count,
    systemId: input.systemId,
    section: input.section,
    loadChildren: input.loadChildren,
  };
}

function countFilledBackendFields(backendInfo: BackendInfo) {
  return [
    backendInfo.solutionPath,
    backendInfo.projectPaths.length > 0 ? backendInfo.projectPaths.join(' ') : '',
    backendInfo.techStack.length > 0 ? backendInfo.techStack.join(' ') : '',
    backendInfo.entryPoints.length > 0 ? backendInfo.entryPoints.join(' ') : '',
    backendInfo.backgroundServices.length > 0 ? backendInfo.backgroundServices.join(' ') : '',
    backendInfo.comments,
  ].filter((value) => value.trim().length > 0).length;
}

function buildSystemOverviewNode(system: System): ProjectTreeNode {
  return createEntityNode({
    id: `system:${system.id}:overview`,
    type: 'system-overview',
    label: 'Обзор',
    icon: 'project',
    systemId: system.id,
    section: 'overview',
    meta: 'Паспорт системы',
    searchText: normalizeSearch([
      system.name,
      system.description,
      system.type,
      system.tags.join(' '),
      system.owners.join(' '),
      system.environments.join(' '),
      system.criticality,
      system.status,
    ]),
  });
}

function buildDocNodes(system: System): ProjectTreeNode[] {
  return sortNodes(
    system.docs.map<ProjectTreeNode>((doc) =>
      createEntityNode({
        id: `doc:${system.id}:${doc.id}`,
        type: 'doc',
        label: doc.title,
        icon: 'docs',
        systemId: system.id,
        entityId: doc.id,
        section: 'docs',
        meta: system.name,
        searchText: normalizeSearch([doc.title, doc.content, system.name]),
      }),
    ),
  );
}

function buildJobNodes(system: System): ProjectTreeNode[] {
  return sortNodes(
    system.jobs.map<ProjectTreeNode>((job) =>
      createEntityNode({
        id: `job:${system.id}:${job.id}`,
        type: 'job',
        label: job.name,
        icon: 'jobs',
        systemId: system.id,
        entityId: job.id,
        section: 'jobs',
        meta: job.schedule || 'Без расписания',
        searchText: normalizeSearch([job.name, job.description, job.schedule, system.name]),
      }),
    ),
  );
}

function buildConfigNodes(system: System): ProjectTreeNode[] {
  return sortNodes(
    system.configs.map<ProjectTreeNode>((config) =>
      createEntityNode({
        id: `config:${system.id}:${config.id}`,
        type: 'config',
        label: config.key,
        icon: 'configs',
        systemId: system.id,
        entityId: config.id,
        section: 'configs',
        meta: config.category,
        searchText: normalizeSearch([config.key, config.description, config.category, config.environment, system.name]),
      }),
    ),
  );
}

function buildIntegrationNodes(system: System): ProjectTreeNode[] {
  return sortNodes(
    system.integrations.map<ProjectTreeNode>((integration) =>
      createEntityNode({
        id: `integration:${system.id}:${integration.id}`,
        type: 'integration',
        label: integration.name,
        icon: 'integrations',
        systemId: system.id,
        entityId: integration.id,
        section: 'integrations',
        meta: integration.protocol,
        searchText: normalizeSearch([
          integration.name,
          integration.description,
          integration.protocol,
          integration.targetDisplayName,
          system.name,
        ]),
      }),
    ),
  );
}

function buildApiNodes(system: System): ProjectTreeNode[] {
  return sortNodes(
    system.apiEndpoints.map<ProjectTreeNode>((endpoint) =>
      createEntityNode({
        id: `api:${system.id}:${endpoint.id}`,
        type: 'api-endpoint',
        label: endpoint.name,
        icon: 'docs',
        systemId: system.id,
        entityId: endpoint.id,
        section: 'api',
        meta: `${endpoint.method}${endpoint.route ? ` ${endpoint.route}` : ''}`,
        searchText: normalizeSearch([
          endpoint.name,
          endpoint.route,
          endpoint.description,
          endpoint.requestSummary,
          endpoint.responseSummary,
          endpoint.tags.join(' '),
          system.name,
        ]),
      }),
    ),
  );
}

function buildDatabaseNodes(system: System): ProjectTreeNode[] {
  return sortNodes(
    system.databases.map<ProjectTreeNode>((database) =>
      createEntityNode({
        id: `database:${system.id}:${database.id}`,
        type: 'database',
        label: database.name,
        icon: 'database',
        systemId: system.id,
        entityId: database.id,
        section: 'database',
        meta: database.engine || database.environment || 'База данных',
        searchText: normalizeSearch([
          database.name,
          database.engine,
          database.description,
          database.hostOrServer,
          database.databaseName,
          database.environment,
          database.owner,
          system.name,
        ]),
      }),
    ),
  );
}

function buildProcedureNodes(system: System): ProjectTreeNode[] {
  return sortNodes(
    system.procedures.map<ProjectTreeNode>((procedure) =>
      createEntityNode({
        id: `procedure:${system.id}:${procedure.id}`,
        type: 'procedure',
        label: procedure.name,
        icon: 'database',
        systemId: system.id,
        entityId: procedure.id,
        section: 'procedures',
        meta: procedure.usageType,
        searchText: normalizeSearch([
          procedure.name,
          procedure.linkedDatabaseName,
          procedure.description,
          procedure.parametersSummary,
          procedure.resultSummary,
          system.name,
        ]),
      }),
    ),
  );
}

function buildSystemNoteNodes(system: System): ProjectTreeNode[] {
  return sortNodes(
    system.notes.map<ProjectTreeNode>((note) =>
      createEntityNode({
        id: `system-note:${system.id}:${note.id}`,
        type: 'system-note',
        label: note.name,
        icon: 'notes',
        systemId: system.id,
        entityId: note.id,
        section: 'notes',
        meta: note.tags.length > 0 ? note.tags.join(', ') : 'Заметка',
        searchText: normalizeSearch([note.name, note.description, note.tags.join(' '), system.name]),
      }),
    ),
  );
}

function buildSystemChildren(system: System, lazy: boolean): ProjectTreeNode[] {
  const sectionFactories: Array<{
    section: Exclude<ProjectTreeSection, 'overview' | 'processes' | 'global-notes'>;
    label: string;
    icon: IconName;
    count: number;
    buildChildren: () => ProjectTreeNode[];
    loadable?: boolean;
  }> = [
    {
      section: 'backend',
      label: 'Бэкенд',
      icon: 'backend',
      count: countFilledBackendFields(system.backendInfo),
      buildChildren: () => [],
      loadable: false,
    },
    {
      section: 'api',
      label: 'API',
      icon: 'docs',
      count: system.apiEndpoints.length,
      buildChildren: () => buildApiNodes(system),
      loadable: true,
    },
    {
      section: 'database',
      label: 'Базы данных',
      icon: 'database',
      count: system.databases.length,
      buildChildren: () => buildDatabaseNodes(system),
      loadable: true,
    },
    {
      section: 'procedures',
      label: 'Процедуры',
      icon: 'database',
      count: system.procedures.length,
      buildChildren: () => buildProcedureNodes(system),
      loadable: true,
    },
    {
      section: 'integrations',
      label: 'Интеграции',
      icon: 'integrations',
      count: system.integrations.length,
      buildChildren: () => buildIntegrationNodes(system),
    },
    {
      section: 'jobs',
      label: 'Джобы',
      icon: 'jobs',
      count: system.jobs.length,
      buildChildren: () => buildJobNodes(system),
    },
    {
      section: 'configs',
      label: 'Конфиги',
      icon: 'configs',
      count: system.configs.length,
      buildChildren: () => buildConfigNodes(system),
    },
    {
      section: 'docs',
      label: 'Документы',
      icon: 'docs',
      count: system.docs.length,
      buildChildren: () => buildDocNodes(system),
    },
    {
      section: 'notes',
      label: 'Заметки',
      icon: 'notes',
      count: system.notes.length,
      buildChildren: () => buildSystemNoteNodes(system),
    },
  ];

  return [
    buildSystemOverviewNode(system),
    ...sectionFactories.map((item) => {
      const children = lazy ? [] : item.buildChildren();
      const loadChildren = lazy && item.loadable !== false ? async () => item.buildChildren() : undefined;

      return createSystemSectionNode({
        id: `system:${system.id}:${item.section}`,
        label: item.label,
        icon: item.icon,
        children,
        meta: String(item.count),
        count: item.count,
        loadChildren,
        systemId: system.id,
        section: item.section,
        searchText: normalizeSearch([
          system.name,
          system.description,
          item.label,
          children.map((child) => child.searchText).join(' '),
        ]),
      });
    }),
  ];
}

function buildSystemNode(system: System, lazy: boolean): ProjectTreeNode {
  const children = lazy ? [] : buildSystemChildren(system, false);
  const loadChildren = lazy ? async () => buildSystemChildren(system, true) : undefined;

  return {
    id: `system:${system.id}`,
    type: 'system',
    label: system.name,
    icon: getSystemIconName(system.type),
    children,
    searchText: normalizeSearch([
      system.name,
      system.description,
      system.type,
      system.tags.join(' '),
      system.owners.join(' '),
      system.environments.join(' '),
      system.criticality,
      system.status,
    ]),
    meta: 'Паспорт',
    systemId: system.id,
    loadChildren,
  };
}

function buildProcessNodes(project: Project): ProjectTreeNode[] {
  return sortNodes(
    project.processes.map<ProjectTreeNode>((process) =>
      createEntityNode({
        id: `process:${process.id}`,
        type: 'process',
        label: process.name,
        icon: 'stack',
        entityId: process.id,
        section: 'processes',
        meta: `${process.blocks.length} блоков · ${process.links.length} связей`,
        searchText: normalizeSearch([
          process.name,
          process.description,
          process.relatedSystemIds.join(' '),
          process.blocks.map((block) => `${block.title} ${block.content} ${block.tags.join(' ')}`).join(' '),
        ]),
      }),
    ),
  );
}

function buildProjectNoteNodes(project: Project): ProjectTreeNode[] {
  return sortNodes(
    project.notes.map<ProjectTreeNode>((note) =>
      createEntityNode({
        id: `project-note:${note.id}`,
        type: 'project-note',
        label: note.name,
        icon: 'notes',
        entityId: note.id,
        section: 'global-notes',
        meta: note.tags.length > 0 ? note.tags.join(', ') : 'Проектная заметка',
        searchText: normalizeSearch([note.name, note.description, note.tags.join(' ')]),
      }),
    ),
  );
}

function buildSystemsGroup(project: Project, lazy: boolean) {
  const children = lazy ? [] : sortNodes(project.systems.map((system) => buildSystemNode(system, false)));
  const loadChildren = lazy ? async () => sortNodes(project.systems.map((system) => buildSystemNode(system, true))) : undefined;

  return createGroupNode({
    id: 'group:systems',
    label: 'Системы',
    icon: 'systems',
    children,
    meta: `${project.systems.length}`,
    count: project.systems.length,
    groupKind: 'systems',
    loadChildren,
    searchText: normalizeSearch([
      project.name,
      project.description,
      project.systems.map((system) => `${system.name} ${system.description} ${system.tags.join(' ')}`).join(' '),
    ]),
  });
}

function buildProcessesGroup(project: Project, lazy: boolean) {
  const children = lazy ? [] : buildProcessNodes(project);
  const loadChildren = lazy ? async () => buildProcessNodes(project) : undefined;

  return createGroupNode({
    id: 'group:processes',
    label: 'Процессы',
    icon: 'stack',
    children,
    meta: `${project.processes.length}`,
    count: project.processes.length,
    groupKind: 'processes',
    loadChildren,
    searchText: normalizeSearch([
      project.processes.map((process) => `${process.name} ${process.description}`).join(' '),
    ]),
  });
}

function buildGlobalNotesGroup(project: Project, lazy: boolean) {
  const children = lazy ? [] : buildProjectNoteNodes(project);
  const loadChildren = lazy ? async () => buildProjectNoteNodes(project) : undefined;

  return createGroupNode({
    id: 'group:global-notes',
    label: 'Общие заметки',
    icon: 'notes',
    children,
    meta: `${project.notes.length}`,
    count: project.notes.length,
    groupKind: 'global-notes',
    loadChildren,
    searchText: normalizeSearch([
      project.notes.map((note) => `${note.name} ${note.description} ${note.tags.join(' ')}`).join(' '),
    ]),
  });
}

function buildProjectTreeInternal(project: Project, lazy: boolean): ProjectTreeNode {
  return createGroupNode({
    id: `project:${project.id}`,
    label: project.name,
    icon: 'project',
    children: [
      buildSystemsGroup(project, lazy),
      buildProcessesGroup(project, lazy),
      buildGlobalNotesGroup(project, lazy),
    ],
    searchText: project.description,
    meta: project.description,
    groupKind: 'project',
    loadChildren: undefined,
  });
}

export function createProjectTreeViewModel(project: Project): ProjectTreeNode {
  return buildProjectTreeInternal(project, true);
}

export function buildProjectTree(project: Project): ProjectTreeNode {
  return buildProjectTreeInternal(project, false);
}
