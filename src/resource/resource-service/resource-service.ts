import { Ajv } from 'ajv';
import addFormats from 'ajv-formats';
import type { FastifyPluginAsync } from 'fastify';
import { fastifyPlugin } from 'fastify-plugin';
import { objectService } from '../../storage/object-service/index.js';

import { AJV_OPTIONS } from './constants.js';
import { resourceTransformService } from './resource-transform-service/index.js';
import type { ResourceService } from './types.js';
import {
  getResourceOutgoingRelationsArgs,
  RESOURCE_RELATION_IDENTIFIERS_ONLY,
  splitResourcePayload,
  validateResourcePayload,
} from './utils/index.js';

const resourceService: FastifyPluginAsync = async (fastify) => {
  fastify.register(objectService);
  await fastify.register(resourceTransformService);

  const { transformResource } = fastify.resourceTransformService;

  const ajv = new Ajv(AJV_OPTIONS);
  addFormats.default(ajv);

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

  const createResource: ResourceService['createResource'] = async (data) => {
    const collection = await fastify.database.collection.findUniqueOrThrow({
      where: { id: data.collectionId },
    });

    validateResourcePayload(ajv, collection.schema, data.payload);

    const { payload, relations } = splitResourcePayload(data.payload, collection.schema);

    const createdResource = await fastify.database.resource.create({
      data: {
        collectionId: data.collectionId,
        payload,
        ...(relations.length ? { outgoingRelations: { createMany: { data: relations } } } : {}),
      },
      include: { outgoingRelations: true },
    });

    return await transformResource({ resource: createdResource });
  };

  const updateResource: ResourceService['updateResource'] = async (resourceId, data) => {
    const resource = await fastify.database.resource.findUniqueOrThrow({
      where: { id: resourceId },
      include: { collection: true },
    });

    const collection = resource.collection;

    validateResourcePayload(ajv, collection.schema, data.payload);

    const { payload, relations } = splitResourcePayload(data.payload, collection.schema);

    // Relation rows are the single source of truth: replace them wholesale instead of
    // reconciling them against the payload.
    await fastify.database.$transaction([
      fastify.database.resource.update({ where: { id: resourceId }, data: { payload } }),
      fastify.database.resourceRelation.deleteMany({ where: { resourceId } }),
      ...(relations.length
        ? [
            fastify.database.resourceRelation.createMany({
              data: relations.map((relation) => ({ ...relation, resourceId })),
            }),
          ]
        : []),
    ]);

    const updatedResource = await fastify.database.resource.findUniqueOrThrow({
      where: { id: resourceId },
      include: { outgoingRelations: true },
    });

    return await transformResource({ resource: updatedResource });
  };

  fastify.decorate<ResourceService>('resourceService', {
    transformResource,
    readResource,
    readResourceList,
    createResource,
    updateResource,
  });
};

export default fastifyPlugin(resourceService);
