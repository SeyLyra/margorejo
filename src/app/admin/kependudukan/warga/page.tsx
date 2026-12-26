import { redirect } from "next/navigation";
import { saveResident } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, type Query } from "@/components/admin-ui";
import { ActionForm } from "@/components/form";
import { Field, one } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can, GENDER_LABEL, RELATIONS } from "@/lib/constants";
import { db } from "@/lib/db";
import { toDateInput } from "@/lib/format";

export default async function Page({ searchParams }: { searchParams: Query }) {
  const user = await requireUser();
  if (!can(user.role, "residents")) redirect("/admin/kependudukan");
  const q = await searchParams;
  const editId = Number(one(q.edit)) || 0, kkId = Number(one(q.kk)) || 0;
  const r = editId ? await db.resident.findUnique({ where: { id: editId }, include: { household: true } }) : null;
  const kk = r?.household ?? (kkId ? await db.household.findUnique({ where: { id: kkId } }) : null);
  return (
    <>
      <AdminHead title={r ? "Ubah Data Warga" : "Tambah Warga"} />
      <Panel title="Data Warga" close={kk ? `/admin/kependudukan/kk/${kk.id}` : "/admin/kependudukan"}>
        <ActionForm action={saveResident} submit="Simpan" className={FORM_GRID}>
          <input type="hidden" name="id" value={r?.id ?? ""} />
          <Field label="Nama lengkap"><input name="name" className="input" defaultValue={r?.name} required maxLength={100} /></Field>
          <Field label="NIK" hint="16 angka"><input name="nik" className="input" inputMode="numeric" defaultValue={r?.nik} required maxLength={16} /></Field>
          <Field label="No. KK" hint="KK harus sudah terdaftar"><input name="noKK" className="input" inputMode="numeric" defaultValue={kk?.noKK} required maxLength={16} /></Field>
          <Field label="Hubungan keluarga"><select name="relation" className="input" defaultValue={r?.relation}>{RELATIONS.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Jenis kelamin"><select name="gender" className="input" defaultValue={r?.gender}>{Object.entries(GENDER_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Tanggal lahir"><input type="date" name="birthDate" className="input" defaultValue={r ? toDateInput(r.birthDate) : ""} required /></Field>
          <Field label="Pekerjaan (boleh kosong)"><input name="job" className="input" defaultValue={r?.job ?? ""} maxLength={100} /></Field>
          <label className="flex items-center gap-2 self-center text-sm font-medium"><input type="checkbox" name="domiciled" defaultChecked={r?.domiciled ?? true} className="size-4" /> Tinggal di RT ini (domisili)</label>
        </ActionForm>
      </Panel>
    </>
  );
}
