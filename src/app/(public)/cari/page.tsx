import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { one } from "@/components/ui";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Cari" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = one((await searchParams).q).trim().slice(0, 100);
  const status = "PUBLISHED" as const;
  const [posts, events] = q
    ? await Promise.all([
        db.post.findMany({ where: { status, OR: [{ title: { contains: q, mode: "insensitive" } }, { content: { contains: q, mode: "insensitive" } }] }, orderBy: { date: "desc" }, take: 20 }),
        db.event.findMany({ where: { status, OR: [{ title: { contains: q, mode: "insensitive" } }, { description: { contains: q, mode: "insensitive" } }, { location: { contains: q, mode: "insensitive" } }] }, orderBy: { startsAt: "desc" }, take: 20 }),
      ])
    : [[], []];
  const results = [
    ...posts.map((p) => ({ href: `/informasi/${p.id}`, title: p.title, date: p.date })),
    ...events.map((e) => ({ href: `/kegiatan/${e.id}`, title: e.title, date: e.startsAt })),
  ];
  return (
    <PageShell title="Cari">
      <form className="flex max-w-xl gap-2"><input name="q" type="search" aria-label="Kata kunci" defaultValue={q} className="input" placeholder="Contoh: kerja bakti" autoFocus /><button className="btn">Cari</button></form>
      {q && <p className="mt-5 text-sm text-soft">{results.length} hasil untuk “{q}”</p>}
      <ul className="mt-3 grid gap-3">
        {results.map((r) => <li key={r.href}><Link className="link" href={r.href}>{r.title}</Link> <span className="text-sm text-soft">· {fmtDate(r.date)}</span></li>)}
      </ul>
    </PageShell>
  );
}
