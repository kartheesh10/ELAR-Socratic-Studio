import { describe, expect, it } from "vitest";
import {
  detectClientSpellingIssues,
  detectSpellingIssuesComprehensive,
  validateSpellingWordComprehensive,
} from "@/lib/spelling/comprehensiveSpellChecker";
import {
  detectSpellingIssues,
  validateSpellingAttempt,
} from "@/lib/spelling/spellingEngine";

describe("spellingEngine — guided spelling detection & 5-level progressive hints", () => {
  it("flags misspelled words like 'beautifull' and 'quikly' without modifying the sentence", () => {
    const sentence = "The beautifull butterfly flew quikly.";
    const issues = detectSpellingIssues(sentence);
    expect(issues.map((i) => i.word)).toEqual(["beautifull", "quikly"]);
    // Offsets match exact character spans in the original sentence
    for (const issue of issues) {
      expect(sentence.slice(issue.startOffset, issue.endOffset)).toBe(
        issue.word,
      );
    }
  });

  it("supports American English, valid alternatives, contractions, compounds, and Texas/proper names", () => {
    const validSentences = [
      "Cabeza de Vaca and Estevanico travelled with Caddo farmers near Galveston Island.",
      "The grey-furred puppy wouldn't stop wagging its tail in the dome-shaped home.",
      "Yesterday Mateo visited Palo Duro Canyon with his favourite notebook.",
    ];

    for (const s of validSentences) {
      expect(detectSpellingIssues(s)).toEqual([]);
    }
  });

  it("supports dismissing uncertain or intentional words", () => {
    const sentence = "The beautifull butterfly flew quikly.";
    const filtered = detectSpellingIssues(sentence, ["beautifull"]);
    expect(filtered.map((i) => i.word)).toEqual(["quikly"]);
  });

  it("delivers 5 progressive hints before explicit instruction and confirms correct spelling", () => {
    const [issue] = detectSpellingIssues("The beautifull butterfly flew.");
    expect(issue).toBeDefined();

    const h1 = validateSpellingAttempt(issue, "beutifull", 1);
    expect(h1.correct).toBe(false);
    expect(h1.hintLevel).toBe(1);
    expect(h1.feedbackMessage.toLowerCase()).not.toContain("b-e-a-u-t-i-f-u-l");

    const h2 = validateSpellingAttempt(issue, "beutiful", 2);
    expect(h2.hintLevel).toBe(2);
    expect(h2.feedbackMessage).toMatch(/syllable/i);

    const h3 = validateSpellingAttempt(issue, "beautful", 3);
    expect(h3.hintLevel).toBe(3);
    expect(h3.feedbackMessage).toMatch(/root|suffix/i);

    const h4 = validateSpellingAttempt(issue, "beautifl", 4);
    expect(h4.hintLevel).toBe(4);
    expect(h4.feedbackMessage).toContain("_");

    const h5 = validateSpellingAttempt(issue, "beautefull", 5);
    expect(h5.hintLevel).toBe(5);
    expect(h5.feedbackMessage).toMatch(/wonderful|playful/i);

    const h6 = validateSpellingAttempt(issue, "beautifull", 6);
    expect(h6.hintLevel).toBe(6);
    expect(h6.showsExplicitInstruction).toBe(true);

    const solved = validateSpellingAttempt(issue, "beautiful", 7);
    expect(solved.correct).toBe(true);
    expect(solved.feedbackMessage).toMatch(/manually fix/i);
  });

  it("uses nspell + dictionary-en to catch uncommon and short misspellings while accepting American, British, proper nouns, and custom words", async () => {
    const sentence = "Teh explorers had to accomodate neccessary supplies.";
    const issues = await detectSpellingIssuesComprehensive(sentence);
    expect(issues.map((i) => i.word)).toEqual([
      "Teh",
      "accomodate",
      "neccessary",
    ]);
    for (const issue of issues) {
      expect(sentence.slice(issue.startOffset, issue.endOffset)).toBe(
        issue.word,
      );
    }

    const cleanSentences = [
      "Birds fly.",
      "Stop!",
      "Cabeza de Vaca and Estevanico travelled with Caddo farmers near Galveston Island.",
      "Our neighbour organised a colourful theatre show at the centre.",
      "Mateo's well-known grey-furred puppy wouldn't stop wagging its tail.",
    ];
    for (const clean of cleanSentences) {
      expect(await detectSpellingIssuesComprehensive(clean)).toEqual([]);
    }

    // Custom/student-defined words are respected
    expect(
      await detectSpellingIssuesComprehensive(
        "The blorptastic kite soared.",
        [],
        ["blorptastic"],
      ),
    ).toEqual([]);
  });

  it("never leaks expected spellings on initial client detection and validates dictionary words progressively", async () => {
    const clientIssues = await detectClientSpellingIssues(
      "We must accomodate everyone.",
    );
    expect(clientIssues).toHaveLength(1);
    expect(clientIssues[0].word).toBe("accomodate");
    expect("acceptedSpellings" in clientIssues[0]).toBe(false);
    expect("explicitRule" in clientIssues[0]).toBe(false);

    // Hints 1-5 never reveal "accommodate" verbatim
    for (let level = 1; level <= 5; level += 1) {
      const hint = await validateSpellingWordComprehensive(
        "accomodate",
        "acommodate",
        level,
      );
      expect(hint.correct).toBe(false);
      expect(hint.showsExplicitInstruction).toBe(false);
      expect(hint.feedbackMessage.toLowerCase()).not.toContain("accommodate");
    }

    const solved = await validateSpellingWordComprehensive(
      "accomodate",
      "accommodate",
      6,
    );
    expect(solved.correct).toBe(true);
    expect(solved.feedbackMessage).toMatch(/manually fix/i);
  });
});
