import Link from "next/link";
import { deleteOfficial, saveOfficial } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Empty, Field, one } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/constants";
import { db } from "@/lib/db";

export default async function Page({ searchParams }: { searchParams: Query }) {
  const user = await requireUser();
  const q = await searchParams;
  const canEdit = can(user.role, "content");
  const editId = Number(one(q.edit)) || 0;
  const rows = await db.official.findMany({ orderBy: [{ order: "asc" }, { id: "asc" }] });
  const o = rows.find((r) => r.id === editId);
  return (
    <>
      <AdminHead title="Susunan Kepengurusan" intro="Tampil di halaman Susunan Pengurus." ok={one(q.ok)}>{canEdit && <Link className="btn" href="/admin/kepengurusan?baru=1">+ Tambah Pengurus</Link>}</AdminHead>
      {canEdit && (o || one(q.baru) === "1") && (
        <Panel title={o ? "Ubah Pengurus" : "Pengurus Baru"} close="/admin/kepengurusan">
          <ActionForm key={o?.id ?? 0} action={saveOfficial} submit="Simpan" className={FORM_GRID}>
            <input type="hidden" name="id" value={o?.id ?? ""} />
            <Field label="Nama"><input name="name" className="input" defaultValue={o?.name} required maxLength={100} /></Field>
            <Field label="Jabatan"><input name="position" className="input" defaultValue={o?.position} required maxLength={100} /></Field>
            <Field label="Urutan tampil"><input type="number" min={0} max={999} name="order" className="input" defaultValue={o?.order ?? rows.length + 1} required /></Field>
            <Field label="Foto (boleh kosong)"><input type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="input" /></Field>
          </ActionForm>
        </Panel>
      )}
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Urutan</th><th>Nama</th><th>Jabatan</th><th /></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.id}><td>{r.order}</td><td className="font-medium">{r.name}</td><td>{r.position}</td><td className="text-right whitespace-nowrap">{canEdit && <><Link className="link mr-2" href={`/admin/kepengurusan?edit=${r.id}`}>Ubah</Link><ActionButton action={deleteOfficial} id={r.id} confirmText={`Hapus ${r.name}?`} className="btn-danger">Hapus</ActionButton></>}</td></tr>)}</tbody>
        </table>
        {rows.length === 0 && <Empty>Belum ada pengurus.</Empty>}
      </div>
    </>
  );
}
