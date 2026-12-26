"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSession, destroySession, logActivity } from "@/lib/auth";
import { db } from "@/lib/db";
import { guard, text, UserError, type FormState } from "@/lib/form";
import { hashPassword, verifyPassword } from "@/lib/password";

let dummyHash: Promise<string> | undefined;

export async function login(_: FormState, fd: FormData) {
  return guard(async () => {
    const username = text(fd, "username", "Username", { max: 50 }).toLowerCase();
    const password = text(fd, "password", "Password", { max: 200 });
    const ip = ((await headers()).get("x-forwarded-for") ?? "lokal").split(",")[0].trim().slice(0, 60);

    const since = new Date(Date.now() - 15 * 60e3);
    await db.loginAttempt.deleteMany({ where: { createdAt: { lt: since } } });
    const [fromHere, total] = await Promise.all([
      db.loginAttempt.count({ where: { username, ip } }),
      db.loginAttempt.count({ where: { username } }),
    ]);
    if (fromHere >= 5 || total >= 30) throw new UserError("Terlalu banyak percobaan. Coba lagi 15 menit lagi.");

    // Dicatat sebelum dicek supaya percobaan bersamaan tetap terhitung.
    const attempt = await db.loginAttempt.create({ data: { username, ip } });
    const user = await db.user.findUnique({ where: { username } });
    const valid = await verifyPassword(password, user?.passwordHash ?? (await (dummyHash ??= hashPassword("-"))));
    if (!user || !valid || !user.active) throw new UserError("Username atau password salah.");

    await db.loginAttempt.deleteMany({ where: { id: attempt.id } });
    await createSession(user.id);
    await logActivity(user.name, "Masuk ke dashboard");
    redirect("/admin");
  });
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
