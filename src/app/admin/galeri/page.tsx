import { addDocument, addPhoto, deleteDocument, deletePhoto, toggleHero } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, Tabs, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Empty, Field, one } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/constants";
import { db } from "@/lib/db";
import { fmtShort } from "@/lib/format";

export default async function Page({ searchParams }: { searchParams: Query }) {
  const user = await requireUser();
  const q = await searchParams;
  const canEdit = can(user.role, "content");
  const isDoc = one(q.tab) === "dokumen";
  const photos = isDoc ? [] : await db.photo.findMany({ orderBy: { id: "desc" } });
  const docs = isDoc ? await db.document.findMany({ orderBy: { id: "desc" } }) : [];
  return (
    <>
      <AdminHead title="Galeri Foto / Arsip Dokumen" ok={one(q.ok)} />
      <Tabs items={[{ href: "/admin/galeri", label: "Foto", on: !isDoc }, { href: "/admin/galeri?tab=dokumen", label: "Dokumen", on: isDoc }]} />
      {canEdit && !isDoc && (
        <Panel title="Unggah Foto">
          <ActionForm action={addPhoto} submit="Unggah" className={FORM_GRID}>
            <Field label="Judul"><input name="title" className="input" required maxLength={150} /></Field>
            <Field label="Foto" hint="JPG, PNG, atau WebP, maksimal 4 MB"><input type="file" name="file" accept="image/jpeg,image/png,image/webp" className="input" required /></Field>
            <label className="col-span-full flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="isHero" className="size-4" /> Tampilkan di banner Beranda (paling banyak 12 foto, bergeser otomatis)</label>
          </ActionForm>
        </Panel>
      )}
      {canEdit && isDoc && (
        <Panel title="Unggah Dokumen">
          <ActionForm action={addDocument} submit="Unggah" className={FORM_GRID}>
            <Field label="Judul"><input name="title" className="input" required maxLength={150} /></Field>
            <Field label="File" hint="PDF, DOCX, XLSX, atau gambar, maksimal 4 MB"><input type="file" name="file" accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png,.webp" className="input" required /></Field>
            <label className="col-span-full flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="isPublic" className="size-4" /> Boleh diunduh semua orang (kosongkan jika hanya untuk pengurus)</label>
          </ActionForm>
        </Panel>
      )}
      {!isDoc && (photos.length === 0 ? <Empty>Belum ada foto.</Empty> : (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {photos.map((p) => (
            <li key={p.id} className="card overflow-hidden">
              <img src={`/api/files/${p.fileId}`} alt={p.title} loading="lazy" className="aspect-4/3 w-full object-cover" />
              <div className="p-3 text-sm"><p className="font-medium">{p.title}</p>
                {canEdit && <div className="mt-2 flex flex-wrap gap-1">
                  <ActionButton action={toggleHero} id={p.id} className="rounded-lg px-2 py-1 font-semibold text-brand hover:bg-[#eaf1fd]">{p.isHero ? "Lepas dari banner" : "Jadikan banner"}</ActionButton>
                  <ActionButton action={deletePhoto} id={p.id} confirmText={`Hapus foto "${p.title}"?`} className="btn-danger">Hapus</ActionButton></div>}
              </div>
            </li>
          ))}
        </ul>
      ))}
      {isDoc && (
        <div className="card overflow-x-auto">
          <table className="table">
            <thead><tr><th>Tanggal</th><th>Judul</th><th>Akses</th><th /></tr></thead>
            <tbody>{docs.map((d) => <tr key={d.id}><td>{fmtShort(d.createdAt)}</td><td><a className="link" href={`/api/files/${d.fileId}`}>{d.title}</a></td><td>{d.isPublic ? "Umum" : "Pengurus saja"}</td><td className="text-right">{canEdit && <ActionButton action={deleteDocument} id={d.id} confirmText={`Hapus dokumen "${d.title}"?`} className="btn-danger">Hapus</ActionButton>}</td></tr>)}</tbody>
          </table>
          {docs.length === 0 && <Empty>Belum ada dokumen.</Empty>}
        </div>
      )}
    </>
  );
}
