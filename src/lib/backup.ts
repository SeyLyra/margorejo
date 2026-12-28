import type { Prisma } from "@/generated/prisma/client";

/** Isi cadangan, urut dari tabel yang dirujuk tabel lain. Dipakai saat mengunduh dan memulihkan. */
export const BACKUP_TABLES = [
  "User", "Setting", "FileAsset", "Official", "Household", "Resident", "Transaction", "OpeningBalance", "Due",
  "ServiceRequest", "Letter", "Post", "Event", "Document", "ActivityLog",
] as const satisfies readonly Prisma.ModelName[];

/** Hanya berlaku sebentar, jadi tidak dicadangkan. */
type Skipped = "Session" | "LoginAttempt" | "LetterLink";
type Missing = Exclude<Prisma.ModelName, (typeof BACKUP_TABLES)[number] | Skipped>;
/** Gagal dikompilasi kalau ada tabel baru yang belum masuk salah satu daftar di atas. */
export const allTablesListed: [Missing] extends [never] ? true : Missing = true;

export const BACKUP_VERSION = 1;
/** Nama file di dalam ZIP; id di depan supaya tidak ada yang bentrok. */
export const backupPath = (f: { id: string; name: string }) => `berkas/${f.id}-${f.name.replace(/[^\p{L}\p{N}. _-]/gu, "_").replace(/^\.+/, "_")}`;

/** Catatan aktivitas yang menandai cadangan lengkap; dibaca pengingat di dashboard. */
export const BACKUP_DONE = "Mengunduh cadangan data";
export const BACKUP_DAYS = 30;
