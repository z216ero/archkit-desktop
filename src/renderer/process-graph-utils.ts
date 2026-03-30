import { MarkerType, type Edge, type Node } from '@xyflow/react';
import type { BusinessProcess, ProcessBlock, ProcessLink } from '../shared/domain';

export type ProcessHandleId = 'top' | 'right' | 'bottom' | 'left';
export type ProcessTargetHandleId = `${ProcessHandleId}-target`;

export type ProcessBlockNodeData = {
  block: ProcessBlock;
  selected: boolean;
};

export type ProcessBlockNode = Node<ProcessBlockNodeData, 'processBlock'>;

type ProcessEdgeData = {
  kind: ProcessLink['kind'];
};

const blockKindLabels: Record<ProcessBlock['kind'], string> = {
  step: 'Шаг',
  decision: 'Решение',
  note: 'Примечание',
  action: 'Действие',
};

const blockKindColors: Record<ProcessBlock['kind'], string> = {
  step: '#8cc8ff',
  decision: '#ffd38c',
  note: '#9adfb0',
  action: '#ff9db1',
};

const edgeKindColors: Record<ProcessLink['kind'], string> = {
  flow: '#8cc8ff',
  decision: '#ffd38c',
  handoff: '#9adfb0',
  manual: '#c7d0dd',
};

export function getProcessBlockHandlePoint(block: ProcessBlock, handleId: ProcessHandleId) {
  const width = block.width ?? 200;
  const height = block.height ?? 120;
  const position = block.position ?? { x: 0, y: 0 };
  const centerX = position.x + width / 2;
  const centerY = position.y + height / 2;

  if (handleId === 'top') {
    return { x: centerX, y: position.y };
  }

  if (handleId === 'right') {
    return { x: position.x + width, y: centerY };
  }

  if (handleId === 'bottom') {
    return { x: centerX, y: position.y + height };
  }

  return { x: position.x, y: centerY };
}

function toTargetHandleId(handleId: ProcessHandleId): ProcessTargetHandleId {
  return `${handleId}-target`;
}

function pickProcessHandle(source: ProcessBlock, target: ProcessBlock, index: number): { sourceHandle: ProcessHandleId; targetHandle: ProcessTargetHandleId } {
  const sourcePosition = source.position ?? { x: 0, y: 0 };
  const targetPosition = target.position ?? { x: 0, y: 0 };
  const dx = targetPosition.x - sourcePosition.x;
  const dy = targetPosition.y - sourcePosition.y;
  const horizontal = Math.abs(dx) >= Math.abs(dy);
  const base: [ProcessHandleId, ProcessHandleId] = horizontal
    ? [dx >= 0 ? 'right' : 'left', dx >= 0 ? 'left' : 'right']
    : [dy >= 0 ? 'bottom' : 'top', dy >= 0 ? 'top' : 'bottom'];
  const alternates: [ProcessHandleId, ProcessHandleId][] = horizontal
    ? [
        ['top', 'bottom'],
        ['bottom', 'top'],
        ['left', 'right'],
      ]
    : [
        ['left', 'right'],
        ['right', 'left'],
        ['top', 'bottom'],
  ];
  const ring = [base, ...alternates];
  const selected = ring[index % ring.length] ?? base;
  return {
    sourceHandle: selected[0],
    targetHandle: toTargetHandleId(selected[1]),
  };
}

export function getBlockKindLabel(kind: ProcessBlock['kind']) {
  return blockKindLabels[kind];
}

export function getBlockKindColor(kind: ProcessBlock['kind']) {
  return blockKindColors[kind];
}

export function toProcessNodes(blocks: ProcessBlock[], selectedBlockId: string | null): ProcessBlockNode[] {
  return blocks.map((block) => ({
    id: block.id,
    type: 'processBlock',
    position: block.position ?? { x: 0, y: 0 },
    data: {
      block,
      selected: selectedBlockId === block.id,
    },
    style: {
      width: block.width,
      height: block.height,
    },
  }));
}

export function toProcessEdges(links: ProcessLink[], blocks: ProcessBlock[], selectedLinkId: string | null): Edge<ProcessEdgeData>[] {
  const blockById = new Map(blocks.map((block) => [block.id, block]));
  const groups = new Map<string, ProcessLink[]>();

  for (const link of links) {
    const key = `${link.sourceBlockId}__${link.targetBlockId}`;
    const list = groups.get(key);
    if (list) {
      list.push(link);
    } else {
      groups.set(key, [link]);
    }
  }

  return links.map((link) => {
    const color = edgeKindColors[link.kind];
    const sourceBlock = blockById.get(link.sourceBlockId) ?? null;
    const targetBlock = blockById.get(link.targetBlockId) ?? null;
    const group = groups.get(`${link.sourceBlockId}__${link.targetBlockId}`) ?? [link];
    const index = group.findIndex((item) => item.id === link.id);
    const fallback = sourceBlock && targetBlock ? pickProcessHandle(sourceBlock, targetBlock, index) : { sourceHandle: 'right' as ProcessHandleId, targetHandle: 'left-target' as ProcessTargetHandleId };

    return {
      id: link.id,
      source: link.sourceBlockId,
      target: link.targetBlockId,
      sourceHandle: fallback.sourceHandle,
      targetHandle: fallback.targetHandle,
      type: 'smoothstep',
      selected: selectedLinkId === link.id,
      data: { kind: link.kind },
      label: link.label || undefined,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color,
      },
      style: {
        stroke: color,
        strokeWidth: selectedLinkId === link.id ? 3 : 2,
      },
      labelStyle: {
        fill: '#eef6ff',
        fontSize: 12,
        fontWeight: 700,
      },
      labelBgStyle: {
        fill: 'rgba(11, 22, 36, 0.95)',
        stroke: 'rgba(143, 192, 255, 0.32)',
        strokeWidth: 1,
      },
      labelBgPadding: [8, 4],
      labelBgBorderRadius: 999,
    };
  });
}
