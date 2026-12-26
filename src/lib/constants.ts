export const ROLE_LABEL = { KETUA: "Ketua RT", SEKRETARIS: "Sekretaris", BENDAHARA: "Bendahara" } as const;
export type RoleName = keyof typeof ROLE_LABEL;

export const PERMISSIONS = {
  content: ["KETUA", "SEKRETARIS"], // informasi, kegiatan, galeri, pengurus, pelayanan
  residents: ["KETUA", "SEKRETARIS"],
  finance: ["KETUA", "BENDAHARA"],
  approve: ["KETUA"],
  settings: ["KETUA"],
} satisfies Record<string, RoleName[]>;
export type Permission = keyof typeof PERMISSIONS;
export const can = (role: RoleName, p: Permission) => (PERMISSIONS[p] as RoleName[]).includes(role);

export const POST_LABEL = { PENGUMUMAN: "Pengumuman", INFORMASI: "Informasi", KEGIATAN: "Kegiatan" } as const;
export const STATUS_LABEL = { PENDING: "Menunggu", APPROVED: "Disetujui", REJECTED: "Ditolak" } as const;
export const REQUEST_LABEL = { BARU: "Baru", DIPROSES: "Diproses", SELESAI: "Selesai", DITOLAK: "Ditolak" } as const;
export const TX_LABEL = { MASUK: "Pemasukan", KELUAR: "Pengeluaran" } as const;
export const GENDER_LABEL = { L: "Laki-laki", P: "Perempuan" } as const;
export const RELATIONS = ["Kepala Keluarga", "Istri", "Suami", "Anak", "Orang Tua", "Famili Lain"];

export const SERVICES = [
  "Surat Pengantar RT",
  "Surat Keterangan Domisili",
  "Pengantar KTP / KK",
  "Pengantar Surat Keterangan Usaha",
  "Pengantar Nikah",
  "Laporan Warga Baru / Pindah",
  "Lainnya",
];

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
  letterHead: "RUKUN TETANGGA 004 / RUKUN WARGA 005\nDUKUH MARGOREJO DESA JATINGARANG\nKECAMATAN WERU KABUPATEN SUKOHARJO",
  letterCode: "RT.004/RW.005",
  letterPlace: "Margorejo",
};
export type Settings = typeof DEFAULT_SETTINGS;
