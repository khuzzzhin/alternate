export { default as resourceReadService } from './resource-read-service.js';

import type { ResourceReadService } from './types.js';

declare module 'fastify' {
  interface FastifyInstance {
    resourceReadService: ResourceReadService;
  }
}

export type { ResourceReadService };
