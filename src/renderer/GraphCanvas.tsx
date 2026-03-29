import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  ConnectionMode,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  SmoothStepEdge,
  type Node,
  type EdgeProps,
  type NodeProps,
  type Edge,
} from '@xyflow/react';
import type { Relation } from '../shared/domain';
import { useAppStore } from './store';
import {
  systemTypeColors,
  systemTypeLabels,
  toGraphEdges,
  type SystemNodeData,
  type CanvasEdgeData,
  type CanvasHandleId,
  getHandleIdFromPoint,
  getHandlePointFromSystem,
} from './graph-utils';

type ParallelRelationEdgeType = Edge<CanvasEdgeData, 'parallelRelation'>;

const NODE_CENTER_OFFSET = { x: 100, y: 56 };
const CONTEXT_MENU_OFFSET = 10;
const NODE_WIDTH = 200;
const NODE_HEIGHT = 124;
const nodeAnchorPoints = [
  { id: 'top', position: Position.Top },
  { id: 'right', position: Position.Right },
  { id: 'bottom', position: Position.Bottom },
  { id: 'left', position: Position.Left },
] as const;

type CanvasMenuState =
  | {
      kind: 'system';
      x: number;
      y: number;
      systemId: string;
      sourceHandleId: CanvasHandleId;
    }
  | {
      kind: 'relation';
      x: number;
      y: number;
      relationId: string;
    }
  | {
      kind: 'pane';
      x: number;
      y: number;
      flowPosition: { x: number; y: number };
    }
  | null;

