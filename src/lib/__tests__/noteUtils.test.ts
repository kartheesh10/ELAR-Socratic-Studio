import { describe, expect, it } from "vitest";
import type { GradeBand, NoteCategory } from "@/domain/reading";
import {
  buildParagraphSegments,
  createNoteItem,
  deleteNoteAndCleanLinks,
  getNextMainIdeaNumber,
  getSocraticReflectionPrompt,
  linkEvidenceToMainIdea,
  reorderNotes,
  updateNoteReflection,
} from "@/lib/noteUtils";
import { curriculumService } from "@/services/curriculum/curriculumService";

describe("noteUtils — core note-taking state logic", () => {
  it("assigns sequential Main Idea numbers (Main Idea 1, Main Idea 2, ...)", () => {
    const first = createNoteItem([], {
      passageId: "tx-4-european-explorers",
      paragraphId: "p1",
      paragraphNumber: 1,
      startOffset: 0,
      endOffset: 45,
      text: "Diverse Native American communities thrived.",
      category: "main_idea",
      id: "mi-1",
      createdAt: 1000,
    });
    expect(first.mainIdeaNumber).toBe(1);

    const second = createNoteItem([first], {
      passageId: "tx-4-european-explorers",
      paragraphId: "p2",
      paragraphNumber: 2,
      startOffset: 0,
      endOffset: 40,
      text: "Spanish exploration of Texas began in 1519.",
      category: "main_idea",
      id: "mi-2",
      createdAt: 2000,
    });
    expect(second.mainIdeaNumber).toBe(2);
    expect(getNextMainIdeaNumber([first, second])).toBe(3);
  });

  it("links Supporting Evidence to an existing Main Idea and cleans links if that Main Idea is deleted", () => {
    const mainIdea = createNoteItem([], {
      passageId: "tx-4-european-explorers",
      paragraphId: "p1",
      paragraphNumber: 1,
      startOffset: 0,
      endOffset: 30,
      text: "Native communities already thrived.",
      category: "main_idea",
      id: "mi-1",
      createdAt: 1000,
    });

    const evidence = createNoteItem([mainIdea], {
      passageId: "tx-4-european-explorers",
      paragraphId: "p1",
      paragraphNumber: 1,
      startOffset: 35,
      endOffset: 80,
      text: "The Caddo built sturdy dome-shaped homes.",
      category: "supporting_evidence",
      linkedMainIdeaId: mainIdea.id,
      id: "ev-1",
      createdAt: 2000,
    });

    expect(evidence.linkedMainIdeaId).toBe("mi-1");

    // Deleting the Main Idea converts linked evidence cleanly into General Evidence.
    const remaining = deleteNoteAndCleanLinks([mainIdea, evidence], "mi-1");
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe("ev-1");
    expect(remaining[0].linkedMainIdeaId).toBeNull();
  });

  it("supports re-linking evidence, updating student thoughts, and reordering notes", () => {
    const mi1 = createNoteItem([], {
      passageId: "p",
      paragraphId: "p1",
      paragraphNumber: 1,
      startOffset: 0,
      endOffset: 10,
      text: "Idea one",
      category: "main_idea",
      id: "mi-1",
      createdAt: 1,
    });
    const mi2 = createNoteItem([mi1], {
      passageId: "p",
      paragraphId: "p2",
      paragraphNumber: 2,
      startOffset: 0,
      endOffset: 10,
      text: "Idea two",
      category: "main_idea",
      id: "mi-2",
      createdAt: 2,
    });
    const ev = createNoteItem([mi1, mi2], {
      passageId: "p",
      paragraphId: "p2",
      paragraphNumber: 2,
      startOffset: 12,
      endOffset: 25,
      text: "Evidence detail",
      category: "supporting_evidence",
      linkedMainIdeaId: null,
      id: "ev-1",
      createdAt: 3,
    });

    let notes = [mi1, mi2, ev];
    notes = linkEvidenceToMainIdea(notes, "ev-1", "mi-2");
    expect(notes.find((n) => n.id === "ev-1")?.linkedMainIdeaId).toBe("mi-2");

    notes = updateNoteReflection(notes, "ev-1", "Shows why Pineda mattered.");
    expect(notes.find((n) => n.id === "ev-1")?.studentNote).toBe(
      "Shows why Pineda mattered.",
    );

    notes = reorderNotes(notes, "mi-2", "up", ["mi-1", "mi-2"]);
    const sortedMainIdeas = notes
      .filter((n) => n.category === "main_idea")
      .sort((a, b) => a.order - b.order);
    expect(sortedMainIdeas.map((n) => n.id)).toEqual(["mi-2", "mi-1"]);
  });

  it("splits paragraph text into non-overlapping highlighted segments preserving 100% of text", () => {
    const text = "Cabeza de Vaca shipwrecked in 1528 and wrote La Relación.";
    const noteA = createNoteItem([], {
      passageId: "p",
      paragraphId: "p2",
      paragraphNumber: 2,
      startOffset: 0,
      endOffset: 34,
      text: text.slice(0, 34),
      category: "main_idea",
      id: "a",
      createdAt: 100,
    });
    const noteB = createNoteItem([noteA], {
      passageId: "p",
      paragraphId: "p2",
      paragraphNumber: 2,
      startOffset: 39,
      endOffset: 56,
      text: text.slice(39, 56),
      category: "question",
      id: "b",
      createdAt: 200,
    });

    const segments = buildParagraphSegments(text, [noteA, noteB]);
    expect(segments.map((s) => s.text).join("")).toBe(text);
    expect(segments.filter((s) => s.note !== null)).toHaveLength(2);
  });

  it("enforces strict Socratic pedagogy across all grade-band reflection prompts (questions only, zero answer leakage)", () => {
    const bands: GradeBand[] = ["elementary", "middle", "high"];
    const categories: NoteCategory[] = [
      "main_idea",
      "supporting_evidence",
      "question",
    ];
    const forbiddenAnswerPatterns = [
      /here('s| is) a better/i,
      /the main idea is/i,
      /this means that/i,
      /rewrite your/i,
    ];

    for (const band of bands) {
      for (const category of categories) {
        const prompt = getSocraticReflectionPrompt(category, band);
        expect(prompt.trim().endsWith("?")).toBe(true);
        for (const pattern of forbiddenAnswerPatterns) {
          expect(prompt).not.toMatch(pattern);
        }
      }
    }
  });

  it("loads the 4th-grade European Explorers in Texas passage and all 3 grade-band configs via CurriculumService", () => {
    const passage = curriculumService.getDefaultPassage();
    expect(passage.title).toBe("European Explorers in Texas");
    expect(passage.paragraphs.length).toBeGreaterThanOrEqual(4);
    expect(passage.paragraphs.map((p) => p.text).join(" ")).toContain(
      "Cabeza de Vaca",
    );

    const configs = curriculumService.listGradeBandConfigs();
    expect(configs.map((c) => c.id)).toEqual(["elementary", "middle", "high"]);
  });
});
