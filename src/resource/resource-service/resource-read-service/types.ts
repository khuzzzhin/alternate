import type { ResourceService } from '../types.js';

export interface ResourceReadService {
  readResource: ResourceService['readResource'];
  readResourceList: ResourceService['readResourceList'];
}
