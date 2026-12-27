import { AdminHead, type Query } from "@/components/admin-ui";
import { Empty, pageNo, Pager } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { fmtShort, fmtTime } from "@/lib/format";

const SIZE = 25;
export default async function Page({ searchParams }: { searchParams: Query }) {
  await requireUser();
  const page = pageNo((await searchParams).hal);
  const [total, logs] = await Promise.all([
    db.activityLog.count(),
    db.activityLog.findMany({ orderBy: { id: "desc" }, skip: (page - 1) * SIZE, take: SIZE }),
  ]);
  return (
    <>
      <AdminHead title="Riwayat Aktivitas" intro="Catatan otomatis. Tidak bisa diubah atau dihapus dari dashboard." />
      <div className="card overflow-x-auto">
        <table className="table">
          <thead><tr><th>Waktu</th><th>Pengguna</th><th>Aktivitas</th></tr></thead>
          <tbody>{logs.map((l) => <tr key={l.id}><td className="whitespace-nowrap">{fmtShort(l.createdAt)}, {fmtTime(l.createdAt)}</td><td>{l.userName}</td><td>{l.action}</td></tr>)}</tbody>
        </table>
        {logs.length === 0 && <Empty>Belum ada aktivitas.</Empty>}
        <Pager page={page} pages={Math.ceil(total / SIZE)} href={(p) => `/admin/riwayat?hal=${p}`} />
      </div>
    </>
  );
}
