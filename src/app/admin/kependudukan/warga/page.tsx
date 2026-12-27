import { saveResident } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, type Query } from "@/components/admin-ui";
import { ActionForm } from "@/components/form";
import { Field, one } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { EDUCATIONS, GENDER_LABEL, MARITAL, RELATIONS } from "@/lib/constants";
import { db } from "@/lib/db";
import { toDateInput } from "@/lib/format";

export default async function Page({ searchParams }: { searchParams: Query }) {
  await requireUser();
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
          <input type="hidden" name="householdId" value={kk?.id ?? ""} />
          <Field label="Kelompok warga"><select name="newcomer" className="input" defaultValue={r?.newcomer ? "ya" : "tidak"}><option value="tidak">Warga Margorejo (Pribumi)</option><option value="ya">Warga Luar (Pendatang)</option></select></Field>
          <Field label="Tempat tinggal sekarang"><select name="domiciled" className="input" defaultValue={r?.domiciled === false ? "merantau" : "ya"}><option value="ya">Tinggal di RT ini</option><option value="merantau">Merantau</option></select></Field>
          <Field label="Nama lengkap"><input name="name" className="input" defaultValue={r?.name} required maxLength={100} /></Field>
          <Field label="NIK" hint="16 angka. Kalau kosong, warga belum bisa mengajukan surat"><input name="nik" className="input" inputMode="numeric" defaultValue={r?.nik ?? ""} maxLength={16} /></Field>
          <Field label="No. KK" hint={kk && !kk.noKK ? "Belum diisi. Isi nomornya di halaman KK" : "KK harus sudah terdaftar"}><input name="noKK" className="input" inputMode="numeric" defaultValue={kk?.noKK ?? ""} required={!kk || !!kk.noKK} maxLength={16} /></Field>
          <Field label="Nomor urut dalam KK (boleh kosong)"><input type="number" name="memberNo" min={1} max={99} className="input" defaultValue={r?.memberNo ?? ""} /></Field>
          <Field label="Hubungan keluarga"><select name="relation" className="input" defaultValue={r?.relation}>{RELATIONS.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Jenis kelamin"><select name="gender" className="input" defaultValue={r?.gender}>{Object.entries(GENDER_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
          <Field label="Tempat lahir (boleh kosong)"><input name="birthPlace" className="input" defaultValue={r?.birthPlace ?? ""} maxLength={100} /></Field>
          <Field label="Tanggal lahir (boleh kosong)"><input type="date" name="birthDate" className="input" defaultValue={r?.birthDate ? toDateInput(r.birthDate) : ""} /></Field>
          <Field label="Status perkawinan"><select name="marital" className="input" defaultValue={r?.marital ?? ""}><option value="">Belum diisi</option>{MARITAL.map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Pendidikan (boleh kosong)"><input name="education" list="pendidikan" className="input" defaultValue={r?.education ?? ""} maxLength={100} /></Field>
          <datalist id="pendidikan">{EDUCATIONS.map((x) => <option key={x} value={x} />)}</datalist>
          <Field label="Pekerjaan (boleh kosong)"><input name="job" className="input" defaultValue={r?.job ?? ""} maxLength={100} /></Field>
          <Field label="Penghasilan per bulan, Rp (boleh kosong)"><input name="income" inputMode="numeric" className="input" defaultValue={r?.income ?? ""} /></Field>
        </ActionForm>
        <p className="mt-4 text-sm text-soft">Sumur, kamar mandi, dan jamban diisi di halaman KK.</p>
      </Panel>
    </>
  );
}
