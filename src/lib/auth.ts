import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";
import { can, type Permission } from "./constants";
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

export const getUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { id: digest(token) },
    include: { user: { select: { id: true, name: true, username: true, role: true, active: true, mustChange: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.active) return null;
  return session.user;
});

/** Untuk halaman admin: belum login diarahkan ke /login. */
export async function requireUser() {
  return (await getUser()) ?? redirect("/login");
}

/** Untuk server action: wajib login dan punya hak akses. */
export async function authorize(permission: Permission) {
  const user = await requireUser();
  if (!can(user.role, permission)) throw new UserError("Maaf, akun Anda tidak punya akses untuk ini.");
  return user;
}

export const logActivity = (userName: string, action: string) =>
  db.activityLog.create({ data: { userName, action } });
