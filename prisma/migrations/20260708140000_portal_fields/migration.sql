-- AlterTable
ALTER TABLE "notes" ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "notes" ADD COLUMN "publishedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "bookmarks" ADD COLUMN "published" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "site_config" (
    "id" SERIAL NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notes_published_idx" ON "notes"("published");

-- CreateIndex
CREATE UNIQUE INDEX "site_config_key_key" ON "site_config"("key");
