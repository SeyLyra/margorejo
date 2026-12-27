import Link from "next/link";
import { notFound } from "next/navigation";
import { ClockIcon, MapPinIcon } from "@phosphor-icons/react/ssr";
import { PageShell } from "@/components/page-shell";
import { db } from "@/lib/db";
import { fmtDate, fmtDay, fmtTime, toDateInput } from "@/lib/format";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const e = Number.isSafeInteger(id) ? await db.event.findFirst({ where: { id, status: "PUBLISHED" } }) : null;
  if (!e) notFound();
  return (
    <PageShell title={e.title}>
      <div className="grid max-w-2xl gap-4">
        {e.imageId && <img src={`/api/files/${e.imageId}`} alt={e.title} className="max-h-96 w-full rounded-xl object-cover" />}
        <p className="flex items-center gap-2"><ClockIcon size={20} /> {fmtDay(e.startsAt)}, {fmtDate(e.startsAt)}, {fmtTime(e.startsAt)}{e.endsAt && ` sampai ${toDateInput(e.endsAt) === toDateInput(e.startsAt) ? "" : `${fmtDate(e.endsAt)}, `}${fmtTime(e.endsAt)}`}</p>
        {e.location && <p className="flex items-center gap-2"><MapPinIcon size={20} weight="fill" /> {e.location}</p>}
        <div className="leading-relaxed whitespace-pre-line">{e.description}</div>
        <Link href="/informasi?tab=kegiatan" className="link">← Semua kegiatan</Link>
      </div>
    </PageShell>
  );
}
