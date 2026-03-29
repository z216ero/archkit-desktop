import type { Project, System, SystemType } from './domain';
import { getSystemIconName, type IconName } from './icon-ids';

export type ProjectTreeSection = 'overview' | 'docs' | 'jobs' | 'configs' | 'integrations';
export type ProjectTreeNodeType = 'group' | 'system' | 'integration' | 'job' | 'config' | 'doc';
export type ProjectTreeGroupKind =
  | 'project'
  | 'systems'
  | 'system-type'
  | 'systems-other'
  | 'integrations'
  | 'jobs'
  | 'configs'
  | 'docs';

export interface ProjectTreeNode {
  id: string;
  type: ProjectTreeNodeType;
  label: string;
  icon: IconName;
  children: ProjectTreeNode[];
  searchText: string;
  meta?: string;
  systemId?: string;
  entityId?: string;
  section?: ProjectTreeSection;
  groupKind?: ProjectTreeGroupKind;
  systemType?: SystemType;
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
  groupKind: ProjectTreeGroupKind;
  systemType?: SystemType;
}): ProjectTreeNode {
  return {
    id: input.id,
    type: 'group',
    label: input.label,
    icon: input.icon,
    children: input.children,
    searchText: normalizeSearch([input.label, input.searchText]),
    groupKind: input.groupKind,
    systemType: input.systemType,
  };
}

function buildSystemNode(system: System): ProjectTreeNode {
  return {
    id: `system:${system.id}`,
    type: 'system',
    label: system.name,
    icon: getSystemIconName(system.type),
    children: [],
    systemId: system.id,
    section: 'overview',
    meta: system.type,
    searchText: normalizeSearch([
      system.name,
      system.description,
      system.type,
      system.tags.join(' '),
      system.owners.join(' '),
      system.environments.join(' '),
    ]),
  };
}

function buildDocNodes(project: Project) {
  return sortNodes(
    project.systems.flatMap((system) =>
      system.docs.map<ProjectTreeNode>((doc) => ({
        id: `doc:${system.id}:${doc.id}`,
        type: 'doc',
        label: doc.title,
        icon: 'docs',
        children: [],
        systemId: system.id,
        entityId: doc.id,
        section: 'docs',
        meta: system.name,
        searchText: normalizeSearch([doc.title, doc.content, system.name]),
      })),
    ),
  );
}

function buildJobNodes(project: Project) {
  return sortNodes(
    project.systems.flatMap((system) =>
      system.jobs.map<ProjectTreeNode>((job) => ({
        id: `job:${system.id}:${job.id}`,
        type: 'job',
        label: job.name,
        icon: 'jobs',
        children: [],
        systemId: system.id,
        entityId: job.id,
        section: 'jobs',
        meta: system.name,
        searchText: normalizeSearch([job.name, job.description, job.schedule, system.name]),
      })),
    ),
  );
}

function buildConfigNodes(project: Project) {
  return sortNodes(
    project.systems.flatMap((system) =>
      system.configs.map<ProjectTreeNode>((config) => ({
        id: `config:${system.id}:${config.id}`,
        type: 'config',
        label: config.key,
        icon: 'configs',
        children: [],
        systemId: system.id,
        entityId: config.id,
        section: 'configs',
        meta: system.name,
        searchText: normalizeSearch([
          config.key,
          config.description,
          config.category,
          config.environment,
          system.name,
        ]),
      })),
    ),
  );
}

function buildIntegrationNodes(project: Project) {
  return sortNodes(
    project.systems.flatMap((system) =>
      system.integrations.map<ProjectTreeNode>((integration) => ({
        id: `integration:${system.id}:${integration.id}`,
        type: 'integration',
        label: integration.name,
        icon: 'integrations',
        children: [],
        systemId: system.id,
        entityId: integration.id,
        section: 'integrations',
        meta: system.name,
        searchText: normalizeSearch([
          integration.name,
          integration.description,
          integration.protocol,
          integration.targetDisplayName,
          system.name,
        ]),
      })),
    ),
  );
}

function buildSystemsGroup(project: Project) {
  const systemsByType: Array<{ type: SystemType; label: string; icon: IconName }> = [
    { type: 'backend', label: 'Backend', icon: 'backend' },
    { type: 'frontend', label: 'Frontend', icon: 'frontend' },
    { type: 'database', label: 'Database', icon: 'database' },
  ];

  const groupedNodes = systemsByType
    .map(({ type, label, icon }) =>
      createGroupNode({
        id: `group:systems:${type}`,
        label,
        icon,
        children: sortNodes(project.systems.filter((system) => system.type === type).map(buildSystemNode)),
        groupKind: 'system-type',
        systemType: type,
      }),
    )
    .filter((group) => group.children.length > 0);

  const otherSystems = project.systems.filter(
    (system) => system.type !== 'backend' && system.type !== 'frontend' && system.type !== 'database',
  );

  if (otherSystems.length > 0) {
    groupedNodes.push(
      createGroupNode({
        id: 'group:systems:other',
        label: 'Прочее',
        icon: 'stack',
        children: sortNodes(otherSystems.map(buildSystemNode)),
        groupKind: 'systems-other',
      }),
    );
  }

  return createGroupNode({
    id: 'group:systems',
    label: 'Systems',
    icon: 'systems',
    children: groupedNodes,
    groupKind: 'systems',
  });
}

export function buildProjectTree(project: Project): ProjectTreeNode {
  return createGroupNode({
    id: `project:${project.id}`,
    label: project.name,
    icon: 'project',
    children: [
      buildSystemsGroup(project),
      createGroupNode({
        id: 'group:integrations',
        label: 'Integrations',
        icon: 'integrations',
        children: buildIntegrationNodes(project),
        groupKind: 'integrations',
      }),
      createGroupNode({
        id: 'group:jobs',
        label: 'Jobs',
        icon: 'jobs',
        children: buildJobNodes(project),
        groupKind: 'jobs',
      }),
      createGroupNode({
        id: 'group:configs',
        label: 'Configs',
        icon: 'configs',
        children: buildConfigNodes(project),
        groupKind: 'configs',
      }),
      createGroupNode({
        id: 'group:docs',
        label: 'Docs',
        icon: 'docs',
        children: buildDocNodes(project),
        groupKind: 'docs',
      }),
    ],
    searchText: project.description,
    groupKind: 'project',
  });
}
