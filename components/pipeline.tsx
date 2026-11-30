// Read-only pieces of the hiring pipeline UI (server-safe: no hooks).
import { Icon } from "@/components/Icon";
import {
  CREDENTIAL_STATE,
  PIPELINE,
  credentialState,
  credentialTypeLabel,
  formatDate,
  formatDateTime,
  interviewModeLabel,
  statusInfo,
} from "@/lib/labels";

const STEP_LABEL: Record<string, string> = {
  APPLIED: "Applied",
  SCREENING: "Screening",
  INTERVIEW: "Interview",
  OFFERED: "Offer",
  HIRED: "Hired",
};

type StepEvent = { fromStatus?: string | null; toStatus?: string | null; createdAt: Date };

const shortDate = (d: Date) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

/**
 * Applied → Screening → Interview → Offer → Hired.
 * Full version: tracker with a check mark and the date each step was reached (needs `events`).
 * Compact version: same tracker, smaller and without dates, for list cards.
 */
export function PipelineSteps({
  status,
  compact = false,
  events = [],
}: {
  status: string;
  compact?: boolean;
  events?: StepEvent[];
}) {
  const ended = ["REJECTED", "WITHDRAWN", "DECLINED"].includes(status);

  // How far it got. For ended applications, the stage it was at when it ended.
  let reached = PIPELINE.indexOf(status as any);
  if (status === "DECLINED") reached = PIPELINE.indexOf("OFFERED");
  else if (ended) {
    const endEvent = [...events].reverse().find((e) => e.toStatus === status);
    reached = endEvent?.fromStatus ? PIPELINE.indexOf(endEvent.fromStatus as any) : -1;
  }

  // Date each step was (last) reached
  const reachedOn = (step: string) => {
    const hits = events.filter((e) => e.toStatus === step);
    return hits.length ? hits[hits.length - 1].createdAt : null;
  };
  const endedOn = ended ? reachedOn(status) : null;

  // List cards don't load the history, so an ended application can't show where it stopped: say it in words.
  if (compact && ended && reached < 0) {
    return (
      <p className="text-xs text-slate-500">
        Process ended: <span className="font-medium text-slate-700">{statusInfo(status).label}</span>
      </p>
    );
  }

  // Compact = smaller circles, no dates (for list cards)
  const circle = compact ? "h-5 w-5 text-[10px]" : "h-7 w-7 text-xs";
  const icon = compact ? "h-3 w-3" : "h-3.5 w-3.5";
  const lineTop = compact ? "top-2.5" : "top-3.5";

  return (
    <div>
      <ol className="flex" aria-label={`Hiring progress: ${statusInfo(status).label}`}>
        {PIPELINE.map((step, i) => {
          const hired = status === "HIRED";
          const done = i < reached || (hired && i === reached);
          const current = !ended && !hired && i === reached;
          const stopped = ended && i === reached;
          const date = done || current ? reachedOn(step) : stopped ? endedOn : null;
          const last = i === PIPELINE.length - 1;
          // Line to the next step is "filled" once the next step has been reached
          const lineFilled = i < reached;

          return (
            <li key={step} className="relative flex flex-1 flex-col items-center text-center">
              {!last && (
                <span
                  aria-hidden
                  className={`absolute left-1/2 ${lineTop} h-0.5 w-full ${
                    lineFilled ? (hired ? "bg-brand-green" : "bg-brand-navy") : "bg-slate-200"
                  }`}
                />
              )}
              <span
                className={`relative z-10 flex ${circle} items-center justify-center rounded-full font-bold ${
                  stopped
                    ? "bg-slate-400 text-white"
                    : done
                      ? hired
                        ? "bg-brand-green text-white"
                        : "bg-brand-navy text-white"
                      : current
                        ? "bg-[#E8EBF1] text-brand-navy ring-[3px] ring-brand-navy" // solid, so the line doesn't show through
                        : "bg-white text-slate-400 ring-2 ring-slate-200"
                }`}
              >
                {stopped ? (
                  <Icon name="x" className={icon} strokeWidth={3} />
                ) : done ? (
                  <Icon name="check" className={icon} strokeWidth={3} />
                ) : (
                  i + 1
                )}
              </span>
              <span
                className={`${compact ? "mt-1 text-[11px]" : "mt-1.5 text-xs"} ${
                  current || stopped ? "font-bold text-brand-navy" : done ? "font-medium text-slate-700" : "text-slate-400"
                }`}
              >
                {STEP_LABEL[step]}
              </span>
              <span className={`${compact ? "hidden" : ""} text-[11px] ${current ? "font-semibold text-brand-navy" : "text-slate-400"}`}>
                {current ? (date ? `Since ${shortDate(date)}` : "Now") : date ? shortDate(date) : " "}
              </span>
            </li>
          );
        })}
      </ol>
      {ended && !compact && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span className="font-semibold">{statusInfo(status).label}</span>
          {reached >= 0 && ` at the ${STEP_LABEL[PIPELINE[reached]].toLowerCase()} stage`}
          {endedOn && ` on ${formatDate(endedOn)}`}
        </p>
      )}
    </div>
  );
}

