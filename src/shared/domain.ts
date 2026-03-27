import { z } from 'zod';

export const SUPPORTED_FORMAT_VERSION = 2 as const;

export type EntityMetadata = Record<string, unknown>;

export const SYSTEM_TYPES = ['backend', 'frontend', 'database', 'external', 'job', 'file-storage'] as const;
export const RELATION_TYPES = ['http', 'db', 'file', 'queue', 'config', 'stored-proc', 'manual'] as const;
export const RELATION_DIRECTIONS = ['forward', 'bidirectional'] as const;

export type SystemType = (typeof SYSTEM_TYPES)[number];
export type RelationType = (typeof RELATION_TYPES)[number];
export type RelationDirection = (typeof RELATION_DIRECTIONS)[number];

const isoDateSchema = z.string().datetime({ offset: true });
const idSchema = z.string().min(1);
const metadataSchema = z.record(z.string(), z.unknown()).default({});
const positionSchema = z.object({
  x: z.number(),
  y: z.number(),
});

const systemTypeSchema = z.enum(SYSTEM_TYPES);
const relationTypeSchema = z.enum(RELATION_TYPES);
const relationDirectionSchema = z.enum(RELATION_DIRECTIONS);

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

export const systemSchema = timestampedEntitySchema.extend({
  type: systemTypeSchema.default('backend'),
  tags: z.array(z.string()).default([]),
  position: positionSchema.default({ x: 0, y: 0 }),
});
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
    type: relationTypeSchema.default('manual'),
    direction: relationDirectionSchema.default('forward'),
    kind: z.string().min(1).optional(),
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
