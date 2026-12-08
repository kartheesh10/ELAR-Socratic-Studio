"use client";

import { ArrowDown, ArrowUp, Link2, MessageSquareText, Trash2 } from "lucide-react";
import type { GradeBand, NoteItem } from "@/domain/reading";
import { getSocraticReflectionPrompt } from "@/lib/noteUtils";

interface NoteCardControlsProps {
  note: NoteItem;
  gradeBand: GradeBand;
  notePlaceholder: string;
  mainIdeas: readonly NoteItem[];
  canMoveUp: boolean;
  canMoveDown: boolean;
  onUpdateReflection: (noteId: string, reflection: string) => void;
  onLinkEvidence: (evidenceNoteId: string, mainIdeaId: string | null) => void;
  onMove: (noteId: string, direction: "up" | "down") => void;
  onDelete: (noteId: string) => void;
  compact?: boolean;
}

export function NoteCardControls({
  note,
  gradeBand,
  notePlaceholder,
  mainIdeas,
  canMoveUp,
  canMoveDown,
  onUpdateReflection,
  onLinkEvidence,
  onMove,
  onDelete,
  compact = false,
}: NoteCardControlsProps) {
  const socraticPrompt = getSocraticReflectionPrompt(note.category, gradeBand);

  return (
    <div className="space-y-2.5">
      {/* Link selector for Supporting Evidence */}
      {note.category === "supporting_evidence" && (
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor={`link-select-${note.id}`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-900"
          >
            <Link2 className="h-3 w-3" aria-hidden="true" />
            Supports:
          </label>
          <select
            id={`link-select-${note.id}`}
            value={note.linkedMainIdeaId ?? ""}
            onChange={(e) =>
              onLinkEvidence(note.id, e.target.value ? e.target.value : null)
            }
            className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-xs font-medium text-[#1C2430] focus:border-emerald-500 focus:outline-none"
          >
            <option value="">General Evidence (Unlinked)</option>
            {mainIdeas.map((idea) => (
              <option key={idea.id} value={idea.id}>
                Main Idea {idea.mainIdeaNumber}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Socratic reflection prompt + personal thought box */}
      <div className="space-y-1.5">
        <label
          htmlFor={`student-note-${note.id}`}
          className="flex items-start gap-1.5 text-[11px] font-medium text-[#4A5568]"
        >
          <MessageSquareText
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1E3A5F]/75"
            aria-hidden="true"
          />
          <span>{socraticPrompt}</span>
        </label>
        <textarea
          id={`student-note-${note.id}`}
          rows={compact ? 2 : 2}
          value={note.studentNote}
          onChange={(e) => onUpdateReflection(note.id, e.target.value)}
          placeholder={notePlaceholder}
          className="w-full resize-y rounded-xl border border-[#E2DAC9] bg-white/95 px-3 py-2 text-xs leading-relaxed text-[#1C2430] placeholder:text-[#9AA3AF] focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 focus:outline-none sm:text-[13px]"
        />
      </div>

      {/* Reorder & Delete Toolbar */}
      <div className="flex items-center justify-end gap-1 pt-0.5">
        <button
          type="button"
          onClick={() => onMove(note.id, "up")}
          disabled={!canMoveUp}
          aria-label="Move note up"
          title="Move note up"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[#5B6573] transition-colors hover:border-[#DDD5C0] hover:bg-white hover:text-[#1C2430] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onMove(note.id, "down")}
          disabled={!canMoveDown}
          aria-label="Move note down"
          title="Move note down"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[#5B6573] transition-colors hover:border-[#DDD5C0] hover:bg-white hover:text-[#1C2430] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(note.id)}
          aria-label="Delete note"
          title="Delete note"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-transparent text-[#7F1D1D]/70 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
