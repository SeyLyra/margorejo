import { RELATIONS } from "./constants";
import { fromDateInput, toDateInput } from "./format";

export const COLUMNS = ["No KK", "Alamat", "NIK", "Nama", "Jenis Kelamin", "Tanggal Lahir", "Hubungan", "Pekerjaan", "Domisili"] as const;
type Column = (typeof COLUMNS)[number];
export const MAX_ROWS = 2000;

export type ImportRow = {
  noKK: string; address: string; nik: string; name: string; gender: "L" | "P";
  birthDate: Date; relation: string; job: string | null; domiciled: boolean;
};

const norm = (v: unknown) => String(v ?? "").toLowerCase().replace(/[^a-z]/g, "");

function parseDate(v: unknown) {
  let ymd: string | null = null;
  if (v instanceof Date && !Number.isNaN(v.getTime())) ymd = v.toISOString().slice(0, 10);
  const s = String(v ?? "").trim();
  const dmy = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmy) ymd = `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  else if (/^\d{4}-\d{2}-\d{2}$/.test(s)) ymd = s;
  if (!ymd) return null;
  const d = fromDateInput(ymd);
  // toDateInput dibandingkan lagi supaya 31/02 tidak lolos menjadi 3 Maret.
  return !Number.isNaN(d.getTime()) && toDateInput(d) === ymd && d <= new Date() && d.getUTCFullYear() >= 1900 ? d : null;
}

/** Memeriksa semua baris. Kalau ada satu saja yang salah, `rows` tidak boleh dipakai. */
export function parseResidents(sheet: unknown[][]): { rows: ImportRow[]; errors: string[] } {
  const errors: string[] = [];
  const header = (sheet[0] ?? []).map(norm);
  const at = Object.fromEntries(COLUMNS.map((c) => [c, header.indexOf(norm(c))])) as Record<Column, number>;
  const missing = COLUMNS.filter((c) => at[c] < 0 && c !== "Pekerjaan" && c !== "Domisili");
  if (missing.length) return { rows: [], errors: [`Kolom tidak ditemukan: ${missing.join(", ")}. Pakai contoh file yang disediakan.`] };

  const rows: ImportRow[] = [];
  const seen = new Map<string, number>();
  const addressOf = new Map<string, string>();
  sheet.slice(1).forEach((cells, i) => {
    const line = i + 2;
    if (cells.every((c) => c === null || c === undefined || String(c).trim() === "")) return;
    const raw = (c: Column) => (at[c] < 0 ? null : cells[at[c]]);
    const str = (c: Column) => String(raw(c) ?? "").trim();
    const fail = (msg: string) => { errors.push(`Baris ${line}: ${msg}`); };
    const id16 = (c: "NIK" | "No KK") => {
      if (typeof raw(c) === "number") fail(`${c} harus berformat Teks. Excel mengubah angka terakhirnya kalau formatnya Angka.`);
      else if (!/^\d{16}$/.test(str(c).replace(/[\s']/g, ""))) fail(`${c} harus 16 angka.`);
      return str(c).replace(/[\s']/g, "");
    };

    const noKK = id16("No KK"), nik = id16("NIK");
    if (seen.has(nik)) fail(`NIK sama dengan baris ${seen.get(nik)}.`);
    seen.set(nik, line);
    const name = str("Nama");
    if (!name || name.length > 100) fail("Nama wajib diisi, paling panjang 100 huruf.");
    const address = str("Alamat") || addressOf.get(noKK) || "";
    if (!address || address.length > 200) fail("Alamat wajib diisi, paling panjang 200 huruf.");
    addressOf.set(noKK, addressOf.get(noKK) ?? address);
    const g = norm(raw("Jenis Kelamin"));
    const gender = ["l", "lakilaki", "pria"].includes(g) ? "L" : ["p", "perempuan", "wanita"].includes(g) ? "P" : null;
    if (!gender) fail("Jenis Kelamin diisi L atau P.");
    const birthDate = parseDate(raw("Tanggal Lahir"));
    if (!birthDate) fail("Tanggal Lahir tidak valid. Contoh: 17/08/1990.");
    const relation = RELATIONS.find((r) => norm(r) === norm(raw("Hubungan")));
    if (!relation) fail(`Hubungan harus salah satu dari: ${RELATIONS.join(", ")}.`);
    const job = str("Pekerjaan").slice(0, 100) || null;
    const dom = norm(raw("Domisili"));
    if (!["", "ya", "y", "tidak", "t"].includes(dom)) fail("Domisili diisi Ya atau Tidak.");
    if (gender && birthDate && relation) rows.push({ noKK, address, nik, name, gender, birthDate, relation, job, domiciled: !dom.startsWith("t") });
  });
  if (!errors.length && !rows.length) errors.push("File tidak berisi data warga.");
  if (rows.length > MAX_ROWS) errors.push(`Paling banyak ${MAX_ROWS} baris sekali impor.`);
  return { rows, errors };
}
