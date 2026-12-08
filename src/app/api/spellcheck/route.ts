import { NextResponse } from "next/server";
import { z } from "zod";
import {
  detectClientSpellingIssues,
  validateSpellingWordComprehensive,
} from "@/lib/spelling/comprehensiveSpellChecker";

const SpellCheckRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("detect"),
    sentence: z.string().max(1500),
    dismissedWords: z.array(z.string().max(80)).max(100).optional().default([]),
    customWords: z.array(z.string().max(80)).max(100).optional().default([]),
  }),
  z.object({
    action: z.literal("validate"),
    word: z.string().trim().min(1).max(80),
    studentAttempt: z.string().trim().min(1).max(80),
    attemptNumber: z.number().int().min(1).max(20),
    customWords: z.array(z.string().max(80)).max(100).optional().default([]),
  }),
]);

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

  const parsed = SpellCheckRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid spellcheck request payload.",
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const payload = parsed.data;
  if (payload.action === "detect") {
    const issues = await detectClientSpellingIssues(
      payload.sentence,
      payload.dismissedWords,
      payload.customWords,
    );
    return NextResponse.json({ issues }, { status: 200 });
  }

  const result = await validateSpellingWordComprehensive(
    payload.word,
    payload.studentAttempt,
    payload.attemptNumber,
    payload.customWords,
  );
  return NextResponse.json({ result }, { status: 200 });
}
