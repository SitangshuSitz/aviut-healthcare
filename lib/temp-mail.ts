// Temporary ("disposable") email services. Refresh the list with `npm run update-temp-mail-list`.
import listed from "@/lib/temp-mail-domains.json";

// Services missing from the public list. Add more here as you find them.
const EXTRA = ["tempmail.com"];

const domains = new Set<string>([...listed, ...EXTRA]);

/** True for a listed domain or anything under it, e.g. "mail.mailinator.com". */
export function isTempMailDomain(domain: string) {
  const parts = domain.toLowerCase().split(".");
  return parts.some((_, i) => i < parts.length - 1 && domains.has(parts.slice(i).join(".")));
}
