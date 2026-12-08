import { z } from "zod";
import type { StretchStageId } from "@/domain/writing";

export const ALL_STRETCH_STAGE_IDS = [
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
] as const;

export const StretchStageIdSchema = z.enum(ALL_STRETCH_STAGE_IDS);

export const GradeBandSchema = z.enum(["elementary", "middle", "high"]);

export const WritingGenreSchema = z.enum([
  "narrative",
  "descriptive",
  "informational",
  "opinion",
  "argumentative",
  "text_dependent",
  "creative",
]);

export const CapturedNoteSummarySchema = z.object({
  category: z.enum(["main_idea", "supporting_evidence", "question"]),
  text: z.string().max(600),
  studentNote: z.string().max(600).optional(),
});

const NUMBER_TO_STAGE: Record<number, StretchStageId> = {
  1: "core",
  2: "adjective",
  3: "prepositional_phrase",
  4: "adverb_or_clause",
  5: "strong_verbs",
  6: "specific_nouns",
  7: "sensory_details",
  8: "emotions",
  9: "show_dont_tell",
  10: "figurative_language",
  11: "cause_and_effect",
  12: "sentence_combining",
  13: "sentence_variety",
  14: "clarity_conciseness",
  15: "proofreading",
};

/**
 * Normalizes flexible stage inputs (1..15 or canonical stage ID strings) into a
 * canonical StretchStageId while rejecting unrecognized values.
 */
const FlexibleStageSchema = z
  .union([
    StretchStageIdSchema,
    z.number().int().min(1).max(15),
  ])
  .transform((val): StretchStageId => {
    if (typeof val === "number") {
      return NUMBER_TO_STAGE[val] ?? "core";
    }
    return val;
  });

const FlexibleGradeLevelSchema = z
  .union([GradeBandSchema, z.string().trim().min(1).max(40)])
  .optional()
  .default("elementary")
  .transform((val): "elementary" | "middle" | "high" => {
    const lower = val.toLowerCase();
    if (lower === "middle" || lower.includes("middle") || lower.includes("7")) {
      return "middle";
    }
    if (lower === "high" || lower.includes("high") || lower.includes("10")) {
      return "high";
    }
    return "elementary";
  });

export const CoachApiRequestSchema = z.object({
  prompt: z.string().trim().min(1).max(600),
  currentStage: FlexibleStageSchema.default("core"),
  studentSentence: z.string().max(1500).default(""),
  previousSentence: z.string().max(1500).nullable().optional().default(null),
  capturedNotes: z
    .array(CapturedNoteSummarySchema)
    .max(30)
    .optional()
    .default([]),
  gradeLevel: FlexibleGradeLevelSchema,
  writingGenre: WritingGenreSchema.optional().default("text_dependent"),
  requestHint: z.boolean().optional().default(false),
  sentenceNumber: z.number().int().min(1).max(20).optional().default(1),
  completedStages: z.array(StretchStageIdSchema).max(15).optional().default([]),
  skippedStages: z.array(StretchStageIdSchema).max(15).optional().default([]),
  spellingIssues: z
    .array(
      z.object({
        word: z.string().max(80),
        confidence: z.enum(["high", "uncertain"]),
      }),
    )
    .max(20)
    .optional()
    .default([]),
  grammarIssues: z
    .array(
      z.object({
        category: z.enum([
          "subject_verb_agreement",
          "verb_tense",
          "tense_consistency",
          "singular_plural",
          "articles",
          "pronouns",
          "capitalization",
          "punctuation",
          "apostrophes",
          "homophones",
          "fragment",
          "run_on",
          "word_order",
          "double_negative",
          "redundant_words",
        ]),
        ruleLabel: z.string().max(80),
        matchedText: z.string().max(240),
      }),
    )
    .max(20)
    .optional()
    .default([]),
});

export const ApiMicroLessonSchema = z.object({
  title: z.string().trim().min(1).max(160),
  explanation: z.string().trim().min(1).max(600),
  examples: z.array(z.string().trim().min(1).max(240)).min(2).max(3),
});

export const ValidationChecklistItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  passed: z.boolean(),
});

export const CoachApiResponseSchema = z.object({
  status: z.enum(["needs_revision", "ready_for_next_stage"]),
  praise: z.string().trim().min(1).max(320),
  coachQuestion: z.string().trim().min(1).max(360),
  microLesson: ApiMicroLessonSchema.optional(),
  detectedStrengths: z.array(z.string().trim().min(1).max(160)).max(6),
  mode: z.enum(["live_ai", "offline_rules"]).optional(),
  checklist: z.array(ValidationChecklistItemSchema).optional(),
  addedWords: z.array(z.string()).optional(),
});

export type ValidatedCoachApiRequest = z.infer<typeof CoachApiRequestSchema>;
export type ValidatedCoachApiResponse = z.infer<typeof CoachApiResponseSchema>;
