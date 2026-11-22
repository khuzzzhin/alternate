import type { ResourceTransformInput } from '../types.js';

/**
 * Rebuilds the payload as exposed by the API by merging literal values with the
 * identifiers stored in the relation rows. Reference identifiers are never stored
 * in the payload itself.
 */
export function rehydrateResourcePayload(resource: ResourceTransformInput): PrismaJson.ResourcePayload {
  const { outgoingRelations } = resource;

  if (!outgoingRelations?.length) return resource.payload;

  return {
    ...resource.payload,
    ...Object.fromEntries(outgoingRelations.map((relation) => [relation.name, relation.targetResourceId])),
  };
}
