"use client";

import { useId, useState, type ChangeEvent, type InputHTMLAttributes, type SelectHTMLAttributes } from "react";
import { splitSkills } from "@/lib/labels";
import { MAX, RANGE } from "@/lib/limits";

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "inputMode" | "min" | "max" | "maxLength">;

/** Whole numbers only. Browsers ignore maxLength on type="number", so this limits the digits itself. */
export function NumberInput({ min, max, onChange, ...props }: InputProps & { min: number; max: number }) {
  const checkRange = (el: HTMLInputElement | null) => {
    if (!el) return;
    const outside = el.value !== "" && (Number(el.value) < min || Number(el.value) > max);
    el.setCustomValidity(outside ? `Enter a number between ${min} and ${max}` : "");
  };
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    // Drop decimals first, so a pasted "25000.50" becomes 25000 and not 2500050
    const clean = e.target.value.split(".")[0].replace(/\D/g, "").slice(0, String(max).length);
    if (clean !== e.target.value) e.target.value = clean;
    checkRange(e.target);
    onChange?.(e);
  }
  return <input {...props} ref={checkRange} type="text" inputMode="numeric" autoComplete="off" onChange={handleChange} />;
}

/** Eye with lashes: open when the password is visible, lid closed when it's hidden. */
function EyeIcon({ open }: { open: boolean }) {
  const part = "origin-center transition-all duration-300 ease-in-out motion-reduce:transition-none";
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g className={`${part} ${open ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"}`}>
        <path d="M3 13Q12 4.5 21 13Q12 21.5 3 13z" />
        <path d="M6.6 10.3L5.2 8.2M9.3 9.1L8.6 6.6M12 8.7V6M14.7 9.1l.7-2.5M17.4 10.3l1.4-2.1" />
        <path d="M6.6 15.7l-1 1.6M9.3 16.9l-.6 1.8M12 17.3v1.9M14.7 16.9l.6 1.8M17.4 15.7l1 1.6" />
        <circle cx="12" cy="13" r="3.3" strokeWidth={1.2} />
        <circle cx="12" cy="13" r="1.9" fill="currentColor" stroke="none" />
        <circle cx="12.7" cy="12.2" r=".65" fill="white" stroke="none" />
      </g>
      <g className={`${part} ${open ? "-translate-y-1 opacity-0" : "translate-y-0 opacity-100"}`}>
        <path d="M3 11.5Q12 17.5 21 11.5" />
        <path d="M6.6 13.4l-1.3 2.2M9.3 14.2l-.6 2.5M12 14.5v2.6M14.7 14.2l.6 2.5M17.4 13.4l1.3 2.2" />
      </g>
    </svg>
  );
}

/** Password box with an eye button to show or hide what was typed. */
export function PasswordInput({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className={`${className} pr-12`} />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-brand-ink hover:text-brand-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
      >
        <EyeIcon open={visible} />
      </button>
    </div>
  );
}

/** "Type it again" box that says whether the two passwords match. */
export function ConfirmPasswordField({
  label,
  password,
  value,
  onChange,
}: {
  label: string;
  password: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const matches = value === password;
  return (
    <div>
      <label className="label" htmlFor="confirm-password">
        {label}
      </label>
      <PasswordInput
        id="confirm-password"
        autoComplete="new-password"
        aria-describedby="confirm-password-status"
        maxLength={MAX.password}
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
      />
      <p id="confirm-password-status" aria-live="polite" className={`mt-1 text-xs ${matches ? "text-green-700" : "text-brand-red"}`}>
        {value && (matches ? "✓ Passwords match" : "Passwords don't match yet")}
      </p>
    </div>
  );
}

/** Phone numbers: digits, spaces and + - ( ) only. */
export function PhoneInput({ onChange, ...props }: InputProps) {
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const clean = e.target.value.replace(/[^0-9+()\-\s]/g, "");
    if (clean !== e.target.value) e.target.value = clean;
    onChange?.(e);
  }
  return <input {...props} type="tel" maxLength={MAX.phone} onChange={handleChange} />;
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

/** Year dropdown, newest first. A saved year outside the usual list still shows. */
export function YearSelect({ emptyLabel = "Select year", ...props }: SelectProps & { emptyLabel?: string }) {
  const newest = new Date().getFullYear() + 6; // students still studying
  const years = Array.from({ length: newest - 1960 + 1 }, (_, i) => String(newest - i));
  const current = String(props.value ?? props.defaultValue ?? "");
  if (current && !years.includes(current)) years.push(current);
  return (
    <select {...props}>
      <option value="">{emptyLabel}</option>
      {years.map((y) => (
        <option key={y} value={y}>
          {y}
        </option>
      ))}
    </select>
  );
}

/** Years of experience, from "Fresher" up. */
export function ExperienceSelect({ max = RANGE.yearsExperience.max, zeroLabel, ...props }: SelectProps & { max?: number; zeroLabel: string }) {
  return (
    <select {...props}>
      <option value="">Not specified</option>
      {Array.from({ length: max + 1 }, (_, n) => (
        <option key={n} value={n}>
          {n === 0 ? zeroLabel : n === 1 ? "1 year" : `${n} years`}
        </option>
      ))}
    </select>
  );
}

/** Text box that offers matching suggestions while typing. Any other text is fine too. */
export function SuggestInput({ options, ...props }: InputHTMLAttributes<HTMLInputElement> & { options: readonly string[] }) {
  const id = useId();
  return (
    <>
      <input {...props} list={id} />
      <datalist id={id}>
        {options.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>
    </>
  );
}

/** Tap to add or remove items in a comma-separated field. Goes under the text box. */
export function ChipPicker({
  options,
  value,
  max,
  onChange,
}: {
  options: readonly string[];
  value: string | null;
  max: number;
  onChange: (value: string) => void;
}) {
  const items = splitSkills(value);
  const has = (o: string) => items.some((i) => i.toLowerCase() === o.toLowerCase());
  function toggle(o: string) {
    const next = (has(o) ? items.filter((i) => i.toLowerCase() !== o.toLowerCase()) : [...items, o]).join(", ");
    if (next.length <= max) onChange(next);
  }
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {options.map((o) => (
        <Chip key={o} selected={has(o)} onClick={() => toggle(o)}>
          {has(o) ? "✓" : "+"} {o}
        </Chip>
      ))}
    </div>
  );
}

export function Chip({ selected, onClick, children }: { selected?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium ${
        selected ? "border-brand-blue bg-brand-blue text-white" : "border-slate-300 bg-white text-slate-700 hover:border-brand-blue"
      }`}
    >
      {children}
    </button>
  );
}

/** Search form that applies dropdowns and tick boxes straight away. Text boxes still wait for Enter or Search. */
export function FilterForm({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <form
      method="get"
      className={className}
      onChange={(e) => {
        const el = e.target as unknown as HTMLElement;
        if (el instanceof HTMLSelectElement || (el instanceof HTMLInputElement && el.type === "checkbox")) {
          e.currentTarget.requestSubmit();
        }
      }}
    >
      {children}
    </form>
  );
}

/** "120 / 2000" under long text boxes, so it's clear why typing stops. */
export function CharCount({ value, max }: { value: string | null; max: number }) {
  const length = value?.length ?? 0;
  return (
    <p className={`mt-1 text-right text-xs ${length >= max ? "text-brand-red" : "text-slate-500"}`}>
      {length} / {max}
    </p>
  );
}
