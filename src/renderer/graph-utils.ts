import { MarkerType, type Edge, type Node } from '@xyflow/react';
import type { Relation, System } from '../shared/domain';
import type { ConnectionDraftState } from './editor-state';

export type CanvasHandleId = 'top' | 'right' | 'bottom' | 'left';

export type SystemNodeData = {
  system: System;
  selected: boolean;
  isConnectionSource: boolean;
  isConnectionTarget: boolean;
};

export type CanvasEdgeData = {
  offset: number;
};

export const systemTypeLabels: Record<System['type'], string> = {
  backend: 'Бэкенд',
  frontend: 'Фронтенд',
  database: 'База данных',
  external: 'Внешняя',
  job: 'Джоб',
  'file-storage': 'Хранилище',
};

export const relationTypeLabels: Record<Relation['type'], string> = {
  http: 'HTTP',
  db: 'БД',
  file: 'Файл',
  queue: 'Очередь',
  config: 'Конфиг',
  'stored-proc': 'Хранимая процедура',
  manual: 'Ручная',
};

export const systemTypeColors: Record<System['type'], string> = {
  backend: '#72e1c6',
  frontend: '#90c2ff',
  database: '#ffbc6a',
  external: '#c497ff',
  job: '#ff8ca1',
  'file-storage': '#8ae39e',
};

export function getHandleIdFromPoint(rect: DOMRect, point: { x: number; y: number }): CanvasHandleId {
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const dx = point.x - centerX;
  const dy = point.y - centerY;

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left';
  }

  return dy >= 0 ? 'bottom' : 'top';
}

export function getHandlePointFromSystem(system: System, handleId: CanvasHandleId, width = 200, height = 124) {
  const centerX = system.position.x + width / 2;
  const centerY = system.position.y + height / 2;

  if (handleId === 'top') {
    return { x: centerX, y: system.position.y };
  }

  if (handleId === 'right') {
    return { x: system.position.x + width, y: centerY };
  }

  if (handleId === 'bottom') {
    return { x: centerX, y: system.position.y + height };
  }

  return { x: system.position.x, y: centerY };
}

const relationStyles: Record<
  Relation['type'],
  {
    stroke: string;
    selectedStroke: string;
    labelFill: string;
    labelStroke: string;
    dash?: string;
    animated?: boolean;
  }
> = {
  http: {
    stroke: '#72e1c6',
    selectedStroke: '#c8fff2',
    labelFill: 'rgba(16, 54, 47, 0.95)',
    labelStroke: 'rgba(114, 225, 198, 0.38)',
    animated: true,
  },
  db: {
    stroke: '#ffbc6a',
    selectedStroke: '#ffe1af',
    labelFill: 'rgba(55, 36, 8, 0.96)',
    labelStroke: 'rgba(255, 188, 106, 0.45)',
  },
  file: {
    stroke: '#8ae39e',
    selectedStroke: '#d4ffd8',
    labelFill: 'rgba(12, 48, 18, 0.96)',
    labelStroke: 'rgba(138, 227, 158, 0.4)',
    dash: '7 4',
  },
  queue: {
    stroke: '#c497ff',
    selectedStroke: '#ead2ff',
    labelFill: 'rgba(40, 18, 62, 0.96)',
    labelStroke: 'rgba(196, 151, 255, 0.42)',
    dash: '2 6',
    animated: true,
  },
  config: {
    stroke: '#90c2ff',
    selectedStroke: '#d8ebff',
    labelFill: 'rgba(15, 30, 52, 0.96)',
    labelStroke: 'rgba(144, 194, 255, 0.42)',
  },
  'stored-proc': {
    stroke: '#ff8ca1',
    selectedStroke: '#ffd4db',
    labelFill: 'rgba(60, 21, 31, 0.96)',
    labelStroke: 'rgba(255, 140, 161, 0.42)',
  },
  manual: {
    stroke: '#a7b4c8',
    selectedStroke: '#e2ebf8',
    labelFill: 'rgba(17, 25, 38, 0.96)',
    labelStroke: 'rgba(167, 180, 200, 0.3)',
  },
};

export function getRelationType(relation: Relation): Relation['type'] {
  return relation.type ?? (relation.kind as Relation['type']) ?? 'manual';
}

export function getRelationDirection(relation: Relation): Relation['direction'] {
  return relation.direction ?? 'forward';
}

