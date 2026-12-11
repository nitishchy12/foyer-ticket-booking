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
      TRUST_PROXY_HOPS: z.enum(["0", "1"]).default("0").transform(Number),
      PORT: z.coerce.number().int().min(1).max(65535).default(4000),
      WEB_ORIGIN: z.url().default("http://localhost:5173"),
    })
    .parse(process.env);
}
export function database(connectionString: string) {
  const url = new URL(connectionString);
  const schema = z
    .string()
    .regex(/^[a-z_][a-z0-9_]{0,62}$/)
    .parse(url.searchParams.get("schema") ?? "public");
  // Prisma-generated queries qualify tables, while raw locking queries use search_path.
  const options = url.searchParams.get("options") ?? "";
  url.searchParams.set(
    "options",
    (options + " -csearch_path=" + schema).trim(),
  );
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: url.href }, { schema }),
  });
}
