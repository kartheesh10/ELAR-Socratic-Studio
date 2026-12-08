import type {
  GradeBand,
  NoteCategory,
  NoteItem,
  WritingGenre,
} from "@/domain/reading";

export type { WritingGenre };

export type FoundationStageId =
  | "core"
  | "adjective"
  | "prepositional_phrase"
  | "adverb_or_clause";

export type ExtendedStageId =
  | "strong_verbs"
  | "specific_nouns"
  | "sensory_details"
  | "emotions"
  | "show_dont_tell"
  | "figurative_language"
  | "cause_and_effect"
  | "sentence_combining"
  | "sentence_variety"
  | "clarity_conciseness"
  | "proofreading";

export type StretchStageId = FoundationStageId | ExtendedStageId;

export type StageGroup = "foundation" | "craft" | "expression" | "mastery";

export type CoachMode = "live_ai" | "offline_rules";

export interface StretchStageConfig {
  id: StretchStageId;
  stepNumber: number;
  group: StageGroup;
  isOptional: boolean;
  title: string;
  shortTitle: string;
  focusQuestion: string;
  teksFocus: string;
  goalSummary: string;
  inputPlaceholder: string;
}

export interface MicroLessonExample {
  before: string;
  after: string;
  highlightedPart: string;
  explanation: string;
}

export interface MicroLesson {
  stageId: StretchStageId;
  title: string;
  grammarTarget: string;
  definition: string;
  tip: string;
  examples: readonly [MicroLessonExample, MicroLessonExample];
  tryItQuestion: string;
}

/**
 * Compact micro-lesson format returned by `/api/coach` (live AI or offline fallback).
 */
export interface ApiMicroLesson {
  title: string;
  explanation: string;
  examples: string[];
}

export interface ValidationChecklistItem {
  id: string;
  label: string;
  passed: boolean;
}

/**
 * Answer-free client payload returned on initial spelling detection.
 * Deliberately omits expected spellings and explicit rules so no answer can
 * ever leak in network payloads, DOM, or initial UI state.
 */
export interface ClientSpellingIssue {
  id: string;
  word: string;
  normalizedKey: string;
  startOffset: number;
  endOffset: number;
  confidence: "high" | "uncertain";
}

export interface SpellingIssue extends ClientSpellingIssue {
  /** Known expected target(s) kept private inside engine for validation & progressive hints—never shown immediately! */
  acceptedSpellings: string[];
  syllableHint: string;
  rootHint: string;
  patternHint: string;
  ruleExample: string;
  explicitRule: string;
}

export type GrammarIssueCategory =
  | "subject_verb_agreement"
  | "verb_tense"
  | "tense_consistency"
  | "singular_plural"
  | "articles"
  | "pronouns"
  | "capitalization"
  | "punctuation"
  | "apostrophes"
  | "homophones"
  | "fragment"
  | "run_on"
  | "word_order"
  | "double_negative"
  | "redundant_words";

export interface GrammarIssue {
  id: string;
  category: GrammarIssueCategory;
  ruleLabel: string;
  matchedText: string;
  startOffset: number;
  endOffset: number;
  guidingQuestion: string;
}

export interface StyleSuggestion {
  id: string;
  stageId: StretchStageId;
  label: string;
  matchedText: string;
  startOffset: number;
  endOffset: number;
  guidingQuestion: string;
}

export interface SpellingAttemptRecord {
  word: string;
  attempts: number;
  hintsUsed: number;
  solved: boolean;
  solvedSpelling?: string;
  solvedIndependently: boolean;
  manuallyFixedInSentence: boolean;
  dismissed: boolean;
}

export type AdaptiveStageRelevance =
  | "recommended"
  | "optional"
  | "already_present"
  | "not_applicable";

export interface StageRecommendation {
  stageId: StretchStageId;
  relevance: AdaptiveStageRelevance;
  reason: string;
  /** Optional stage-specific contextual prompt (e.g., relevant sense for Step 7). */
  tailoredPrompt?: string;
}