type CredentialLike = {
  id: string;
  type: string;
  name: string;
  number?: string | null;
  issuer?: string | null;
  expiresAt: Date | string | null;
  documentUrl?: string | null;
};

export function CredentialBadge({ c }: { c: CredentialLike }) {
  const key = credentialState(c);
  if (key === "VALID") return null;
  const state = CREDENTIAL_STATE[key];
  return <span className={`badge whitespace-nowrap ${state.className}`}>{state.label}</span>;
}

/** Compact list for applicant cards. Border colour shows valid / expiring / expired. */
export function CredentialChips({ credentials }: { credentials: CredentialLike[] }) {
  if (credentials.length === 0) return <span className="text-xs text-slate-400">No licences added</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {credentials.map((c) => {
        const state = credentialState(c);
        return (
          // White chip; the border colour and a small marker show the licence's state
          <span
            key={c.id}
            className={`badge gap-1.5 border-[1.5px] font-medium ${
              state === "EXPIRED"
                ? "border-red-400 bg-red-50/60 text-slate-700"
                : state === "EXPIRING"
                  ? "border-amber-400 bg-amber-50/60 text-slate-700"
                  : {
                      REGISTRATION: "border-brand-navy/60 bg-white text-brand-navy",
                      CERTIFICATION: "border-sky-400 bg-white text-sky-900",
                      DEGREE: "border-indigo-300 bg-white text-indigo-900",
                    }[c.type] ?? "border-slate-300 bg-white text-slate-700"
            }`}
            title={`${credentialTypeLabel(c.type)} · ${CREDENTIAL_STATE[state].label}`}
          >
            {c.name}
            {state === "EXPIRING" && <span className="font-semibold text-amber-700">Expiring</span>}
            {state === "EXPIRED" && <span className="font-semibold text-brand-red">Expired</span>}
          </span>
        );
      })}
    </div>
  );
}

/** Full table for detail pages. */
export function CredentialList({ credentials }: { credentials: CredentialLike[] }) {
  if (credentials.length === 0) return <p className="text-sm text-slate-400">No licences or certifications added.</p>;
  return (
    <ul className="divide-y divide-slate-100">
      {credentials.map((c) => (
        <li key={c.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
          <div className="min-w-0">
            <p className="text-sm font-medium text-brand-navy">{c.name}</p>
            <p className="text-xs text-slate-500">
              {[credentialTypeLabel(c.type), c.number && `No. ${c.number}`, c.issuer, c.expiresAt && `Valid till ${formatDate(c.expiresAt)}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {c.documentUrl && (
              <a href={c.documentUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-xs text-brand-blue hover:underline">
                View document ↗
              </a>
            )}
          </div>
          <CredentialBadge c={c} />
        </li>
      ))}
    </ul>
  );
}

export function Timeline({
  events,
  viewer,
}: {
  events: { id: string; actor: string; message: string; createdAt: Date }[];
  viewer: "EMPLOYER" | "CANDIDATE";
}) {
  if (events.length === 0) return <p className="text-sm text-slate-400">No activity yet.</p>;
  const who = (actor: string) =>
    actor === viewer ? "You" : actor === "EMPLOYER" ? "Company" : actor === "CANDIDATE" ? "Candidate" : "Aviut";
  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-4">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-brand-blue" />
          <p className="text-sm text-slate-700">{e.message}</p>
          <p className="text-xs text-slate-400">
            {who(e.actor)} · {formatDateTime(e.createdAt)}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function InterviewSummary({
  interview,
}: {
  interview: {
    mode: string;
    location: string | null;
    notes: string | null;
    durationMins: number;
    status: string;
    scheduledAt: Date | null;
    slots: { id: string; startsAt: Date }[];
  };
}) {
  const isLink = interview.location && /^https?:\/\//i.test(interview.location);
  return (
    <div className="space-y-1 text-sm">
      <p className="font-medium text-brand-navy">
        {interviewModeLabel(interview.mode)} interview · {interview.durationMins} min
      </p>
      {interview.status === "CONFIRMED" && interview.scheduledAt && (
        <p className="text-brand-green">Confirmed for {formatDateTime(interview.scheduledAt)}</p>
      )}
      {interview.status === "PROPOSED" && (
        <p className="text-slate-500">
          Waiting for the candidate to pick: {interview.slots.map((s) => formatDateTime(s.startsAt)).join(" / ")}
        </p>
      )}
      {interview.location && (
        <p className="text-slate-600">
          {interview.mode === "IN_PERSON" ? "Where: " : interview.mode === "PHONE" ? "Phone: " : "Link: "}
          {isLink ? (
            <a href={interview.location} target="_blank" rel="noopener noreferrer nofollow" className="text-brand-blue hover:underline">
              {interview.location}
            </a>
          ) : (
            interview.location
          )}
        </p>
      )}
      {interview.notes && <p className="whitespace-pre-line text-slate-500">{interview.notes}</p>}
    </div>
  );
}
