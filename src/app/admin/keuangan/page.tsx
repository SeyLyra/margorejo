import Link from "next/link";
import { deleteTransaction, saveTransaction } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, Tabs, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Badge, Empty, Field, one, pageNo, Pager } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can, TX_LABEL } from "@/lib/constants";
import { getBalance } from "@/lib/data";
import { db } from "@/lib/db";
import { fmtShort, rupiah, toDateInput } from "@/lib/format";

const SIZE = 25;
export default async function Page({ searchParams }: { searchParams: Query }) {
  const user = await requireUser();
  const q = await searchParams;
  const canEdit = can(user.role, "finance");
  const page = pageNo(q.hal);
  const editId = Number(one(q.edit)) || 0;
  const showForm = canEdit && (one(q.baru) === "1" || editId > 0);
  const [tx, cash, total, rows] = await Promise.all([
    showForm && editId ? db.transaction.findUnique({ where: { id: editId } }) : null,
    getBalance(),
    db.transaction.count(),
    db.transaction.findMany({ orderBy: [{ date: "desc" }, { id: "desc" }], skip: (page - 1) * SIZE, take: SIZE }),
  ]);
  return (
    <>
      <AdminHead title="Keuangan dan Kas" intro="Saldo hanya menghitung transaksi yang sudah disetujui." ok={one(q.ok)}>
        <Link className="btn-light" href="/admin/keuangan/laporan">Laporan</Link>
        {canEdit && <Link className="btn" href="/admin/keuangan?baru=1">+ Tambah Transaksi</Link>}
      </AdminHead>
      <Tabs items={[{ href: "/admin/keuangan", label: "Kas", on: true }, { href: "/admin/keuangan/iuran", label: "Iuran Warga", on: false }]} />
      <dl className="card mb-5 grid grid-cols-1 divide-line max-sm:divide-y sm:grid-cols-3 sm:divide-x">
        {[["Pemasukan", cash.income], ["Pengeluaran", cash.expense], ["Saldo Kas", cash.balance]].map(([l, v]) => (
          <div key={l} className="px-5 py-3"><dt className="text-sm text-soft">{l}</dt><dd className="text-xl font-bold">{rupiah(v as number)}</dd></div>
        ))}
      </dl>
      {showForm && (
        <Panel title={tx ? "Ubah Transaksi" : "Transaksi Baru"} close="/admin/keuangan">
          <ActionForm key={tx?.id ?? 0} action={saveTransaction} submit="Simpan" className={FORM_GRID}>
            <input type="hidden" name="id" value={tx?.id ?? ""} />
            <Field label="Tanggal"><input type="date" name="date" className="input" defaultValue={toDateInput(tx?.date ?? new Date())} required /></Field>
            <Field label="Jenis"><select name="type" className="input" defaultValue={tx?.type}>{Object.entries(TX_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Uraian"><input name="description" className="input" defaultValue={tx?.description} required maxLength={200} /></Field>
            <Field label="Jumlah (Rp)" hint="Contoh: 150000 atau 150.000"><input name="amount" inputMode="numeric" className="input" defaultValue={tx?.amount} required /></Field>
          </ActionForm>
        </Panel>
      )}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Tanggal</th><th>Uraian</th><th className="text-right">Pemasukan</th><th className="text-right">Pengeluaran</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id}>
                <td>{fmtShort(t.date)}</td><td>{t.description}<span className="block text-xs text-soft">oleh {t.createdBy}</span></td>
                <td className="text-right">{t.type === "MASUK" ? rupiah(t.amount) : "-"}</td><td className="text-right">{t.type === "KELUAR" ? rupiah(t.amount) : "-"}</td>
                <td><Badge value={t.status} /></td>
                <td className="text-right whitespace-nowrap">{canEdit && <>
                  <Link className="link mr-2" href={`/admin/keuangan?edit=${t.id}`}>Ubah</Link>
                  <ActionButton action={deleteTransaction} id={t.id} confirmText={`Hapus transaksi "${t.description}"?`} className="btn-danger">Hapus</ActionButton></>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>Belum ada transaksi.</Empty>}
        <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `/admin/keuangan?hal=${p}`} />
      </div>
    </>
  );
}
