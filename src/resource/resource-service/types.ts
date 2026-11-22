import type {
  Object as DatabaseObject,
  Resource as DatabaseResource,
  ResourceWhereInput,
} from '../../database/types.js';
import type { Object as StorageObject } from '../../storage/object-service/types.js';

interface ResourceReadParams {
  resourceId: Resource['id'];
  include?: { objects: boolean };
  relations?: string[];
}

interface ResourceListReadParams {
  collectionId: string;
  where?: ResourceWhereInput;
  include?: { objects: boolean };
  relations?: string[];
}

/**
 * A relation as loaded for transformation. `targetResource` is only present when the
 * relation was expanded; relation identifiers alone are enough to rehydrate a payload.
 */
export interface ResourceRelationTransform {
  name: string;
  targetResourceId: string;
  targetResource?: ResourceTransformInput | null;
}

/** The shape `transformResource` accepts: a resource plus optionally its relations and objects. */
export interface ResourceTransformInput extends DatabaseResource {
  objects?: DatabaseObject[];
  outgoingRelations?: ResourceRelationTransform[];
}

export interface ResourceTransformParams {
  resource: ResourceTransformInput;
  /** Names of the relations to expose as expanded resources. */
  relations?: string[];
}

export interface ResourceService {
  transformResource: (params: ResourceTransformParams) => Promise<Resource>;

  readResource: (params: ResourceReadParams) => Promise<Resource>;
  readResourceList: (params: ResourceListReadParams) => Promise<Resource[]>;
  createResource: (data: Pick<Resource, 'collectionId' | 'payload'>) => Promise<Resource>;
  updateResource: (resourceId: Resource['id'], data: Pick<Resource, 'payload'>) => Promise<Resource>;
}

export interface Resource extends DatabaseResource {
  objects?: StorageObject[];
  relations?: Record<string, Resource | null>;
}
