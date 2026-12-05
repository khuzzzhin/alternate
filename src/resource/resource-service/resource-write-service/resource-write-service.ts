import { Ajv } from 'ajv';
import addFormats from 'ajv-formats';
import type { FastifyPluginAsync } from 'fastify';
import { fastifyPlugin } from 'fastify-plugin';
import { AJV_OPTIONS } from '../constants.js';
import type { ResourceService } from '../types.js';
import {
  assertResourceSchema,
  getResourceSchema,
  splitResourcePayload,
  validateResourcePayload,
} from '../utils/index.js';
import type { ResourceWriteService } from './types.js';

const resourceWriteService: FastifyPluginAsync = async (fastify) => {
  const { transformResource } = fastify.resourceTransformService;

  const ajv = new Ajv(AJV_OPTIONS);
  addFormats.default(ajv);

  const createResource: ResourceService['createResource'] = async (data) => {
    const collection = await fastify.database.collection.findUniqueOrThrow({
      where: { id: data.collectionId },
      include: { schema: true },
    });

    assertResourceSchema(collection);
    const schema = getResourceSchema(collection);

    validateResourcePayload(ajv, schema, data.payload);

    const { payload, relations } = splitResourcePayload(data.payload, schema);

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
      include: { collection: { include: { schema: true } } },
    });

    const collection = resource.collection;
    assertResourceSchema(collection);
    const schema = getResourceSchema(collection);

    validateResourcePayload(ajv, schema, data.payload);

    const { payload, relations } = splitResourcePayload(data.payload, schema);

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

  fastify.decorate<ResourceWriteService>('resourceWriteService', { createResource, updateResource });
};

export default fastifyPlugin(resourceWriteService);
