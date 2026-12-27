-- Hanya Admin IT yang boleh masuk ke dashboard. Akun Ketua yang sudah ada menjadi Admin IT.
UPDATE "User" SET "role" = 'ADMIN_IT' WHERE "role" = 'KETUA';

-- Status terbit untuk informasi dan kegiatan, tanpa kehilangan status lama
CREATE TYPE "PublishStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED', 'ARCHIVED');
ALTER TABLE "Post" ALTER COLUMN "status" DROP DEFAULT,
  ALTER COLUMN "status" TYPE "PublishStatus" USING (CASE "status"::text WHEN 'APPROVED' THEN 'PUBLISHED' WHEN 'REJECTED' THEN 'ARCHIVED' ELSE 'DRAFT' END)::"PublishStatus",
  ALTER COLUMN "status" SET DEFAULT 'DRAFT';
ALTER TABLE "Event" ADD COLUMN "endsAt" TIMESTAMP(3),
  ALTER COLUMN "status" DROP DEFAULT,
  ALTER COLUMN "status" TYPE "PublishStatus" USING (CASE "status"::text WHEN 'APPROVED' THEN 'PUBLISHED' WHEN 'REJECTED' THEN 'ARCHIVED' ELSE 'DRAFT' END)::"PublishStatus",
  ALTER COLUMN "status" SET DEFAULT 'DRAFT';

-- File besar disimpan di Vercel Blob
ALTER TABLE "FileAsset" ADD COLUMN "blobPath" TEXT, ALTER COLUMN "data" DROP NOT NULL;
CREATE UNIQUE INDEX "FileAsset_blobPath_key" ON "FileAsset"("blobPath");

-- Foto dan dokumen menjadi satu arsip. Hanya Foto Kegiatan yang boleh untuk umum.
ALTER TABLE "Document" ADD COLUMN "category" TEXT, ADD COLUMN "description" TEXT,
  ADD COLUMN "isHero" BOOLEAN NOT NULL DEFAULT false, ADD COLUMN "status" "PublishStatus" NOT NULL DEFAULT 'DRAFT';
UPDATE "FileAsset" SET "isPublic" = false WHERE "id" IN (SELECT "fileId" FROM "Document");
UPDATE "Document" SET "category" = 'Lainnya', "status" = 'PUBLISHED', "isPublic" = false;
ALTER TABLE "Document" ALTER COLUMN "category" SET NOT NULL;
INSERT INTO "Document" ("title", "category", "fileId", "isPublic", "status", "isHero", "createdAt")
  SELECT "title", 'Foto Kegiatan', "fileId", true, 'PUBLISHED', "isHero", "createdAt" FROM "Photo" ORDER BY "id";
DROP TABLE "Photo";
CREATE INDEX "Document_status_isPublic_idx" ON "Document"("status", "isPublic");

ALTER TABLE "Household" ADD COLUMN "well" BOOLEAN, ADD COLUMN "bathroom" BOOLEAN, ADD COLUMN "toilet" BOOLEAN;
ALTER TABLE "Resident" ADD COLUMN "newcomer" BOOLEAN NOT NULL DEFAULT false, ADD COLUMN "memberNo" INTEGER,
  ADD COLUMN "birthPlace" TEXT, ADD COLUMN "marital" TEXT, ADD COLUMN "education" TEXT,
  ADD COLUMN "income" INTEGER, ADD COLUMN "archivedAt" TIMESTAMP(3);
ALTER TABLE "Official" ADD COLUMN "termStart" TIMESTAMP(3), ADD COLUMN "termEnd" TIMESTAMP(3),
  ADD COLUMN "duties" TEXT, ADD COLUMN "archived" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Transaction" ADD COLUMN "category" TEXT NOT NULL DEFAULT 'Umum';
UPDATE "Transaction" SET "category" = 'Iuran warga' WHERE "description" ILIKE 'iuran%';

CREATE TABLE "OpeningBalance" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "amount" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OpeningBalance_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "OpeningBalance_satu_baris" CHECK ("id" = 1)
);

ALTER TABLE "ServiceRequest" ADD COLUMN "nik" TEXT, ADD COLUMN "residentId" INTEGER,
  ALTER COLUMN "phone" DROP NOT NULL, ALTER COLUMN "address" DROP NOT NULL;
ALTER TABLE "ServiceRequest" ADD CONSTRAINT "ServiceRequest_residentId_fkey" FOREIGN KEY ("residentId") REFERENCES "Resident"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "LetterLink" (
    "id" TEXT NOT NULL,
    "letterId" INTEGER NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LetterLink_pkey" PRIMARY KEY ("id")
);
ALTER TABLE "LetterLink" ADD CONSTRAINT "LetterLink_letterId_fkey" FOREIGN KEY ("letterId") REFERENCES "Letter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "OpeningBalance" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LetterLink" ENABLE ROW LEVEL SECURITY;
