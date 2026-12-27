"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CalendarDotsIcon, ChartBarIcon, ClockCounterClockwiseIcon, FileTextIcon, GearSixIcon, ImagesIcon, ListIcon, SignOutIcon, SquaresFourIcon, UsersIcon, UsersThreeIcon, WalletIcon, XIcon } from "@phosphor-icons/react";
import { logout } from "@/actions/auth";

const LINKS = [
  ["/admin", "Dashboard", SquaresFourIcon],
  ["/admin/kependudukan", "Data Kependudukan", UsersThreeIcon],
  ["/admin/keuangan", "Keuangan dan Kas", WalletIcon],
  ["/admin/informasi", "Informasi dan Kegiatan", CalendarDotsIcon],
  ["/admin/kepengurusan", "Susunan Kepengurusan", UsersIcon],
  ["/admin/dokumentasi", "Dokumentasi dan Arsip", ImagesIcon],
  ["/admin/pelayanan", "Pelayanan Administrasi", FileTextIcon],
  ["/admin/laporan", "Laporan dan Rekapitulasi", ChartBarIcon],
  ["/admin/riwayat", "Riwayat Aktivitas", ClockCounterClockwiseIcon],
  ["/admin/pengaturan", "Pengaturan", GearSixIcon],
] as const;

export function AdminNav({ badges }: { badges: Record<string, number> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <nav aria-label="Menu admin" className="bg-navy-deep text-white lg:w-56 lg:shrink-0 lg:pt-6 print:hidden">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-4 py-3 text-sm font-medium lg:hidden">
        {open ? <XIcon size={20} /> : <ListIcon size={20} />} Menu
      </button>
      <div className={`${open ? "block" : "hidden"} pb-4 lg:sticky lg:top-0 lg:block`}>
        {LINKS.map(([href, label, Icon]) => {
          const active = href === "/admin" ? path === href : path.startsWith(href);
          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 text-sm leading-snug font-medium hover:bg-white/10 ${active ? "bg-brand" : ""}`}>
              <Icon size={26} weight="fill" className="shrink-0" /> <span className="flex-1">{label}</span>
              {badges[href] > 0 && <span className="rounded-full bg-sun px-2 text-xs font-bold text-ink">{badges[href]}</span>}
            </Link>
          );
        })}
        <form action={logout} className="mx-4 mt-3 border-t border-white/30 pt-3">
          <button className="flex w-full items-center gap-3 py-2 text-sm font-medium hover:underline"><SignOutIcon size={26} /> Logout</button>
        </form>
      </div>
    </nav>
  );
}
