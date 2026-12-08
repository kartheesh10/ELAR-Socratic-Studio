"use client";

import {
  Award,
  CheckCircle2,
  PlusCircle,
  Sparkles,
  Wand2,
} from "lucide-react";
import type {
  SentenceEvolutionEntry,
  SentenceProgressMetrics,
  StretchStageConfig,
  StretchStageId,
} from "@/domain/writing";

interface CompletionSummaryCardProps {
  sentenceNumber: number;
  originalSentence: string;
  finalSentence: string;
  evolution: readonly SentenceEvolutionEntry[];
  skippedStages: readonly StretchStageId[];
  metrics: SentenceProgressMetrics;
  stages: readonly StretchStageConfig[];
  onAddToParagraph: () => void;
  onContinuePolishing: () => void;
  onStartOver: () => void;
}

export function CompletionSummaryCard({
  sentenceNumber,
  originalSentence,
  finalSentence,
  evolution,
  skippedStages,
  metrics,
  stages,
  onAddToParagraph,
  onContinuePolishing,
  onStartOver,
}: CompletionSummaryCardProps) {
  const stageName = (id: StretchStageId) =>
    stages.find((s) => s.id === id)?.shortTitle ?? id;

  const practicedIds = Array.from(
    new Set([
      ...evolution.map((e) => e.stage),
      ...metrics.completedDimensions,
    ]),
  );
  const skippedIds = Array.from(
    new Set([...skippedStages, ...metrics.skippedDimensions]),
  );

  const vocabUpgrades = Array.from(
    new Set([
      ...metrics.vocabularyImprovements,
      ...evolution.flatMap((e) => e.addedWords),
    ]),
  ).slice(0, 12);

  const spellingCorrectedCount =
    metrics.spellingCorrectedIndependently.length +
    metrics.spellingCorrectedWithHints.length;
  const grammarCorrectedCount =
    metrics.grammarCorrectedIndependently.length +
    metrics.grammarCorrectedWithHints.length;
  const independentCount =
    metrics.spellingCorrectedIndependently.length +
    metrics.grammarCorrectedIndependently.length;
  const assistedCount =
    metrics.spellingCorrectedWithHints.length +
    metrics.grammarCorrectedWithHints.length;

  return (
    <section
      id="completion-summary-card"
      aria-labelledby="completion-summary-heading"
      className="space-y-4 rounded-2xl border border-emerald-300 bg-[#FAFDFB] p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Award className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <span className="text-[11px] font-bold tracking-wider text-emerald-900 uppercase">
              Sentence #{sentenceNumber} Completion Summary
            </span>
            <h4
              id="completion-summary-heading"
              className="text-base font-bold text-[#1C2430]"
            >
              Look how much your own writing grew!
            </h4>
          </div>
        </div>
      </div>

      {/* Accepted Core Baseline vs Final Student Sentence */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-[#E5DEC9] bg-white p-3.5">
          <div className="text-[11px] font-bold tracking-wide text-[#5B6573] uppercase">
            Accepted Core Baseline Sentence
          </div>
          <p
            id="summary-original-sentence"
            className="mt-1.5 font-serif text-sm leading-relaxed text-[#3C4655]"
          >
            &ldquo;{metrics.acceptedCoreSentence || originalSentence || finalSentence}&rdquo;
          </p>
          {metrics.firstSubmittedDraft &&
            metrics.firstSubmittedDraft.trim() !==
              (metrics.acceptedCoreSentence || originalSentence || finalSentence).trim() && (
              <p className="mt-2 border-t border-[#EFE9DA] pt-1.5 text-[11px] text-[#6B7280]">
                First Stage 1 draft (learning history):{" "}
                <span className="font-serif italic">
                  &ldquo;{metrics.firstSubmittedDraft}&rdquo;
                </span>
              </p>
            )}
        </div>

        <div className="rounded-xl border border-emerald-300 bg-emerald-50/55 p-3.5">
          <div className="text-[11px] font-bold tracking-wide text-emerald-900 uppercase">
            Your Final Submitted Sentence
          </div>
          <p
            id="summary-final-sentence"
            className="mt-1.5 font-serif text-sm font-semibold leading-relaxed text-[#1C2430]"
          >
            &ldquo;{finalSentence}&rdquo;
          </p>
        </div>
      </div>

      {/* Dimensions Practiced & Skipped */}
      <div className="space-y-2 rounded-xl border border-[#E5DEC9] bg-white p-3.5">
        <div className="text-[11px] font-bold tracking-wide text-[#1E3A5F] uppercase">
          Dimensions Practiced ({practicedIds.length})
        </div>
        <div className="flex flex-wrap gap-1.5">
          {practicedIds.map((id) => (
            <span
              key={id}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900"
            >
              <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
              {stageName(id)}
            </span>
          ))}
          {skippedIds.map((id) => (
            <span
              key={`skip-${id}`}
              className="inline-flex items-center rounded-lg bg-[#F3EFE4] px-2 py-0.5 text-xs text-[#6B7280]"
            >
              Skipped: {stageName(id)}
            </span>
          ))}
        </div>

        {vocabUpgrades.length > 0 && (
          <div className="pt-2">
            <div className="text-[11px] font-bold tracking-wide text-[#5B6573] uppercase">
              Vocabulary Improvements Added
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {vocabUpgrades.map((word) => (
                <span
                  key={word}
                  className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 font-serif text-xs font-semibold text-sky-900"
                >
                  <Sparkles className="h-3 w-3 text-sky-600" aria-hidden="true" />
                  {word}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Spelling, Grammar & Independence Stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E5DEC9] bg-white p-2.5 text-center">
          <div className="font-mono text-lg font-bold text-[#1C2430]">
            {spellingCorrectedCount}
          </div>
          <div className="text-[11px] text-[#5B6573]">Spelling Corrected</div>
        </div>
        <div className="rounded-xl border border-[#E5DEC9] bg-white p-2.5 text-center">
          <div className="font-mono text-lg font-bold text-[#1C2430]">
            {grammarCorrectedCount}
          </div>
          <div className="text-[11px] text-[#5B6573]">Grammar Corrected</div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-2.5 text-center">
          <div className="font-mono text-lg font-bold text-emerald-900">
            {independentCount}
          </div>
          <div className="text-[11px] text-emerald-900">Independent Fixes</div>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-2.5 text-center">
          <div className="font-mono text-lg font-bold text-amber-950">
            {assistedCount}
          </div>
          <div className="text-[11px] text-amber-950">With Hints ({metrics.hintsRequested} hints)</div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          id="add-sentence-to-paragraph"
          type="button"
          onClick={onAddToParagraph}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-emerald-800"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>Add Sentence to My Paragraph</span>
        </button>

        <button
          id="continue-polishing-button"
          type="button"
          onClick={onContinuePolishing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#1E3A5F]/30 bg-white px-4 py-2.5 text-xs font-bold text-[#1E3A5F] hover:bg-[#F4F7FA]"
        >
          <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Explore More Craft Steps (5–15)</span>
        </button>

        <button
          type="button"
          onClick={onStartOver}
          className="rounded-xl border border-[#DDD5C0] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#4B5563] hover:bg-[#F5F1E6]"
        >
          Try a Different Sentence
        </button>
      </div>
    </section>
  );
}
