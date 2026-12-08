"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, Highlighter, Sparkles } from "lucide-react";
import type {
  NoteCategory,
  NoteItem,
  Passage,
  SelectionRect,
  TextSelectionDraft,
} from "@/domain/reading";
import {
  buildParagraphSegments,
  getNextMainIdeaNumber,
  getNoteBadgeLabel,
} from "@/lib/noteUtils";
import { findSentenceBounds } from "@/lib/selectionUtils";
import { FloatingSelectionPill } from "./FloatingSelectionPill";
import { SmartContextMenu } from "./SmartContextMenu";

interface ReadingPassagePaneProps {
  passage: Passage;
  notes: readonly NoteItem[];
  focusedNoteId: string | null;
  onAddNote: (input: {
    paragraphId: string;
    paragraphNumber: number;
    startOffset: number;
    endOffset: number;
    text: string;
    category: NoteCategory;
    linkedMainIdeaId?: string | null;
  }) => void;
  onSelectExistingNote: (noteId: string) => void;
}

const HIGHLIGHT_STYLES: Record<NoteCategory, string> = {
  main_idea:
    "bg-sky-100/95 text-sky-950 border-b-2 border-sky-400/90 hover:bg-sky-200/80",
  supporting_evidence:
    "bg-emerald-100/95 text-emerald-950 border-b-2 border-emerald-400/90 hover:bg-emerald-200/80",
  question:
    "bg-amber-100/95 text-amber-950 border-b-2 border-amber-400/90 hover:bg-amber-200/80",
};

function findParagraphElement(node: Node | null): HTMLElement | null {
  let current: Node | null = node;
  while (current) {
    if (
      current instanceof HTMLElement &&
      current.dataset.paragraphId !== undefined
    ) {
      return current;
    }
    current = current.parentNode;
  }
  return null;
}

function getOffsetWithinParagraph(
  paragraphEl: HTMLElement,
  container: Node,
  offset: number,
): number {
  const prefixRange = document.createRange();
  prefixRange.selectNodeContents(paragraphEl);
  prefixRange.setEnd(container, offset);
  return prefixRange.toString().length;
}

function toSelectionRect(rect: DOMRect): SelectionRect {
  return {
    top: rect.top,
    bottom: rect.bottom,
    left: rect.left,
    right: rect.right,
    width: rect.width,
  };
}

