import type {
  GradeBand,
  NoteCategory,
  NoteItem,
  ParagraphTextSegment,
} from "@/domain/reading";

export interface CreateNoteInput {
  passageId: string;
  paragraphId: string;
  paragraphNumber: number;
  startOffset: number;
  endOffset: number;
  text: string;
  category: NoteCategory;
  linkedMainIdeaId?: string | null;
  id?: string;
  createdAt?: number;
}

/**
 * Returns the next sequential Main Idea label number (Main Idea 1, Main Idea 2, ...).
 */
export function getNextMainIdeaNumber(notes: readonly NoteItem[]): number {
  const maxNumber = notes.reduce((highest, note) => {
    if (note.category === "main_idea" && typeof note.mainIdeaNumber === "number") {
      return Math.max(highest, note.mainIdeaNumber);
    }
    return highest;
  }, 0);
  return maxNumber + 1;
}

/**
 * Creates a new NoteItem with consistent ordering, Main Idea numbering, and safe defaults.
 */
export function createNoteItem(
  existingNotes: readonly NoteItem[],
  input: CreateNoteInput,
): NoteItem {
  const maxOrder = existingNotes.reduce(
    (highest, note) => Math.max(highest, note.order),
    -1,
  );
  const createdAt = input.createdAt ?? Date.now();
  const id =
    input.id ??
    `note-${createdAt}-${Math.random().toString(36).slice(2, 8)}`;

  const isMainIdea = input.category === "main_idea";
  const isEvidence = input.category === "supporting_evidence";

  const validLinkedMainIdeaId =
    isEvidence &&
    input.linkedMainIdeaId &&
    existingNotes.some(
      (note) =>
        note.id === input.linkedMainIdeaId && note.category === "main_idea",
    )
      ? input.linkedMainIdeaId
      : null;

  return {
    id,
    passageId: input.passageId,
    paragraphId: input.paragraphId,
    paragraphNumber: input.paragraphNumber,
    startOffset: Math.max(0, input.startOffset),
    endOffset: Math.max(input.startOffset, input.endOffset),
    text: input.text.trim(),
    category: input.category,
    mainIdeaNumber: isMainIdea
      ? getNextMainIdeaNumber(existingNotes)
      : undefined,
    linkedMainIdeaId: isEvidence ? validLinkedMainIdeaId : undefined,
    studentNote: "",
    createdAt,
    order: maxOrder + 1,
  };
}

/**
 * Deletes a note and cleanly unlinks any Supporting Evidence notes that pointed
 * to a deleted Main Idea (converting them safely to General Evidence).
 */
export function deleteNoteAndCleanLinks(
  notes: readonly NoteItem[],
  noteId: string,
): NoteItem[] {
  return notes
    .filter((note) => note.id !== noteId)
    .map((note) => {
      if (
        note.category === "supporting_evidence" &&
        note.linkedMainIdeaId === noteId
      ) {
        return { ...note, linkedMainIdeaId: null };
      }
      return note;
    });
}

/**
 * Updates a student's own personal reflection/analysis text on a note card.
 */
export function updateNoteReflection(
  notes: readonly NoteItem[],
  noteId: string,
  studentNote: string,
): NoteItem[] {
  return notes.map((note) =>
    note.id === noteId ? { ...note, studentNote } : note,
  );
}

/**
 * Links (or unlinks) a Supporting Evidence note to an existing Main Idea note.
 */
export function linkEvidenceToMainIdea(
  notes: readonly NoteItem[],
  evidenceNoteId: string,
  mainIdeaId: string | null,
): NoteItem[] {
  const targetExists =
    mainIdeaId === null ||
    notes.some(
      (note) => note.id === mainIdeaId && note.category === "main_idea",
    );
  if (!targetExists) {
    return [...notes];
  }

  return notes.map((note) =>
    note.id === evidenceNoteId && note.category === "supporting_evidence"
      ? { ...note, linkedMainIdeaId: mainIdeaId }
      : note,
  );
}

/**
 * Reorders a note up or down within a provided visible subset of note IDs
 * (or across all notes if scopeIds is omitted) by swapping their `order` values.
 */
