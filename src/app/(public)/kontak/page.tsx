import { PageShell } from "@/components/page-shell";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Kontak" };
export default async function Page() {
  const s = await getSettings();
  const rows: [string, React.ReactNode][] = [["Alamat", s.address]];
  if (s.serviceHours) rows.push(["Jam layanan", s.serviceHours]);
  if (s.whatsapp) rows.push(["WhatsApp", <a key="w" className="link" href={`https://wa.me/${s.whatsapp}`}>+{s.whatsapp}</a>]);
  if (s.email) rows.push(["Email", <a key="e" className="link" href={`mailto:${s.email}`}>{s.email}</a>]);
  return (
    <PageShell title="Kontak">
      <dl className="card grid max-w-2xl divide-y divide-line px-5">
        {rows.map(([k, v]) => <div key={k} className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr]"><dt className="font-semibold">{k}</dt><dd>{v}</dd></div>)}
      </dl>
    </PageShell>
  );
}
