-- Nilai enum baru harus selesai disimpan dulu sebelum bisa dipakai di migrasi berikutnya.
ALTER TYPE "Role" ADD VALUE 'ADMIN_IT' BEFORE 'KETUA';
ALTER TYPE "RequestStatus" ADD VALUE 'PERLU_PERBAIKAN' BEFORE 'DIPROSES';
