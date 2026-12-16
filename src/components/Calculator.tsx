"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CATALOG, PROVIDER_LABELS } from "@/lib/catalog";
import { LIMITS } from "@/lib/schema";
import { PROVIDERS, QUALITY_LEVELS, TASK_TYPES, type Quality, type TaskType } from "@/lib/types";

type FieldKey =
  | "modelId"
  | "requestsPerMonth"
  | "avgInputTokens"
  | "avgOutputTokens"
  | "task"
  | "quality"
  | "repeatedPrefixPct"
  | "batchablePct";

interface FormLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  task: TaskType;
  quality: Quality;
  repeatedPrefixPct: string;
  batchablePct: string;
  usesCaching: boolean;
  usesBatch: boolean;
  inferred: Partial<Record<FieldKey, boolean>>;
}

interface Persisted {
  lines: FormLine[];
  description: string;
}

const STORAGE_KEY = "trimline:form:v1";

const TASK_NAMES: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

const QUALITY_NAMES: Record<Quality, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

let counter = 0;
const newId = () => `l${Date.now().toString(36)}${(counter++).toString(36)}`;

function blankLine(): FormLine {
  return {
    id: newId(),
    label: "",
    modelId: "gpt-4o",
    requestsPerMonth: "50000",
    avgInputTokens: "1500",
    avgOutputTokens: "400",
    task: "chat",
    quality: "good_enough",
    repeatedPrefixPct: "40",
    batchablePct: "0",
    usesCaching: false,
    usesBatch: false,
    inferred: {},
  };
}

