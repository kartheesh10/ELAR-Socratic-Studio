import { describe, expect, it } from "vitest";
import type { NoteItem } from "@/domain/reading";
import type { AssembledSentence } from "@/domain/writing";
import {
  analyzeParagraphCohesion,
  detectRepeatedOpening,
  hasTransitionMarker,
} from "@/lib/writing/paragraphCohesion";

function makeAssembled(id: string, sentence: string): AssembledSentence {
  return {
    id,
    sentence,
    evolution: [],
    createdAt: 1700000000000,
  };
}

function makeNote(
  id: string,
  category: NoteItem["category"],
  text: string,
): NoteItem {
  return {
    id,
    passageId: "tx-explorers-4",
    paragraphId: "p1",
    paragraphNumber: 1,
    startOffset: 0,
    endOffset: text.length,
    text,
    category,
    studentNote: "",
    order: 0,
    createdAt: 1700000000000,
  };
}

describe("paragraphCohesion — live paragraph counts & lightweight Socratic nudges", () => {
  it("stays hidden when no sentences have been locked yet", () => {
    const result = analyzeParagraphCohesion({
      assembledSentences: [],
      activeDraft: "Native tribes thrived.",
    });
    expect(result.shouldShow).toBe(false);
    expect(result.lockedSentenceCount).toBe(0);
    expect(result.liveSentenceCount).toBe(1);
    expect(result.liveWordCount).toBe(3);
  });

  it("detects repeated sentence openings between Sentence #1 and active Sentence #2 draft with a single Socratic question", () => {
    const result = analyzeParagraphCohesion({
      assembledSentences: [
        makeAssembled(
          "s1",
          "The Caddo built sturdy villages across East Texas.",
        ),
      ],
      activeDraft: "The Karankawa fished along the Gulf Coast.",
    });

    expect(result.shouldShow).toBe(true);
    expect(result.focus).toBe("repeated_opening");
    expect(result.repeatedOpening?.repeatedPhrase).toBe("The");
    expect(result.lockedSentenceCount).toBe(1);
    expect(result.liveSentenceCount).toBe(2);
    expect(result.liveWordCount).toBe(15);
    // Strict Socratic zero-leakage check: strictly ONE question mark, no rewrite phrasing
    expect((result.guidingQuestion.match(/\?/g) ?? []).length).toBe(1);
    expect(result.guidingQuestion.toLowerCase()).not.toContain(
      "here's a better",
    );
  });

  it("detects repeated two-word openings across adjacent locked sentences", () => {
    const repeat = detectRepeatedOpening(
      "Native tribes thrived along the coast.",
      "Native tribes farmed corn in East Texas.",
      1,
      "Sentence #2",
    );
    expect(repeat).not.toBeNull();
    expect(repeat?.repeatedPhrase).toBe("Native tribes");
  });

  it("prompts gently for a transition bridge when Sentence #2 has a varied opening but no transition marker", () => {
    const result = analyzeParagraphCohesion({
      assembledSentences: [
        makeAssembled(
          "s1",
          "Caddo farmers harvested abundant corn in East Texas.",
        ),
      ],
      activeDraft: "Karankawa families paddled dugout canoes near Galveston Bay.",
    });

    expect(result.shouldShow).toBe(true);
    expect(result.focus).toBe("transition_flow");
    expect((result.guidingQuestion.match(/\?/g) ?? []).length).toBe(1);
  });

  it("recognizes transition markers and prompts for reading-notes connection or read-aloud flow", () => {
    expect(hasTransitionMarker("Meanwhile, Karankawa families paddled canoes.")).toBe(true);
    expect(hasTransitionMarker("In addition, Jumano traders carried turquoise.")).toBe(true);
    expect(hasTransitionMarker("Karankawa families paddled canoes.")).toBe(false);

    const withUnusedEvidence = analyzeParagraphCohesion({
      assembledSentences: [
        makeAssembled("s1", "Caddo farmers grew crops in East Texas."),
      ],
      activeDraft: "Meanwhile, Karankawa families paddled canoes.",
      capturedNotes: [
        makeNote(
          "n1",
          "supporting_evidence",
          "Jumano traders carried turquoise and dried bison meat across West Texas.",
        ),
      ],
    });
    expect(withUnusedEvidence.focus).toBe("notes_connection");
    expect((withUnusedEvidence.guidingQuestion.match(/\?/g) ?? []).length).toBe(1);

    const strongFlow = analyzeParagraphCohesion({
      assembledSentences: [
        makeAssembled("s1", "Caddo farmers grew crops in East Texas."),
      ],
      activeDraft:
        "Meanwhile, Jumano traders carried turquoise across West Texas.",
      capturedNotes: [
        makeNote(
          "n1",
          "supporting_evidence",
          "Jumano traders carried turquoise across West Texas.",
        ),
      ],
    });
    expect(strongFlow.focus).toBe("strong_flow");
    expect((strongFlow.guidingQuestion.match(/\?/g) ?? []).length).toBe(1);
  });
});
