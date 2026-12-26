import { HouseIcon, UsersThreeIcon } from "@phosphor-icons/react/ssr";
import { PageShell } from "@/components/page-shell";
import { PopulationChart } from "@/components/population-chart";
import { Stat } from "@/components/ui";
import { getPopulation } from "@/lib/data";

export const metadata = { title: "Data Warga" };
export default async function Page() {
  const p = await getPopulation();
  return (
    <PageShell title="Data Warga" intro="Halaman ini hanya menampilkan jumlah. Nama, NIK, dan alamat warga tidak ditampilkan untuk umum.">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat tone="blue" icon={<UsersThreeIcon size={44} weight="fill" />} value={String(p.households)} label="Jumlah KK" />
        <Stat tone="green" icon={<UsersThreeIcon size={44} weight="fill" />} value={String(p.total)} label="Jumlah Warga" />
        <Stat tone="orange" icon={<HouseIcon size={44} weight="fill" />} value={`${p.domiciledPct}%`} label="Warga Domisili" />
      </div>
      <div className="card mt-4 max-w-xl p-5"><PopulationChart male={p.male} female={p.female} ages={p.ages} /></div>
    </PageShell>
  );
}
