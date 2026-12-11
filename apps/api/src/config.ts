import { config } from "dotenv";
import { z } from "zod";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
config({ path: "../../.env", quiet: true });
export function settings() {
  return z
    .object({
      DATABASE_URL: z.url().refine((value) => /^postgres(ql)?:/.test(value)),
      JWT_SECRET: z.string().min(32),
      PORT: z.coerce.number().int().min(1).max(65535).default(4000),
      WEB_ORIGIN: z.url().default("http://localhost:5173"),
    })
    .parse(process.env);
}
export function database(connectionString: string) {
  return new PrismaClient({
    adapter: new PrismaPg(
      { connectionString },
      {
        schema:
          new URL(connectionString).searchParams.get("schema") ?? "public",
      },
    ),
  });
}
