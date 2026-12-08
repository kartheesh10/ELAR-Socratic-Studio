import { describe, expect, it } from "vitest";
import {
  detectGrammarIssues,
  detectStyleSuggestions,
} from "@/lib/grammar/grammarEngine";

describe("grammarEngine — Socratic grammar & optional style detection", () => {
  it("detects past-time verb tense mismatch ('Yesterday I go to school.') without rewriting", () => {
    const issues = detectGrammarIssues("Yesterday I go to school.");
    const tenseIssue = issues.find((i) => i.category === "verb_tense");
    expect(tenseIssue).toBeDefined();
    expect(tenseIssue?.guidingQuestion).toMatch(/tense/i);
    expect(tenseIssue?.guidingQuestion.trim().endsWith("?")).toBe(true);
    expect(tenseIssue?.guidingQuestion).not.toContain("Yesterday I went");
  });

  it("detects subject-verb agreement, articles, singular/plural, apostrophes, and homophones", () => {
    expect(
      detectGrammarIssues("The dog run fast.").some(
        (i) => i.category === "subject_verb_agreement",
      ),
    ).toBe(true);

    expect(
      detectGrammarIssues("I saw a explorer near the bay.").some(
        (i) => i.category === "articles",
      ),
    ).toBe(true);

    expect(
      detectGrammarIssues("Three dog barked loudly.").some(
        (i) => i.category === "singular_plural",
      ),
    ).toBe(true);

    expect(
      detectGrammarIssues("They didnt bring horses.").some(
        (i) => i.category === "apostrophes",
      ),
    ).toBe(true);

    expect(
      detectGrammarIssues("The Caddo built there homes carefully.").some(
        (i) => i.category === "homophones",
      ),
    ).toBe(true);
  });

  it("detects fragments, redundant words, and double negatives", () => {
    expect(
      detectGrammarIssues("Because the rain fell.").some(
        (i) => i.category === "fragment",
      ),
    ).toBe(true);

    expect(
      detectGrammarIssues("The the big huge dog ran.").some(
        (i) => i.category === "redundant_words",
      ),
    ).toBe(true);

    expect(
      detectGrammarIssues("Texas was without no one.").some(
        (i) => i.category === "double_negative",
      ),
    ).toBe(true);
  });

  it("identifies optional blue-underline style opportunities (weak verbs, generic nouns, telling emotions)", () => {
    const style = detectStyleSuggestions(
      "The small dog ran through the park while the boy was nervous.",
    );
    expect(style.some((s) => s.stageId === "strong_verbs")).toBe(true);
    expect(style.some((s) => s.stageId === "specific_nouns")).toBe(true);
    expect(style.some((s) => s.stageId === "show_dont_tell")).toBe(true);
  });
});
