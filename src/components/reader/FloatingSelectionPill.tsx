"use client";

import { useState, type RefObject } from "react";
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  Link2,
  X,
} from "lucide-react";
import type {
  NoteCategory,
  NoteItem,
  TextSelectionDraft,
} from "@/domain/reading";
import { computeFloatingPillPosition } from "@/lib/selectionUtils";

interface FloatingSelectionPillProps {
  menuRef: RefObject<HTMLDivElement | null>;
  selection: TextSelectionDraft;
  mainIdeas: readonly NoteItem[];
  nextMainIdeaNumber: number;
  onTag: (category: NoteCategory, linkedMainIdeaId?: string | null) => void;
  onClose: () => void;
}

export function FloatingSelectionPill({
  menuRef,
  selection,
  mainIdeas,
  nextMainIdeaNumber,
  onTag,
  onClose,
}: FloatingSelectionPillProps) {
  const [showEvidenceLinks, setShowEvidenceLinks] = useState(false);

  const estimatedWidth = 408;
  const estimatedHeight = showEvidenceLinks
    ? 52 + 44 + mainIdeas.length * 36
    : 48;
  const viewport =
    typeof window !== "undefined"
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1280, height: 800 };

  const { left, top } = computeFloatingPillPosition(
    selection.selectionRect,
    { width: estimatedWidth, height: estimatedHeight },
    viewport,
  );

  return (
    <div
      ref={menuRef}
      id="floating-selection-pill"
      role="toolbar"
      aria-label="Quick tag highlighted text"
      style={{ top: `${top}px`, left: `${left}px` }}
      onMouseDown={(e) => {
        // Keep the highlighted text selected while clicking pill actions.
        e.preventDefault();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
      }}
      className="fixed z-[60] flex max-w-[calc(100vw-24px)] flex-col items-stretch rounded-2xl border border-[#D8CEB8] bg-white/98 p-1.5 shadow-[0_12px_32px_rgba(24,33,47,0.18)] backdrop-blur-sm"
    >
      {/* Primary Horizontal Action Pill */}
      <div className="flex flex-wrap items-center gap-1">
        <button
          id="pill-action-main-idea"
          type="button"
          onClick={() => onTag("main_idea")}
          title={`Creates Main Idea ${nextMainIdeaNumber}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-900 transition-colors hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-sky-600"
        >
          <Bookmark className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
          <span>Main Idea</span>
        </button>

        <button
          id="pill-action-evidence"
          type="button"
          onClick={() => {
            if (mainIdeas.length === 0) {
              onTag("supporting_evidence", null);
            } else {
              setShowEvidenceLinks((prev) => !prev);
            }
          }}
          aria-expanded={mainIdeas.length > 0 ? showEvidenceLinks : undefined}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100 focus-visible:outline-2 focus-visible:outline-emerald-600"
        >
          <CheckCircle2
            className="h-3.5 w-3.5 text-emerald-700"
            aria-hidden="true"
          />
          <span>Supporting Evidence</span>
          {mainIdeas.length > 0 && (
            <ChevronDown
              className={`h-3 w-3 text-emerald-700 transition-transform ${
                showEvidenceLinks ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          )}
        </button>

        <button
          id="pill-action-question"
          type="button"
          onClick={() => onTag("question")}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-950 transition-colors hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-600"
        >
          <HelpCircle
            className="h-3.5 w-3.5 text-amber-700"
            aria-hidden="true"
          />
          <span>Question</span>
        </button>

        <button
          id="pill-action-close"
          type="button"
          onClick={onClose}
          aria-label="Dismiss selection toolbar"
          className="ml-0.5 inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F3EFE4] hover:text-[#1C2430]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Inline Main Idea Link Chooser when Supporting Evidence is clicked with Main Ideas present */}
      {showEvidenceLinks && mainIdeas.length > 0 && (
        <div className="mt-1.5 space-y-1 border-t border-[#EFEAE0] pt-1.5">
          {mainIdeas.map((idea) => (
            <button
              key={idea.id}
              id={`pill-action-evidence-link-${idea.mainIdeaNumber ?? 1}`}
              type="button"
              onClick={() => onTag("supporting_evidence", idea.id)}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-emerald-50"
            >
              <Link2
                className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <span className="font-semibold text-[#1C2430]">
                Link to Main Idea {idea.mainIdeaNumber}
              </span>
              <span className="truncate text-[11px] text-[#5B6573]">
                — &ldquo;{idea.text}&rdquo;
              </span>
            </button>
          ))}
          <button
            id="pill-action-evidence-general"
            type="button"
            onClick={() => onTag("supporting_evidence", null)}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-emerald-900 transition-colors hover:bg-emerald-50"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
            <span>Add as General Evidence</span>
          </button>
        </div>
      )}
    </div>
  );
}
