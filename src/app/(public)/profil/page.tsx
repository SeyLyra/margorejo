import { PageShell } from "@/components/page-shell";
import { getSettings } from "@/lib/data";

export const metadata = { title: "Profil RT" };
export default async function Page() {
  const s = await getSettings();
  return (
    <PageShell title="Profil RT" intro={s.address}>
      <div className="max-w-2xl leading-relaxed whitespace-pre-line">{s.profile}</div>
    </PageShell>
  );
}
