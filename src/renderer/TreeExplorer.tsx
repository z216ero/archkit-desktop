import { memo, useEffect, useMemo, useState, type MouseEvent } from 'react';
import type { Project } from '../shared/domain';
import { buildProjectTree, type ProjectTreeNode, type ProjectTreeSection } from '../shared/project-tree';
import { Icon } from './icons';
import { findSystemTab } from './tab-state';
import { useAppStore } from './store';

type ContextMenuState = {
  node: ProjectTreeNode;
  x: number;
  y: number;
} | null;

function createDefaultExpandedIds(tree: ProjectTreeNode) {
  return new Set([
    tree.id,
    'group:systems',
    'group:integrations',
    'group:jobs',
    'group:configs',
    'group:docs',
    'group:systems:backend',
    'group:systems:frontend',
    'group:systems:database',
  ]);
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
  node: ProjectTreeNode;
  selectedNodeId: string | null;
  onToggle: (nodeId: string) => void;
  onSelect: (node: ProjectTreeNode) => void;
  onOpen: (node: ProjectTreeNode) => void;
  onContextMenu: (event: MouseEvent<HTMLButtonElement>, node: ProjectTreeNode) => void;
}) {
  const { depth, node } = props;
  const hasChildren = node.children.length > 0;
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
              props.onToggle(node.id);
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
          {node.children.map((child) => (
            <MemoTreeNodeItem
              key={child.id}
              depth={depth + 1}
              activeNodeId={props.activeNodeId}
              expandedIds={props.expandedIds}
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
  onClose: () => void;
  onCreateFromCategory: (node: ProjectTreeNode) => void;
  onOpenSystem: (node: ProjectTreeNode) => void;
  onDeleteSystem: (node: ProjectTreeNode) => void;
  onPrepareRelation: (node: ProjectTreeNode) => void;
  onAddJob: (node: ProjectTreeNode) => void;
  onAddConfig: (node: ProjectTreeNode) => void;
}) {
  return (
    <div className="tree-context-menu" style={{ left: props.x, top: props.y }} onClick={(event) => event.stopPropagation()}>
      {props.node.type === 'system' ? (
        <>
          <button type="button" className="tree-context-menu__item" onClick={() => props.onOpenSystem(props.node)}>
            Открыть
          </button>
          <button type="button" className="tree-context-menu__item" onClick={() => props.onPrepareRelation(props.node)}>
            Добавить связь
          </button>
          <button type="button" className="tree-context-menu__item" onClick={() => props.onAddJob(props.node)}>
            Добавить job
          </button>
          <button type="button" className="tree-context-menu__item" onClick={() => props.onAddConfig(props.node)}>
            Добавить config
          </button>
          <button
            type="button"
            className="tree-context-menu__item tree-context-menu__item--danger"
            onClick={() => props.onDeleteSystem(props.node)}
          >
            Удалить
          </button>
        </>
      ) : props.node.type === 'group' ? (
        <button
          type="button"
          className="tree-context-menu__item"
          disabled={!props.canCreateForCategory}
          onClick={() => props.onCreateFromCategory(props.node)}
        >
          Создать новый элемент
        </button>
      ) : null}
      <button type="button" className="tree-context-menu__item" onClick={props.onClose}>
        Закрыть меню
      </button>
    </div>
  );
}

export function TreeExplorer({ project }: { project: Project }) {
  const tabs = useAppStore((state) => state.tabs);
  const activeTabId = useAppStore((state) => state.activeTabId);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const createSystem = useAppStore((state) => state.createSystem);
  const createSystemDoc = useAppStore((state) => state.createSystemDoc);
  const createJob = useAppStore((state) => state.createJob);
  const createConfigEntry = useAppStore((state) => state.createConfigEntry);
  const createIntegration = useAppStore((state) => state.createIntegration);
  const openSystemTab = useAppStore((state) => state.openSystemTab);
  const setActiveTab = useAppStore((state) => state.setActiveTab);
  const selectSystem = useAppStore((state) => state.selectSystem);
  const beginConnectionFromSelection = useAppStore((state) => state.beginConnectionFromSelection);
  const removeSystem = useAppStore((state) => state.removeSystem);
  const [query, setQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null);

  const tree = useMemo(() => buildProjectTree(project), [project]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => createDefaultExpandedIds(tree));

  useEffect(() => {
    setExpandedIds((current) => {
      const next = new Set(current);
      next.add(tree.id);
      return next;
    });
  }, [tree.id]);

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('click', closeMenu);
    return () => window.removeEventListener('click', closeMenu);
  }, []);

  const filteredTree = useMemo(() => filterTree(tree, query), [query, tree]);
  const effectiveExpandedIds = useMemo(() => {
    if (!query.trim() || !filteredTree) {
      return expandedIds;
    }

    const next = new Set<string>();
    collectExpandedIds(filteredTree, next);
    return next;
  }, [expandedIds, filteredTree, query]);

  const activeNodeId = useMemo(() => {
    const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? null;
    if (!activeTab || activeTab.type !== 'system') {
      return null;
    }

    return `system:${activeTab.systemId}`;
  }, [activeTabId, tabs]);

  const toggleNode = (nodeId: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }

      return next;
    });
  };

  const activateExistingSystemTab = (systemId: string, section?: ProjectTreeSection) => {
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
      if (node.children.length > 0) {
        toggleNode(node.id);
      }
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

    if (node.section) {
      activateExistingSystemTab(node.systemId, node.section);
    }
  };

  const handleOpenNode = (node: ProjectTreeNode) => {
    setSelectedNodeId(node.id);
    setContextMenu(null);

    if (node.type === 'group') {
      toggleNode(node.id);
      return;
    }

    if (!node.systemId) {
      return;
    }

    selectSystem(node.systemId);
    openSystemTab(node.systemId, node.section ?? 'overview');
  };

  const handleCreateForCategory = (node: ProjectTreeNode) => {
    setContextMenu(null);

    if (node.groupKind === 'system-type' && node.systemType) {
      createSystem({ type: node.systemType });
      return;
    }

    if (node.groupKind === 'systems' || node.groupKind === 'systems-other') {
      createSystem();
      return;
    }

    if (!selectedSystemId) {
      window.alert('Сначала выберите систему, чтобы создать сущность в категории.');
      return;
    }

    if (node.groupKind === 'docs') {
      void createSystemDoc(selectedSystemId);
      openSystemTab(selectedSystemId, 'docs');
      return;
    }

    if (node.groupKind === 'jobs') {
      void createJob(selectedSystemId);
      openSystemTab(selectedSystemId, 'jobs');
      return;
    }

    if (node.groupKind === 'configs') {
      void createConfigEntry(selectedSystemId);
      openSystemTab(selectedSystemId, 'configs');
      return;
    }

    if (node.groupKind === 'integrations') {
      void createIntegration(selectedSystemId);
      openSystemTab(selectedSystemId, 'integrations');
    }
  };

  const canCreateForCategory = (node: ProjectTreeNode) => {
    if (node.type !== 'group') {
      return false;
    }

    if (node.groupKind === 'systems' || node.groupKind === 'systems-other' || node.groupKind === 'system-type') {
      return true;
    }

    return Boolean(selectedSystemId);
  };

  return (
    <div className="tree-explorer">
      <div className="list-header">
        <h2>Tree Explorer</h2>
        <span className="subtle">{project.systems.length} систем</span>
      </div>

      <label className="sidebar-search">
        <span className="sr-only">Поиск по дереву проекта</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Поиск по системам, docs, jobs, configs и integrations"
        />
      </label>

      <div className="tree-explorer__body">
        {filteredTree ? (
          <MemoTreeNodeItem
            depth={0}
            activeNodeId={activeNodeId}
            expandedIds={effectiveExpandedIds}
            node={filteredTree}
            selectedNodeId={selectedNodeId}
            onToggle={toggleNode}
            onSelect={handleSelectNode}
            onOpen={handleOpenNode}
            onContextMenu={(event, node) => {
              event.preventDefault();
              setSelectedNodeId(node.id);
              setContextMenu({
                node,
                x: event.clientX,
                y: event.clientY,
              });
            }}
          />
        ) : (
          <div className="empty-state compact">
            <strong>Ничего не найдено</strong>
            <span>Попробуйте другой запрос или очистите фильтр дерева.</span>
          </div>
        )}
      </div>

      {contextMenu ? (
        <ContextMenu
          node={contextMenu.node}
          x={contextMenu.x}
          y={contextMenu.y}
          canCreateForCategory={canCreateForCategory(contextMenu.node)}
          onClose={() => setContextMenu(null)}
          onCreateFromCategory={handleCreateForCategory}
          onOpenSystem={(node) => {
            setContextMenu(null);
            handleOpenNode(node);
          }}
          onDeleteSystem={(node) => {
            setContextMenu(null);
            if (node.systemId && window.confirm(`Удалить систему "${node.label}"?`)) {
              removeSystem(node.systemId);
            }
          }}
          onPrepareRelation={(node) => {
            setContextMenu(null);
            if (node.systemId) {
              selectSystem(node.systemId);
              beginConnectionFromSelection(node.systemId);
            }
          }}
          onAddJob={(node) => {
            setContextMenu(null);
            if (node.systemId) {
              void createJob(node.systemId);
              openSystemTab(node.systemId, 'jobs');
            }
          }}
          onAddConfig={(node) => {
            setContextMenu(null);
            if (node.systemId) {
              void createConfigEntry(node.systemId);
              openSystemTab(node.systemId, 'configs');
            }
          }}
        />
      ) : null}
    </div>
  );
}
