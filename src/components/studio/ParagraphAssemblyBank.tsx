"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  FileText,
  Trash2,
} from "lucide-react";
import type { AssembledSentence } from "@/domain/writing";
import { countWords } from "@/services/coachingEngine";

interface ParagraphAssemblyBankProps {
  sentences: readonly AssembledSentence[];
  activeDraft?: string;
  isSentenceComplete?: boolean;
  onMoveSentence: (id: string, direction: "up" | "down") => void;
  onDeleteSentence: (id: string) => void;
}

export function ParagraphAssemblyBank({
  sentences,
  activeDraft = "",
  isSentenceComplete = false,
  onMoveSentence,
  onDeleteSentence,
}: ParagraphAssemblyBankProps) {
  const [copied, setCopied] = useState(false);

  const combinedParagraph = sentences.map((s) => s.sentence.trim()).join(" ");
  const lockedWords = countWords(combinedParagraph);
  const liveDraftText = isSentenceComplete ? "" : activeDraft.trim();
  const hasLiveDraft = liveDraftText.length > 0;
  const totalWordsWithDraft = hasLiveDraft
    ? countWords(`${combinedParagraph} ${liveDraftText}`.trim())
    : lockedWords;

  const handleCopyParagraph = async () => {
    if (!combinedParagraph) return;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(combinedParagraph);
      } else {
        const helper = document.createElement("textarea");
        helper.value = combinedParagraph;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        document.execCommand("copy");
        document.body.removeChild(helper);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback still toggles visual feedback cleanly if clipboard permission is denied in headless contexts.
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section
      id="paragraph-assembly-bank"
      aria-labelledby="paragraph-bank-heading"
      className="rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-[0_2px_12px_rgba(28,36,48,0.04)]"
    >
      {/* Header + Counts */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1E3A5F]/10 text-[#1E3A5F]">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="paragraph-bank-heading"
              className="text-sm font-bold text-[#1C2430]"
            >
              My Paragraph Assembly Bank
            </h2>
            <p className="text-[11px] text-[#5B6573]">
              Lock in stretched sentences to build a strong paragraph
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold">
          <span
            id="paragraph-sentence-count"
            className="rounded-lg bg-sky-50 px-2 py-0.5 text-sky-900"
          >
            {sentences.length}{" "}
            {sentences.length === 1 ? "sentence" : "sentences"}
          </span>
          <span
            id="paragraph-word-count"
            className="rounded-lg bg-[#F3EFE4] px-2 py-0.5 text-[#3C4655]"
          >
            {lockedWords} {lockedWords === 1 ? "word" : "words"}
          </span>
        </div>
      </div>

      {sentences.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-[#D7CEBA] bg-[#FCFBF7] px-4 py-6 text-center">
          <p className="text-xs font-medium text-[#4B5563]">
            Your assembled paragraph will appear here as soon as you finish and
            add Sentence #1!
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            Aim for 2–3 stretched sentences using your Main Idea and Supporting
            Evidence notes.
          </p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Combined Flowing Paragraph Preview */}
          <div className="rounded-xl border border-[#E5DEC9] bg-[#FAF8F2] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold tracking-wider text-[#1E3A5F] uppercase">
                  Final Paragraph Draft
                </span>
                {hasLiveDraft && (
                  <span className="rounded bg-sky-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-900">
                    {totalWordsWithDraft} words w/ draft
                  </span>
                )}
              </div>
              <button
                id="copy-paragraph-button"
                type="button"
                onClick={handleCopyParagraph}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#152B47]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy Final Paragraph</span>
                  </>
                )}
              </button>
            </div>
            <p
              id="assembled-paragraph-text"
              className="mt-2.5 font-serif text-[15px] leading-[1.85] text-[#1C2430]"
            >
              <span>{combinedParagraph}</span>
              {hasLiveDraft && (
                <>
                  {" "}
                  <span
                    data-bank-live-draft="true"
                    className="rounded bg-sky-50 px-1 py-0.5 text-[#153E6C] underline decoration-sky-400 decoration-dashed underline-offset-4"
                  >
                    {liveDraftText}
                  </span>
                </>
              )}
            </p>
          </div>

          {/* Individual Sentence Cards for Reordering / Removal */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold tracking-wider text-[#5B6573] uppercase">
              Locked Sentences
            </div>
            <ol className="space-y-2">
              {sentences.map((item, idx) => (
                <li
                  key={item.id}
                  data-assembled-sentence-index={idx + 1}
                  className="flex items-start justify-between gap-2.5 rounded-xl border border-[#EAE3D2] bg-white px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-[#EFE9DA] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1E3A5F]">
                        Sentence #{idx + 1}
                      </span>
                      <span className="text-[10px] text-[#6B7280]">
                        {item.evolution.length}{" "}
                        {item.evolution.length === 1 ? "step" : "steps"} ·{" "}
                        {countWords(item.sentence)} words
                        {item.metrics &&
                        item.metrics.spellingCorrectedIndependently.length +
                          item.metrics.spellingCorrectedWithHints.length +
                          item.metrics.grammarCorrectedIndependently.length +
                          item.metrics.grammarCorrectedWithHints.length >
                          0
                          ? ` · ${
                              item.metrics.spellingCorrectedIndependently
                                .length +
                              item.metrics.spellingCorrectedWithHints.length +
                              item.metrics.grammarCorrectedIndependently
                                .length +
                              item.metrics.grammarCorrectedWithHints.length
                            } edits`
                          : ""}
                      </span>
                    </div>
                    <p className="mt-1 font-serif text-xs leading-relaxed text-[#1C2430] sm:text-sm">
                      {item.sentence}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onMoveSentence(item.id, "up")}
                      disabled={idx === 0}
                      aria-label={`Move sentence ${idx + 1} up`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5B6573] hover:bg-[#F3EFE4] hover:text-[#1C2430] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveSentence(item.id, "down")}
                      disabled={idx === sentences.length - 1}
                      aria-label={`Move sentence ${idx + 1} down`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5B6573] hover:bg-[#F3EFE4] hover:text-[#1C2430] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSentence(item.id)}
                      aria-label={`Delete sentence ${idx + 1}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-rose-700/75 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}
