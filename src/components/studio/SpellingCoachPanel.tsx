"use client";

import { useState } from "react";
import { CheckCircle2, HelpCircle, Loader2, SpellCheck, X } from "lucide-react";
import type {
  ClientSpellingIssue,
  SpellingAttemptRecord,
} from "@/domain/writing";
import {
  requestSpellCheckValidate,
  type SpellingValidationResult,
} from "@/lib/spelling/spellingEngine";

interface SpellingCoachPanelProps {
  issue: ClientSpellingIssue;
  record?: SpellingAttemptRecord;
  onRecordAttempt: (
    issue: ClientSpellingIssue,
    attempt: string,
    result: SpellingValidationResult,
  ) => void;
  onDismissWord: (issue: ClientSpellingIssue) => void;
  onClose: () => void;
}

export function SpellingCoachPanel({
  issue,
  record,
  onRecordAttempt,
  onDismissWord,
  onClose,
}: SpellingCoachPanelProps) {
  const [attemptInput, setAttemptInput] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [lastResult, setLastResult] = useState<SpellingValidationResult | null>(
    null,
  );

  const attemptsSoFar = record?.attempts ?? 0;
  const isSolved = Boolean(record?.solved);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = attemptInput.trim();
    if (!trimmed || isValidating) return;

    setIsValidating(true);
    try {
      const nextAttemptNumber = attemptsSoFar + 1;
      const result = await requestSpellCheckValidate(
        issue.word,
        trimmed,
        nextAttemptNumber,
      );
      setLastResult(result);
      onRecordAttempt(issue, trimmed, result);
      if (!result.correct) {
        setAttemptInput("");
      }
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <section
      id="spelling-coach-panel"
      aria-labelledby="spelling-coach-heading"
      className="rounded-2xl border border-rose-300 bg-rose-50/75 p-4 shadow-xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
            <SpellCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <div className="text-[11px] font-bold tracking-wider text-rose-900 uppercase">
              Guided Spelling Check
            </div>
            <h4
              id="spelling-coach-heading"
              className="mt-0.5 text-sm font-bold text-[#1C2430]"
            >
              Word to review:{" "}
              <span className="rounded bg-white px-2 py-0.5 font-serif text-rose-800 underline decoration-rose-500 decoration-wavy">
                {issue.word}
              </span>
            </h4>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close spelling helper"
          className="rounded-lg p-1 text-rose-900/70 hover:bg-rose-200/60 hover:text-rose-950"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isSolved ? (
        <div
          id="spelling-solved-notice"
          className="mt-3 space-y-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950"
        >
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <span>
              Awesome! You spelled &ldquo;{record?.solvedSpelling}&rdquo;
              correctly!
            </span>
          </div>
          <p>
            Now scroll up to your sentence box and{" "}
            <strong>manually replace &ldquo;{issue.word}&rdquo;</strong> with
            your correct spelling so we can revalidate your sentence.
          </p>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <p className="text-xs leading-relaxed text-[#2B3440]">
            Can you figure out how to spell <strong>&ldquo;{issue.word}&rdquo;</strong>{" "}
            correctly? Type your best try below—I will give you step-by-step
            clues if you need help, and I will never silently change your
            sentence.
          </p>

          {/* Progressive Hint Feedback */}
          {lastResult && !lastResult.correct && (
            <div
              id="spelling-hint-feedback"
              className="rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-xs text-[#1C2430]"
            >
              <div className="flex items-center gap-1.5 font-bold text-amber-900">
                <HelpCircle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                <span>{lastResult.feedbackTitle}</span>
              </div>
              <p className="mt-1 leading-relaxed">{lastResult.feedbackMessage}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
            <input
              id="spelling-attempt-input"
              type="text"
              value={attemptInput}
              onChange={(e) => setAttemptInput(e.target.value)}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              autoComplete="off"
              placeholder="Type your spelling attempt..."
              className="min-w-[190px] flex-1 rounded-xl border border-rose-300 bg-white px-3 py-2 font-serif text-sm text-[#1C2430] focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 focus:outline-none"
            />
            <button
              id="spelling-attempt-submit"
              type="submit"
              disabled={isValidating}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A5F] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#152B47] disabled:opacity-60"
            >
              {isValidating && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>{isValidating ? "Checking..." : "Check Spelling"}</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5B6573]">
            <span>
              Attempts on this word: <strong>{attemptsSoFar}</strong>
            </span>
            <button
              id="dismiss-spelling-word"
              type="button"
              onClick={() => onDismissWord(issue)}
              className="rounded-lg border border-[#DDD5C0] bg-white px-2.5 py-1 font-semibold text-[#4B5563] hover:bg-[#F3EFE4]"
            >
              It&apos;s a name or word I meant — Keep as-is
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
