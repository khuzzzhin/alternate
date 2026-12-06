#!/usr/bin/env -S npx tsx

/**
 * @file Backfills CollectionSchema rows from the legacy Collection.schema field.
 *
 * Run after applying the migration that adds CollectionSchema and Collection.schemaId, and
 * before deploying the version that reads the current schema as a relation.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const collections = await prisma.collection.findMany({
    where: { schemaId: null },
    select: { id: true, legacySchema: true },
  });

  const collectionsToBackfill = collections.filter((collection) => collection.legacySchema !== null);

  for (const collection of collectionsToBackfill) {
    await prisma.$transaction(async (transaction) => {
      const schema = await transaction.collectionSchema.create({
        data: {
          collectionId: collection.id,
          schema: collection.legacySchema,
        },
        select: { id: true },
      });

      await transaction.collection.update({
        where: { id: collection.id },
        data: { schemaId: schema.id },
      });
    });
  }

  console.info(`Backfilled ${collectionsToBackfill.length} collection schema(s).`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
