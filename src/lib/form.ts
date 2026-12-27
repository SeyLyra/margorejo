export type FormState = { error?: string; success?: string; code?: string; codeLabel?: string } | null;

/** Kesalahan yang pesannya boleh ditampilkan ke pengguna. */
export class UserError extends Error {}

export async function guard(fn: () => Promise<FormState | void>): Promise<FormState> {
  try {
    return (await fn()) ?? null;
  } catch (e) {
    if (e instanceof UserError) return { error: e.message };
    const code = (e as { code?: string })?.code;
    if (code === "P2002") return { error: "Data dengan nomor atau nama yang sama sudah ada." };
    if (code === "P2003") return { error: "Data ini masih terhubung dengan data lain." };
    if (code === "P2025") return { error: "Data tidak ditemukan. Mungkin sudah dihapus." };
    throw e;
  }
}

export function text(fd: FormData, key: string, label: string, opt: { max?: number; optional?: boolean } = {}) {
  const v = String(fd.get(key) ?? "").replace(/\r\n/g, "\n").trim();
  if (!v && !opt.optional) throw new UserError(`${label} wajib diisi.`);
  if (v.length > (opt.max ?? 200)) throw new UserError(`${label} terlalu panjang.`);
  return v;
}

export function choice<T extends string>(fd: FormData, key: string, label: string, values: readonly T[]) {
  const v = String(fd.get(key) ?? "") as T;
  if (!values.includes(v)) throw new UserError(`${label} tidak valid.`);
  return v;
}

export function digits(fd: FormData, key: string, label: string, length: number) {
  const v = text(fd, key, label).replace(/\s/g, "");
  if (!new RegExp(`^\\d{${length}}$`).test(v)) throw new UserError(`${label} harus ${length} angka.`);
  return v;
}

export function whole(fd: FormData, key: string, label: string, min: number, max: number) {
  const v = Number(text(fd, key, label).replace(/[.\s]/g, ""));
  if (!Number.isInteger(v) || v < min || v > max) throw new UserError(`${label} tidak valid.`);
  return v;
}

export function when(fd: FormData, key: string, label: string, parse: (v: string) => Date) {
  const d = parse(text(fd, key, label));
  if (Number.isNaN(d.getTime())) throw new UserError(`${label} tidak valid.`);
  return d;
}

/** Tanggal yang boleh kosong. */
export const whenOptional = (fd: FormData, key: string, label: string, parse: (v: string) => Date) =>
  fd.get(key) ? when(fd, key, label, parse) : null;

export function idOf(fd: FormData) {
  const id = Number(fd.get("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
}
export function mustId(fd: FormData) {
  const id = idOf(fd);
  if (!id) throw new UserError("Data tidak ditemukan.");
  return id;
}
