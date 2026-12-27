import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/page-shell";
import { Badge } from "@/components/ui";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const post = Number.isSafeInteger(id) ? await db.post.findFirst({ where: { id, status: "PUBLISHED" } }) : null;
  if (!post) notFound();
  return (
    <PageShell title={post.title}>
      <p className="-mt-3 mb-5 flex items-center gap-3 text-sm text-soft"><Badge value={post.type} /> {fmtDate(post.date)}</p>
      <div className="max-w-2xl leading-relaxed whitespace-pre-line">{post.content}</div>
      <Link href="/informasi" className="link mt-8 inline-block">← Semua informasi</Link>
    </PageShell>
  );
}
