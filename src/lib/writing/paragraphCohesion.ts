import type { NoteItem } from "@/domain/reading";
import type { AssembledSentence } from "@/domain/writing";
import { countWords } from "@/services/coachingEngine";

export type ParagraphCohesionFocus =
  | "repeated_opening"
  | "transition_flow"
  | "notes_connection"
  | "strong_flow";

export interface ParagraphCohesionInput {
  assembledSentences: readonly AssembledSentence[];
  activeDraft: string;
  capturedNotes?: readonly NoteItem[];
  isSentenceComplete?: boolean;
}

export interface RepeatedOpeningMatch {
  repeatedPhrase: string;
  earlierSentenceNumber: number;
  laterLabel: string;
}

export interface ParagraphCohesionResult {
  shouldShow: boolean;
  focus: ParagraphCohesionFocus;
  badgeLabel: string;
  observation: string;
  guidingQuestion: string;
  repeatedOpening: RepeatedOpeningMatch | null;
  lockedSentenceCount: number;
  lockedWordCount: number;
  hasActiveDraft: boolean;
  liveSentenceCount: number;
  liveWordCount: number;
}

const TRANSITION_MARKERS_REGEX =
  /^(?:also|however|in\s+addition|furthermore|moreover|meanwhile|for\s+example|for\s+instance|as\s+a\s+result|therefore|consequently|because|although|even\s+though|while|next|then|finally|later|before|after|first|second|third|another|instead|still|yet|similarly|on\s+the\s+other\s+hand|long\s+before|during|over\s+time|in\s+contrast|besides|since|when)\b/i;

const INLINE_TRANSITION_REGEX =
  /\b(?:also|however|for\s+example|for\s+instance|as\s+a\s+result|therefore|in\s+addition|meanwhile|instead|similarly|consequently)\b/i;

const STOP_WORDS = new Set<string>([
  "the", "and", "for", "that", "with", "from", "this", "they", "their", "them",
  "were", "would", "could", "should", "have", "been", "into", "about", "there",
  "where", "when", "what", "which", "while", "also", "very", "just", "than",
  "then", "some", "many", "more", "most", "other", "over", "after", "before",
  "never", "already", "made", "make", "long", "because", "across", "along",
]);

function extractTokens(sentence: string): string[] {
  return sentence.trim().match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) ?? [];
}

/**
 * Checks whether two adjacent sentences repeat the same opening word (or two-word opener).
 */
export function detectRepeatedOpening(
  earlierSentence: string,
  laterSentence: string,
  earlierSentenceNumber: number,
  laterLabel: string,
): RepeatedOpeningMatch | null {
  const earlierTokens = extractTokens(earlierSentence);
  const laterTokens = extractTokens(laterSentence);

  // Wait until the student has typed at least 3 words before flagging an opening repeat
  if (earlierTokens.length < 2 || laterTokens.length < 3) {
    return null;
  }

  const e0 = earlierTokens[0].toLowerCase();
  const l0 = laterTokens[0].toLowerCase();
  if (e0 !== l0) {
    return null;
  }

  const e1 = earlierTokens[1].toLowerCase();
  const l1 = laterTokens[1].toLowerCase();
  const repeatedPhrase =
    e1 === l1
      ? `${laterTokens[0]} ${laterTokens[1]}`
      : laterTokens[0];

  return {
    repeatedPhrase,
    earlierSentenceNumber,
    laterLabel,
  };
}

/**
 * Checks whether a sentence uses a clear transition word or bridging opener.
 */
export function hasTransitionMarker(sentence: string): boolean {
  const trimmed = sentence.trim();
  if (!trimmed) return false;
  return (
    TRANSITION_MARKERS_REGEX.test(trimmed) ||
    INLINE_TRANSITION_REGEX.test(trimmed)
  );
}

/**
 * Checks whether any captured reading note keywords appear in the combined paragraph.
 */
function hasUnusedCapturedNotes(
  combinedText: string,
  notes: readonly NoteItem[] | undefined,
): boolean {
  if (!notes || notes.length === 0) return false;
  const paragraphWords = new Set(
    extractTokens(combinedText)
      .map((w) => w.toLowerCase())
      .filter((w) => w.length >= 4 && !STOP_WORDS.has(w)),
  );

  const evidenceOrMainNotes = notes.filter(
    (n) => n.category === "supporting_evidence" || n.category === "main_idea",
  );
  const pool = evidenceOrMainNotes.length > 0 ? evidenceOrMainNotes : notes;

  return pool.some((note) => {
    const noteKeywords = Array.from(
      new Set(
        extractTokens(`${note.text} ${note.studentNote}`)
          .map((w) => w.toLowerCase())
          .filter((w) => w.length >= 5 && !STOP_WORDS.has(w) && w !== "texas"),
      ),
    );
    if (noteKeywords.length === 0) return false;
    const overlap = noteKeywords.filter((kw) => paragraphWords.has(kw)).length;
    const needed = noteKeywords.length >= 3 ? 2 : 1;
    return overlap < needed;
  });
}

/**
 * Produces a single, optional, non-blocking Socratic paragraph-flow check-in
 * whenever 2+ sentences exist OR when drafting Sentence #2+ after at least 1
 * locked sentence. Never auto-rewrites or supplies wording.
 */