export function ReadingPassagePane({
  passage,
  notes,
  focusedNoteId,
  onAddNote,
  onSelectExistingNote,
}: ReadingPassagePaneProps) {
  const [selectionDraft, setSelectionDraft] =
    useState<TextSelectionDraft | null>(null);

  // Persists the latest captured passage selection even if a browser right-click
  // collapses `window.getSelection()` before `contextmenu` fires.
  const savedSelectionRef = useRef<TextSelectionDraft | null>(null);
  const isDragSelectingRef = useRef(false);
  const articleRef = useRef<HTMLElement>(null);
  const overlayMenuRef = useRef<HTMLDivElement>(null);

  const mainIdeas = notes
    .filter((note) => note.category === "main_idea")
    .sort((a, b) => (a.mainIdeaNumber ?? 0) - (b.mainIdeaNumber ?? 0));
  const nextMainIdeaNumber = getNextMainIdeaNumber(notes);

  const clearSelectionOverlay = useCallback(() => {
    savedSelectionRef.current = null;
    setSelectionDraft(null);
  }, []);

  const extractCurrentSelection = useCallback(
    (
      mode: "pill" | "contextmenu",
      explicitCoords?: { x: number; y: number },
    ): TextSelectionDraft | null => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
        return null;
      }

      const range = sel.getRangeAt(0);
      const startParagraphEl = findParagraphElement(range.startContainer);
      if (!startParagraphEl || !articleRef.current?.contains(startParagraphEl)) {
        return null;
      }

      const paragraphId = startParagraphEl.dataset.paragraphId;
      const paragraph = passage.paragraphs.find((p) => p.id === paragraphId);
      if (!paragraph) {
        return null;
      }

      const rawStart = getOffsetWithinParagraph(
        startParagraphEl,
        range.startContainer,
        range.startOffset,
      );

      // If selection spans past this paragraph, clamp cleanly to the end of this paragraph.
      const endParagraphEl = findParagraphElement(range.endContainer);
      const rawEnd =
        endParagraphEl === startParagraphEl
          ? getOffsetWithinParagraph(
              startParagraphEl,
              range.endContainer,
              range.endOffset,
            )
          : paragraph.text.length;

      let startOffset = Math.max(0, Math.min(rawStart, rawEnd));
      let endOffset = Math.min(paragraph.text.length, Math.max(rawStart, rawEnd));

      // Trim leading/trailing whitespace while preserving exact character offsets.
      while (startOffset < endOffset && /\s/.test(paragraph.text[startOffset])) {
        startOffset += 1;
      }
      while (endOffset > startOffset && /\s/.test(paragraph.text[endOffset - 1])) {
        endOffset -= 1;
      }

      const selectedText = paragraph.text.slice(startOffset, endOffset);
      if (selectedText.length < 2) {
        return null;
      }

      const rawRect = range.getBoundingClientRect();
      const selectionRect =
        rawRect.width > 0 || rawRect.height > 0
          ? toSelectionRect(rawRect)
          : toSelectionRect(startParagraphEl.getBoundingClientRect());

      const menuPosition = explicitCoords ?? {
        x: selectionRect.left + selectionRect.width / 2,
        y: selectionRect.top,
      };

      return {
        paragraphId: paragraph.id,
        paragraphNumber: paragraph.index,
        startOffset,
        endOffset,
        text: selectedText,
        selectionRect,
        menuPosition,
        mode,
      };
    },
    [passage.paragraphs],
  );

  const captureSelectionForPill = useCallback(() => {
    const draft = extractCurrentSelection("pill");
    if (draft) {
      savedSelectionRef.current = draft;
      setSelectionDraft(draft);
    }
  }, [extractCurrentSelection]);

  // Unified dismissal on Escape key and outside left-clicks.
  // Crucially ignores right-clicks (button === 2) inside the passage container so
  // right-clicking highlighted text NEVER wipes the saved selection before contextmenu runs.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        clearSelectionOverlay();
      }
    };

    const handleDocumentMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (overlayMenuRef.current && target && overlayMenuRef.current.contains(target)) {
        return;
      }

      // Preserve saved selection when right-clicking anywhere inside the reading passage!
      if (
        event.button === 2 &&
        articleRef.current &&
        target &&
        articleRef.current.contains(target)
      ) {
        return;
      }

      // Left-clicking outside the menu dismisses any active pill/context menu.
      if (savedSelectionRef.current !== null) {
        clearSelectionOverlay();
      }
    };

    // Also capture selection if a drag started inside the passage and finished outside.
    const handleDocumentMouseUp = (event: MouseEvent) => {
      if (!isDragSelectingRef.current) return;
      isDragSelectingRef.current = false;
      if (event.button === 2) return;
      window.requestAnimationFrame(() => {
        captureSelectionForPill();
      });
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleDocumentMouseDown);
    document.addEventListener("mouseup", handleDocumentMouseUp);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleDocumentMouseDown);
      document.removeEventListener("mouseup", handleDocumentMouseUp);
    };
  }, [captureSelectionForPill, clearSelectionOverlay]);

  const handleArticleMouseDown = useCallback((event: React.MouseEvent) => {
    if (event.button === 0) {
      isDragSelectingRef.current = true;
    }
  }, []);

  const handleArticleMouseUp = useCallback(
    (event: React.MouseEvent) => {
      // Never overwrite or clear saved selection on right-click mouseup.
      if (event.button === 2) {
        return;
      }
      isDragSelectingRef.current = false;
      window.requestAnimationFrame(() => {
        captureSelectionForPill();
      });
    },
    [captureSelectionForPill],
  );

  const handleArticleKeyUp = useCallback(
    (event: React.KeyboardEvent) => {
      if (
        event.shiftKey ||
        event.key.startsWith("Arrow") ||
        (event.key.toLowerCase() === "a" && (event.metaKey || event.ctrlKey))
      ) {
        captureSelectionForPill();
      }
    },
    [captureSelectionForPill],
  );

  /**
   * Container-level right-click handler on the reading passage.
   * Always prevents the default browser context menu whenever text is selected
   * (live or previously saved) OR when right-clicking over a passage paragraph.
   */
  const handleArticleContextMenu = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      const coords = { x: event.clientX, y: event.clientY };

      // 1. Check live browser selection first.
      const liveDraft = extractCurrentSelection("contextmenu", coords);
      if (liveDraft) {
        event.preventDefault();
        event.stopPropagation();
        savedSelectionRef.current = liveDraft;
        setSelectionDraft(liveDraft);
        return;
      }

      // 2. If the browser cleared window.getSelection() on right-click, reuse
      //    the active selection we captured on mouseup/keyup!
      if (savedSelectionRef.current) {
        event.preventDefault();
        event.stopPropagation();
        const restored: TextSelectionDraft = {
          ...savedSelectionRef.current,
          menuPosition: coords,
          mode: "contextmenu",
        };
        savedSelectionRef.current = restored;
        setSelectionDraft(restored);
        return;
      }

      // 3. Fallback: if the student right-clicked directly on a paragraph sentence
      //    without dragging first, capture that sentence smoothly.
      const paragraphEl = findParagraphElement(event.target as Node | null);
      if (!paragraphEl) {
        return;
      }

      const paragraphId = paragraphEl.dataset.paragraphId;
      const paragraph = passage.paragraphs.find((p) => p.id === paragraphId);
      if (!paragraph) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      let caretOffset = 0;
      const docWithCaret = document as Document & {
        caretRangeFromPoint?: (x: number, y: number) => Range | null;
        caretPositionFromPoint?: (
          x: number,
          y: number,
        ) => { offsetNode: Node; offset: number } | null;
      };

      if (typeof docWithCaret.caretRangeFromPoint === "function") {
        const pointRange = docWithCaret.caretRangeFromPoint(
          event.clientX,
          event.clientY,
        );
        if (pointRange && paragraphEl.contains(pointRange.startContainer)) {
          caretOffset = getOffsetWithinParagraph(
            paragraphEl,
            pointRange.startContainer,
            pointRange.startOffset,
          );
        }
      } else if (typeof docWithCaret.caretPositionFromPoint === "function") {
        const pos = docWithCaret.caretPositionFromPoint(
          event.clientX,
          event.clientY,
        );
        if (pos && paragraphEl.contains(pos.offsetNode)) {
          caretOffset = getOffsetWithinParagraph(
            paragraphEl,
            pos.offsetNode,
            pos.offset,
          );
        }
      }

      const { start, end } = findSentenceBounds(paragraph.text, caretOffset);
      const sentenceText = paragraph.text.slice(start, end);
      if (sentenceText.length >= 2) {
        const sentenceDraft: TextSelectionDraft = {
          paragraphId: paragraph.id,
          paragraphNumber: paragraph.index,
          startOffset: start,
          endOffset: end,
          text: sentenceText,
          selectionRect: toSelectionRect(paragraphEl.getBoundingClientRect()),
          menuPosition: coords,
          mode: "contextmenu",
        };
        savedSelectionRef.current = sentenceDraft;
        setSelectionDraft(sentenceDraft);
      }
    },
    [extractCurrentSelection, passage.paragraphs],
  );

  const handleTagSelection = useCallback(
    (category: NoteCategory, linkedMainIdeaId?: string | null) => {
      const target = selectionDraft ?? savedSelectionRef.current;
      if (!target) return;
      onAddNote({
        paragraphId: target.paragraphId,
        paragraphNumber: target.paragraphNumber,
        startOffset: target.startOffset,
        endOffset: target.endOffset,
        text: target.text,
        category,
        linkedMainIdeaId,
      });
      clearSelectionOverlay();
      window.getSelection()?.removeAllRanges();
    },
    [clearSelectionOverlay, onAddNote, selectionDraft],
  );

  return (
    <section
      aria-label="Reading passage"
      className="flex flex-col rounded-2xl border border-[#E5DEC9] bg-white shadow-[0_2px_14px_rgba(28,36,48,0.04)]"
    >
      {/* Passage Header */}
      <div className="border-b border-[#EFEAE0] px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-[#F3EFE4] px-2.5 py-1 text-xs font-semibold text-[#3C4655]">
            {passage.subject}
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5B6573]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {passage.estimatedMinutes} min read · {passage.gradeLevelLabel}
          </span>
        </div>

        <h2 className="mt-3 font-serif text-2xl font-bold tracking-tight text-[#1C2430] sm:text-[1.75rem]">
          {passage.title}
        </h2>
        <p className="mt-1 text-sm text-[#5B6573]">{passage.subtitle}</p>

        {/* TEKS Standards Strip */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
          {passage.teksStandards.map((standard) => (
            <span
              key={standard.code}
              title={standard.description}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5DEC9] bg-[#FAF8F2] px-2 py-0.5 text-[11px] text-[#3F4A59]"
            >
              <span className="font-mono font-semibold text-[#1E3A5F]">
                {standard.code}
              </span>
              <span className="text-[#6B7280]">·</span>
              <span>{standard.label}</span>
            </span>
          ))}
        </div>

        {/* Interactive Highlighting Coach Bar & Color Legend */}
        <div className="mt-4 flex flex-col gap-2.5 rounded-xl border border-[#EAE3D2] bg-[#FAF7F0] px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2 text-xs text-[#3C4655]">
            <Highlighter
              className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A5F]"
              aria-hidden="true"
            />
            <span>{passage.readingCoachTip}</span>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2 text-[11px] font-medium">
            <span className="inline-flex items-center gap-1 rounded-md bg-sky-100/90 px-2 py-0.5 text-sky-900">
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              Main Idea
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100/90 px-2 py-0.5 text-emerald-900">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Evidence
            </span>
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-100/95 px-2 py-0.5 text-amber-900">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Question
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Passage Body */}
      <article
        ref={articleRef}
        id="reading-passage-article"
        onMouseDown={handleArticleMouseDown}
        onMouseUp={handleArticleMouseUp}
        onKeyUp={handleArticleKeyUp}
        onContextMenu={handleArticleContextMenu}
        className="space-y-6 px-5 py-6 sm:px-7 sm:py-7"
      >
        {passage.paragraphs.map((paragraph) => {
          const paragraphNotes = notes.filter(
            (n) => n.paragraphId === paragraph.id,
          );
          const segments = buildParagraphSegments(
            paragraph.text,
            paragraphNotes,
          );

          return (
            <div
              key={paragraph.id}
              className="group relative flex items-start gap-3"
            >
              <span
                aria-hidden="true"
                className="mt-1.5 w-6 shrink-0 select-none font-mono text-xs font-medium text-[#9AA3AF] transition-colors group-hover:text-[#5B6573]"
              >
                ¶{paragraph.index}
              </span>
              <p
                data-paragraph-id={paragraph.id}
                className="flex-1 cursor-text font-serif text-[1.1rem] leading-[1.9] text-[#222B35] selection:bg-[#1E3A5F]/15 sm:text-[1.15rem]"
              >
                {segments.map((segment) => {
                  if (!segment.note) {
                    return (
                      <span key={`${paragraph.id}-${segment.startOffset}`}>
                        {segment.text}
                      </span>
                    );
                  }

                  const note = segment.note;
                  const isFocused = focusedNoteId === note.id;

                  return (
                    <mark
                      key={`${paragraph.id}-${segment.startOffset}-${note.id}`}
                      data-note-id={note.id}
                      data-note-category={note.category}
                      title={`${getNoteBadgeLabel(note)} — click to view on Note Canvas`}
                      onClick={() => {
                        const sel = window.getSelection();
                        if (!sel || sel.isCollapsed) {
                          onSelectExistingNote(note.id);
                        }
                      }}
                      className={`cursor-pointer rounded-xs px-0.5 py-0.5 transition-all ${
                        HIGHLIGHT_STYLES[note.category]
                      } ${isFocused ? "ring-2 ring-[#1E3A5F] ring-offset-1" : ""}`}
                    >
                      {segment.text}
                    </mark>
                  );
                })}
              </p>
            </div>
          );
        })}

        {/* Gentle Socratic Reading Footer */}
        <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-[#EAE3D2] bg-[#FCFBF7] px-4 py-3 text-xs text-[#4B5563]">
          <Sparkles
            className="mt-0.5 h-4 w-4 shrink-0 text-[#C27803]"
            aria-hidden="true"
          />
          <p>
            <strong className="font-semibold text-[#1C2430]">
              Active Reader Tip:
            </strong>{" "}
            As you finish each paragraph, pause and ask yourself: &ldquo;What is
            this section mostly about, and which specific facts back it
            up?&rdquo;
          </p>
        </div>
      </article>

      {/* Option A: Automatic Floating Action Pill immediately upon text selection */}
      {selectionDraft && selectionDraft.mode === "pill" && (
        <FloatingSelectionPill
          menuRef={overlayMenuRef}
          selection={selectionDraft}
          mainIdeas={mainIdeas}
          nextMainIdeaNumber={nextMainIdeaNumber}
          onTag={handleTagSelection}
          onClose={clearSelectionOverlay}
        />
      )}

      {/* Option B: Custom Right-Click Context Menu at cursor coordinates */}
      {selectionDraft && selectionDraft.mode === "contextmenu" && (
        <SmartContextMenu
          menuRef={overlayMenuRef}
          selection={selectionDraft}
          mainIdeas={mainIdeas}
          nextMainIdeaNumber={nextMainIdeaNumber}
          onTag={handleTagSelection}
          onClose={clearSelectionOverlay}
        />
      )}
    </section>
  );
}
