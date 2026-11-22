import type { ResourceService } from '../types.js';

export interface ResourceTransformService {
  transformResource: ResourceService['transformResource'];
}
