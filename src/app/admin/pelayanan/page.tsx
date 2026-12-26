import Link from "next/link";
import { updateRequest } from "@/actions/admin";
import { AdminHead, Tabs, type Query } from "@/components/admin-ui";
import { ActionForm } from "@/components/form";
import { Badge, Empty, Field, one, pageNo, Pager } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can, REQUEST_LABEL } from "@/lib/constants";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/data";
import { fmtDate, fmtTime, waNumber } from "@/lib/format";

const SIZE = 15;
export default async function Page({ searchParams }: { searchParams: Query }) {
  const user = await requireUser();
  const q = await searchParams;
  const canEdit = can(user.role, "content");
  const done = one(q.tab) === "selesai";
  const page = pageNo(q.hal);
  const where = { status: { in: done ? (["SELESAI", "DITOLAK"] as const).slice() : (["BARU", "DIPROSES"] as const).slice() } };
  const [s, total, rows] = await Promise.all([
    getSettings(),
    db.serviceRequest.count({ where }),
    db.serviceRequest.findMany({ where, orderBy: { createdAt: done ? "desc" : "asc" }, skip: (page - 1) * SIZE, take: SIZE, include: { letters: { select: { id: true, number: true } } } }),
  ]);
  return (
    <>
      <AdminHead title="Pelayanan Administrasi" intro="Permohonan yang dikirim warga dari halaman Pelayanan." ok={one(q.ok)} />
      <Tabs items={[{ href: "/admin/pelayanan", label: "Perlu Diproses", on: !done }, { href: "/admin/pelayanan?tab=selesai", label: "Selesai", on: done }, { href: "/admin/pelayanan/surat", label: "Surat", on: false }]} />
      {rows.length === 0 && <div className="card"><Empty>Tidak ada permohonan.</Empty></div>}
      <ul className="grid gap-4">
        {rows.map((r) => (
          <li key={r.id} className="card grid gap-5 p-5 lg:grid-cols-2">
            <div className="grid content-start gap-1 text-sm">
              <p className="flex items-center gap-2"><Badge value={r.status} /> <span className="text-soft">{r.code}</span></p>
              <h2 className="text-lg font-bold">{r.type}</h2>
              <p>{r.name} · <a className="link" href={`tel:${r.phone}`}>{r.phone}</a></p><p>{r.address}</p>
              <p className="mt-2 whitespace-pre-line">{r.purpose}</p>
              <p className="mt-2 text-xs text-soft">{fmtDate(r.createdAt)}, {fmtTime(r.createdAt)}</p>
              {r.letters.map((l) => <a key={l.id} className="link" href={`/admin/pelayanan/surat/${l.id}/pdf`} target="_blank">Surat {l.number} (PDF)</a>)}
              <div className="mt-3 flex flex-wrap gap-2">
                {canEdit && <Link className="btn-light" href={`/admin/pelayanan/surat?permohonan=${r.id}`}>Buat Surat</Link>}
                <a className="btn-light" target="_blank" rel="noopener noreferrer" href={`https://wa.me/${waNumber(r.phone)}?text=${encodeURIComponent(`Halo ${r.name}, permohonan "${r.type}" (kode ${r.code}) sekarang berstatus: ${REQUEST_LABEL[r.status]}.${r.note ? ` ${r.note}` : ""}\n\n${s.siteName}`)}`}>Kabari via WhatsApp</a>
              </div>
            </div>
            {canEdit && (
              <ActionForm action={updateRequest} submit="Simpan" className="grid content-start gap-3">
                <input type="hidden" name="id" value={r.id} />
                <Field label="Status"><select name="status" className="input" defaultValue={r.status}>{Object.entries(REQUEST_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
                <Field label="Catatan untuk warga" hint="Terlihat saat warga mengecek kodenya"><textarea name="note" rows={2} className="input" defaultValue={r.note ?? ""} maxLength={500} /></Field>
              </ActionForm>
            )}
          </li>
        ))}
      </ul>
      <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `/admin/pelayanan?tab=${done ? "selesai" : "baru"}&hal=${p}`} />
    </>
  );
}
