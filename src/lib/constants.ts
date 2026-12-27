export const POST_LABEL = { PENGUMUMAN: "Pengumuman", INFORMASI: "Informasi", KEGIATAN: "Kegiatan" } as const;
export const PUBLISH_LABEL = { DRAFT: "Draft", PUBLISHED: "Terbit", CANCELLED: "Dibatalkan", ARCHIVED: "Arsip" } as const;
export const STATUS_LABEL = { PENDING: "Menunggu", APPROVED: "Disetujui", REJECTED: "Ditolak" } as const;
export const REQUEST_LABEL = {
  BARU: "Menunggu Pemeriksaan", PERLU_PERBAIKAN: "Perlu Perbaikan", DIPROSES: "Sedang Diproses", SELESAI: "Selesai", DITOLAK: "Ditolak",
} as const;
export type RequestStatusName = keyof typeof REQUEST_LABEL;
export const TX_LABEL = { MASUK: "Pemasukan", KELUAR: "Pengeluaran" } as const;
export const GENDER_LABEL = { L: "Laki-laki", P: "Perempuan" } as const;
export const RELATIONS = ["Kepala Keluarga", "Istri", "Suami", "Anak", "Orang Tua", "Famili Lain"];
export const MARITAL = ["Belum Kawin", "Kawin", "Cerai Hidup", "Cerai Mati", "Duda/Janda"];
/** Saran isian saja; isian lain tetap boleh. */
export const EDUCATIONS = ["Tidak Sekolah", "Belum Sekolah", "TK/PAUD", "SD", "SMP", "SMA/SMK", "D1–D3", "D4/S1", "S2", "S3"];
export const TX_CATEGORIES = ["Iuran warga", "Donasi", "Kegiatan RT", "Administrasi", "Kebersihan", "Keamanan", "Sosial", "Umum"];

export const PHOTO_CATEGORY = "Foto Kegiatan";
export const DOC_CATEGORIES = [PHOTO_CATEGORY, "Surat / Undangan", "Proposal", "Laporan", "Lainnya"];

/** Urutannya dipakai sebagai urutan tampil bawaan. */
export const POSITIONS = {
  "Pelindung / Penasihat": [1, 2, 3, 4, 5].map((n) => `Pelindung / Penasihat ${n}`),
  "Pimpinan RT": ["Ketua RT", "Wakil Ketua RT"],
  Sekretariat: ["Sekretaris 1", "Sekretaris 2", "Sekretaris 3"],
  Bendahara: ["Bendahara 1", "Bendahara 2", "Bendahara 3"],
  "Seksi-Seksi": [
    "Seksi Keamanan & Ketertiban", "Seksi Kebersihan & Lingkungan", "Seksi Sosial & Keagamaan",
    "Seksi Humas, Informasi & IT", "Seksi Pemuda & Olahraga", "Seksi PKK / Pemberdayaan Keluarga",
  ],
} as const;

/** Jenis pelayanan di formulir warga → judul di surat PDF. */
export const SERVICES: Record<string, string> = {
  "Surat Pengantar": "Surat Pengantar",
  "Surat Keterangan": "Surat Keterangan",
  "Izin Usaha": "Surat Pengantar Izin Usaha",
  "Perubahan Kartu Keluarga": "Surat Pengantar Perubahan Kartu Keluarga",
  "Keterangan Domisili": "Surat Keterangan Domisili",
  Lainnya: "Surat Keterangan",
};

export const MAX_ADMINS = 3;

export const DEFAULT_SETTINGS = {
  siteName: "Portal RT 004 / RW 005 Margorejo",
  shortName: "RT 004/RW 005 Margorejo",
  address: "Dukuh Margorejo – Desa Jatingarang, Kec. Weru, Kab. Sukoharjo",
  tagline: "Guyub Rukun\nMbangun Kampung",
  heroTitle: "Selamat Datang di",
  heroText: "Informasi, Layanan dan Kebersamaan untuk Warga",
  heroSlogan: "Bersama\nKita Lebih Baik",
  profile:
    "RT 004 / RW 005 adalah lingkungan warga di Dukuh Margorejo, Desa Jatingarang, Kecamatan Weru, Kabupaten Sukoharjo.\n\nPortal ini dibuat supaya warga mudah mendapat informasi, mengikuti kegiatan, dan mengurus layanan administrasi RT.",
  serviceHours: "",
  whatsapp: "",
  facebook: "",
  youtube: "",
  email: "",
  logoId: "",
  duesAmount: "",
  notifyEmail: "",
  notifyWhatsapp: "",
  letterHead: "DUKUH MARGOREJO RT 004 / RW 005\nDESA JATINGARANG, KECAMATAN WERU, KABUPATEN SUKOHARJO",
  letterCode: "RT.004/RW.005",
  letterPlace: "Margorejo",
};
export type Settings = typeof DEFAULT_SETTINGS;
