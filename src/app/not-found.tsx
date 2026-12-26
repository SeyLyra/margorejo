import Link from "next/link";
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-content-center gap-4 p-6 text-center">
      <h1 className="text-2xl font-bold">Halaman tidak ditemukan</h1>
      <p>Mungkin sudah dihapus atau alamatnya salah.</p>
      <Link href="/" className="btn justify-self-center">Kembali ke Beranda</Link>
    </main>
  );
}
