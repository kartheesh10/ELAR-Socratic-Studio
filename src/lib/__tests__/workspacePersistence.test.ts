import { describe, expect, it } from "vitest";
import {
  parseWorkspaceState,
  resetActiveSentenceOnly,
  STORAGE_KEY_PREFIX,
} from "@/lib/workspacePersistence";
import { DEFAULT_WRITING_PROMPT } from "@/services/coachingEngine";

describe("workspacePersistence — backward-compatible localStorage & Stage 1 reset", () => {
  it("preserves the existing localStorage key prefix and hydrates legacy Milestone 4 payloads without writingGenre", () => {
    expect(STORAGE_KEY_PREFIX).toBe("texas-elar-socratic-studio:v1:");

    const legacyPayload = JSON.stringify({
      gradeBand: "middle",
      notes: [
        {
          id: "note-1",
          passageId: "tx-explorers-4",
          paragraphId: "p1",
          paragraphNumber: 1,
          startOffset: 0,
          endOffset: 30,
          text: "Native American communities thrived.",
          category: "main_idea",
          studentNote: "Texas already had thriving tribes.",
          order: 0,
          createdAt: 1700000000000,
        },
      ],
      cornellSummary: "Texas already had rich Indigenous cultures.",
      writing: {
        writingPrompt: DEFAULT_WRITING_PROMPT,
        activeStretcher: {
          currentStage: "core",
          isSentenceComplete: false,
          draft: "The beautiful garden.",
          evolution: [],
          lastFeedback: {
            status: "needs_revision",
            praise: "Good start!",
            whatImproved: null,
            addedWords: [],
            guidingQuestion: "What action happened?",
            checklist: [],
            nextStage: "core",
          },
        },
        assembledSentences: [
          {
            id: "sent-1",
            sentence: "Peaceful Caddo farmers thrived in East Texas.",
            evolution: [],
            createdAt: 1700000001000,
          },
        ],
      },
    });

    const parsed = parseWorkspaceState(legacyPayload);
    expect(parsed.gradeBand).toBe("middle");
    expect(parsed.notes).toHaveLength(1);
    expect(parsed.writing.writingGenre).toBe("text_dependent");
    expect(parsed.writing.assembledSentences).toHaveLength(1);
    expect(parsed.writing.activeStretcher.draft).toBe("The beautiful garden.");
  });

  it("resets ONLY the active sentence after an unsuccessful Stage 1 attempt while preserving notes, genre, and assembled sentences", () => {
    const beforeReset = parseWorkspaceState(
      JSON.stringify({
        gradeBand: "elementary",
        notes: [
          {
            id: "note-1",
            passageId: "tx-explorers-4",
            paragraphId: "p1",
            paragraphNumber: 1,
            startOffset: 0,
            endOffset: 20,
            text: "Caddo grew corn.",
            category: "supporting_evidence",
            studentNote: "",
            order: 0,
            createdAt: 1700000000000,
          },
        ],
        cornellSummary: "Summary kept",
        writing: {
          writingPrompt: DEFAULT_WRITING_PROMPT,
          writingGenre: "informational",
          activeStretcher: {
            currentStage: "core",
            isSentenceComplete: false,
            draft: "Because it was raining.",
            evolution: [],
            lastFeedback: {
              status: "needs_revision",
              praise: "Nice start!",
              whatImproved: null,
              addedWords: [],
              guidingQuestion: "What main event happened?",
              checklist: [],
              nextStage: "core",
            },
            progressMetrics: {
              originalSentence: "",
              firstSubmittedDraft: "Because it was raining.",
              finalSentence: "Because it was raining.",
              completedDimensions: [],
              skippedDimensions: [],
              spellingMistakesDetected: [],
              spellingCorrectedIndependently: [],
              spellingCorrectedWithHints: [],
              grammarMistakesDetected: ["Sentence Fragment"],
              grammarCorrectedIndependently: [],
              grammarCorrectedWithHints: [],
              vocabularyImprovements: [],
              correctionAttempts: 1,
              hintsRequested: 0,
            },
          },
          assembledSentences: [
            {
              id: "sent-1",
              sentence: "Caddo farmers thrived across East Texas.",
              evolution: [],
              createdAt: 1700000001000,
            },
          ],
        },
      }),
    );

    const afterReset = resetActiveSentenceOnly(beforeReset);

    // Active sentence is cleanly restarted
    expect(afterReset.writing.activeStretcher.currentStage).toBe("core");
    expect(afterReset.writing.activeStretcher.draft).toBe("");
    expect(afterReset.writing.activeStretcher.lastFeedback).toBeNull();
    expect(afterReset.writing.activeStretcher.evolution).toEqual([]);
    expect(
      afterReset.writing.activeStretcher.progressMetrics?.firstSubmittedDraft,
    ).toBeUndefined();

    // Reading notes, summary, genre, and assembled sentences remain untouched
    expect(afterReset.notes).toHaveLength(1);
    expect(afterReset.notes[0].id).toBe("note-1");
    expect(afterReset.cornellSummary).toBe("Summary kept");
    expect(afterReset.writing.writingGenre).toBe("informational");
    expect(afterReset.writing.assembledSentences).toHaveLength(1);
    expect(afterReset.writing.assembledSentences[0].id).toBe("sent-1");
  });

  it("initializes an unvisited passage with its own suggested writing prompt and genre without cross-contaminating other passages", () => {
    const regionsPrompt =
      "How do the landforms and climate of a Texas region shape how people and wildlife live there?";
    const freshRegions = parseWorkspaceState(
      "{}",
      regionsPrompt,
      "informational",
    );
    expect(freshRegions.notes).toEqual([]);
    expect(freshRegions.writing.writingPrompt).toBe(regionsPrompt);
    expect(freshRegions.writing.writingGenre).toBe("informational");
    expect(freshRegions.writing.assembledSentences).toEqual([]);
  });
});
