import Link from "next/link";
import { FileTextIcon } from "@phosphor-icons/react/ssr";
import { archiveDocument, deleteDocument, saveDocument } from "@/actions/admin";
import { AdminHead, FileField, FORM_GRID, Panel, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Badge, Empty, Field, one, pageNo, Pager } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { DOC_CATEGORIES, PHOTO_CATEGORY, PUBLISH_LABEL } from "@/lib/constants";
import { db } from "@/lib/db";
import { fmtShort } from "@/lib/format";

const SIZE = 24;
const STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

export default async function Page({ searchParams }: { searchParams: Query }) {
  await requireUser();
  const q = await searchParams;
  const search = one(q.q).trim().slice(0, 100);
  const status = STATUSES.find((s) => s === one(q.status));
  const page = pageNo(q.hal);
  const editId = Number(one(q.edit)) || 0;
  const has = { contains: search, mode: "insensitive" as const };
  const where = { status, ...(search && { OR: [{ title: has }, { category: has }, { description: has }] }) };
  const [d, total, rows] = await Promise.all([
    editId ? db.document.findUnique({ where: { id: editId } }) : null,
    db.document.count({ where }),
    db.document.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * SIZE, take: SIZE }),
  ]);
  return (
    <>
      <AdminHead title="Dokumentasi dan Arsip" intro="Foto kegiatan, surat, proposal, dan laporan." ok={one(q.ok)}><Link className="btn" href="/admin/dokumentasi?baru=1">+ Unggah</Link></AdminHead>
      {(d || one(q.baru) === "1") && (
        <Panel title={d ? "Ubah Dokumentasi" : "Unggah Foto atau Dokumen"} close="/admin/dokumentasi">
          <ActionForm key={d?.id ?? 0} action={saveDocument} submit="Simpan" className={FORM_GRID}>
            <input type="hidden" name="id" value={d?.id ?? ""} />
            <Field label="Judul"><input name="title" className="input" defaultValue={d?.title} required maxLength={180} /></Field>
            <Field label="Kategori"><select name="category" className="input" defaultValue={d?.category}>{DOC_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Visibilitas" hint={`Publik hanya untuk ${PHOTO_CATEGORY} yang berstatus Terbit`}><select name="visibility" className="input" defaultValue={d?.isPublic ? "publik" : "internal"}><option value="internal">Internal (hanya Admin IT)</option><option value="publik">Publik (tampil di Galeri)</option></select></Field>
            <Field label="Status"><select name="status" className="input" defaultValue={d?.status}>{STATUSES.map((s) => <option key={s} value={s}>{PUBLISH_LABEL[s]}</option>)}</select></Field>
            <Field label="Keterangan (boleh kosong)" wide><textarea name="description" rows={2} className="input" defaultValue={d?.description ?? ""} maxLength={1000} /></Field>
            {!d && <FileField label="File" name="file" kind="document" required />}
            <label className="col-span-full flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="isHero" defaultChecked={d?.isHero} className="size-4" /> Tampilkan di banner Beranda (khusus foto publik, paling banyak 12)</label>
          </ActionForm>
        </Panel>
      )}
      <form className="mb-4 flex flex-wrap gap-2">
        <input type="search" name="q" aria-label="Cari" placeholder="Cari judul atau kategori" defaultValue={search} className="input max-w-64" />
        <select name="status" aria-label="Status" defaultValue={status ?? ""} className="input max-w-40"><option value="">Semua status</option>{STATUSES.map((s) => <option key={s} value={s}>{PUBLISH_LABEL[s]}</option>)}</select>
        <button className="btn-light">Tampilkan</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>File</th><th>Judul</th><th>Kategori</th><th>Visibilitas</th><th>Status</th><th>Tanggal</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><a href={`/api/files/${r.fileId}`} target="_blank" aria-label={`Buka ${r.title}`}>{r.category === PHOTO_CATEGORY
                  ? <img src={`/api/files/${r.fileId}`} alt="" loading="lazy" className="h-14 w-20 max-w-none rounded-md object-cover" />
                  : <FileTextIcon size={40} className="text-brand" />}</a></td>
                <td className="min-w-40"><span className="font-medium">{r.title}</span>{r.isHero && <span className="ml-1 text-xs text-brand">Banner</span>}{r.description && <span className="block text-xs whitespace-pre-line text-soft">{r.description}</span>}</td>
                <td>{r.category}</td><td>{r.isPublic ? "Publik" : "Internal"}</td><td><Badge value={r.status} /></td><td>{fmtShort(r.createdAt)}</td>
                <td className="text-right whitespace-nowrap">
                  <Link className="link mr-2" href={`/admin/dokumentasi?edit=${r.id}`}>Ubah</Link>
                  {r.status !== "ARCHIVED" && <ActionButton action={archiveDocument} id={r.id} confirmText={`Arsipkan "${r.title}"? File menjadi internal.`} className="btn-danger">Arsipkan</ActionButton>}
                  <ActionButton action={deleteDocument} id={r.id} confirmText={`Hapus permanen "${r.title}"?`} className="btn-danger">Hapus</ActionButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>Belum ada file.</Empty>}
        <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `/admin/dokumentasi?${new URLSearchParams({ q: search, status: status ?? "", hal: String(p) })}`} />
      </div>
    </>
  );
}
