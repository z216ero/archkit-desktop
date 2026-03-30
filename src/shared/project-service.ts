import type { EntityMetadata, Project } from './domain';
import { ProjectModelError } from './errors';
import { createBusinessProcess, createEmptyProject, createNote, createProcessBlock, createProcessLink, createTag } from './factory';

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

function getProcessOrThrow(project: Project, processId: string) {
  const process = project.processes.find((item) => item.id === processId);
  if (!process) {
    throw new ProjectModelError(`Process with id "${processId}" was not found.`);
  }

  return process;
}

export function addProjectNote(
  project: Project,
  input: { name: string; description?: string; metadata?: EntityMetadata; tags?: string[] },
): Project {
  const note = createNote(input);

  return touchProject({
    ...project,
    notes: [...project.notes, note],
  });
}

export function updateProjectNote(
  project: Project,
  noteId: string,
  patch: { name?: string; description?: string; metadata?: EntityMetadata; tags?: string[] },
): Project {
  return touchProject({
    ...project,
    notes: updateEntity(project.notes, noteId, patch),
  });
}

export function deleteProjectNote(project: Project, noteId: string): Project {
  return touchProject({
    ...project,
    notes: project.notes.filter((note) => note.id !== noteId),
  });
}

export function addBusinessProcess(
  project: Project,
  input: { name: string; description?: string; metadata?: EntityMetadata; relatedSystemIds?: string[] },
): Project {
  const process = createBusinessProcess(input);

  return touchProject({
    ...project,
    processes: [...project.processes, process],
  });
}

export function updateBusinessProcess(
  project: Project,
  processId: string,
  patch: { name?: string; description?: string; metadata?: EntityMetadata; relatedSystemIds?: string[] },
): Project {
  return touchProject({
    ...project,
    processes: updateEntity(project.processes, processId, patch),
  });
}

export function deleteBusinessProcess(project: Project, processId: string): Project {
  getProcessOrThrow(project, processId);

  return touchProject({
    ...project,
    processes: project.processes.filter((process) => process.id !== processId),
  });
}

export function addProcessNote(
  project: Project,
  processId: string,
  input?: { name?: string; description?: string; tags?: string[] },
) {
  const item = createNote({
    name: input?.name ?? 'Новая заметка',
    description: input?.description ?? '',
    tags: input?.tags ?? [],
  });

  return {
    project: touchProject({
      ...project,
      processes: project.processes.map((process) =>
        process.id === processId
          ? {
              ...process,
              notes: [...process.notes, item],
            }
          : process,
      ),
    }),
    item,
  };
}

export function updateProcessNote(
  project: Project,
  processId: string,
  noteId: string,
  patch: { name?: string; description?: string; tags?: string[]; metadata?: EntityMetadata },
) {
  return touchProject({
    ...project,
    processes: project.processes.map((process) =>
      process.id === processId
        ? {
            ...process,
            notes: updateEntity(process.notes, noteId, patch),
          }
        : process,
    ),
  });
}

export function deleteProcessNote(project: Project, processId: string, noteId: string) {
  return touchProject({
    ...project,
    processes: project.processes.map((process) =>
      process.id === processId
        ? {
            ...process,
            notes: process.notes.filter((note) => note.id !== noteId),
          }
        : process,
    ),
  });
}

export function addProcessBlock(
  project: Project,
  processId: string,
  input?: Partial<{ title: string; content: string; kind: 'step' | 'decision' | 'note' | 'action'; position: { x: number; y: number }; width: number; height: number; relatedSystemIds: string[]; tags: string[] }>,
) {
  const item = createProcessBlock(input);
  return {
    project: touchProject({
      ...project,
      processes: project.processes.map((process) =>
        process.id === processId
          ? {
              ...process,
              blocks: [...process.blocks, item],
            }
          : process,
      ),
    }),
    item,
  };
}

export function updateProcessBlock(
  project: Project,
  processId: string,
  blockId: string,
  patch: Partial<{ title: string; content: string; kind: 'step' | 'decision' | 'note' | 'action'; position: { x: number; y: number }; width: number; height: number; relatedSystemIds: string[]; tags: string[] }>,
) {
  return touchProject({
    ...project,
    processes: project.processes.map((process) =>
      process.id === processId
        ? {
            ...process,
            blocks: updateEntity(process.blocks, blockId, patch),
          }
        : process,
    ),
  });
}

export function deleteProcessBlock(project: Project, processId: string, blockId: string): Project {
  return touchProject({
    ...project,
    processes: project.processes.map((process) =>
      process.id === processId
        ? {
            ...process,
            blocks: process.blocks.filter((block) => block.id !== blockId),
            links: process.links.filter((link) => link.sourceBlockId !== blockId && link.targetBlockId !== blockId),
          }
        : process,
    ),
  });
}

export function addProcessLink(
  project: Project,
  processId: string,
  input: { sourceBlockId: string; targetBlockId: string; label?: string; description?: string; kind?: 'flow' | 'decision' | 'handoff' | 'manual' },
) {
  const item = createProcessLink(input);
  return {
    project: touchProject({
      ...project,
      processes: project.processes.map((process) =>
        process.id === processId
          ? {
              ...process,
              links: [...process.links, item],
            }
          : process,
      ),
    }),
    item,
  };
}

export function updateProcessLink(
  project: Project,
  processId: string,
  linkId: string,
  patch: Partial<{ label: string; description: string; sourceBlockId: string; targetBlockId: string; kind: 'flow' | 'decision' | 'handoff' | 'manual' }>,
) {
  return touchProject({
    ...project,
    processes: project.processes.map((process) =>
      process.id === processId
        ? {
            ...process,
            links: updateEntity(process.links, linkId, patch),
          }
        : process,
    ),
  });
}

export function deleteProcessLink(project: Project, processId: string, linkId: string): Project {
  return touchProject({
    ...project,
    processes: project.processes.map((process) =>
      process.id === processId
        ? {
            ...process,
            links: process.links.filter((link) => link.id !== linkId),
          }
        : process,
    ),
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
