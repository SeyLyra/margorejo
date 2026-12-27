import Link from "next/link";
import { AdminHead, GroupTable } from "@/components/admin-ui";
import { PrintButton } from "@/components/form";
import { Badge, Empty } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { PUBLISH_LABEL, TX_LABEL } from "@/lib/constants";
import { getBalance, getPopulation, getSettings, GROUPS } from "@/lib/data";
import { db } from "@/lib/db";
import { fmtDate, fmtShort, rupiah } from "@/lib/format";

const Figures = ({ items }: { items: [string, string | number][] }) => (
  <dl className="card mb-4 grid grid-cols-2 gap-x-6 gap-y-3 p-4 sm:grid-cols-3 xl:grid-cols-5">
    {items.map(([l, v]) => <div key={l}><dt className="text-sm text-soft">{l}</dt><dd className="text-xl font-bold">{v}</dd></div>)}
  </dl>
);

export default async function Page() {
  await requireUser();
  const [s, pop, cash, txs, postStatus, eventStatus, posts, events] = await Promise.all([
    getSettings(), getPopulation(), getBalance(),
    db.transaction.findMany({ where: { status: "APPROVED" }, orderBy: [{ date: "desc" }, { id: "desc" }], take: 10 }),
    db.post.groupBy({ by: ["status"], _count: true }),
    db.event.groupBy({ by: ["status"], _count: true }),
    db.post.findMany({ orderBy: [{ date: "desc" }, { id: "desc" }], take: 5 }),
    db.event.findMany({ orderBy: { startsAt: "desc" }, take: 5 }),
  ]);
  const latest = [
    ...posts.map((p) => ({ key: `p${p.id}`, date: p.date, title: p.title, kind: "Informasi", status: p.status })),
    ...events.map((e) => ({ key: `e${e.id}`, date: e.startsAt, title: e.title, kind: "Kegiatan", status: e.status })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 5);
  const count = (rows: { status: string; _count: number }[], status: string) => rows.find((r) => r.status === status)?._count ?? 0;
  return (
    <>
      <AdminHead title="Laporan dan Rekapitulasi" intro={`${s.siteName} · ${fmtDate(new Date())}`}>
        <Link className="btn-light print:hidden" href="/admin/keuangan/laporan">Laporan Kas Bulanan</Link><PrintButton />
      </AdminHead>

      <h2 className="mb-2 text-lg font-bold">Kependudukan</h2>
      <Figures items={[["Jumlah KK", pop.households], ["Jumlah warga", pop.total], ["Laki-laki", pop.male], ["Perempuan", pop.female], ...GROUPS.map((g, i): [string, number] => [g, pop.groups[i]])]} />
      <div className="mb-8 grid gap-4 xl:grid-cols-2">
        <GroupTable title="Per Kelompok Usia" first="Usia" rows={pop.ages} />
        <GroupTable title="Per Pendidikan" first="Pendidikan" rows={pop.educations} />
      </div>

      <h2 className="mb-2 text-lg font-bold">Keuangan</h2>
      <Figures items={[["Saldo awal", cash.opening ? rupiah(cash.opening.amount) : "Belum diisi"], ["Pemasukan", rupiah(cash.income)], ["Pengeluaran", rupiah(cash.expense)], ["Saldo kas", rupiah(cash.balance)], ["Transaksi menunggu", cash.pending]]} />
      <section className="card mb-8 overflow-x-auto p-4">
        <h3 className="mb-3 font-bold">10 Transaksi Terakhir</h3>
        <table className="table">
          <thead><tr><th>Tanggal</th><th>Jenis</th><th>Kategori</th><th>Keterangan</th><th className="text-right">Nominal</th></tr></thead>
          <tbody>{txs.map((t) => <tr key={t.id}><td>{fmtShort(t.date)}</td><td>{TX_LABEL[t.type]}</td><td>{t.category}</td><td>{t.description}</td><td className="text-right">{rupiah(t.amount)}</td></tr>)}</tbody>
        </table>
        {txs.length === 0 && <Empty>Belum ada transaksi.</Empty>}
      </section>

      <h2 className="mb-2 text-lg font-bold">Informasi dan Kegiatan</h2>
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <section className="card overflow-x-auto p-4">
          <h3 className="mb-3 font-bold">Jumlah per Status</h3>
          <table className="table">
            <thead><tr><th>Status</th><th className="text-right">Informasi</th><th className="text-right">Kegiatan</th></tr></thead>
            <tbody>{Object.entries(PUBLISH_LABEL).map(([v, l]) => <tr key={v}><td>{l}</td><td className="text-right">{v === "CANCELLED" ? "-" : count(postStatus, v)}</td><td className="text-right">{count(eventStatus, v)}</td></tr>)}</tbody>
          </table>
        </section>
        <section className="card overflow-x-auto p-4">
          <h3 className="mb-3 font-bold">5 Terbaru</h3>
          <table className="table">
            <thead><tr><th>Tanggal</th><th>Jenis</th><th>Judul</th><th>Status</th></tr></thead>
            <tbody>{latest.map((r) => <tr key={r.key}><td>{fmtShort(r.date)}</td><td>{r.kind}</td><td>{r.title}</td><td><Badge value={r.status} /></td></tr>)}</tbody>
          </table>
          {latest.length === 0 && <Empty>Belum ada data.</Empty>}
        </section>
      </div>
    </>
  );
}
