import { validateSocraticResponse } from "@/lib/guardrails/socraticGuardrail";
import {
  CoachApiResponseSchema,
  type ValidatedCoachApiRequest,
  type ValidatedCoachApiResponse,
} from "@/lib/schemas/coachSchema";
import { detectSpellingIssuesComprehensive } from "@/lib/spelling/comprehensiveSpellChecker";
import {
  buildSocraticSystemInstruction,
  buildSocraticUserPrompt,
} from "@/prompts/socraticCoachPrompt";

export interface LiveCoachProviderResult {
  ok: true;
  response: ValidatedCoachApiResponse;
}

export interface LiveCoachProviderFailure {
  ok: false;
  reason: string;
}

export type LiveCoachOutcome =
  | LiveCoachProviderResult
  | LiveCoachProviderFailure;

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const GEMINI_TIMEOUT_MS = 12_000;

/**
 * Gemini JSON responseSchema mirroring CoachApiResponseSchema so the model
 * outputs strictly structured JSON.
 */
function buildGeminiResponseSchema(includeMicroLesson: boolean) {
  const properties: Record<string, unknown> = {
    status: {
      type: "STRING",
      enum: ["needs_revision", "ready_for_next_stage"],
    },
    praise: {
      type: "STRING",
    },
    coachQuestion: {
      type: "STRING",
    },
    detectedStrengths: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
  };

  const required = ["status", "praise", "coachQuestion", "detectedStrengths"];

  if (includeMicroLesson) {
    properties.microLesson = {
      type: "OBJECT",
      properties: {
        title: { type: "STRING" },
        explanation: { type: "STRING" },
        examples: {
          type: "ARRAY",
          items: { type: "STRING" },
        },
      },
      required: ["title", "explanation", "examples"],
    };
    required.push("microLesson");
  }

  return {
    type: "OBJECT",
    properties,
    required,
  };
}

export function getConfiguredGeminiApiKey(): string | null {
  const candidates = [
    process.env.GOOGLE_GEMINI_API_KEY,
    process.env.GEMINI_API_KEY,
  ];
  for (const candidate of candidates) {
    const raw = candidate?.trim().replace(/^["']|["']$/g, "").trim();
    if (raw && raw !== "your_key_here" && raw.length >= 10) {
      return raw;
    }
  }
  return null;
}

/**
 * Server-side Gemini adapter. Calls the Gemini REST API with strict JSON schema
 * enforcement, validates output via Zod, and applies post-generation Socratic
 * non-leakage guardrails (including spelling-target leak blocking) before
 * anything reaches the UI.
 */
export async function callGeminiSocraticCoach(
  request: ValidatedCoachApiRequest,
  apiKey: string,
): Promise<LiveCoachOutcome> {
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent`;

  const systemInstruction = buildSocraticSystemInstruction(request.gradeLevel);
  const userPrompt = buildSocraticUserPrompt(request);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

  try {
    const [res, serverSpellingIssues] = await Promise.all([
      fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: "user",
              parts: [{ text: userPrompt }],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: "application/json",
            responseSchema: buildGeminiResponseSchema(request.requestHint),
          },
        }),
      }),
      detectSpellingIssuesComprehensive(request.studentSentence).catch(
        () => [],
      ),
    ]);

    if (!res.ok) {
      return {
        ok: false,
        reason: `Gemini API returned HTTP ${res.status}`,
      };
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return { ok: false, reason: "Gemini response did not contain JSON text" };
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      return { ok: false, reason: "Gemini response was not valid JSON" };
    }

    const validated = CoachApiResponseSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        ok: false,
        reason: `Gemini JSON failed schema validation: ${validated.error.message}`,
      };
    }

    const expectedSpellings = serverSpellingIssues.flatMap(
      (issue) => issue.acceptedSpellings,
    );

    const guardrail = validateSocraticResponse(validated.data, {
      studentSentence: request.studentSentence,
      requestHint: request.requestHint,
      expectedSpellings,
    });

    if (!guardrail.safe) {
      return {
        ok: false,
        reason: `Socratic guardrail blocked response: ${guardrail.reasons.join("; ")}`,
      };
    }

    return {
      ok: true,
      response: {
        ...validated.data,
        mode: "live_ai",
      },
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown Gemini network error";
    return { ok: false, reason: message };
  } finally {
    clearTimeout(timeout);
  }
}
