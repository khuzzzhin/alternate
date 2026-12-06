/*
  Warnings:

  - A unique constraint covering the columns `[schemaId]` on the table `Collection` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Collection" ADD COLUMN     "schemaId" UUID;

-- CreateTable
CREATE TABLE "CollectionSchema" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "collectionId" UUID NOT NULL,
    "schema" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CollectionSchema_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CollectionSchema_collectionId_idx" ON "CollectionSchema"("collectionId");

-- CreateIndex
CREATE UNIQUE INDEX "Collection_schemaId_key" ON "Collection"("schemaId");

-- AddForeignKey
ALTER TABLE "Collection" ADD CONSTRAINT "Collection_schemaId_fkey" FOREIGN KEY ("schemaId") REFERENCES "CollectionSchema"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CollectionSchema" ADD CONSTRAINT "CollectionSchema_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE CASCADE ON UPDATE CASCADE;
