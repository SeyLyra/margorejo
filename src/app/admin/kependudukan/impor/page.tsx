import Link from "next/link";
import { redirect } from "next/navigation";
import { importResidents } from "@/actions/import";
import { AdminHead, Panel } from "@/components/admin-ui";
import { ActionForm } from "@/components/form";
import { Field } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can, RELATIONS } from "@/lib/constants";

export const maxDuration = 60;

export default async function Page() {
  const user = await requireUser();
  if (!can(user.role, "residents")) redirect("/admin/kependudukan");
  return (
    <>
      <AdminHead title="Impor Data Warga dari Excel"><Link className="btn-light" href="/admin/kependudukan">Kembali</Link></AdminHead>
      <Panel title="1. Unduh contoh file">
        <p className="mb-3 text-sm">Isi satu baris untuk satu warga. Hapus dua baris contoh sebelum mengunggah.</p>
        <a className="btn-light" href="/admin/kependudukan/impor/contoh">Unduh Contoh Excel</a>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-soft">
          <li>NIK dan No KK harus berformat Teks. Di contoh file sudah diatur.</li>
          <li>Tanggal lahir ditulis seperti 17/08/1990.</li>
          <li>Hubungan: {RELATIONS.join(", ")}.</li>
        </ul>
      </Panel>
      <Panel title="2. Unggah file">
        <ActionForm action={importResidents} submit="Impor">
          <Field label="File Excel (.xlsx)" hint="Maksimal 4 MB. Kalau ada baris yang salah, tidak ada data yang disimpan."><input type="file" name="file" accept=".xlsx" className="input" required /></Field>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="overwrite" className="size-4" /> Perbarui warga yang NIK-nya sudah ada (kosongkan untuk melewati)</label>
        </ActionForm>
      </Panel>
    </>
  );
}
