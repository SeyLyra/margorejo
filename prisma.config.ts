import "dotenv/config";
import { defineConfig } from "prisma/config";
import { directUrl } from "./src/lib/pg";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { seed: "tsx prisma/seed.ts" },
  datasource: { url: directUrl() },
});
