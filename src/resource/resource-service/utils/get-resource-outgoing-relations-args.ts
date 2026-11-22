import type { Prisma } from '@prisma/client';
import { RESOURCE_RELATIONS_DEPTH } from '../constants.js';

/**
 * Builds a Prisma include argument that loads a resource's outgoing relations and follows
 * them up to a specified depth.
 *
 * Every level loads *all* outgoing relations (not only the requested ones) because a
 * resource payload is rehydrated from these rows. The caller decides which relations are
 * exposed in the response.
 *
 * At the deepest level only relation identifiers are loaded for the target resources:
 * they are needed to rehydrate payloads, but their own targets are not expanded.
 *
 * @param depth - Maximum recursion depth for following relations. Defaults to RESOURCE_RELATIONS_DEPTH.
 * @returns A Prisma `Resource$outgoingRelationsArgs` object for use in Prisma queries.
 */
export function getResourceOutgoingRelationsArgs(
  depth = RESOURCE_RELATIONS_DEPTH,
): Prisma.Resource$outgoingRelationsArgs {
  const fn = (depthIndex: number): Prisma.Resource$outgoingRelationsArgs => {
    if (depthIndex >= depth) {
      return {
        include: {
          targetResource: {
            include: { outgoingRelations: { select: { name: true, targetResourceId: true } } },
          },
        },
      };
    }

    return {
      include: {
        targetResource: {
          include: { outgoingRelations: fn(depthIndex + 1) },
        },
      },
    };
  };

  return fn(0);
}

/**
 * Loads only the identifiers of outgoing relations. This is always needed to rehydrate a
 * resource payload, even when the caller did not ask for expanded relations.
 */
export const RESOURCE_RELATION_IDENTIFIERS_ONLY = {
  select: { name: true, targetResourceId: true },
} satisfies Prisma.Resource$outgoingRelationsArgs;
