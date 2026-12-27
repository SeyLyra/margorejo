// Semua tanggal ditampilkan dan dibaca dalam WIB, di mana pun servernya.
const TZ = "Asia/Jakarta";
const part = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("id-ID", { timeZone: TZ, ...options });
  return (d: Date) => f.format(d);
};

export const fmtDate = part({ day: "numeric", month: "long", year: "numeric" });
export const fmtDay = part({ weekday: "long" });
export const fmtShort = part({ day: "2-digit", month: "2-digit", year: "numeric" });
export const fmtDD = part({ day: "2-digit" });
export const fmtMon = part({ month: "short" });
export const fmtYear = part({ year: "numeric" });
export const fmtMonthYear = part({ month: "long", year: "numeric" });
const clock = part({ hour: "2-digit", minute: "2-digit", hour12: false });
export const fmtTime = (d: Date) => `${clock(d).replace(":", ".")} WIB`;

export const rupiah = (n: number) => `${n < 0 ? "-" : ""}Rp${Math.abs(n).toLocaleString("id-ID")}`;

const iso = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
/** Nilai untuk <input type="date"> */
export const toDateInput = (d: Date) => iso.format(d);
/** Nilai untuk <input type="datetime-local"> */
export const toDateTimeInput = (d: Date) => `${iso.format(d)}T${clock(d).replace(".", ":")}`;
export const fromDateInput = (v: string) => new Date(`${v}T00:00:00+07:00`);
export const fromDateTimeInput = (v: string) => new Date(`${v.slice(0, 16)}:00+07:00`);
export const startOfToday = () => fromDateInput(toDateInput(new Date()));

export function ageOf(birth: Date | null) {
  if (!birth) return null;
  const [y, m, d] = toDateInput(birth).split("-").map(Number);
  const [ny, nm, nd] = toDateInput(new Date()).split("-").map(Number);
  return ny - y - (nm < m || (nm === m && nd < d) ? 1 : 0);
}

/** "2026-12" untuk bulan ini (WIB) */
export const thisMonth = () => toDateInput(new Date()).slice(0, 7);
export const isMonth = (v: string) => /^20\d\d-(0[1-9]|1[0-2])$/.test(v);
export const monthName = (m: string) => fmtMonthYear(fromDateInput(`${m}-01`));

/** 0812… menjadi 62812… untuk link wa.me */
export const waNumber = (phone: string) => phone.replace(/^\+/, "").replace(/^0/, "62");

/** NIK / No. KK disamarkan di tabel; angka lengkap hanya di form edit. */
export const maskId = (v: string | null) => (v ? `${v.slice(0, 4)}••••••••${v.slice(-4)}` : "Belum diisi");
