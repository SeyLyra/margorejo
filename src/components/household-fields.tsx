import type { Household } from "@/generated/prisma/client";
import { Field } from "./ui";

const FACILITIES = [["well", "Sumur"], ["bathroom", "Kamar mandi"], ["toilet", "Jamban"]] as const;

export function HouseholdFields({ h }: { h?: Household }) {
  return (
    <>
      <Field label="No. KK" hint="16 angka, kosongkan kalau belum ada"><input name="noKK" className="input" inputMode="numeric" defaultValue={h?.noKK ?? ""} maxLength={16} /></Field>
      <Field label="Alamat"><input name="address" className="input" defaultValue={h?.address} required maxLength={200} /></Field>
      {FACILITIES.map(([key, label]) => (
        <Field key={key} label={label}>
          <select name={key} className="input" defaultValue={h?.[key] == null ? "" : h[key] ? "ada" : "tidak"}><option value="">Belum diisi</option><option value="ada">Ada</option><option value="tidak">Tidak ada</option></select>
        </Field>
      ))}
    </>
  );
}