export function analyzeParagraphCohesion(
  input: ParagraphCohesionInput,
): ParagraphCohesionResult {
  const lockedTexts = input.assembledSentences.map((s) => s.sentence.trim()).filter(Boolean);
  const lockedSentenceCount = lockedTexts.length;
  const lockedCombined = lockedTexts.join(" ");
  const lockedWordCount = countWords(lockedCombined);

  const trimmedDraft = input.isSentenceComplete ? "" : input.activeDraft.trim();
  const hasActiveDraft = trimmedDraft.length > 0;
  const liveSentenceCount = lockedSentenceCount + (hasActiveDraft ? 1 : 0);
  const liveCombined = hasActiveDraft
    ? `${lockedCombined} ${trimmedDraft}`.trim()
    : lockedCombined;
  const liveWordCount = countWords(liveCombined);

  const shouldShow = lockedSentenceCount >= 1;

  if (!shouldShow) {
    return {
      shouldShow: false,
      focus: "strong_flow",
      badgeLabel: "Paragraph Flow",
      observation: "",
      guidingQuestion: "",
      repeatedOpening: null,
      lockedSentenceCount,
      lockedWordCount,
      hasActiveDraft,
      liveSentenceCount,
      liveWordCount,
    };
  }

  const nextSentenceNumber = lockedSentenceCount + 1;

  // 1. Check repeated opening between last locked sentence and active draft (or adjacent locked sentences)
  let repeatedOpening: RepeatedOpeningMatch | null = null;
  if (hasActiveDraft) {
    repeatedOpening = detectRepeatedOpening(
      lockedTexts[lockedSentenceCount - 1],
      trimmedDraft,
      lockedSentenceCount,
      `Sentence #${nextSentenceNumber}`,
    );
  }
  if (!repeatedOpening && lockedSentenceCount >= 2) {
    for (let i = lockedSentenceCount - 1; i >= 1; i -= 1) {
      const hit = detectRepeatedOpening(
        lockedTexts[i - 1],
        lockedTexts[i],
        i,
        `Sentence #${i + 1}`,
      );
      if (hit) {
        repeatedOpening = hit;
        break;
      }
    }
  }

  if (repeatedOpening) {
    return {
      shouldShow: true,
      focus: "repeated_opening",
      badgeLabel: "Opening Variety",
      observation: `Sentence #${repeatedOpening.earlierSentenceNumber} and ${repeatedOpening.laterLabel} both start with “${repeatedOpening.repeatedPhrase}”.`,
      guidingQuestion:
        "How could you start this sentence with a fresh opening word or phrase so your paragraph sounds smooth when read aloud?",
      repeatedOpening,
      lockedSentenceCount,
      lockedWordCount,
      hasActiveDraft,
      liveSentenceCount,
      liveWordCount,
    };
  }

  // 2. Check transition / bridging flow when active draft has 4+ words or 2+ locked sentences exist
  const draftWordCount = countWords(trimmedDraft);
  if (hasActiveDraft && draftWordCount >= 4 && !hasTransitionMarker(trimmedDraft)) {
    return {
      shouldShow: true,
      focus: "transition_flow",
      badgeLabel: "Transition Bridge",
      observation: `Sentence #${nextSentenceNumber} sits right next to Sentence #${lockedSentenceCount}.`,
      guidingQuestion:
        "Could a transition word or connecting phrase at the start help your reader feel how this idea builds on the sentence right before it?",
      repeatedOpening: null,
      lockedSentenceCount,
      lockedWordCount,
      hasActiveDraft,
      liveSentenceCount,
      liveWordCount,
    };
  }

  if (
    !hasActiveDraft &&
    lockedSentenceCount >= 2 &&
    !hasTransitionMarker(lockedTexts[lockedSentenceCount - 1])
  ) {
    return {
      shouldShow: true,
      focus: "transition_flow",
      badgeLabel: "Transition Bridge",
      observation: `You now have ${lockedSentenceCount} sentences locked together in your paragraph.`,
      guidingQuestion:
        "When you read your locked sentences back-to-back, would a transition word help connect the ideas even more smoothly?",
      repeatedOpening: null,
      lockedSentenceCount,
      lockedWordCount,
      hasActiveDraft,
      liveSentenceCount,
      liveWordCount,
    };
  }

  // 3. Check connection back to captured reading notes when available
  if (hasUnusedCapturedNotes(liveCombined, input.capturedNotes)) {
    const noteCount = input.capturedNotes?.length ?? 0;
    return {
      shouldShow: true,
      focus: "notes_connection",
      badgeLabel: "Evidence Link",
      observation: `You have ${noteCount} captured reading ${noteCount === 1 ? "note" : "notes"} in your reference strip above.`,
      guidingQuestion: `Which detail from your captured reading notes could connect Sentence #${nextSentenceNumber} back to the passage?`,
      repeatedOpening: null,
      lockedSentenceCount,
      lockedWordCount,
      hasActiveDraft,
      liveSentenceCount,
      liveWordCount,
    };
  }

  // 4. Encouraging read-aloud check-in when openings & transitions look strong
  return {
    shouldShow: true,
    focus: "strong_flow",
    badgeLabel: "Paragraph Flow",
    observation: hasActiveDraft
      ? `Your paragraph now spans ${liveSentenceCount} sentences (${liveWordCount} words including your draft).`
      : `Sentence #${lockedSentenceCount} is locked in—ready to build Sentence #${nextSentenceNumber}!`,
    guidingQuestion: hasActiveDraft
      ? "When you whisper-read your whole paragraph from the first word to your new draft, does every idea flow smoothly together?"
      : `How will Sentence #${nextSentenceNumber} build on or back up what you already wrote in Sentence #${lockedSentenceCount}?`,
    repeatedOpening: null,
    lockedSentenceCount,
    lockedWordCount,
    hasActiveDraft,
    liveSentenceCount,
    liveWordCount,
  };
}
