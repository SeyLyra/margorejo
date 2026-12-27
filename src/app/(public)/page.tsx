import Link from "next/link";
import { ArrowRightIcon, CalendarDotsIcon, CaretRightIcon, ClipboardTextIcon, ClockIcon, FileTextIcon, HouseIcon, ImagesIcon, MapPinIcon, MegaphoneIcon, UsersThreeIcon } from "@phosphor-icons/react/ssr";
import { HeroSlides } from "@/components/hero-slides";
import { Slider } from "@/components/slider";
import { Badge, DateBox, Empty, SeeAll, Stat } from "@/components/ui";
import { getPopulation, getSettings, publicPhotos, upcomingWhere } from "@/lib/data";
import { db } from "@/lib/db";
import { fmtTime } from "@/lib/format";

export default async function Home() {
  const [s, pop, posts, events, active, hero, photos] = await Promise.all([
    getSettings(),
    getPopulation(),
    db.post.findMany({ where: { status: "PUBLISHED" }, orderBy: [{ date: "desc" }, { id: "desc" }], take: 3 }),
    db.event.findMany({ where: upcomingWhere(), orderBy: { startsAt: "asc" }, take: 3 }),
    db.event.count({ where: upcomingWhere() }),
    db.document.findMany({ where: { ...publicPhotos, isHero: true }, orderBy: { id: "asc" }, take: 12 }),
    db.document.findMany({ where: publicPhotos, orderBy: { id: "desc" }, take: 12 }),
  ]);
  return (
    <>
      <section className="relative h-72 overflow-hidden bg-navy sm:h-[26rem] xl:h-[32rem] 2xl:h-[38rem]">
        <HeroSlides photos={hero.map((p) => ({ id: p.id, title: p.title, src: `/api/files/${p.fileId}` }))} />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black via-black/45 via-35% to-transparent to-65%" />
        <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden className="pointer-events-none absolute bottom-0 h-1/3 w-full">
          <path d="M0 145 C120 190 250 200 420 200 L0 200Z M420 200 C640 195 720 20 1000 0 V200Z" fill="#fdb813" />
          <path d="M0 160 C120 197 250 200 400 200 L0 200Z M480 200 C690 190 760 45 1000 22 V200Z" fill="#fff" />
        </svg>
        <div className="pointer-events-none absolute bottom-12 left-5 max-w-[80%] text-white drop-shadow-lg sm:bottom-14 sm:left-8 xl:left-12 xl:bottom-20">
          <p className="text-xl font-bold sm:text-3xl">{s.heroTitle}</p>
          <h1 className="text-2xl leading-tight font-extrabold text-[#ffd91a] sm:text-4xl xl:text-5xl">{s.siteName}</h1>
          <p className="mt-1 text-sm font-medium italic sm:text-lg">{s.heroText}</p>
        </div>
        <p className="absolute right-6 bottom-4 xl:right-12 xl:bottom-6 hidden -rotate-6 border-b-3 border-red-600 text-center font-script text-2xl leading-tight whitespace-pre-line text-[#14399a] lg:block">{s.heroSlogan}</p>
      </section>

      <div className="grid gap-4 p-4 sm:px-8 xl:gap-6 xl:px-12 xl:py-6">
        <section aria-label="Ringkasan" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat tone="blue" icon={<UsersThreeIcon size={44} weight="fill" />} value={String(pop.households)} label="Jumlah KK" />
          <Stat tone="green" icon={<UsersThreeIcon size={44} weight="fill" />} value={String(pop.total)} label="Jumlah Warga" />
          <Stat tone="orange" icon={<HouseIcon size={44} weight="fill" />} value={`${pop.domiciledPct}%`} label="Warga Domisili" />
          <Stat tone="purple" icon={<CalendarDotsIcon size={44} weight="fill" />} value={active ? "Aktif" : "–"} label="Kegiatan RT" />
        </section>

        <div className="grid items-start gap-4 lg:grid-cols-[1.15fr_1fr]">
          <div className="grid min-w-0 gap-4">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between bg-[#0a49b8] px-4 py-3 text-white">
                <h2 className="flex items-center gap-2 font-bold"><MegaphoneIcon size={22} weight="fill" /> Informasi Terbaru</h2>
                <SeeAll href="/informasi" className="text-white" />
              </div>
              {posts.length === 0 && <Empty>Belum ada informasi.</Empty>}
              <ul className="divide-y divide-line px-3">
                {posts.map((p) => (
                  <li key={p.id}>
                    <Link href={`/informasi/${p.id}`} className="group flex items-center gap-4 py-3">
                      <DateBox date={p.date} />
                      <div className="min-w-0 flex-1">
                        <Badge value={p.type} />
                        <h3 className="mt-0.5 font-bold group-hover:text-brand">{p.title}</h3>
                        <p className="truncate text-sm text-soft">{p.content}</p>
                      </div>
                      <CaretRightIcon size={18} className="shrink-0 text-brand" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card p-3">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-bold"><ImagesIcon size={22} weight="fill" className="text-[#5b3fd0]" /> Galeri Foto</h2>
                <SeeAll href="/galeri" />
              </div>
              {photos.length === 0 ? <Empty>Belum ada foto.</Empty> : (
                <Slider label="Galeri foto">
                  {photos.map((p) => (
                    <img key={p.id} src={`/api/files/${p.fileId}`} alt={p.title} loading="lazy" className="h-28 w-[calc((100%-0.5rem)/2)] shrink-0 snap-start rounded-lg object-cover sm:w-[calc((100%-1.5rem)/4)]" />
                  ))}
                </Slider>
              )}
            </section>
          </div>

          <div className="grid gap-4">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between bg-[#0f7a26] px-4 py-3 text-white">
                <h2 className="flex items-center gap-2 font-bold"><ClipboardTextIcon size={22} weight="fill" /> Kegiatan Mendatang</h2>
                <SeeAll href="/informasi?tab=kegiatan" className="text-white" />
              </div>
              {events.length === 0 && <Empty>Belum ada kegiatan mendatang.</Empty>}
              <ul className="divide-y divide-line px-3">
                {events.map((e) => (
                  <li key={e.id}>
                    <Link href={`/kegiatan/${e.id}`} className="group flex items-center gap-3 py-3">
                      <DateBox date={e.startsAt} />
                      {e.imageId && <img src={`/api/files/${e.imageId}`} alt="" className="h-18 w-22 shrink-0 rounded-lg object-cover" />}
                      <div className="text-sm">
                        <h3 className="text-base leading-snug font-bold group-hover:text-brand">{e.title}</h3>
                        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-soft">
                          <span className="flex items-center gap-1"><ClockIcon size={16} /> {fmtTime(e.startsAt)}</span>
                          {e.location && <span className="flex items-center gap-1"><MapPinIcon size={16} weight="fill" /> {e.location}</span>}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card overflow-hidden">
              <h2 className="flex items-center gap-2 bg-[#0b7285] px-4 py-3 font-bold text-white"><FileTextIcon size={22} weight="fill" /> Pelayanan Administrasi</h2>
              <div className="flex items-center justify-between gap-4 p-4">
                <div>
                  <h3 className="font-bold">Butuh layanan administrasi?</h3>
                  <p className="mt-1 mb-4 text-sm">Ajukan permohonan secara online atau hubungi pengurus RT.</p>
                  <Link href="/pelayanan" className="btn">Ajukan Permohonan <ArrowRightIcon /></Link>
                </div>
                <ClipboardTextIcon size={96} weight="duotone" className="shrink-0 text-brand" />
              </div>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
