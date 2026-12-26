# Portal RT 004 / RW 005 Margorejo

Website warga dan dashboard pengurus RT. Dibuat dengan Next.js, Prisma, PostgreSQL (Supabase), dan Tailwind CSS.

## 1. Database di Supabase

1. Buat project di https://supabase.com dan simpan password database-nya (pakai huruf dan angka saja supaya mudah).
2. Klik tombol **Connect** di bagian atas, lalu salin alamat **Transaction pooler** (port 6543). Ganti `[YOUR-PASSWORD]` dengan password database.

Website ini memakai project di region Irlandia (`eu-west-1`), jadi `vercel.json` memakai region `dub1` supaya dekat dengan database. Kalau database pindah region, ganti juga isi `vercel.json` (Singapore: `sin1`).

## 2. Online-kan di Vercel

Hubungkan repository GitHub ini ke Vercel, lalu isi di **Settings > Environment Variables** (pilih Production):

| Nama | Isi |
| --- | --- |
| `DATABASE_URL` | Alamat Transaction pooler dari langkah 1 |
| `ADMIN_PASSWORD` | Password untuk login pertama, minimal 8 karakter |

Setiap deploy production membuat atau memperbarui tabel secara otomatis. Data contoh dan akun `ketua` hanya dibuat kalau database masih kosong. Setelah login pertama, ganti password di menu Pengaturan dan hapus `ADMIN_PASSWORD` dari Vercel.

## 3. Menjalankan di komputer (tidak wajib)

Perlu [Node.js](https://nodejs.org) versi 22 atau lebih baru. Salin `.env.example`, beri nama `.env`, lalu isi `DATABASE_URL`.

```bash
npm install
```

```bash
npm run dev
```

Buka http://localhost:3000. Halaman pengurus ada di http://localhost:3000/login. Kalau database-nya masih kosong, jalankan `npm run setup` dulu.

## Hak akses

| Akun | Bisa apa |
| --- | --- |
| Ketua RT | Semua, termasuk menyetujui data dan mengatur akun |
| Sekretaris | Data warga, informasi, kegiatan, galeri, pengurus, pelayanan |
| Bendahara | Keuangan |

Informasi, kegiatan, dan transaksi dari Sekretaris atau Bendahara baru tampil atau dihitung setelah disetujui Ketua RT.

## Fitur tambahan

- **Impor Excel:** Data Kependudukan > Impor Excel. Unduh contoh file, isi, lalu unggah. Kalau ada baris yang salah, tidak ada data yang disimpan.
- **Iuran warga:** Keuangan > Iuran Warga. Tandai KK yang sudah bayar, lalu klik "Setor ke Kas" untuk memasukkan totalnya ke kas sebagai satu transaksi.
- **Surat PDF:** Pelayanan > Surat. Kop surat dan kode nomor diatur di Pengaturan. Cocokkan dulu susunan kalimatnya dengan format surat dari desa.
- **Lupa password:** Ketua RT bisa klik "Reset Password" di Pengaturan. Kalau Ketua RT sendiri yang lupa: `npm run reset-password -- ketua`.
- **Banner:** foto diatur di Galeri ("Jadikan banner"), paling banyak 12.

## Pemberitahuan permohonan baru

Isi tujuan (email atau WhatsApp) di Pengaturan, lalu pasang kuncinya di Vercel (Settings > Environment Variables) dan deploy lagi.

| Nama | Isi |
| --- | --- |
| `SMTP_HOST` | Untuk Gmail: `smtp.gmail.com` |
| `SMTP_PORT` | `465` |
| `SMTP_USER` | Alamat Gmail pengirim |
| `SMTP_PASS` | App Password Gmail (bukan password biasa), dari https://myaccount.google.com/apppasswords |
| `FONNTE_TOKEN` | Khusus WhatsApp: token dari https://fonnte.com (layanan pihak ketiga) |

Pesannya hanya berisi jenis layanan, tanpa nama atau nomor warga. Setelah dipasang, klik "Kirim Pemberitahuan Tes" di Pengaturan.

## Mengganti data contoh

Semua warga, NIK, dan No. KK di awal adalah **contoh** (diawali `0000`). Untuk mulai dengan data asli:

1. Hapus semua warga dan KK contoh dengan `npm run hapus-contoh`. Informasi, kegiatan, dan transaksi contoh bisa dihapus lewat dashboard.
2. Ganti foto di menu Galeri. Foto bawaan dipotong dari gambar desain, jadi kurang tajam.
3. Isi WhatsApp, email, dan media sosial di menu Pengaturan. Ikonnya muncul setelah diisi.

## Keamanan dan cadangan

- Semua data, foto, dan dokumen ada di database Supabase. Cadangkan secara rutin, misalnya dengan `pg_dump`.
- File `.env` berisi password. Jangan dibagikan atau diunggah ke GitHub.
- Supabase bisa membuka tabel lewat "Data API". Semua tabel di sini sudah dikunci (RLS). Kalau menambah tabel baru, aktifkan juga RLS-nya. Karena website ini tidak memakai Data API, fitur itu boleh dimatikan di Supabase.

## Isi folder

- `prisma/schema.prisma` dan `prisma/migrations`: struktur database
- `src/app/(public)`: halaman warga
- `src/app/admin`: dashboard pengurus
- `src/actions`: proses simpan, hapus, dan persetujuan
- `src/lib/auth.ts`: login dan hak akses

Logo Kabupaten Sukoharjo diambil dari situs resmi https://sukoharjokab.go.id.
