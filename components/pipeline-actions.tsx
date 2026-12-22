"use client";

// Interactive pipeline controls: interview scheduling, offers, and the candidate's responses.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { INTERVIEW_MODES, formatDateTime } from "@/lib/labels";
import { Icon } from "@/components/Icon";
import { CharCount, Chip, NumberInput } from "@/components/inputs";
import { DATE_MAX, MAX, RANGE } from "@/lib/limits";

function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(url: string, method: string, body?: unknown) {
    setBusy(true);
    setError(null);
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    setBusy(false);
    if (!res.ok) {
      setError((await res.json().catch(() => ({}))).error ?? "Something went wrong");
      return false;
    }
    router.refresh();
    return true;
  }
  return { busy, error, run };
}

const ErrorText = ({ error }: { error: string | null }) =>
  error ? <p className="text-sm text-brand-red">{error}</p> : null;

// ---------- Company side ----------

const pad = (n: number) => String(n).padStart(2, "0");
/** Local date as yyyy-mm-dd, the format date inputs use. */
const dateValue = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysFromNow = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};

/** 11 AM and 3 PM on the next two days that aren't Sundays. */
function quickSlots() {
  return [1, 2, 3]
    .map(daysFromNow)
    .filter((d) => d.getDay() !== 0)
    .slice(0, 2)
    .flatMap((d) => {
      const day = d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
      return [
        { label: `${day}, 11 AM`, value: `${dateValue(d)}T11:00` },
        { label: `${day}, 3 PM`, value: `${dateValue(d)}T15:00` },
      ];
    });
}

const JOINING_CHOICES = [
  { label: "In 1 week", days: 7 },
  { label: "In 15 days", days: 15 },
  { label: "In 30 days", days: 30 },
];

