#!/usr/bin/env -S npx tsx

// @ts-nocheck -- references the removed legacy schema field

/**
 * @file Backfills CollectionSchema rows from the legacy Collection.schema field.
 *
 * No longer runnable after the legacy schema column was dropped.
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
