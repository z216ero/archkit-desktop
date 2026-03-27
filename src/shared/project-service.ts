import type { EntityMetadata, Project } from './domain';
import { ProjectModelError } from './errors';
import { createEmptyProject, createNote, createTag } from './factory';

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

export function buildProject(input?: { name?: string; description?: string; metadata?: EntityMetadata }): Project {
  return createEmptyProject(input);
}

export function updateProject(project: Project, patch: { name?: string; description?: string; metadata?: EntityMetadata }): Project {
  return touchProject({
    ...project,
    name: patch.name ?? project.name,
    description: patch.description ?? project.description,
    metadata: patch.metadata ?? project.metadata,
  });
}

export function addNote(project: Project, input: { name: string; description?: string; metadata?: EntityMetadata }): Project {
  const note = createNote(input);

  return touchProject({
    ...project,
    notes: [...project.notes, note],
  });
}

export function updateNote(project: Project, noteId: string, patch: { name?: string; description?: string; metadata?: EntityMetadata }): Project {
  return touchProject({
    ...project,
    notes: updateEntity(project.notes, noteId, patch),
  });
}

export function addTag(project: Project, input: { name: string; description?: string; metadata?: EntityMetadata; color?: string }): Project {
  const tag = createTag(input);

  return touchProject({
    ...project,
    tags: [...project.tags, tag],
  });
}

export function updateTag(
  project: Project,
  tagId: string,
  patch: { name?: string; description?: string; metadata?: EntityMetadata; color?: string },
): Project {
  return touchProject({
    ...project,
    tags: updateEntity(project.tags, tagId, patch),
  });
}