export function ScheduleInterviewForm({ applicationId, onDone }: { applicationId: string; onDone?: () => void }) {
  const { busy, error, run } = useAction();
  const [mode, setMode] = useState("IN_PERSON");
  const [location, setLocation] = useState("");
  const [duration, setDuration] = useState("30");
  const [notes, setNotes] = useState("");
  const [slots, setSlots] = useState<string[]>([""]);
  const [quick] = useState(quickSlots);

  function toggleSlot(value: string) {
    const filled = slots.filter(Boolean);
    const next = filled.includes(value) ? filled.filter((s) => s !== value) : [...filled, value];
    if (next.length <= 3) setSlots(next.length ? next : [""]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const filled = slots.filter(Boolean);
    const ok = await run(`/api/applications/${applicationId}/interviews`, "POST", {
      mode,
      location,
      notes,
      durationMins: Number(duration),
      // datetime-local is in the browser's time zone; send as an absolute time
      slots: filled.map((s) => new Date(s).toISOString()),
    });
    if (ok) onDone?.();
  }

  const placeholder = mode === "IN_PERSON" ? "Address / room, e.g. HR office, 2nd floor" : mode === "PHONE" ? "Number you'll call from" : "Google Meet / Zoom link";

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Type</label>
          <select className="input" value={mode} onChange={(e) => setMode(e.target.value)}>
            {INTERVIEW_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label">{mode === "IN_PERSON" ? "Location" : mode === "PHONE" ? "Phone" : "Meeting link"}</label>
          <input className="input" placeholder={placeholder} maxLength={MAX.interviewLocation} value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label">Time options (the candidate picks one)</label>
        <div className="mb-2 flex flex-wrap gap-2">
          {quick.map((q) => (
            <Chip key={q.value} selected={slots.includes(q.value)} onClick={() => toggleSlot(q.value)}>
              {q.label}
            </Chip>
          ))}
        </div>
        <div className="space-y-2">
          {slots.map((s, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="datetime-local"
                max={`${DATE_MAX}T23:59`}
                className="input"
                value={s}
                required={i === 0}
                onChange={(e) => setSlots(slots.map((x, j) => (j === i ? e.target.value : x)))}
              />
              {i > 0 && (
                <button type="button" onClick={() => setSlots(slots.filter((_, j) => j !== i))} className="btn-secondary px-3" aria-label="Remove time">
                  <Icon name="x" />
                </button>
              )}
            </div>
          ))}
        </div>
        {slots.length < 3 && (
          <button type="button" onClick={() => setSlots([...slots, ""])} className="mt-2 text-sm font-medium text-brand-blue">
            + Add another time
          </button>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Duration</label>
          <select className="input" value={duration} onChange={(e) => setDuration(e.target.value)}>
            {[15, 30, 45, 60, 90].map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label">Note for the candidate (optional)</label>
          <input className="input" placeholder="e.g. Bring original certificates" maxLength={MAX.interviewNotes} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </div>
      <ErrorText error={error} />
      <button type="submit" disabled={busy} className="btn-primary">
        {busy ? "Sending..." : "Send interview invite"}
      </button>
    </form>
  );
}

export function InterviewEmployerActions({ interviewId, status }: { interviewId: string; status: string }) {
  const { busy, error, run } = useAction();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {status === "CONFIRMED" && (
        <button disabled={busy} onClick={() => run(`/api/interviews/${interviewId}`, "PATCH", { action: "complete" })} className="btn-secondary px-3 py-1.5 text-xs">
          Mark as done
        </button>
      )}
      <button
        disabled={busy}
        onClick={() => confirm("Cancel this interview?") && run(`/api/interviews/${interviewId}`, "PATCH", { action: "cancel" })}
        className="text-xs font-medium text-slate-500 hover:text-brand-red"
      >
        Cancel interview
      </button>
      <ErrorText error={error} />
    </div>
  );
}

export function OfferForm({
  applicationId,
  initial,
  onDone,
}: {
  applicationId: string;
  initial?: { salaryMonthly: number; joiningDate: string; message: string | null };
  onDone?: () => void;
}) {
  const { busy, error, run } = useAction();
  const [salary, setSalary] = useState(initial?.salaryMonthly.toString() ?? "");
  const [joining, setJoining] = useState(initial?.joiningDate ?? "");
  const [message, setMessage] = useState(initial?.message ?? "");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = await run(`/api/applications/${applicationId}/offer`, "POST", {
      salaryMonthly: Number(salary),
      joiningDate: joining,
      message,
    });
    if (ok) onDone?.();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Monthly salary (₹)</label>
          <NumberInput min={1} max={RANGE.salary.max} className="input" value={salary} onChange={(e) => setSalary(e.target.value)} required />
        </div>
        <div>
          <label className="label">Joining date</label>
          <input type="date" className="input" max={DATE_MAX} value={joining} onChange={(e) => setJoining(e.target.value)} required />
          <div className="mt-2 flex flex-wrap gap-2">
            {JOINING_CHOICES.map((c) => {
              const value = dateValue(daysFromNow(c.days));
              return (
                <Chip key={c.days} selected={joining === value} onClick={() => setJoining(value)}>
                  {c.label}
                </Chip>
              );
            })}
          </div>
        </div>
      </div>
      <div>
        <label className="label">Message (optional)</label>
        <textarea
          className="input min-h-[80px]"
          placeholder="Shift, benefits, documents to bring on day one..."
          maxLength={MAX.message}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <CharCount value={message} max={MAX.message} />
      </div>
      <ErrorText error={error} />
      <button type="submit" disabled={busy} className="btn-accent">
        {busy ? "Sending..." : initial ? "Update offer" : "Send offer"}
      </button>
    </form>
  );
}

export function WithdrawOfferButton({ applicationId }: { applicationId: string }) {
  const { busy, error, run } = useAction();
  return (
    <span>
      <button
        disabled={busy}
        onClick={() => confirm("Withdraw this offer?") && run(`/api/applications/${applicationId}/offer`, "DELETE")}
        className="text-xs font-medium text-slate-500 hover:text-brand-red"
      >
        Withdraw offer
      </button>
      <ErrorText error={error} />
    </span>
  );
}

/** "Schedule interview" / "Send offer" toggles that reveal the matching form. */
/**
 * The company's next step, following the strict pipeline:
 * Applied -> (Move to Screening) -> Screening -> (Schedule interview) -> Interview
 * -> (Mark interview as done) -> (Send offer) -> Offer.
 * Steps that aren't available yet are shown disabled with the reason.
 */
export function NextStepPanel({
  applicationId,
  status,
  interviewDone,
  hasOpenInterview,
  offer,
  initialOpen = null,
}: {
  applicationId: string;
  status: string;
  interviewDone: boolean;
  hasOpenInterview: boolean;
  offer?: { salaryMonthly: number; joiningDate: string; message: string | null } | null;
  /** Form to open straight away (from the stage dropdown) */
  initialOpen?: "interview" | "offer" | null;
}) {
  const { busy, error, run } = useAction();
  const [open, setOpen] = useState<"interview" | "offer" | null>(initialOpen);
  // The dropdown on this page changes ?action= without remounting, so follow it
  useEffect(() => {
    if (initialOpen) setOpen(initialOpen);
  }, [initialOpen]);

  const canInterview = status === "SCREENING" || status === "INTERVIEW";
  const canOffer = (status === "INTERVIEW" && interviewDone) || status === "OFFERED";

  const interviewHint =
    status === "APPLIED"
      ? "Move the candidate to Screening first."
      : status === "OFFERED"
        ? "An offer has already been sent."
        : null;
  const offerHint =
    status === "APPLIED" || status === "SCREENING"
      ? "Schedule and complete an interview first."
      : status === "INTERVIEW" && !interviewDone
        ? hasOpenInterview
          ? 'After the interview, click "Mark as done" above to unlock the offer.'
          : "Schedule an interview and mark it as done first."
        : null;

  return (
    <div className="space-y-4">
      {status === "APPLIED" && (
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={busy} onClick={() => run(`/api/applications/${applicationId}`, "PATCH", { status: "SCREENING" })} className="btn-primary">
            {busy ? "Moving..." : "Move to Screening"}
          </button>
          <span className="text-sm text-slate-500">Start reviewing this candidate.</span>
        </div>
      )}
      <ErrorText error={error} />

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <button
            disabled={!canInterview}
            onClick={() => setOpen(open === "interview" ? null : "interview")}
            className={`${open === "interview" ? "btn-primary" : "btn-secondary"} w-full disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Icon name="calendar" className="mr-1.5 h-4 w-4" />
            {status === "INTERVIEW" ? "Schedule another interview" : "Schedule interview"}
          </button>
          {!canInterview && interviewHint && <p className="mt-1 text-xs text-slate-500">{interviewHint}</p>}
        </div>
        <div>
          <button
            disabled={!canOffer}
            onClick={() => setOpen(open === "offer" ? null : "offer")}
            className={`${open === "offer" ? "btn-primary" : "btn-secondary"} w-full disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {offer ? "Edit offer" : "Send offer"}
          </button>
          {!canOffer && offerHint && <p className="mt-1 text-xs text-slate-500">{offerHint}</p>}
        </div>
      </div>

      {open === "interview" && canInterview && <ScheduleInterviewForm applicationId={applicationId} onDone={() => setOpen(null)} />}
      {open === "offer" && canOffer && <OfferForm applicationId={applicationId} initial={offer ?? undefined} onDone={() => setOpen(null)} />}
    </div>
  );
}

// ---------- Candidate side ----------

export function PickInterviewSlot({ interviewId, slots }: { interviewId: string; slots: { id: string; startsAt: string }[] }) {
  const { busy, error, run } = useAction();
  const [picked, setPicked] = useState<string | null>(null);
  const upcoming = slots.filter((s) => new Date(s.startsAt).getTime() > Date.now());

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-brand-navy">Pick a time that works for you:</p>
      <div className="flex flex-col gap-2">
        {upcoming.map((s) => (
          <label
            key={s.id}
            className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 text-sm ${
              picked === s.id ? "border-brand-blue bg-brand-blue/5" : "border-slate-200 hover:border-brand-blue"
            }`}
          >
            <input type="radio" name="slot" className="accent-brand-blue" checked={picked === s.id} onChange={() => setPicked(s.id)} />
            {formatDateTime(s.startsAt)}
          </label>
        ))}
        {upcoming.length === 0 && <p className="text-sm text-slate-500">All offered times have passed.</p>}
      </div>
      <ErrorText error={error} />
      <div className="flex flex-wrap items-center gap-3">
        <button
          disabled={busy || !picked}
          onClick={() => run(`/api/interviews/${interviewId}`, "PATCH", { action: "confirm", slotId: picked })}
          className="btn-primary disabled:opacity-50"
        >
          Confirm time
        </button>
        <button
          disabled={busy}
          onClick={() => run(`/api/interviews/${interviewId}`, "PATCH", { action: "request_other_times" })}
          className="text-sm font-medium text-slate-500 hover:text-brand-navy"
        >
          None of these work, ask for other times
        </button>
      </div>
    </div>
  );
}

export function RespondToOffer({ applicationId }: { applicationId: string }) {
  const { busy, error, run } = useAction();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3">
        <button
          disabled={busy}
          onClick={() => confirm("Accept this offer?") && run(`/api/applications/${applicationId}/offer`, "PATCH", { response: "ACCEPT" })}
          className="btn bg-brand-green text-white hover:brightness-95"
        >
          Accept offer
        </button>
        <button
          disabled={busy}
          onClick={() => confirm("Decline this offer? This can't be undone.") && run(`/api/applications/${applicationId}/offer`, "PATCH", { response: "DECLINE" })}
          className="btn-secondary"
        >
          Decline
        </button>
      </div>
      <ErrorText error={error} />
    </div>
  );
}
