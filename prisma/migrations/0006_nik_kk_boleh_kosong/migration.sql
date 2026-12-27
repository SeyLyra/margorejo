-- Data dari RT belum memuat NIK dan No. KK, dan sebagian tanpa tanggal lahir.
ALTER TABLE "Household" ALTER COLUMN "noKK" DROP NOT NULL;
ALTER TABLE "Resident" ALTER COLUMN "nik" DROP NOT NULL, ALTER COLUMN "birthDate" DROP NOT NULL;
