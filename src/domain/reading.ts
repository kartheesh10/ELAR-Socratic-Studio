export type GradeBand = "elementary" | "middle" | "high";

export type WritingGenre =
  | "narrative"
  | "descriptive"
  | "informational"
  | "opinion"
  | "argumentative"
  | "text_dependent"
  | "creative";

export type NoteCategory = "main_idea" | "supporting_evidence" | "question";

export type WorkspaceTab = "reading" | "writing";

export type CanvasLayoutMode =
  | "visual_blocks"
  | "cornell_notes"
  | "dialectic_journal";

export interface TeksStandard {
  code: string;
  label: string;
  description: string;
}

export interface PassageParagraph {
  id: string;
  index: number;
  text: string;
}

export interface Passage {
  id: string;
  /** Optional legacy IDs preserved for backward-compatible localStorage hydration & lookups. */
  legacyIds?: readonly string[];
  title: string;
  subtitle: string;
  subject: string;
  topic: string;
  genre: string;
  gradeLevelLabel: string;
  estimatedMinutes: number;
  /** Canonical short TEKS ELAR standard codes (e.g., "4.6B", "4.7C", "4.9D(i)") for indexing & RAG filtering. */
  teksCodes: readonly string[];
  teksStandards: TeksStandard[];
  suggestedWritingPrompt: string;
  suggestedWritingGenre: WritingGenre;
  readingCoachTip: string;
  paragraphs: PassageParagraph[];
}

export interface PassageQuery {
  topic?: string;
  teksCode?: string;
  genre?: string;
  searchText?: string;
}

export interface GradeBandConfig {
  id: GradeBand;
  label: string;
  shortLabel: string;
  gradeLabel: string;
  canvasTitle: string;
  canvasSubtitle: string;
  layoutMode: CanvasLayoutMode;
  summaryPrompt: string;
  notePlaceholder: string;
}

export interface NoteItem {
  id: string;
  passageId: string;
  paragraphId: string;
  paragraphNumber: number;
  startOffset: number;
  endOffset: number;
  text: string;
  category: NoteCategory;
  /** Sequential number assigned when category === "main_idea" (e.g., Main Idea 1, Main Idea 2). */
  mainIdeaNumber?: number;
  /** Optional ID of a Main Idea note when category === "supporting_evidence". */
  linkedMainIdeaId?: string | null;
  /** Student's own reflection, analysis, or follow-up thought. */
  studentNote: string;
  createdAt: number;
  order: number;
}

export interface SelectionRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
}

export interface TextSelectionDraft {
  paragraphId: string;
  paragraphNumber: number;
  startOffset: number;
  endOffset: number;
  text: string;
  selectionRect: SelectionRect;
  menuPosition: {
    x: number;
    y: number;
  };
  mode: "pill" | "contextmenu";
}

export interface ParagraphTextSegment {
  text: string;
  startOffset: number;
  endOffset: number;
  note: NoteItem | null;
}
