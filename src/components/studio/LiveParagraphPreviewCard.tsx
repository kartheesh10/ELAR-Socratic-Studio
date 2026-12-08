"use client";

import { useState } from "react";
import {
  BookOpenText,
  ChevronDown,
  ChevronUp,
  Compass,
  X,
} from "lucide-react";
import type { AssembledSentence } from "@/domain/writing";
import type { ParagraphCohesionResult } from "@/lib/writing/paragraphCohesion";

interface LiveParagraphPreviewCardProps {
  assembledSentences: readonly AssembledSentence[];
  activeDraft: string;
  nextSentenceNumber: number;
  isSentenceComplete: boolean;
  cohesion: ParagraphCohesionResult;
}

export function LiveParagraphPreviewCard({
  assembledSentences,
  activeDraft,
  nextSentenceNumber,
  isSentenceComplete,
  cohesion,
}: LiveParagraphPreviewCardProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [dismissedNudgeKey, setDismissedNudgeKey] = useState<string | null>(
    null,
  );

  if (assembledSentences.length === 0) {
    return null;
  }

  const trimmedDraft = isSentenceComplete ? "" : activeDraft.trim();
  const currentNudgeKey = `${cohesion.focus}:${cohesion.lockedSentenceCount}:${cohesion.repeatedOpening?.repeatedPhrase ?? ""}`;
  const showNudge = cohesion.shouldShow && dismissedNudgeKey !== currentNudgeKey;

  return (
    <section
      id="live-paragraph-preview-card"
      aria-labelledby="live-paragraph-preview-heading"
      className="rounded-2xl border border-[#DCE4EE] bg-[#FAFBFD] p-4 shadow-[0_2px_10px_rgba(28,36,48,0.03)] sm:px-5 sm:py-4"
    >
      {/* Header + Live Sentence/Word Counts */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1E3A5F] text-white">
            <BookOpenText className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div>
            <h3
              id="live-paragraph-preview-heading"
              className="text-xs font-bold tracking-wide text-[#1E3A5F] uppercase"
            >
              Live Whole-Paragraph Preview
            </h3>
            <p className="text-[11px] text-[#5B6573]">
              Read how your locked sentences flow alongside Sentence #
              {nextSentenceNumber}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            id="live-paragraph-sentence-count"
            className="rounded-lg bg-[#EFE9DA] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1E3A5F]"
          >
            {cohesion.lockedSentenceCount} locked
            {cohesion.hasActiveDraft ? ` + drafting #${nextSentenceNumber}` : ""}
          </span>
          <span
            id="live-paragraph-word-count"
            className="rounded-lg bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#3C4655] ring-1 ring-[#E5DEC9]"
          >
            {cohesion.liveWordCount}{" "}
            {cohesion.liveWordCount === 1 ? "word" : "words"}
          </span>
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-expanded={!collapsed}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DDD5C0] bg-white px-2 py-1 text-[11px] font-semibold text-[#4B5563] hover:bg-[#F3EFE4]"
          >
            <span>{collapsed ? "Show" : "Hide"}</span>
            {collapsed ? (
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            ) : (
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="mt-3 space-y-3">
          {/* Continuous Readable Paragraph Block (Locked vs. Active Draft) */}
          <div className="rounded-xl border border-[#E5DEC9] bg-white px-4 py-3.5">
            <p
              id="live-paragraph-preview-text"
              className="font-serif text-[15px] leading-[1.9] text-[#1C2430]"
            >
              {assembledSentences.map((item, idx) => (
                <span
                  key={item.id}
                  data-locked-sentence-index={idx + 1}
                  className="text-[#1C2430]"
                >
                  {item.sentence.trim()}
                  {idx < assembledSentences.length - 1 ? " " : ""}
                </span>
              ))}
              {trimmedDraft ? (
                <>
                  {" "}
                  <span
                    id="live-draft-sentence-span"
                    className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[#153E6C] underline decoration-sky-400 decoration-dashed decoration-2 underline-offset-4"
                  >
                    {trimmedDraft}
                  </span>
                  <span className="ml-1.5 inline-flex align-middle rounded bg-sky-100 px-1.5 py-0.5 font-sans text-[10px] font-bold tracking-wide text-sky-900 uppercase">
                    Drafting #{nextSentenceNumber}
                  </span>
                </>
              ) : (
                !isSentenceComplete && (
                  <span className="ml-1.5 inline-flex align-middle rounded-md border border-dashed border-sky-300 bg-sky-50/60 px-2 py-0.5 font-sans text-[11px] font-medium text-sky-800">
                    Drafting Sentence #{nextSentenceNumber} below…
                  </span>
                )
              )}
            </p>

            {/* Visual Legend */}
            <div className="mt-2.5 flex flex-wrap items-center gap-3 border-t border-[#F1ECDF] pt-2 text-[11px] text-[#5B6573]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#1C2430]" />
                <span>Locked paragraph ({cohesion.lockedSentenceCount})</span>
              </span>
              {!isSentenceComplete && (
                <span className="inline-flex items-center gap-1.5 text-sky-900">
                  <span className="h-2 w-2 rounded-full bg-sky-500" />
                  <span>
                    Active draft (Sentence #{nextSentenceNumber} — updates live)
                  </span>
                </span>
              )}
            </div>
          </div>

          {/* Optional, Non-Blocking Whole-Paragraph Socratic Check-In */}
          {showNudge && (
            <div
              id="paragraph-cohesion-nudge"
              data-cohesion-focus={cohesion.focus}
              className="flex items-start justify-between gap-3 rounded-xl border border-amber-200/90 bg-amber-50/55 px-3.5 py-2.5"
            >
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-900">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="space-y-0.5 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold tracking-wide text-amber-950 uppercase text-[10px]">
                      Optional Paragraph Check-In · {cohesion.badgeLabel}
                    </span>
                    <span className="text-[11px] text-[#5B6573]">
                      — {cohesion.observation}
                    </span>
                  </div>
                  <p
                    id="paragraph-cohesion-question"
                    className="font-medium leading-relaxed text-[#1C2430]"
                  >
                    {cohesion.guidingQuestion}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDismissedNudgeKey(currentNudgeKey)}
                aria-label="Dismiss paragraph check-in"
                title="Dismiss optional check-in"
                className="shrink-0 rounded-lg p-1 text-[#6B7280] hover:bg-amber-100 hover:text-[#1C2430]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
