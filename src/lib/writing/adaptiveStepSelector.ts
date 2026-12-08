import type { GradeBand, NoteItem } from "@/domain/reading";
import type {
  StageRecommendation,
  StretchStageId,
  WritingGenre,
} from "@/domain/writing";
import { detectGrammarIssues, detectStyleSuggestions } from "@/lib/grammar/grammarEngine";
import { detectSpellingIssues } from "@/lib/spelling/spellingEngine";

export interface WritingGenreOption {
  id: WritingGenre;
  label: string;
  focusNote: string;
}

export const WRITING_GENRE_OPTIONS: readonly WritingGenreOption[] = [
  {
    id: "text_dependent",
    label: "Text-Dependent Response",
    focusNote: "Prioritizes accuracy, text evidence, reasoning, and clarity.",
  },
  {
    id: "informational",
    label: "Informational / Expository",
    focusNote: "Prioritizes precise nouns, cause & effect, and clear phrasing.",
  },
  {
    id: "opinion",
    label: "Opinion",
    focusNote: "Prioritizes clear claims, reasons, and sentence fluency.",
  },
  {
    id: "argumentative",
    label: "Argumentative",
    focusNote: "Prioritizes precision, logical reasoning, and conciseness.",
  },
  {
    id: "narrative",
    label: "Narrative / Story",
    focusNote: "Prioritizes vivid verbs, sensory details, emotions, and showing.",
  },
  {
    id: "descriptive",
    label: "Descriptive",
    focusNote: "Prioritizes imagery, sensory details, and specific nouns.",
  },
  {
    id: "creative",
    label: "Creative Writing",
    focusNote: "Prioritizes expressive voice, showing details, and imagery.",
  },
] as const;

export interface AdaptiveAnalysisInput {
  sentence: string;
  completedStages: readonly StretchStageId[];
  skippedStages: readonly StretchStageId[];
  writingGenre?: WritingGenre;
  gradeBand?: GradeBand;
  writingPrompt?: string;
  capturedNotes?: readonly NoteItem[];
  priorParagraphSentences?: readonly string[];
  dismissedSpellingWords?: readonly string[];
}

export interface AdaptiveWorkflowSummary {
  genre: WritingGenre;
  recommendations: StageRecommendation[];
  recommendedNextStage: StretchStageId | null;
  isReadyToFinish: boolean;
  shouldAvoidOverExpanding: boolean;
  relevantSensoryQuestion: string;
}

const VIVID_VERBS =
  /\b(sprinted|dashed|bolted|galloped|glided|soared|fluttered|crept|tiptoed|marched|wandered|roamed|paddled|carved|wove|harvested|constructed|thrived|flourished|sparked|whispered|roared|crashed|trembled|shimmered|explored|transformed|sustained|protected|navigated|darted|trudged|demonstrated|established|influenced)\b/i;

const SENSORY_WORDS =
  /\b(golden|bright|sparkling|shimmering|dark|shadowy|loud|quiet|whispering|roaring|crackling|rustling|crisp|warm|cold|rough|smooth|sandy|dusty|soft|sharp|fragrant|smoky|salty|sweet|sour|spicy|fresh|piney|breezy)\b/i;

const EMOTION_WORDS =
  /\b(nervous|scared|afraid|happy|joyful|sad|angry|excited|worried|proud|grateful|thankful|eager|hopeful|lonely|relieved|curious|brave|calm|peaceful|anxious|uneasy|thrilled)\b/i;

const SHOW_CLUES =
  /\b(hands|palms|fingers|heart|chest|stomach|knees|trembled|shivered|frowned|grinned|smiled|gasped|sighed|clenched|fidgeted|sweat|paced|tears|cheeks|eyes\s+widened|brows)\b/i;

const FIGURATIVE_CLUES = /\b(like\s+a|like\s+an|as\s+[a-z]+\s+as)\b/i;

const CAUSE_EFFECT_WORDS =
  /\b(because|so|therefore|as\s+a\s+result|caused|led\s+to|consequently|since)\b/i;

const COMBINING_WORDS =
  /\b(and|but|so|because|although|while|when|if|since|though)\b/i;

const VARIED_OPENING_WORDS =
  /^(?:long\s+before|before|after|during|in\s+|on\s+|along\s+|across\s+|near\s+|under\s+|through\s+|although|while|when|if|because|since|slowly|quietly|peacefully|suddenly|carefully|eagerly|quickly|bravely)\b/i;

/**
 * Picks ONLY ONE contextually relevant sensory question based on the student's sentence
 * so we never ask irrelevant sensory prompts (e.g., "What did it taste like?" for a ship map).
 */
