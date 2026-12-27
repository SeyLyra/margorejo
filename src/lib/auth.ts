import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { UserError } from "./form";

const COOKIE = "rt_session";
const DAYS = 7;
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + DAYS * 864e5);
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await db.session.create({ data: { id: digest(token), userId, expiresAt } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: (await headers()).get("x-forwarded-proto") === "https",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: digest(token) } });
  jar.delete(COOKIE);
}

/** Portal internal hanya untuk Admin IT, jadi akun dengan peran lain dianggap belum login. */
export const getUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { id: digest(token) },
    include: { user: { select: { id: true, name: true, username: true, role: true, active: true, mustChange: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.active || session.user.role !== "ADMIN_IT") return null;
  return session.user;
});

/** Untuk halaman admin dan server action: belum login diarahkan ke /login. */
export async function requireUser() {
  return (await getUser()) ?? redirect("/login");
}

/**
 * Membatasi percobaan gagal per alamat internet dalam 15 menit. Dicatat sebelum
 * dicek supaya percobaan bersamaan tetap terhitung; panggil hasilnya kalau berhasil.
 */
export async function limitAttempts(scope: string, perIp: number, total = Infinity) {
  const ip = ((await headers()).get("x-forwarded-for") ?? "lokal").split(",")[0].trim().slice(0, 60);
  await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 15 * 60e3) } } });
  const [fromHere, all] = await Promise.all([
    db.loginAttempt.count({ where: { username: scope, ip } }),
    db.loginAttempt.count({ where: { username: scope } }),
  ]);
  if (fromHere >= perIp || all >= total) throw new UserError("Terlalu banyak percobaan. Coba lagi 15 menit lagi.");
  const { id } = await db.loginAttempt.create({ data: { username: scope, ip } });
  return () => db.loginAttempt.deleteMany({ where: { id } });
}

export const logActivity = (userName: string, action: string) =>
  db.activityLog.create({ data: { userName, action } });
