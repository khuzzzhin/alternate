export { default as resourceWriteService } from './resource-write-service.js';

import type { ResourceWriteService } from './types.js';

declare module 'fastify' {
  interface FastifyInstance {
    resourceWriteService: ResourceWriteService;
  }
}

export type { ResourceWriteService };