export function reorderNotes(
  notes: readonly NoteItem[],
  noteId: string,
  direction: "up" | "down",
  scopeIds?: readonly string[],
): NoteItem[] {
  const orderedIds =
    scopeIds && scopeIds.length > 0
      ? [...scopeIds]
      : [...notes].sort((a, b) => a.order - b.order).map((n) => n.id);

  const currentIdx = orderedIds.indexOf(noteId);
  if (currentIdx === -1) {
    return [...notes];
  }

  const swapIdx = direction === "up" ? currentIdx - 1 : currentIdx + 1;
  if (swapIdx < 0 || swapIdx >= orderedIds.length) {
    return [...notes];
  }

  const currentId = orderedIds[currentIdx];
  const neighborId = orderedIds[swapIdx];

  const currentNote = notes.find((n) => n.id === currentId);
  const neighborNote = notes.find((n) => n.id === neighborId);
  if (!currentNote || !neighborNote) {
    return [...notes];
  }

  return notes.map((note) => {
    if (note.id === currentId) {
      return { ...note, order: neighborNote.order };
    }
    if (note.id === neighborId) {
      return { ...note, order: currentNote.order };
    }
    return note;
  });
}

/**
 * Splits a paragraph's text into plain and highlighted segments based on notes
 * captured in that paragraph. Handles overlapping selections safely without
 * duplicating or dropping characters.
 */
export function buildParagraphSegments(
  text: string,
  paragraphNotes: readonly NoteItem[],
): ParagraphTextSegment[] {
  if (paragraphNotes.length === 0) {
    return [
      {
        text,
        startOffset: 0,
        endOffset: text.length,
        note: null,
      },
    ];
  }

  // Sort by startOffset ascending; if tied, prefer the most recently created note.
  const sorted = [...paragraphNotes]
    .map((note) => ({
      note,
      start: Math.max(0, Math.min(text.length, note.startOffset)),
      end: Math.max(0, Math.min(text.length, note.endOffset)),
    }))
    .filter((entry) => entry.end > entry.start)
    .sort((a, b) => {
      if (a.start !== b.start) return a.start - b.start;
      return b.note.createdAt - a.note.createdAt;
    });

  const segments: ParagraphTextSegment[] = [];
  let cursor = 0;

  for (const entry of sorted) {
    const effectiveStart = Math.max(cursor, entry.start);
    if (effectiveStart >= entry.end) {
      continue;
    }

    if (effectiveStart > cursor) {
      segments.push({
        text: text.slice(cursor, effectiveStart),
        startOffset: cursor,
        endOffset: effectiveStart,
        note: null,
      });
    }

    segments.push({
      text: text.slice(effectiveStart, entry.end),
      startOffset: effectiveStart,
      endOffset: entry.end,
      note: entry.note,
    });

    cursor = entry.end;
  }

  if (cursor < text.length) {
    segments.push({
      text: text.slice(cursor),
      startOffset: cursor,
      endOffset: text.length,
      note: null,
    });
  }

  return segments;
}

/**
 * Returns a strict Socratic reflection prompt tailored to category and grade band.
 * Always poses a guiding question and NEVER writes or summarizes the answer for the student.
 */
export function getSocraticReflectionPrompt(
  category: NoteCategory,
  gradeBand: GradeBand,
): string {
  if (gradeBand === "elementary") {
    switch (category) {
      case "main_idea":
        return "What clue in this sentence shows it is a big idea of the paragraph?";
      case "supporting_evidence":
        return "How does this detail help prove or explain the main idea?";
      case "question":
        return "What makes you curious about this part, and where could you look for clues?";
    }
  }

  if (gradeBand === "middle") {
    switch (category) {
      case "main_idea":
        return "How would you state this central idea in your own words without copying the text?";
      case "supporting_evidence":
        return "Why is this specific piece of evidence strong support for a main idea?";
      case "question":
        return "What follow-up question could guide a deeper discussion of this moment in history?";
    }
  }

  // High School (Dialectic Journal)
  switch (category) {
    case "main_idea":
      return "What central claim or historical shift does this excerpt highlight, and why does it matter?";
    case "supporting_evidence":
      return "How does the author's specific detail or word choice strengthen the broader historical narrative?";
    case "question":
      return "What tension, missing perspective, or deeper inquiry does this passage raise for you?";
  }
}

export function getCategoryDisplayLabel(category: NoteCategory): string {
  switch (category) {
    case "main_idea":
      return "Main Idea";
    case "supporting_evidence":
      return "Supporting Evidence";
    case "question":
      return "Question";
  }
}

export function getNoteBadgeLabel(note: NoteItem): string {
  if (note.category === "main_idea") {
    return `Main Idea ${note.mainIdeaNumber ?? 1}`;
  }
  if (note.category === "supporting_evidence") {
    return "Supporting Evidence";
  }
  return "Question";
}
