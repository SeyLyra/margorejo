import type { Metadata } from "next";
import "@fontsource-variable/roboto";
import "@fontsource/kaushan-script";
import "./globals.css";
import { getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return { title: { default: s.siteName, template: `%s | ${s.shortName}` }, description: `${s.heroText}. ${s.address}.` };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="antialiased">{children}</body>
    </html>
  );
}
