import Link from "next/link";
import { EnvelopeSimpleIcon, FacebookLogoIcon, HouseIcon, WhatsappLogoIcon, YoutubeLogoIcon } from "@phosphor-icons/react/ssr";
import { PublicNav } from "@/components/public-nav";
import { getSettings, logoUrl } from "@/lib/data";
import { fmtYear } from "@/lib/format";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  const social = [
    { href: s.whatsapp && `https://wa.me/${s.whatsapp}`, label: "WhatsApp", color: "bg-[#1fae54]", Icon: WhatsappLogoIcon },
    { href: s.facebook, label: "Facebook", color: "bg-[#1669d9]", Icon: FacebookLogoIcon },
    { href: s.youtube, label: "YouTube", color: "bg-[#d81616]", Icon: YoutubeLogoIcon },
    { href: s.email && `mailto:${s.email}`, label: "Email", color: "bg-[#4b6fa5]", Icon: EnvelopeSimpleIcon },
  ].filter((x) => x.href);

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col bg-[#f8fbff] shadow-xl">
      <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-white to-[#eaf3ff] px-4 py-3 sm:px-8">
        <Link href="/" className="flex items-center gap-3 sm:gap-5">
          <img src={logoUrl(s)} alt="Logo" className="h-14 w-auto sm:h-20" />
          <span>
            <span className="block text-lg leading-tight font-bold sm:text-2xl">{s.siteName}</span>
            <span className="block text-xs text-soft sm:text-sm">{s.address}</span>
          </span>
        </Link>
        <p className="hidden -rotate-6 border-b-2 border-red-600 px-2 text-center font-script text-xl leading-tight whitespace-pre-line text-[#14399a] md:block">{s.tagline}</p>
      </header>
      <PublicNav />
      <main className="flex-1">{children}</main>
      <footer className="relative mt-8 overflow-hidden bg-navy text-white">
        <svg viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden className="absolute top-0 right-0 hidden h-full w-72 md:block">
          <path d="M0 100 C120 90 200 10 400 0 L400 14 C230 26 150 95 60 100Z" fill="#fdb813" />
          <path d="M60 100 C150 95 230 26 400 14 V100Z" fill="#0a3a96" />
        </svg>
        <div className="relative flex flex-wrap items-center justify-between gap-4 px-4 py-5 sm:px-8">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex items-center gap-3">
              <HouseIcon size={30} weight="fill" className="shrink-0" />
              <div><strong className="text-sm">{s.siteName}</strong><p className="text-xs">{s.address}</p></div>
            </div>
            <p className="text-xs sm:border-l sm:border-white/40 sm:pl-6">© {fmtYear(new Date())} {s.shortName}</p>
          </div>
          <div className="flex items-center gap-2.5">
            {social.map(({ href, label, color, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={`rounded-full p-1.5 ${color}`}><Icon size={22} weight="fill" /></a>
            ))}
            <Link href="/login" className="rounded-md bg-navy/70 px-2 py-1 text-xs hover:underline">Login Pengurus</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
