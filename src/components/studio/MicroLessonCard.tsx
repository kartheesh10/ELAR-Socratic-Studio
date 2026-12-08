"use client";

import { ArrowRight, BookOpenCheck, Lightbulb, Sparkles, X } from "lucide-react";
import type { ApiMicroLesson, MicroLesson } from "@/domain/writing";

interface MicroLessonCardProps {
  lesson: MicroLesson;
  apiLesson?: ApiMicroLesson | null;
  coachQuestion?: string;
  onClose: () => void;
}

export function MicroLessonCard({
  lesson,
  apiLesson,
  coachQuestion,
  onClose,
}: MicroLessonCardProps) {
  const useDynamicAiLesson = Boolean(apiLesson && apiLesson.examples.length >= 2);
  const title = useDynamicAiLesson && apiLesson ? apiLesson.title : lesson.title;
  const explanation =
    useDynamicAiLesson && apiLesson ? apiLesson.explanation : lesson.definition;
  const handbackQuestion = coachQuestion || lesson.tryItQuestion;

  return (
    <section
      id="micro-lesson-card"
      aria-labelledby="micro-lesson-title"
      className="rounded-2xl border border-amber-300/90 bg-amber-50/75 p-4 shadow-xs sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-2xs">
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-200/70 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-950 uppercase">
              <BookOpenCheck className="h-3 w-3" aria-hidden="true" />
              Mini Grammar Lesson · {lesson.grammarTarget}
            </span>
            <h3
              id="micro-lesson-title"
              className="mt-1 text-base font-bold text-[#1C2430]"
            >
              {title}
            </h3>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close micro-lesson"
          className="rounded-lg p-1 text-amber-900/70 transition-colors hover:bg-amber-200/60 hover:text-amber-950"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[#2A3340]">
        {explanation}
      </p>

      {/* Two Unrelated Examples */}
      <div className="mt-3.5 space-y-2.5">
        <div className="text-[11px] font-bold tracking-wider text-amber-950/80 uppercase">
          Practice Examples (Different Topic)
        </div>

        {useDynamicAiLesson && apiLesson ? (
          apiLesson.examples.map((exampleText, idx) => (
            <div
              key={`${idx}-${exampleText.slice(0, 20)}`}
              className="rounded-xl border border-amber-200/90 bg-white px-3.5 py-2.5"
            >
              <div className="flex items-start gap-2 text-xs">
                <span className="mt-0.5 shrink-0 rounded bg-[#F3EFE4] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5B6573]">
                  Example {idx + 1}
                </span>
                <p className="font-serif text-sm leading-relaxed text-[#1C2430]">
                  {exampleText}
                </p>
              </div>
            </div>
          ))
        ) : (
          lesson.examples.map((example, idx) => (
            <div
              key={example.after}
              className="rounded-xl border border-amber-200/90 bg-white px-3.5 py-2.5"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded bg-[#F3EFE4] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5B6573]">
                  Example {idx + 1}
                </span>
                <span className="text-[#6B7280] line-through decoration-amber-400/70">
                  {example.before}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                <span className="font-serif text-sm font-semibold text-[#1C2430]">
                  {example.after}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-[#4B5563]">
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-950">
                  {example.highlightedPart}
                </span>{" "}
                — {example.explanation}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Socratic Hand-Back & Dismiss */}
      <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-white/85 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 text-xs font-medium text-[#2A3340]">
          <Sparkles
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <span>{handbackQuestion}</span>
        </div>
        <button
          id="close-hint-button"
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-xl bg-[#1E3A5F] px-4 py-2 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-[#152B47] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
        >
          Got it, let me try!
        </button>
      </div>
    </section>
  );
}
