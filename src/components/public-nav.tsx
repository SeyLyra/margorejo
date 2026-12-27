"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { HouseIcon, ListIcon, MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";

const LINKS = [["/profil", "Profil RT"], ["/data-warga", "Data Warga"], ["/informasi", "Informasi & Kegiatan"], ["/galeri", "Galeri"], ["/pelayanan", "Pelayanan"], ["/kontak", "Kontak"]];

export function PublicNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const item = (on: boolean) => `flex items-center gap-2 px-4 py-3 text-sm font-medium transition hover:bg-white/10 ${on ? "bg-brand" : ""}`;
  const close = () => setOpen(false);
  return (
    <nav aria-label="Menu utama" className="relative z-30 bg-navy text-white">
      <div className="flex items-center justify-between lg:hidden">
        <button type="button" className={item(false)} aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <XIcon size={20} /> : <ListIcon size={20} />} Menu
        </button>
        <Link href="/cari" aria-label="Cari" className="p-3"><MagnifyingGlassIcon size={20} weight="bold" /></Link>
      </div>
      <div className={`${open ? "block" : "hidden"} pb-2 lg:flex lg:justify-between lg:px-3 lg:pb-0`}>
        <Link href="/" onClick={close} className={item(path === "/")}><HouseIcon size={20} weight="fill" /> Beranda</Link>
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} onClick={close} className={item(path.startsWith(href) || (href === "/informasi" && path.startsWith("/kegiatan")))}>{label}</Link>
        ))}
        <Link href="/cari" aria-label="Cari" className="hidden p-3 hover:bg-white/10 lg:block"><MagnifyingGlassIcon size={20} weight="bold" /></Link>
      </div>
    </nav>
  );
}
