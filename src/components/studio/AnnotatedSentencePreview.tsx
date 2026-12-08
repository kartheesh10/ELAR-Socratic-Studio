"use client";

import { AlertCircle, CheckCircle2, Sparkles, SpellCheck } from "lucide-react";
import type {
  ClientSpellingIssue,
  GrammarIssue,
  StyleSuggestion,
} from "@/domain/writing";

interface AnnotatedSentencePreviewProps {
  sentence: string;
  spellingIssues: readonly ClientSpellingIssue[];
  grammarIssues: readonly GrammarIssue[];
  styleSuggestions: readonly StyleSuggestion[];
  activeSpellingWord: string | null;
  activeGrammarId: string | null;
  onSelectSpelling: (issue: ClientSpellingIssue) => void;
  onSelectGrammar: (issue: GrammarIssue) => void;
  onSelectStyle: (suggestion: StyleSuggestion) => void;
}

interface TextSpan {
  start: number;
  end: number;
  kind: "plain" | "spelling" | "grammar" | "style";
  spelling?: ClientSpellingIssue;
  grammar?: GrammarIssue;
  style?: StyleSuggestion;
}

function buildAnnotatedSpans(
  sentence: string,
  spellingIssues: readonly ClientSpellingIssue[],
  grammarIssues: readonly GrammarIssue[],
  styleSuggestions: readonly StyleSuggestion[],
): TextSpan[] {
  type Candidate = Omit<TextSpan, "kind"> & {
    kind: "spelling" | "grammar" | "style";
    priority: number;
  };

  const candidates: Candidate[] = [
    ...spellingIssues.map((s) => ({
      start: Math.max(0, Math.min(sentence.length, s.startOffset)),
      end: Math.max(0, Math.min(sentence.length, s.endOffset)),
      kind: "spelling" as const,
      spelling: s,
      priority: 3,
    })),
    ...grammarIssues
      .filter((g) => g.endOffset > g.startOffset && g.endOffset - g.startOffset < sentence.length)
      .map((g) => ({
        start: Math.max(0, Math.min(sentence.length, g.startOffset)),
        end: Math.max(0, Math.min(sentence.length, g.endOffset)),
        kind: "grammar" as const,
        grammar: g,
        priority: 2,
      })),
    ...styleSuggestions.map((st) => ({
      start: Math.max(0, Math.min(sentence.length, st.startOffset)),
      end: Math.max(0, Math.min(sentence.length, st.endOffset)),
      kind: "style" as const,
      style: st,
      priority: 1,
    })),
  ]
    .filter((c) => c.end > c.start)
    .sort((a, b) => a.start - b.start || b.priority - a.priority);

  const spans: TextSpan[] = [];
  let cursor = 0;

  for (const cand of candidates) {
    const effectiveStart = Math.max(cursor, cand.start);
    if (effectiveStart >= cand.end) continue;

    if (effectiveStart > cursor) {
      spans.push({ start: cursor, end: effectiveStart, kind: "plain" });
    }
    spans.push({
      start: effectiveStart,
      end: cand.end,
      kind: cand.kind,
      spelling: cand.spelling,
      grammar: cand.grammar,
      style: cand.style,
    });
    cursor = cand.end;
  }

  if (cursor < sentence.length) {
    spans.push({ start: cursor, end: sentence.length, kind: "plain" });
  }

  return spans;
}

