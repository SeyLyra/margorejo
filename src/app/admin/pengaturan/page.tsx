import { changePassword, createUser, resetPassword, saveSettings, testAlert, toggleUser } from "@/actions/admin";
import { AdminHead, FORM_GRID, Panel, type Query } from "@/components/admin-ui";
import { ActionButton, ActionForm } from "@/components/form";
import { Field, one } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { can, ROLE_LABEL } from "@/lib/constants";
import { getSettings } from "@/lib/data";
import { db } from "@/lib/db";

export default async function Page({ searchParams }: { searchParams: Query }) {
  const user = await requireUser();
  const admin = can(user.role, "settings");
  const s = await getSettings();
  const users = admin ? await db.user.findMany({ orderBy: { id: "asc" }, select: { id: true, name: true, username: true, role: true, active: true } }) : [];
  return (
    <>
      <AdminHead title="Pengaturan" ok={one((await searchParams).ok)} />
      <Panel title="Ganti Password">
        <ActionForm action={changePassword} submit="Ganti Password" className={FORM_GRID}>
          <Field label="Password lama"><input type="password" name="current" className="input" required autoComplete="current-password" /></Field>
          <Field label="Password baru" hint="Minimal 8 karakter"><input type="password" name="next" className="input" required minLength={8} autoComplete="new-password" /></Field>
        </ActionForm>
      </Panel>
      {admin && <>
        <Panel title="Akun Pengurus">
          <div className="mb-6 overflow-x-auto">
            <table className="table">
              <thead><tr><th>Nama</th><th>Username</th><th>Jabatan</th><th>Status</th><th /></tr></thead>
              <tbody>{users.map((u) => <tr key={u.id}><td className="font-medium">{u.name}</td><td>{u.username}</td><td>{ROLE_LABEL[u.role]}</td><td>{u.active ? "Aktif" : "Nonaktif"}</td><td className="text-right">{u.id !== user.id && <><ActionButton action={resetPassword} id={u.id} confirmText={`Buat password baru untuk ${u.name}? Password lama tidak berlaku lagi.`}>Reset Password</ActionButton>{" "}<ActionButton action={toggleUser} id={u.id} confirmText={`${u.active ? "Nonaktifkan" : "Aktifkan"} akun ${u.name}?`}>{u.active ? "Nonaktifkan" : "Aktifkan"}</ActionButton></>}</td></tr>)}</tbody>
            </table>
          </div>
          <h3 className="mb-3 font-bold">Tambah akun</h3>
          <ActionForm action={createUser} submit="Tambah Akun" className={FORM_GRID}>
            <Field label="Nama"><input name="name" className="input" required maxLength={100} /></Field>
            <Field label="Jabatan"><select name="role" className="input" defaultValue="SEKRETARIS">{Object.entries(ROLE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
            <Field label="Username"><input name="username" className="input" required autoCapitalize="none" autoComplete="off" /></Field>
            <Field label="Password" hint="Minimal 8 karakter"><input type="password" name="password" className="input" required minLength={8} autoComplete="new-password" /></Field>
          </ActionForm>
        </Panel>
        <Panel title="Tampilan Portal">
          <ActionForm action={saveSettings} submit="Simpan Pengaturan" className={FORM_GRID}>
            <Field label="Nama portal"><input name="siteName" className="input" defaultValue={s.siteName} required /></Field>
            <Field label="Nama singkat"><input name="shortName" className="input" defaultValue={s.shortName} required /></Field>
            <Field label="Alamat" wide><input name="address" className="input" defaultValue={s.address} /></Field>
            <Field label="Slogan atas"><textarea name="tagline" rows={2} className="input" defaultValue={s.tagline} /></Field>
            <Field label="Slogan banner"><textarea name="heroSlogan" rows={2} className="input" defaultValue={s.heroSlogan} /></Field>
            <Field label="Salam banner"><input name="heroTitle" className="input" defaultValue={s.heroTitle} /></Field>
            <Field label="Teks banner"><input name="heroText" className="input" defaultValue={s.heroText} /></Field>
            <Field label="Profil RT" wide><textarea name="profile" rows={6} className="input" defaultValue={s.profile} /></Field>
            <Field label="WhatsApp" hint="Contoh: 6281234567890"><input name="whatsapp" className="input" defaultValue={s.whatsapp} inputMode="numeric" /></Field>
            <Field label="Email"><input type="email" name="email" className="input" defaultValue={s.email} /></Field>
            <Field label="Link Facebook"><input type="url" name="facebook" className="input" defaultValue={s.facebook} /></Field>
            <Field label="Link YouTube"><input type="url" name="youtube" className="input" defaultValue={s.youtube} /></Field>
            <Field label="Jam layanan"><input name="serviceHours" className="input" defaultValue={s.serviceHours} /></Field>
            <h3 className="col-span-full mt-2 font-bold">Surat</h3>
            <Field label="Kop surat"><textarea name="letterHead" rows={3} className="input" defaultValue={s.letterHead} /></Field>
            <div className="grid gap-4">
              <Field label="Kode nomor surat"><input name="letterCode" className="input" defaultValue={s.letterCode} /></Field>
              <Field label="Tempat di tanggal surat"><input name="letterPlace" className="input" defaultValue={s.letterPlace} /></Field>
            </div>
            <h3 className="col-span-full mt-2 font-bold">Pemberitahuan permohonan baru</h3>
            <Field label="Kirim ke email" hint="Perlu kunci SMTP di server"><input type="email" name="notifyEmail" className="input" defaultValue={s.notifyEmail} /></Field>
            <Field label="Kirim ke WhatsApp" hint="Contoh: 6281234567890. Perlu token Fonnte di server"><input name="notifyWhatsapp" className="input" defaultValue={s.notifyWhatsapp} inputMode="numeric" /></Field>
            <Field label="Ganti logo (boleh kosong)"><input type="file" name="logo" accept="image/jpeg,image/png,image/webp" className="input" /></Field>
          </ActionForm>
          <div className="mt-4 border-t border-line pt-4"><ActionButton action={testAlert} id={1}>Kirim Pemberitahuan Tes</ActionButton></div>
        </Panel>
      </>}
    </>
  );
}
