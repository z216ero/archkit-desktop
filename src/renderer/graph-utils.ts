import { MarkerType, type Edge, type Node } from '@xyflow/react';
import type { Relation, System } from '../shared/domain';

export type SystemNodeData = {
  system: System;
  selected: boolean;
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

export function getRelationType(relation: Relation): Relation['type'] {
  return relation.type ?? (relation.kind as Relation['type']) ?? 'manual';
}

export function getRelationDirection(relation: Relation): Relation['direction'] {
  return relation.direction ?? 'forward';
}

export function toGraphNodes(systems: System[], selectedSystemId: string | null): Node<SystemNodeData>[] {
  return systems.map((system) => ({
    id: system.id,
    type: 'systemNode',
    position: system.position ?? { x: 0, y: 0 },
    data: {
      system,
      selected: selectedSystemId === system.id,
    },
  }));
}

export function toGraphEdges(relations: Relation[]): Edge[] {
  return relations.map((relation) => {
    const type = getRelationType(relation);
    const label = `${relation.name} · ${relationTypeLabels[type]}`;

    return {
      id: relation.id,
      source: relation.sourceSystemId,
      target: relation.targetSystemId,
      label,
      animated: type === 'http',
      labelStyle: {
        fill: '#f3fbff',
        fontSize: 12,
        fontWeight: 700,
      },
      labelBgStyle: {
        fill: '#132337',
        fillOpacity: 1,
        stroke: 'rgba(114, 225, 198, 0.28)',
        strokeWidth: 1,
      },
      labelBgPadding: [10, 5],
      labelBgBorderRadius: 999,
      markerEnd: {
        type: MarkerType.ArrowClosed,
      },
      style: {
        strokeWidth: 2,
      },
    };
  });
}
