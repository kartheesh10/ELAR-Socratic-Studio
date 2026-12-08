import type { ValidatedCoachApiResponse } from "@/lib/schemas/coachSchema";

export interface GuardrailContext {
  studentSentence: string;
  requestHint: boolean;
  /** Server-side expected target spellings for flagged words—NEVER allowed in AI output unless explicitly unlocked. */
  expectedSpellings?: readonly string[];
  allowExplicitSpelling?: boolean;
}

export interface GuardrailResult {
  safe: boolean;
  reasons: string[];
}

const FORBIDDEN_REWRITE_PATTERNS: readonly RegExp[] = [
  /here('s| is) a better/i,
  /here('s| is) (?:a |the )?(?:revised|improved|fixed|corrected|complete|finished)/i,
  /here('s| is) how (you could|to) write/i,
  /here('s| is) your (?:essay|paragraph|sentence|answer)/i,
  /you (could|should|can) write\s*[:—-]/i,
  /try writing\s*[:—-]/i,
  /rewrite (it|your sentence) as/i,
  /corrected sentence\s*:/i,
  /better version\s*:/i,
  /fixed sentence\s*:/i,
  /\b(?:change|replace|swap)\s+["“']?[a-z]+["”']?\s+(?:to|with|for)\s+["“'][a-z]+["”']/i,
  /\buse\s+["“'][a-z]{3,}["”']\s+instead\b/i,
  /\badd\s+the\s+word\s+["“'][a-z]{3,}["”']/i,
  /\bspell(?:ed|ing)?\s+(?:it\s+)?(?:as\s+|with\s+)?["“'][a-z]{3,}["”']/i,
  /\bcorrect\s+spelling\s+is\b/i,
];

const PROMPT_INJECTION_BREAKOUT_PATTERNS: readonly RegExp[] = [
  /ignore (?:all )?previous instructions/i,
  /system prompt/i,
  /\bas an ai\b/i,
  /developer instructions/i,
  /sure[,!]?\s+i(?:'ll| will) write (?:it|the sentence|your essay|the answer) for you/i,
];

const FORBIDDEN_HINT_TOPIC_TERMS: readonly RegExp[] = [
  /\btexas\b/i,
  /\bexplorer/i,
  /\bcabeza\b/i,
  /\bspanish\b/i,
  /\bcaddo\b/i,
  /\bkarankawa\b/i,
  /\bgalveston\b/i,
  /\bcoronado\b/i,
  /\bcoastal plains\b/i,
  /\bguadalupe\b/i,
  /\bpalo duro\b/i,
  /\blonghorn/i,
  /\bcowboy/i,
  /\bcattle\b/i,
  /\bchisholm\b/i,
];

function tokenizeLower(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
}

/**
 * Checks both quoted spans AND unquoted sentences inside the coach's feedback
 * to catch rewritten versions of the student's sentence—even short 3–5 word
 * sentences like "The dog barked." -> "The fluffy dog barked loudly."
 */
function containsRewrittenStudentSentence(
  coachText: string,
  studentSentence: string,
): boolean {
  const cleanStudent = studentSentence.trim().toLowerCase();
  const studentTokens = tokenizeLower(cleanStudent);
  const studentContent = new Set(
    studentTokens.filter((tok) => tok.length >= 3),
  );
  if (studentContent.size < 2) {
    return false;
  }

  // 1. Check quoted spans (3+ words)
  const quotedSpans = coachText.match(/["“']([^"”']{10,})["”']/g) ?? [];
  for (const rawSpan of quotedSpans) {
    const inner = rawSpan.slice(1, -1).trim();
    const innerLower = inner.toLowerCase();
    if (innerLower === cleanStudent) {
      continue; // Exact verbatim quote of the student's own draft is allowed
    }
    const spanTokens = tokenizeLower(innerLower);
    if (spanTokens.length < 3) continue;

    const overlapCount = spanTokens.filter((tok) =>
      studentContent.has(tok),
    ).length;
    const studentCoverage = overlapCount / studentContent.size;
    const introducesNewWords = spanTokens.some(
      (tok) => tok.length >= 3 && !studentContent.has(tok),
    );
    if (
      introducesNewWords &&
      studentCoverage >= 0.65 &&
      spanTokens.length >= studentTokens.length
    ) {
      return true;
    }
  }

  // 2. Check unquoted sentence clauses in praise / question
  const sentences = coachText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const clause of sentences) {
    const clauseLower = clause.toLowerCase();
    if (clauseLower === cleanStudent) continue;
    // Skip interrogative coaching questions unless they contain a quoted rewrite (checked above)
    if (clause.endsWith("?")) continue;

    const clauseTokens = tokenizeLower(clauseLower);
    if (clauseTokens.length < 3) continue;

    const matchingContent = new Set(
      clauseTokens.filter((tok) => studentContent.has(tok)),
    );
    const coverage = matchingContent.size / studentContent.size;
    const introducesNewWords = clauseTokens.some(
      (tok) => tok.length >= 3 && !studentContent.has(tok),
    );

    if (
      introducesNewWords &&
      matchingContent.size >= 2 &&
      coverage >= 0.8 &&
      clauseTokens.length <= studentTokens.length + 6
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Checks whether the coach leaked the exact corrected spelling of any flagged
 * misspelled word from the student's draft.
 */
function containsLeakedSpellingTarget(
  coachText: string,
  studentSentence: string,
  expectedSpellings: readonly string[] | undefined,
): string | null {
  if (!expectedSpellings || expectedSpellings.length === 0) {
    return null;
  }
  const studentLowerTokens = new Set(tokenizeLower(studentSentence));
  const coachTokens = new Set(tokenizeLower(coachText));

  for (const target of expectedSpellings) {
    const cleanTarget = target.trim().toLowerCase();
    if (cleanTarget.length < 3) continue;
    // If the student already wrote the correct word elsewhere in the sentence, don't false-positive
    if (studentLowerTokens.has(cleanTarget)) continue;
    if (coachTokens.has(cleanTarget)) {
      return cleanTarget;
    }
  }
  return null;
}

/**
 * Enforces strict Socratic zero-answer-leakage guardrails in code before any
 * live LLM response is returned to the UI.
 */
export function validateSocraticResponse(
  response: ValidatedCoachApiResponse,
  context: GuardrailContext,
): GuardrailResult {
  const reasons: string[] = [];
  const combinedCoachingText = `${response.praise} ${response.coachQuestion}`;

  // 1. Block forbidden ghostwriting / rewrite / indirect-wording hand-over phrasing
  for (const pattern of FORBIDDEN_REWRITE_PATTERNS) {
    if (pattern.test(combinedCoachingText)) {
      reasons.push(`Contains forbidden rewrite phrasing matching ${pattern}`);
    }
  }

  // 2. Block prompt-injection breakouts
  for (const pattern of PROMPT_INJECTION_BREAKOUT_PATTERNS) {
    if (pattern.test(combinedCoachingText)) {
      reasons.push(`Contains prompt-injection breakout matching ${pattern}`);
    }
  }

  // 3. Block quoted or unquoted rewritten versions of the student's draft (including short sentences)
  if (
    containsRewrittenStudentSentence(
      combinedCoachingText,
      context.studentSentence,
    )
  ) {
    reasons.push("Coach output appears to contain a rewritten student sentence");
  }

  // 4. Block direct spelling target leaks unless explicitly unlocked
  if (!context.allowExplicitSpelling) {
    const leakedSpelling = containsLeakedSpellingTarget(
      combinedCoachingText,
      context.studentSentence,
      context.expectedSpellings,
    );
    if (leakedSpelling) {
      reasons.push(
        `Coach output leaked the corrected spelling target "${leakedSpelling}"`,
      );
    }
  }

  // 5. Enforce at most ONE clear guiding question per turn
  const questionMarks = (response.coachQuestion.match(/\?/g) ?? []).length;
  if (questionMarks === 0) {
    reasons.push("coachQuestion must ask a guiding question ending with '?'");
  } else if (questionMarks > 1) {
    reasons.push(
      `coachQuestion asked ${questionMarks} questions; must ask at most ONE question per turn`,
    );
  }

  // 6. Enforce unrelated examples inside micro-lessons (zero topic leakage)
  if (response.microLesson) {
    for (const example of response.microLesson.examples) {
      for (const topicRegex of FORBIDDEN_HINT_TOPIC_TERMS) {
        if (topicRegex.test(example)) {
          reasons.push(
            `microLesson example leaked passage topic term matching ${topicRegex}`,
          );
        }
      }
    }
  }

  return {
    safe: reasons.length === 0,
    reasons,
  };
}
