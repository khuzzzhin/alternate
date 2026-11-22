export { default as resourceTransformService } from './resource-transform-service.js';

import type { ResourceTransformService } from './types.js';

declare module 'fastify' {
  interface FastifyInstance {
    resourceTransformService: ResourceTransformService;
  }
}

export type { ResourceTransformService };
