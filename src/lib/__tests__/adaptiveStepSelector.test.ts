import { describe, expect, it } from "vitest";
import {
  analyzeAdaptiveSteps,
  selectRelevantSensoryQuestion,
} from "@/lib/writing/adaptiveStepSelector";

describe("adaptiveStepSelector — smart Steps 5-15 recommendations", () => {
  it("recommends strong verbs and show-don't-tell when weak verbs and telling emotions appear, without forcing figurative language", () => {
    const analysis = analyzeAdaptiveSteps({
      sentence:
        "The small dog ran quickly through the park because the boy was nervous.",
      completedStages: [
        "core",
        "adjective",
        "prepositional_phrase",
        "adverb_or_clause",
      ],
      skippedStages: [],
    });

    const byId = new Map(
      analysis.recommendations.map((r) => [r.stageId, r]),
    );
    expect(byId.get("strong_verbs")?.relevance).toBe("recommended");
    expect(byId.get("show_dont_tell")?.relevance).toBe("recommended");
    // Cause & effect already present via "because" in Step 4 -> avoid duplication
    expect(byId.get("cause_and_effect")?.relevance).toBe("already_present");
    // Figurative language stays optional
    expect(byId.get("figurative_language")?.relevance).toBe("optional");
  });

  it("avoids over-expanding long sentences and steers toward Clarity (14) then Proofreading (15)", () => {
    const longSentence =
      "Peaceful Caddo farmers harvested golden corn along the fertile river valleys in East Texas while families traded woven baskets and dried bison meat near their sturdy wooden villages.";
    const analysis = analyzeAdaptiveSteps({
      sentence: longSentence,
      completedStages: [
        "core",
        "adjective",
        "prepositional_phrase",
        "adverb_or_clause",
      ],
      skippedStages: [],
    });

    expect(analysis.shouldAvoidOverExpanding).toBe(true);
    expect(analysis.recommendedNextStage).toBe("clarity_conciseness");
  });

  it("picks contextually relevant sensory questions instead of irrelevant senses", () => {
    expect(
      selectRelevantSensoryQuestion("Caddo farmers harvested sweet corn and squash."),
    ).toMatch(/smell|taste/i);
    expect(
      selectRelevantSensoryQuestion("A fierce storm rolled across the Gulf coast."),
    ).toMatch(/sound|hear/i);
  });

  it("prioritizes precision, reasoning, and clarity for informational and text-dependent genres without forcing emotions or metaphors", () => {
    for (const genre of ["informational", "text_dependent"] as const) {
      const analysis = analyzeAdaptiveSteps({
        sentence: "The Caddo built sturdy homes in East Texas.",
        writingGenre: genre,
        completedStages: [
          "core",
          "adjective",
          "prepositional_phrase",
          "adverb_or_clause",
        ],
        skippedStages: [],
      });

      const byId = new Map(
        analysis.recommendations.map((r) => [r.stageId, r]),
      );
      expect(byId.get("emotions")?.relevance).toBe("not_applicable");
      expect(byId.get("show_dont_tell")?.relevance).toBe("not_applicable");
      expect(byId.get("figurative_language")?.relevance).toBe("not_applicable");
      expect(byId.get("sensory_details")?.relevance).toBe("not_applicable");
      expect(byId.get("cause_and_effect")?.relevance).toBe("recommended");
      expect(analysis.recommendedNextStage).toBe("cause_and_effect");
    }
  });

  it("adapts recommendations for descriptive, opinion, argumentative, and creative genres", () => {
    const descriptive = analyzeAdaptiveSteps({
      sentence: "The tall pine trees stood along the forest trail.",
      writingGenre: "descriptive",
      completedStages: [
        "core",
        "adjective",
        "prepositional_phrase",
        "adverb_or_clause",
      ],
      skippedStages: [],
    });
    expect(descriptive.recommendedNextStage).toBe("sensory_details");

    const argumentative = analyzeAdaptiveSteps({
      sentence: "School libraries help students grow stronger reading habits.",
      writingGenre: "argumentative",
      completedStages: [
        "core",
        "adjective",
        "prepositional_phrase",
        "adverb_or_clause",
      ],
      skippedStages: [],
    });
    expect(argumentative.recommendedNextStage).toBe("cause_and_effect");
    const argById = new Map(
      argumentative.recommendations.map((r) => [r.stageId, r]),
    );
    expect(argById.get("emotions")?.relevance).toBe("not_applicable");
    expect(argById.get("figurative_language")?.relevance).toBe("not_applicable");
  });
});
