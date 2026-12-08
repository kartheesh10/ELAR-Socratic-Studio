import { NextResponse } from "next/server";
import {
  CoachApiRequestSchema,
  CoachApiResponseSchema,
} from "@/lib/schemas/coachSchema";
import {
  callGeminiSocraticCoach,
  getConfiguredGeminiApiKey,
} from "@/services/coach/geminiCoachProvider";
import { coachingEngine, findAddedWords } from "@/services/coachingEngine";

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsed = CoachApiRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid coaching request payload.",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const reqData = parsed.data;
  const apiKey = getConfiguredGeminiApiKey();

  // Compute added words deterministically so Sentence Evolution highlights stay crisp in both Live AI and Offline modes.
  const addedWords = findAddedWords(
    reqData.previousSentence,
    reqData.studentSentence.trim(),
  );

  if (apiKey) {
    const liveOutcome = await callGeminiSocraticCoach(reqData, apiKey);
    if (liveOutcome.ok) {
      const responsePayload = CoachApiResponseSchema.parse({
        ...liveOutcome.response,
        mode: "live_ai",
        addedWords,
      });
      return NextResponse.json(responsePayload, { status: 200 });
    }
    // Fall through gracefully to offline deterministic coach if live API fails or violates guardrails.
  }

  const fallback = coachingEngine.evaluateToApiResponse(reqData);
  const validatedFallback = CoachApiResponseSchema.parse({
    ...fallback,
    mode: "offline_rules",
    addedWords: fallback.addedWords ?? addedWords,
  });

  return NextResponse.json(validatedFallback, { status: 200 });
}
