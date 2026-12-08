import type { NSpellInstance } from "nspell";
import type { ClientSpellingIssue, SpellingIssue } from "@/domain/writing";
import { getEnglishSpellChecker } from "@/lib/spelling/dictionaryLoader";
import {
  buildPartialPattern,
  damerauLevenshtein,
  KNOWN_MISSPELLINGS,
  normalizeToken,
  toClientSpellingIssue,
  validateSpellingAttempt,
  type SpellingValidationResult,
} from "@/lib/spelling/spellingEngine";

/**
 * Contractions missing an apostrophe are intentionally handled by `grammarEngine`
 * under `apostrophes` rather than double-flagged as spelling mistakes.
 */
const APOSTROPHE_GRAMMAR_TOKENS = new Set<string>([
  "dont",
  "didnt",
  "wouldnt",
  "couldnt",
  "shouldnt",
  "isnt",
  "arent",
  "wasnt",
  "werent",
  "theyre",
  "youre",
  "im",
  "havent",
  "hasnt",
  "hadnt",
]);

function countEstimatedSyllables(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-z]/g, "");
  if (cleaned.length <= 3) return 1;
  const withoutSilentE = cleaned.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "");
  const matches = withoutSilentE.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

function findValidTranspositions(
  checker: NSpellInstance,
  word: string,
): string[] {
  const results: string[] = [];
  for (let i = 0; i < word.length - 1; i += 1) {
    if (word[i] === word[i + 1]) continue;
    const swapped =
      word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2);
    if (checker.correct(swapped) && !results.includes(swapped)) {
      results.push(swapped);
    }
  }
  return results;
}

function getRankedSuggestions(
  checker: NSpellInstance,
  rawWord: string,
  normalized: string,
): string[] {
  const transpositions = findValidTranspositions(checker, normalized);
  const hunspellLower = checker.suggest(normalized);
  const hunspellRaw = rawWord !== normalized ? checker.suggest(rawWord) : [];

  const merged: string[] = [];
  for (const candidate of [...transpositions, ...hunspellLower, ...hunspellRaw]) {
    const clean = candidate.trim();
    if (!clean) continue;
    if (!merged.some((existing) => existing.toLowerCase() === clean.toLowerCase())) {
      merged.push(clean);
    }
  }

  merged.sort((a, b) => {
    const distA = damerauLevenshtein(normalized, a.toLowerCase());
    const distB = damerauLevenshtein(normalized, b.toLowerCase());
    if (distA !== distB) return distA - distB;
    return (
      Math.abs(a.length - normalized.length) -
      Math.abs(b.length - normalized.length)
    );
  });

  return merged.slice(0, 6);
}

