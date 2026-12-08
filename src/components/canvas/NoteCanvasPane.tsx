"use client";

import { useState } from "react";
import { LayoutGrid, MousePointerClick, RotateCcw } from "lucide-react";
import type { GradeBandConfig, NoteItem } from "@/domain/reading";
import { CornellNotesView } from "./CornellNotesView";
import { DialecticJournalView } from "./DialecticJournalView";
import { ElementaryBlocksView } from "./ElementaryBlocksView";

interface NoteCanvasPaneProps {
  notes: readonly NoteItem[];
  gradeConfig: GradeBandConfig;
  passageTitle?: string;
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
  onClearAll: () => void;
}

export function NoteCanvasPane({
  notes,
  gradeConfig,
  passageTitle = "this passage",
  cornellSummary,
  focusedNoteId,
  onSummaryChange,
  onUpdateReflection,
  onLinkEvidence,
  onMove,
  onDelete,
  onClearAll,
}: NoteCanvasPaneProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  const mainIdeaCount = notes.filter((n) => n.category === "main_idea").length;
  const evidenceCount = notes.filter(
    (n) => n.category === "supporting_evidence",
  ).length;
  const questionCount = notes.filter((n) => n.category === "question").length;

  const handleConfirmClear = () => {
    onClearAll();
    setConfirmingClear(false);
  };

  return (
    <section
      aria-label="Structured Note-Taking Canvas"
      className="flex flex-col rounded-2xl border border-[#E5DEC9] bg-[#FAF8F3] shadow-[0_2px_14px_rgba(28,36,48,0.04)]"
    >
      {/* Canvas Header */}
      <div className="border-b border-[#E5DEC9] bg-white/80 px-5 pt-5 pb-4 rounded-t-2xl sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <LayoutGrid
                className="h-4 w-4 text-[#1E3A5F]"
                aria-hidden="true"
              />
              <h2 className="text-base font-bold text-[#1C2430] sm:text-lg">
                {gradeConfig.canvasTitle}
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#5B6573]">
              {gradeConfig.canvasSubtitle}
            </p>
          </div>

          {/* Clear / Reset Notes */}
          {notes.length > 0 && (
            <div className="flex items-center gap-1.5">
              {confirmingClear ? (
                <>
                  <button
                    id="confirm-clear-notes"
                    type="button"
                    onClick={handleConfirmClear}
                    className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingClear(false)}
                    className="rounded-lg border border-[#DDD5C0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4B5563] transition-colors hover:bg-[#F5F1E6]"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  id="clear-notes-button"
                  type="button"
                  onClick={() => setConfirmingClear(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DDD5C0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4B5563] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear Notes</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Live Category Counts */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-sky-900">
            <span className="h-2 w-2 rounded-full bg-sky-500" />
            <span>{mainIdeaCount} Main Ideas</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-900">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>{evidenceCount} Evidence</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-amber-950">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span>{questionCount} Questions</span>
          </span>
        </div>
      </div>

      {/* Canvas Body */}
      <div className="flex-1 p-4 sm:p-5">
        {notes.length === 0 ? (
          <div
            id="empty-canvas-state"
            className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D7CEBA] bg-white/85 px-6 py-12 text-center"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3EFE4] text-[#1E3A5F]">
              <MousePointerClick className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-bold text-[#1C2430]">
              Your {gradeConfig.canvasTitle} canvas is ready
            </h3>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#5B6573]">
              Highlight any sentence or phrase in{" "}
              <strong className="font-semibold text-[#1C2430]">
                {passageTitle}
              </strong>
              , then right-click or use the smart menu to tag it as a{" "}
              <span className="font-semibold text-sky-800">Main Idea</span>,{" "}
              <span className="font-semibold text-emerald-800">
                Supporting Evidence
              </span>
              , or{" "}
              <span className="font-semibold text-amber-800">Question</span>.
            </p>
            <p className="mt-3 rounded-xl bg-[#FAF7F0] px-3.5 py-2 text-xs text-[#4A5568]">
              Tip: Switch grade modes in the top bar anytime—your captured notes
              automatically reorganize into Visual Blocks, Cornell Notes, or a
              Dialectic Journal!
            </p>
          </div>
        ) : (
          <>
            {gradeConfig.layoutMode === "visual_blocks" && (
              <ElementaryBlocksView
                notes={notes}
                gradeConfig={gradeConfig}
                focusedNoteId={focusedNoteId}
                onUpdateReflection={onUpdateReflection}
                onLinkEvidence={onLinkEvidence}
                onMove={onMove}
                onDelete={onDelete}
              />
            )}

            {gradeConfig.layoutMode === "cornell_notes" && (
              <CornellNotesView
                notes={notes}
                gradeConfig={gradeConfig}
                cornellSummary={cornellSummary}
                focusedNoteId={focusedNoteId}
                onSummaryChange={onSummaryChange}
                onUpdateReflection={onUpdateReflection}
                onLinkEvidence={onLinkEvidence}
                onMove={onMove}
                onDelete={onDelete}
              />
            )}

            {gradeConfig.layoutMode === "dialectic_journal" && (
              <DialecticJournalView
                notes={notes}
                gradeConfig={gradeConfig}
                focusedNoteId={focusedNoteId}
                onUpdateReflection={onUpdateReflection}
                onLinkEvidence={onLinkEvidence}
                onMove={onMove}
                onDelete={onDelete}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
}
