import { UserIcon } from "@phosphor-icons/react/ssr";
import { PageShell } from "@/components/page-shell";
import { Empty } from "@/components/ui";
import { db } from "@/lib/db";

export const metadata = { title: "Susunan Pengurus" };
export default async function Page() {
  const officials = await db.official.findMany({ where: { archived: false }, orderBy: [{ order: "asc" }, { id: "asc" }] });
  return (
    <PageShell title="Susunan Pengurus" intro="Pengurus yang siap membantu warga.">
      {officials.length === 0 && <Empty>Data pengurus belum diisi.</Empty>}
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {officials.map((o) => (
          <li key={o.id} className="card p-5 text-center">
            {o.photoId
              ? <img src={`/api/files/${o.photoId}`} alt={o.name} className="mx-auto size-24 rounded-full object-cover" />
              : <span className="mx-auto grid size-24 place-items-center rounded-full bg-[#d8e9ff] text-brand"><UserIcon size={52} weight="fill" /></span>}
            <h2 className="mt-3 font-bold">{o.name}</h2>
            <p className="text-sm text-soft">{o.position}</p>
          </li>
        ))}
      </ul>
    </PageShell>
  );
}
