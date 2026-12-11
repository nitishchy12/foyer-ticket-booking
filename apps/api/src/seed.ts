import { database, settings } from "./config";
import { emailSchema, passwordSchema, nameSchema, hashPassword } from "./auth";
import type { PrismaClient } from "@prisma/client";
async function provision(db: PrismaClient, inputs: NodeJS.ProcessEnv) {
  const email = emailSchema.parse(inputs.ADMIN_EMAIL);
  const name = nameSchema.parse(inputs.ADMIN_NAME ?? "Event administrator");
  const password = passwordSchema.parse(inputs.ADMIN_PASSWORD);
  const user = await db.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name,
      passwordHash: await hashPassword(password),
      role: "ADMIN",
    },
  });
  if (user.role !== "ADMIN")
    throw Error("Email belongs to an ordinary account.");
}
async function demo(db: PrismaClient) {
  const listings = [
    ["NIGHT", "Midnight Sessions", "The Courtyard", "Concert", "850.00", 48],
    [
      "FORM",
      "Design Assembly",
      "Glasshouse Hall",
      "Conference",
      "1200.00",
      120,
    ],
    ["STAGE", "A Room of One’s Own", "Studio Theatre", "Theatre", "650.00", 28],
    ["RUN", "Sunday Track Club", "East Park", "Sports", "150.00", 80],
    ["PRINT", "Small Press Fair", "Paper Mill", "Other", "0.00", 60],
    [
      "JAZZ",
      "After Hours Quartet",
      "The Listening Room",
      "Concert",
      "450.00",
      0,
    ],
  ] as const;
  for (const [
    index,
    [code, name, venue, category, ticketPrice, seats],
  ] of listings.entries()) {
    const startsAt = new Date();
    startsAt.setUTCDate(startsAt.getUTCDate() + 7 + 3 * index);
    startsAt.setUTCHours(13, 30, 0, 0);
    const eventCode = "FOYER-" + code;
    await db.event.upsert({
      where: { eventCode },
      update: {},
      create: {
        eventCode,
        name,
        venue,
        category,
        ticketPrice,
        startsAt,
        seatsAvailable: seats,
        totalSeats: seats,
      },
    });
  }
}
export async function seed(
  db: PrismaClient,
  command: string[],
  inputs: NodeJS.ProcessEnv,
) {
  if (command.length === 0) return provision(db, inputs);
  if (command.length === 1 && command[0] === "--demo") return demo(db);
  throw Error("Unknown seed command.");
}
if (require.main === module) {
  const db = database(settings().DATABASE_URL);
  seed(db, process.argv.slice(2), process.env)
    .catch(() => {
      console.error(
        "Provisioning failed. Check the database, seed arguments and administrator inputs. An ordinary account cannot be promoted.",
      );
      process.exitCode = 1;
    })
    .finally(() => db.$disconnect());
}
