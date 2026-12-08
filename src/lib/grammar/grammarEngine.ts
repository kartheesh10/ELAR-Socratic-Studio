import type { GrammarIssue, StyleSuggestion } from "@/domain/writing";
import { analyzeSentenceStructure } from "@/lib/grammar/sentenceStructure";

/**
 * Detects grammar, mechanics, and punctuation issues WITHOUT automatically
 * rewriting the student's text. Every issue carries a focused Socratic
 * guiding question so the student fixes the sentence independently.
 */
export function detectGrammarIssues(sentence: string): GrammarIssue[] {
  const trimmed = sentence.trim();
  if (trimmed.length === 0) return [];

  const issues: GrammarIssue[] = [];
  const pushRegexMatches = (
    regex: RegExp,
    category: GrammarIssue["category"],
    ruleLabel: string,
    buildQuestion: (matched: string) => string,
  ) => {
    const flags = regex.flags.includes("g") ? regex.flags : `${regex.flags}g`;
    const globalRegex = new RegExp(regex.source, flags);
    let m: RegExpExecArray | null;
    while ((m = globalRegex.exec(sentence)) !== null) {
      issues.push({
        id: `gram-${category}-${m.index}`,
        category,
        ruleLabel,
        matchedText: m[0],
        startOffset: m.index,
        endOffset: m.index + m[0].length,
        guidingQuestion: buildQuestion(m[0]),
      });
    }
  };

  // 1. Verb tense (past time marker + present verb, e.g. "Yesterday I go to school.")
  pushRegexMatches(
    /\b(?:yesterday|last\s+(?:night|week|year|summer)|long\s+ago|in\s+15\d\d)\b[^.!?]{0,24}\b(go|run|eat|see|come|make|take|give|walk|play|live|say|is|are)\b/i,
    "verb_tense",
    "Verb Tense",
    (matched) =>
      `You are describing something that happened in the past (“${matched}”). Which tense should your action word use?`,
  );

  // 2. Tense consistency (mixing past and present verbs connected by "and")
  pushRegexMatches(
    /\b(?:walked|ran|sailed|lived|farmed|hunted|played|jumped|watched|traveled)\b[^.!?]{0,20}\band\s+(?:walks|runs|sails|lives|farms|hunts|plays|jumps|watches|travels|go|goes)\b/i,
    "tense_consistency",
    "Tense Consistency",
    (matched) =>
      `Look at the two action words in “${matched}”—how can you keep both verbs in the same time tense?`,
  );

  // 3. Subject-verb agreement
  pushRegexMatches(
    /\b(?:(?:he|she|it|the\s+(?:dog|cat|boy|girl|explorer|tribe|horse|farmer))\s+(?:run|walk|jump|live|grow|play|don't|were|are)|(?:they|we|tribes|explorers|farmers|horses|dogs|people)\s+(?:is|was|runs|walks|lives|grows|has))\b/i,
    "subject_verb_agreement",
    "Subject-Verb Agreement",
    (matched) =>
      `Read “${matched}” out loud—does the action word match whether your subject is one or more than one?`,
  );

  // 4. Singular and plural nouns after number/plural quantifiers
  pushRegexMatches(
    /\b(?:two|three|four|five|six|many|several|hundreds\s+of)\s+(?:dog|cat|tribe|explorer|village|horse|ship|river|farmer|animal|crop|friend|boy|girl|bird|tree)\b/i,
    "singular_plural",
    "Singular & Plural Nouns",
    (matched) =>
      `Look at “${matched}”—when there is more than one, how should the noun at the end change?`,
  );

  // 5. Articles ("a" before vowel sound / "an" before consonant sound)
  pushRegexMatches(
    /\ba\s+(?:apple|explorer|island|animal|ocean|eagle|owl|acorn|indian|indigenous|early|ancient|open|endless|enormous|unfamiliar|important)\b/i,
    "articles",
    "Articles (a / an)",
    (matched) =>
      `Say “${matched}” out loud—before a word starting with a vowel sound, which article sounds smoother: 'a' or 'an'?`,
  );
  pushRegexMatches(
    /\ban\s+(?:dog|cat|tribe|ship|horse|boy|girl|peaceful|brave|tall|small|big|wide|sandy|spanish|native|texas)\b/i,
    "articles",
    "Articles (a / an)",
    (matched) =>
      `Say “${matched}” out loud—before a consonant sound, should you use 'a' or 'an'?`,
  );

  // 6. Pronouns ("me and ..." as subject, nonstandard reflexives)
  pushRegexMatches(
    /\b(?:me\s+and\s+[a-z]+\s+(?:went|ran|saw|played|walked|lived)|hisself|theirself|theirselves)\b/i,
    "pronouns",
    "Pronoun Form",
    (matched) =>
      `Take a second look at the pronoun in “${matched}”—which standard pronoun form fits best here?`,
  );

  // 7. Capitalization (sentence start, standalone "i", proper noun "texas" / "spanish")
  const firstAlphaIdx = sentence.search(/[A-Za-z]/);
  if (
    firstAlphaIdx >= 0 &&
    sentence[firstAlphaIdx] !== sentence[firstAlphaIdx].toUpperCase()
  ) {
    const firstWordMatch = sentence.slice(firstAlphaIdx).match(/^[A-Za-z]+/);
    const firstWord = firstWordMatch ? firstWordMatch[0] : sentence[firstAlphaIdx];
    issues.push({
      id: `gram-cap-start-${firstAlphaIdx}`,
      category: "capitalization",
      ruleLabel: "Capitalization",
      matchedText: firstWord,
      startOffset: firstAlphaIdx,
      endOffset: firstAlphaIdx + firstWord.length,
      guidingQuestion:
        "Take a peek at the very first word—what kind of letter begins a complete sentence?",
    });
  }

  pushRegexMatches(
    /(?:^|\s)(i)(?=\s|['’]|$)/,
    "capitalization",
    "Capitalizing 'I'",
    () =>
      "When you use the word 'I' by itself to talk about yourself, should it be lowercase or uppercase?",
  );

  pushRegexMatches(
    /\b(texas|spanish|galveston|caddo|karankawa|coronado|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/,
    "capitalization",
    "Proper Noun Capitalization",
    (matched) =>
      `Look at “${matched}”—is that the specific name of a place, people, or day that needs a capital letter?`,
  );

  // 8. Missing apostrophes in common contractions
  pushRegexMatches(
    /\b(dont|cant|wont|didnt|wouldnt|couldnt|shouldnt|isnt|arent|wasnt|werent|theyre|youre|im)\b/i,
    "apostrophes",
    "Apostrophes in Contractions",
    (matched) =>
      `Look at “${matched}”—two words were combined into a contraction, so where does the apostrophe belong?`,
  );

  // 9. Contextual homophones (there/their/they're, your/you're, to/too, then/than)
  pushRegexMatches(
    /\b(?:there\s+(?:homes|villages|land|crops|canoes|horses|food|families|friends|hands)|their\s+(?:was|were|is|are|would|lived)|your\s+(?:welcome|going|running|writing)|more\s+[a-z]+\s+then\b|better\s+then\b|bigger\s+then\b|faster\s+then\b)\b/i,
    "homophones",
    "Word Choice (Homophone)",
    (matched) =>
      `Check the sound-alike word in “${matched}”—which spelling matches the exact meaning you want here?`,
  );

  // 10. Double negatives
  pushRegexMatches(
    /\b(?:without\s+no\s+(?:one|body|people|history|tribes|way)|without\s+(?:nobody|nothing|none)|(?:wouldn't|didn't|don't|can't|never)\b[^.!?]{0,20}\b(?:no\s+one|nobody|nothing|none))\b/i,
    "double_negative",
    "Double Negative",
    (matched) =>
      `Read “${matched}” carefully—when two negative words sit together they flip your meaning, so which single negative word keeps your meaning clear?`,
  );

  // 11. Redundant / repeated adjacent words ("the the", "very very", "big huge")
  pushRegexMatches(
    /\b([a-z]+)\s+\1\b/i,
    "redundant_words",
    "Repeated Word",
    (matched) =>
      `Notice that “${matched}” repeats the same word twice—can you trim the extra copy?`,
  );
  pushRegexMatches(
    /\b(?:big\s+huge|small\s+tiny|fast\s+quickly|very\s+extremely|end\s+result|free\s+gift)\b/i,
    "redundant_words",
    "Redundant Words",
    (matched) =>
      `In “${matched}”, both words say almost the exact same thing—which single stronger word would make your sentence crisper?`,
  );

  // 12. Incorrect word order (simple elementary patterns like "dog small", "always is")
  pushRegexMatches(
    /\b(?:the\s+(?:dog|cat|boy|girl|horse|ship)\s+(?:small|big|brown|red|tall|fast|happy))\b/i,
    "word_order",
    "Word Order",
    (matched) =>
      `Read “${matched}” aloud—in English, does the describing word usually come before or after the noun?`,
  );

  // 13. Structural completeness check (noun-phrase, dependent-clause, participle fragments & fused/comma-splice run-ons)
  const structure = analyzeSentenceStructure(trimmed);
  if (
    structure.completeness === "incomplete" &&
    structure.guidingQuestion &&
    (structure.structureType === "fragment_missing_verb" ||
      structure.structureType === "dependent_clause_fragment" ||
      structure.structureType === "participle_fragment")
  ) {
    issues.push({
      id: "gram-fragment-0",
      category: "fragment",
      ruleLabel: "Sentence Fragment",
      matchedText: trimmed,
      startOffset: 0,
      endOffset: sentence.length,
      guidingQuestion: structure.guidingQuestion,
    });
  }

  // 14. Missing ending punctuation
  if (!/[.!?]["'”’]?$/.test(trimmed)) {
    const endStart = Math.max(0, sentence.trimEnd().length - 1);
    issues.push({
      id: "gram-punct-end",
      category: "punctuation",
      ruleLabel: "Ending Punctuation",
      matchedText: sentence.slice(endStart).trim() || trimmed,
      startOffset: endStart,
      endOffset: sentence.trimEnd().length,
      guidingQuestion:
        "How will your reader know where this complete thought stops at the end?",
    });
  }

  // 15. Run-on check (fused run-on, comma splice, >28 words unsplit, or 3+ coordinating conjunctions)
  const words = trimmed.match(/[A-Za-z0-9]+/g) ?? [];
  const coordCount = (trimmed.toLowerCase().match(/\b(and|but|so)\b/g) ?? [])
    .length;
  if (
    structure.structureType === "fused_run_on" ||
    structure.structureType === "comma_splice_run_on"
  ) {
    issues.push({
      id: "gram-run-on",
      category: "run_on",
      ruleLabel: "Run-On Sentence",
      matchedText: trimmed,
      startOffset: 0,
      endOffset: sentence.length,
      guidingQuestion:
        structure.guidingQuestion ??
        "It sounds like two complete thoughts are joined without proper punctuation—how could you separate or connect them cleanly?",
    });
  } else if (
    (words.length > 28 && !/[.!?]\s+[A-Z]/.test(trimmed)) ||
    coordCount >= 3
  ) {
    issues.push({
      id: "gram-run-on",
      category: "run_on",
      ruleLabel: "Run-On Sentence",
      matchedText: trimmed,
      startOffset: 0,
      endOffset: sentence.length,
      guidingQuestion:
        "You have several big ideas packed into one long breath—could you tighten this or split it cleanly into two clear sentences?",
    });
  }

  return issues;
}

const WEAK_VERBS_REGEX =
  /\b(ran|run|went|go|walked|walk|got|get|said|say|made|make|did|do|looked|look|saw|see|lived|live)\b/gi;
const GENERIC_NOUNS_REGEX =
  /\b(dog|cat|animal|animals|person|people|place|places|thing|things|stuff|food|boy|girl|man|woman|group|groups|area|way)\b/gi;
const TELLING_EMOTIONS_REGEX =
  /\b(?:was|were|felt|feel|is|are|seemed)\s+(?:nervous|scared|afraid|happy|sad|angry|mad|excited|worried|proud|lonely|frightened)\b/gi;

/**
 * Detects optional writing-improvement opportunities (rendered with blue underlines)
 * without forcing changes when the student's wording is already strong.
 */
export function detectStyleSuggestions(sentence: string): StyleSuggestion[] {
  const suggestions: StyleSuggestion[] = [];
  if (sentence.trim().length === 0) return suggestions;

  let m: RegExpExecArray | null;

  WEAK_VERBS_REGEX.lastIndex = 0;
  if ((m = WEAK_VERBS_REGEX.exec(sentence)) !== null) {
    suggestions.push({
      id: `style-verb-${m.index}`,
      stageId: "strong_verbs",
      label: "Stronger Verb Opportunity",
      matchedText: m[0],
      startOffset: m.index,
      endOffset: m.index + m[0].length,
      guidingQuestion: `Can you replace “${m[0]}” with a more specific action word that shows exactly how it moved or acted?`,
    });
  }

  GENERIC_NOUNS_REGEX.lastIndex = 0;
  if ((m = GENERIC_NOUNS_REGEX.exec(sentence)) !== null) {
    suggestions.push({
      id: `style-noun-${m.index}`,
      stageId: "specific_nouns",
      label: "More Specific Noun",
      matchedText: m[0],
      startOffset: m.index,
      endOffset: m.index + m[0].length,
      guidingQuestion: `Could you name a more specific kind of “${m[0]}” if it helps your reader picture it more clearly?`,
    });
  }

  TELLING_EMOTIONS_REGEX.lastIndex = 0;
  if ((m = TELLING_EMOTIONS_REGEX.exec(sentence)) !== null) {
    suggestions.push({
      id: `style-show-${m.index}`,
      stageId: "show_dont_tell",
      label: "Show, Don't Tell",
      matchedText: m[0],
      startOffset: m.index,
      endOffset: m.index + m[0].length,
      guidingQuestion: `Instead of just telling “${m[0]}”, what action, expression, or body clue could help the reader feel that emotion?`,
    });
  }

  return suggestions;
}
