import Link from "next/link";
import { hasBlob, uploadMax, type UploadKind } from "@/lib/upload";
import { FileInput } from "./file-input";
import { Field } from "./ui";

const OK: Record<string, string> = { simpan: "Data berhasil disimpan.", hapus: "Data berhasil dihapus.", arsip: "Data sudah dipindahkan ke arsip.", surat: "Permohonan selesai. Surat PDF sudah terbit." };

export function AdminHead({ title, intro, ok, children }: { title: string; intro?: string; ok?: string; children?: React.ReactNode }) {
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold">{title}</h1>{intro && <p className="text-sm text-soft">{intro}</p>}</div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
      {ok && OK[ok] && <p role="status" className="mb-4 rounded-lg bg-green-100 px-4 py-2.5 text-sm text-green-900 print:hidden">{OK[ok]}</p>}
    </>
  );
}

export const Tabs = ({ items }: { items: { href: string; label: string; on: boolean }[] }) => (
  <div className="mb-4 flex flex-wrap gap-2">
    {items.map((t) => <Link key={t.href} href={t.href} aria-current={t.on} className={t.on ? "btn" : "btn-light"}>{t.label}</Link>)}
  </div>
);

export const Panel = ({ title, close, children }: { title: string; close?: string; children: React.ReactNode }) => (
  <section className="card mb-5 p-5">
    <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">{title}</h2>{close && <Link href={close} className="link text-sm">Tutup</Link>}</div>
    {children}
  </section>
);

export type Query = Promise<Record<string, string | string[] | undefined>>;
export const FORM_GRID = "grid gap-4 sm:grid-cols-2";

export function FileField({ label, name, kind, required }: { label: string; name: string; kind: UploadKind; required?: boolean }) {
  const max = uploadMax(kind);
  const types = kind === "image" ? "JPG, PNG, atau WebP" : "PDF, DOCX, XLSX, atau gambar";
  return (
    <Field label={label} hint={`${types}, maksimal ${max / 1024 / 1024} MB`}>
      <FileInput name={name} kind={kind} max={max} direct={hasBlob()} required={required} />
    </Field>
  );
}

/** Tabel jumlah warga per kelompok (domisili, merantau, pendatang). */
export const GroupTable = ({ title, first, rows }: { title: string; first: string; rows: { label: string; counts: number[] }[] }) => (
  <section className="card min-w-0 p-4">
    <h2 className="mb-3 font-bold">{title}</h2>
    <div className="overflow-x-auto">
      <table className="table">
        <thead><tr><th>{first}</th>{["Domisili", "Merantau", "Pendatang"].map((g) => <th key={g} className="text-right">{g}</th>)}<th className="text-right">Jumlah</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}><td className="whitespace-nowrap">{r.label}</td>{r.counts.map((n, i) => <td key={i} className="text-right">{n}</td>)}<td className="text-right font-bold">{r.counts.reduce((a, b) => a + b, 0)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);
