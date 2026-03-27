import { useEffect, useMemo } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
} from '@xyflow/react';
import type { Node, NodeProps } from '@xyflow/react';
import { useAppStore } from './store';
import { systemTypeColors, systemTypeLabels, toGraphEdges, toGraphNodes } from './graph-utils';
import type { SystemNodeData } from './graph-utils';

function SystemNode(props: NodeProps) {
  const data = props.data as SystemNodeData;
  const selectSystem = useAppStore((state) => state.selectSystem);
  const setActiveView = useAppStore((state) => state.setActiveView);
  const color = systemTypeColors[data.system.type];

  return (
    <div
      className={data.selected ? 'flow-node flow-node--selected' : 'flow-node'}
      onClick={() => selectSystem(data.system.id)}
      onDoubleClick={() => {
        selectSystem(data.system.id);
        setActiveView('system-details');
      }}
      style={{ borderColor: color }}
    >
      <div className="flow-node__header">
        <span className="flow-node__dot" style={{ background: color }} />
        <strong>{data.system.name}</strong>
      </div>
      <div className="flow-node__meta">{systemTypeLabels[data.system.type]}</div>
      <div className="flow-node__tags">
        {data.system.tags.length > 0 ? data.system.tags.slice(0, 3).map((tag: string) => <span key={tag}>{tag}</span>) : <span>Без тегов</span>}
      </div>
      <Handle type="target" position={Position.Top} />
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

const nodeTypes = {
  systemNode: SystemNode,
};

export function GraphCanvas() {
  const project = useAppStore((state) => state.currentProject);
  const selectedSystemId = useAppStore((state) => state.selectedSystemId);
  const selectedRelationId = useAppStore((state) => state.selectedRelationId);
  const selectSystem = useAppStore((state) => state.selectSystem);
  const selectRelation = useAppStore((state) => state.selectRelation);
  const editSystem = useAppStore((state) => state.editSystem);

  const derivedNodes = useMemo(() => toGraphNodes(project?.systems ?? [], selectedSystemId), [project?.systems, selectedSystemId]);
  const edges = useMemo(() => toGraphEdges(project?.relations ?? []), [project?.relations]);
  const [nodes, setNodes, onNodesChange] = useNodesState(derivedNodes as Node[]);

  useEffect(() => {
    setNodes(derivedNodes as Node[]);
  }, [derivedNodes, setNodes]);

  if (!project) {
    return null;
  }

  return (
    <section className="canvas-surface canvas-surface--graph">
      <div className="canvas-surface__glow" />
      <ReactFlowProvider>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes as never}
          onNodesChange={onNodesChange}
          fitView
          nodesDraggable
          nodesConnectable={false}
          elementsSelectable
          panOnScroll
          selectionOnDrag={false}
          onNodeClick={(_, node) => selectSystem(node.id)}
          onEdgeClick={(_, edge) => selectRelation(edge.id)}
          onNodeDragStop={(_, node) => {
            const system = project.systems.find((item) => item.id === node.id);
            if (!system) {
              return;
            }

            editSystem(system.id, { position: node.position });
          }}
          onEdgeDoubleClick={(_, edge) => {
            selectRelation(edge.id);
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
          <Controls />
        </ReactFlow>
      </ReactFlowProvider>
      <div className="canvas-surface__legend">
        <span>{selectedSystemId ? `Выбрана система: ${selectedSystemId}` : 'Система не выбрана'}</span>
        <span>{selectedRelationId ? `Выбрана связь: ${selectedRelationId}` : 'Связь не выбрана'}</span>
      </div>
    </section>
  );
}
