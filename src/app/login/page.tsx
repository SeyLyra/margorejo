import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/actions/auth";
import { ActionForm } from "@/components/form";
import { Field } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { getSettings, logoUrl } from "@/lib/data";

export const metadata = { title: "Login Admin IT" };
export default async function Page({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  if (await getUser()) redirect("/admin");
  const s = await getSettings();
  return (
    <main className="grid min-h-screen place-content-center p-4">
      <div className="card w-full max-w-sm p-7">
        <img src={logoUrl(s)} alt="Logo" className="mx-auto h-20" />
        <h1 className="mt-4 text-center text-xl font-bold">Login Admin IT</h1>
        <p className="mb-6 text-center text-sm text-soft">{s.siteName}</p>
        {(await searchParams).ok === "password" && <p role="status" className="mb-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-800">Password berhasil diganti. Silakan login lagi.</p>}
        <ActionForm action={login} submit="Masuk">
          <Field label="NIK" hint="Belum mengatur NIK? Pakai username lama."><input name="username" className="input" required autoComplete="username" autoCapitalize="none" /></Field>
          <Field label="Password"><input name="password" type="password" className="input" required autoComplete="current-password" /></Field>
        </ActionForm>
        <Link href="/" className="link mt-6 block text-center text-sm">Kembali ke Beranda</Link>
      </div>
    </main>
  );
}
