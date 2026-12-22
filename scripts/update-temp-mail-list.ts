// Refreshes the list of temporary email services that can't be used to sign up:
//   npm run update-temp-mail-list
// Source (public domain): https://github.com/disposable-email-domains/disposable-email-domains
import { writeFileSync } from "node:fs";

const SOURCE =
  "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf";
// Refuse a list that would lock out ordinary users
const NEVER_BLOCK = ["gmail.com", "outlook.com", "hotmail.com", "yahoo.com", "yahoo.co.in", "rediffmail.com", "icloud.com", "zohomail.in"];

async function main() {
  const res = await fetch(SOURCE);
  if (!res.ok) throw new Error(`Download failed (${res.status})`);
  const domains = (await res.text()).split(/\r?\n/).filter(Boolean);

  const odd = domains.find((d) => !/^[a-z0-9.-]+\.[a-z0-9-]+$/.test(d));
  if (odd || domains.length < 1000) throw new Error("The downloaded list looks wrong. Nothing was changed.");
  const real = NEVER_BLOCK.filter((d) => domains.includes(d));
  if (real.length) throw new Error(`The list contains real providers (${real.join(", ")}). Nothing was changed.`);

  writeFileSync("lib/temp-mail-domains.json", JSON.stringify(domains, null, 0).replaceAll(",", ",\n") + "\n");
  console.log(`Saved ${domains.length} domains. Commit and push to use them on the live site.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
