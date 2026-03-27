import { z } from 'zod';

export const SUPPORTED_FORMAT_VERSION = 1 as const;

export type EntityMetadata = Record<string, unknown>;

const isoDateSchema = z.string().datetime({ offset: true });
const idSchema = z.string().min(1);
const metadataSchema = z.record(z.string(), z.unknown()).default({});

export const timestampedEntitySchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    description: z.string().default(''),
    metadata: metadataSchema,
    createdAt: isoDateSchema,
    updatedAt: isoDateSchema,
  })
  .passthrough();

export const systemSchema = timestampedEntitySchema;
export const noteSchema = timestampedEntitySchema;

export const tagSchema = timestampedEntitySchema.extend({
  color: z.string().min(1).optional(),
});

export const relationSchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    description: z.string().default(''),
    metadata: metadataSchema,
    createdAt: isoDateSchema,
    updatedAt: isoDateSchema,
    sourceSystemId: idSchema,
    targetSystemId: idSchema,
    kind: z.string().min(1).default('depends_on'),
  })
  .passthrough();

export const projectSchema = z
  .object({
    id: idSchema,
    name: z.string().min(1),
    description: z.string().default(''),
    metadata: metadataSchema,
    createdAt: isoDateSchema,
    updatedAt: isoDateSchema,
    systems: z.array(systemSchema).default([]),
    relations: z.array(relationSchema).default([]),
    notes: z.array(noteSchema).default([]),
    tags: z.array(tagSchema).default([]),
  })
  .passthrough();

export const archkitProjectFileSchema = z
  .object({
    formatVersion: z.number().int().positive(),
    project: projectSchema,
  })
  .passthrough();

export type System = z.infer<typeof systemSchema>;
export type Note = z.infer<typeof noteSchema>;
export type Tag = z.infer<typeof tagSchema>;
export type Relation = z.infer<typeof relationSchema>;
export type Project = z.infer<typeof projectSchema>;
export type ArchkitProjectFile = z.infer<typeof archkitProjectFileSchema>;

