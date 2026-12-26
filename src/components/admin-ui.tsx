import Link from "next/link";

const OK: Record<string, string> = { simpan: "Data berhasil disimpan.", hapus: "Data berhasil dihapus." };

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
  <div className="mb-4 flex gap-2">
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
