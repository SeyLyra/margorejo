import Link from "next/link";
import { archiveOfficial, deleteOfficial, saveOfficial } from "@/actions/admin";
import { AdminHead, FileField, FORM_GRID, Panel, Tabs, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Badge, Empty, Field, one } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { POSITIONS } from "@/lib/constants";
import { db } from "@/lib/db";
import { fmtShort, toDateInput } from "@/lib/format";

const FILTERS = { aktif: "Aktif", arsip: "Arsip", semua: "Semua" };

export default async function Page({ searchParams }: { searchParams: Query }) {
  await requireUser();
  const q = await searchParams;
  const filter = (one(q.tampil) in FILTERS ? one(q.tampil) : "aktif") as keyof typeof FILTERS;
  const editId = Number(one(q.edit)) || 0;
  const [o, rows] = await Promise.all([
    editId ? db.official.findUnique({ where: { id: editId } }) : null,
    db.official.findMany({ where: filter === "semua" ? {} : { archived: filter === "arsip" }, orderBy: [{ order: "asc" }, { id: "asc" }] }),
  ]);
  const known = Object.values(POSITIONS).flat() as string[];
  return (
    <>
      <AdminHead title="Susunan Kepengurusan" intro="Pengurus aktif tampil di halaman Susunan Pengurus (hanya nama, jabatan, dan foto)." ok={one(q.ok)}><Link className="btn" href="/admin/kepengurusan?baru=1">+ Tambah Pengurus</Link></AdminHead>
      {(o || one(q.baru) === "1") && (
        <Panel title={o ? "Ubah Pengurus" : "Pengurus Baru"} close="/admin/kepengurusan">
          <ActionForm key={o?.id ?? 0} action={saveOfficial} submit="Simpan" className={FORM_GRID}>
            <input type="hidden" name="id" value={o?.id ?? ""} />
            <Field label="Nama"><input name="name" className="input" defaultValue={o?.name} required maxLength={160} /></Field>
            <Field label="Jabatan">
              <select name="position" className="input" defaultValue={o?.position ?? ""} required>
                <option value="" disabled>Pilih jabatan</option>
                {o && !known.includes(o.position) && <option>{o.position}</option>}
                {Object.entries(POSITIONS).map(([group, list]) => <optgroup key={group} label={group}>{list.map((p) => <option key={p}>{p}</option>)}</optgroup>)}
              </select>
            </Field>
            <Field label="Mulai masa jabatan (boleh kosong)"><input type="date" name="termStart" className="input" defaultValue={o?.termStart ? toDateInput(o.termStart) : ""} /></Field>
            <Field label="Akhir masa jabatan (boleh kosong)"><input type="date" name="termEnd" className="input" defaultValue={o?.termEnd ? toDateInput(o.termEnd) : ""} /></Field>
            <Field label="Urutan tampil" hint="Kosongkan untuk mengikuti urutan jabatan"><input type="number" min={0} max={999} name="order" className="input" defaultValue={o?.order} /></Field>
            <FileField label="Foto (boleh kosong)" name="photo" kind="image" />
            <Field label="Tugas (boleh kosong)" hint="Hanya terlihat di dashboard" wide><textarea name="duties" rows={3} className="input" defaultValue={o?.duties ?? ""} maxLength={2000} /></Field>
          </ActionForm>
        </Panel>
      )}
      <Tabs items={Object.entries(FILTERS).map(([key, label]) => ({ href: `/admin/kepengurusan?tampil=${key}`, label, on: key === filter }))} />
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Urutan</th><th>Nama</th><th>Jabatan</th><th>Masa Jabatan</th><th>Tugas</th><th /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.order}</td>
                <td className="font-medium"><span className="flex items-center gap-2">{r.photoId && <img src={`/api/files/${r.photoId}`} alt="" loading="lazy" className="size-9 rounded-full object-cover" />}{r.name}{r.archived && <Badge value="ARCHIVED" />}</span></td>
                <td>{r.position}</td>
                <td className="whitespace-nowrap">{r.termStart || r.termEnd ? `${r.termStart ? fmtShort(r.termStart) : "…"} – ${r.termEnd ? fmtShort(r.termEnd) : "sekarang"}` : "-"}</td>
                <td className="min-w-40 whitespace-pre-line">{r.duties ?? "-"}</td>
                <td className="text-right whitespace-nowrap">
                  <Link className="link mr-2" href={`/admin/kepengurusan?edit=${r.id}`}>Ubah</Link>
                  {r.archived
                    ? <ActionButton action={archiveOfficial} id={r.id} fields={{ restore: "1" }}>Aktifkan kembali</ActionButton>
                    : <ActionButton action={archiveOfficial} id={r.id} confirmText={`Arsipkan ${r.name}?`} className="btn-danger">Arsipkan</ActionButton>}
                  <ActionButton action={deleteOfficial} id={r.id} confirmText={`Hapus permanen ${r.name}?`} className="btn-danger">Hapus</ActionButton>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty>Tidak ada pengurus di sini.</Empty>}
      </div>
    </>
  );
}
