import { AdminHead, type Query } from "@/components/admin-ui";
import { PrintButton } from "@/components/form";
import { Empty, one } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { db } from "@/lib/db";
import { fmtMonthYear, fmtShort, fromDateInput, rupiah, toDateInput } from "@/lib/format";

export default async function Page({ searchParams }: { searchParams: Query }) {
  await requireUser();
  const asked = one((await searchParams).bulan);
  const month = /^20\d\d-(0[1-9]|1[0-2])$/.test(asked) ? asked : toDateInput(new Date()).slice(0, 7);
  const [y, m] = month.split("-").map(Number);
  const start = fromDateInput(`${month}-01`);
  const end = fromDateInput(m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`);
  const status = "APPROVED" as const;
  const [s, first, before, rows] = await Promise.all([
    getSettings(),
    db.openingBalance.findUnique({ where: { id: 1 } }),
    db.transaction.groupBy({ by: ["type"], where: { status, date: { lt: start } }, _sum: { amount: true } }),
    db.transaction.findMany({ where: { status, date: { gte: start, lt: end } }, orderBy: [{ date: "asc" }, { id: "asc" }] }),
  ]);
  const opening = before.reduce((n, r) => n + (r.type === "MASUK" ? 1 : -1) * (r._sum.amount ?? 0), first && first.date < start ? first.amount : 0);
  const started = first && first.date >= start && first.date < end ? first : null;
  const sum = (t: string) => rows.filter((r) => r.type === t).reduce((n, r) => n + r.amount, 0);
  const income = sum("MASUK"), expense = sum("KELUAR");
  return (
    <>
      <AdminHead title={`Laporan Kas ${fmtMonthYear(start)}`} intro={s.siteName}><PrintButton /></AdminHead>
      <form className="mb-4 flex gap-2 print:hidden"><input type="month" name="bulan" aria-label="Bulan" defaultValue={month} className="input max-w-48" /><button className="btn-light">Tampilkan</button></form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Tanggal</th><th>Uraian</th><th>Kategori</th><th className="text-right">Pemasukan</th><th className="text-right">Pengeluaran</th></tr></thead>
          <tbody>
            <tr><td /><td className="font-medium">Saldo bulan sebelumnya</td><td /><td className="text-right font-medium" colSpan={2}>{rupiah(opening)}</td></tr>
            {started && <tr><td>{fmtShort(started.date)}</td><td className="font-medium">Saldo awal kas</td><td /><td className="text-right font-medium" colSpan={2}>{rupiah(started.amount)}</td></tr>}
            {rows.map((t) => <tr key={t.id}><td>{fmtShort(t.date)}</td><td>{t.description}</td><td>{t.category}</td><td className="text-right">{t.type === "MASUK" ? rupiah(t.amount) : "-"}</td><td className="text-right">{t.type === "KELUAR" ? rupiah(t.amount) : "-"}</td></tr>)}
            <tr className="font-bold"><td /><td>Total bulan ini</td><td /><td className="text-right">{rupiah(income)}</td><td className="text-right">{rupiah(expense)}</td></tr>
            <tr className="font-bold"><td /><td>Saldo akhir</td><td /><td className="text-right" colSpan={2}>{rupiah(opening + (started?.amount ?? 0) + income - expense)}</td></tr>
          </tbody>
        </table>
        {rows.length === 0 && <Empty>Tidak ada transaksi di bulan ini.</Empty>}
      </div>
    </>
  );
}
