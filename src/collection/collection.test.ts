import { describe, expect } from 'vitest';
import { test } from '../tests';

const COLLECTION_NAME = 'test-collection-name';

describe('Collection reading', () => {
  test('Cannot read list of collections without projectId', async ({ server }) => {
    const response = await server.inject({
      url: '/collection',
      method: 'GET',
    });

    expect(response.statusCode).toBe(400);
  });

  test('Can read list of collections of single project only', async ({ server, manyCollections }) => {
    const projectWithCollections = await server.database.project.create({
      data: {
        name: 'Project with collections',
        collections: {
          createMany: {
            data: [{ name: 'Collection 11' }, { name: 'Collection 22' }],
          },
        },
      },
      include: { collections: true },
    });

    const response = await server.inject({
      url: '/collection',
      method: 'GET',
      query: { projectId: projectWithCollections.id },
    });

    const parsedBody = JSON.parse(response.body);
    const totalCollectionsCount = await server.database.collection.count();

    // Ensure that there are more collections in database...
    expect(totalCollectionsCount).toBeGreaterThan(projectWithCollections.collections.length);
    // ...but we get only the collections of given one project in response
    expect(parsedBody).toEqual(
      projectWithCollections.collections.map((collection) => ({ ...collection, schema: null })),
    );
  });

  test('Can read list of collections of project', async ({ server }) => {
    const projectWithCollections = await server.database.project.create({
      data: {
        name: 'Project with collections',
        collections: {
          createMany: {
            data: [{ name: 'Collection 1' }, { name: 'Collection 2' }],
          },
        },
      },
      include: { collections: true },
    });

    const response = await server.inject({
      url: '/collection',
      method: 'GET',
      query: { projectId: projectWithCollections.id },
    });

    const parsedBody = JSON.parse(response.body);

    expect(response.statusCode).toBe(200);
    expect(parsedBody).toEqual(
      projectWithCollections.collections.map((collection) => ({ ...collection, schema: null })),
    );
  });
});

describe('Collection creation', () => {
  test.todo('Cannot create collection with invalid payload');

  test('Cannot create collection with the same name in one project', async ({ server, oneProject }) => {
    // Create collection with COLLECTION_NAME directly in database
    await server.database.collection.create({
      data: { name: COLLECTION_NAME, projectId: oneProject.id },
    });

    // Try to create collection with COLLECTION_NAME again using api
    const response = await server.inject({
      url: '/collection',
      method: 'POST',
      payload: { name: COLLECTION_NAME },
    });

    const collectionsCount = await server.database.collection.count();

    expect(response.statusCode).toBe(400);
    expect(collectionsCount).toBe(1);
  });

  test('Can create collection', async ({ server, oneProject }) => {
    const response = await server.inject({
      url: '/collection',
      method: 'POST',
      payload: { name: COLLECTION_NAME, projectId: oneProject.id },
    });

    const parsedBody = JSON.parse(response.body);
    const collectionsCount = await server.database.collection.count();

    expect(response.statusCode).toBe(201);
    expect(collectionsCount).toBe(1);
    expect(parsedBody).toMatchObject({
      id: parsedBody.id,
      name: COLLECTION_NAME,
      projectId: oneProject.id,
    });
  });

  test('Can create collections with the same name in different projects', async ({ server, manyProjects }) => {
    const response = await server.inject({
      url: '/collection',
      method: 'POST',
      payload: { name: COLLECTION_NAME, projectId: manyProjects[0].id },
    });
    const response2 = await server.inject({
      url: '/collection',
      method: 'POST',
      payload: { name: COLLECTION_NAME, projectId: manyProjects[1].id },
    });

    const firstCollection = JSON.parse(response.body);
    const secondCollection = JSON.parse(response2.body);
    const collectionsCount = await server.database.collection.count();

    expect(collectionsCount).toBe(2);
    expect(response.statusCode).toBe(201);
    expect(response2.statusCode).toBe(201);
    expect(firstCollection.name).toEqual(secondCollection.name);
  });

  describe('Collection schema', () => {
    const JSON_SCHEMA = {
      $schema: 'http://json-schema.org/draft-07/schema#',
      type: 'object',
      properties: {
        name: { type: 'string' },
        age: { type: 'integer', minimum: 18 },
        email: { type: 'string', format: 'email' },
      },
      required: ['name', 'age', 'email'],
    };

    test('Collection has correct schema property', async ({ collectionFactory, oneProject }) => {
      const collectionWithoutSchema = await collectionFactory.createCollection({
        name: 'Collection without schema',
        project: { connect: { id: oneProject.id } },
      });

      const collectionWithSchema = await collectionFactory.createCollection({
        name: 'Collection with schema',
        project: { connect: { id: oneProject.id } },
        schema: JSON_SCHEMA,
      });

      expect(collectionWithoutSchema.schema).toBe(null);
      expect(collectionWithSchema.schema?.schema).toEqual(JSON_SCHEMA);
    });

    test('Can create a new schema and make it current', async ({ server, collectionFactory }) => {
      const collection = await collectionFactory.createCollection();

      expect(collection.schema).toBe(null);

      const firstSchemaResponse = await server.inject({
        method: 'post',
        url: `/collection/${collection.id}/schema`,
        payload: { schema: JSON_SCHEMA },
      });

      const firstSchema = firstSchemaResponse.json();

      expect(firstSchemaResponse.statusCode).toBe(201);
      expect(firstSchema).toMatchObject({
        collectionId: collection.id,
        schema: JSON_SCHEMA,
      });

      const secondSchema = { ...JSON_SCHEMA, required: ['name'] };
      const secondSchemaResponse = await server.inject({
        method: 'post',
        url: `/collection/${collection.id}/schema`,
        payload: { schema: secondSchema },
      });

      const collectionResponse = await server.inject({
        method: 'get',
        url: `/collection/${collection.id}`,
      });

      const schemas = await server.database.collectionSchema.findMany({
        where: { collectionId: collection.id },
      });

      expect(secondSchemaResponse.statusCode).toBe(201);
      expect(schemas).toHaveLength(2);
      expect(collectionResponse.json().schema).toMatchObject(secondSchemaResponse.json());
    });

    test('Does not update schema through collection update', async ({ server, collectionFactory }) => {
      const collection = await collectionFactory.createCollection();

      const response = await server.inject({
        method: 'patch',
        url: `/collection/${collection.id}`,
        payload: { name: 'Renamed collection', schema: JSON_SCHEMA },
      });

      const collectionResponse = await server.inject({
        method: 'get',
        url: `/collection/${collection.id}`,
      });

      expect(response.statusCode).toBe(200);
      expect(collectionResponse.json().schema).toBe(null);
    });
  });
});
