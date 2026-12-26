import Link from "next/link";
import { cancelDue, depositDues, payDue, setDuesAmount } from "@/actions/dues";
import { AdminHead, Tabs, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Empty, Field, one, pageNo, Pager } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/constants";
import { getSettings } from "@/lib/data";
import { db } from "@/lib/db";
import { fmtShort, isMonth, monthName, rupiah, thisMonth } from "@/lib/format";

const SIZE = 25;
export default async function Page({ searchParams }: { searchParams: Query }) {
  const user = await requireUser();
  const canEdit = can(user.role, "finance");
  const q = await searchParams;
  const month = isMonth(one(q.bulan)) ? one(q.bulan) : thisMonth();
  const status = ["lunas", "belum"].includes(one(q.status)) ? one(q.status) : "";
  const search = one(q.q).trim().slice(0, 100);
  const page = pageNo(q.hal);
  const has = { contains: search, mode: "insensitive" as const };
  const where = {
    ...(status === "lunas" && { dues: { some: { month } } }),
    ...(status === "belum" && { dues: { none: { month } } }),
    ...(search && { OR: [{ address: has }, { residents: { some: { name: has } } }] }),
  };
  const [s, allKK, paid, open, total, rows] = await Promise.all([
    getSettings(),
    db.household.count(),
    db.due.aggregate({ where: { month }, _count: true, _sum: { amount: true } }),
    db.due.aggregate({ where: { month, transactionId: null }, _count: true, _sum: { amount: true } }),
    db.household.count({ where }),
    db.household.findMany({
      where, orderBy: { id: "asc" }, skip: (page - 1) * SIZE, take: SIZE,
      include: { dues: { where: { month } }, residents: { where: { relation: "Kepala Keluarga" }, take: 1, select: { name: true } } },
    }),
  ]);
  const href = (p: number) => `/admin/keuangan/iuran?${new URLSearchParams({ bulan: month, status, q: search, hal: String(p) })}`;
  return (
    <>
      <AdminHead title="Iuran Warga" intro={monthName(month)} />
      <Tabs items={[{ href: "/admin/keuangan", label: "Kas", on: false }, { href: "/admin/keuangan/iuran", label: "Iuran Warga", on: true }]} />
      <div className="card mb-5 grid gap-5 p-5 md:grid-cols-2">
        <div>
          <p className="text-2xl font-bold">{paid._count} dari {allKK} KK lunas</p>
          <p className="text-sm text-soft">Terkumpul {rupiah(paid._sum.amount ?? 0)}. Belum disetor ke kas {rupiah(open._sum.amount ?? 0)}.</p>
          {canEdit && open._count > 0 && (
            <div className="mt-3"><ActionButton action={depositDues} id={1} fields={{ month }} className="btn" confirmText={`Setor ${rupiah(open._sum.amount ?? 0)} dari ${open._count} KK ke kas?`}>Setor ke Kas</ActionButton></div>
          )}
        </div>
        {canEdit && (
          <ActionForm action={setDuesAmount} submit="Simpan" className="grid content-start gap-3">
            <Field label="Iuran per KK setiap bulan (Rp)"><input key={s.duesAmount} name="amount" inputMode="numeric" className="input" defaultValue={s.duesAmount} placeholder="Contoh: 20000" required /></Field>
          </ActionForm>
        )}
      </div>
      <form className="mb-4 flex flex-wrap gap-2">
        <input type="month" name="bulan" aria-label="Bulan" defaultValue={month} className="input max-w-44" />
        <select name="status" aria-label="Status" defaultValue={status} className="input max-w-36"><option value="">Semua</option><option value="lunas">Lunas</option><option value="belum">Belum bayar</option></select>
        <input type="search" name="q" aria-label="Cari" placeholder="Cari nama atau alamat" defaultValue={search} className="input max-w-56" />
        <button className="btn-light">Tampilkan</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Kepala Keluarga</th><th>Alamat</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((h) => {
              const due = h.dues[0];
              return (
                <tr key={h.id}>
                  <td className="font-medium"><Link className="link" href={`/admin/kependudukan/kk/${h.id}`}>{h.residents[0]?.name ?? "(tanpa kepala keluarga)"}</Link></td>
                  <td>{h.address}</td>
                  <td>{due
                    ? <><span className="rounded-full bg-[#d5f3da] px-2.5 py-0.5 text-xs font-medium text-[#0c5f20]">Lunas</span><span className="mt-1 block text-xs text-soft">{rupiah(due.amount)}, {fmtShort(due.paidAt)}{due.transactionId ? ", sudah disetor" : ""}</span></>
                    : <span className="rounded-full bg-[#ffe7c4] px-2.5 py-0.5 text-xs font-medium text-[#8a4300]">Belum bayar</span>}</td>
                  <td className="text-right">{canEdit && (due
                    ? !due.transactionId && <ActionButton key={`c${due.id}`} action={cancelDue} id={due.id} className="btn-danger" confirmText="Batalkan catatan iuran ini?">Batalkan</ActionButton>
                    : <ActionButton key={`p${h.id}`} action={payDue} id={h.id} fields={{ month }}>Tandai Lunas</ActionButton>)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>Data tidak ditemukan.</Empty>}
        <Pager page={page} pages={Math.ceil(total / SIZE)} href={href} />
      </div>
    </>
  );
}
