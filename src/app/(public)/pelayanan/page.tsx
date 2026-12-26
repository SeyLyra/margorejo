import { submitRequest } from "@/actions/public";
import { ActionForm } from "@/components/form";
import { PageShell } from "@/components/page-shell";
import { Badge, Field, one } from "@/components/ui";
import { SERVICES } from "@/lib/constants";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Pelayanan Administrasi" };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const code = one((await searchParams).kode).trim().toUpperCase().slice(0, 20);
  const found = code
    ? await db.serviceRequest.findUnique({ where: { code }, select: { type: true, status: true, note: true, createdAt: true } })
    : null;
  return (
    <PageShell title="Pelayanan Administrasi" intro="Isi formulir ini dari rumah. Pengurus RT akan memproses permohonan Anda.">
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="card p-5">
          <h2 className="mb-4 text-lg font-bold">Ajukan Permohonan</h2>
          <ActionForm action={submitRequest} submit="Kirim Permohonan" className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama lengkap"><input name="name" className="input" required maxLength={100} autoComplete="name" /></Field>
            <Field label="No. HP / WhatsApp"><input name="phone" className="input" required inputMode="tel" autoComplete="tel" placeholder="081234567890" /></Field>
            <Field label="Alamat" wide><input name="address" className="input" required maxLength={200} /></Field>
            <Field label="Jenis layanan" wide>
              <select name="type" className="input" required defaultValue=""><option value="" disabled>Pilih layanan</option>{SERVICES.map((s) => <option key={s}>{s}</option>)}</select>
            </Field>
            <Field label="Keperluan" hint="Jangan menulis NIK atau nomor KK di sini." wide><textarea name="purpose" className="input" rows={4} required maxLength={1000} /></Field>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          </ActionForm>
        </section>
        <section className="card p-5">
          <h2 className="mb-4 text-lg font-bold">Cek Status</h2>
          <form className="grid gap-3">
            <Field label="Kode permohonan"><input name="kode" className="input uppercase" defaultValue={code} required maxLength={20} /></Field>
            <button className="btn">Cek Status</button>
          </form>
          {code && !found && <p className="mt-4 text-sm">Kode tidak ditemukan. Periksa lagi hurufnya.</p>}
          {found && (
            <div className="mt-4 grid gap-1 text-sm">
              <p><Badge value={found.status} /></p>
              <strong>{found.type}</strong>
              <p className="text-soft">Diajukan {fmtDate(found.createdAt)}</p>
              {found.note && <p className="mt-1 whitespace-pre-line">Catatan pengurus: {found.note}</p>}
            </div>
          )}
        </section>
      </div>
    </PageShell>
  );
}
