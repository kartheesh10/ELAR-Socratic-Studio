import { describe, expect, it } from "vitest";
import type { StretchStageId } from "@/domain/writing";
import {
  coachingEngine,
  countWords,
  DEFAULT_WRITING_PROMPT,
  findAddedWords,
} from "@/services/coachingEngine";

const BASE_CONTEXT = {
  sentenceNumber: 1,
  writingPrompt: DEFAULT_WRITING_PROMPT,
  gradeBand: "elementary" as const,
};

describe("coachingEngine — 4-stage Stretch Your Sentence state machine", () => {
  it("coaches gently on Stage 1 capitalization, ending punctuation, and run-on drafts", () => {
    const missingCapital = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "core",
      currentDraft: "native tribes would thrive.",
      previousStageSentence: null,
    });
    expect(missingCapital.status).toBe("needs_revision");
    expect(missingCapital.nextStage).toBe("core");
    expect(missingCapital.guidingQuestion).toMatch(/\?$/);
    expect(
      missingCapital.checklist.find((c) => c.id === "capital-letter")?.passed,
    ).toBe(false);

    const missingPeriod = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "core",
      currentDraft: "Native tribes would thrive",
      previousStageSentence: null,
    });
    expect(missingPeriod.status).toBe("needs_revision");
    expect(
      missingPeriod.checklist.find((c) => c.id === "ending-punctuation")
        ?.passed,
    ).toBe(false);

    const longRunOn = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "core",
      currentDraft:
        "Native tribes would live in Texas and they would farm corn and they would hunt bison and they would trade turquoise and Spanish explorers would never bring horses or metal tools to Texas.",
      previousStageSentence: null,
    });
    expect(longRunOn.status).toBe("needs_revision");
    expect(
      longRunOn.checklist.find((c) => c.id === "focused-core")?.passed,
    ).toBe(false);
  });

  it("walks cleanly through all 4 stages from a baseline sentence to a stretched sentence", () => {
    const stage1Sentence = "Native tribes would thrive.";
    const res1 = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "core",
      currentDraft: stage1Sentence,
      previousStageSentence: null,
    });
    expect(res1.status).toBe("stage_complete");
    expect(res1.nextStage).toBe("adjective");

    // Stage 2: Unchanged draft should prompt revision
    const res2Unchanged = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "adjective",
      currentDraft: stage1Sentence,
      previousStageSentence: stage1Sentence,
    });
    expect(res2Unchanged.status).toBe("needs_revision");

    // Stage 2: Adding adjective passes
    const stage2Sentence = "Peaceful Native tribes would thrive.";
    const res2 = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "adjective",
      currentDraft: stage2Sentence,
      previousStageSentence: stage1Sentence,
    });
    expect(res2.status).toBe("stage_complete");
    expect(res2.nextStage).toBe("prepositional_phrase");
    expect(res2.addedWords).toContain("Peaceful");

    // Stage 3: Adding prepositional phrase passes
    const stage3Sentence =
      "Peaceful Native tribes would thrive along the Texas coast.";
    const res3 = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "prepositional_phrase",
      currentDraft: stage3Sentence,
      previousStageSentence: stage2Sentence,
    });
    expect(res3.status).toBe("stage_complete");
    expect(res3.nextStage).toBe("adverb_or_clause");
    expect(res3.whatImproved).toContain("along the Texas");

    // Stage 4: Adding subordinating conjunction clause passes & marks complete
    const stage4Sentence =
      "Peaceful Native tribes would thrive along the Texas coast because no European ships arrived.";
    const res4 = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "adverb_or_clause",
      currentDraft: stage4Sentence,
      previousStageSentence: stage3Sentence,
    });
    expect(res4.status).toBe("stage_complete");
    expect(res4.nextStage).toBe("complete");
    expect(res4.whatImproved).toContain("because");
  });

  it("also accepts an adverb in Stage 4", () => {
    const prev = "Skilled Caddo farmers grew corn in East Texas.";
    const next = "Skilled Caddo farmers grew corn peacefully in East Texas.";
    const res = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "adverb_or_clause",
      currentDraft: next,
      previousStageSentence: prev,
    });
    expect(res.status).toBe("stage_complete");
    expect(res.nextStage).toBe("complete");
    expect(res.whatImproved).toContain("peacefully");
  });

  it("computes word counts and newly added words accurately", () => {
    expect(countWords("Native tribes lived freely.")).toBe(4);
    expect(
      findAddedWords(
        "The dog ran.",
        "The fluffy brown dog ran quickly.",
      ),
    ).toEqual(["fluffy", "brown", "quickly"]);
  });

  it("enforces strict Socratic zero-answer-leakage across all micro-lessons and responses", () => {
    const stageIds: StretchStageId[] = [
      "core",
      "adjective",
      "prepositional_phrase",
      "adverb_or_clause",
    ];
    const forbiddenPromptTopicTerms = [
      /\btexas\b/i,
      /\bexplorer/i,
      /\bcabeza\b/i,
      /\bspanish\b/i,
      /\bcaddo\b/i,
      /\bkarankawa\b/i,
    ];
    const forbiddenRewritePhrases = [
      /here('s| is) a better/i,
      /you should write:/i,
      /try writing:/i,
      /rewrite it as:/i,
    ];

    for (const stageId of stageIds) {
      const lesson = coachingEngine.getMicroLesson(stageId);
      expect(lesson.examples).toHaveLength(2);
      expect(lesson.tryItQuestion.trim().endsWith("?")).toBe(true);

      // Micro-lesson examples MUST be completely unrelated to Texas / explorers
      for (const ex of lesson.examples) {
        const combined = `${ex.before} ${ex.after} ${ex.explanation}`;
        for (const topicRegex of forbiddenPromptTopicTerms) {
          expect(combined).not.toMatch(topicRegex);
        }
      }

      // Opening Socratic prompts must never rewrite answers
      const opening = coachingEngine.getStageOpeningPrompt(stageId, 1);
      expect(opening.trim().endsWith("?")).toBe(true);
      for (const rewriteRegex of forbiddenRewritePhrases) {
        expect(opening).not.toMatch(rewriteRegex);
      }
    }
  });

  it("catches double negatives and Texas historical misconceptions in offline API fallback mode", () => {
    const draft =
      "Texas would be empty and without no one in the state there wouldn't be history";
    const apiRes = coachingEngine.evaluateToApiResponse({
      prompt: DEFAULT_WRITING_PROMPT,
      currentStage: "core",
      studentSentence: draft,
      previousSentence: null,
      capturedNotes: [],
      gradeLevel: "elementary",
      requestHint: false,
    });

    expect(apiRes.status).toBe("needs_revision");
    expect(apiRes.mode).toBe("offline_rules");
    expect(apiRes.coachQuestion.trim().endsWith("?")).toBe(true);
    expect(apiRes.coachQuestion.toLowerCase()).toMatch(/paragraph 1|native|thriving|already/);
    expect(apiRes.detectedStrengths.length).toBeGreaterThan(0);

    // Hint mode returns valid microLesson with 2 unrelated examples
    const hintRes = coachingEngine.evaluateToApiResponse({
      prompt: DEFAULT_WRITING_PROMPT,
      currentStage: "adjective",
      studentSentence: "Native tribes would thrive.",
      previousSentence: "Native tribes would thrive.",
      capturedNotes: [],
      gradeLevel: "elementary",
      requestHint: true,
    });
    expect(hintRes.microLesson).toBeDefined();
    expect(hintRes.microLesson?.examples).toHaveLength(2);
  });

  it("supports all 15 dimensions with unrelated micro-lesson examples and clean Steps 5–15 evaluation", () => {
    const allStages = coachingEngine.listStageConfigs();
    expect(allStages).toHaveLength(15);

    const forbiddenTopicTerms = [
      /\btexas\b/i,
      /\bexplorer/i,
      /\bcabeza\b/i,
      /\bspanish\b/i,
      /\bcaddo\b/i,
      /\bkarankawa\b/i,
    ];

    for (const cfg of allStages) {
      const lesson = coachingEngine.getMicroLesson(cfg.id);
      expect(lesson.examples).toHaveLength(2);
      expect(lesson.tryItQuestion.trim().endsWith("?")).toBe(true);
      for (const ex of lesson.examples) {
        const text = `${ex.before} ${ex.after} ${ex.explanation}`;
        for (const regex of forbiddenTopicTerms) {
          expect(text).not.toMatch(regex);
        }
      }
    }

    // Step 5: Strong Action Verbs
    const verbRes = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "strong_verbs",
      previousStageSentence: "The small dog ran through the park.",
      currentDraft: "The small dog darted through the park.",
    });
    expect(verbRes.status).toBe("stage_complete");

    // Step 9: Show, Don't Tell
    const showRes = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "show_dont_tell",
      previousStageSentence: "The boy was nervous before the speech.",
      currentDraft: "The boy fidgeted with his trembling hands before the speech.",
    });
    expect(showRes.status).toBe("stage_complete");

    // Step 13: Sentence Variety
    const varietyRes = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "sentence_variety",
      previousStageSentence: "Peaceful Native tribes thrived along the coast.",
      currentDraft: "Along the coast, peaceful Native tribes thrived.",
    });
    expect(varietyRes.status).toBe("stage_complete");

    // Step 14: Clarity & Conciseness allows splitting into two clean sentences
    const splitRes = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "clarity_conciseness",
      previousStageSentence:
        "Peaceful Caddo farmers harvested rich corn along East Texas rivers and they traded goods freely across quiet trails.",
      currentDraft:
        "Peaceful Caddo farmers harvested rich corn along East Texas rivers. They also traded goods freely across quiet trails.",
    });
    expect(splitRes.status).toBe("stage_complete");
    expect(splitRes.whatImproved).toMatch(/split/i);

    // Step 15: Independent Proofreading catches remaining spelling mistakes, passes once fixed
    const proofNeedsFix = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "proofreading",
      previousStageSentence: "The beautifull butterfly fluttered quikly.",
      currentDraft: "The beautifull butterfly fluttered quikly.",
    });
    expect(proofNeedsFix.status).toBe("needs_revision");

    const proofClean = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "proofreading",
      previousStageSentence: "The beautifull butterfly fluttered quikly.",
      currentDraft: "The beautiful butterfly fluttered quickly.",
    });
    expect(proofClean.status).toBe("stage_complete");
    expect(proofClean.nextStage).toBe("complete");
  });

  it("accepts short valid sentences, imperatives, and complex sentences in Stage 1", () => {
    const validStage1 = [
      "Birds fly.",
      "Stop!",
      "The dog barked.",
      "The children played outside.",
      "Although it was raining, we continued playing.",
      "The Coastal Plains receive heavy rainfall.",
      "Cowboys drove cattle north.",
    ];

    for (const draft of validStage1) {
      const res = coachingEngine.evaluateAttempt({
        ...BASE_CONTEXT,
        stage: "core",
        currentDraft: draft,
        previousStageSentence: null,
      });
      expect(res.status, `Expected "${draft}" to pass Stage 1`).toBe(
        "stage_complete",
      );
      expect(res.nextStage).toBe("adjective");
    }
  });

  it("flags noun-phrase fragments, dependent-clause fragments, participle fragments, and fused run-ons with Socratic questions", () => {
    const invalidStage1 = [
      "The beautiful garden.",
      "The boy quickly.",
      "Because it was raining.",
      "The dog running through the park.",
      "I went home I ate dinner.",
      "I went home, I ate dinner.",
    ];

    for (const draft of invalidStage1) {
      const res = coachingEngine.evaluateAttempt({
        ...BASE_CONTEXT,
        stage: "core",
        currentDraft: draft,
        previousStageSentence: null,
      });
      expect(res.status, `Expected "${draft}" to need revision`).toBe(
        "needs_revision",
      );
      expect(res.nextStage).toBe("core");
      expect((res.guidingQuestion.match(/\?/g) ?? []).length).toBe(1);
    }
  });

  it("accepts valid full-sentence rewrites across stages without rigid word-for-word matching and rejects suffix-trap nouns as adjectives", () => {
    // Suffix-trap noun "animal" should NOT pass Stage 2 adjective check
    const suffixTrap = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "adjective",
      previousStageSentence: "The dog barked.",
      currentDraft: "The animal barked.",
    });
    expect(suffixTrap.status).toBe("needs_revision");

    // Complete rewrite adding a genuine adjective passes Stage 2
    const fullRewriteAdj = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "adjective",
      previousStageSentence: "Birds fly.",
      currentDraft: "Bright hawks soared.",
    });
    expect(fullRewriteAdj.status).toBe("stage_complete");

    // Full rewrite adding where/when passes Stage 3
    const fullRewritePrep = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "prepositional_phrase",
      previousStageSentence: "Bright hawks soared.",
      currentDraft: "Above the canyon, bright hawks glided.",
    });
    expect(fullRewritePrep.status).toBe("stage_complete");

    // Trivial article swap ("The" -> "A") should NOT pass Step 13 sentence variety
    const trivialSwap = coachingEngine.evaluateAttempt({
      ...BASE_CONTEXT,
      stage: "sentence_variety",
      previousStageSentence: "The dog barked loudly.",
      currentDraft: "A dog barked loudly.",
    });
    expect(trivialSwap.status).toBe("needs_revision");
  });
});
