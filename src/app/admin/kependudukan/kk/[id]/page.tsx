import Link from "next/link";
import { notFound } from "next/navigation";
import { archiveResident, deleteHousehold, saveHousehold } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { HouseholdFields } from "@/components/household-fields";
import { Badge, Empty, one } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { GENDER_LABEL } from "@/lib/constants";
import { db } from "@/lib/db";
import { ageOf, maskId } from "@/lib/format";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Query }) {
  await requireUser();
  const id = Number((await params).id);
  const h = Number.isSafeInteger(id)
    ? await db.household.findUnique({ where: { id }, include: { residents: { orderBy: [{ archivedAt: { sort: "asc", nulls: "first" } }, { memberNo: { sort: "asc", nulls: "last" } }, { id: "asc" }] } } })
    : null;
  if (!h) notFound();
  return (
    <>
      <AdminHead title="Kartu Keluarga" intro={`No. KK: ${maskId(h.noKK)} · ${h.address}`} ok={one((await searchParams).ok)}>
        <Link className="btn-light" href="/admin/kependudukan?tab=kk">Kembali</Link>
        <Link className="btn" href={`/admin/kependudukan/warga?kk=${h.id}`}>+ Tambah Anggota</Link>
      </AdminHead>
      <div className="card mb-5 overflow-x-auto">
        <table className="table">
          <thead><tr><th>No</th><th>Nama</th><th>Hubungan</th><th>Jenis Kelamin</th><th>Usia</th><th>Pekerjaan</th><th>Tempat Tinggal</th><th /></tr></thead>
          <tbody>
            {h.residents.map((r) => (
              <tr key={r.id}>
                <td>{r.memberNo ?? "-"}</td><td className="font-medium">{r.name} {r.archivedAt && <Badge value="ARCHIVED" />}</td><td>{r.relation}</td><td>{GENDER_LABEL[r.gender]}</td><td>{r.birthDate ? `${ageOf(r.birthDate)} th` : "-"}</td><td>{r.job ?? "-"}</td><td>{r.domiciled ? "RT ini" : "Merantau"}</td>
                <td className="text-right whitespace-nowrap">{r.archivedAt
                  ? <ActionButton action={archiveResident} id={r.id} fields={{ restore: "1" }}>Pulihkan</ActionButton>
                  : <><Link className="link mr-2" href={`/admin/kependudukan/warga?edit=${r.id}`}>Ubah</Link><ActionButton action={archiveResident} id={r.id} confirmText={`Arsipkan data ${r.name}?`} className="btn-danger">Arsipkan</ActionButton></>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {h.residents.length === 0 && <Empty>Belum ada anggota keluarga.</Empty>}
      </div>
      <Panel title="Ubah Data KK">
        <ActionForm action={saveHousehold} submit="Simpan" className={FORM_GRID}>
          <input type="hidden" name="id" value={h.id} />
          <HouseholdFields h={h} />
        </ActionForm>
        <div className="mt-4 border-t border-line pt-3"><ActionButton action={deleteHousehold} id={h.id} confirmText="Hapus KK ini?" className="btn-danger">Hapus KK</ActionButton></div>
      </Panel>
    </>
  );
}