function isWordValidInDictionary(
  checker: NSpellInstance,
  rawWord: string,
  normalized: string,
): boolean {
  if (normalized.length <= 1) return true;
  if (/^\d+(?:s|st|nd|rd|th)?$/.test(normalized)) return true;
  if (KNOWN_MISSPELLINGS[normalized]) return false;

  if (checker.correct(rawWord) || checker.correct(normalized)) {
    return true;
  }

  const straightRaw = rawWord.replace(/[’‘]/g, "'");
  if (straightRaw !== rawWord && checker.correct(straightRaw)) {
    return true;
  }

  // Possessives: "dog's", "tribes'", "Mateo's", "Caddo's"
  if (normalized.endsWith("'s") || normalized.endsWith("'")) {
    const stemRaw = straightRaw.replace(/'s?$/i, "");
    const stemLower = normalized.replace(/'s?$/, "");
    if (
      stemLower.length >= 2 &&
      (checker.correct(stemRaw) ||
        checker.correct(stemLower) ||
        /^[A-ZÀ-Ö]/.test(stemRaw))
    ) {
      return true;
    }
  }

  // Hyphenated compound words: valid if every segment is valid
  if (normalized.includes("-")) {
    const rawParts = rawWord.split("-").filter(Boolean);
    if (
      rawParts.length >= 2 &&
      rawParts.every((part) =>
        isWordValidInDictionary(checker, part, normalizeToken(part)),
      )
    ) {
      return true;
    }
  }

  return false;
}

function findSwapIndex(a: string, b: string): number {
  if (a.length !== b.length) return -1;
  for (let i = 0; i < a.length - 1; i += 1) {
    if (
      a[i] !== b[i] &&
      a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(0, i) === b.slice(0, i) &&
      a.slice(i + 2) === b.slice(i + 2)
    ) {
      return i;
    }
  }
  return -1;
}

function buildDynamicHints(
  rawWord: string,
  normalized: string,
  bestCandidate: string | null,
): Pick<
  SpellingIssue,
  "syllableHint" | "rootHint" | "patternHint" | "ruleExample" | "explicitRule"
> {
  const target = bestCandidate?.toLowerCase() ?? normalized;
  const syllables = countEstimatedSyllables(target);
  const syllableHint =
    syllables === 1
      ? `Say “${rawWord}” slowly—it is 1 syllable. Listen closely to every sound from beginning to end.`
      : `Clap out the ${syllables} syllables of this word slowly—does each syllable have all the letters it needs?`;

  let rootHint = `Look closely at the middle and ending of “${rawWord}”—check whether a letter is missing, doubled, or swapped.`;
  let ruleExample =
    "Compare the sound pattern with familiar words—check doubled consonants (like 'running'), silent 'e' (like 'hopeful'), and vowel teams (like 'friend' or 'field').";

  if (bestCandidate) {
    if (target.length > normalized.length) {
      rootHint = `Your spelling “${rawWord}” seems to be missing ${
        target.length - normalized.length === 1
          ? "a letter"
          : "a couple of letters"
      }—say each syllable slowly to hear what is missing!`;
      ruleExample =
        "Sometimes an unstressed syllable or doubled consonant hides when we say a word fast—just like the middle 'er' in 'different' or the double 'c' in 'accident'.";
    } else if (target.length < normalized.length) {
      rootHint = `Look carefully—your spelling “${rawWord}” may have an extra letter that does not belong!`;
      ruleExample =
        "Watch out for extra doubled letters—just like 'wonderful' ends with one 'l' and 'writing' has one 't'.";
    } else if (damerauLevenshtein(normalized, target) === 1) {
      if (findSwapIndex(normalized, target) !== -1) {
        rootHint = `All the right letters are right there in “${rawWord}”, but two neighbor letters got swapped!`;
        ruleExample =
          "Check pairs of letters that easily flip when typing—just like 'th' in 'this' or 'ie' in 'field'.";
      } else {
        rootHint = `Almost every letter in “${rawWord}” is right—check one vowel or consonant sound carefully!`;
      }
    }
  }

  const patternHint = bestCandidate
    ? buildPartialPattern(bestCandidate.toLowerCase())
    : buildPartialPattern(normalized);

  const explicitRule = bestCandidate
    ? `Study the standard spelling “${bestCandidate}” closely, then cover it in your mind and type it yourself from memory.`
    : `Double-check each syllable of “${rawWord}” and try spelling it one part at a time.`;

  return {
    syllableHint,
    rootHint,
    patternHint,
    ruleExample,
    explicitRule,
  };
}

/**
 * Full server-side spelling detector backed by cached `nspell` + `dictionary-en`
 * plus the curated elementary pattern bank.
 * ALWAYS call `toClientSpellingIssue` before returning initial detection over HTTP.
 */
export async function detectSpellingIssuesComprehensive(
  sentence: string,
  dismissedWords: readonly string[] = [],
  customWords: readonly string[] = [],
): Promise<SpellingIssue[]> {
  if (!sentence.trim()) return [];
  const checker = await getEnglishSpellChecker();

  const ignoredSet = new Set<string>([
    ...dismissedWords.map((w) => normalizeToken(w)),
    ...customWords.map((w) => normalizeToken(w)),
  ]);

  const issues: SpellingIssue[] = [];
  const wordRegex = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’-][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g;

  let match: RegExpExecArray | null;
  while ((match = wordRegex.exec(sentence)) !== null) {
    const rawWord = match[0];
    const startOffset = match.index;
    const endOffset = startOffset + rawWord.length;
    const normalized = normalizeToken(rawWord);

    if (ignoredSet.has(normalized) || APOSTROPHE_GRAMMAR_TOKENS.has(normalized)) {
      continue;
    }

    const known = KNOWN_MISSPELLINGS[normalized];
    if (known) {
      issues.push({
        id: `spell-${startOffset}-${normalized}`,
        word: rawWord,
        normalizedKey: normalized,
        startOffset,
        endOffset,
        acceptedSpellings: known.accepted,
        confidence: "high",
        syllableHint: known.syllableHint,
        rootHint: known.rootHint,
        patternHint: known.patternHint,
        ruleExample: known.ruleExample,
        explicitRule: known.explicitRule,
      });
      continue;
    }

    if (isWordValidInDictionary(checker, rawWord, normalized)) {
      continue;
    }

    // Protect mid-sentence proper nouns and acronyms
    const isSentenceStart =
      startOffset === 0 || /[.!?]\s+$/.test(sentence.slice(0, startOffset));
    const isCapitalized = /^[A-ZÀ-Ö]/.test(rawWord);
    const isAllCapsAcronym = /^[A-Z]{2,5}$/.test(rawWord);

    if (isAllCapsAcronym || (isCapitalized && !isSentenceStart)) {
      continue;
    }

    const suggestions = getRankedSuggestions(checker, rawWord, normalized);
    const best = suggestions[0] ?? null;
    const bestDist = best
      ? damerauLevenshtein(normalized, best.toLowerCase())
      : 99;

    // Sentence-initial unfamiliar name (e.g., "Mateo ran fast."): only flag if close to a common lowercase word
    if (isCapitalized && isSentenceStart) {
      const lowercaseSuggestions = suggestions.filter(
        (s) => s[0] === s[0].toLowerCase(),
      );
      const bestLower = lowercaseSuggestions[0] ?? null;
      const lowerDist = bestLower
        ? damerauLevenshtein(normalized, bestLower.toLowerCase())
        : 99;
      const closeEnough =
        bestLower !== null &&
        (lowerDist <= 1 || (normalized.length >= 7 && lowerDist <= 2));
      if (!closeEnough) {
        continue;
      }
    }

    const hints = buildDynamicHints(rawWord, normalized, best);
    const confidence: "high" | "uncertain" =
      best !== null && bestDist <= 2 ? "high" : "uncertain";

    issues.push({
      id: `spell-${startOffset}-${normalized}`,
      word: rawWord,
      normalizedKey: normalized,
      startOffset,
      endOffset,
      acceptedSpellings: suggestions,
      confidence,
      ...hints,
    });
  }

  return issues;
}

export async function detectClientSpellingIssues(
  sentence: string,
  dismissedWords: readonly string[] = [],
  customWords: readonly string[] = [],
): Promise<ClientSpellingIssue[]> {
  const full = await detectSpellingIssuesComprehensive(
    sentence,
    dismissedWords,
    customWords,
  );
  return full.map(toClientSpellingIssue);
}

export async function validateSpellingWordComprehensive(
  flaggedWord: string,
  studentAttempt: string,
  attemptNumber: number,
  customWords: readonly string[] = [],
): Promise<SpellingValidationResult> {
  const normalizedFlagged = normalizeToken(flaggedWord.trim());
  const trimmedAttempt = studentAttempt.trim();
  const cleanedAttempt = normalizeToken(trimmedAttempt);

  const checker = await getEnglishSpellChecker();
  const known = KNOWN_MISSPELLINGS[normalizedFlagged];

  if (known) {
    const syntheticIssue: SpellingIssue = {
      id: `spell-val-${normalizedFlagged}`,
      word: flaggedWord,
      normalizedKey: normalizedFlagged,
      startOffset: 0,
      endOffset: flaggedWord.length,
      acceptedSpellings: known.accepted,
      confidence: "high",
      syllableHint: known.syllableHint,
      rootHint: known.rootHint,
      patternHint: known.patternHint,
      ruleExample: known.ruleExample,
      explicitRule: known.explicitRule,
    };
    return validateSpellingAttempt(syntheticIssue, trimmedAttempt, attemptNumber);
  }

  const suggestions = getRankedSuggestions(
    checker,
    flaggedWord.trim(),
    normalizedFlagged,
  );
  const best = suggestions[0] ?? null;

  const isCustomValid = customWords.some(
    (w) => normalizeToken(w) === cleanedAttempt,
  );
  const isDictValid =
    cleanedAttempt.length >= 2 &&
    (isCustomValid ||
      isWordValidInDictionary(checker, trimmedAttempt, cleanedAttempt));

  const matchesSuggestion = suggestions.some(
    (cand) => normalizeToken(cand) === cleanedAttempt,
  );
  const maxEditDist = normalizedFlagged.length <= 4 ? 1 : 2;
  const closeToFlagged =
    damerauLevenshtein(normalizedFlagged, cleanedAttempt) <= maxEditDist;
  const closeToSuggestion = suggestions.some(
    (cand) => damerauLevenshtein(cleanedAttempt, normalizeToken(cand)) <= 1,
  );

  if (
    isDictValid &&
    cleanedAttempt !== normalizedFlagged &&
    (matchesSuggestion || closeToFlagged || closeToSuggestion)
  ) {
    return {
      correct: true,
      matchedSpelling: trimmedAttempt,
      hintLevel: attemptNumber,
      feedbackTitle: "You nailed the spelling!",
      feedbackMessage: `Awesome job spelling “${trimmedAttempt}”! Now go back up to your sentence and manually fix “${flaggedWord}” yourself.`,
      showsExplicitInstruction: false,
    };
  }

  const dynamicHints = buildDynamicHints(flaggedWord, normalizedFlagged, best);
  const syntheticIssue: SpellingIssue = {
    id: `spell-val-${normalizedFlagged}`,
    word: flaggedWord,
    normalizedKey: normalizedFlagged,
    startOffset: 0,
    endOffset: flaggedWord.length,
    acceptedSpellings: suggestions,
    confidence: best ? "high" : "uncertain",
    ...dynamicHints,
  };

  return validateSpellingAttempt(syntheticIssue, trimmedAttempt, attemptNumber);
}
