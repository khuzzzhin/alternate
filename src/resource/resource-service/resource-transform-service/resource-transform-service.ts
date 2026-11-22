import type { FastifyPluginAsync } from 'fastify';
import { fastifyPlugin } from 'fastify-plugin';
import type { Resource, ResourceService, ResourceTransformParams } from '../types.js';
import { rehydrateResourcePayload } from '../utils/index.js';
import type { ResourceTransformService } from './types.js';

const resourceTransformService: FastifyPluginAsync = async (fastify) => {
  const transformRelations = async (params: ResourceTransformParams) => {
    const { resource, relations: requestedRelations } = params;

    if (!requestedRelations?.length) return undefined;

    const { outgoingRelations } = resource;
    if (!outgoingRelations?.length) return undefined;

    const relationsObject: Record<string, Resource> = {};

    for (const relation of outgoingRelations) {
      if (!requestedRelations.includes(relation.name)) continue;

      // The deepest loaded level carries relation identifiers only, so there is nothing to expand there.
      const { targetResource } = relation;
      if (!targetResource) continue;

      relationsObject[relation.name] = await transformResource({ ...params, resource: targetResource });
    }

    return Object.keys(relationsObject).length ? relationsObject : undefined;
  };

  const transformResource: ResourceService['transformResource'] = async (params) => {
    const { outgoingRelations, objects: databaseObjects, ...resource } = params.resource;

    const objects = databaseObjects
      ? await Promise.all(databaseObjects.map(fastify.objectService.transformObject))
      : undefined;

    const relations = await transformRelations(params);

    return {
      ...resource,
      payload: rehydrateResourcePayload(params.resource),
      objects,
      relations,
    };
  };

  fastify.decorate<ResourceTransformService>('resourceTransformService', { transformResource });
};

export default fastifyPlugin(resourceTransformService);
