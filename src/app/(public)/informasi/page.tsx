import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { Badge, DateBox, Empty, one, pageNo, Pager } from "@/components/ui";
import { db } from "@/lib/db";
import { fmtTime } from "@/lib/format";

export const metadata = { title: "Informasi & Kegiatan" };
const SIZE = 10;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const events = one(q.tab) === "kegiatan";
  const page = pageNo(q.hal);
  const where = { status: "PUBLISHED" as const };
  const range = { skip: (page - 1) * SIZE, take: SIZE };
  const [total, items] = events
    ? [await db.event.count({ where }), (await db.event.findMany({ where, orderBy: { startsAt: "desc" }, ...range })).map((e) => ({ id: e.id, title: e.title, date: e.startsAt, text: [fmtTime(e.startsAt), e.location].filter(Boolean).join(" · "), type: "" }))]
    : [await db.post.count({ where }), (await db.post.findMany({ where, orderBy: [{ date: "desc" }, { id: "desc" }], ...range })).map((p) => ({ id: p.id, title: p.title, date: p.date, text: p.content, type: p.type as string }))];
  const base = events ? "/informasi?tab=kegiatan&" : "/informasi?";
  return (
    <PageShell title="Informasi & Kegiatan">
      <div className="mb-4 flex gap-2">
        <Link href="/informasi" aria-current={!events} className={events ? "btn-light" : "btn"}>Informasi</Link>
        <Link href="/informasi?tab=kegiatan" aria-current={events} className={events ? "btn" : "btn-light"}>Kegiatan</Link>
      </div>
      <div className="card">
        {items.length === 0 && <Empty>Belum ada data.</Empty>}
        <ul className="divide-y divide-line px-4">
          {items.map((i) => (
            <li key={i.id}>
              <Link href={`/${events ? "kegiatan" : "informasi"}/${i.id}`} className="group flex items-center gap-4 py-3">
                <DateBox date={i.date} />
                <div className="min-w-0">
                  {i.type && <Badge value={i.type} />}
                  <h2 className="font-bold group-hover:text-brand">{i.title}</h2>
                  <p className="truncate text-sm text-soft">{i.text}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `${base}hal=${p}`} />
      </div>
    </PageShell>
  );
}
