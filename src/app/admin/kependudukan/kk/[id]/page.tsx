import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteHousehold, deleteResident, saveHousehold } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Empty, Field, one } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can, GENDER_LABEL } from "@/lib/constants";
import { db } from "@/lib/db";
import { ageOf, maskId } from "@/lib/format";

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Query }) {
  const user = await requireUser();
  const canEdit = can(user.role, "residents");
  const id = Number((await params).id);
  const h = Number.isSafeInteger(id) ? await db.household.findUnique({ where: { id }, include: { residents: { orderBy: { id: "asc" } } } }) : null;
  if (!h) notFound();
  return (
    <>
      <AdminHead title="Kartu Keluarga" intro={`${maskId(h.noKK)} · ${h.address}`} ok={one((await searchParams).ok)}>
        <Link className="btn-light" href="/admin/kependudukan?tab=kk">Kembali</Link>
        {canEdit && <Link className="btn" href={`/admin/kependudukan/warga?kk=${h.id}`}>+ Tambah Anggota</Link>}
      </AdminHead>
      <div className="card mb-5 overflow-x-auto">
        <table className="table">
          <thead><tr><th>Nama</th><th>Hubungan</th><th>Jenis Kelamin</th><th>Usia</th><th>Pekerjaan</th><th>Domisili</th><th /></tr></thead>
          <tbody>
            {h.residents.map((r) => (
              <tr key={r.id}><td className="font-medium">{r.name}</td><td>{r.relation}</td><td>{GENDER_LABEL[r.gender]}</td><td>{ageOf(r.birthDate)} th</td><td>{r.job ?? "-"}</td><td>{r.domiciled ? "Ya" : "Tidak"}</td>
                <td className="text-right whitespace-nowrap">{canEdit && <><Link className="link mr-2" href={`/admin/kependudukan/warga?edit=${r.id}`}>Ubah</Link><ActionButton action={deleteResident} id={r.id} confirmText={`Hapus data ${r.name}?`} className="btn-danger">Hapus</ActionButton></>}</td></tr>
            ))}
          </tbody>
        </table>
        {h.residents.length === 0 && <Empty>Belum ada anggota keluarga.</Empty>}
      </div>
      {canEdit && (
        <Panel title="Ubah Data KK">
          <ActionForm action={saveHousehold} submit="Simpan" className={FORM_GRID}>
            <input type="hidden" name="id" value={h.id} />
            <Field label="No. KK" hint="16 angka"><input name="noKK" className="input" inputMode="numeric" defaultValue={h.noKK} required maxLength={16} /></Field>
            <Field label="Alamat"><input name="address" className="input" defaultValue={h.address} required maxLength={200} /></Field>
          </ActionForm>
          <div className="mt-4 border-t border-line pt-3"><ActionButton action={deleteHousehold} id={h.id} confirmText="Hapus KK ini?" className="btn-danger">Hapus KK</ActionButton></div>
        </Panel>
      )}
    </>
  );
}
