"use client";

import type { RefObject } from "react";
import {
  Bookmark,
  CheckCircle2,
  HelpCircle,
  Link2,
  X,
} from "lucide-react";
import type {
  NoteCategory,
  NoteItem,
  TextSelectionDraft,
} from "@/domain/reading";
import { clampFixedMenuPosition } from "@/lib/selectionUtils";

interface SmartContextMenuProps {
  menuRef: RefObject<HTMLDivElement | null>;
  selection: TextSelectionDraft;
  mainIdeas: readonly NoteItem[];
  nextMainIdeaNumber: number;
  onTag: (category: NoteCategory, linkedMainIdeaId?: string | null) => void;
  onClose: () => void;
}

export function SmartContextMenu({
  menuRef,
  selection,
  mainIdeas,
  nextMainIdeaNumber,
  onTag,
  onClose,
}: SmartContextMenuProps) {
  const menuWidth = 310;
  const estimatedHeight = 256 + mainIdeas.length * 44;
  const viewport =
    typeof window !== "undefined"
      ? { width: window.innerWidth, height: window.innerHeight }
      : { width: 1280, height: 800 };

  const { left, top } = clampFixedMenuPosition(
    selection.menuPosition,
    { width: menuWidth, height: estimatedHeight },
    viewport,
  );

  const truncatedPreview =
    selection.text.length > 88
      ? `${selection.text.slice(0, 88).trimEnd()}…`
      : selection.text;

  return (
    <div
      ref={menuRef}
      id="smart-context-menu"
      role="menu"
      aria-label="Tag highlighted passage text"
      style={{ top: `${top}px`, left: `${left}px`, width: `${menuWidth}px` }}
      onMouseDown={(e) => {
        // Keep the highlighted text visually selected while clicking a menu option.
        e.preventDefault();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
      }}
      className="fixed z-[60] overflow-hidden rounded-2xl border border-[#DDD5C0] bg-white shadow-[0_14px_38px_rgba(24,33,47,0.18)]"
    >
      {/* Selected snippet preview */}
      <div className="flex items-start justify-between gap-2 border-b border-[#EFEAE0] bg-[#FAF7F0] px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="rounded bg-[#E7E0D0] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#3C4655]">
              ¶ {selection.paragraphNumber}
            </span>
            <span className="text-[11px] font-semibold tracking-wide text-[#5B6573] uppercase">
              Sort to Note Canvas
            </span>
          </div>
          <p className="mt-1 line-clamp-2 font-serif text-xs italic text-[#2B3440]">
            &ldquo;{truncatedPreview}&rdquo;
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close tagging menu"
          className="rounded-md p-1 text-[#6B7280] transition-colors hover:bg-[#EDE7DA] hover:text-[#1C2430]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Primary Tagging Actions */}
      <div className="flex flex-col gap-1 p-2">
        {/* Main Idea */}
        <button
          id="tag-action-main-idea"
          type="button"
          role="menuitem"
          onClick={() => onTag("main_idea")}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-sky-50 focus-visible:bg-sky-50 focus-visible:outline-none"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
            <Bookmark className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[#1C2430]">
              Tag as Main Idea
            </div>
            <div className="text-[11px] text-sky-800">
              Creates Main Idea {nextMainIdeaNumber}
            </div>
          </div>
        </button>

        {/* Supporting Evidence */}
        <div className="rounded-xl bg-emerald-50/45 p-1.5">
          {mainIdeas.length === 0 ? (
            <button
              id="tag-action-evidence-general"
              type="button"
              role="menuitem"
              onClick={() => onTag("supporting_evidence", null)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-emerald-100/70 focus-visible:bg-emerald-100/70 focus-visible:outline-none"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#1C2430]">
                  Tag as Supporting Evidence
                </div>
                <div className="text-[11px] text-emerald-800">
                  Add as general evidence (linkable later)
                </div>
              </div>
            </button>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center gap-2 px-2 pt-1 pb-0.5">
                <CheckCircle2
                  className="h-3.5 w-3.5 text-emerald-700"
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-emerald-900">
                  Tag as Supporting Evidence
                </span>
              </div>
              {mainIdeas.map((idea) => (
                <button
                  key={idea.id}
                  id={`tag-action-evidence-link-${idea.mainIdeaNumber ?? 1}`}
                  type="button"
                  role="menuitem"
                  onClick={() => onTag("supporting_evidence", idea.id)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-emerald-100/80 focus-visible:bg-emerald-100/80 focus-visible:outline-none"
                >
                  <Link2
                    className="h-3.5 w-3.5 shrink-0 text-emerald-700"
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-[#1C2430]">
                      Link to Main Idea {idea.mainIdeaNumber}
                    </span>
                    <span className="block truncate text-[11px] text-[#556070]">
                      &ldquo;{idea.text}&rdquo;
                    </span>
                  </div>
                </button>
              ))}
              <button
                id="tag-action-evidence-general"
                type="button"
                role="menuitem"
                onClick={() => onTag("supporting_evidence", null)}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-emerald-900 transition-colors hover:bg-emerald-100/80 focus-visible:bg-emerald-100/80 focus-visible:outline-none"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                <span>Add as General Evidence</span>
              </button>
            </div>
          )}
        </div>

        {/* Question */}
        <button
          id="tag-action-question"
          type="button"
          role="menuitem"
          onClick={() => onTag("question")}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-amber-50 focus-visible:bg-amber-50 focus-visible:outline-none"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[#1C2430]">
              Tag as Question
            </div>
            <div className="text-[11px] text-amber-900">
              Save something you wonder about
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
