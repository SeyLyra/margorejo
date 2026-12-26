import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { pgConfig } from "./pg";

const store = globalThis as unknown as { prisma?: PrismaClient };
const client = () => (store.prisma ??= new PrismaClient({ adapter: new PrismaPg(pgConfig(process.env.DATABASE_URL)) }));

/** Baru tersambung saat pertama dipakai, jadi `next build` tidak butuh DATABASE_URL. */
export const db = new Proxy({} as PrismaClient, {
  get(_, key) {
    const value = Reflect.get(client(), key);
    return typeof value === "function" ? value.bind(client()) : value;
  },
});
