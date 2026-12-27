import Link from "next/link";
import { archiveResident, deleteResident, deleteSamples, saveHousehold } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, Tabs, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { HouseholdFields } from "@/components/household-fields";
import { Empty, one, pageNo, Pager } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ageOf, fmtShort, maskId, rupiah } from "@/lib/format";

const SIZE = 25;
const TABS = { margorejo: "Warga Margorejo (Pribumi)", pendatang: "Warga Luar (Pendatang)", kk: "Data KK", arsip: "Arsip" };
const yes = (v: boolean | null) => (v === null ? "-" : v ? "Ada" : "Tidak");

export default async function Page({ searchParams }: { searchParams: Query }) {
  await requireUser();
  const q = await searchParams;
  const tab = (one(q.tab) in TABS ? one(q.tab) : "margorejo") as keyof typeof TABS;
  const isKK = tab === "kk";
  const search = one(q.q).trim().slice(0, 100);
  const page = pageNo(q.hal);
  const range = { skip: (page - 1) * SIZE, take: SIZE };
  const has = { contains: search, mode: "insensitive" as const };
  const active = { archivedAt: null };
  const kkWhere: Prisma.HouseholdWhereInput = search ? { OR: [{ noKK: has }, { address: has }, { residents: { some: { name: has, ...active } } }] } : {};
  const resWhere: Prisma.ResidentWhereInput = {
    ...(tab === "arsip" ? { archivedAt: { not: null } } : { ...active, newcomer: tab === "pendatang" }),
    ...(search && { OR: [{ name: has }, { nik: has }, { birthPlace: has }, { education: has }, { job: has }, { household: { noKK: has } }] }),
  };
  const [total, samples, households, residents] = await Promise.all([
    isKK ? db.household.count({ where: kkWhere }) : db.resident.count({ where: resWhere }),
    db.resident.count({ where: { nik: { startsWith: "0000" } } }),
    isKK
      ? db.household.findMany({ where: kkWhere, orderBy: { id: "asc" }, ...range, include: { _count: { select: { residents: { where: active } } }, residents: { where: { relation: "Kepala Keluarga", ...active }, take: 1, select: { name: true } } } })
      : [],
    isKK ? [] : db.resident.findMany({ where: resWhere, orderBy: [{ householdId: "asc" }, { memberNo: { sort: "asc", nulls: "last" } }, { id: "asc" }], ...range, include: { household: true } }),
  ]);

  return (
    <>
      <AdminHead title="Data Kependudukan" intro={`${total} ${isKK ? "KK" : "warga"}`} ok={one(q.ok)}>
        <Link className="btn-light" href="/admin/kependudukan/impor">Impor Excel</Link>
        <Link className="btn-light" href="/admin/kependudukan?tab=kk&baru=1">+ Tambah KK</Link>
        <Link className="btn" href="/admin/kependudukan/warga">+ Tambah Warga</Link>
      </AdminHead>
      {samples > 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#ffecc9] px-4 py-2.5 text-sm">
          <p>Masih ada {samples} warga contoh (bukan warga asli). Hapus sebelum mengisi data asli.</p>
          <ActionButton action={deleteSamples} id={1} confirmText={`Hapus permanen ${samples} warga contoh beserta KK contohnya? Data asli tidak ikut terhapus.`}>Hapus Data Contoh</ActionButton>
        </div>
      )}
      <Tabs items={Object.entries(TABS).map(([key, label]) => ({ href: `/admin/kependudukan?tab=${key}`, label, on: key === tab }))} />
      {isKK && one(q.baru) === "1" && (
        <Panel title="KK Baru" close="/admin/kependudukan?tab=kk">
          <ActionForm action={saveHousehold} submit="Simpan" className={FORM_GRID}><HouseholdFields /></ActionForm>
        </Panel>
      )}
      <form className="mb-4 flex max-w-md gap-2">
        <input type="hidden" name="tab" value={tab} />
        <input type="search" name="q" aria-label="Cari" placeholder={isKK ? "Cari nama, No. KK, alamat" : "Cari nama, NIK, KK, pendidikan, pekerjaan"} defaultValue={search} className="input" /><button className="btn-light">Cari</button>
      </form>
      <div className="card overflow-x-auto">
        {isKK ? (
          <table className="table">
            <thead><tr><th>No. KK</th><th>Kepala Keluarga</th><th>Alamat</th><th>Anggota</th><th>Sumur</th><th>Kamar Mandi</th><th>Jamban</th><th /></tr></thead>
            <tbody>{households.map((h) => <tr key={h.id}><td>{maskId(h.noKK)}</td><td className="font-medium">{h.residents[0]?.name ?? "-"}</td><td>{h.address}</td><td>{h._count.residents} orang</td><td>{yes(h.well)}</td><td>{yes(h.bathroom)}</td><td>{yes(h.toilet)}</td><td><Link className="link" href={`/admin/kependudukan/kk/${h.id}`}>Buka</Link></td></tr>)}</tbody>
          </table>
        ) : (
          <table className="table">
            <thead><tr>
              <th>No</th><th>No. KK</th><th>NIK</th><th>Nama</th><th>JK</th><th>Tempat, Tgl Lahir</th><th>Usia</th><th title="Tinggal di RT ini">RT</th><th title="Merantau">MRT</th><th>Pernikahan</th><th title="Pendidikan">Pend</th><th>Pekerjaan</th>
              <th title="Sumur">SMR</th><th title="Kamar mandi">KM</th><th title="Jamban">JB</th><th className="text-right">Penghasilan</th><th>Aksi</th>
            </tr></thead>
            <tbody>
              {residents.map((r, i) => (
                <tr key={r.id} className="[&>td]:whitespace-nowrap">
                  <td>{range.skip + i + 1}</td><td><Link className="link" href={`/admin/kependudukan/kk/${r.householdId}`}>{maskId(r.household.noKK)}</Link></td><td>{maskId(r.nik)}</td><td className="font-medium">{r.name}</td><td>{r.gender}</td>
                  <td>{r.birthPlace && `${r.birthPlace}, `}{r.birthDate ? fmtShort(r.birthDate) : "-"}</td><td>{ageOf(r.birthDate) ?? "-"}</td><td>{r.domiciled ? "T" : "-"}</td><td>{r.domiciled ? "-" : "MRT"}</td>
                  <td>{r.marital ?? "-"}</td><td>{r.education ?? "-"}</td><td>{r.job ?? "-"}</td><td>{yes(r.household.well)}</td><td>{yes(r.household.bathroom)}</td><td>{yes(r.household.toilet)}</td><td className="text-right">{r.income === null ? "-" : rupiah(r.income)}</td>
                  <td>{r.archivedAt
                    ? <><ActionButton action={archiveResident} id={r.id} fields={{ restore: "1" }}>Pulihkan</ActionButton>{" "}<ActionButton action={deleteResident} id={r.id} confirmText={`Hapus permanen data ${r.name}? Tidak bisa dikembalikan.`} className="btn-danger">Hapus permanen</ActionButton></>
                    : <><Link className="link mr-2" href={`/admin/kependudukan/warga?edit=${r.id}`}>Ubah</Link><ActionButton action={archiveResident} id={r.id} confirmText={`Arsipkan data ${r.name}?`} className="btn-danger">Arsipkan</ActionButton></>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {total === 0 && <Empty>Data tidak ditemukan.</Empty>}
        <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `/admin/kependudukan?${new URLSearchParams({ tab, q: search, hal: String(p) })}`} />
      </div>
      {!isKK && <p className="mt-3 text-xs text-soft">RT: rukun tetangga (T = tinggal di RT ini). MRT: merantau. Pend: pendidikan. SMR: sumur. KM: kamar mandi. JB: jamban.</p>}
    </>
  );
}
