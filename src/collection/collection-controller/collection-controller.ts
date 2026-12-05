import type { FastifyPluginAsync } from 'fastify';
import {
  type CollectionCreateSchema,
  type CollectionListReadSchema,
  type CollectionReadSchema,
  type CollectionSchemaCreateSchema,
  type CollectionUpdateSchema,
  collectionCreateSchema,
  collectionListReadSchema,
  collectionReadSchema,
  collectionSchemaCreateSchema,
  collectionUpdateSchema,
} from './schema.js';

export const collectionController: FastifyPluginAsync = async (fastify) => {
  fastify.route<CollectionReadSchema>({
    url: '/collection/:id',
    method: 'GET',
    schema: collectionReadSchema,
    handler: async (request) => {
      return await fastify.database.collection.findUniqueOrThrow({
        where: { id: request.params.id },
        include: { schema: true },
      });
    },
  });

  fastify.route<CollectionListReadSchema>({
    url: '/collection',
    method: 'GET',
    schema: collectionListReadSchema,
    handler: async (request) => {
      return await fastify.database.collection.findMany({
        where: { projectId: request.query.projectId },
        include: { schema: true },
      });
    },
  });

  fastify.route<CollectionCreateSchema>({
    url: '/collection',
    method: 'POST',
    schema: collectionCreateSchema,
    handler: async (request, reply) => {
      const createdCollection = await fastify.database.collection.create({
        data: { name: request.body.name, projectId: request.body.projectId },
        include: { schema: true },
      });

      return reply.code(201).send(createdCollection);
    },
  });

  fastify.route<CollectionUpdateSchema>({
    method: 'PATCH',
    url: '/collection/:id',
    schema: collectionUpdateSchema,
    handler: async (request, reply) => {
      const updatedCollection = await fastify.database.collection.update({
        where: { id: request.params.id },
        data: { name: request.body.name },
        include: { schema: true },
      });

      return reply.code(200).send(updatedCollection);
    },
  });

  fastify.route<CollectionSchemaCreateSchema>({
    method: 'POST',
    url: '/collection/:id/schema',
    schema: collectionSchemaCreateSchema,
    handler: async (request, reply) => {
      const createdSchema = await fastify.database.$transaction(async (transaction) => {
        await transaction.collection.findUniqueOrThrow({ where: { id: request.params.id } });

        const schema = await transaction.collectionSchema.create({
          data: {
            collectionId: request.params.id,
            // The API accepts any JSON object; the model types it as a payload schema.
            schema: request.body.schema as PrismaJson.ResourcePayloadSchema,
          },
        });

        await transaction.collection.update({
          where: { id: request.params.id },
          data: { schemaId: schema.id },
        });

        return schema;
      });

      return reply.code(201).send(createdSchema);
    },
  });
};
