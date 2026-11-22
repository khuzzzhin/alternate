import { Ajv } from 'ajv';
import addFormats from 'ajv-formats';
import type { FastifyPluginAsync } from 'fastify';
import { fastifyPlugin } from 'fastify-plugin';
import { objectService } from '../../storage/object-service/index.js';

import { AJV_OPTIONS } from './constants.js';
import type { Resource, ResourceService, ResourceTransformParams } from './types.js';
import {
  getResourceOutgoingRelationsArgs,
  RESOURCE_RELATION_IDENTIFIERS_ONLY,
  rehydrateResourcePayload,
  splitResourcePayload,
  validateResourcePayload,
} from './utils/index.js';

const resourceService: FastifyPluginAsync = async (fastify) => {
  fastify.register(objectService);

  const ajv = new Ajv(AJV_OPTIONS);
  addFormats.default(ajv);

  const transformRelations = async (params: ResourceTransformParams) => {
    const { resource, relations: requestedRelations } = params;

    if (!requestedRelations?.length) return undefined;

    const { outgoingRelations } = resource;
    if (!outgoingRelations?.length) return undefined;

    const relationsObject: Record<string, Resource> = {};

    for (const relation of outgoingRelations) {
      if (!requestedRelations.includes(relation.name)) continue;

      // The deepest loaded level carries relation identifiers only, so there is nothing to expand there.
      const { targetResource } = relation;
      if (!targetResource) continue;

      relationsObject[relation.name] = await transformResource({ ...params, resource: targetResource });
    }

    return Object.keys(relationsObject).length ? relationsObject : undefined;
  };

  const transformResource: ResourceService['transformResource'] = async (params) => {
    const { outgoingRelations, objects: databaseObjects, ...resource } = params.resource;

    const objects = databaseObjects
      ? await Promise.all(databaseObjects.map(fastify.objectService.transformObject))
      : undefined;

    const relations = await transformRelations(params);

    return {
      ...resource,
      payload: rehydrateResourcePayload(params.resource),
      objects,
      relations,
    };
  };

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
