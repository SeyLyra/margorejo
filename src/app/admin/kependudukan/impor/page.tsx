import Link from "next/link";
import { importResidents } from "@/actions/import";
import { AdminHead, Panel } from "@/components/admin-ui";
import { ActionForm } from "@/components/form";
import { Field } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { MARITAL, RELATIONS } from "@/lib/constants";

export const maxDuration = 60;

export default async function Page() {
  await requireUser();
  return (
    <>
      <AdminHead title="Impor Data Warga dari Excel"><Link className="btn-light" href="/admin/kependudukan">Kembali</Link></AdminHead>
      <Panel title="1. Unduh contoh file">
        <p className="mb-3 text-sm">Isi satu baris untuk satu warga. Hapus dua baris contoh sebelum mengunggah.</p>
        <a className="btn-light" href="/admin/kependudukan/impor/contoh">Unduh Contoh Excel</a>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-soft">
          <li>NIK dan No KK harus berformat Teks. Di contoh file sudah diatur. Boleh kosong kalau belum ada.</li>
          <li>Kalau No KK kosong, setiap baris Kepala Keluarga memulai keluarga baru.</li>
          <li>Tanggal lahir ditulis seperti 17/08/1990.</li>
          <li>Hubungan: {RELATIONS.join(", ")}.</li>
          <li>Domisili: Ya atau Merantau. Kelompok: Margorejo atau Pendatang.</li>
          <li>Status Perkawinan: {MARITAL.join(", ")}.</li>
          <li>Sumur, Kamar Mandi, dan Jamban: Ada atau Tidak.</li>
          <li>Tanggal Lahir dan kolom Pekerjaan sampai Jamban boleh dikosongkan. Kolom yang dihapus dari file tidak mengubah data lama.</li>
        </ul>
      </Panel>
      <Panel title="2. Unggah file">
        <ActionForm action={importResidents} submit="Impor">
          <Field label="File Excel (.xlsx)" hint="Maksimal 4 MB. Kalau ada baris yang salah, tidak ada data yang disimpan."><input type="file" name="file" accept=".xlsx" className="input" required /></Field>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="overwrite" className="size-4" /> Perbarui warga yang sudah ada (kosongkan untuk melewati)</label>
          <p className="text-sm text-soft">Untuk mengisi NIK dan No KK yang masih kosong: centang kotak ini. Warga dicocokkan dari nama dan tanggal lahirnya.</p>
        </ActionForm>
      </Panel>
    </>
  );
}
