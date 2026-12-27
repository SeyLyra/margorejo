-- Susunan pengurus hanya untuk Admin IT, jadi fotonya juga tidak untuk umum.
UPDATE "FileAsset" SET "isPublic" = false WHERE "id" IN (SELECT "photoId" FROM "Official" WHERE "photoId" IS NOT NULL);
