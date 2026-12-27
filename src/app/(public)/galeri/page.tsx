import { PageShell } from "@/components/page-shell";
import { Empty, pageNo, Pager } from "@/components/ui";
import { publicPhotos } from "@/lib/data";
import { db } from "@/lib/db";

export const metadata = { title: "Galeri" };
const SIZE = 24;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const page = pageNo((await searchParams).hal);
  const [total, photos] = await Promise.all([
    db.document.count({ where: publicPhotos }),
    db.document.findMany({ where: publicPhotos, orderBy: { id: "desc" }, skip: (page - 1) * SIZE, take: SIZE }),
  ]);
  return (
    <PageShell title="Galeri">
      {photos.length === 0 && <Empty>Belum ada foto.</Empty>}
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {photos.map((p) => (
          <li key={p.id}>
            <a href={`/api/files/${p.fileId}`} target="_blank" className="group block">
              <img src={`/api/files/${p.fileId}`} alt={p.title} loading="lazy" className="aspect-4/3 w-full rounded-xl object-cover" />
              <span className="mt-1.5 block text-sm font-medium group-hover:text-brand">{p.title}</span>
            </a>
          </li>
        ))}
      </ul>
      <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `/galeri?hal=${p}`} />
    </PageShell>
  );
}
