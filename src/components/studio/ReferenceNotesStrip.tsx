"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  NotebookPen,
} from "lucide-react";
import type { NoteCategory, NoteItem } from "@/domain/reading";

interface ReferenceNotesStripProps {
  notes: readonly NoteItem[];
  onReturnToReading: () => void;
}

type FilterOption = "all" | NoteCategory;

export function ReferenceNotesStrip({
  notes,
  onReturnToReading,
}: ReferenceNotesStripProps) {
  const [filter, setFilter] = useState<FilterOption>("all");
  const [collapsed, setCollapsed] = useState(false);

  const sorted = [...notes].sort((a, b) => a.order - b.order);
  const mainIdeas = sorted.filter((n) => n.category === "main_idea");
  const evidence = sorted.filter((n) => n.category === "supporting_evidence");
  const questions = sorted.filter((n) => n.category === "question");

  const visibleNotes =
    filter === "all"
      ? sorted
      : sorted.filter((note) => note.category === filter);

  const getLinkedMainIdeaNumber = (linkedId?: string | null): number | null => {
    if (!linkedId) return null;
    const match = mainIdeas.find((idea) => idea.id === linkedId);
    return match?.mainIdeaNumber ?? null;
  };

  return (
    <section
      id="reference-notes-strip"
      aria-labelledby="reference-notes-heading"
      className="rounded-2xl border border-[#E5DEC9] bg-white shadow-[0_2px_10px_rgba(28,36,48,0.03)]"
    >
      {/* Strip Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F3EFE4] text-[#1E3A5F]">
            <NotebookPen className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2
            id="reference-notes-heading"
            className="text-sm font-bold text-[#1C2430]"
          >
            Your Reading Notes Reference
          </h2>
          <span className="rounded-full bg-[#EFE9DA] px-2 py-0.5 text-[11px] font-semibold text-[#3C4655]">
            {notes.length} {notes.length === 1 ? "note" : "notes"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notes.length > 0 && !collapsed && (
            <div
              role="group"
              aria-label="Filter reference notes"
              className="inline-flex flex-wrap gap-1"
            >
              {(
                [
                  { id: "all", label: `All (${notes.length})` },
                  { id: "main_idea", label: `Main Ideas (${mainIdeas.length})` },
                  {
                    id: "supporting_evidence",
                    label: `Evidence (${evidence.length})`,
                  },
                  { id: "question", label: `Questions (${questions.length})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilter(pill.id)}
                  aria-pressed={filter === pill.id}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                    filter === pill.id
                      ? "bg-[#1E3A5F] text-white"
                      : "bg-[#F5F1E6] text-[#4B5563] hover:bg-[#EAE3D2]"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onReturnToReading}
            className="inline-flex items-center gap-1 rounded-lg border border-[#DDD5C0] bg-[#FAF8F2] px-2.5 py-1 text-xs font-semibold text-[#1E3A5F] transition-colors hover:bg-[#EFE9DA]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Passage</span>
          </button>

          {notes.length > 0 && (
            <button
              type="button"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-expanded={!collapsed}
              aria-label={
                collapsed ? "Show reference notes" : "Hide reference notes"
              }
              className="inline-flex items-center gap-1 rounded-lg border border-[#DDD5C0] bg-white px-2 py-1 text-xs font-semibold text-[#4B5563] hover:bg-[#F5F1E6]"
            >
              {collapsed ? (
                <>
                  <span>Show</span>
                  <ChevronDown className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  <span>Hide</span>
                  <ChevronUp className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Notes Content */}
      {!collapsed && (
        <div className="border-t border-[#EFEAE0] bg-[#FCFBF7] px-4 py-3 sm:px-5">
          {notes.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#D7CEBA] bg-white px-4 py-3 text-xs text-[#5B6573]">
              <p>
                You have not tagged any passage clues yet. You can start writing
                right away, or head back to{" "}
                <strong className="font-semibold text-[#1C2430]">
                  Reading &amp; Notes
                </strong>{" "}
                to collect Main Ideas and Supporting Evidence to draw from!
              </p>
              <button
                type="button"
                onClick={onReturnToReading}
                className="shrink-0 rounded-lg bg-[#1E3A5F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162C49]"
              >
                Collect Notes from Passage
              </button>
            </div>
          ) : visibleNotes.length === 0 ? (
            <p className="text-xs italic text-[#5B6573]">
              No notes in this category yet. Switch back to &ldquo;All&rdquo; to
              see your other captured clues.
            </p>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {visibleNotes.map((note) => {
                const linkedNumber = getLinkedMainIdeaNumber(
                  note.linkedMainIdeaId,
                );
                const cardTheme =
                  note.category === "main_idea"
                    ? "border-sky-200 bg-sky-50/70"
                    : note.category === "supporting_evidence"
                      ? "border-emerald-200 bg-emerald-50/70"
                      : "border-amber-200 bg-amber-50/75";
                const badgeTheme =
                  note.category === "main_idea"
                    ? "bg-sky-700 text-white"
                    : note.category === "supporting_evidence"
                      ? "bg-emerald-700 text-white"
                      : "bg-amber-600 text-white";

                return (
                  <article
                    key={note.id}
                    data-reference-note-id={note.id}
                    className={`w-72 shrink-0 rounded-xl border p-3 ${cardTheme}`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${badgeTheme}`}
                      >
                        {note.category === "main_idea" && (
                          <Bookmark className="h-3 w-3" aria-hidden="true" />
                        )}
                        {note.category === "supporting_evidence" && (
                          <CheckCircle2
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        )}
                        {note.category === "question" && (
                          <HelpCircle className="h-3 w-3" aria-hidden="true" />
                        )}
                        {note.category === "main_idea"
                          ? `Main Idea ${note.mainIdeaNumber}`
                          : note.category === "supporting_evidence"
                            ? linkedNumber
                              ? `Evidence · MI ${linkedNumber}`
                              : "Supporting Evidence"
                            : "Question"}
                      </span>
                      <span className="font-mono text-[10px] text-[#5B6573]">
                        ¶ {note.paragraphNumber}
                      </span>
                    </div>

                    <p className="mt-1.5 line-clamp-3 font-serif text-xs leading-relaxed text-[#1C2430]">
                      &ldquo;{note.text}&rdquo;
                    </p>

                    {note.studentNote.trim().length > 0 && (
                      <p className="mt-1.5 line-clamp-2 rounded-lg bg-white/85 px-2 py-1 text-[11px] text-[#3C4655]">
                        <span className="font-semibold text-[#1E3A5F]">
                          My note:
                        </span>{" "}
                        {note.studentNote}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
