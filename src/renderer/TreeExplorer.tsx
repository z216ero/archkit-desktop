import { memo, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import type { Project } from '../shared/domain';
import {
  buildProjectTree,
  createProjectTreeViewModel,
  type ProjectTreeNode,
  type ProjectTreeSection,
} from '../shared/project-tree';
import { Icon } from './icons';
import { findSystemTab } from './tab-state';
import type { SystemDetailsTab } from '../shared/workspace';
import { useAppStore } from './store';

type ContextMenuState = {
  node: ProjectTreeNode;
  x: number;
  y: number;
} | null;

function createDefaultExpandedIds(tree: ProjectTreeNode) {
  return new Set([tree.id]);
}

function isSystemContentSection(section?: ProjectTreeSection): section is Exclude<ProjectTreeSection, 'processes' | 'global-notes'> {
  return (
    section === 'overview' ||
    section === 'backend' ||
    section === 'api' ||
    section === 'database' ||
    section === 'procedures' ||
    section === 'integrations' ||
    section === 'jobs' ||
    section === 'configs' ||
    section === 'docs' ||
    section === 'notes'
  );
}

function getSystemTabForSection(section?: ProjectTreeSection): SystemDetailsTab {
  if (section === 'backend') {
    return 'backend';
  }

  if (section === 'api') {
    return 'api';
  }

  if (section === 'database') {
    return 'database';
  }

  if (section === 'procedures') {
    return 'procedures';
  }

  if (section === 'integrations') {
    return 'integrations';
  }

  if (section === 'jobs') {
    return 'jobs';
  }

  if (section === 'configs') {
    return 'configs';
  }

  if (section === 'docs') {
    return 'docs';
  }

  if (section === 'notes') {
    return 'notes';
  }

  return 'overview';
}

function collectExpandedIds(node: ProjectTreeNode, ids: Set<string>) {
  if (node.children.length > 0) {
    ids.add(node.id);
    for (const child of node.children) {
      collectExpandedIds(child, ids);
    }
  }
}

function filterTree(node: ProjectTreeNode, query: string): ProjectTreeNode | null {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return node;
  }

  const filteredChildren = node.children
    .map((child) => filterTree(child, normalized))
    .filter((child): child is ProjectTreeNode => child !== null);

  if (node.searchText.includes(normalized) || filteredChildren.length > 0) {
    return {
      ...node,
      children: filteredChildren,
    };
  }

  return null;
}

