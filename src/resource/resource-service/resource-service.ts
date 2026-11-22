import { Ajv } from 'ajv';
import addFormats from 'ajv-formats';
import type { FastifyPluginAsync } from 'fastify';
import { fastifyPlugin } from 'fastify-plugin';
import { objectService } from '../../storage/object-service/index.js';

import { AJV_OPTIONS } from './constants.js';
import { resourceReadService } from './resource-read-service/index.js';
import { resourceTransformService } from './resource-transform-service/index.js';
import type { ResourceService } from './types.js';
import { splitResourcePayload, validateResourcePayload } from './utils/index.js';

const resourceService: FastifyPluginAsync = async (fastify) => {
  fastify.register(objectService);

  await fastify.register(resourceTransformService);
  await fastify.register(resourceReadService);

  const { transformResource } = fastify.resourceTransformService;
  const { readResource, readResourceList } = fastify.resourceReadService;

  const ajv = new Ajv(AJV_OPTIONS);
  addFormats.default(ajv);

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
