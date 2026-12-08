import type {
  ActiveStretcherState,
  ApiMicroLesson,
  CoachApiRequest,
  CoachApiResponse,
  CoachEvaluationRequest,
  CoachEvaluationResponse,
  MicroLesson,
  SentenceProgressMetrics,
  StretchStageConfig,
  StretchStageId,
  ValidationChecklistItem,
  WritingStudioState,
} from "@/domain/writing";
import { detectGrammarIssues, detectStyleSuggestions } from "@/lib/grammar/grammarEngine";
import {
  analyzeSentenceStructure,
  type SentenceStructureAnalysis,
} from "@/lib/grammar/sentenceStructure";
import { detectSpellingIssues } from "@/lib/spelling/spellingEngine";
import { selectRelevantSensoryQuestion } from "@/lib/writing/adaptiveStepSelector";
import {
  MICRO_LESSONS,
  STRETCH_STAGE_CONFIGS,
} from "@/services/writingStageCatalog";

export { STRETCH_STAGE_CONFIGS };

export const DEFAULT_WRITING_PROMPT =
  "How would Texas be different if European explorers never made their journey there?";

/**
 * Clean service contract for the Socratic writing coach across all 15 dimensions.
 * Milestone 4+ pairs this deterministic engine with `/api/coach` (Gemini live AI)
 * while guaranteeing zero-crash offline fallback.
 */
export interface CoachingEngine {
  listStageConfigs(): readonly StretchStageConfig[];
  getStageConfig(stage: StretchStageId): StretchStageConfig;
  getMicroLesson(stage: StretchStageId): MicroLesson;
  getApiMicroLesson(stage: StretchStageId): ApiMicroLesson;
  getStageOpeningPrompt(
    stage: StretchStageId,
    sentenceNumber: number,
    currentSentence?: string,
  ): string;
  evaluateAttempt(request: CoachEvaluationRequest): CoachEvaluationResponse;
  evaluateToApiResponse(request: CoachApiRequest): CoachApiResponse;
}

const STOP_WORDS = new Set([
  "a","an","the","is","are","was","were","be","been","being","have","has","had",
  "do","does","did","would","could","should","will","can","may","might","must",
  "to","of","and","or","it","its","this","that","these","those","they","them",
  "their","there","here","he","she","we","you","i","not","no",
]);

const PREPOSITIONS = new Set([
  "in","on","at","along","across","before","after","during","near","around",
  "through","throughout","under","over","between","beside","inside","outside",
  "without","toward","towards","until","since","from","into","onto","beneath",
  "beyond","within","by","for","with","above","below","past","against","among",
  "upon","behind",
]);

const CLAUSE_CONJUNCTIONS = new Set([
  "because","so","although","though","since","while","unless","whenever",
  "whereas","if","when","until",
]);

const COMBINING_CONJUNCTIONS = new Set([
  "and","but","so","because","although","while","when","if","since","though",
]);

const COMMON_ADVERBS = new Set([
  "well","fast","hard","together","forever","always","often","still","alone",
  "never","everywhere","already","soon","instead","freely","peacefully","quietly",
  "safely","quickly","slowly","happily","proudly","carefully","independently",
  "traditionally","smoothly","calmly","bravely","deeply","easily","strongly",
  "steadily","differently","naturally",
]);

const NON_ADVERB_LY_WORDS = new Set([
  "family","ally","belly","jelly","lily","reply","supply","july","fly","italy","rally","only",
]);

const COMMON_ADJECTIVES = new Set([
  "peaceful","thriving","diverse","ancient","coastal","sandy","wide","vast","tall",
  "sturdy","brave","skilled","quiet","wild","strong","rich","deep","native",
  "indigenous","traditional","free","independent","green","dry","wooden","small",
  "large","huge","busy","happy","safe","unspoiled","flourishing","abundant","many",
  "countless","different","several","colorful","fertile","endless","flat","steep",
  "warm","bright","old","young","new","early","historic","great","good","powerful",
  "beautiful","open","local","natural","proud","wise","careful","friendly","clean",
  "fresh","dense","piney","grassy","golden","silver","blue","red","brown","dark",
  "light","sunny","calm","gentle","unique","creative","resourceful","giant","massive",
  "tiny","long","short","modern","lively","vibrant","empty","untouched","distant",
  "foreign","spanish","european","healthy","hardy","original","clever",
]);

const ADJECTIVE_SUFFIXES = [
  "ful","ous","ive","al","ic","less","ish","able","ible","ant","ent","ary","ory","en","y",
];

const WEAK_VERBS = new Set([
  "ran","run","went","go","walked","walk","got","get","said","say","made","make",
  "did","do","looked","look","saw","see","lived","live",
]);

const VIVID_VERBS = new Set([
  "sprinted","dashed","bolted","raced","leaped","leapt","bounded","darted","galloped",
  "glided","soared","fluttered","crept","tiptoed","marched","wandered","roamed",
  "paddled","carved","wove","harvested","built","constructed","protected","shared",
  "discovered","explored","sparked","whispered","shouted","roared","crashed",
  "crackled","rustled","shimmered","glowed","gleamed","trembled","shivered","frowned",
  "grinned","smiled","gasped","sighed","clenched","fidgeted","paced","stomped",
  "cheered","celebrated","thrived","flourished","transformed","sustained","navigated",
  "trudged","scampered","rushed","plunged","swept","gazed","observed","crafted",
]);

const SENSORY_WORDS = new Set([
  "golden","bright","sparkling","shimmering","dark","shadowy","glowing","gleaming",
  "loud","loudly","quiet","quietly","whispering","roaring","crackling","rustling",
  "booming","ringing","crisp","warm","cold","icy","rough","smooth","sandy","dusty",
  "soft","sharp","muddy","wet","dry","breezy","fragrant","smoky","salty","sweet",
  "sour","spicy","fresh","piney","bitter","crunchy","steaming","cool","chilly",
]);

const EMOTION_WORDS = new Set([
  "nervous","nervously","scared","afraid","frightened","terrified","happy","happily",
  "joyful","sad","sadly","angry","mad","excited","exciting","worried","proud",
  "proudly","grateful","thankful","eager","eagerly","hopeful","lonely","relieved",
  "curious","brave","bravely","calm","calmly","peaceful","anxious","uneasy","thrilled",
]);

const SHOW_CLUES = new Set([
  "hands","palms","fingers","heart","chest","stomach","knees","trembled","trembling",
  "shivered","frowned","grinned","smiled","gasped","sighed","clenched","fidgeted",
  "sweat","sweaty","paced","tears","cheeks","brows","shoulders","bounced","widened",
  "swallowed","tapped","clapped","whispered","cheered","hugged","stomped","laughed",
]);

