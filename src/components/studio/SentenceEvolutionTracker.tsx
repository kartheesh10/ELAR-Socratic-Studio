"use client";

import { CheckCircle2, FastForward, Sparkles, TrendingUp } from "lucide-react";
import type {
  SentenceEvolutionEntry,
  StretchStageConfig,
  StretchStageId,
} from "@/domain/writing";

interface SentenceEvolutionTrackerProps {
  sentenceNumber: number;
  stages: readonly StretchStageConfig[];
  currentStage: StretchStageId;
  isSentenceComplete: boolean;
  evolution: readonly SentenceEvolutionEntry[];
  skippedStages?: readonly StretchStageId[];
}

function renderSentenceWithHighlights(
  sentence: string,
  addedWords: readonly string[],
) {
  if (addedWords.length === 0) {
    return sentence;
  }

  const remaining = new Map<string, number>();
  for (const word of addedWords) {
    const key = word.toLowerCase();
    remaining.set(key, (remaining.get(key) ?? 0) + 1);
  }

  const parts = sentence.split(/([A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*)/g);

  return parts.map((part, index) => {
    const normalized = part.toLowerCase();
    const count = remaining.get(normalized) ?? 0;
    if (count > 0) {
      remaining.set(normalized, count - 1);
      return (
        <mark
          key={`${index}-${part}`}
          className="rounded-xs bg-emerald-100/95 px-0.5 font-semibold text-emerald-950"
        >
          {part}
        </mark>
      );
    }
    return <span key={`${index}-${part}`}>{part}</span>;
  });
}

export function SentenceEvolutionTracker({
  sentenceNumber,
  stages,
  currentStage,
  isSentenceComplete,
  evolution,
  skippedStages = [],
}: SentenceEvolutionTrackerProps) {
  const evolutionByStage = new Map<StretchStageId, SentenceEvolutionEntry>(
    evolution.map((entry) => [entry.stage, entry]),
  );
  const skippedSet = new Set<StretchStageId>(skippedStages);

  // Always show Steps 1–4 Foundation, plus any Steps 5–15 that are completed, current, or skipped
  const visibleStages = stages.filter(
    (stage) =>
      stage.group === "foundation" ||
      evolutionByStage.has(stage.id) ||
      skippedSet.has(stage.id) ||
      stage.id === currentStage,
  );

  return (
    <section
      id="sentence-evolution-tracker"
      aria-labelledby="evolution-tracker-heading"
      className="rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-[0_2px_12px_rgba(28,36,48,0.04)]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="evolution-tracker-heading"
              className="text-sm font-bold text-[#1C2430]"
            >
              Sentence #{sentenceNumber} Evolution
            </h2>
            <p className="text-[11px] text-[#5B6573]">
              Watch your sentence grow richer at each step
            </p>
          </div>
        </div>

        <span className="rounded-full bg-[#F3EFE4] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#3C4655]">
          {evolution.length}{" "}
          {evolution.length === 1 ? "dimension" : "dimensions"}
        </span>
      </div>

      <ol className="mt-4 space-y-2.5">
        {visibleStages.map((stage) => {
          const entry = evolutionByStage.get(stage.id);
          const isSkipped = !entry && skippedSet.has(stage.id);
          const isCurrent = !isSentenceComplete && currentStage === stage.id;
          const isCompleted = Boolean(entry);

          return (
            <li
              key={stage.id}
              data-evolution-stage={stage.id}
              className={`rounded-xl border px-3.5 py-2.5 transition-all ${
                isCompleted
                  ? "border-emerald-200/90 bg-emerald-50/45"
                  : isCurrent
                    ? "border-[#1E3A5F]/40 bg-[#F4F7FA]"
                    : isSkipped
                      ? "border-dashed border-[#DDD5C0] bg-[#FAF8F2]/60 opacity-80"
                      : "border-dashed border-[#E5DEC9] bg-[#FCFBF7]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {isCompleted ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-emerald-700"
                      aria-hidden="true"
                    />
                  ) : isCurrent ? (
                    <Sparkles
                      className="h-3.5 w-3.5 text-[#1E3A5F]"
                      aria-hidden="true"
                    />
                  ) : isSkipped ? (
                    <FastForward
                      className="h-3.5 w-3.5 text-[#7A8494]"
                      aria-hidden="true"
                    />
                  ) : (
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#C8BEA8] text-[9px] font-bold text-[#7A8494]">
                      {stage.stepNumber}
                    </span>
                  )}
                  <span
                    className={`text-xs font-bold ${
                      isCompleted
                        ? "text-emerald-950"
                        : isCurrent
                          ? "text-[#1E3A5F]"
                          : "text-[#6B7280]"
                    }`}
                  >
                    Step {stage.stepNumber}: {stage.shortTitle}
                  </span>
                </div>

                {isCompleted && entry && entry.addedWords.length > 0 && (
                  <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-900">
                    +{entry.addedWords.length}{" "}
                    {entry.addedWords.length === 1 ? "word" : "words"}
                  </span>
                )}
                {isSkipped && (
                  <span className="rounded-md bg-[#EFE9DA] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B7280]">
                    Skipped
                  </span>
                )}
              </div>

              {entry ? (
                <p className="mt-1.5 font-serif text-sm leading-relaxed text-[#1C2430]">
                  &ldquo;
                  {renderSentenceWithHighlights(
                    entry.sentence,
                    entry.addedWords,
                  )}
                  &rdquo;
                </p>
              ) : (
                <p className="mt-1 text-xs italic text-[#7A8494]">
                  {isCurrent
                    ? "Working on this step now..."
                    : isSkipped
                      ? "Skipped as not needed for this sentence."
                      : "Waiting for earlier steps."}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
