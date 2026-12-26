import Link from "next/link";
import { saveHousehold } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, Tabs, type Query } from "@/components/admin-ui";
import { ActionForm } from "@/components/form";
import { Empty, Field, one, pageNo, Pager } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can, GENDER_LABEL } from "@/lib/constants";
import { db } from "@/lib/db";
import { ageOf, maskId } from "@/lib/format";

const SIZE = 25;
export default async function Page({ searchParams }: { searchParams: Query }) {
  const user = await requireUser();
  const q = await searchParams;
  const canEdit = can(user.role, "residents");
  const isKK = one(q.tab) === "kk";
  const search = one(q.q).trim().slice(0, 100);
  const page = pageNo(q.hal);
  const range = { skip: (page - 1) * SIZE, take: SIZE };
  const has = { contains: search, mode: "insensitive" as const };
  const kkWhere = search ? { OR: [{ noKK: has }, { address: has }, { residents: { some: { name: has } } }] } : {};
  const resWhere = search ? { OR: [{ name: has }, { nik: has }] } : {};

  const total = isKK ? await db.household.count({ where: kkWhere }) : await db.resident.count({ where: resWhere });
  const households = isKK
    ? await db.household.findMany({ where: kkWhere, orderBy: { id: "asc" }, ...range, include: { _count: { select: { residents: true } }, residents: { where: { relation: "Kepala Keluarga" }, take: 1, select: { name: true } } } })
    : [];
  const residents = isKK ? [] : await db.resident.findMany({ where: resWhere, orderBy: [{ name: "asc" }, { id: "asc" }], ...range });
  const tab = isKK ? "kk" : "warga";

  return (
    <>
      <AdminHead title="Data Kependudukan" intro={`${total} ${isKK ? "KK" : "warga"}`} ok={one(q.ok)}>
        {canEdit && <><Link className="btn-light" href="/admin/kependudukan/impor">Impor Excel</Link><Link className="btn-light" href="/admin/kependudukan?tab=kk&baru=1">+ Tambah KK</Link><Link className="btn" href="/admin/kependudukan/warga">+ Tambah Warga</Link></>}
      </AdminHead>
      <Tabs items={[{ href: "/admin/kependudukan", label: "Data Warga", on: !isKK }, { href: "/admin/kependudukan?tab=kk", label: "Data KK", on: isKK }]} />
      {canEdit && isKK && one(q.baru) === "1" && (
        <Panel title="KK Baru" close="/admin/kependudukan?tab=kk">
          <ActionForm action={saveHousehold} submit="Simpan" className={FORM_GRID}>
            <Field label="No. KK" hint="16 angka"><input name="noKK" className="input" inputMode="numeric" required maxLength={16} /></Field>
            <Field label="Alamat"><input name="address" className="input" required maxLength={200} /></Field>
          </ActionForm>
        </Panel>
      )}
      <form className="mb-4 flex max-w-md gap-2">
        <input type="hidden" name="tab" value={tab} />
        <input type="search" name="q" aria-label="Cari" placeholder={isKK ? "Cari nama, No. KK, alamat" : "Cari nama atau NIK"} defaultValue={search} className="input" /><button className="btn-light">Cari</button>
      </form>
      <div className="card overflow-x-auto">
        {isKK ? (
          <table className="table">
            <thead><tr><th>No. KK</th><th>Kepala Keluarga</th><th>Alamat</th><th>Anggota</th><th /></tr></thead>
            <tbody>{households.map((h) => <tr key={h.id}><td>{maskId(h.noKK)}</td><td className="font-medium">{h.residents[0]?.name ?? "-"}</td><td>{h.address}</td><td>{h._count.residents} orang</td><td><Link className="link" href={`/admin/kependudukan/kk/${h.id}`}>Buka</Link></td></tr>)}</tbody>
          </table>
        ) : (
          <table className="table">
            <thead><tr><th>Nama</th><th>NIK</th><th>Jenis Kelamin</th><th>Usia</th><th>Hubungan</th><th /></tr></thead>
            <tbody>{residents.map((r) => <tr key={r.id}><td className="font-medium">{r.name}</td><td>{maskId(r.nik)}</td><td>{GENDER_LABEL[r.gender]}</td><td>{ageOf(r.birthDate)} th</td><td>{r.relation}</td><td className="whitespace-nowrap"><Link className="link" href={`/admin/kependudukan/kk/${r.householdId}`}>Lihat KK</Link></td></tr>)}</tbody>
          </table>
        )}
        {total === 0 && <Empty>Data tidak ditemukan.</Empty>}
        <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `/admin/kependudukan?${new URLSearchParams({ tab, q: search, hal: String(p) })}`} />
      </div>
    </>
  );
}
