import type { EntityMetadata, Project, RelationDirection, RelationType } from './domain';
import { ProjectModelError } from './errors';
import { createRelation } from './factory';

function now() {
  return new Date().toISOString();
}

function touchProject(project: Project): Project {
  return {
    ...project,
    updatedAt: now(),
  };
}

function replaceById<T extends { id: string }>(items: T[], item: T): T[] {
  return items.map((existing) => (existing.id === item.id ? item : existing));
}

function updateEntity<T extends { id: string; updatedAt: string }>(
  items: T[],
  id: string,
  patch: Partial<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>,
): T[] {
  const index = items.findIndex((item) => item.id === id);

  if (index === -1) {
    throw new ProjectModelError(`Entity with id "${id}" was not found.`);
  }

  const updated = {
    ...items[index],
    ...patch,
    updatedAt: now(),
  } as T;

  return replaceById(items, updated);
}

function assertSystemExists(project: Project, systemId: string) {
  const exists = project.systems.some((system) => system.id === systemId);

  if (!exists) {
    throw new ProjectModelError(`System with id "${systemId}" was not found.`);
  }
}

export function addRelation(
  project: Project,
  input: {
    name: string;
    sourceSystemId: string;
    targetSystemId: string;
    sourceHandleId?: string;
    targetHandleId?: string;
    type?: RelationType;
    direction?: RelationDirection;
    description?: string;
    metadata?: EntityMetadata;
  },
): Project {
  assertSystemExists(project, input.sourceSystemId);
  assertSystemExists(project, input.targetSystemId);

  const relation = createRelation(input);

  return touchProject({
    ...project,
    relations: [...project.relations, relation],
  });
}

export function updateRelation(
  project: Project,
  relationId: string,
  patch: {
    name?: string;
    description?: string;
    metadata?: EntityMetadata;
    type?: RelationType;
    direction?: RelationDirection;
    sourceSystemId?: string;
    targetSystemId?: string;
    sourceHandleId?: string;
    targetHandleId?: string;
  },
): Project {
  if (patch.sourceSystemId) {
    assertSystemExists(project, patch.sourceSystemId);
  }

  if (patch.targetSystemId) {
    assertSystemExists(project, patch.targetSystemId);
  }

  return touchProject({
    ...project,
    relations: updateEntity(project.relations, relationId, patch),
  });
}

export function deleteRelation(project: Project, relationId: string): Project {
  const nextRelations = project.relations.filter((relation) => relation.id !== relationId);

  if (nextRelations.length === project.relations.length) {
    throw new ProjectModelError(`Relation with id "${relationId}" was not found.`);
  }

  return touchProject({
    ...project,
    relations: nextRelations,
  });
}
