/*
  Warnings:

  - A unique constraint covering the columns `[resourceId,name]` on the table `ResourceRelation` will be added. If there are existing duplicate values, this will fail.
  - Made the column `resourceId` on table `ResourceRelation` required. This step will fail if there are existing NULL values in that column.
  - Made the column `targetResourceId` on table `ResourceRelation` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "ResourceRelation" DROP CONSTRAINT "ResourceRelation_resourceId_fkey";

-- DropForeignKey
ALTER TABLE "ResourceRelation" DROP CONSTRAINT "ResourceRelation_targetResourceId_fkey";

-- DropIndex
DROP INDEX "ResourceRelation_resourceId_targetResourceId_key";

-- AlterTable
ALTER TABLE "ResourceRelation" ALTER COLUMN "resourceId" SET NOT NULL,
ALTER COLUMN "targetResourceId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "ResourceRelation_targetResourceId_idx" ON "ResourceRelation"("targetResourceId");

-- CreateIndex
CREATE UNIQUE INDEX "ResourceRelation_resourceId_name_key" ON "ResourceRelation"("resourceId", "name");

-- AddForeignKey
ALTER TABLE "ResourceRelation" ADD CONSTRAINT "ResourceRelation_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceRelation" ADD CONSTRAINT "ResourceRelation_targetResourceId_fkey" FOREIGN KEY ("targetResourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
