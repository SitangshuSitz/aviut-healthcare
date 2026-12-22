import { PASSWORD_RULES } from "@/lib/password";

/** Password requirements that tick off as the user types. */
export function PasswordChecklist({ id, password }: { id: string; password: string }) {
  const met = PASSWORD_RULES.filter((rule) => rule.test(password)).length;
  const strong = met === PASSWORD_RULES.length;
  const strength = strong ? "Strong" : met >= 3 ? "Almost there" : "Weak";

  return (
    <div id={id} className="mt-2">
      <ul className="space-y-1 text-xs">
        {PASSWORD_RULES.map((rule) => {
          const ok = rule.test(password);
          return (
            <li key={rule.id} className={`flex items-center gap-2 ${ok ? "text-green-700" : "text-slate-500"}`}>
              <span
                aria-hidden="true"
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold leading-none ${
                  ok ? "border-green-700 bg-green-700 text-white" : "border-slate-300"
                }`}
              >
                {ok ? "✓" : ""}
              </span>
              {rule.label}
              <span className="sr-only">{ok ? "(met)" : "(not met)"}</span>
            </li>
          );
        })}
      </ul>
      <p aria-live="polite" className="mt-2 text-xs text-slate-500">
        {password && (
          <>
            Password strength:{" "}
            <span className={`font-semibold ${strong ? "text-green-700" : met >= 3 ? "text-amber-700" : "text-brand-red"}`}>
              {strength}
            </span>
          </>
        )}
      </p>
    </div>
  );
}
