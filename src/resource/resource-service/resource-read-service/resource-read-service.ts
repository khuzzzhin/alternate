import type { FastifyPluginAsync } from 'fastify';
import { fastifyPlugin } from 'fastify-plugin';
import type { ResourceService } from '../types.js';
import { getResourceOutgoingRelationsArgs, RESOURCE_RELATION_IDENTIFIERS_ONLY } from '../utils/index.js';
import type { ResourceReadService } from './types.js';

const resourceReadService: FastifyPluginAsync = async (fastify) => {
  const { transformResource } = fastify.resourceTransformService;

  const readResource: ResourceService['readResource'] = async (params) => {
    const resource = await fastify.database.resource.findUniqueOrThrow({
      where: { id: params.resourceId },
      include: {
        objects: Boolean(params.include?.objects),
        outgoingRelations: params.relations?.length
          ? getResourceOutgoingRelationsArgs()
          : RESOURCE_RELATION_IDENTIFIERS_ONLY,
      },
    });

    return await transformResource({ resource, relations: params.relations });
  };

  const readResourceList: ResourceService['readResourceList'] = async (params) => {
    const resources = await fastify.database.resource.findMany({
      where: { ...params.where, collectionId: params.collectionId },
      include: {
        objects: Boolean(params.include?.objects),
        outgoingRelations: params.relations?.length
          ? getResourceOutgoingRelationsArgs()
          : RESOURCE_RELATION_IDENTIFIERS_ONLY,
      },
    });

    return await Promise.all(resources.map((resource) => transformResource({ resource, relations: params.relations })));
  };

  fastify.decorate<ResourceReadService>('resourceReadService', { readResource, readResourceList });
};

export default fastifyPlugin(resourceReadService);