export function selectRelevantSensoryQuestion(sentence: string): string {
  const lower = sentence.toLowerCase();
  if (
    /\b(corn|squash|fruit|pear|soup|food|meal|bread|eat|ate|harvest|fish|meat)\b/.test(
      lower,
    )
  ) {
    return "What could someone smell or taste around this food that would make the scene come alive?";
  }
  if (
    /\b(storm|wind|thunder|wave|waves|coast|river|bison|herd|horse|dog|bird|park|drum|shout|cheer|voice)\b/.test(
      lower,
    )
  ) {
    return "What specific sound might you hear in this scene to help the reader feel like they are right there?";
  }
  if (
    /\b(sand|sandy|water|cold|warm|hot|fire|rain|grass|forest|woods|canoes|desert|plains|breeze)\b/.test(
      lower,
    )
  ) {
    return "What might you feel on your skin or under your feet in this setting?";
  }
  return "What vivid detail could you see in this scene (color, shape, or movement) to paint a clearer picture?";
}

function isFactualOrAnalyticalGenre(genre: WritingGenre): boolean {
  return (
    genre === "informational" ||
    genre === "text_dependent" ||
    genre === "opinion" ||
    genre === "argumentative"
  );
}

/**
 * Priority ordering for recommending the next uncompleted stage based on writing genre.
 */
function getGenrePriorityOrder(genre: WritingGenre): readonly StretchStageId[] {
  if (genre === "informational" || genre === "text_dependent") {
    return [
      "specific_nouns",
      "cause_and_effect",
      "sentence_combining",
      "clarity_conciseness",
      "sentence_variety",
      "strong_verbs",
      "proofreading",
    ];
  }
  if (genre === "opinion" || genre === "argumentative") {
    return [
      "cause_and_effect",
      "specific_nouns",
      "sentence_combining",
      "clarity_conciseness",
      "sentence_variety",
      "strong_verbs",
      "proofreading",
    ];
  }
  if (genre === "descriptive") {
    return [
      "sensory_details",
      "specific_nouns",
      "strong_verbs",
      "figurative_language",
      "sentence_variety",
      "clarity_conciseness",
      "proofreading",
    ];
  }
  // narrative & creative
  return [
    "strong_verbs",
    "specific_nouns",
    "sensory_details",
    "emotions",
    "show_dont_tell",
    "cause_and_effect",
    "sentence_combining",
    "sentence_variety",
    "clarity_conciseness",
    "figurative_language",
    "proofreading",
  ];
}

/**
 * Analyzes the student's current sentence, genre, grade band, and notes to
 * adaptively select which Steps 5–15 would meaningfully improve it, while
 * avoiding redundancy, genre mismatches, and over-expansion.
 */
