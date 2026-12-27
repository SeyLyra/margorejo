import Link from "next/link";
import { archiveEvent, archivePost, deleteEvent, deletePost, saveEvent, savePost } from "@/actions/admin";
import { AdminHead, FileField, FORM_GRID, Panel, Tabs, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Badge, Empty, Field, one, pageNo, Pager } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { POST_LABEL, PUBLISH_LABEL } from "@/lib/constants";
import { db } from "@/lib/db";
import { fmtShort, fmtTime, toDateInput, toDateTimeInput } from "@/lib/format";

const SIZE = 20;
export default async function Page({ searchParams }: { searchParams: Query }) {
  await requireUser();
  const q = await searchParams;
  const isEvent = one(q.tab) === "kegiatan";
  const base = isEvent ? "/admin/informasi?tab=kegiatan" : "/admin/informasi?tab=informasi";
  const page = pageNo(q.hal);
  const editId = Number(one(q.edit)) || 0;
  const showForm = (one(q.baru) === "1" || editId > 0);
  const range = { skip: (page - 1) * SIZE, take: SIZE };

  const [post, event, total, rows] = await Promise.all([
    showForm && !isEvent && editId ? db.post.findUnique({ where: { id: editId } }) : null,
    showForm && isEvent && editId ? db.event.findUnique({ where: { id: editId } }) : null,
    isEvent ? db.event.count() : db.post.count(),
    isEvent
      ? db.event.findMany({ orderBy: { startsAt: "desc" }, ...range }).then((r) => r.map((e) => ({ id: e.id, title: e.title, when: `${fmtShort(e.startsAt)}, ${fmtTime(e.startsAt)}`, type: "", status: e.status })))
      : db.post.findMany({ orderBy: [{ date: "desc" }, { id: "desc" }], ...range }).then((r) => r.map((p) => ({ id: p.id, title: p.title, when: fmtShort(p.date), type: p.type as string, status: p.status }))),
  ]);

  return (
    <>
      <AdminHead title="Informasi dan Kegiatan" ok={one(q.ok)}><Link className="btn" href={`${base}&baru=1`}>+ Tambah {isEvent ? "Kegiatan" : "Informasi"}</Link></AdminHead>
      <Tabs items={[{ href: "/admin/informasi", label: "Informasi", on: !isEvent }, { href: "/admin/informasi?tab=kegiatan", label: "Kegiatan", on: isEvent }]} />
      {showForm && !isEvent && (
        <Panel title={post ? "Ubah Informasi" : "Informasi Baru"} close={base}>
          <ActionForm key={post?.id ?? 0} action={savePost} submit="Simpan" className={FORM_GRID}>
            <input type="hidden" name="id" value={post?.id ?? ""} />
            <Field label="Judul" wide><input name="title" className="input" defaultValue={post?.title} required maxLength={150} /></Field>
            <Field label="Jenis"><select name="type" className="input" defaultValue={post?.type}>{Object.entries(POST_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Tanggal"><input type="date" name="date" className="input" defaultValue={toDateInput(post?.date ?? new Date())} required /></Field>
            <Field label="Status" hint="Hanya yang berstatus Terbit terlihat oleh warga"><select name="status" className="input" defaultValue={post?.status}>{Object.entries(PUBLISH_LABEL).filter(([v]) => v !== "CANCELLED").map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Isi" wide><textarea name="content" className="input" rows={7} defaultValue={post?.content} required /></Field>
          </ActionForm>
        </Panel>
      )}
      {showForm && isEvent && (
        <Panel title={event ? "Ubah Kegiatan" : "Kegiatan Baru"} close={base}>
          <ActionForm key={event?.id ?? 0} action={saveEvent} submit="Simpan" className={FORM_GRID}>
            <input type="hidden" name="id" value={event?.id ?? ""} />
            <Field label="Nama kegiatan" wide><input name="title" className="input" defaultValue={event?.title} required maxLength={150} /></Field>
            <Field label="Mulai (WIB)"><input type="datetime-local" name="startsAt" className="input" defaultValue={event ? toDateTimeInput(event.startsAt) : ""} required /></Field>
            <Field label="Selesai (boleh kosong)"><input type="datetime-local" name="endsAt" className="input" defaultValue={event?.endsAt ? toDateTimeInput(event.endsAt) : ""} /></Field>
            <Field label="Tempat (boleh kosong)"><input name="location" className="input" defaultValue={event?.location} maxLength={150} /></Field>
            <Field label="Status" hint="Hanya yang berstatus Terbit terlihat oleh warga"><select name="status" className="input" defaultValue={event?.status}>{Object.entries(PUBLISH_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Keterangan" wide><textarea name="description" className="input" rows={4} defaultValue={event?.description} /></Field>
            <FileField label="Foto (boleh kosong)" name="image" kind="image" />
          </ActionForm>
        </Panel>
      )}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Tanggal</th><th>Judul</th><th>Status</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap">{r.when}</td>
                <td className="min-w-48"><span className="font-medium">{r.title}</span> {r.type && <span className="ml-1"><Badge value={r.type} /></span>}</td>
                <td><Badge value={r.status} /></td>
                <td className="text-right whitespace-nowrap">
                  <Link className="link mr-2" href={`${base}&edit=${r.id}`}>Ubah</Link>
                  {r.status !== "ARCHIVED" && <ActionButton action={isEvent ? archiveEvent : archivePost} id={r.id} confirmText={`Arsipkan "${r.title}"? Warga tidak akan melihatnya lagi.`} className="btn-danger">Arsipkan</ActionButton>}
                  <ActionButton action={isEvent ? deleteEvent : deletePost} id={r.id} confirmText={`Hapus "${r.title}"?`} className="btn-danger">Hapus</ActionButton></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>Belum ada data.</Empty>}
        <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `${base}&hal=${p}`} />
      </div>
    </>
  );
}
