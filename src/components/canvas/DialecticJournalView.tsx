"use client";

import { Bookmark, CheckCircle2, HelpCircle } from "lucide-react";
import type { GradeBandConfig, NoteItem } from "@/domain/reading";
import { NoteCardControls } from "./NoteCardControls";

interface DialecticJournalViewProps {
  notes: readonly NoteItem[];
  gradeConfig: GradeBandConfig;
  focusedNoteId: string | null;
  onUpdateReflection: (noteId: string, reflection: string) => void;
  onLinkEvidence: (evidenceNoteId: string, mainIdeaId: string | null) => void;
  onMove: (
    noteId: string,
    direction: "up" | "down",
    scopeIds?: readonly string[],
  ) => void;
  onDelete: (noteId: string) => void;
}

export function DialecticJournalView({
  notes,
  gradeConfig,
  focusedNoteId,
  onUpdateReflection,
  onLinkEvidence,
  onMove,
  onDelete,
}: DialecticJournalViewProps) {
  const sorted = [...notes].sort((a, b) => a.order - b.order);
  const allIds = sorted.map((n) => n.id);
  const mainIdeas = sorted.filter((n) => n.category === "main_idea");

  const getLinkedMainIdeaNumber = (linkedId?: string | null): number | null => {
    if (!linkedId) return null;
    const match = mainIdeas.find((idea) => idea.id === linkedId);
    return match?.mainIdeaNumber ?? null;
  };

  return (
    <div
      id="canvas-view-high"
      className="overflow-hidden rounded-2xl border border-[#DDD5C0] bg-white shadow-2xs"
    >
      {/* Dialectic Column Headers */}
      <div className="hidden grid-cols-12 border-b border-[#E5DEC9] bg-[#F7F3E9] text-xs font-bold tracking-wider text-[#1C2430] uppercase md:grid">
        <div className="col-span-5 border-r border-[#E5DEC9] px-4 py-3">
          Textual Evidence (Passage Excerpt)
        </div>
        <div className="col-span-7 px-4 py-3">
          Student Analysis &amp; Commentary
        </div>
      </div>

      {/* Paired Rows */}
      <div className="divide-y divide-[#E5DEC9]">
        {sorted.map((note, idx) => {
          const isFocused = focusedNoteId === note.id;
          const linkedNumber = getLinkedMainIdeaNumber(note.linkedMainIdeaId);

          const badgeStyles =
            note.category === "main_idea"
              ? "bg-sky-100 text-sky-900 border-sky-200"
              : note.category === "supporting_evidence"
                ? "bg-emerald-100 text-emerald-900 border-emerald-200"
                : "bg-amber-100 text-amber-950 border-amber-200";

          return (
            <div
              key={note.id}
              id={`note-card-${note.id}`}
              data-note-category={note.category}
              className={`grid grid-cols-1 transition-colors md:grid-cols-12 ${
                isFocused ? "bg-[#F4F8FC]" : "bg-white"
              }`}
            >
              {/* Left Column: Verbatim Passage Excerpt & Citation */}
              <div className="border-b border-[#EFEAE0] bg-[#FCFBF7] p-4 md:col-span-5 md:border-r md:border-b-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badgeStyles}`}
                  >
                    {note.category === "main_idea" && (
                      <Bookmark className="h-3 w-3" aria-hidden="true" />
                    )}
                    {note.category === "supporting_evidence" && (
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    )}
                    {note.category === "question" && (
                      <HelpCircle className="h-3 w-3" aria-hidden="true" />
                    )}
                    {note.category === "main_idea"
                      ? `Main Idea ${note.mainIdeaNumber}`
                      : note.category === "supporting_evidence"
                        ? "Textual Evidence"
                        : "Inquiry / Question"}
                  </span>
                  <span className="font-mono text-[11px] font-medium text-[#5B6573]">
                    Paragraph {note.paragraphNumber}
                  </span>
                </div>

                {linkedNumber !== null && (
                  <p className="mt-1.5 text-[11px] font-medium text-sky-800">
                    ↳ Supports Main Idea {linkedNumber}
                  </p>
                )}

                <blockquote className="mt-2.5 border-l-2 border-[#C8BEA8] pl-3 font-serif text-sm leading-relaxed italic text-[#222B35]">
                  &ldquo;{note.text}&rdquo;
                </blockquote>
              </div>

              {/* Right Column: Analytical Commentary */}
              <div className="p-4 md:col-span-7">
                <NoteCardControls
                  note={note}
                  gradeBand="high"
                  notePlaceholder={gradeConfig.notePlaceholder}
                  mainIdeas={mainIdeas}
                  canMoveUp={idx > 0}
                  canMoveDown={idx < sorted.length - 1}
                  onUpdateReflection={onUpdateReflection}
                  onLinkEvidence={onLinkEvidence}
                  onMove={(id, dir) => onMove(id, dir, allIds)}
                  onDelete={onDelete}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
