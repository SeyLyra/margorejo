import { MARITAL, RELATIONS } from "./constants";
import { fromDateInput, toDateInput } from "./format";

export const COLUMNS = ["No KK", "Alamat", "NIK", "Nama", "Jenis Kelamin", "Tanggal Lahir", "Hubungan", "Pekerjaan", "Domisili",
  "Kelompok", "No Urut", "Tempat Lahir", "Status Perkawinan", "Pendidikan", "Penghasilan", "Sumur", "Kamar Mandi", "Jamban"] as const;
type Column = (typeof COLUMNS)[number];
const REQUIRED: Column[] = ["No KK", "Alamat", "NIK", "Nama", "Jenis Kelamin", "Tanggal Lahir", "Hubungan"];
export const MAX_ROWS = 2000;

export type ImportRow = {
  /** No. KK, atau tanda sementara "#baris" untuk keluarga yang nomornya belum ada. */
  kk: string; address: string; nik: string | null; name: string; gender: "L" | "P";
  birthDate: Date | null; relation: string; /** Hanya kolom yang ada di file, supaya data lama tidak ikut terhapus. */
  extra: Partial<{ job: string | null; domiciled: boolean; newcomer: boolean; memberNo: number | null; birthPlace: string | null; marital: string | null; education: string | null; income: number | null }>;
  home: Partial<Record<"well" | "bathroom" | "toilet", boolean | null>>;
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
  const missing = REQUIRED.filter((c) => at[c] < 0);
  if (missing.length) return { rows: [], errors: [`Kolom tidak ditemukan: ${missing.join(", ")}. Pakai contoh file yang disediakan.`] };

  const rows: ImportRow[] = [];
  const seen = new Map<string, number>();
  let family = ""; // keluarga tanpa No. KK yang sedang dibaca
  const addressOf = new Map<string, string>();
  sheet.slice(1).forEach((cells, i) => {
    const line = i + 2;
    if (cells.every((c) => c === null || c === undefined || String(c).trim() === "")) return;
    const raw = (c: Column) => (at[c] < 0 ? null : cells[at[c]]);
    const str = (c: Column) => String(raw(c) ?? "").trim();
    const fail = (msg: string) => { errors.push(`Baris ${line}: ${msg}`); };
    const id16 = (c: "NIK" | "No KK") => {
      if (!str(c)) return null;
      if (typeof raw(c) === "number") fail(`${c} harus berformat Teks. Excel mengubah angka terakhirnya kalau formatnya Angka.`);
      else if (!/^\d{16}$/.test(str(c).replace(/[\s']/g, ""))) fail(`${c} harus 16 angka.`);
      return str(c).replace(/[\s']/g, "");
    };

    const noKK = id16("No KK"), nik = id16("NIK");
    if (nik && seen.has(nik)) fail(`NIK sama dengan baris ${seen.get(nik)}.`);
    if (nik) seen.set(nik, line);
    const relation = RELATIONS.find((r) => norm(r) === norm(raw("Hubungan")));
    if (!relation) fail(`Hubungan harus salah satu dari: ${RELATIONS.join(", ")}.`);
    if (noKK) family = "";
    else if (relation === "Kepala Keluarga") family = `#${line}`;
    else if (!family) fail("No KK kosong, jadi baris ini harus di bawah Kepala Keluarga-nya.");
    const kk = noKK ?? family;
    const name = str("Nama");
    if (!name || name.length > 100) fail("Nama wajib diisi, paling panjang 100 huruf.");
    const address = str("Alamat") || addressOf.get(kk) || "";
    if (!address || address.length > 200) fail("Alamat wajib diisi, paling panjang 200 huruf.");
    addressOf.set(kk, addressOf.get(kk) ?? address);
    const g = norm(raw("Jenis Kelamin"));
    const gender = ["l", "lakilaki", "pria"].includes(g) ? "L" : ["p", "perempuan", "wanita"].includes(g) ? "P" : null;
    if (!gender) fail("Jenis Kelamin diisi L atau P.");
    const birthDate = parseDate(raw("Tanggal Lahir"));
    if (!birthDate && str("Tanggal Lahir")) fail("Tanggal Lahir tidak valid. Contoh: 17/08/1990.");
    const has = (c: Column) => at[c] >= 0;
    const extra: ImportRow["extra"] = {}, home: ImportRow["home"] = {};
    if (has("Pekerjaan")) extra.job = str("Pekerjaan").slice(0, 100) || null;
    if (has("Tempat Lahir")) extra.birthPlace = str("Tempat Lahir").slice(0, 100) || null;
    if (has("Pendidikan")) extra.education = str("Pendidikan").slice(0, 100) || null;
    if (has("Domisili")) {
      const v = norm(raw("Domisili"));
      if (!["", "ya", "y", "tidak", "t", "merantau"].includes(v)) fail("Domisili diisi Ya atau Merantau.");
      extra.domiciled = !["tidak", "t", "merantau"].includes(v);
    }
    if (has("Kelompok")) {
      const v = norm(raw("Kelompok"));
      if (!["", "margorejo", "pendatang"].includes(v)) fail("Kelompok diisi Margorejo atau Pendatang.");
      extra.newcomer = v === "pendatang";
    }
    if (has("Status Perkawinan")) {
      const v = norm(raw("Status Perkawinan"));
      extra.marital = MARITAL.find((m) => norm(m) === v) ?? null;
      if (v && !extra.marital) fail(`Status Perkawinan harus salah satu dari: ${MARITAL.join(", ")}.`);
    }
    const number = (c: Column, max: number) => {
      const v = str(c).replace(/^Rp/i, "").replace(/[.\s]/g, "");
      if (v && (!/^\d+$/.test(v) || Number(v) > max)) fail(`${c} harus angka bulat.`);
      return v ? Number(v) : null;
    };
    if (has("No Urut")) extra.memberNo = number("No Urut", 99);
    if (has("Penghasilan")) extra.income = number("Penghasilan", 2_000_000_000);
    for (const [c, key] of [["Sumur", "well"], ["Kamar Mandi", "bathroom"], ["Jamban", "toilet"]] as const) {
      const v = norm(raw(c));
      if (!has(c) || !v) continue;
      if (!["a", "ada", "t", "tidak", "tidakada"].includes(v)) fail(`${c} diisi Ada atau Tidak.`);
      home[key] = v.startsWith("a");
    }
    if (gender && relation) rows.push({ kk, address, nik, name, gender, birthDate, relation, extra, home });
  });
  if (!errors.length && !rows.length) errors.push("File tidak berisi data warga.");
  if (rows.length > MAX_ROWS) errors.push(`Paling banyak ${MAX_ROWS} baris sekali impor.`);
  return { rows, errors };
}
