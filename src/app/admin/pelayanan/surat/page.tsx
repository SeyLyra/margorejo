import Link from "next/link";
import { createLetter, deleteLetter } from "@/actions/letters";
import { AdminHead, FORM_GRID, Panel, Tabs, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Empty, Field, one, pageNo, Pager } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/constants";
import { db } from "@/lib/db";
import { fmtShort, maskId } from "@/lib/format";

const SIZE = 25;
export default async function Page({ searchParams }: { searchParams: Query }) {
  const user = await requireUser();
  const canEdit = can(user.role, "content");
  const q = await searchParams;
  const num = (v: string | string[] | undefined) => { const n = Number(one(v)); return Number.isSafeInteger(n) && n > 0 ? n : 0; };
  const reqId = num(q.permohonan), resId = num(q.warga), newId = num(q.baru);
  const page = pageNo(q.hal);
  const request = canEdit && reqId ? await db.serviceRequest.findUnique({ where: { id: reqId } }) : null;
  const search = (one(q.q) || request?.name || "").trim().slice(0, 100);
  const resident = canEdit && resId ? await db.resident.findUnique({ where: { id: resId }, include: { household: true } }) : null;
  const [matches, fresh, total, letters] = await Promise.all([
    canEdit && search && !resident ? db.resident.findMany({ where: { OR: [{ name: { contains: search, mode: "insensitive" } }, { nik: search }] }, orderBy: { name: "asc" }, take: 20, include: { household: true } }) : [],
    newId ? db.letter.findUnique({ where: { id: newId } }) : null,
    db.letter.count(),
    db.letter.findMany({ orderBy: { id: "desc" }, skip: (page - 1) * SIZE, take: SIZE }),
  ]);
  const extra = request ? `permohonan=${request.id}&` : "";
  return (
    <>
      <AdminHead title="Surat" intro="Buat surat dari data warga, lalu cetak dan tanda tangani." ok={one(q.ok)} />
      <Tabs items={[{ href: "/admin/pelayanan", label: "Perlu Diproses", on: false }, { href: "/admin/pelayanan?tab=selesai", label: "Selesai", on: false }, { href: "/admin/pelayanan/surat", label: "Surat", on: true }]} />
      {fresh && <p role="status" className="mb-4 rounded-lg bg-green-100 px-4 py-2.5 text-sm text-green-900">Surat {fresh.number} sudah jadi. <a className="font-semibold underline" target="_blank" href={`/admin/pelayanan/surat/${fresh.id}/pdf`}>Buka PDF</a></p>}
      {canEdit && !resident && (
        <Panel title={request ? `Buat surat untuk permohonan ${request.name}` : "Buat Surat"} close={request ? "/admin/pelayanan/surat" : undefined}>
          <form className="flex max-w-lg gap-2">
            {request && <input type="hidden" name="permohonan" value={request.id} />}
            <input type="search" name="q" aria-label="Cari warga" placeholder="Cari nama atau NIK warga" defaultValue={search} className="input" required /><button className="btn">Cari</button>
          </form>
          {search && matches.length === 0 && <p className="mt-4 text-sm">Warga tidak ditemukan. Coba sebagian namanya saja.</p>}
          <ul className="mt-3 divide-y divide-line text-sm">
            {matches.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-2.5"><span><strong>{r.name}</strong> · {maskId(r.nik)}<span className="block text-soft">{r.household.address}</span></span><Link className="btn-light" href={`/admin/pelayanan/surat?${extra}warga=${r.id}`}>Pilih</Link></li>)}
          </ul>
        </Panel>
      )}
      {resident && (
        <Panel title={`Surat untuk ${resident.name}`} close="/admin/pelayanan/surat">
          <p className="mb-4 text-sm text-soft">{maskId(resident.nik)} · {resident.household.address}. Pastikan ini orang yang benar.</p>
          <ActionForm action={createLetter} submit="Buat Surat PDF" className={FORM_GRID}>
            <input type="hidden" name="id" value={resident.id} /><input type="hidden" name="requestId" value={request?.id ?? ""} />
            <Field label="Judul surat"><input name="title" className="input" defaultValue={request && /^Surat/.test(request.type) ? request.type : "Surat Pengantar RT"} required maxLength={80} /></Field>
            <Field label="Nomor surat" hint="Kosongkan untuk nomor otomatis"><input name="number" className="input" maxLength={80} /></Field>
            <Field label="Tempat lahir (boleh kosong)"><input name="birthPlace" className="input" maxLength={100} /></Field>
            <Field label="Keperluan" wide><textarea name="purpose" rows={3} className="input" defaultValue={request?.purpose} required maxLength={1000} /></Field>
          </ActionForm>
        </Panel>
      )}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Tanggal</th><th>Nomor</th><th>Surat</th><th>Warga</th><th /></tr></thead>
          <tbody>{letters.map((l) => <tr key={l.id}><td>{fmtShort(l.createdAt)}</td><td>{l.number}</td><td>{l.title}</td><td>{l.name}</td><td className="text-right whitespace-nowrap"><a className="link mr-2" target="_blank" href={`/admin/pelayanan/surat/${l.id}/pdf`}>Buka PDF</a>{canEdit && <ActionButton action={deleteLetter} id={l.id} className="btn-danger" confirmText={`Hapus surat ${l.number}?`}>Hapus</ActionButton>}</td></tr>)}</tbody>
        </table>
        {letters.length === 0 && <Empty>Belum ada surat.</Empty>}
        <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `/admin/pelayanan/surat?hal=${p}`} />
      </div>
    </>
  );
}