export interface SentenceProgressMetrics {
  /** Backward-compatible baseline field; equals acceptedCoreSentence once Stage 1 passes. */
  originalSentence: string;
  /** Very first submitted Stage 1 attempt (kept strictly for learning history even if revised). */
  firstSubmittedDraft?: string;
  /** Accepted Stage 1 core sentence used as baseline for expansion comparisons & summary. */
  acceptedCoreSentence?: string;
  finalSentence: string;
  completedDimensions: StretchStageId[];
  skippedDimensions: StretchStageId[];
  spellingMistakesDetected: string[];
  spellingCorrectedIndependently: string[];
  spellingCorrectedWithHints: string[];
  grammarMistakesDetected: string[];
  grammarCorrectedIndependently: string[];
  grammarCorrectedWithHints: string[];
  vocabularyImprovements: string[];
  correctionAttempts: number;
  hintsRequested: number;
}

export interface CapturedNoteSummary {
  category: NoteCategory;
  text: string;
  studentNote?: string;
}

export interface CoachApiRequest {
  prompt: string;
  currentStage: StretchStageId;
  studentSentence: string;
  previousSentence: string | null;
  capturedNotes: CapturedNoteSummary[];
  gradeLevel: GradeBand;
  requestHint: boolean;
  writingGenre?: WritingGenre;
  sentenceNumber?: number;
  completedStages?: StretchStageId[];
  skippedStages?: StretchStageId[];
  spellingIssues?: Array<{ word: string; confidence: "high" | "uncertain" }>;
  grammarIssues?: Array<{
    category: GrammarIssueCategory;
    ruleLabel: string;
    matchedText: string;
  }>;
}

/**
 * Validated JSON contract returned by `POST /api/coach`.
 */
export interface CoachApiResponse {
  status: "needs_revision" | "ready_for_next_stage";
  praise: string;
  coachQuestion: string;
  microLesson?: ApiMicroLesson;
  detectedStrengths: string[];
  mode?: CoachMode;
  checklist?: ValidationChecklistItem[];
  addedWords?: string[];
}

export interface CoachEvaluationRequest {
  stage: StretchStageId;
  currentDraft: string;
  previousStageSentence: string | null;
  sentenceNumber: number;
  writingPrompt: string;
  gradeBand: GradeBand;
  writingGenre?: WritingGenre;
  referenceNotes?: readonly NoteItem[];
  completedStages?: readonly StretchStageId[];
  dismissedSpellingWords?: readonly string[];
  priorParagraphSentences?: readonly string[];
}

/**
 * Structured coaching state persisted inside the Writing Studio UI.
 */
export interface CoachEvaluationResponse {
  status: "needs_revision" | "stage_complete";
  praise: string;
  whatImproved: string | null;
  addedWords: string[];
  guidingQuestion: string;
  checklist: ValidationChecklistItem[];
  nextStage: StretchStageId | "complete";
  detectedStrengths?: string[];
  coachMode?: CoachMode;
  apiMicroLesson?: ApiMicroLesson;
}

export interface SentenceEvolutionEntry {
  stage: StretchStageId;
  stepNumber: number;
  label: string;
  sentence: string;
  addedWords: string[];
}

export interface AssembledSentence {
  id: string;
  sentence: string;
  evolution: SentenceEvolutionEntry[];
  createdAt: number;
  /** Extended progress metrics preserved alongside each completed sentence (backward-compatible). */
  metrics?: SentenceProgressMetrics;
}

export interface ActiveStretcherState {
  currentStage: StretchStageId;
  isSentenceComplete: boolean;
  draft: string;
  evolution: SentenceEvolutionEntry[];
  lastFeedback: CoachEvaluationResponse | null;
  skippedStages?: StretchStageId[];
  dismissedSpellingWords?: string[];
  spellingTracker?: Record<string, SpellingAttemptRecord>;
  progressMetrics?: SentenceProgressMetrics;
  /** Tracks whether the student has opened the extended Steps 5–15 workshop after Step 4. */
  extendedWorkshopActive?: boolean;
  /** Tracks whether the student is viewing the Completion Summary before locking into the paragraph bank. */
  showingSummary?: boolean;
}

export interface WritingStudioState {
  writingPrompt: string;
  writingGenre?: WritingGenre;
  activeStretcher: ActiveStretcherState;
  assembledSentences: AssembledSentence[];
}
