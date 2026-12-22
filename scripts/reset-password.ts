// Set a new password for one account, typed privately in the terminal:
//   npm run reset-password -- someone@example.com
// Uses DATABASE_URL from .env, so check which database that is before running it.
import { lookup } from "node:dns/promises";
import { createInterface } from "node:readline";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { MAX } from "../lib/limits";
import { isStrongPassword, PASSWORD_ERROR } from "../lib/password";

/**
 * Connects over IPv4. On networks where IPv6 is broken, Prisma otherwise hangs on the IPv6 address.
 * Neon normally picks the database from the host name, so it has to be named in "options" instead.
 */
async function connect() {
  const url = new URL(process.env.DATABASE_URL ?? "");
  if (url.hostname.endsWith(".neon.tech")) {
    const endpoint = url.hostname.split(".")[0].replace(/-pooler$/, "");
    url.hostname = (await lookup(url.hostname, { family: 4 })).address;
    url.searchParams.set("options", `endpoint=${endpoint}`);
    url.searchParams.set("connect_timeout", "20");
  }
  return new PrismaClient({ datasources: { db: { url: url.toString() } } });
}

let prisma: PrismaClient | undefined;
const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });

function askHidden(question: string) {
  return new Promise<string>((resolve) => {
    process.stdout.write(question);
    // Don't echo what is typed
    (rl as unknown as { _writeToOutput: () => void })._writeToOutput = () => {};
    rl.question("", (answer) => {
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error("Add the email: npm run reset-password -- someone@example.com");

  prisma = await connect();
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, role: true } });
  if (!user) throw new Error(`No account found for ${email}`);
  console.log(`Account found: ${email} (${user.role === "EMPLOYER" ? "Company" : "Student / Professional"} tab)`);

  const password = await askHidden("New password (nothing shows while you type): ");
  if (!isStrongPassword(password)) throw new Error(PASSWORD_ERROR);
  if (password.length > MAX.password) throw new Error(`Password can't be longer than ${MAX.password} characters`);
  if ((await askHidden("Type it again: ")) !== password) throw new Error("The two passwords don't match. Nothing was changed.");

  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(password, 10) } });
  console.log("Password changed. You can log in now.");
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma?.$disconnect();
  });