function TreeNodeItem(props: {
  depth: number;
  activeNodeId: string | null;
  expandedIds: Set<string>;
  getChildren: (node: ProjectTreeNode) => ProjectTreeNode[];
  node: ProjectTreeNode;
  selectedNodeId: string | null;
  onToggle: (node: ProjectTreeNode) => void;
  onSelect: (node: ProjectTreeNode) => void;
  onOpen: (node: ProjectTreeNode) => void;
  onContextMenu: (event: MouseEvent<HTMLButtonElement>, node: ProjectTreeNode) => void;
}) {
  const { depth, node } = props;
  const children = props.getChildren(node);
  const hasChildren = children.length > 0 || Boolean(node.loadChildren);
  const expanded = props.expandedIds.has(node.id);
  const active = props.activeNodeId === node.id;
  const selected = props.selectedNodeId === node.id;

  return (
    <div className="tree-node">
      <button
        type="button"
        className={[
          'tree-node__row',
          selected ? 'is-selected' : '',
          active ? 'is-active' : '',
          hasChildren ? 'is-branch' : 'is-leaf',
        ]
          .filter(Boolean)
          .join(' ')}
        style={{ paddingLeft: `${12 + depth * 16}px` }}
        onClick={() => props.onSelect(node)}
        onDoubleClick={() => props.onOpen(node)}
        onContextMenu={(event) => props.onContextMenu(event, node)}
      >
        <span
          className={hasChildren ? 'tree-node__chevron' : 'tree-node__chevron tree-node__chevron--empty'}
          onClick={(event) => {
            event.stopPropagation();
            if (hasChildren) {
              props.onToggle(node);
            }
          }}
        >
          {hasChildren ? <Icon name={expanded ? 'chevron-down' : 'chevron-right'} /> : null}
        </span>
        <span className="tree-node__icon">
          <Icon name={node.icon} />
        </span>
        <span className="tree-node__label">{node.label}</span>
        {node.meta ? <span className="tree-node__meta">{node.meta}</span> : null}
      </button>
      {hasChildren && expanded ? (
        <div className="tree-node__children">
          {children.map((child) => (
            <MemoTreeNodeItem
              key={child.id}
              depth={depth + 1}
              activeNodeId={props.activeNodeId}
              expandedIds={props.expandedIds}
              getChildren={props.getChildren}
              node={child}
              selectedNodeId={props.selectedNodeId}
              onToggle={props.onToggle}
              onSelect={props.onSelect}
              onOpen={props.onOpen}
              onContextMenu={props.onContextMenu}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

const MemoTreeNodeItem = memo(TreeNodeItem);

function ContextMenu(props: {
  canCreateForCategory: boolean;
  node: ProjectTreeNode;
  x: number;
  y: number;
  onCreateFromCategory: (node: ProjectTreeNode) => void;
  onOpenNode: (node: ProjectTreeNode) => void;
  onDeleteNode: (node: ProjectTreeNode) => void;
  onPrepareRelation: (node: ProjectTreeNode) => void;
}) {
  const { node } = props;

  return (
    <div className="tree-context-menu" style={{ left: props.x, top: props.y }} onClick={(event) => event.stopPropagation()}>
      {node.type === 'system' ? (
        <>
          <button type="button" className="tree-context-menu__item" onClick={() => props.onOpenNode(node)}>
            Открыть обзор
          </button>
          <button type="button" className="tree-context-menu__item" onClick={() => props.onPrepareRelation(node)}>
            Добавить связь
          </button>
          <button
            type="button"
            className="tree-context-menu__item tree-context-menu__item--danger"
            onClick={() => props.onDeleteNode(node)}
          >
            Удалить
          </button>
        </>
      ) : node.type === 'system-overview' || node.type === 'system-section' ? (
        <>
          <button type="button" className="tree-context-menu__item" onClick={() => props.onOpenNode(node)}>
            Открыть
          </button>
          {props.canCreateForCategory ? (
            <button type="button" className="tree-context-menu__item" onClick={() => props.onCreateFromCategory(node)}>
              Создать элемент
            </button>
          ) : null}
        </>
      ) : node.type === 'doc' ||
        node.type === 'job' ||
        node.type === 'config' ||
        node.type === 'api-endpoint' ||
        node.type === 'database' ||
        node.type === 'procedure' ||
        node.type === 'integration' ||
        node.type === 'system-note' ||
        node.type === 'process' ||
        node.type === 'project-note' ? (
        <>
          <button type="button" className="tree-context-menu__item" onClick={() => props.onOpenNode(node)}>
            Открыть
          </button>
          <button
            type="button"
            className="tree-context-menu__item tree-context-menu__item--danger"
            onClick={() => props.onDeleteNode(node)}
          >
            Удалить
          </button>
        </>
      ) : node.type === 'group' ? (
        <button
          type="button"
          className="tree-context-menu__item"
          disabled={!props.canCreateForCategory}
          onClick={() => props.onCreateFromCategory(node)}
        >
          Создать новый элемент
        </button>
      ) : null}
    </div>
  );
}

export function TreeExplorer({ project }: { project: Project }) {
  const tabs = useAppStore((state) => state.tabs);
  const activeTabId = useAppStore((state) => state.activeTabId);
  const createSystem = useAppStore((state) => state.createSystem);
  const createSystemDoc = useAppStore((state) => state.createSystemDoc);
  const createApiEndpoint = useAppStore((state) => state.createApiEndpoint);
  const createDatabase = useAppStore((state) => state.createDatabase);
  const createProcedure = useAppStore((state) => state.createProcedure);
  const createJob = useAppStore((state) => state.createJob);
  const createConfigEntry = useAppStore((state) => state.createConfigEntry);
  const createIntegration = useAppStore((state) => state.createIntegration);
  const createSystemNote = useAppStore((state) => state.createSystemNote);
  const createProjectNote = useAppStore((state) => state.createProjectNote);
  const createBusinessProcess = useAppStore((state) => state.createBusinessProcess);
  const openProjectWorkspaceTab = useAppStore((state) => state.openProjectWorkspaceTab);
  const openSystemTab = useAppStore((state) => state.openSystemTab);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const focusSystemEntity = useAppStore((state) => state.focusSystemEntity);
  const selectSystem = useAppStore((state) => state.selectSystem);
  const beginConnectionFromSelection = useAppStore((state) => state.beginConnectionFromSelection);
  const removeSystem = useAppStore((state) => state.removeSystem);
  const removeSystemDoc = useAppStore((state) => state.removeSystemDoc);
  const removeApiEndpoint = useAppStore((state) => state.removeApiEndpoint);
  const removeDatabase = useAppStore((state) => state.removeDatabase);
  const removeProcedure = useAppStore((state) => state.removeProcedure);
  const removeJob = useAppStore((state) => state.removeJob);
  const removeConfigEntry = useAppStore((state) => state.removeConfigEntry);
  const removeIntegration = useAppStore((state) => state.removeIntegration);
  const removeSystemNote = useAppStore((state) => state.removeSystemNote);
  const removeBusinessProcess = useAppStore((state) => state.removeBusinessProcess);
  const removeProjectNote = useAppStore((state) => state.removeProjectNote);
  const [query, setQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null);
  const [loadedChildrenByNodeId, setLoadedChildrenByNodeId] = useState<Record<string, ProjectTreeNode[]>>({});
  const [loadingNodeIds, setLoadingNodeIds] = useState<Set<string>>(() => new Set());
  const treeExplorerRef = useRef<HTMLDivElement | null>(null);

  const lazyTree = useMemo(() => createProjectTreeViewModel(project), [project]);
  const eagerTree = useMemo(() => buildProjectTree(project), [project]);
  const activeTree = query.trim() ? eagerTree : lazyTree;
  const filteredTree = useMemo(() => (query.trim() ? filterTree(activeTree, query) : activeTree), [activeTree, query]);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => createDefaultExpandedIds(activeTree));

  useEffect(() => {
    setExpandedIds(new Set([activeTree.id]));
    setLoadedChildrenByNodeId({});
    setLoadingNodeIds(new Set());
  }, [activeTree.id]);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const resolveChildren = (node: ProjectTreeNode) => loadedChildrenByNodeId[node.id] ?? node.children;

  const refreshExpandedBranch = async (node: ProjectTreeNode) => {
    let children = node.children;

    if (expandedIds.has(node.id) && node.loadChildren) {
      children = await node.loadChildren();
      setLoadedChildrenByNodeId((current) => ({
        ...current,
        [node.id]: children,
      }));
    }

    for (const child of children) {
      if (expandedIds.has(child.id)) {
        await refreshExpandedBranch(child);
      }
    }
  };

  useEffect(() => {
    if (query.trim()) {
      return;
    }

    setLoadedChildrenByNodeId({});
    void refreshExpandedBranch(activeTree);
  }, [project, query]);

  const effectiveExpandedIds = useMemo(() => {
    if (!query.trim() || !filteredTree) {
      return expandedIds;
    }

    const next = new Set<string>();
    collectExpandedIds(filteredTree, next);
    next.add(filteredTree.id);
    return next;
  }, [expandedIds, filteredTree, query]);

  const activeNodeId = useMemo(() => {
    const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? null;
    if (!activeTab || activeTab.type !== 'system') {
      return null;
    }

    return `system:${activeTab.systemId}`;
  }, [activeTabId, tabs]);

  const loadChildrenForNode = async (node: ProjectTreeNode) => {
    if (!node.loadChildren || node.id in loadedChildrenByNodeId || loadingNodeIds.has(node.id)) {
      return;
    }

    setLoadingNodeIds((current) => {
      const next = new Set(current);
      next.add(node.id);
      return next;
    });

    try {
      const children = await node.loadChildren();
      setLoadedChildrenByNodeId((current) => ({
        ...current,
        [node.id]: children,
      }));
    } finally {
      setLoadingNodeIds((current) => {
        const next = new Set(current);
        next.delete(node.id);
        return next;
      });
    }
  };

  const toggleNode = (node: ProjectTreeNode) => {
    if (node.id === activeTree.id) {
      return;
    }

    const isExpanded = expandedIds.has(node.id);
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(node.id)) {
        next.delete(node.id);
      } else {
        next.add(node.id);
      }

      return next;
    });

    if (!isExpanded && node.loadChildren && !(node.id in loadedChildrenByNodeId)) {
      void loadChildrenForNode(node);
    }
  };

  const activateExistingSystemTab = (systemId: string, section?: SystemDetailsTab) => {
    const existingTab = findSystemTab(tabs, systemId);
    if (!existingTab) {
      return false;
    }

    if (section) {
      openSystemTab(systemId, section);
      return true;
    }

    setActiveTab(existingTab.id);
    return true;
  };

  const handleSelectNode = (node: ProjectTreeNode) => {
    setSelectedNodeId(node.id);
    setContextMenu(null);

    if (node.type === 'group') {
      toggleNode(node);
      return;
    }

    if (node.type === 'process' || node.type === 'project-note') {
      openProjectWorkspaceTab();
      return;
    }

    if (!node.systemId) {
      return;
    }

    selectSystem(node.systemId);

    if (node.type === 'system') {
      activateExistingSystemTab(node.systemId);
      return;
    }

    if (node.type === 'system-overview' || node.type === 'system-section' || isSystemContentSection(node.section)) {
      openSystemTab(node.systemId, getSystemTabForSection(node.section));
    }
  };

  const handleOpenNode = (node: ProjectTreeNode) => {
    setSelectedNodeId(node.id);
    setContextMenu(null);

    if (node.type === 'group') {
      toggleNode(node);
      return;
    }

    if (node.type === 'process' || node.type === 'project-note') {
      openProjectWorkspaceTab();
      return;
    }

    if (!node.systemId) {
      return;
    }

    selectSystem(node.systemId);

    if (node.type === 'system') {
      openSystemTab(node.systemId, 'overview');
      return;
    }

    if (node.type === 'system-overview' || node.type === 'system-section' || isSystemContentSection(node.section)) {
      const targetTab = getSystemTabForSection(node.section);
      if (node.entityId) {
        focusSystemEntity(node.systemId, targetTab, node.entityId);
      }
      openSystemTab(node.systemId, targetTab);
    }
  };

  const handleCreateForCategory = (node: ProjectTreeNode) => {
    setContextMenu(null);

    if (node.groupKind === 'systems') {
      createSystem();
      return;
    }

    if (node.groupKind === 'processes') {
      void createBusinessProcess();
      openProjectWorkspaceTab();
      return;
    }

    if (node.groupKind === 'global-notes') {
      void createProjectNote();
      openProjectWorkspaceTab();
      return;
    }

    if (!node.systemId || !node.section) {
      return;
    }

    if (node.section === 'backend') {
      openSystemTab(node.systemId, 'backend');
      return;
    }

    if (node.section === 'api') {
      void createApiEndpoint(node.systemId);
      openSystemTab(node.systemId, 'api');
      return;
    }

    if (node.section === 'database') {
      void createDatabase(node.systemId);
      openSystemTab(node.systemId, 'database');
      return;
    }

    if (node.section === 'procedures') {
      void createProcedure(node.systemId);
      openSystemTab(node.systemId, 'procedures');
      return;
    }

    if (node.section === 'integrations') {
      void createIntegration(node.systemId);
      openSystemTab(node.systemId, 'integrations');
      return;
    }

    if (node.section === 'jobs') {
      void createJob(node.systemId);
      openSystemTab(node.systemId, 'jobs');
      return;
    }

    if (node.section === 'configs') {
      void createConfigEntry(node.systemId);
      openSystemTab(node.systemId, 'configs');
      return;
    }

    if (node.section === 'docs') {
      void createSystemDoc(node.systemId);
      openSystemTab(node.systemId, 'docs');
      return;
    }

    if (node.section === 'notes') {
      void createSystemNote(node.systemId);
      openSystemTab(node.systemId, 'notes');
    }
  };

  const canCreateForCategory = (node: ProjectTreeNode) => {
    if (node.type === 'group') {
      return node.groupKind === 'systems' || node.groupKind === 'processes' || node.groupKind === 'global-notes';
    }

    return node.type === 'system-section' && node.section !== 'overview' && node.section !== 'backend';
  };

  const handleDeleteNode = (node: ProjectTreeNode) => {
    setContextMenu(null);

    if (node.type === 'system' && node.systemId) {
      if (window.confirm(`Удалить систему "${node.label}"?`)) {
        removeSystem(node.systemId);
      }
      return;
    }

    if (node.type === 'doc' && node.systemId && node.entityId) {
      if (window.confirm(`Удалить документ "${node.label}"?`)) {
        removeSystemDoc(node.systemId, node.entityId);
      }
      return;
    }

    if (node.type === 'api-endpoint' && node.systemId && node.entityId) {
      if (window.confirm(`Удалить API "${node.label}"?`)) {
        removeApiEndpoint(node.systemId, node.entityId);
      }
      return;
    }

    if (node.type === 'database' && node.systemId && node.entityId) {
      if (window.confirm(`Удалить базу данных "${node.label}"?`)) {
        removeDatabase(node.systemId, node.entityId);
      }
      return;
    }

    if (node.type === 'procedure' && node.systemId && node.entityId) {
      if (window.confirm(`Удалить процедуру "${node.label}"?`)) {
        removeProcedure(node.systemId, node.entityId);
      }
      return;
    }

    if (node.type === 'job' && node.systemId && node.entityId) {
      if (window.confirm(`Удалить job "${node.label}"?`)) {
        removeJob(node.systemId, node.entityId);
      }
      return;
    }

    if (node.type === 'config' && node.systemId && node.entityId) {
      if (window.confirm(`Удалить config "${node.label}"?`)) {
        removeConfigEntry(node.systemId, node.entityId);
      }
      return;
    }

    if (node.type === 'integration' && node.systemId && node.entityId) {
      if (window.confirm(`Удалить integration "${node.label}"?`)) {
        removeIntegration(node.systemId, node.entityId);
      }
      return;
    }

    if (node.type === 'system-note' && node.systemId && node.entityId) {
      if (window.confirm(`Удалить заметку "${node.label}"?`)) {
        removeSystemNote(node.systemId, node.entityId);
      }
      return;
    }

    if (node.type === 'process' && node.entityId) {
      if (window.confirm(`Удалить процесс "${node.label}"?`)) {
        removeBusinessProcess(node.entityId);
        openProjectWorkspaceTab();
      }
      return;
    }

    if (node.type === 'project-note' && node.entityId) {
      if (window.confirm(`Удалить заметку "${node.label}"?`)) {
        removeProjectNote(node.entityId);
        openProjectWorkspaceTab();
      }
    }
  };

  if (!filteredTree) {
    return (
      <div className="tree-explorer" ref={treeExplorerRef}>
        <div className="list-header">
          <h2>Дерево проекта</h2>
          <span className="subtle">{project.systems.length} систем</span>
        </div>

        <label className="sidebar-search">
          <span className="sr-only">Поиск по дереву проекта</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Поиск по системам, интеграциям, джобам, конфигам и документам"
          />
        </label>

        <div className="tree-explorer__body">
          <div className="empty-state compact">
            <strong>Ничего не найдено</strong>
            <span>Попробуйте другой запрос или очистите фильтр дерева.</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="tree-explorer" ref={treeExplorerRef}>
      <div className="list-header">
        <h2>Дерево проекта</h2>
        <span className="subtle">{project.systems.length} систем</span>
      </div>

      <label className="sidebar-search">
        <span className="sr-only">Поиск по дереву проекта</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск по системам, интеграциям, джобам, конфигам и документам"
        />
      </label>

      <div className="tree-explorer__body">
        <MemoTreeNodeItem
          depth={0}
          activeNodeId={activeNodeId}
          expandedIds={effectiveExpandedIds}
          getChildren={resolveChildren}
          node={filteredTree}
          selectedNodeId={selectedNodeId}
          onToggle={toggleNode}
          onSelect={handleSelectNode}
          onOpen={handleOpenNode}
          onContextMenu={(event, node) => {
            event.preventDefault();
            setSelectedNodeId(node.id);
            const rect = treeExplorerRef.current?.getBoundingClientRect();
            setContextMenu({
              node,
              x: rect ? event.clientX - rect.left : event.clientX,
              y: rect ? event.clientY - rect.top : event.clientY,
            });
          }}
        />
      </div>

      {contextMenu ? (
        <ContextMenu
          node={contextMenu.node}
          x={contextMenu.x}
          y={contextMenu.y}
          canCreateForCategory={canCreateForCategory(contextMenu.node)}
          onCreateFromCategory={handleCreateForCategory}
          onOpenNode={(node) => {
            setContextMenu(null);
            handleOpenNode(node);
          }}
          onDeleteNode={handleDeleteNode}
          onPrepareRelation={(node) => {
            setContextMenu(null);
            if (node.systemId) {
              selectSystem(node.systemId);
              beginConnectionFromSelection(node.systemId);
            }
          }}
        />
      ) : null}
    </div>
  );
}
