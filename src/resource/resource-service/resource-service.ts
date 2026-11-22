import type { FastifyPluginAsync } from 'fastify';
import { fastifyPlugin } from 'fastify-plugin';
import { objectService } from '../../storage/object-service/index.js';

import { resourceReadService } from './resource-read-service/index.js';
import { resourceTransformService } from './resource-transform-service/index.js';
import { resourceWriteService } from './resource-write-service/index.js';
import type { ResourceService } from './types.js';

const resourceService: FastifyPluginAsync = async (fastify) => {
  fastify.register(objectService);

  await fastify.register(resourceTransformService);
  await fastify.register(resourceReadService);
  await fastify.register(resourceWriteService);

  const { transformResource } = fastify.resourceTransformService;
  const { readResource, readResourceList } = fastify.resourceReadService;
  const { createResource, updateResource } = fastify.resourceWriteService;

  fastify.decorate<ResourceService>('resourceService', {
    transformResource,
    readResource,
    readResourceList,
    createResource,
    updateResource,
  });
};

export default fastifyPlugin(resourceService);
