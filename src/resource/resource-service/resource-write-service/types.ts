import type { ResourceService } from '../types.js';

export interface ResourceWriteService {
  createResource: ResourceService['createResource'];
  updateResource: ResourceService['updateResource'];
}