export function analyzeAdaptiveSteps(
  input: AdaptiveAnalysisInput,
): AdaptiveWorkflowSummary {
  const genre: WritingGenre = input.writingGenre ?? "narrative";
  const factualMode = isFactualOrAnalyticalGenre(genre);
  const isExpressiveGenre =
    genre === "narrative" || genre === "creative";
  const isDescriptiveGenre = genre === "descriptive";

  const trimmed = input.sentence.trim();
  const words = trimmed.match(/[A-Za-z0-9]+/g) ?? [];
  const wordCount = words.length;

  const spellingIssues = detectSpellingIssues(
    trimmed,
    input.dismissedSpellingWords ?? [],
  );
  const grammarIssues = detectGrammarIssues(trimmed);
  const styleSuggestions = detectStyleSuggestions(trimmed);

  const hasWeakVerb = styleSuggestions.some((s) => s.stageId === "strong_verbs");
  const hasVividVerb = VIVID_VERBS.test(trimmed);
  const hasGenericNoun = styleSuggestions.some(
    (s) => s.stageId === "specific_nouns",
  );
  const hasSensory = SENSORY_WORDS.test(trimmed);
  const hasEmotion = EMOTION_WORDS.test(trimmed);
  const hasTellingEmotion = styleSuggestions.some(
    (s) => s.stageId === "show_dont_tell",
  );
  const hasShowClue = SHOW_CLUES.test(trimmed);
  const hasFigurative = FIGURATIVE_CLUES.test(trimmed);
  const hasCauseEffect = CAUSE_EFFECT_WORDS.test(trimmed);
  const hasCombining = COMBINING_WORDS.test(trimmed);
  const hasVariedOpening = VARIED_OPENING_WORDS.test(trimmed);
  const hasCapturedEvidenceNotes = Boolean(
    input.capturedNotes?.some((n) => n.category === "supporting_evidence"),
  );

  const hasLivingSubject =
    /\b(i|we|he|she|they|people|tribes|native|indigenous|caddo|karankawa|jumano|explorers|cabeza|coronado|farmers|hunters|traders|boy|girl|child|student|dog|cat|puppy|kitten|horse|chef|player)\b/i.test(
      trimmed,
    );

  // Check if opening repeats the first word of a prior sentence in the paragraph
  const firstWord = (words[0] ?? "").toLowerCase();
  const repeatsPriorOpening = Boolean(
    firstWord &&
      input.priorParagraphSentences?.some((prior) => {
        const priorFirst = (
          prior.trim().match(/[A-Za-z0-9]+/)?.[0] ?? ""
        ).toLowerCase();
        return priorFirst === firstWord;
      }),
  );

  // Guard against over-expanding an already rich/long sentence
  const extendedCompletedCount = input.completedStages.filter(
    (s) =>
      s !== "core" &&
      s !== "adjective" &&
      s !== "prepositional_phrase" &&
      s !== "adverb_or_clause" &&
      s !== "clarity_conciseness" &&
      s !== "proofreading",
  ).length;
  const shouldAvoidOverExpanding =
    wordCount >= 22 || extendedCompletedCount >= 3;

  const relevantSensoryQuestion = selectRelevantSensoryQuestion(trimmed);

  const recommendations: StageRecommendation[] = [
    // Step 5: Strong Action Verbs
    {
      stageId: "strong_verbs",
      relevance: hasWeakVerb
        ? "recommended"
        : hasVividVerb
          ? "already_present"
          : "optional",
      reason: hasWeakVerb
        ? "Your sentence has a general action word that could be upgraded to a more precise verb."
        : hasVividVerb
          ? "You already used a vivid, precise action verb!"
          : "Optional: check if your action verb can be even more exact.",
    },
    // Step 6: Specific Nouns
    {
      stageId: "specific_nouns",
      relevance: hasGenericNoun
        ? "recommended"
        : factualMode && hasCapturedEvidenceNotes && wordCount < 14
          ? "optional"
          : "already_present",
      reason: hasGenericNoun
        ? factualMode
          ? "Use exact names or domain terms from your notes instead of a general noun."
          : "A general noun could be made more specific if it helps your reader picture it."
        : "Your nouns already look specific and clear—no forced change needed!",
    },
    // Step 7: Sensory Details — NEVER forced on factual/informational/opinion/argumentative prompts
    {
      stageId: "sensory_details",
      relevance: factualMode
        ? hasSensory
          ? "already_present"
          : "not_applicable"
        : shouldAvoidOverExpanding
          ? "optional"
          : hasSensory
            ? "already_present"
            : isExpressiveGenre || isDescriptiveGenre
              ? "recommended"
              : "optional",
      reason: factualMode
        ? "Factual and text-dependent writing prioritizes clear evidence and reasoning over sensory imagery."
        : hasSensory
          ? "Your sentence already includes vivid sensory detail!"
          : "Adding one relevant sense detail can bring this moment to life.",
      tailoredPrompt: relevantSensoryQuestion,
    },
    // Step 8: Emotions — NEVER forced on factual/informational/text-dependent prompts
    {
      stageId: "emotions",
      relevance: factualMode
        ? "not_applicable"
        : !hasLivingSubject
          ? "not_applicable"
          : hasEmotion || hasShowClue
            ? "already_present"
            : shouldAvoidOverExpanding || isDescriptiveGenre
              ? "optional"
              : "recommended",
      reason: factualMode
        ? "This genre focuses on evidence, facts, and reasoning rather than fictional character emotions."
        : !hasLivingSubject
          ? "This sentence focuses on a place or fact rather than a character's feelings."
          : hasEmotion || hasShowClue
            ? "You already conveyed feelings or reactions in this sentence!"
            : "Exploring how the people or characters felt adds depth.",
    },
    // Step 9: Show, Don't Tell — NEVER forced on factual/informational/text-dependent prompts
    {
      stageId: "show_dont_tell",
      relevance: factualMode
        ? "not_applicable"
        : hasTellingEmotion
          ? "recommended"
          : hasShowClue
            ? "already_present"
            : hasEmotion && isExpressiveGenre
              ? "recommended"
              : "optional",
      reason: factualMode
        ? "Factual and analytical writing should state ideas clearly and directly rather than using narrative body-language clues."
        : hasTellingEmotion
          ? "Try showing this feeling through an action or expression instead of just naming it."
          : hasShowClue
            ? "Great job showing feelings through concrete actions or clues!"
            : "Optional: best used when a narrative sentence tells an emotion directly.",
    },
    // Step 10: Figurative Language — NEVER forced; not_applicable for factual/analytical genres
    {
      stageId: "figurative_language",
      relevance: factualMode
        ? hasFigurative
          ? "already_present"
          : "not_applicable"
        : hasFigurative
          ? "already_present"
          : "optional",
      reason: factualMode
        ? "Factual and text-dependent writing favors clear, literal accuracy over similes or metaphors."
        : hasFigurative
          ? "You already included a creative comparison!"
          : "Optional: try a simple simile ('like' or 'as') only if it fits naturally.",
    },
    // Step 11: Cause and Effect (high priority for factual, text-dependent, opinion, argumentative!)
    {
      stageId: "cause_and_effect",
      relevance: hasCauseEffect
        ? "already_present"
        : shouldAvoidOverExpanding
          ? "optional"
          : "recommended",
      reason: hasCauseEffect
        ? "Your sentence already explains a cause or result—no need to duplicate Step 4!"
        : factualMode
          ? "Connecting your fact or claim to a clear reason or consequence strengthens your evidence."
          : "Connecting what happened next or what caused this event deepens your idea.",
    },
    // Step 12: Sentence Combining
    {
      stageId: "sentence_combining",
      relevance:
        wordCount >= 22
          ? "not_applicable"
          : hasCombining
            ? "already_present"
            : "recommended",
      reason:
        wordCount >= 22
          ? "Your sentence is already quite detailed—focus on clarity rather than combining more."
          : hasCombining
            ? "You already connected related ideas with a joining word!"
            : "Try joining two related ideas naturally with a conjunction.",
    },
    // Step 13: Sentence Variety
    {
      stageId: "sentence_variety",
      relevance:
        repeatsPriorOpening || !hasVariedOpening
          ? "recommended"
          : "already_present",
      reason: repeatsPriorOpening
        ? "This sentence starts with the same word as an earlier sentence—try a fresh opening!"
        : !hasVariedOpening
          ? "Practice starting with a time, place, or introductory phrase while keeping your meaning."
          : "Nice varied sentence opening!",
    },
    // Step 14: Clarity and Conciseness (prioritized for factual/analytical or long/redundant sentences)
    {
      stageId: "clarity_conciseness",
      relevance:
        wordCount >= 20 ||
        grammarIssues.some(
          (g) => g.category === "run_on" || g.category === "redundant_words",
        ) ||
        (factualMode && wordCount >= 14)
          ? "recommended"
          : "optional",
      reason:
        wordCount >= 20
          ? "Your sentence is getting long—check if trimming repeats or splitting into two sentences makes it sharper!"
          : factualMode
            ? "Check that every word clearly and accurately supports your point without clutter."
            : "Optional: review for repeated words or unnecessary clutter.",
    },
    // Step 15: Independent Proofreading
    {
      stageId: "proofreading",
      relevance: "recommended",
      reason:
        spellingIssues.length > 0 || grammarIssues.length > 0
          ? `Review ${spellingIssues.length} spelling and ${grammarIssues.length} grammar clue(s), then read aloud!`
          : "Read your sentence aloud one final time to check clarity, meaning, and polish.",
    },
  ];

  const doneOrSkipped = new Set<StretchStageId>([
    ...input.completedStages,
    ...input.skippedStages,
  ]);

  // If sentence is getting long, steer toward Clarity (14) then Proofreading (15).
  let recommendedNextStage: StretchStageId | null = null;
  if (shouldAvoidOverExpanding) {
    if (!doneOrSkipped.has("clarity_conciseness")) {
      recommendedNextStage = "clarity_conciseness";
    } else if (!doneOrSkipped.has("proofreading")) {
      recommendedNextStage = "proofreading";
    }
  }

  if (!recommendedNextStage) {
    const recById = new Map(recommendations.map((r) => [r.stageId, r]));
    const priorityOrder = getGenrePriorityOrder(genre);
    for (const candidateId of priorityOrder) {
      const rec = recById.get(candidateId);
      if (rec?.relevance === "recommended" && !doneOrSkipped.has(candidateId)) {
        recommendedNextStage = candidateId;
        break;
      }
    }
  }

  const foundationDone = (
    ["core", "adjective", "prepositional_phrase", "adverb_or_clause"] as const
  ).every((id) => input.completedStages.includes(id));

  const isReadyToFinish =
    foundationDone &&
    (doneOrSkipped.has("proofreading") || recommendedNextStage === null);

  return {
    genre,
    recommendations,
    recommendedNextStage,
    isReadyToFinish,
    shouldAvoidOverExpanding,
    relevantSensoryQuestion,
  };
}
