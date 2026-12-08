"use client";

import { Bookmark, CheckCircle2, FileText, HelpCircle } from "lucide-react";
import type { GradeBandConfig, NoteItem } from "@/domain/reading";
import { NoteCardControls } from "./NoteCardControls";

interface CornellNotesViewProps {
  notes: readonly NoteItem[];
  gradeConfig: GradeBandConfig;
  cornellSummary: string;
  focusedNoteId: string | null;
  onSummaryChange: (summary: string) => void;
  onUpdateReflection: (noteId: string, reflection: string) => void;
  onLinkEvidence: (evidenceNoteId: string, mainIdeaId: string | null) => void;
  onMove: (
    noteId: string,
    direction: "up" | "down",
    scopeIds?: readonly string[],
  ) => void;
  onDelete: (noteId: string) => void;
}

export function CornellNotesView({
  notes,
  gradeConfig,
  cornellSummary,
  focusedNoteId,
  onSummaryChange,
  onUpdateReflection,
  onLinkEvidence,
  onMove,
  onDelete,
}: CornellNotesViewProps) {
  const sorted = [...notes].sort((a, b) => a.order - b.order);

  const mainIdeas = sorted.filter((n) => n.category === "main_idea");
  const cuesAndQuestions = sorted.filter(
    (n) => n.category === "main_idea" || n.category === "question",
  );
  const evidenceNotes = sorted.filter(
    (n) => n.category === "supporting_evidence",
  );

  const cueIds = cuesAndQuestions.map((n) => n.id);
  const evidenceIds = evidenceNotes.map((n) => n.id);

  const getLinkedMainIdeaLabel = (linkedId?: string | null): string | null => {
    if (!linkedId) return null;
    const match = mainIdeas.find((idea) => idea.id === linkedId);
    return match ? `Supports Main Idea ${match.mainIdeaNumber}` : null;
  };

  return (
    <div
      id="canvas-view-middle"
      className="overflow-hidden rounded-2xl border border-[#DDD5C0] bg-white shadow-2xs"
    >
      {/* Classic 2-Column Cornell Split */}
      <div className="grid grid-cols-1 divide-y divide-[#E5DEC9] md:grid-cols-12 md:divide-x md:divide-y-0">
        {/* Left Column: Cues & Questions */}
        <section
          aria-labelledby="cornell-cues-heading"
          className="bg-[#FAF8F2] p-4 md:col-span-5"
        >
          <div className="mb-3 border-b border-[#E5DEC9] pb-2">
            <h3
              id="cornell-cues-heading"
              className="text-xs font-bold tracking-wider text-[#1E3A5F] uppercase"
            >
              Cues &amp; Questions
            </h3>
            <p className="mt-0.5 text-[11px] text-[#5B6573]">
              Main Ideas ({mainIdeas.length}) &amp; Inquiry Questions (
              {cuesAndQuestions.length - mainIdeas.length})
            </p>
          </div>

          {cuesAndQuestions.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#DDD5C0] bg-white/70 p-3 text-xs text-[#6B7280]">
              Tag sentences as <strong>Main Idea</strong> or{" "}
              <strong>Question</strong> in the passage to populate your Cornell
              Cues column.
            </p>
          ) : (
            <div className="space-y-3">
              {cuesAndQuestions.map((item, idx) => {
                const isMainIdea = item.category === "main_idea";
                const isFocused = focusedNoteId === item.id;
                return (
                  <div
                    key={item.id}
                    id={`note-card-${item.id}`}
                    data-note-category={item.category}
                    className={`rounded-xl border p-3 transition-all ${
                      isMainIdea
                        ? "border-sky-200 bg-sky-50/70"
                        : "border-amber-200 bg-amber-50/75"
                    } ${
                      isFocused
                        ? "ring-2 ring-[#1E3A5F] ring-offset-1"
                        : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold text-white ${
                          isMainIdea ? "bg-sky-700" : "bg-amber-600"
                        }`}
                      >
                        {isMainIdea ? (
                          <Bookmark className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <HelpCircle className="h-3 w-3" aria-hidden="true" />
                        )}
                        {isMainIdea
                          ? `Main Idea ${item.mainIdeaNumber}`
                          : "Question"}
                      </span>
                      <span className="font-mono text-[11px] text-[#5B6573]">
                        ¶ {item.paragraphNumber}
                      </span>
                    </div>

                    <blockquote className="mt-2 font-serif text-xs leading-relaxed text-[#1C2430]">
                      &ldquo;{item.text}&rdquo;
                    </blockquote>

                    <div className="mt-2.5">
                      <NoteCardControls
                        note={item}
                        gradeBand="middle"
                        notePlaceholder={gradeConfig.notePlaceholder}
                        mainIdeas={mainIdeas}
                        canMoveUp={idx > 0}
                        canMoveDown={idx < cuesAndQuestions.length - 1}
                        onUpdateReflection={onUpdateReflection}
                        onLinkEvidence={onLinkEvidence}
                        onMove={(id, dir) => onMove(id, dir, cueIds)}
                        onDelete={onDelete}
                        compact
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Notes & Supporting Evidence */}
        <section
          aria-labelledby="cornell-notes-heading"
          className="bg-white p-4 md:col-span-7"
        >
          <div className="mb-3 border-b border-[#EFEAE0] pb-2">
            <h3
              id="cornell-notes-heading"
              className="text-xs font-bold tracking-wider text-emerald-900 uppercase"
            >
              Notes &amp; Text Evidence
            </h3>
            <p className="mt-0.5 text-[11px] text-[#5B6573]">
              Supporting Evidence details ({evidenceNotes.length}) linked to
              your key ideas
            </p>
          </div>

          {evidenceNotes.length === 0 ? (
            <p className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/30 p-3 text-xs text-emerald-900/80">
              Tag factual details as <strong>Supporting Evidence</strong> to
              build the main body of your Cornell Notes.
            </p>
          ) : (
            <div className="space-y-3">
              {evidenceNotes.map((ev, idx) => {
                const linkedLabel = getLinkedMainIdeaLabel(ev.linkedMainIdeaId);
                const isFocused = focusedNoteId === ev.id;
                return (
                  <div
                    key={ev.id}
                    id={`note-card-${ev.id}`}
                    data-note-category="supporting_evidence"
                    className={`rounded-xl border border-emerald-200/90 bg-emerald-50/45 p-3.5 transition-all ${
                      isFocused ? "ring-2 ring-emerald-600 ring-offset-1" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-0.5 text-[11px] font-bold text-white">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Evidence
                        </span>
                        {linkedLabel && (
                          <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-900">
                            {linkedLabel}
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-emerald-900">
                        ¶ {ev.paragraphNumber}
                      </span>
                    </div>

                    <blockquote className="mt-2 rounded-lg bg-white px-3 py-2 font-serif text-sm leading-relaxed text-[#1C2430]">
                      &ldquo;{ev.text}&rdquo;
                    </blockquote>

                    <div className="mt-2.5">
                      <NoteCardControls
                        note={ev}
                        gradeBand="middle"
                        notePlaceholder={gradeConfig.notePlaceholder}
                        mainIdeas={mainIdeas}
                        canMoveUp={idx > 0}
                        canMoveDown={idx < evidenceNotes.length - 1}
                        onUpdateReflection={onUpdateReflection}
                        onLinkEvidence={onLinkEvidence}
                        onMove={(id, dir) => onMove(id, dir, evidenceIds)}
                        onDelete={onDelete}
                        compact
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Zone: Cornell Summary */}
      <section
        aria-labelledby="cornell-summary-heading"
        className="border-t-2 border-[#DDD5C0] bg-[#FAF7F0] p-4"
      >
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
          <h3
            id="cornell-summary-heading"
            className="text-xs font-bold tracking-wider text-[#1C2430] uppercase"
          >
            Summary (In Your Own Words)
          </h3>
        </div>
        <label
          htmlFor="cornell-summary-input"
          className="mt-1 block text-xs text-[#4A5568]"
        >
          {gradeConfig.summaryPrompt}
        </label>
        <textarea
          id="cornell-summary-input"
          rows={3}
          value={cornellSummary}
          onChange={(e) => onSummaryChange(e.target.value)}
          placeholder="Draft your own concise summary connecting your cues and evidence..."
          className="mt-2 w-full resize-y rounded-xl border border-[#DDD5C0] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#1C2430] placeholder:text-[#9AA3AF] focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 focus:outline-none"
        />
      </section>
    </div>
  );
}
