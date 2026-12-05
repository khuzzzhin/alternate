import type { Collection, CollectionSchema } from '@prisma/client';

type CollectionWithCurrentSchema = Collection & { schema: CollectionSchema | null };
type CollectionWithRequiredSchema = Collection & { schema: CollectionSchema };

export class CollectionSchemaMissingError extends Error {
  readonly statusCode = 400;

  constructor(collectionId: string) {
    super(`Collection "${collectionId}" has no schema; cannot create or update its resources.`);
    this.name = 'CollectionSchemaMissingError';
  }
}

export function getResourceSchema(collection: CollectionWithRequiredSchema): PrismaJson.ResourcePayloadSchema;
export function getResourceSchema(collection: CollectionWithCurrentSchema): PrismaJson.ResourcePayloadSchema | null;
export function getResourceSchema(collection: CollectionWithCurrentSchema): PrismaJson.ResourcePayloadSchema | null {
  return collection.schema?.schema ?? null;
}

/**
 * Ensures that a collection has a current schema
 */
export function assertResourceSchema(
  collection: CollectionWithCurrentSchema,
): asserts collection is CollectionWithRequiredSchema {
  if (!collection.schema) {
    throw new CollectionSchemaMissingError(collection.id);
  }
}
