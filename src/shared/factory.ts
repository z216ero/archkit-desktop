import type { EntityMetadata, Note, Project, Relation, System, Tag } from './domain';
import { SUPPORTED_FORMAT_VERSION } from './domain';
import type { RelationDirection, RelationType, SystemType } from './domain';

function now() {
  return new Date().toISOString();
}

function generateId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  return `archkit_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function createEntityBase(name: string, description = '', metadata: EntityMetadata = {}) {
  const timestamp = now();

  return {
    id: generateId(),
    name,
    description,
    metadata,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createEmptyProject(input?: { name?: string; description?: string; metadata?: EntityMetadata }): Project {
  const base = createEntityBase(input?.name ?? 'Безымянный проект', input?.description ?? '', input?.metadata ?? {});

  return {
    ...base,
    systems: [],
    relations: [],
    notes: [],
    tags: [],
  };
}

export function createSystem(input: {
  name: string;
  description?: string;
  metadata?: EntityMetadata;
  type?: SystemType;
  tags?: string[];
  position?: { x: number; y: number };
}): System {
  return {
    ...createEntityBase(input.name, input.description ?? '', input.metadata ?? {}),
    type: input.type ?? 'backend',
    tags: [...(input.tags ?? [])],
    position: input.position ?? { x: 0, y: 0 },
  };
}

export function createNote(input: { name: string; description?: string; metadata?: EntityMetadata }): Note {
  return createEntityBase(input.name, input.description ?? '', input.metadata ?? {});
}

export function createTag(input: { name: string; description?: string; metadata?: EntityMetadata; color?: string }): Tag {
  const base = createEntityBase(input.name, input.description ?? '', input.metadata ?? {});

  return {
    ...base,
    color: input.color,
  };
}

export function createRelation(input: {
  name: string;
  sourceSystemId: string;
  targetSystemId: string;
  type?: RelationType;
  direction?: RelationDirection;
  description?: string;
  metadata?: EntityMetadata;
}): Relation {
  const base = createEntityBase(input.name, input.description ?? '', input.metadata ?? {});
  const type = input.type ?? 'manual';

  return {
    ...base,
    sourceSystemId: input.sourceSystemId,
    targetSystemId: input.targetSystemId,
    type,
    direction: input.direction ?? 'forward',
    kind: type,
  };
}

export function createEmptyProjectFile(project: Project) {
  return {
    formatVersion: SUPPORTED_FORMAT_VERSION,
    project,
  };
}
