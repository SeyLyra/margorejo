import { decide } from "@/actions/admin";
import { AdminHead, type Query } from "@/components/admin-ui";
import { ActionButton } from "@/components/form";
import { Empty, one, pageNo, Pager } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can, POST_LABEL, TX_LABEL } from "@/lib/constants";
import { db } from "@/lib/db";
import { fmtDate, fmtShort, fmtTime, rupiah } from "@/lib/format";

const SIZE = 25;
export default async function Page({ searchParams }: { searchParams: Query }) {
  const user = await requireUser();
  const q = await searchParams;
  const page = pageNo(q.hal);
  const canApprove = can(user.role, "approve");
  const where = { status: "PENDING" as const };
  const [posts, events, txs, total, logs] = await Promise.all([
    db.post.findMany({ where }), db.event.findMany({ where }), db.transaction.findMany({ where }),
    db.activityLog.count(),
    db.activityLog.findMany({ orderBy: { id: "desc" }, skip: (page - 1) * SIZE, take: SIZE }),
  ]);
  const items = [
    ...txs.map((t) => ({ kind: "transaction", id: t.id, title: t.description, info: `${TX_LABEL[t.type]} ${rupiah(t.amount)} · ${fmtDate(t.date)}`, body: "", by: t.createdBy })),
    ...posts.map((p) => ({ kind: "post", id: p.id, title: p.title, info: `${POST_LABEL[p.type]} · ${fmtDate(p.date)}`, body: p.content, by: p.createdBy })),
    ...events.map((e) => ({ kind: "event", id: e.id, title: e.title, info: `Kegiatan · ${fmtDate(e.startsAt)}, ${fmtTime(e.startsAt)} · ${e.location}`, body: e.description, by: e.createdBy })),
  ];
  return (
    <>
      <AdminHead title="Persetujuan & Riwayat Aktivitas" intro="Data dari Sekretaris dan Bendahara menunggu persetujuan Ketua RT." ok={one(q.ok)} />
      <h2 className="mb-2 text-lg font-bold">Menunggu Persetujuan ({items.length})</h2>
      <div className="card mb-8">
        {items.length === 0 && <Empty>Semua sudah beres.</Empty>}
        <ul className="divide-y divide-line px-4">
          {items.map((i) => (
            <li key={i.kind + i.id} className="flex flex-wrap items-start justify-between gap-3 py-4 text-sm">
              <div className="min-w-0 flex-1"><strong>{i.title}</strong><p>{i.info}</p>{i.body && <p className="mt-1 whitespace-pre-line text-soft">{i.body}</p>}<p className="text-xs text-soft">Diajukan oleh {i.by}</p></div>
              {canApprove && <div className="flex gap-2">
                <ActionButton action={decide} id={i.id} fields={{ kind: i.kind, status: "APPROVED" }} className="btn">Setujui</ActionButton>
                <ActionButton action={decide} id={i.id} fields={{ kind: i.kind, status: "REJECTED" }} confirmText={`Tolak "${i.title}"?`}>Tolak</ActionButton></div>}
            </li>
          ))}
        </ul>
      </div>
      <h2 className="mb-2 text-lg font-bold">Riwayat Aktivitas</h2>
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Waktu</th><th>Pengurus</th><th>Aktivitas</th></tr></thead>
          <tbody>{logs.map((l) => <tr key={l.id}><td className="whitespace-nowrap">{fmtShort(l.createdAt)}, {fmtTime(l.createdAt)}</td><td>{l.userName}</td><td>{l.action}</td></tr>)}</tbody>
        </table>
        {logs.length === 0 && <Empty>Belum ada aktivitas.</Empty>}
        <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `/admin/persetujuan?hal=${p}`} />
      </div>
    </>
  );
}