function toNumber(s: string): number {
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

export function Calculator() {
  const router = useRouter();
  const [lines, setLines] = useState<FormLine[]>(() => [blankLine()]);
  const [description, setDescription] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [aiState, setAiState] = useState<"idle" | "loading">("idle");
  const [aiMessage, setAiMessage] = useState<{ kind: "ok" | "warn"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Restore saved form state after mount (localStorage is unavailable during server render).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Persisted;
        if (Array.isArray(saved.lines) && saved.lines.length > 0) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from an external store
          setLines(saved.lines);
          setDescription(typeof saved.description === "string" ? saved.description : "");
        }
      }
    } catch {
      /* storage blocked or corrupt: start fresh */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, description } satisfies Persisted));
    } catch {
      /* ignore quota or privacy-mode errors */
    }
  }, [lines, description, hydrated]);

  function patch(id: string, changes: Partial<FormLine>, touched?: FieldKey) {
    setLines((ls) =>
      ls.map((l) => {
        if (l.id !== id) return l;
        const inferred = { ...l.inferred };
        if (touched) delete inferred[touched]; // user confirmed this value
        return { ...l, ...changes, inferred };
      }),
    );
  }

  async function runIntake() {
    setAiMessage(null);
    setAiState("loading");
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: description }),
      });
      const data = (await res.json()) as
        | { ok: true; lines: IntakeApiLine[]; notes: string }
        | { ok: false; message: string };
      if (!data.ok) {
        setAiMessage({ kind: "warn", text: data.message });
        return;
      }
      setLines(
        data.lines.map((l) => ({
          id: newId(),
          label: l.label,
          modelId: l.modelId,
          requestsPerMonth: String(l.requestsPerMonth),
          avgInputTokens: String(l.avgInputTokens),
          avgOutputTokens: String(l.avgOutputTokens),
          task: l.task,
          quality: l.quality,
          repeatedPrefixPct: String(Math.round(l.repeatedPrefixShare * 100)),
          batchablePct: String(Math.round(l.batchableShare * 100)),
          usesCaching: false,
          usesBatch: false,
          inferred: Object.fromEntries(
            Object.entries(l.inferred).map(([k, v]) => [k === "repeatedPrefixShare" ? "repeatedPrefixPct" : k === "batchableShare" ? "batchablePct" : k, v]),
          ),
        })),
      );
      setAiMessage({
        kind: "ok",
        text: `Filled in ${data.lines.length} line${data.lines.length === 1 ? "" : "s"}. Please review: fields tagged "AI guess" were estimated, not stated by you. ${data.notes}`,
      });
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setAiMessage({ kind: "warn", text: "Couldn't reach the AI intake. Please use the form below; the results are identical." });
    } finally {
      setAiState("idle");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = lines.map((l) => ({
      id: l.id,
      label: l.label.trim(),
      modelId: l.modelId,
      requestsPerMonth: Math.round(toNumber(l.requestsPerMonth)),
      avgInputTokens: Math.round(toNumber(l.avgInputTokens)),
      avgOutputTokens: Math.round(toNumber(l.avgOutputTokens)),
      task: l.task,
      quality: l.quality,
      repeatedPrefixShare: Math.min(1, Math.max(0, toNumber(l.repeatedPrefixPct) / 100)),
      batchableShare: Math.min(1, Math.max(0, toNumber(l.batchablePct) / 100)),
      usesCaching: l.usesCaching,
      usesBatch: l.usesBatch,
    }));
    if (payload.some((p) => Number.isNaN(p.requestsPerMonth) || Number.isNaN(p.avgInputTokens) || Number.isNaN(p.avgOutputTokens) || Number.isNaN(p.repeatedPrefixShare) || Number.isNaN(p.batchableShare))) {
      setError("Every number field needs a number.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines: payload }),
      });
      const data = (await res.json()) as { ok: boolean; id?: string; message?: string };
      if (!res.ok || !data.ok || !data.id) {
        setError(data.message ?? "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      router.push(`/r/${data.id}`);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  const anyInferred = lines.some((l) => Object.values(l.inferred).some(Boolean));

  return (
    <div className="space-y-8">
      <section aria-labelledby="intake-h" className="rounded-2xl border border-rule bg-card p-5 sm:p-7">
        <h2 id="intake-h" className="font-display text-2xl font-bold">
          1. Describe your workload in plain English
        </h2>
        <p className="mt-1 text-muted">Skip the token maths. We&apos;ll draft the form for you to check. Optional.</p>
        <label htmlFor="desc" className="sr-only">
          Workload description
        </label>
        <textarea
          id="desc"
          className="field mt-4 min-h-28"
          maxLength={LIMITS.maxDescription}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={EXAMPLE}
          aria-describedby="desc-help"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" className="btn btn-primary" disabled={aiState === "loading" || description.trim().length < 10} onClick={runIntake}>
            {aiState === "loading" ? "Reading…" : "Fill the form for me"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setDescription(EXAMPLE)}>
            Try an example
          </button>
          <span id="desc-help" className="num text-sm text-muted">
            {description.length}/{LIMITS.maxDescription}. Don&apos;t paste secrets or customer data.
          </span>
        </div>
        <div aria-live="polite" className="mt-3">
          {aiMessage && (
            <p className={`rounded-lg px-3 py-2 text-sm ${aiMessage.kind === "ok" ? "bg-save-soft text-ink" : "bg-spend-soft text-ink"}`}>{aiMessage.text}</p>
          )}
        </div>
      </section>

      <form ref={formRef} onSubmit={submit} aria-labelledby="form-h" className="space-y-5 scroll-mt-6">
        <div>
          <h2 id="form-h" className="font-display text-2xl font-bold">
            2. Check your workload
          </h2>
          <p className="mt-1 text-muted">
            One line per job. Labels are visible on the public report, so leave company names out.
            {anyInferred && <strong className="text-ink"> Values tagged “AI guess” are estimates. Edit anything that looks off.</strong>}
          </p>
        </div>

        {lines.map((l, i) => (
          <LineEditor
            key={l.id}
            index={i}
            line={l}
            canRemove={lines.length > 1}
            onChange={(c, t) => patch(l.id, c, t)}
            onRemove={() => setLines((ls) => ls.filter((x) => x.id !== l.id))}
          />
        ))}

        <div className="flex flex-wrap items-center gap-3">
          {lines.length < LIMITS.maxLines && (
            <button type="button" className="btn btn-ghost" onClick={() => setLines((ls) => [...ls, blankLine()])}>
              + Add another line
            </button>
          )}
          <button
            type="button"
            className="text-sm text-muted underline underline-offset-4 hover:text-ink"
            onClick={() => {
              setLines([blankLine()]);
              setDescription("");
              setAiMessage(null);
            }}
          >
            Reset form
          </button>
        </div>

        <div aria-live="polite">{error && <p className="rounded-lg bg-spend-soft px-3 py-2 text-sm">{error}</p>}</div>

        <button type="submit" className="btn btn-primary w-full text-lg sm:w-auto" disabled={submitting}>
          {submitting ? "Crunching the numbers…" : anyInferred ? "Looks right: show my savings" : "Show my savings"}
        </button>
        <p className="text-sm text-muted">No account needed. We only ask for your email after you&apos;ve seen the results.</p>
      </form>
    </div>
  );
}

interface IntakeApiLine {
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  task: TaskType;
  quality: Quality;
  repeatedPrefixShare: number;
  batchableShare: number;
  inferred: Record<string, boolean>;
}

function Tag({ show }: { show?: boolean }) {
  if (!show) return null;
  return <span className="ml-2 rounded bg-commit-soft px-1.5 py-0.5 text-xs font-semibold text-commit">AI guess</span>;
}

function LineEditor(props: {
  index: number;
  line: FormLine;
  canRemove: boolean;
  onChange: (c: Partial<FormLine>, touched?: FieldKey) => void;
  onRemove: () => void;
}) {
  const { line: l, index, onChange } = props;
  const p = `l${index}`;
  const lbl = "block text-sm font-semibold";
  return (
    <fieldset className="rounded-2xl border border-rule bg-card p-5 sm:p-6">
      <legend className="px-2 font-display text-lg font-bold">Line {index + 1}</legend>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <label htmlFor={`${p}-label`} className={lbl}>
            Name (optional)
          </label>
          <input id={`${p}-label`} className="field mt-1" maxLength={LIMITS.maxLabel} value={l.label} placeholder="e.g. Support bot" onChange={(e) => onChange({ label: e.target.value })} />
        </div>
        <div className="sm:col-span-1 lg:col-span-2">
          <label htmlFor={`${p}-model`} className={lbl}>
            Model you use today
            <Tag show={l.inferred.modelId} />
          </label>
          <select id={`${p}-model`} className="field mt-1" value={l.modelId} onChange={(e) => onChange({ modelId: e.target.value }, "modelId")}>
            {PROVIDERS.map((prov) => (
              <optgroup key={prov} label={PROVIDER_LABELS[prov]}>
                {CATALOG.filter((m) => m.provider === prov).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.legacy ? " (older)" : ""}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={`${p}-req`} className={lbl}>
            Requests per month
            <Tag show={l.inferred.requestsPerMonth} />
          </label>
          <input id={`${p}-req`} className="field num mt-1" inputMode="numeric" value={l.requestsPerMonth} onChange={(e) => onChange({ requestsPerMonth: e.target.value }, "requestsPerMonth")} />
        </div>
        <div>
          <label htmlFor={`${p}-in`} className={lbl}>
            Avg input tokens / request
            <Tag show={l.inferred.avgInputTokens} />
          </label>
          <input id={`${p}-in`} className="field num mt-1" inputMode="numeric" value={l.avgInputTokens} onChange={(e) => onChange({ avgInputTokens: e.target.value }, "avgInputTokens")} />
        </div>
        <div>
          <label htmlFor={`${p}-out`} className={lbl}>
            Avg output tokens / request
            <Tag show={l.inferred.avgOutputTokens} />
          </label>
          <input id={`${p}-out`} className="field num mt-1" inputMode="numeric" value={l.avgOutputTokens} onChange={(e) => onChange({ avgOutputTokens: e.target.value }, "avgOutputTokens")} />
        </div>

        <div>
          <label htmlFor={`${p}-task`} className={lbl}>
            Task type
            <Tag show={l.inferred.task} />
          </label>
          <select id={`${p}-task`} className="field mt-1" value={l.task} onChange={(e) => onChange({ task: e.target.value as TaskType }, "task")}>
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_NAMES[t]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${p}-q`} className={lbl}>
            Quality requirement
            <Tag show={l.inferred.quality} />
          </label>
          <select id={`${p}-q`} className="field mt-1" value={l.quality} onChange={(e) => onChange({ quality: e.target.value as Quality }, "quality")}>
            {QUALITY_LEVELS.map((q) => (
              <option key={q} value={q}>
                {QUALITY_NAMES[q]}
              </option>
            ))}
          </select>
        </div>
        <div className="hidden lg:block" aria-hidden="true" />

        <div>
          <label htmlFor={`${p}-prefix`} className={lbl}>
            Repeated prefix, % of input
            <Tag show={l.inferred.repeatedPrefixPct} />
          </label>
          <input id={`${p}-prefix`} className="field num mt-1" inputMode="numeric" value={l.repeatedPrefixPct} aria-describedby={`${p}-prefix-h`} onChange={(e) => onChange({ repeatedPrefixPct: e.target.value }, "repeatedPrefixPct")} />
          <p id={`${p}-prefix-h`} className="mt-1 text-xs text-muted">System prompt and shared context that is identical every call. Needed for caching.</p>
        </div>
        <div>
          <label htmlFor={`${p}-batch`} className={lbl}>
            Requests that can wait 24h, %
            <Tag show={l.inferred.batchablePct} />
          </label>
          <input id={`${p}-batch`} className="field num mt-1" inputMode="numeric" value={l.batchablePct} aria-describedby={`${p}-batch-h`} onChange={(e) => onChange({ batchablePct: e.target.value }, "batchablePct")} />
          <p id={`${p}-batch-h`} className="mt-1 text-xs text-muted">Nightly jobs, backfills, reports. Needed for batch pricing.</p>
        </div>
        <div className="space-y-2 pt-1 sm:col-span-2 lg:col-span-1">
          <p className="text-sm font-semibold">Already doing this?</p>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="h-5 w-5" checked={l.usesCaching} onChange={(e) => onChange({ usesCaching: e.target.checked })} />
            Prompt caching is on
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="h-5 w-5" checked={l.usesBatch} onChange={(e) => onChange({ usesBatch: e.target.checked })} />
            Using a batch API
          </label>
        </div>
      </div>
      {props.canRemove && (
        <button type="button" className="mt-4 text-sm text-muted underline underline-offset-4 hover:text-ink" onClick={props.onRemove}>
          Remove line {index + 1}
        </button>
      )}
    </fieldset>
  );
}
