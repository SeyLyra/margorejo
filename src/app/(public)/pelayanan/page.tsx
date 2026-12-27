import { submitRequest } from "@/actions/public";
import { ActionForm } from "@/components/form";
import { PageShell } from "@/components/page-shell";
import { StatusCheck } from "@/components/status-check";
import { Field } from "@/components/ui";
import { SERVICES } from "@/lib/constants";

export const metadata = { title: "Pelayanan Administrasi" };

export default function Page() {
  return (
    <PageShell title="Pelayanan Administrasi" intro="Isi formulir ini dari rumah. Pengurus RT akan memeriksa permohonan Anda.">
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="card p-5">
          <h2 className="mb-4 text-lg font-bold">Ajukan Permohonan</h2>
          <ActionForm action={submitRequest} submit="Kirim Permohonan" className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama lengkap" hint="Tulis sesuai KTP"><input name="name" className="input" required maxLength={150} autoComplete="name" /></Field>
            <Field label="NIK" hint="16 angka, harus sudah terdaftar di data warga RT"><input name="nik" className="input" required inputMode="numeric" maxLength={16} pattern="[0-9]{16}" title="16 angka" autoComplete="off" /></Field>
            <Field label="Jenis pelayanan">
              <select name="type" className="input" required defaultValue=""><option value="" disabled>Pilih jenis pelayanan</option>{Object.keys(SERVICES).map((s) => <option key={s}>{s}</option>)}</select>
            </Field>
            <Field label="No. HP / WhatsApp (boleh kosong)"><input name="phone" className="input" inputMode="tel" autoComplete="tel" placeholder="081234567890" /></Field>
            <Field label="Keperluan" hint="Jangan menulis NIK atau nomor KK di sini." wide><textarea name="purpose" className="input" rows={4} required minLength={5} maxLength={2500} /></Field>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            <p className="col-span-full text-xs text-soft">Dengan mengirim formulir ini, Anda setuju nama dan NIK dipakai untuk mencocokkan data warga dan membuat surat.</p>
          </ActionForm>
        </section>
        <section className="card p-5">
          <h2 className="mb-1 text-lg font-bold">Cek Status dan Unduh Surat</h2>
          <p className="mb-4 text-sm text-soft">Pakai kode pelacakan dan NIK yang sama dengan saat mengajukan.</p>
          <StatusCheck />
        </section>
      </div>
    </PageShell>
  );
}
