import Link from "next/link";
import { CaretDownIcon, HouseIcon, UserIcon } from "@phosphor-icons/react/ssr";
import { logout } from "@/actions/auth";
import { AdminNav } from "@/components/admin-nav";
import { requireUser } from "@/lib/auth";
import { getSettings, logoUrl } from "@/lib/data";
import { db } from "@/lib/db";
import { fmtYear } from "@/lib/format";

export const metadata = { title: "Dashboard Admin IT", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [s, pending, requests] = await Promise.all([
    getSettings(),
    db.transaction.count({ where: { status: "PENDING" } }),
    db.serviceRequest.count({ where: { status: "BARU" } }),
  ]);
  return (
    <div className="flex min-h-screen flex-col bg-[#f4f8ff]">
      <header className="flex items-center justify-between gap-3 bg-white px-4 py-3 shadow-sm sm:px-8 print:hidden">
        <Link href="/" className="flex items-center gap-3 sm:gap-5">
          <img src={logoUrl(s)} alt="Logo" className="h-14 w-auto sm:h-18" />
          <span><span className="block text-base leading-tight font-bold sm:text-2xl">{s.siteName}</span><span className="block text-sm">Dashboard Admin IT</span></span>
        </Link>
        <details className="relative">
          <summary className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-[#c5d9f3] text-navy"><UserIcon size={28} weight="fill" /></span>
            <span className="hidden sm:block"><strong className="block text-sm">{user.name}</strong><span className="flex items-center gap-1 text-sm">Admin IT <CaretDownIcon size={12} /></span></span>
          </summary>
          <div className="card absolute right-0 z-40 mt-2 w-44 py-1 text-sm">
            <Link href="/admin/pengaturan" className="block px-4 py-2 hover:bg-[#eaf1fd]">Pengaturan Akun</Link>
            <form action={logout}><button className="w-full px-4 py-2 text-left hover:bg-[#eaf1fd]">Logout</button></form>
          </div>
        </details>
      </header>
      <div className="flex flex-1 flex-col lg:flex-row">
        <AdminNav badges={{ "/admin/keuangan": pending, "/admin/pelayanan": requests }} />
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          {user.mustChange && <p className="mb-4 rounded-lg bg-[#ffecc9] px-4 py-2.5 text-sm print:hidden">Password Anda dibuatkan oleh Admin IT lain. <Link href="/admin/pengaturan" className="font-semibold underline">Ganti dengan password sendiri</Link>.</p>}
          {children}
        </main>
      </div>
      <footer className="border-t-4 border-sun bg-navy text-white print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3"><HouseIcon size={28} weight="fill" /><div><strong className="text-sm">{s.siteName}</strong><p className="text-xs">{s.address}</p></div></div>
          <p className="flex items-center gap-2 text-sm"><span className="size-3 rounded-full bg-[#1ee04c]" /> Sistem Online <span className="ml-3 border-l border-white/40 pl-4">© {fmtYear(new Date())}</span></p>
        </div>
      </footer>
    </div>
  );
}
