# Portal RT 004 / RW 005 Margorejo

Website warga dan dashboard Admin IT. Dibuat dengan Next.js, Prisma, PostgreSQL (Supabase), Vercel Blob, dan Tailwind CSS.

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
| `BLOB_READ_WRITE_TOKEN` | Terisi otomatis setelah Blob store (akses Private) dihubungkan di menu Storage |

Setiap deploy production membuat atau memperbarui tabel secara otomatis. Data contoh dan akun `ketua` hanya dibuat kalau database masih kosong. Setelah login pertama, isi NIK dan ganti password di menu Pengaturan, lalu hapus `ADMIN_PASSWORD` dari Vercel.

## 3. Menjalankan di komputer (tidak wajib)

Perlu [Node.js](https://nodejs.org) versi 22 atau lebih baru. Salin `.env.example`, beri nama `.env`, lalu isi `DATABASE_URL`.

```bash
npm install
```

```bash
npm run dev
```

Buka http://localhost:3000. Halaman login ada di http://localhost:3000/login. Kalau database-nya masih kosong, jalankan `npm run setup` dulu.

## Hak akses

Hanya **Admin IT** yang bisa masuk ke dashboard, paling banyak 3 akun aktif. Login memakai NIK dan password. Transaksi yang dicatat Admin IT langsung masuk hitungan kas.

## Alur pelayanan surat

1. Warga mengisi formulir di halaman Pelayanan. Nama dan NIK harus cocok dengan Data Kependudukan.
2. Warga mendapat kode pelacakan, misalnya `SR-2026-000001`.
3. Admin IT memeriksa permohonan. Saat status diubah ke **Selesai**, nomor surat dan PDF dibuat otomatis, satu kali saja.
4. Warga mengecek status dengan kode dan NIK, lalu membuka PDF. Tautan PDF berlaku 5 menit.

Permohonan lama tanpa NIK dibuatkan suratnya lewat tombol "Buat Surat". Kop surat dan kode nomor diatur di Pengaturan. Cocokkan dulu susunan kalimatnya dengan format surat dari desa.

## Fitur lain

- **Data warga:** warga yang pindah atau meninggal diarsipkan, dan bisa dipulihkan. Hapus permanen hanya dari Arsip.
- **Impor Excel:** Data Kependudukan > Impor Excel. Unduh contoh file, isi, lalu unggah. Kalau ada baris yang salah, tidak ada data yang disimpan.
- **Saldo awal:** Keuangan dan Kas. Hanya bisa diisi satu kali. Hapus dulu transaksi contoh.
- **Iuran warga:** Keuangan > Iuran Warga. Tandai KK yang sudah bayar, lalu klik "Setor ke Kas" untuk memasukkan totalnya ke kas sebagai satu transaksi.
- **Dokumentasi dan Arsip:** hanya Foto Kegiatan berstatus Terbit yang bisa dibuat Publik. File lain selalu internal. Foto banner Beranda juga diatur di sini, paling banyak 12.
- **Susunan Kepengurusan:** data internal, tidak tampil untuk warga. Nama Ketua RT yang aktif dipakai sebagai penanda tangan surat.
- **Lupa password:** Admin IT lain bisa klik "Reset Password" di Pengaturan. Kalau tidak ada yang bisa masuk: `npm run reset-password -- NIK_ANDA`.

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

1. Klik "Hapus Data Contoh" di Data Kependudukan (atau `npm run hapus-contoh`). Informasi, kegiatan, dan transaksi contoh dihapus dari menunya masing-masing.
2. Ganti foto di Dokumentasi dan Arsip. Foto bawaan dipotong dari gambar desain, jadi kurang tajam.
3. Isi WhatsApp, email, dan media sosial di menu Pengaturan. Ikonnya muncul setelah diisi.

## Keamanan dan cadangan

- Data ada di database Supabase. Foto dan dokumen baru ada di Vercel Blob (tertutup, hanya dibuka lewat website).
- Paket gratis Vercel memberi 1 GB untuk Blob. Kalau batasnya terlewati, file tidak bisa dibuka sampai 30 hari.
- Tanpa `BLOB_READ_WRITE_TOKEN`, misalnya di komputer sendiri, file disimpan di database dengan batas 4 MB.
- File `.env` berisi password. Jangan dibagikan atau diunggah ke GitHub.
- Supabase bisa membuka tabel lewat "Data API". Semua tabel di sini sudah dikunci (RLS). Kalau menambah tabel baru, aktifkan juga RLS-nya. Karena website ini tidak memakai Data API, fitur itu boleh dimatikan di Supabase.

## Cadangan dan pindah server

Di Pengaturan > Cadangan Data, klik "Unduh Cadangan" sebulan sekali. ZIP-nya berisi semua data, foto, dan dokumen, tanpa password. Simpan di dua tempat yang aman, karena isinya NIK dan data pribadi warga.

Untuk memulihkan atau pindah ke server lain:

1. Buat database PostgreSQL baru yang kosong, lalu isi `DATABASE_URL` di `.env`.
2. `npm install`, lalu `npx prisma migrate deploy` (jangan `npm run setup`, karena itu mengisi data contoh).
3. `npm run restore -- cadangan-rt-2026-12-28.zip`. Perintah ini menolak database yang sudah berisi data.
4. Jalankan perintah `reset-password` yang muncul di akhir untuk mendapat password baru.
5. Jalankan website di server baru: `npm run build`, lalu `npm start`.

Kalau `BLOB_READ_WRITE_TOKEN` diisi, file masuk ke Vercel Blob. Tanpa itu, file masuk ke database, jadi website bisa berjalan di luar Vercel.

## Isi folder

- `prisma/schema.prisma` dan `prisma/migrations`: struktur database
- `src/app/(public)`: halaman warga
- `src/app/admin`: dashboard Admin IT
- `src/actions`: proses simpan, hapus, dan permohonan
- `src/lib/auth.ts`: login

Logo Kabupaten Sukoharjo diambil dari situs resmi https://sukoharjokab.go.id.
