import Link from "next/link";
import { decide, deleteTransaction, saveTransaction, setOpeningBalance } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, Tabs, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Badge, Empty, Field, one, pageNo, Pager } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { TX_CATEGORIES, TX_LABEL } from "@/lib/constants";
import { getBalance } from "@/lib/data";
import { db } from "@/lib/db";
import { fmtShort, rupiah, toDateInput } from "@/lib/format";

const SIZE = 25;
export default async function Page({ searchParams }: { searchParams: Query }) {
  await requireUser();
  const q = await searchParams;
  const page = pageNo(q.hal);
  const editId = Number(one(q.edit)) || 0;
  const showForm = (one(q.baru) === "1" || editId > 0);
  const [tx, cash, total, oldOpening, rows] = await Promise.all([
    showForm && editId ? db.transaction.findUnique({ where: { id: editId } }) : null,
    getBalance(),
    db.transaction.count(),
    db.transaction.count({ where: { status: "APPROVED", description: { equals: "Saldo Awal", mode: "insensitive" } } }),
    db.transaction.findMany({ orderBy: [{ date: "desc" }, { id: "desc" }], skip: (page - 1) * SIZE, take: SIZE }),
  ]);
  return (
    <>
      <AdminHead title="Keuangan dan Kas" intro="Saldo hanya menghitung transaksi yang sudah disetujui." ok={one(q.ok)}>
        <Link className="btn-light" href="/admin/keuangan/laporan">Laporan</Link>
        <Link className="btn" href="/admin/keuangan?baru=1">+ Tambah Transaksi</Link>
      </AdminHead>
      <Tabs items={[{ href: "/admin/keuangan", label: "Kas", on: true }, { href: "/admin/keuangan/iuran", label: "Iuran Warga", on: false }]} />
      <dl className="card mb-5 grid grid-cols-1 divide-line max-sm:divide-y sm:grid-cols-3 sm:divide-x xl:grid-cols-5">
        {[["Saldo Awal", cash.opening ? rupiah(cash.opening.amount) : "Belum diisi"], ["Pemasukan", rupiah(cash.income)], ["Pengeluaran", rupiah(cash.expense)], ["Saldo Kas", rupiah(cash.balance)], ["Transaksi Menunggu", String(cash.pending)]].map(([l, v]) => (
          <div key={l} className="px-5 py-3"><dt className="text-sm text-soft">{l}</dt><dd className="text-xl font-bold">{v}</dd></div>
        ))}
      </dl>
      {!cash.opening && !showForm && (
        <Panel title="Saldo Awal Kas">
          <p className="mb-4 text-sm">Uang kas yang sudah ada sebelum memakai portal ini. Hanya bisa diisi satu kali, jadi periksa dulu angkanya.</p>
          {oldOpening > 0 && <p className="mb-4 rounded-lg bg-[#ffecc9] px-3 py-2 text-sm">Masih ada transaksi bernama &quot;Saldo Awal&quot;. Hapus dulu supaya tidak terhitung dua kali.</p>}
          <ActionForm action={setOpeningBalance} submit="Tetapkan Saldo Awal" confirmText="Saldo awal tidak bisa diubah lagi setelah disimpan. Lanjutkan?" className={FORM_GRID}>
            <Field label="Nominal saldo awal (Rp)"><input name="amount" inputMode="numeric" className="input" required placeholder="Contoh: 1.500.000" /></Field>
            <Field label="Tanggal"><input type="date" name="date" className="input" required defaultValue={toDateInput(new Date())} /></Field>
            <Field label="Keterangan (boleh kosong)" wide><input name="note" className="input" maxLength={500} /></Field>
          </ActionForm>
        </Panel>
      )}
      {showForm && (
        <Panel title={tx ? "Ubah Transaksi" : "Transaksi Baru"} close="/admin/keuangan">
          <ActionForm key={tx?.id ?? 0} action={saveTransaction} submit="Simpan" className={FORM_GRID}>
            <input type="hidden" name="id" value={tx?.id ?? ""} />
            <Field label="Tanggal"><input type="date" name="date" className="input" defaultValue={toDateInput(tx?.date ?? new Date())} required /></Field>
            <Field label="Jenis"><select name="type" className="input" defaultValue={tx?.type}>{Object.entries(TX_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Kategori"><input name="category" list="kategori" className="input" defaultValue={tx?.category} required maxLength={100} /></Field>
            <datalist id="kategori">{TX_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
            <Field label="Jumlah (Rp)" hint="Contoh: 150000 atau 150.000"><input name="amount" inputMode="numeric" className="input" defaultValue={tx?.amount} required /></Field>
            <Field label="Keterangan" wide><textarea name="description" rows={2} className="input" defaultValue={tx?.description} required maxLength={1000} /></Field>
          </ActionForm>
        </Panel>
      )}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Tanggal</th><th>Kategori</th><th>Keterangan</th><th className="text-right">Pemasukan</th><th className="text-right">Pengeluaran</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id}>
                <td>{fmtShort(t.date)}</td><td>{t.category}</td><td>{t.description}<span className="block text-xs text-soft">oleh {t.createdBy}</span></td>
                <td className="text-right">{t.type === "MASUK" ? rupiah(t.amount) : "-"}</td><td className="text-right">{t.type === "KELUAR" ? rupiah(t.amount) : "-"}</td>
                <td><Badge value={t.status} /></td>
                <td className="text-right whitespace-nowrap">
                  {t.status === "PENDING" && <>
                    <ActionButton action={decide} id={t.id} fields={{ status: "APPROVED" }}>Setujui</ActionButton>{" "}
                    <ActionButton action={decide} id={t.id} fields={{ status: "REJECTED" }} confirmText={`Tolak "${t.description}"?`} className="btn-danger">Tolak</ActionButton></>}
                  <Link className="link mr-2" href={`/admin/keuangan?edit=${t.id}`}>Ubah</Link>
                  <ActionButton action={deleteTransaction} id={t.id} confirmText={`Hapus transaksi "${t.description}"?`} className="btn-danger">Hapus</ActionButton></td>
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
