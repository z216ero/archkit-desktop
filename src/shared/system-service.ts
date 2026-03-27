import type { EntityMetadata, Project, SystemType } from './domain';
import { ProjectModelError } from './errors';
import { createSystem } from './factory';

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

export function addSystem(
  project: Project,
  input: {
    name: string;
    description?: string;
    metadata?: EntityMetadata;
    type?: SystemType;
    tags?: string[];
    position?: { x: number; y: number };
  },
): Project {
  const system = createSystem(input);

  return touchProject({
    ...project,
    systems: [...project.systems, system],
  });
}

export function updateSystem(
  project: Project,
  systemId: string,
  patch: {
    name?: string;
    description?: string;
    metadata?: EntityMetadata;
    type?: SystemType;
    tags?: string[];
    position?: { x: number; y: number };
  },
): Project {
  return touchProject({
    ...project,
    systems: updateEntity(project.systems, systemId, patch),
  });
}

export function deleteSystem(project: Project, systemId: string): Project {
  const nextSystems = project.systems.filter((system) => system.id !== systemId);

  if (nextSystems.length === project.systems.length) {
    throw new ProjectModelError(`System with id "${systemId}" was not found.`);
  }

  return touchProject({
    ...project,
    systems: nextSystems,
    relations: project.relations.filter(
      (relation) => relation.sourceSystemId !== systemId && relation.targetSystemId !== systemId,
    ),
  });
}