function SystemNode(props: NodeProps) {
  const data = props.data as SystemNodeData;
  const selectSystem = useAppStore((state) => state.selectSystem);
  const openSystemTab = useAppStore((state) => state.openSystemTab);
  const draft = useAppStore((state) => state.connectionDraft);
  const completeConnectionDraft = useAppStore((state) => state.completeConnectionDraft);

  return (
    <div
      className={[
        'flow-node',
        data.selected ? 'flow-node--selected' : '',
        data.isConnectionSource ? 'flow-node--connection-source' : '',
        data.isConnectionTarget ? 'flow-node--connection-target' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={(event) => {
        if (draft && data.system.id !== draft.sourceSystemId) {
          const targetRect = (event.currentTarget as HTMLDivElement).getBoundingClientRect();
          const targetHandleId = getHandleIdFromPoint(targetRect, { x: event.clientX, y: event.clientY });
          completeConnectionDraft(data.system.id, targetHandleId);
          return;
        }

        if (event.ctrlKey || event.metaKey) {
          selectSystem(data.system.id, { toggle: true });
          return;
        }

        selectSystem(data.system.id);
      }}
      onDoubleClick={() => openSystemTab(data.system.id)}
      style={{ borderColor: systemTypeColors[data.system.type] }}
    >
      <div className="flow-node__header">
        <span className="flow-node__dot" style={{ background: systemTypeColors[data.system.type] }} />
        <strong>{data.system.name}</strong>
      </div>
      <div className="flow-node__meta">{systemTypeLabels[data.system.type]}</div>
      <div className="flow-node__tags">
        {data.system.tags.length > 0 ? data.system.tags.slice(0, 3).map((tag: string) => <span key={tag}>{tag}</span>) : <span>Без тегов</span>}
      </div>
      {nodeAnchorPoints.map(({ id, position }) => (
        <Handle key={`source-${id}`} id={id} type="source" position={position} className={`flow-node__handle flow-node__handle--source flow-node__handle--${id}`} />
      ))}
      {nodeAnchorPoints.map(({ id, position }) => (
        <Handle key={`target-${id}`} id={id} type="target" position={position} className={`flow-node__handle flow-node__handle--target flow-node__handle--${id}`} />
      ))}
    </div>
  );
}

const nodeTypes = {
  systemNode: SystemNode,
};

function ParallelRelationEdge(props: EdgeProps<ParallelRelationEdgeType>) {
  return <SmoothStepEdge {...props} pathOptions={{ offset: props.data?.offset ?? 0, borderRadius: 14, stepPosition: 0.5 }} />;
}

const edgeTypes = {
  parallelRelation: ParallelRelationEdge,
};

function CanvasContextMenu(props: {
  state: Exclude<CanvasMenuState, null>;
  projectSystemName: (id: string) => string;
  projectRelation: Relation | null;
  onClose: () => void;
}) {
  const selectSystem = useAppStore((state) => state.selectSystem);
  const selectRelation = useAppStore((state) => state.selectRelation);
  const beginConnectionFromSelection = useAppStore((state) => state.beginConnectionFromSelection);
  const openSystemTab = useAppStore((state) => state.openSystemTab);
  const editRelation = useAppStore((state) => state.editRelation);
  const removeSystem = useAppStore((state) => state.removeSystem);
  const removeRelation = useAppStore((state) => state.removeRelation);
  const createSystem = useAppStore((state) => state.createSystem);

  if (props.state.kind === 'system') {
    const systemId = props.state.systemId;
    const sourceHandleId = props.state.sourceHandleId;
    return (
      <div className="canvas-context-menu" style={{ left: props.state.x, top: props.state.y }} onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="canvas-context-menu__item"
          onClick={() => {
            selectSystem(systemId);
            openSystemTab(systemId);
            props.onClose();
          }}
        >
          Открыть паспорт
        </button>
        <button
          type="button"
          className="canvas-context-menu__item"
          onClick={() => {
            selectSystem(systemId);
            openSystemTab(systemId, 'docs');
            props.onClose();
          }}
        >
          Перейти к документам
        </button>
        <button
          type="button"
          className="canvas-context-menu__item"
          onClick={() => {
            selectSystem(systemId);
            beginConnectionFromSelection(systemId, sourceHandleId);
            props.onClose();
          }}
        >
          Добавить связь
        </button>
        <button
          type="button"
          className="canvas-context-menu__item canvas-context-menu__item--danger"
          onClick={() => {
            const systemName = props.projectSystemName(systemId);
            if (window.confirm(`Удалить систему "${systemName}"?`)) {
              removeSystem(systemId);
            }
            props.onClose();
          }}
        >
          Удалить
        </button>
      </div>
    );
  }

  if (props.state.kind === 'relation' && props.projectRelation) {
    const relation = props.projectRelation;
    return (
      <div className="canvas-context-menu" style={{ left: props.state.x, top: props.state.y }} onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="canvas-context-menu__item"
          onClick={() => {
            selectRelation(relation.id);
            props.onClose();
          }}
        >
          Показать свойства
        </button>
        <button
          type="button"
          className="canvas-context-menu__item"
          onClick={() => {
            editRelation(relation.id, {
              direction: relation.direction === 'forward' ? 'bidirectional' : 'forward',
            });
            props.onClose();
          }}
        >
          Сменить направление
        </button>
        <button
          type="button"
          className="canvas-context-menu__item canvas-context-menu__item--danger"
          onClick={() => {
            if (window.confirm(`Удалить связь "${relation.name}"?`)) {
              removeRelation(relation.id);
            }
            props.onClose();
          }}
        >
          Удалить
        </button>
      </div>
    );
  }

  if (props.state.kind === 'pane') {
    const paneState = props.state;
    return (
      <div className="canvas-context-menu" style={{ left: paneState.x, top: paneState.y }} onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="canvas-context-menu__item"
          onClick={() => {
            createSystem({ position: paneState.flowPosition });
            props.onClose();
          }}
        >
          Создать систему
        </button>
      </div>
    );
  }

  return null;
}

function CanvasSurface() {
  const project = useAppStore((state) => state.currentProject);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const selectedSystemIds = useAppStore((state) => state.selectedSystemIds);
  const selectedRelationId = useAppStore((state) => state.selectedRelationId);
  const connectionDraft = useAppStore((state) => state.connectionDraft);
  const selectSystem = useAppStore((state) => state.selectSystem);
  const selectRelation = useAppStore((state) => state.selectRelation);
  const editSystem = useAppStore((state) => state.editSystem);
  const createSystem = useAppStore((state) => state.createSystem);
  const beginConnectionFromSelection = useAppStore((state) => state.beginConnectionFromSelection);
  const completeConnectionDraft = useAppStore((state) => state.completeConnectionDraft);
  const cancelConnectionDraft = useAppStore((state) => state.cancelConnectionDraft);
  const openSystemTab = useAppStore((state) => state.openSystemTab);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<SystemNodeData>>([]);
  const [menuState, setMenuState] = useState<CanvasMenuState>(null);
  const [cursorPosition, setCursorPosition] = useState<{ x: number; y: number } | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const { screenToFlowPosition, flowToScreenPosition } = useReactFlow();

  const relationDraft = connectionDraft;
  const surfaceRect = surfaceRef.current?.getBoundingClientRect() ?? null;

  useEffect(() => {
    const systems = project?.systems ?? [];
    setNodes((current) => {
      const currentById = new Map(current.map((node) => [node.id, node]));

      return systems.map((system) => {
        const existing = currentById.get(system.id);

        return {
          id: system.id,
          type: 'systemNode',
          position: existing?.position ?? system.position ?? { x: 0, y: 0 },
          data: {
            system,
            selected: selectedSystemIds.includes(system.id),
            isConnectionSource: relationDraft?.sourceSystemId === system.id,
            isConnectionTarget: Boolean(relationDraft) && system.id !== relationDraft?.sourceSystemId,
          },
        };
      });
    });
  }, [project?.systems, relationDraft, selectedSystemIds, setNodes]);

  const edgeData = useMemo(() => toGraphEdges(project?.relations ?? [], project?.systems ?? [], selectedRelationId), [project?.relations, project?.systems, selectedRelationId]);

  useEffect(() => {
    const closeMenu = () => setMenuState(null);
    window.addEventListener('click', closeMenu);
    window.addEventListener('scroll', closeMenu, true);
    return () => {
      window.removeEventListener('click', closeMenu);
      window.removeEventListener('scroll', closeMenu, true);
    };
  }, []);

  if (!project) {
    return null;
  }

  const relationById = new Map(project.relations.map((relation) => [relation.id, relation]));
  const selectedRelation = selectedRelationId ? relationById.get(selectedRelationId) ?? null : null;

  const sourceSystem = relationDraft ? project.systems.find((system) => system.id === relationDraft.sourceSystemId) ?? null : null;
  const sourceHandlePoint = relationDraft && sourceSystem ? getHandlePointFromSystem(sourceSystem, relationDraft.sourceHandleId, NODE_WIDTH, NODE_HEIGHT) : null;
  const relationPreview = relationDraft && sourceSystem && surfaceRect
    ? (() => {
        const screen = flowToScreenPosition(sourceHandlePoint ?? {
          x: sourceSystem.position.x + NODE_CENTER_OFFSET.x,
          y: sourceSystem.position.y + NODE_CENTER_OFFSET.y,
        });

        return {
          x: screen.x - surfaceRect.left,
          y: screen.y - surfaceRect.top,
        };
      })()
    : null;

  const selectedSystemName = selectedSystemId ? project.systems.find((item) => item.id === selectedSystemId)?.name ?? selectedSystemId : '';
  const selectedRelationLabel = selectedRelation
    ? `${selectedRelation.name} (${project.systems.find((item) => item.id === selectedRelation.sourceSystemId)?.name ?? selectedRelation.sourceSystemId} → ${project.systems.find((item) => item.id === selectedRelation.targetSystemId)?.name ?? selectedRelation.targetSystemId})`
    : '';

  return (
    <section className="canvas-surface canvas-surface--graph" ref={surfaceRef}>
      <div className="canvas-surface__glow" />
      <ReactFlow
        nodes={nodes}
        edges={edgeData as Edge[]}
        nodeTypes={nodeTypes as never}
        edgeTypes={edgeTypes as never}
        onNodesChange={onNodesChange}
        fitView
        nodesDraggable
        nodesConnectable={false}
        elementsSelectable
        panOnScroll
        panOnDrag
        connectionMode={ConnectionMode.Loose}
        multiSelectionKeyCode="Control"
        selectionKeyCode={null}
        selectionOnDrag={false}
        onNodeClick={() => undefined}
        onNodeContextMenu={(event, node) => {
          event.preventDefault();
          event.stopPropagation();
          selectSystem(node.id);
          const rect = surfaceRef.current?.getBoundingClientRect();
          const localX = rect ? event.clientX - rect.left : event.clientX;
          const localY = rect ? event.clientY - rect.top : event.clientY;
          const nodeTopLeft = flowToScreenPosition(node.position);
          const nodeBottomRight = flowToScreenPosition({
            x: node.position.x + NODE_WIDTH,
            y: node.position.y + NODE_HEIGHT,
          });
          const nodeRect = {
            left: nodeTopLeft.x,
            top: nodeTopLeft.y,
            width: nodeBottomRight.x - nodeTopLeft.x,
            height: nodeBottomRight.y - nodeTopLeft.y,
          } as DOMRect;
          const sourceHandleId = getHandleIdFromPoint(nodeRect, { x: event.clientX, y: event.clientY });
          setMenuState({
            kind: 'system',
            x: localX + CONTEXT_MENU_OFFSET,
            y: localY + CONTEXT_MENU_OFFSET,
            systemId: node.id,
            sourceHandleId,
          });
        }}
        onEdgeClick={(_, edge) => {
          selectRelation(edge.id);
          setMenuState(null);
        }}
        onEdgeContextMenu={(event, edge) => {
          event.preventDefault();
          event.stopPropagation();
          selectRelation(edge.id);
          const rect = surfaceRef.current?.getBoundingClientRect();
          const localX = rect ? event.clientX - rect.left : event.clientX;
          const localY = rect ? event.clientY - rect.top : event.clientY;
          setMenuState({
            kind: 'relation',
            x: localX + CONTEXT_MENU_OFFSET,
            y: localY + CONTEXT_MENU_OFFSET,
            relationId: edge.id,
          });
        }}
        onPaneClick={() => {
          if (!relationDraft) {
            selectSystem(null);
            selectRelation(null);
          }
          setMenuState(null);
        }}
        onPaneMouseMove={(event) => {
          if (!relationDraft) {
            return;
          }

          const local = surfaceRef.current?.getBoundingClientRect();
          if (!local) {
            return;
          }

          setCursorPosition({
            x: event.clientX - local.left,
            y: event.clientY - local.top,
          });
        }}
        onPaneContextMenu={(event) => {
          event.preventDefault();
          const rect = surfaceRef.current?.getBoundingClientRect();
          const localX = rect ? event.clientX - rect.left : event.clientX;
          const localY = rect ? event.clientY - rect.top : event.clientY;
          const flowPosition = screenToFlowPosition({ x: event.clientX, y: event.clientY });
          setMenuState({
            kind: 'pane',
            x: localX + CONTEXT_MENU_OFFSET,
            y: localY + CONTEXT_MENU_OFFSET,
            flowPosition,
          });
        }}
        onNodeDoubleClick={(_, node) => {
          openSystemTab(node.id);
        }}
        onNodeDragStop={(_, node, dragNodes) => {
          const movedIds = new Set<string>();
          const dragNodeById = new Map((dragNodes ?? []).map((item) => [item.id, item]));
          const currentSelection = selectedSystemIds.length > 0 ? selectedSystemIds : [node.id];

          for (const dragNode of dragNodes ?? []) {
            if (currentSelection.includes(dragNode.id)) {
              movedIds.add(dragNode.id);
            }
          }

          if (movedIds.size === 0) {
            movedIds.add(node.id);
          }

          const latestNodes = new Map(nodes.map((item) => [item.id, item]));
          for (const movedId of movedIds) {
            const movedNode = dragNodeById.get(movedId) ?? latestNodes.get(movedId);
            const system = project.systems.find((item) => item.id === movedId);
            if (!movedNode || !system) {
              continue;
            }

            editSystem(movedId, {
              position: movedNode.position,
            });
          }
        }}
        defaultEdgeOptions={{
          type: 'smoothstep',
          markerEnd: { type: MarkerType.ArrowClosed },
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={24} color="rgba(114, 225, 198, 0.12)" />
        <MiniMap
          className="flow-minimap"
          nodeColor={(node) => {
            const system = project.systems.find((item) => item.id === node.id);
            return system ? systemTypeColors[system.type] : '#72e1c6';
          }}
        />
        <Controls showInteractive={false} />
      </ReactFlow>

      {relationDraft && relationPreview && cursorPosition ? (
        <svg className="canvas-draft-edge" aria-hidden="true">
          <line
            x1={relationPreview.x}
            y1={relationPreview.y}
            x2={cursorPosition.x}
            y2={cursorPosition.y}
            className="canvas-draft-edge__line"
          />
        </svg>
      ) : null}

      {menuState ? (
        <CanvasContextMenu
          state={menuState as Exclude<CanvasMenuState, null>}
          projectSystemName={(systemId) => project.systems.find((item) => item.id === systemId)?.name ?? systemId}
          projectRelation={menuState.kind === 'relation' ? relationById.get(menuState.relationId) ?? null : null}
          onClose={() => setMenuState(null)}
        />
      ) : null}

      <div className="canvas-surface__legend">
        <span>{selectedSystemId ? `Выбрана система: ${selectedSystemName}` : 'Система не выбрана'}</span>
        <span>{selectedRelation ? `Выбрана связь: ${selectedRelationLabel}` : 'Связь не выбрана'}</span>
        <span>{relationDraft ? `Создание связи: ${sourceSystem?.name ?? relationDraft.sourceSystemName}` : 'ПКМ по элементу для быстрых действий'}</span>
      </div>
    </section>
  );
}

export function GraphCanvas() {
  return (
    <ReactFlowProvider>
      <CanvasSurface />
    </ReactFlowProvider>
  );
}