export function AnnotatedSentencePreview({
  sentence,
  spellingIssues,
  grammarIssues,
  styleSuggestions,
  activeSpellingWord,
  activeGrammarId,
  onSelectSpelling,
  onSelectGrammar,
  onSelectStyle,
}: AnnotatedSentencePreviewProps) {
  if (!sentence.trim()) {
    return null;
  }

  const totalFindings =
    spellingIssues.length + grammarIssues.length + styleSuggestions.length;

  const spans = buildAnnotatedSpans(
    sentence,
    spellingIssues,
    grammarIssues,
    styleSuggestions,
  );

  // Also show full-sentence grammar issues (like fragments / run-ons) as clickable pills below
  const fullSentenceGrammar = grammarIssues.filter(
    (g) => g.endOffset - g.startOffset >= sentence.length || g.category === "punctuation",
  );

  return (
    <div
      id="annotated-sentence-preview"
      aria-label="Sentence review highlights"
      className="space-y-2.5 rounded-xl border border-[#E5DEC9] bg-[#FCFBF7] p-3.5"
    >
      {/* Legend & Accessible Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#3C4655]">
          <SpellCheck className="h-3.5 w-3.5 text-[#1E3A5F]" aria-hidden="true" />
          <span>Interactive Proofing Preview</span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 text-rose-800">
            <span className="inline-block w-3 border-b-2 border-rose-500 border-wavy" />
            <span>Spelling ({spellingIssues.length})</span>
          </span>
          <span className="inline-flex items-center gap-1 text-amber-900">
            <span className="inline-block w-3 border-b-2 border-amber-500" />
            <span>Grammar ({grammarIssues.length})</span>
          </span>
          <span className="inline-flex items-center gap-1 text-sky-900">
            <span className="inline-block w-3 border-b-2 border-dotted border-sky-500" />
            <span>Writing Tip ({styleSuggestions.length})</span>
          </span>
        </div>
      </div>

      {/* Spelling Prompt Callout when misspellings exist */}
      {spellingIssues.length > 0 && (
        <div
          id="spelling-review-banner"
          role="status"
          className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs font-semibold text-rose-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>
            You have {spellingIssues.length}{" "}
            {spellingIssues.length === 1 ? "word" : "words"} to review. Can you
            find the correct spelling? Click a red-underlined word below.
          </span>
        </div>
      )}

      {/* Synchronized Annotated Sentence Text */}
      <div className="rounded-lg bg-white px-3.5 py-2.5 font-serif text-[15px] leading-[1.85] text-[#1C2430]">
        {spans.map((span) => {
          const slice = sentence.slice(span.start, span.end);

          if (span.kind === "spelling" && span.spelling) {
            const issue = span.spelling;
            const isSelected = activeSpellingWord === issue.normalizedKey;
            return (
              <button
                key={`sp-${span.start}`}
                type="button"
                data-spelling-word={issue.word}
                onClick={() => onSelectSpelling(issue)}
                aria-label={`Spelling check needed for ${issue.word}. Click to practice spelling it.`}
                title={`Spelling: click to review "${issue.word}"`}
                className={`inline cursor-pointer rounded-xs px-0.5 font-serif underline decoration-rose-500 decoration-wavy decoration-2 underline-offset-4 transition-colors hover:bg-rose-100/80 ${
                  isSelected ? "bg-rose-100 font-semibold text-rose-950" : ""
                }`}
              >
                {slice}
              </button>
            );
          }

          if (span.kind === "grammar" && span.grammar) {
            const issue = span.grammar;
            const isSelected = activeGrammarId === issue.id;
            return (
              <button
                key={`gr-${span.start}`}
                type="button"
                data-grammar-issue={issue.category}
                onClick={() => onSelectGrammar(issue)}
                aria-label={`Grammar clue (${issue.ruleLabel}) on ${slice}. Click to read question.`}
                title={`Grammar (${issue.ruleLabel}): click to read coaching question`}
                className={`inline cursor-pointer rounded-xs px-0.5 font-serif underline decoration-amber-500 decoration-2 underline-offset-4 transition-colors hover:bg-amber-100/80 ${
                  isSelected ? "bg-amber-100 font-semibold text-amber-950" : ""
                }`}
              >
                {slice}
              </button>
            );
          }

          if (span.kind === "style" && span.style) {
            const sug = span.style;
            return (
              <button
                key={`st-${span.start}`}
                type="button"
                data-style-tip={sug.stageId}
                onClick={() => onSelectStyle(sug)}
                aria-label={`Optional writing improvement (${sug.label}) on ${slice}`}
                title={`Optional Writing Tip (${sug.label}): click to explore`}
                className="inline cursor-pointer rounded-xs px-0.5 font-serif underline decoration-sky-500 decoration-dotted decoration-2 underline-offset-4 transition-colors hover:bg-sky-50"
              >
                {slice}
              </button>
            );
          }

          return <span key={`pl-${span.start}`}>{slice}</span>;
        })}
      </div>

      {/* Clickable Chips for Whole-Sentence Grammar Clues */}
      {fullSentenceGrammar.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {fullSentenceGrammar.map((issue) => (
            <button
              key={issue.id}
              type="button"
              onClick={() => onSelectGrammar(issue)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                activeGrammarId === issue.id
                  ? "border-amber-500 bg-amber-100 text-amber-950"
                  : "border-amber-300 bg-amber-50/70 text-amber-950 hover:bg-amber-100"
              }`}
            >
              <span>Grammar Clue: {issue.ruleLabel}</span>
            </button>
          ))}
        </div>
      )}

      {totalFindings === 0 && (
        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
          <span>No spelling or grammar flags spotted in this preview!</span>
        </div>
      )}

      {styleSuggestions.length > 0 && spellingIssues.length === 0 && grammarIssues.length === 0 && (
        <div className="flex items-center gap-1.5 text-[11px] text-sky-900">
          <Sparkles className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
          <span>
            Blue dotted words mark optional craft upgrades—click any to explore!
          </span>
        </div>
      )}
    </div>
  );
}
