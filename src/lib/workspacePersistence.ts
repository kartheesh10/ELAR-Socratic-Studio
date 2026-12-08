import type { GradeBand, NoteItem, WritingGenre } from "@/domain/reading";
import type { WritingStudioState } from "@/domain/writing";
import {
  createEmptyProgressMetrics,
  createInitialActiveStretcher,
  createInitialWritingStudioState,
  DEFAULT_WRITING_PROMPT,
} from "@/services/coachingEngine";

export interface PersistedWorkspaceState {
  gradeBand: GradeBand;
  notes: NoteItem[];
  cornellSummary: string;
  writing: WritingStudioState;
}

export const STORAGE_KEY_PREFIX = "texas-elar-socratic-studio:v1:";

const VALID_GENRES: ReadonlySet<WritingGenre> = new Set<WritingGenre>([
  "narrative",
  "descriptive",
  "informational",
  "opinion",
  "argumentative",
  "text_dependent",
  "creative",
]);

export function createDefaultPersistedState(
  defaultWritingPrompt: string = DEFAULT_WRITING_PROMPT,
  defaultWritingGenre: WritingGenre = "text_dependent",
): PersistedWorkspaceState {
  return {
    gradeBand: "elementary",
    notes: [],
    cornellSummary: "",
    writing: {
      ...createInitialWritingStudioState(defaultWritingPrompt),
      writingGenre: defaultWritingGenre,
    },
  };
}

export const DEFAULT_PERSISTED_STATE: PersistedWorkspaceState =
  createDefaultPersistedState(DEFAULT_WRITING_PROMPT, "text_dependent");

export const DEFAULT_SNAPSHOT = JSON.stringify(DEFAULT_PERSISTED_STATE);

function isValidWritingGenre(value: unknown): value is WritingGenre {
  return typeof value === "string" && VALID_GENRES.has(value as WritingGenre);
}

/**
 * Backward-compatibly parses saved `localStorage` JSON from Milestones 2–5
 * without altering the storage key (`texas-elar-socratic-studio:v1:<passageId>`),
 * initializing new passages with their own suggested writing prompt and genre.
 */
export function parseWorkspaceState(
  raw: string,
  defaultWritingPrompt: string = DEFAULT_WRITING_PROMPT,
  defaultWritingGenre: WritingGenre = "text_dependent",
): PersistedWorkspaceState {
  const fallbackState = createDefaultPersistedState(
    defaultWritingPrompt,
    defaultWritingGenre,
  );

  try {
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspaceState>;
    const gradeBand: GradeBand =
      parsed.gradeBand === "elementary" ||
      parsed.gradeBand === "middle" ||
      parsed.gradeBand === "high"
        ? parsed.gradeBand
        : "elementary";
    const notes = Array.isArray(parsed.notes) ? parsed.notes : [];
    const cornellSummary =
      typeof parsed.cornellSummary === "string" ? parsed.cornellSummary : "";

    const fallbackWriting = fallbackState.writing;
    const parsedWriting = parsed.writing;
    const defaultActive = fallbackWriting.activeStretcher;
    const defaultMetrics =
      defaultActive.progressMetrics ?? createEmptyProgressMetrics();

    const writing: WritingStudioState =
      parsedWriting &&
      typeof parsedWriting.writingPrompt === "string" &&
      parsedWriting.activeStretcher &&
      Array.isArray(parsedWriting.assembledSentences)
        ? {
            writingPrompt: parsedWriting.writingPrompt,
            writingGenre: isValidWritingGenre(parsedWriting.writingGenre)
              ? parsedWriting.writingGenre
              : defaultWritingGenre,
            activeStretcher: {
              ...defaultActive,
              currentStage:
                parsedWriting.activeStretcher.currentStage ?? "core",
              isSentenceComplete: Boolean(
                parsedWriting.activeStretcher.isSentenceComplete,
              ),
              draft:
                typeof parsedWriting.activeStretcher.draft === "string"
                  ? parsedWriting.activeStretcher.draft
                  : "",
              evolution: Array.isArray(parsedWriting.activeStretcher.evolution)
                ? parsedWriting.activeStretcher.evolution
                : [],
              lastFeedback: parsedWriting.activeStretcher.lastFeedback ?? null,
              skippedStages: Array.isArray(
                parsedWriting.activeStretcher.skippedStages,
              )
                ? parsedWriting.activeStretcher.skippedStages
                : [],
              dismissedSpellingWords: Array.isArray(
                parsedWriting.activeStretcher.dismissedSpellingWords,
              )
                ? parsedWriting.activeStretcher.dismissedSpellingWords
                : [],
              spellingTracker:
                parsedWriting.activeStretcher.spellingTracker &&
                typeof parsedWriting.activeStretcher.spellingTracker === "object"
                  ? parsedWriting.activeStretcher.spellingTracker
                  : {},
              progressMetrics: parsedWriting.activeStretcher.progressMetrics
                ? {
                    ...defaultMetrics,
                    ...parsedWriting.activeStretcher.progressMetrics,
                  }
                : defaultMetrics,
              extendedWorkshopActive: Boolean(
                parsedWriting.activeStretcher.extendedWorkshopActive,
              ),
              showingSummary: Boolean(
                parsedWriting.activeStretcher.showingSummary,
              ),
            },
            assembledSentences: parsedWriting.assembledSentences,
          }
        : fallbackWriting;

    return { gradeBand, notes, cornellSummary, writing };
  } catch {
    return fallbackState;
  }
}

/**
 * Cleanly restarts ONLY the active sentence session (including after an
 * unsuccessful Stage 1 attempt) while preserving reading notes, Cornell summary,
 * grade band, writing prompt, writing genre, and all previously assembled sentences.
 */
export function resetActiveSentenceOnly(
  prev: PersistedWorkspaceState,
): PersistedWorkspaceState {
  return {
    ...prev,
    writing: {
      ...prev.writing,
      activeStretcher: createInitialActiveStretcher(),
    },
  };
}
