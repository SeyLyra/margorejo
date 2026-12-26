import Link from "next/link";
import { CalendarDotsIcon, CalendarPlusIcon, ChartBarIcon, FileTextIcon, GearSixIcon, HouseIcon, MegaphoneIcon, UsersIcon, UsersThreeIcon, WalletIcon } from "@phosphor-icons/react/ssr";
import { PopulationChart } from "@/components/population-chart";
import { Badge, Empty, SeeAll, Stat } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getBalance, getPopulation, upcomingWhere } from "@/lib/data";
import { db } from "@/lib/db";
import { fmtDate, fmtDay, fmtShort, fmtTime, rupiah } from "@/lib/format";

const QUICK = [
  ["/admin/informasi?baru=1", "Tambah Informasi", MegaphoneIcon, "bg-[#d8e9ff] text-[#0b57e0]"],
  ["/admin/informasi?tab=kegiatan&baru=1", "Tambah Kegiatan", CalendarPlusIcon, "bg-[#dcf6de] text-[#12852c]"],
  ["/admin/kependudukan", "Lihat Data Warga", UsersIcon, "bg-[#ecdfff] text-[#7a1fd0]"],
  ["/admin/keuangan/laporan", "Laporan Keuangan", ChartBarIcon, "bg-[#dcf6de] text-[#12852c]"],
  ["/admin/galeri?tab=dokumen", "Unggah Dokumen", FileTextIcon, "bg-[#ffecc9] text-[#e87a00]"],
  ["/admin/pengaturan", "Pengaturan Akun", GearSixIcon, "bg-[#d8e9ff] text-[#0b57e0]"],
] as const;

export default async function Dashboard() {
  await requireUser();
  const [pop, cash, active, posts, txs] = await Promise.all([
    getPopulation(),
    getBalance(),
    db.event.count({ where: upcomingWhere() }),
    db.post.findMany({ where: { status: "APPROVED" }, orderBy: [{ date: "desc" }, { id: "desc" }], take: 3 }),
    db.transaction.findMany({ where: { status: "APPROVED" }, orderBy: [{ date: "desc" }, { id: "desc" }], take: 3 }),
  ]);
  const sum = (t: string) => txs.filter((x) => x.type === t).reduce((n, x) => n + x.amount, 0);
  const now = new Date();
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-[#d8e9ff] p-2 text-brand"><HouseIcon size={42} weight="fill" /></span>
          <div><h1 className="text-2xl font-bold">Dashboard</h1><p className="text-sm">Ringkasan informasi dan aktivitas RT</p></div>
        </div>
        <div className="flex items-center gap-4 rounded-xl bg-[#d8e9ff] px-4 py-2.5 text-sm">
          <CalendarDotsIcon size={34} weight="fill" className="text-navy" />
          <p>Tanggal Hari Ini<strong className="block">{fmtDate(now)}</strong>{fmtDay(now)}, {fmtTime(now)}</p>
        </div>
      </div>
      <section aria-label="Ringkasan" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat stacked tone="blue" icon={<UsersThreeIcon size={48} weight="fill" />} value={String(pop.households)} label="Jumlah KK" />
        <Stat stacked tone="green" icon={<UsersThreeIcon size={48} weight="fill" />} value={String(pop.total)} label="Jumlah Warga" />
        <Stat stacked tone="orange" icon={<WalletIcon size={48} weight="fill" />} value={rupiah(cash.balance)} label="Saldo Kas" />
        <Stat stacked tone="purple" icon={<CalendarDotsIcon size={48} weight="fill" />} value={String(active)} label="Kegiatan Aktif" />
      </section>
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="card p-4"><PopulationChart male={pop.male} female={pop.female} ages={pop.ages} /></section>
        <section className="card p-4">
          <div className="flex items-center justify-between gap-2"><h2 className="font-bold">Informasi & Kegiatan Terbaru</h2><SeeAll href="/admin/informasi" /></div>
          {posts.length === 0 && <Empty>Belum ada informasi.</Empty>}
          <ul className="mt-2 divide-y divide-line">
            {posts.map((p) => (
              <li key={p.id} className="py-3">
                <div className="flex justify-between"><Badge value={p.type} /><span className="text-xs">{fmtShort(p.date)}</span></div>
                <p className="mt-1 text-sm font-medium">{p.title}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <section className="card min-w-0 p-4">
          <div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-bold">Transaksi Keuangan Terakhir</h2><SeeAll href="/admin/keuangan" /></div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Tanggal</th><th>Uraian</th><th className="text-right">Pemasukan</th><th className="text-right">Pengeluaran</th></tr></thead>
              <tbody>
                {txs.map((t) => (
                  <tr key={t.id}><td>{fmtShort(t.date)}</td><td>{t.description}</td>
                    <td className="text-right">{t.type === "MASUK" ? rupiah(t.amount) : "-"}</td><td className="text-right">{t.type === "KELUAR" ? rupiah(t.amount) : "-"}</td></tr>
                ))}
                <tr className="font-bold"><td colSpan={2}>Total</td><td className="text-right text-green-800">{rupiah(sum("MASUK"))}</td><td className="text-right text-red-700">{rupiah(sum("KELUAR"))}</td></tr>
              </tbody>
            </table>
          </div>
        </section>
        <section className="card p-4">
          <h2 className="mb-3 font-bold">Menu Cepat</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {QUICK.map(([href, label, Icon, color]) => (
              <Link key={href} href={href} className={`grid justify-items-center gap-1.5 rounded-xl px-1 py-3 text-center text-xs font-medium transition hover:brightness-95 ${color}`}>
                <Icon size={32} weight="fill" /><span className="text-ink">{label}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