function tokenizeWords(text: string): string[] {
  const matches = text.toLowerCase().match(/[a-z0-9]+(?:['’-][a-z0-9]+)*/g);
  return matches ?? [];
}

function tokenizeOriginalWords(text: string): string[] {
  const matches = text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  return matches ?? [];
}

export function countWords(text: string): number {
  return tokenizeWords(text).length;
}

/**
 * Returns newly introduced words in `currentSentence` compared to `previousSentence`
 * (using multiset subtraction so repeated words are counted accurately).
 */
export function findAddedWords(
  previousSentence: string | null,
  currentSentence: string,
): string[] {
  if (!previousSentence) {
    return [];
  }

  const prevCounts = new Map<string, number>();
  for (const word of tokenizeWords(previousSentence)) {
    prevCounts.set(word, (prevCounts.get(word) ?? 0) + 1);
  }

  const added: string[] = [];
  for (const rawWord of tokenizeOriginalWords(currentSentence)) {
    const normalized = rawWord.toLowerCase();
    const remaining = prevCounts.get(normalized) ?? 0;
    if (remaining > 0) {
      prevCounts.set(normalized, remaining - 1);
    } else {
      added.push(rawWord);
    }
  }
  return added;
}

const NON_ADJECTIVE_SUFFIX_NOUNS = new Set([
  "animal", "animals", "history", "family", "journey", "country", "city", "story",
  "valley", "century", "territory", "victory", "memory", "discovery", "factory",
  "library", "capital", "metal", "festival", "crystal", "signal", "journal",
  "arrival", "survival", "material", "general", "mineral", "hospital", "principal",
  "sky", "day", "way", "boy", "toy", "key", "bay", "joy", "guy", "play", "stay",
  "body", "lady", "baby", "army", "party", "energy", "safety", "beauty", "study",
  "century", "colony", "enemy", "dairy", "berry", "cherry", "penny", "puppy",
  "kitten", "garden", "kitchen", "chicken", "citizen", "children", "women", "men",
  "student", "parent", "moment", "event", "tent", "continent", "settlement",
  "president", "resident", "element", "document", "monument", "instrument",
  "music", "magic", "picnic", "traffic", "topic", "public", "republic",
]);

const LOCATIVE_TEMPORAL_PREPOSITIONS = new Set([
  "in", "on", "at", "along", "across", "before", "after", "during", "near",
  "around", "through", "throughout", "under", "over", "between", "beside",
  "inside", "outside", "toward", "towards", "until", "since", "from", "into",
  "onto", "beneath", "beyond", "within", "above", "below", "past", "behind",
  "upon", "among", "by",
]);

const STANDALONE_WHERE_WHEN_WORDS = new Set([
  "outside", "inside", "nearby", "here", "there", "everywhere", "upstairs",
  "downstairs", "abroad", "overseas", "away", "home", "yesterday", "today",
  "tomorrow", "tonight", "earlier", "later", "soon", "now", "forever", "always",
  "nightly", "daily",
]);

const LINKING_VERBS = new Set([
  "is", "are", "was", "were", "am", "be", "been", "seem", "seemed", "seems",
  "feel", "felt", "feels", "look", "looked", "looks", "appear", "appeared",
  "became", "become", "remained", "remain", "stayed", "stay", "grew", "sounded",
]);

interface CoreSentenceCheck {
  hasEnoughWords: boolean;
  isCompleteThought: boolean;
  structure: SentenceStructureAnalysis;
  startsWithCapital: boolean;
  endsWithPunctuation: boolean;
  isNotRunOn: boolean;
  runOnReason: string | null;
  wordCount: number;
}

export function validateCoreSentence(draft: string): CoreSentenceCheck {
  const trimmed = draft.trim();
  const wordCount = countWords(trimmed);
  const structure = analyzeSentenceStructure(trimmed);

  // Never reject a grammatically complete sentence simply for having < 3 words!
  const isCompleteThought = structure.completeness === "complete";
  const hasEnoughWords =
    isCompleteThought || (structure.completeness === "uncertain" && wordCount >= 2);

  const firstLetterMatch = trimmed.match(/[A-Za-z]/);
  const startsWithCapital = Boolean(
    firstLetterMatch &&
      firstLetterMatch[0] === firstLetterMatch[0].toUpperCase(),
  );

  const endsWithPunctuation = /[.!?]["'”’]?$/.test(trimmed);

  const internalSentenceEndings = trimmed
    .replace(/[.!?]["'”’]?$/, "")
    .match(/[.!?]\s+[A-Za-z]/g);
  const coordinatingMatches = trimmed
    .toLowerCase()
    .match(/\b(and|but|so)\b/g);
  const commaMatches = trimmed.match(/,/g);

  let isNotRunOn = true;
  let runOnReason: string | null = null;

  if (
    structure.structureType === "fused_run_on" ||
    structure.structureType === "comma_splice_run_on"
  ) {
    isNotRunOn = false;
    runOnReason =
      structure.structureType === "fused_run_on"
        ? "Two complete sentences are joined together without punctuation or a connecting word."
        : "Two complete sentences are joined with only a comma (comma splice).";
  } else if (wordCount > 25) {
    isNotRunOn = false;
    runOnReason = `This draft has ${wordCount} words, which is a bit long for a Stage 1 baseline.`;
  } else if (internalSentenceEndings && internalSentenceEndings.length > 0) {
    isNotRunOn = false;
    runOnReason =
      "It looks like there is more than one sentence here right now.";
  } else if (coordinatingMatches && coordinatingMatches.length >= 3) {
    isNotRunOn = false;
    runOnReason =
      "Several ideas are joined together with connecting words in one long chain.";
  } else if (commaMatches && commaMatches.length >= 2 && wordCount >= 18) {
    isNotRunOn = false;
    runOnReason = "Multiple clauses are strung together in one baseline line.";
  }

  return {
    hasEnoughWords,
    isCompleteThought,
    structure,
    startsWithCapital,
    endsWithPunctuation,
    isNotRunOn,
    runOnReason,
    wordCount,
  };
}

function isLikelyAdjective(word: string): boolean {
  const lower = word.toLowerCase();
  if (
    STOP_WORDS.has(lower) ||
    PREPOSITIONS.has(lower) ||
    CLAUSE_CONJUNCTIONS.has(lower) ||
    NON_ADJECTIVE_SUFFIX_NOUNS.has(lower) ||
    WEAK_VERBS.has(lower)
  ) {
    return false;
  }
  if (COMMON_ADJECTIVES.has(lower)) {
    return true;
  }
  if (lower.length >= 4 && !lower.endsWith("ly")) {
    return ADJECTIVE_SUFFIXES.some((suffix) => lower.endsWith(suffix));
  }
  return false;
}

/**
 * Detects descriptive adjectives contextually—both when added to the previous
 * sentence and when the student rewrites the whole sentence freely (attributive
 * before a noun or predicative after a linking verb).
 */
export function detectAdjectiveAddition(
  previousSentence: string,
  currentDraft: string,
): { detected: boolean; matchedWords: string[] } {
  const trimmedPrev = previousSentence.trim();
  const trimmedCurr = currentDraft.trim();
  if (trimmedCurr.toLowerCase() === trimmedPrev.toLowerCase()) {
    return { detected: false, matchedWords: [] };
  }

  const added = findAddedWords(trimmedPrev, trimmedCurr);
  const currentTokens = tokenizeOriginalWords(trimmedCurr);
  const addedLower = new Set(added.map((w) => w.toLowerCase()));

  // 1. Explicit adjective in newly added/rewritten words (excluding suffix-trap nouns)
  const explicitAdjectives = added.filter((word) => isLikelyAdjective(word));
  if (explicitAdjectives.length > 0) {
    return { detected: true, matchedWords: explicitAdjectives };
  }

  // 2. Contextual attributive adjective: Determiner + Candidate + Noun, or Candidate before a previous noun
  const determiners = new Set([
    "a", "an", "the", "my", "your", "his", "her", "its", "our", "their",
    "this", "that", "these", "those", "some", "many", "several",
  ]);
  const prevWords = new Set(tokenizeWords(trimmedPrev));
  const contextualMatches: string[] = [];

  for (let i = 0; i < currentTokens.length; i += 1) {
    const token = currentTokens[i];
    const lower = token.toLowerCase();
    const prevLower = i > 0 ? currentTokens[i - 1].toLowerCase() : "";
    const nextLower =
      i + 1 < currentTokens.length ? currentTokens[i + 1].toLowerCase() : "";

    if (
      !addedLower.has(lower) ||
      STOP_WORDS.has(lower) ||
      PREPOSITIONS.has(lower) ||
      CLAUSE_CONJUNCTIONS.has(lower) ||
      NON_ADJECTIVE_SUFFIX_NOUNS.has(lower) ||
      lower.endsWith("ly")
    ) {
      continue;
    }

    // Before a noun that was in the previous sentence
    if (nextLower && prevWords.has(nextLower) && !STOP_WORDS.has(nextLower) && !PREPOSITIONS.has(nextLower)) {
      contextualMatches.push(token);
      continue;
    }

    // Determiner + [Adj] + Noun (even in a complete sentence rewrite!)
    if (
      determiners.has(prevLower) &&
      nextLower &&
      !STOP_WORDS.has(nextLower) &&
      !PREPOSITIONS.has(nextLower) &&
      !CLAUSE_CONJUNCTIONS.has(nextLower) &&
      !LINKING_VERBS.has(nextLower) &&
      !WEAK_VERBS.has(nextLower)
    ) {
      contextualMatches.push(token);
      continue;
    }

    // Predicative adjective after linking verb ("The garden was peaceful.")
    if (LINKING_VERBS.has(prevLower) && isLikelyAdjective(token)) {
      contextualMatches.push(token);
    }
  }

  if (contextualMatches.length > 0) {
    return { detected: true, matchedWords: contextualMatches };
  }

  return { detected: false, matchedWords: [] };
}

export function detectPrepositionalPhraseAddition(
  previousSentence: string,
  currentDraft: string,
): { detected: boolean; phrasePreview: string | null } {
  const trimmedPrev = previousSentence.trim();
  const trimmedCurr = currentDraft.trim();
  if (trimmedCurr.toLowerCase() === trimmedPrev.toLowerCase()) {
    return { detected: false, phrasePreview: null };
  }

  const added = findAddedWords(trimmedPrev, trimmedCurr);
  const addedLowerSet = new Set(added.map((w) => w.toLowerCase()));
  const tokens = tokenizeOriginalWords(trimmedCurr);

  // 1. Locative/temporal prepositional phrase (supports both incremental edits and full rewrites)
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const wordLower = tokens[i].toLowerCase();
    if (!LOCATIVE_TEMPORAL_PREPOSITIONS.has(wordLower)) {
      continue;
    }

    const windowTokens = tokens.slice(i, Math.min(tokens.length, i + 4));
    const newlyAddedInWindow = windowTokens.filter((tok) =>
      addedLowerSet.has(tok.toLowerCase()),
    );
    const hasObjectWord = windowTokens
      .slice(1)
      .some(
        (tok) =>
          !STOP_WORDS.has(tok.toLowerCase()) &&
          !LOCATIVE_TEMPORAL_PREPOSITIONS.has(tok.toLowerCase()),
      );

    if (
      hasObjectWord &&
      (addedLowerSet.has(wordLower) || newlyAddedInWindow.length >= 1)
    ) {
      const phraseLen = Math.min(windowTokens.length, 3);
      return {
        detected: true,
        phrasePreview: windowTokens.slice(0, phraseLen).join(" "),
      };
    }
  }

  // 2. Meaningful standalone place/time adverbial ("outside", "yesterday", "nearby")
  const addedWhereWhen = added.find((w) =>
    STANDALONE_WHERE_WHEN_WORDS.has(w.toLowerCase()),
  );
  if (addedWhereWhen) {
    return {
      detected: true,
      phrasePreview: addedWhereWhen,
    };
  }

  return { detected: false, phrasePreview: null };
}

export function detectAdverbOrClauseAddition(
  previousSentence: string,
  currentDraft: string,
): {
  detected: boolean;
  kind: "adverb" | "clause" | null;
  highlight: string | null;
} {
  const trimmedPrev = previousSentence.trim();
  const trimmedCurr = currentDraft.trim();
  if (trimmedCurr.toLowerCase() === trimmedPrev.toLowerCase()) {
    return { detected: false, kind: null, highlight: null };
  }

  const added = findAddedWords(trimmedPrev, trimmedCurr);
  const addedLowerSet = new Set(added.map((w) => w.toLowerCase()));
  const tokens = tokenizeOriginalWords(trimmedCurr);

  // 1. Subordinating / reason / contrast clause (even in a full rewrite where clause moves to the front!)
  for (let i = 0; i < tokens.length - 2; i += 1) {
    const lower = tokens[i].toLowerCase();
    if (
      CLAUSE_CONJUNCTIONS.has(lower) &&
      (addedLowerSet.has(lower) ||
        tokens
          .slice(i + 1, Math.min(tokens.length, i + 4))
          .some((t) => addedLowerSet.has(t.toLowerCase())))
    ) {
      const clauseWindow = tokens.slice(i, Math.min(tokens.length, i + 4));
      return {
        detected: true,
        kind: "clause",
        highlight: clauseWindow.join(" "),
      };
    }
  }

  // 2. Purpose infinitive phrase ("to protect their villages", "in order to survive")
  const purposeMatch = trimmedCurr.match(
    /\b(?:in\s+order\s+to|so\s+that|to\s+(?:protect|survive|find|build|gather|trade|feed|help|escape|keep|stay|learn|grow|make|reach|save|share|catch|warm|cool))\s+[A-Za-z]+/i,
  );
  if (
    purposeMatch &&
    !trimmedPrev.toLowerCase().includes(purposeMatch[0].toLowerCase())
  ) {
    return {
      detected: true,
      kind: "clause",
      highlight: purposeMatch[0],
    };
  }

  // 3. Manner adverb ("-ly" or common adverb)
  for (const word of added) {
    const lower = word.toLowerCase();
    const isLyAdverb =
      lower.length >= 4 &&
      lower.endsWith("ly") &&
      !NON_ADVERB_LY_WORDS.has(lower);
    if (isLyAdverb || COMMON_ADVERBS.has(lower)) {
      return {
        detected: true,
        kind: "adverb",
        highlight: word,
      };
    }
  }

  return { detected: false, kind: null, highlight: null };
}

export function detectDoubleNegative(draft: string): string | null {
  const patterns: readonly RegExp[] = [
    /\bwithout\s+no\s+(?:one|body|people|history|tribes|way)\b/i,
    /\bwithout\s+(?:nobody|nothing|none)\b/i,
    /\b(?:wouldn't|would not|didn't|did not|don't|do not|can't|cannot|won't|will not|wasn't|weren't|never)\b[^.!?]{0,24}\b(?:no\s+one|nobody|nothing|nowhere|none|no\s+people)\b/i,
  ];

  for (const regex of patterns) {
    const match = draft.match(regex);
    if (match) {
      return match[0];
    }
  }
  return null;
}

export function detectTexasHistoricalMisconception(
  draft: string,
  prompt: string,
): boolean {
  const isTexasPrompt = /texas|explorer/i.test(prompt);
  if (!isTexasPrompt) return false;

  const lower = draft.toLowerCase();
  const mentionsIndigenous =
    /\b(native|indigenous|caddo|karankawa|coahuiltecan|jumano|tribe|tribes|indian)\b/i.test(
      lower,
    );
  if (mentionsIndigenous) return false;

  return /\b(empty|deserted|uninhabited|no one|nobody|no people|no history|wouldn't be history|no humans)\b/i.test(
    lower,
  );
}

const STAGE_ORDER: readonly StretchStageId[] = [
  "core",
  "adjective",
  "prepositional_phrase",
  "adverb_or_clause",
  "strong_verbs",
  "specific_nouns",
  "sensory_details",
  "emotions",
  "show_dont_tell",
  "figurative_language",
  "cause_and_effect",
  "sentence_combining",
  "sentence_variety",
  "clarity_conciseness",
  "proofreading",
];

/**
 * Preserves the exact Steps 1–4 progression (`adverb_or_clause` -> `"complete"`
 * for the core 4-step milestone, while UI also allows continuing seamlessly
 * into Adaptive Steps 5–15). For Steps 5–15, advances sequentially to the next
 * stage up through `proofreading` -> `"complete"`.
 */
export function getNextStretchStage(
  stage: StretchStageId,
): StretchStageId | "complete" {
  if (stage === "core") return "adjective";
  if (stage === "adjective") return "prepositional_phrase";
  if (stage === "prepositional_phrase") return "adverb_or_clause";
  if (stage === "adverb_or_clause") return "complete";

  const idx = STAGE_ORDER.indexOf(stage);
  if (idx === -1 || idx >= STAGE_ORDER.length - 1) {
    return "complete";
  }
  return STAGE_ORDER[idx + 1];
}

export function createEmptyProgressMetrics(): SentenceProgressMetrics {
  return {
    originalSentence: "",
    finalSentence: "",
    completedDimensions: [],
    skippedDimensions: [],
    spellingMistakesDetected: [],
    spellingCorrectedIndependently: [],
    spellingCorrectedWithHints: [],
    grammarMistakesDetected: [],
    grammarCorrectedIndependently: [],
    grammarCorrectedWithHints: [],
    vocabularyImprovements: [],
    correctionAttempts: 0,
    hintsRequested: 0,
  };
}

export function createInitialActiveStretcher(): ActiveStretcherState {
  return {
    currentStage: "core",
    isSentenceComplete: false,
    draft: "",
    evolution: [],
    lastFeedback: null,
    skippedStages: [],
    dismissedSpellingWords: [],
    spellingTracker: {},
    progressMetrics: createEmptyProgressMetrics(),
    extendedWorkshopActive: false,
    showingSummary: false,
  };
}

export function createInitialWritingStudioState(
  writingPrompt: string = DEFAULT_WRITING_PROMPT,
): WritingStudioState {
  return {
    writingPrompt,
    writingGenre: "text_dependent",
    activeStretcher: createInitialActiveStretcher(),
    assembledSentences: [],
  };
}

export class DeterministicCoachingEngine implements CoachingEngine {
  listStageConfigs(): readonly StretchStageConfig[] {
    return STRETCH_STAGE_CONFIGS;
  }

  getStageConfig(stage: StretchStageId): StretchStageConfig {
    return (
      STRETCH_STAGE_CONFIGS.find((cfg) => cfg.id === stage) ??
      STRETCH_STAGE_CONFIGS[0]
    );
  }

  getMicroLesson(stage: StretchStageId): MicroLesson {
    return MICRO_LESSONS[stage];
  }

  getApiMicroLesson(stage: StretchStageId): ApiMicroLesson {
    const lesson = MICRO_LESSONS[stage];
    return {
      title: lesson.title,
      explanation: `${lesson.definition} ${lesson.tip}`,
      examples: lesson.examples.map(
        (ex) => `${ex.before} → ${ex.after} (${ex.explanation})`,
      ),
    };
  }

  getStageOpeningPrompt(
    stage: StretchStageId,
    sentenceNumber: number,
    currentSentence?: string,
  ): string {
    switch (stage) {
      case "core":
        if (sentenceNumber === 1) {
          return "Let's start Sentence #1 with one clear core idea answering the prompt. Who or what is your sentence about, and what would happen?";
        }
        if (sentenceNumber === 2) {
          return "Time for Sentence #2—check your Evidence notes above: what is one specific detail you want to turn into a clear core sentence?";
        }
        return `Let's craft Sentence #${sentenceNumber}! Looking at your notes and paragraph so far, what next idea or concluding thought would you like to build?`;
      case "adjective":
        return "Pick one noun (person, place, or thing) in your sentence—what describing word tells 'what kind' or 'which one'?";
      case "prepositional_phrase":
        return "Picture the setting of your sentence—what phrase (starting with 'in', 'along', 'across', 'near', or 'before') shows where or when this would happen?";
      case "adverb_or_clause":
        return "For this stretch, how did this happen (an adverb), or why (a joining word like 'because', 'so', or 'although')?";
      case "strong_verbs":
        return "Look at the action word in your sentence—can you replace it with a more specific verb that describes exactly how the subject moved or acted?";
      case "specific_nouns":
        return "Can you describe more specifically what kind of person, animal, place, or object you are writing about (or skip if your nouns are already exact)?";
      case "sensory_details":
        return currentSentence
          ? selectRelevantSensoryQuestion(currentSentence)
          : "What vivid detail could you see or hear in this scene to help your reader feel right there?";
      case "emotions":
        return "How might the character or people in your sentence feel in this moment, and what made them feel that way?";
      case "show_dont_tell":
        return "What might the character do with their hands, face, or body that would help the reader understand how they feel without just naming the emotion?";
      case "figurative_language":
        return "If a comparison fits naturally here, can you compare an object or action to something familiar using 'like' or 'as'?";
      case "cause_and_effect":
        return "What happened next or what result followed because of this action?";
      case "sentence_combining":
        return "How could you connect two related ideas smoothly using a joining word like 'and', 'but', 'so', 'because', 'although', 'while', 'when', or 'if'?";
      case "sentence_variety":
        return "Can you start your sentence differently—such as with a time, location, introductory phrase, or adverb—while keeping the exact same meaning?";
      case "clarity_conciseness":
        return "Read your sentence in one breath—are there repeated or extra words you can trim, or would splitting it into two crisp sentences make it clearer?";
      case "proofreading":
        return "Read your sentence aloud slowly—have you independently checked spelling, capitalization, punctuation, grammar, and meaning?";
    }
  }

  evaluateAttempt(request: CoachEvaluationRequest): CoachEvaluationResponse {
    const trimmed = request.currentDraft.trim();
    const coreCheck = validateCoreSentence(trimmed);
    const doubleNegative = detectDoubleNegative(trimmed);
    const hasHistoricalMisconception = detectTexasHistoricalMisconception(
      trimmed,
      request.writingPrompt,
    );

    const spellingIssues = detectSpellingIssues(
      trimmed,
      request.dismissedSpellingWords ?? [],
    );
    const grammarIssues = detectGrammarIssues(trimmed);

    // Priority spelling check (except when blank) — never reveals correct spelling!
    const highConfidenceSpelling = spellingIssues.filter(
      (s) => s.confidence === "high",
    );

    // -----------------------------------------------------------------------
    // STEP 1 — Core Sentence (linguistic completeness + mechanics + facts + spelling)
    // -----------------------------------------------------------------------
    if (request.stage === "core") {
      const isStructuralRunOn =
        coreCheck.structure.structureType === "fused_run_on" ||
        coreCheck.structure.structureType === "comma_splice_run_on";

      const checklist: ValidationChecklistItem[] = [
        {
          id: "complete-thought",
          label: "Complete thought (subject + verb or command)",
          passed: coreCheck.isCompleteThought || isStructuralRunOn,
        },
        {
          id: "capital-letter",
          label: "Starts with a capital letter",
          passed: coreCheck.startsWithCapital,
        },
        {
          id: "ending-punctuation",
          label: "Ends with punctuation (. ! ?)",
          passed: coreCheck.endsWithPunctuation,
        },
        {
          id: "focused-core",
          label: "Focused single sentence (not a run-on)",
          passed: coreCheck.isNotRunOn,
        },
      ];

      if (doubleNegative) {
        checklist.push({
          id: "no-double-negative",
          label: "Avoids double negatives",
          passed: false,
        });
      }
      if (hasHistoricalMisconception) {
        checklist.push({
          id: "passage-facts",
          label: "Matches historical facts from the passage",
          passed: false,
        });
      }
      if (highConfidenceSpelling.length > 0) {
        checklist.push({
          id: "spelling",
          label: `Review ${highConfidenceSpelling.length} spelling word(s)`,
          passed: false,
        });
      }

      if (coreCheck.wordCount === 0) {
        return {
          status: "needs_revision",
          praise: "Great job getting started on your draft!",
          whatImproved: null,
          addedWords: [],
          guidingQuestion:
            "Who or what is your sentence about, and what action would they do?",
          checklist,
          nextStage: "core",
          detectedStrengths: ["Ready to craft a clear baseline sentence"],
          coachMode: "offline_rules",
        };
      }

      const strengths: string[] = [];
      if (coreCheck.startsWithCapital) strengths.push("Started with a capital letter");
      if (coreCheck.endsWithPunctuation) strengths.push("Included ending punctuation");
      if (coreCheck.isCompleteThought) {
        strengths.push(
          coreCheck.structure.isImperative
            ? "Wrote a clear, punchy imperative sentence"
            : "Formed a complete subject-and-verb thought",
        );
      } else {
        strengths.push("Started brainstorming a response to the prompt");
      }

      if (hasHistoricalMisconception) {
        return {
          status: "needs_revision",
          praise:
            "I love how you are thinking boldly about what Texas might look like!",
          whatImproved: doubleNegative
            ? `Watch out for the double negative (“${doubleNegative}”) and check your ending punctuation too.`
            : null,
          addedWords: [],
          guidingQuestion:
            "Hold on, historian—think back to Paragraph 1 of our reading: who was already living and thriving across Texas long before European ships arrived?",
          checklist,
          nextStage: "core",
          detectedStrengths: strengths,
          coachMode: "offline_rules",
        };
      }

      if (doubleNegative) {
        return {
          status: "needs_revision",
          praise: "You have a thoughtful idea forming here!",
          whatImproved: null,
          addedWords: [],
          guidingQuestion: `Read “${doubleNegative}” out loud—when two negative words sit together, they can flip your meaning, so which single word makes your idea clearer?`,
          checklist,
          nextStage: "core",
          detectedStrengths: strengths,
          coachMode: "offline_rules",
        };
      }

      if (!coreCheck.isNotRunOn) {
        return {
          status: "needs_revision",
          praise: "You have strong ideas ready to share!",
          whatImproved: coreCheck.runOnReason,
          addedWords: [],
          guidingQuestion:
            coreCheck.structure.guidingQuestion ??
            "Could you focus this into ONE clear sentence with proper punctuation or a joining word so we have room to stretch it step by step?",
          checklist,
          nextStage: "core",
          detectedStrengths: strengths,
          coachMode: "offline_rules",
        };
      }

      if (!coreCheck.isCompleteThought) {
        return {
          status: "needs_revision",
          praise:
            coreCheck.structure.completeness === "uncertain"
              ? "Nice start—let's double-check your sentence structure together!"
              : "You have a great starting image here!",
          whatImproved: null,
          addedWords: [],
          guidingQuestion:
            coreCheck.structure.guidingQuestion ??
            "Who or what is your sentence about, and what action did or would they do?",
          checklist,
          nextStage: "core",
          detectedStrengths: strengths,
          coachMode: "offline_rules",
        };
      }

      if (!coreCheck.startsWithCapital) {
        return {
          status: "needs_revision",
          praise: "Nice clear thought—you have a solid core idea!",
          whatImproved: null,
          addedWords: [],
          guidingQuestion:
            "Take a quick peek at the very first word—what kind of letter should begin a complete sentence?",
          checklist,
          nextStage: "core",
          detectedStrengths: strengths,
          coachMode: "offline_rules",
        };
      }

      if (!coreCheck.endsWithPunctuation) {
        return {
          status: "needs_revision",
          praise: "Strong start! Your core idea is clear and focused.",
          whatImproved: null,
          addedWords: [],
          guidingQuestion:
            "How will your reader know where this complete thought stops at the end?",
          checklist,
          nextStage: "core",
          detectedStrengths: strengths,
          coachMode: "offline_rules",
        };
      }

      // Check high-priority grammar issues like verb tense ("Yesterday I go to school.")
      const nonBasicGrammar = grammarIssues.find(
        (g) =>
          g.category === "verb_tense" ||
          g.category === "tense_consistency" ||
          g.category === "subject_verb_agreement" ||
          g.category === "singular_plural" ||
          g.category === "articles" ||
          g.category === "apostrophes" ||
          g.category === "homophones" ||
          g.category === "fragment",
      );
      if (nonBasicGrammar) {
        checklist.push({
          id: `grammar-${nonBasicGrammar.category}`,
          label: nonBasicGrammar.ruleLabel,
          passed: false,
        });
        return {
          status: "needs_revision",
          praise: "Nice core idea—your sentence is easy to follow!",
          whatImproved: null,
          addedWords: [],
          guidingQuestion: nonBasicGrammar.guidingQuestion,
          checklist,
          nextStage: "core",
          detectedStrengths: strengths,
          coachMode: "offline_rules",
        };
      }

      if (highConfidenceSpelling.length > 0) {
        return {
          status: "needs_revision",
          praise: "Great core sentence structure!",
          whatImproved: null,
          addedWords: [],
          guidingQuestion: `You have ${highConfidenceSpelling.length} ${
            highConfidenceSpelling.length === 1 ? "word" : "words"
          } underlined in red to review—can you click ${
            highConfidenceSpelling.length === 1 ? "it" : "them"
          } and find the correct spelling?`,
          checklist,
          nextStage: "core",
          detectedStrengths: strengths,
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "Awesome core sentence! It is clear, complete, and ready to grow.",
        whatImproved: `Complete ${coreCheck.wordCount}-word baseline sentence with capital letter and ending punctuation.`,
        addedWords: [],
        guidingQuestion:
          "Now let's paint a clearer picture: pick one noun in your sentence—what describing word (adjective) tells what kind or which one?",
        checklist,
        nextStage: "adjective",
        detectedStrengths: [
          "Clear complete thought",
          "Starts with a capital letter",
          "Ends with proper punctuation",
        ],
        coachMode: "offline_rules",
      };
    }

    // -----------------------------------------------------------------------
    // Shared mechanics + spelling + grammar guard for Steps 2–15
    // (Step 14 allows splitting into two complete sentences!)
    // -----------------------------------------------------------------------
    const previous = request.previousStageSentence ?? "";
    const addedWords = findAddedWords(previous, trimmed);
    const isMultiSentenceSplit = /[.!?]\s+[A-Z]/.test(trimmed);
    const mechanicsOk =
      (coreCheck.isCompleteThought || isMultiSentenceSplit) &&
      coreCheck.startsWithCapital &&
      coreCheck.endsWithPunctuation &&
      !doubleNegative;

    if (!mechanicsOk) {
      return {
        status: "needs_revision",
        praise: "Good work revising your sentence!",
        whatImproved: null,
        addedWords,
        guidingQuestion: doubleNegative
          ? `Read “${doubleNegative}” carefully—how could you express that idea using just one negative word?`
          : !coreCheck.isCompleteThought && !isMultiSentenceSplit
            ? coreCheck.structure.guidingQuestion ??
              "Check your revision—does it still have a clear subject and action verb?"
            : !coreCheck.startsWithCapital
              ? "Check the beginning of your sentence—did your capital letter sneak away?"
              : "Check the end of your sentence—what punctuation mark should finish your thought?",
        checklist: [
          {
            id: "complete-thought",
            label: "Complete sentence structure",
            passed: coreCheck.isCompleteThought || isMultiSentenceSplit,
          },
          {
            id: "capital-letter",
            label: "Starts with a capital letter",
            passed: coreCheck.startsWithCapital,
          },
          {
            id: "ending-punctuation",
            label: "Ends with punctuation (. ! ?)",
            passed: coreCheck.endsWithPunctuation,
          },
        ],
        nextStage: request.stage,
        detectedStrengths: ["Kept building on your earlier sentence"],
        coachMode: "offline_rules",
      };
    }

    if (highConfidenceSpelling.length > 0 && request.stage !== "proofreading") {
      return {
        status: "needs_revision",
        praise: "I love the new ideas you are testing out!",
        whatImproved: null,
        addedWords,
        guidingQuestion: `You have ${highConfidenceSpelling.length} ${
          highConfidenceSpelling.length === 1 ? "word" : "words"
        } to review—can you click the red-underlined ${
          highConfidenceSpelling.length === 1 ? "word" : "words"
        } and find the correct spelling?`,
        checklist: [
          {
            id: "spelling",
            label: `${highConfidenceSpelling.length} spelling word(s) to check`,
            passed: false,
          },
        ],
        nextStage: request.stage,
        detectedStrengths: ["Kept expanding your draft"],
        coachMode: "offline_rules",
      };
    }

    const changedFromPrev = trimmed.toLowerCase() !== previous.trim().toLowerCase();

    // -----------------------------------------------------------------------
    // STEP 2 — Adjective
    // -----------------------------------------------------------------------
    if (request.stage === "adjective") {
      const adjResult = detectAdjectiveAddition(previous, trimmed);
      const checklist: ValidationChecklistItem[] = [
        { id: "mechanics", label: "Complete sentence with capital & punctuation", passed: true },
        { id: "expanded", label: "Revised from Stage 1", passed: changedFromPrev },
        { id: "adjective", label: "Includes a descriptive word (adjective)", passed: adjResult.detected },
      ];

      if (!changedFromPrev) {
        return {
          status: "needs_revision",
          praise: "Your Stage 1 sentence is still solid and ready to stretch.",
          whatImproved: null,
          addedWords: [],
          guidingQuestion:
            "Which person, place, or thing in your sentence could you describe with a word telling what kind or which one?",
          checklist,
          nextStage: "adjective",
          detectedStrengths: ["Maintained complete sentence mechanics"],
          coachMode: "offline_rules",
        };
      }

      if (!adjResult.detected) {
        return {
          status: "needs_revision",
          praise: "I see you edited your sentence—nice effort!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "Can you add a describing word right before one of your nouns so your reader can picture what kind it is?",
          checklist,
          nextStage: "adjective",
          detectedStrengths: ["Maintained complete sentence mechanics", "Experimented with revising your draft"],
          coachMode: "offline_rules",
        };
      }

      const highlightLabel = adjResult.matchedWords
        .slice(0, 2)
        .map((w) => `“${w}”`)
        .join(" and ");

      return {
        status: "stage_complete",
        praise: "Ooh, that makes your sentence much more vivid!",
        whatImproved: `You added descriptive detail (${highlightLabel}) to help your reader picture the noun.`,
        addedWords,
        guidingQuestion:
          "Next, let's anchor your scene: where or when would this happen? What phrase (like 'in…', 'along…', or 'before…') could you add?",
        checklist,
        nextStage: "prepositional_phrase",
        detectedStrengths: [
          `Added vivid adjective detail (${highlightLabel})`,
          "Kept strong capitalization and punctuation",
        ],
        coachMode: "offline_rules",
      };
    }

    // -----------------------------------------------------------------------
    // STEP 3 — Prepositional Phrase (Where / When)
    // -----------------------------------------------------------------------
    if (request.stage === "prepositional_phrase") {
      const prepResult = detectPrepositionalPhraseAddition(previous, trimmed);
      const checklist: ValidationChecklistItem[] = [
        { id: "mechanics", label: "Complete sentence with capital & punctuation", passed: true },
        { id: "expanded", label: "Revised from Stage 2", passed: changedFromPrev },
        { id: "prepositional-phrase", label: "Includes a where/when phrase or detail", passed: prepResult.detected },
      ];

      if (!changedFromPrev) {
        return {
          status: "needs_revision",
          praise: "Your sentence with adjectives looks great so far!",
          whatImproved: null,
          addedWords: [],
          guidingQuestion:
            "Where or when would this take place? Try adding a short phrase starting with a word like 'in', 'along', 'across', 'near', or 'before'!",
          checklist,
          nextStage: "prepositional_phrase",
          detectedStrengths: ["Preserved your descriptive adjectives"],
          coachMode: "offline_rules",
        };
      }

      if (!prepResult.detected) {
        return {
          status: "needs_revision",
          praise: "Thanks for revising your sentence!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "I'm still wondering where or when this happens—could you add a phrase starting with a position or time word like 'in', 'along', 'near', 'before', or 'during'?",
          checklist,
          nextStage: "prepositional_phrase",
          detectedStrengths: ["Revised your Stage 2 draft"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "Way to ground your sentence in place and time!",
        whatImproved: prepResult.phrasePreview
          ? `Your new phrase (“${prepResult.phrasePreview}…”) helps your reader see exactly where or when.`
          : "You added a clear where/when prepositional phrase.",
        addedWords,
        guidingQuestion:
          "Final foundation stretch! How did this action happen (an adverb), or why (using a joining word like 'because', 'so', or 'although')?",
        checklist,
        nextStage: "adverb_or_clause",
        detectedStrengths: [
          "Grounded the sentence in place or time",
          "Preserved earlier descriptive details",
        ],
        coachMode: "offline_rules",
      };
    }

    // -----------------------------------------------------------------------
    // STEP 4 — Adverb or Conjunction Clause (How / Why)
    // -----------------------------------------------------------------------
    if (request.stage === "adverb_or_clause") {
      const stage4Result = detectAdverbOrClauseAddition(previous, trimmed);
      const checklist: ValidationChecklistItem[] = [
        { id: "mechanics", label: "Complete sentence with capital & punctuation", passed: true },
        { id: "expanded", label: "Revised from Stage 3", passed: changedFromPrev },
        { id: "adverb-or-clause", label: "Includes an adverb (how) or joining clause (why)", passed: stage4Result.detected },
      ];

      if (!changedFromPrev) {
        return {
          status: "needs_revision",
          praise: "You are one step away from completing the 4 foundation stretches!",
          whatImproved: null,
          addedWords: [],
          guidingQuestion:
            "Would you like to describe HOW the action happened with an adverb, or explain WHY using 'because', 'so', or 'although'?",
          checklist,
          nextStage: "adverb_or_clause",
          detectedStrengths: ["Built a strong 3-stage foundation"],
          coachMode: "offline_rules",
        };
      }

      if (!stage4Result.detected) {
        return {
          status: "needs_revision",
          praise: "Nice revision—you are thinking carefully about your sentence!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "To finish Stage 4, could you add an '-ly' word telling HOW it happened, OR a reason starting with 'because', 'so', or 'although'?",
          checklist,
          nextStage: "adverb_or_clause",
          detectedStrengths: ["Kept revising toward a richer sentence"],
          coachMode: "offline_rules",
        };
      }

      const improvedMessage =
        stage4Result.kind === "clause"
          ? `You connected a clear reason or contrast (“${stage4Result.highlight}…”) to explain why!`
          : `You added a vivid adverb (“${stage4Result.highlight}”) showing how the action happened!`;

      return {
        status: "stage_complete",
        praise: "Fantastic stretching! Look how much richer your sentence became!",
        whatImproved: improvedMessage,
        addedWords,
        guidingQuestion:
          "Would you like to polish your sentence further with Adaptive Steps 5–15, or review your Completion Summary and add it to your paragraph?",
        checklist,
        nextStage: "complete",
        detectedStrengths: [
          stage4Result.kind === "clause"
            ? "Added a strong joining clause explaining why"
            : "Added an expressive adverb showing how",
          "Completed all 4 foundation stretches",
        ],
        coachMode: "offline_rules",
      };
    }

    // -----------------------------------------------------------------------
    // STEPS 5–15 — Extended Adaptive Craft, Expression & Mastery Dimensions
    // -----------------------------------------------------------------------
    const tokensLower = tokenizeWords(trimmed);
    const prevLower = tokenizeWords(previous);

    if (request.stage === "strong_verbs") {
      const upgradedVerb = addedWords.find(
        (w) =>
          VIVID_VERBS.has(w.toLowerCase()) ||
          (!STOP_WORDS.has(w.toLowerCase()) &&
            !WEAK_VERBS.has(w.toLowerCase()) &&
            (w.toLowerCase().endsWith("ed") || w.toLowerCase().endsWith("ing"))),
      );
      const removedWeakVerb = prevLower.some(
        (w) => WEAK_VERBS.has(w) && !tokensLower.includes(w),
      );
      const alreadyVivid = tokensLower.some((w) => VIVID_VERBS.has(w));
      const passed = Boolean(upgradedVerb || removedWeakVerb || alreadyVivid);

      if (!passed) {
        return {
          status: "needs_revision",
          praise: "Your sentence is clear and ready for an even punchier action word!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "Can you replace the action word with a more specific verb that describes how the subject moved or acted?",
          checklist: [
            { id: "strong-verb", label: "Uses a vivid, specific action verb", passed: false },
          ],
          nextStage: "strong_verbs",
          detectedStrengths: ["Maintained strong mechanics"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "Powerful verb choice—that action really leaps off the page!",
        whatImproved: upgradedVerb
          ? `Upgraded to a vivid action verb (“${upgradedVerb}”).`
          : "Your sentence features a precise, energetic action verb.",
        addedWords,
        guidingQuestion:
          "Ready to explore the next recommended dimension or check your nouns for specificity?",
        checklist: [{ id: "strong-verb", label: "Uses a vivid, specific action verb", passed: true }],
        nextStage: getNextStretchStage("strong_verbs"),
        detectedStrengths: [
          upgradedVerb ? `Strong verb upgrade (“${upgradedVerb}”)` : "Vivid action verb",
        ],
        coachMode: "offline_rules",
      };
    }

    if (request.stage === "specific_nouns") {
      const genericStillPresent = detectStyleSuggestions(trimmed).some(
        (s) => s.stageId === "specific_nouns",
      );
      const addedConcreteWord = addedWords.some(
        (w) => !STOP_WORDS.has(w.toLowerCase()) && !PREPOSITIONS.has(w.toLowerCase()),
      );
      // Never force changes if existing nouns are already specific and appropriate!
      const passed = !genericStillPresent || addedConcreteWord;

      if (!passed) {
        return {
          status: "needs_revision",
          praise: "Good thinking about your word choices!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "Can you describe exactly what kind of person, animal, place, or object you are writing about (or skip this step if your noun already fits)?",
          checklist: [{ id: "specific-noun", label: "Uses specific, concrete nouns", passed: false }],
          nextStage: "specific_nouns",
          detectedStrengths: ["Clear sentence structure"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "Crisp, specific nouns make your writing so much easier to picture!",
        whatImproved: addedConcreteWord
          ? `Sharpened noun specificity (${addedWords.slice(0, 2).join(", ")}).`
          : "Your existing nouns are already specific and clear.",
        addedWords,
        guidingQuestion:
          "Would adding one fitting sensory detail bring this scene even more to life?",
        checklist: [{ id: "specific-noun", label: "Uses specific, concrete nouns", passed: true }],
        nextStage: getNextStretchStage("specific_nouns"),
        detectedStrengths: ["Specific, concrete noun choices"],
        coachMode: "offline_rules",
      };
    }

    if (request.stage === "sensory_details") {
      const addedSensory = addedWords.find((w) => SENSORY_WORDS.has(w.toLowerCase()));
      const alreadySensory = tokensLower.some((w) => SENSORY_WORDS.has(w));
      const passed = Boolean(addedSensory || (changedFromPrev && addedWords.length >= 1) || alreadySensory);

      if (!passed) {
        return {
          status: "needs_revision",
          praise: "Your scene has a great base to build on!",
          whatImproved: null,
          addedWords,
          guidingQuestion: selectRelevantSensoryQuestion(trimmed),
          checklist: [{ id: "sensory", label: "Includes a relevant sensory detail", passed: false }],
          nextStage: "sensory_details",
          detectedStrengths: ["Clear setting"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "That sensory detail pulls your reader right into the moment!",
        whatImproved: addedSensory
          ? `Added vivid sensory word (“${addedSensory}”).`
          : "Wove descriptive sensory imagery into the scene.",
        addedWords,
        guidingQuestion:
          "Now think about the people or characters—would sharing an emotion or reaction strengthen this sentence?",
        checklist: [{ id: "sensory", label: "Includes a relevant sensory detail", passed: true }],
        nextStage: getNextStretchStage("sensory_details"),
        detectedStrengths: ["Engaged the reader's senses"],
        coachMode: "offline_rules",
      };
    }

    if (request.stage === "emotions") {
      const emotionHit = tokensLower.find((w) => EMOTION_WORDS.has(w) || SHOW_CLUES.has(w));
      const passed = Boolean(emotionHit || (changedFromPrev && addedWords.length >= 2));

      if (!passed) {
        return {
          status: "needs_revision",
          praise: "You are thinking like a real storyteller!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "How did the character or people feel in this moment, or how did they react?",
          checklist: [{ id: "emotions", label: "Expresses feelings or reactions", passed: false }],
          nextStage: "emotions",
          detectedStrengths: ["Clear event description"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "Adding emotion helps your reader genuinely care about what happens!",
        whatImproved: emotionHit
          ? `Expressed feeling/reaction (“${emotionHit}”).`
          : "Added an authentic emotional reaction.",
        addedWords,
        guidingQuestion:
          "Could you show that feeling through an action or expression, or move to the next recommended step?",
        checklist: [{ id: "emotions", label: "Expresses feelings or reactions", passed: true }],
        nextStage: getNextStretchStage("emotions"),
        detectedStrengths: ["Conveyed character emotion or reaction"],
        coachMode: "offline_rules",
      };
    }

    if (request.stage === "show_dont_tell") {
      const showHit = tokensLower.find((w) => SHOW_CLUES.has(w));
      const stillTelling = detectStyleSuggestions(trimmed).some(
        (s) => s.stageId === "show_dont_tell",
      );
      const passed = Boolean(showHit || (!stillTelling && changedFromPrev && addedWords.length >= 2));

      if (!passed) {
        return {
          status: "needs_revision",
          praise: "Great job identifying the feeling in your sentence!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "What might the character do with their hands, face, or actions that would help the reader feel that emotion without you having to name it?",
          checklist: [{ id: "show-dont-tell", label: "Shows feeling through actions/clues", passed: false }],
          nextStage: "show_dont_tell",
          detectedStrengths: ["Clear emotional focus"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "Masterful 'Show, Don't Tell'—the reader can picture the feeling right away!",
        whatImproved: showHit
          ? `Used a concrete showing detail (“${showHit}”).`
          : "Replaced telling words with concrete actions and clues.",
        addedWords,
        guidingQuestion:
          "Would you like to test an optional comparison (figurative language) or jump ahead to polish your sentence?",
        checklist: [{ id: "show-dont-tell", label: "Shows feeling through actions/clues", passed: true }],
        nextStage: getNextStretchStage("show_dont_tell"),
        detectedStrengths: ["Showed feelings through concrete clues"],
        coachMode: "offline_rules",
      };
    }

    if (request.stage === "figurative_language") {
      const hasSimile = /\b(like\s+a|like\s+an|like\s+the|as\s+[a-z]+\s+as)\b/i.test(trimmed);
      const hasPersonification = /\b(whispered|danced|roared|sang|kissed|hugged|swallowed|slept)\b/i.test(trimmed);
      const passed = Boolean(hasSimile || hasPersonification || (changedFromPrev && addedWords.length >= 2));

      if (!passed) {
        return {
          status: "needs_revision",
          praise: "Your literal imagery is already clear—remember figurative language is optional!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "Can you compare an object or action in your sentence to something familiar using 'like' or 'as' (or skip this step if literal fits better)?",
          checklist: [{ id: "figurative", label: "Includes a simile, metaphor, or personification", passed: false }],
          nextStage: "figurative_language",
          detectedStrengths: ["Clear literal meaning"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "What a creative comparison—that image really sticks with the reader!",
        whatImproved: hasSimile
          ? "Added a vivid simile comparison."
          : "Added creative figurative language.",
        addedWords,
        guidingQuestion:
          "Ready to check cause-and-effect or move toward sentence polish?",
        checklist: [{ id: "figurative", label: "Includes figurative language", passed: true }],
        nextStage: getNextStretchStage("figurative_language"),
        detectedStrengths: ["Creative figurative language"],
        coachMode: "offline_rules",
      };
    }

    if (request.stage === "cause_and_effect") {
      const hasCauseEffect =
        /\b(because|so|therefore|as\s+a\s+result|caused|led\s+to|consequently|since|then)\b/i.test(
          trimmed,
        );
      const passed = Boolean(hasCauseEffect && (changedFromPrev || addedWords.length >= 2 || hasCauseEffect));

      if (!passed) {
        return {
          status: "needs_revision",
          praise: "Your action is crystal clear!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "What happened because of this action, or what was the result?",
          checklist: [{ id: "cause-effect", label: "Connects cause and effect", passed: false }],
          nextStage: "cause_and_effect",
          detectedStrengths: ["Clear main event"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "Strong cause-and-effect thinking—you connected the action to its impact!",
        whatImproved: "Clearly linked cause and consequence.",
        addedWords,
        guidingQuestion:
          "Would you like to practice sentence variety or check clarity and conciseness next?",
        checklist: [{ id: "cause-effect", label: "Connects cause and effect", passed: true }],
        nextStage: getNextStretchStage("cause_and_effect"),
        detectedStrengths: ["Clear cause-and-effect link"],
        coachMode: "offline_rules",
      };
    }

    if (request.stage === "sentence_combining") {
      const usedJoiner = tokensLower.find((w) => COMBINING_CONJUNCTIONS.has(w));
      const passed = Boolean(usedJoiner && tokensLower.length >= 7);

      if (!passed) {
        return {
          status: "needs_revision",
          praise: "Your idea is easy to understand!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "Which joining word ('and', 'but', 'so', 'because', 'although', 'while', 'when', or 'if') could connect a related thought smoothly?",
          checklist: [{ id: "combining", label: "Combines ideas smoothly with a conjunction", passed: false }],
          nextStage: "sentence_combining",
          detectedStrengths: ["Clear standalone clause"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "Smooth sentence combining—your ideas flow together naturally!",
        whatImproved: `Connected ideas smoothly with “${usedJoiner}”.`,
        addedWords,
        guidingQuestion:
          "Next, would you like to try a fresh sentence opening for variety?",
        checklist: [{ id: "combining", label: "Combines ideas smoothly with a conjunction", passed: true }],
        nextStage: getNextStretchStage("sentence_combining"),
        detectedStrengths: [`Smooth joining structure (“${usedJoiner}”)`],
        coachMode: "offline_rules",
      };
    }

    if (request.stage === "sentence_variety") {
      const prevFirst = prevLower[0] ?? "";
      const currFirst = tokensLower[0] ?? "";
      const articles = new Set(["the", "a", "an"]);
      const trivialArticleSwap =
        articles.has(prevFirst) && articles.has(currFirst);
      const startsDifferently = Boolean(
        prevFirst && currFirst && prevFirst !== currFirst && !trivialArticleSwap,
      );
      const hasVariedOpener =
        /^(?:before|after|during|in|on|along|across|near|under|through|although|while|when|if|because|since|long\s+before|slowly|quietly|peacefully|suddenly|carefully|eagerly|quickly|bravely|yesterday|today|at\s+dawn|each\s+day)\b/i.test(
          trimmed,
        );
      const passed = startsDifferently || hasVariedOpener;

      if (!passed) {
        return {
          status: "needs_revision",
          praise: "Your sentence meaning is super clear!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            "Can you start your sentence differently—for example with a time, location, introductory phrase, or adverb—while keeping the same meaning?",
          checklist: [{ id: "variety", label: "Uses a varied sentence opening", passed: false }],
          nextStage: "sentence_variety",
          detectedStrengths: ["Preserved clear meaning"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "Awesome sentence variety—that fresh opening gives your writing real rhythm!",
        whatImproved: "Reordered the opening while preserving your meaning.",
        addedWords,
        guidingQuestion:
          "Now let's put on our editor hat for Clarity & Conciseness—is every word earning its spot?",
        checklist: [{ id: "variety", label: "Uses a varied sentence opening", passed: true }],
        nextStage: getNextStretchStage("sentence_variety"),
        detectedStrengths: ["Engaging, varied sentence opening"],
        coachMode: "offline_rules",
      };
    }

    if (request.stage === "clarity_conciseness") {
      // Explicitly allow splitting a long sentence into two complete sentences OR tightening words!
      const hasRedundant = grammarIssues.some(
        (g) => g.category === "redundant_words" || g.category === "run_on",
      );
      const trimmedShorter = countWords(trimmed) < countWords(previous);
      const splitIntoTwoClean = /[.!?]\s+[A-Z]/.test(trimmed);

      if (hasRedundant) {
        const issue = grammarIssues.find(
          (g) => g.category === "redundant_words" || g.category === "run_on",
        );
        return {
          status: "needs_revision",
          praise: "Great effort reviewing your sentence for clarity!",
          whatImproved: null,
          addedWords,
          guidingQuestion:
            issue?.guidingQuestion ??
            "Can you trim repeated words or split this long sentence into two crisp sentences without losing your best ideas?",
          checklist: [{ id: "concise", label: "Clear, concise, no run-ons or repeats", passed: false }],
          nextStage: "clarity_conciseness",
          detectedStrengths: ["Rich ideas ready to polish"],
          coachMode: "offline_rules",
        };
      }

      return {
        status: "stage_complete",
        praise: "Crisp, clear, and focused—longer is never better than clear!",
        whatImproved: splitIntoTwoClean
          ? "Smart choice splitting a long thought into two clear sentences!"
          : trimmedShorter
            ? "Trimmed extra clutter while keeping all your strongest ideas."
            : "Your sentence reads cleanly and clearly without unnecessary clutter.",
        addedWords,
        guidingQuestion:
          "One last step: ready to read your sentence aloud for Independent Proofreading?",
        checklist: [{ id: "concise", label: "Clear, concise, no run-ons or repeats", passed: true }],
        nextStage: "proofreading",
        detectedStrengths: [
          splitIntoTwoClean
            ? "Cleanly split a complex idea into two clear sentences"
            : "Clear, concise phrasing",
        ],
        coachMode: "offline_rules",
      };
    }

    // -----------------------------------------------------------------------
    // STEP 15 — Independent Proofreading
    // -----------------------------------------------------------------------
    const remainingSpelling = highConfidenceSpelling.length;
    const remainingGrammar = grammarIssues.filter(
      (g) => g.category !== "run_on" || !/[.!?]\s+[A-Z]/.test(trimmed),
    );

    const proofChecklist: ValidationChecklistItem[] = [
      { id: "proof-spelling", label: "Spelling checked", passed: remainingSpelling === 0 },
      { id: "proof-capital", label: "Capitalization checked", passed: coreCheck.startsWithCapital },
      { id: "proof-punct", label: "Punctuation checked", passed: coreCheck.endsWithPunctuation },
      { id: "proof-grammar", label: "Grammar & clarity checked", passed: remainingGrammar.length === 0 },
    ];

    if (remainingSpelling > 0) {
      return {
        status: "needs_revision",
        praise: "You are almost at the finish line!",
        whatImproved: null,
        addedWords,
        guidingQuestion: `You still have ${remainingSpelling} red-underlined ${
          remainingSpelling === 1 ? "word" : "words"
        } to review—can you fix ${remainingSpelling === 1 ? "it" : "them"} and read your sentence aloud?`,
        checklist: proofChecklist,
        nextStage: "proofreading",
        detectedStrengths: ["Reviewed your finished draft carefully"],
        coachMode: "offline_rules",
      };
    }

    if (remainingGrammar.length > 0) {
      return {
        status: "needs_revision",
        praise: "Almost spotless—just one tiny detail caught my eye!",
        whatImproved: null,
        addedWords,
        guidingQuestion: remainingGrammar[0].guidingQuestion,
        checklist: proofChecklist,
        nextStage: "proofreading",
        detectedStrengths: ["Clean spelling across your sentence"],
        coachMode: "offline_rules",
      };
    }

    return {
      status: "stage_complete",
      praise: "Bravo, author! Your proofread sentence is clear, polished, and 100% your own voice!",
      whatImproved: "Passed independent proofreading for spelling, capitalization, punctuation, grammar, and meaning.",
      addedWords,
      guidingQuestion:
        "Now that you have read your sentence aloud, are you ready to celebrate your Completion Summary and add it to your paragraph?",
      checklist: proofChecklist,
      nextStage: "complete",
      detectedStrengths: [
        "Clean spelling and conventions",
        "Clear, expressive sentence crafted independently",
      ],
      coachMode: "offline_rules",
    };
  }

  evaluateToApiResponse(request: CoachApiRequest): CoachApiResponse {
    if (request.requestHint) {
      const lesson = this.getMicroLesson(request.currentStage);
      return {
        status: "needs_revision",
        praise: "Asking for a grammar clue is what strong writers do!",
        coachQuestion: lesson.tryItQuestion,
        microLesson: this.getApiMicroLesson(request.currentStage),
        detectedStrengths: ["Used a grammar mini-lesson to sharpen your writing"],
        mode: "offline_rules",
      };
    }

    const evalResult = this.evaluateAttempt({
      stage: request.currentStage,
      currentDraft: request.studentSentence,
      previousStageSentence: request.previousSentence,
      sentenceNumber: request.sentenceNumber ?? 1,
      writingPrompt: request.prompt,
      gradeBand: request.gradeLevel,
      writingGenre: request.writingGenre,
      completedStages: request.completedStages,
    });

    return {
      status:
        evalResult.status === "stage_complete"
          ? "ready_for_next_stage"
          : "needs_revision",
      praise: evalResult.praise,
      coachQuestion: evalResult.guidingQuestion,
      detectedStrengths:
        evalResult.detectedStrengths && evalResult.detectedStrengths.length > 0
          ? evalResult.detectedStrengths
          : ["Thoughtful effort on your sentence draft"],
      mode: "offline_rules",
      checklist: evalResult.checklist,
      addedWords: evalResult.addedWords,
    };
  }
}

export const coachingEngine: CoachingEngine = new DeterministicCoachingEngine();

/**
 * Client-side coaching gateway. Calls the server-side `/api/coach` endpoint
 * (which uses Gemini when GEMINI_API_KEY is set) and falls back seamlessly to
 * the local deterministic coaching engine on any network or server failure.
 */
export async function requestSocraticCoaching(
  payload: CoachApiRequest,
): Promise<CoachApiResponse> {
  try {
    const res = await fetch("/api/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      return coachingEngine.evaluateToApiResponse(payload);
    }

    const data = (await res.json()) as CoachApiResponse;
    if (
      !data ||
      (data.status !== "needs_revision" &&
        data.status !== "ready_for_next_stage") ||
      typeof data.praise !== "string" ||
      typeof data.coachQuestion !== "string"
    ) {
      return coachingEngine.evaluateToApiResponse(payload);
    }

    return data;
  } catch {
    return coachingEngine.evaluateToApiResponse(payload);
  }
}
