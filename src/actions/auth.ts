"use server";
import { redirect } from "next/navigation";
import { createSession, destroySession, limitAttempts, logActivity } from "@/lib/auth";
import { db } from "@/lib/db";
import { guard, text, UserError, type FormState } from "@/lib/form";
import { hashPassword, verifyPassword } from "@/lib/password";

let dummyHash: Promise<string> | undefined;

export async function login(_: FormState, fd: FormData) {
  return guard(async () => {
    const username = text(fd, "username", "NIK", { max: 50 }).toLowerCase().replace(/\s/g, "");
    const password = text(fd, "password", "Kata sandi", { max: 200 });
    const succeeded = await limitAttempts(username, 5, 30);
    const user = await db.user.findUnique({ where: { username } });
    const valid = await verifyPassword(password, user?.passwordHash ?? (await (dummyHash ??= hashPassword("-"))));
    if (!user || !valid || !user.active) throw new UserError("NIK atau kata sandi salah.");
    if (user.role !== "ADMIN_IT") throw new UserError("Akses ditolak. Dashboard hanya untuk Admin IT.");
    await succeeded();
    await createSession(user.id);
    await logActivity(user.name, "Masuk ke dashboard");
    redirect("/admin");
  });
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