export function toGraphNodes(systems: System[], selectedSystemId: string | null, connectionDraft: ConnectionDraftState | null): Node<SystemNodeData>[] {
  return systems.map((system) => ({
    id: system.id,
    type: 'systemNode',
    position: system.position ?? { x: 0, y: 0 },
    data: {
      system,
      selected: selectedSystemId === system.id,
      isConnectionSource: connectionDraft?.sourceSystemId === system.id,
      isConnectionTarget: Boolean(connectionDraft) && system.id !== connectionDraft?.sourceSystemId,
    },
  }));
}

function buildHandleFallback(source: System, target: System, index: number): { sourceHandle: CanvasHandleId; targetHandle: CanvasHandleId } {
  const dx = target.position.x - source.position.x;
  const dy = target.position.y - source.position.y;
  const horizontal = Math.abs(dx) >= Math.abs(dy);
  const base: [CanvasHandleId, CanvasHandleId] = horizontal
    ? [dx >= 0 ? 'right' : 'left', dx >= 0 ? 'left' : 'right']
    : [dy >= 0 ? 'bottom' : 'top', dy >= 0 ? 'top' : 'bottom'];
  const alternates: [CanvasHandleId, CanvasHandleId][] = horizontal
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
    targetHandle: selected[1],
  };
}

export function toGraphEdges(relations: Relation[], systems: System[], selectedRelationId: string | null): Edge<CanvasEdgeData>[] {
  const systemById = new Map(systems.map((system) => [system.id, system]));
  const groups = new Map<string, Relation[]>();

  for (const relation of relations) {
    const key = `${relation.sourceSystemId}__${relation.targetSystemId}`;
    const list = groups.get(key);
    if (list) {
      list.push(relation);
    } else {
      groups.set(key, [relation]);
    }
  }

  return relations.map((relation) => {
    const type = getRelationType(relation);
    const direction = getRelationDirection(relation);
    const isBidirectional = direction === 'bidirectional';
    const selected = selectedRelationId === relation.id;
    const typeStyle = relationStyles[type];
    const sourceSystem = systemById.get(relation.sourceSystemId) ?? null;
    const targetSystem = systemById.get(relation.targetSystemId) ?? null;
    const group = groups.get(`${relation.sourceSystemId}__${relation.targetSystemId}`) ?? [relation];
    const index = group.findIndex((item) => item.id === relation.id);
    const offset = group.length > 1 ? (index - (group.length - 1) / 2) * 20 : 0;
    const fallback = sourceSystem && targetSystem ? buildHandleFallback(sourceSystem, targetSystem, index) : { sourceHandle: 'top', targetHandle: 'bottom' };
    const sourceHandle = (relation.sourceHandleId as CanvasHandleId | undefined) ?? fallback.sourceHandle;
    const targetHandle = (relation.targetHandleId as CanvasHandleId | undefined) ?? fallback.targetHandle;

    return {
      id: relation.id,
      source: relation.sourceSystemId,
      target: relation.targetSystemId,
      sourceHandle,
      targetHandle,
      selected,
      data: { offset },
      type: 'parallelRelation',
      className: `relation-edge relation-edge--${type}${selected ? ' is-selected' : ''}`,
      label: relation.name,
      animated: typeStyle.animated ?? false,
      labelStyle: {
        fill: '#f3fbff',
        fontSize: 12,
        fontWeight: 700,
      },
      labelBgStyle: {
        fill: selected ? typeStyle.labelFill : typeStyle.labelFill,
        fillOpacity: 1,
        stroke: selected ? typeStyle.selectedStroke : typeStyle.labelStroke,
        strokeWidth: 1,
      },
      labelBgPadding: [10, 5],
      labelBgBorderRadius: 999,
      markerStart: isBidirectional
        ? {
            type: MarkerType.ArrowClosed,
            color: selected ? typeStyle.selectedStroke : typeStyle.stroke,
          }
        : undefined,
      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: selected ? typeStyle.selectedStroke : typeStyle.stroke,
      },
      style: {
        strokeWidth: selected ? 3.25 : 2.2,
        stroke: selected ? typeStyle.selectedStroke : typeStyle.stroke,
        strokeDasharray: typeStyle.dash,
      },
      zIndex: selected ? 2 : 1,
    };
  });
}
