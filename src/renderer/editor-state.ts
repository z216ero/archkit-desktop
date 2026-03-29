export const DIAGRAM_ITEM_KINDS = ['system', 'relation', 'note', 'group', 'text'] as const;

export type DiagramItemKind = (typeof DIAGRAM_ITEM_KINDS)[number];

export type ConnectionDraftPhase = 'choose-source' | 'choose-target';

export interface ConnectionDraftState {
  sourceSystemId: string;
  sourceSystemName: string;
  sourceHandleId: import('./graph-utils').CanvasHandleId;
  phase: ConnectionDraftPhase;
}

export interface CanvasSelectionSnapshot {
  kind: 'none' | 'system' | 'relation';
  id: string | null;
}

export function createEmptySelection(): CanvasSelectionSnapshot {
  return {
    kind: 'none',
    id: null,
  };
}

export function createSystemSelection(systemId: string): CanvasSelectionSnapshot {
  return {
    kind: 'system',
    id: systemId,
  };
}

export function createRelationSelection(relationId: string): CanvasSelectionSnapshot {
  return {
    kind: 'relation',
    id: relationId,
  };
}
