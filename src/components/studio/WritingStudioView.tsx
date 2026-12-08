"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Compass,
  Cpu,
  FastForward,
  Lightbulb,
  Loader2,
  PenLine,
  PlusCircle,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import type { GradeBand, NoteItem } from "@/domain/reading";
import type {
  ActiveStretcherState,
  ApiMicroLesson,
  AssembledSentence,
  ClientSpellingIssue,
  CoachEvaluationResponse,
  CoachMode,
  GrammarIssue,
  SentenceEvolutionEntry,
  SentenceProgressMetrics,
  StretchStageId,
  StyleSuggestion,
  WritingGenre,
  WritingStudioState,
} from "@/domain/writing";
import {
  detectGrammarIssues,
  detectStyleSuggestions,
} from "@/lib/grammar/grammarEngine";
import {
  detectSpellingIssues,
  requestSpellCheckDetect,
  toClientSpellingIssue,
  type SpellingValidationResult,
} from "@/lib/spelling/spellingEngine";
import {
  analyzeAdaptiveSteps,
  WRITING_GENRE_OPTIONS,
} from "@/lib/writing/adaptiveStepSelector";
import { analyzeParagraphCohesion } from "@/lib/writing/paragraphCohesion";
import {
  coachingEngine,
  countWords,
  createEmptyProgressMetrics,
  createInitialActiveStretcher,
  findAddedWords,
  getNextStretchStage,
  requestSocraticCoaching,
} from "@/services/coachingEngine";
import { AnnotatedSentencePreview } from "./AnnotatedSentencePreview";
import { CompletionSummaryCard } from "./CompletionSummaryCard";
import { LiveParagraphPreviewCard } from "./LiveParagraphPreviewCard";
import { MicroLessonCard } from "./MicroLessonCard";
import { ParagraphAssemblyBank } from "./ParagraphAssemblyBank";
import { ReferenceNotesStrip } from "./ReferenceNotesStrip";
import { SentenceEvolutionTracker } from "./SentenceEvolutionTracker";
import { SpellingCoachPanel } from "./SpellingCoachPanel";

interface WritingStudioViewProps {
  notes: readonly NoteItem[];
  gradeBand: GradeBand;
  writingState: WritingStudioState;
  onUpdateWritingState: (
    updater: (prev: WritingStudioState) => WritingStudioState,
  ) => void;
  onReturnToReading: () => void;
}

function addUnique(list: readonly string[], item: string): string[] {
  return list.includes(item) ? [...list] : [...list, item];
}

export function WritingStudioView({
  notes,
  gradeBand,
  writingState,
  onUpdateWritingState,
  onReturnToReading,
}: WritingStudioViewProps) {
  const { activeStretcher, assembledSentences, writingPrompt } = writingState;
  const writingGenre: WritingGenre =
    writingState.writingGenre ?? "text_dependent";

  const [showMicroLesson, setShowMicroLesson] = useState(false);
  const [liveMicroLesson, setLiveMicroLesson] = useState<ApiMicroLesson | null>(
    null,
  );
  const [isChecking, setIsChecking] = useState(false);
  const [isLoadingHint, setIsLoadingHint] = useState(false);
  const [coachMode, setCoachMode] = useState<CoachMode>(
    activeStretcher.lastFeedback?.coachMode ?? "offline_rules",
  );

  // Debounced draft snapshot for proofing highlights (analyzed after typing pause or submit)
  const [analyzedDraft, setAnalyzedDraft] = useState(activeStretcher.draft);
  const [serverSpellingSnapshot, setServerSpellingSnapshot] = useState<{
    draft: string;
    issues: ClientSpellingIssue[];
  } | null>(null);
  const [selectedSpellingKey, setSelectedSpellingKey] = useState<string | null>(
    null,
  );
  const [selectedGrammarIssue, setSelectedGrammarIssue] =
    useState<GrammarIssue | null>(null);
  const [selectedStyleTip, setSelectedStyleTip] =
    useState<StyleSuggestion | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const stages = coachingEngine.listStageConfigs();
  const foundationStages = useMemo(
    () => stages.filter((s) => s.group === "foundation"),
    [stages],
  );
  const extendedStages = useMemo(
    () => stages.filter((s) => s.group !== "foundation"),
    [stages],
  );

  const sentenceNumber = assembledSentences.length + 1;
  const skippedStages = useMemo(
    () => activeStretcher.skippedStages ?? [],
    [activeStretcher.skippedStages],
  );
  const dismissedSpellingWords = useMemo(
    () => activeStretcher.dismissedSpellingWords ?? [],
    [activeStretcher.dismissedSpellingWords],
  );
  const spellingTracker = useMemo(
    () => activeStretcher.spellingTracker ?? {},
    [activeStretcher.spellingTracker],
  );
  const metrics = useMemo(
    () => activeStretcher.progressMetrics ?? createEmptyProgressMetrics(),
    [activeStretcher.progressMetrics],
  );

  const currentStageConfig = coachingEngine.getStageConfig(
    activeStretcher.currentStage,
  );
  const activeMicroLesson = coachingEngine.getMicroLesson(
    activeStretcher.currentStage,
  );

  const previousEvolutionEntry =
    activeStretcher.evolution.length > 0
      ? activeStretcher.evolution[activeStretcher.evolution.length - 1]
      : null;

  const completedStageIds = useMemo(
    () => activeStretcher.evolution.map((e) => e.stage),
    [activeStretcher.evolution],
  );

  const foundationCompleted = useMemo(
    () =>
      (
        ["core", "adjective", "prepositional_phrase", "adverb_or_clause"] as const
      ).every((id) => completedStageIds.includes(id)),
    [completedStageIds],
  );

  // Debounce analysis during typing (800ms pause) so we never interrupt mid-word,
  // and fetch comprehensive server-side nspell detection without bloating the client bundle.
  useEffect(() => {
    const controller = new AbortController();
    const draftToCheck = activeStretcher.draft;
    const timer = window.setTimeout(() => {
      setAnalyzedDraft(draftToCheck);
      if (!draftToCheck.trim()) {
        setServerSpellingSnapshot(null);
        return;
      }
      void requestSpellCheckDetect(
        draftToCheck,
        dismissedSpellingWords,
        controller.signal,
      )
        .then((issues) => {
          if (!controller.signal.aborted) {
            setServerSpellingSnapshot({ draft: draftToCheck, issues });
          }
        })
        .catch(() => {
          // Aborted or offline — local curated spelling detection remains active
        });
    }, 800);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeStretcher.draft, dismissedSpellingWords]);

  // Run spelling, grammar, and optional style diagnostics on the analyzed snapshot
  const spellingIssues: ClientSpellingIssue[] = useMemo(() => {
    if (
      serverSpellingSnapshot &&
      serverSpellingSnapshot.draft === analyzedDraft
    ) {
      const dismissedSet = new Set(
        dismissedSpellingWords.map((w) => w.toLowerCase()),
      );
      return serverSpellingSnapshot.issues.filter(
        (i) => !dismissedSet.has(i.normalizedKey),
      );
    }
    return detectSpellingIssues(analyzedDraft, dismissedSpellingWords).map(
      toClientSpellingIssue,
    );
  }, [analyzedDraft, dismissedSpellingWords, serverSpellingSnapshot]);

  const grammarIssues = useMemo(
    () => detectGrammarIssues(analyzedDraft),
    [analyzedDraft],
  );
  const styleSuggestions = useMemo(
    () => detectStyleSuggestions(analyzedDraft),
    [analyzedDraft],
  );

  // Genre-aware adaptive step recommendations for Steps 5–15
  const adaptiveSummary = useMemo(
    () =>
      analyzeAdaptiveSteps({
        sentence: analyzedDraft || activeStretcher.draft,
        completedStages: completedStageIds,
        skippedStages,
        writingGenre,
        gradeBand,
        writingPrompt,
        capturedNotes: notes,
        priorParagraphSentences: assembledSentences.map((s) => s.sentence),
        dismissedSpellingWords,
      }),
    [
      activeStretcher.draft,
      analyzedDraft,
      assembledSentences,
      completedStageIds,
      dismissedSpellingWords,
      gradeBand,
      notes,
      skippedStages,
      writingGenre,
      writingPrompt,
    ],
  );

  const paragraphCohesion = useMemo(
    () =>
      analyzeParagraphCohesion({
        assembledSentences,
        activeDraft: activeStretcher.draft,
        capturedNotes: notes,
        isSentenceComplete: activeStretcher.isSentenceComplete,
      }),
    [
      activeStretcher.draft,
      activeStretcher.isSentenceComplete,
      assembledSentences,
      notes,
    ],
  );

  const activeSpellingIssue = useMemo(
    () =>
      spellingIssues.find((s) => s.normalizedKey === selectedSpellingKey) ??
      null,
    [selectedSpellingKey, spellingIssues],
  );

  const openingPrompt = coachingEngine.getStageOpeningPrompt(
    activeStretcher.currentStage,
    sentenceNumber,
    activeStretcher.draft,
  );

  const draftWordCount = countWords(activeStretcher.draft);

  const buildCapturedNoteSummaries = () =>
    notes.map((n) => ({
      category: n.category,
      text: n.text,
      studentNote: n.studentNote || undefined,
    }));

  const syncMetricsForDiagnostics = (
    prevMetrics: SentenceProgressMetrics,
    nextDraft: string,
    nextSpelling: readonly ClientSpellingIssue[],
    nextGrammar: readonly GrammarIssue[],
    tracker: typeof spellingTracker,
  ): SentenceProgressMetrics => {
    let next = { ...prevMetrics, finalSentence: nextDraft.trim() };
    if (!next.firstSubmittedDraft && nextDraft.trim().length > 0) {
      next.firstSubmittedDraft = nextDraft.trim();
    }

    // Track newly detected spelling & grammar mistakes
    for (const sp of nextSpelling) {
      next = {
        ...next,
        spellingMistakesDetected: addUnique(
          next.spellingMistakesDetected,
          sp.normalizedKey,
        ),
      };
    }
    for (const gr of nextGrammar) {
      next = {
        ...next,
        grammarMistakesDetected: addUnique(
          next.grammarMistakesDetected,
          gr.ruleLabel,
        ),
      };
    }

    // Detect manually resolved spelling mistakes!
    const currentSpellKeys = new Set(nextSpelling.map((s) => s.normalizedKey));
    for (const detectedKey of next.spellingMistakesDetected) {
      if (
        !currentSpellKeys.has(detectedKey) &&
        !dismissedSpellingWords.includes(detectedKey) &&
        !next.spellingCorrectedIndependently.includes(detectedKey) &&
        !next.spellingCorrectedWithHints.includes(detectedKey)
      ) {
        const rec = tracker[detectedKey];
        if (rec && rec.hintsUsed > 0) {
          next = {
            ...next,
            spellingCorrectedWithHints: addUnique(
              next.spellingCorrectedWithHints,
              detectedKey,
            ),
          };
        } else {
          next = {
            ...next,
            spellingCorrectedIndependently: addUnique(
              next.spellingCorrectedIndependently,
              detectedKey,
            ),
          };
        }
      }
    }

    // Detect manually resolved grammar issues!
    const currentGrammarLabels = new Set(nextGrammar.map((g) => g.ruleLabel));
    for (const detectedLabel of next.grammarMistakesDetected) {
      if (
        !currentGrammarLabels.has(detectedLabel) &&
        !next.grammarCorrectedIndependently.includes(detectedLabel) &&
        !next.grammarCorrectedWithHints.includes(detectedLabel)
      ) {
        if (next.hintsRequested > 0) {
          next = {
            ...next,
            grammarCorrectedWithHints: addUnique(
              next.grammarCorrectedWithHints,
              detectedLabel,
            ),
          };
        } else {
          next = {
            ...next,
            grammarCorrectedIndependently: addUnique(
              next.grammarCorrectedIndependently,
              detectedLabel,
            ),
          };
        }
      }
    }

    return next;
  };

  const handleDraftChange = (value: string) => {
    onUpdateWritingState((prev) => ({
      ...prev,
      activeStretcher: {
        ...prev.activeStretcher,
        draft: value,
      },
    }));
  };

  const advanceStageWithFeedback = (
    feedback: CoachEvaluationResponse,
    overrideAdvance: boolean = false,
  ) => {
    onUpdateWritingState((prev) => {
      const current = prev.activeStretcher;
      const trimmedDraft = current.draft.trim();
      const completedStageCfg = coachingEngine.getStageConfig(
        current.currentStage,
      );
      const prevSentence =
        current.evolution.length > 0
          ? current.evolution[current.evolution.length - 1].sentence
          : null;
      const addedWords =
        feedback.addedWords.length > 0
          ? feedback.addedWords
          : findAddedWords(prevSentence, trimmedDraft);

      const newEntry: SentenceEvolutionEntry = {
        stage: current.currentStage,
        stepNumber: completedStageCfg.stepNumber,
        label: completedStageCfg.shortTitle,
        sentence: trimmedDraft,
        addedWords,
      };

      const updatedEvolution = [
        ...current.evolution.filter((e) => e.stage !== current.currentStage),
        newEntry,
      ];
      const updatedCompleted = updatedEvolution.map((e) => e.stage);
      const currentSkipped = (current.skippedStages ?? []).filter(
        (s) => s !== current.currentStage,
      );

      // Determine next stage:
      // Steps 1–4 keep exact Milestone 3 behavior (Step 4 completes the foundation and reveals Completion Summary + option to explore Steps 5–15).
      // Steps 5–15 use adaptive recommendations (jumping to the next recommended stage, or Completion Summary when Step 15 finishes).
      let isComplete = false;
      let nextStageId: StretchStageId = current.currentStage;
      let showingSummary = false;

      if (
        current.currentStage === "core" ||
        current.currentStage === "adjective" ||
        current.currentStage === "prepositional_phrase"
      ) {
        const linearNext = getNextStretchStage(current.currentStage);
        nextStageId =
          linearNext === "complete" ? current.currentStage : linearNext;
      } else if (current.currentStage === "adverb_or_clause") {
        isComplete = true;
        showingSummary = true;
      } else if (current.currentStage === "proofreading") {
        isComplete = true;
        showingSummary = true;
      } else {
        const nextAdaptive = analyzeAdaptiveSteps({
          sentence: trimmedDraft,
          completedStages: updatedCompleted,
          skippedStages: currentSkipped,
          writingGenre: prev.writingGenre ?? "text_dependent",
          gradeBand,
          writingPrompt: prev.writingPrompt,
          capturedNotes: notes,
          priorParagraphSentences: prev.assembledSentences.map(
            (s) => s.sentence,
          ),
          dismissedSpellingWords: current.dismissedSpellingWords ?? [],
        });
        if (nextAdaptive.recommendedNextStage) {
          nextStageId = nextAdaptive.recommendedNextStage;
        } else {
          isComplete = true;
          showingSummary = true;
        }
      }

      const baseMetrics =
        current.progressMetrics ?? createEmptyProgressMetrics();
      const acceptedCoreSentence =
        current.currentStage === "core"
          ? trimmedDraft
          : baseMetrics.acceptedCoreSentence ||
            updatedEvolution[0]?.sentence ||
            trimmedDraft;
      const updatedMetrics = syncMetricsForDiagnostics(
        {
          ...baseMetrics,
          firstSubmittedDraft: baseMetrics.firstSubmittedDraft || trimmedDraft,
          acceptedCoreSentence,
          originalSentence: acceptedCoreSentence,
          finalSentence: trimmedDraft,
          completedDimensions: Array.from(
            new Set([...baseMetrics.completedDimensions, current.currentStage]),
          ),
          skippedDimensions: currentSkipped,
          vocabularyImprovements: Array.from(
            new Set([
              ...baseMetrics.vocabularyImprovements,
              ...addedWords.filter((w) => w.length >= 4),
            ]),
          ),
        },
        trimmedDraft,
        detectSpellingIssues(
          trimmedDraft,
          current.dismissedSpellingWords ?? [],
        ).map(toClientSpellingIssue),
        detectGrammarIssues(trimmedDraft),
        current.spellingTracker ?? {},
      );

      const nextFeedback: CoachEvaluationResponse = overrideAdvance
        ? {
            ...feedback,
            status: "stage_complete",
            praise:
              "Moving ahead—keep building your sentence one step at a time!",
            guidingQuestion: isComplete
              ? "Review your Completion Summary below—ready to add your sentence to your paragraph?"
              : coachingEngine.getStageOpeningPrompt(
                  nextStageId,
                  prev.assembledSentences.length + 1,
                  trimmedDraft,
                ),
            nextStage: isComplete ? "complete" : nextStageId,
          }
        : feedback;

      const nextStretcher: ActiveStretcherState = {
        ...current,
        currentStage: nextStageId,
        isSentenceComplete: isComplete,
        showingSummary,
        draft: trimmedDraft,
        evolution: updatedEvolution,
        skippedStages: currentSkipped,
        lastFeedback: nextFeedback,
        progressMetrics: updatedMetrics,
      };

      return {
        ...prev,
        activeStretcher: nextStretcher,
      };
    });
  };

  const handleEvaluateStretch = async () => {
    if (isChecking) return;
    setIsChecking(true);

    // Immediately analyze latest draft on submission (including server-side nspell detection)
    const currentText = activeStretcher.draft;
    setAnalyzedDraft(currentText);
    const liveSpelling = await requestSpellCheckDetect(
      currentText,
      dismissedSpellingWords,
    ).catch(() =>
      detectSpellingIssues(currentText, dismissedSpellingWords).map(
        toClientSpellingIssue,
      ),
    );
    setServerSpellingSnapshot({ draft: currentText, issues: liveSpelling });
    const liveGrammar = detectGrammarIssues(currentText);

    try {
      const apiResponse = await requestSocraticCoaching({
        prompt: writingPrompt,
        currentStage: activeStretcher.currentStage,
        studentSentence: currentText,
        previousSentence: previousEvolutionEntry?.sentence ?? null,
        capturedNotes: buildCapturedNoteSummaries(),
        gradeLevel: gradeBand,
        writingGenre,
        requestHint: false,
        sentenceNumber,
        completedStages: completedStageIds,
        skippedStages,
        spellingIssues: liveSpelling.map((s) => ({
          word: s.word,
          confidence: s.confidence,
        })),
        grammarIssues: liveGrammar.map((g) => ({
          category: g.category,
          ruleLabel: g.ruleLabel,
          matchedText: g.matchedText,
        })),
      });

      const resolvedMode: CoachMode = apiResponse.mode ?? "offline_rules";
      setCoachMode(resolvedMode);

      const isReady = apiResponse.status === "ready_for_next_stage";
      const nextStageTarget = isReady
        ? getNextStretchStage(activeStretcher.currentStage)
        : activeStretcher.currentStage;

      const addedWords =
        apiResponse.addedWords ??
        findAddedWords(
          previousEvolutionEntry?.sentence ?? null,
          currentText.trim(),
        );

      const mappedFeedback: CoachEvaluationResponse = {
        status: isReady ? "stage_complete" : "needs_revision",
        praise: apiResponse.praise,
        whatImproved:
          isReady && apiResponse.detectedStrengths.length > 0
            ? apiResponse.detectedStrengths[0]
            : null,
        addedWords,
        guidingQuestion: apiResponse.coachQuestion,
        checklist: apiResponse.checklist ?? [],
        nextStage: nextStageTarget,
        detectedStrengths: apiResponse.detectedStrengths,
        coachMode: resolvedMode,
      };

      if (isReady) {
        advanceStageWithFeedback(mappedFeedback, false);
        setShowMicroLesson(false);
        setLiveMicroLesson(null);
        setSelectedGrammarIssue(null);
        setSelectedStyleTip(null);
      } else {
        onUpdateWritingState((prev) => {
          const prevMetrics =
            prev.activeStretcher.progressMetrics ??
            createEmptyProgressMetrics();
          const synced = syncMetricsForDiagnostics(
            {
              ...prevMetrics,
              firstSubmittedDraft:
                prevMetrics.firstSubmittedDraft || currentText.trim(),
              correctionAttempts: prevMetrics.correctionAttempts + 1,
            },
            currentText,
            liveSpelling,
            liveGrammar,
            prev.activeStretcher.spellingTracker ?? {},
          );
          return {
            ...prev,
            activeStretcher: {
              ...prev.activeStretcher,
              lastFeedback: mappedFeedback,
              progressMetrics: synced,
            },
          };
        });
      }
    } finally {
      setIsChecking(false);
    }
  };

  const handleToggleHint = async () => {
    if (showMicroLesson) {
      setShowMicroLesson(false);
      return;
    }

    setIsLoadingHint(true);
    try {
      const apiResponse = await requestSocraticCoaching({
        prompt: writingPrompt,
        currentStage: activeStretcher.currentStage,
        studentSentence: activeStretcher.draft,
        previousSentence: previousEvolutionEntry?.sentence ?? null,
        capturedNotes: buildCapturedNoteSummaries(),
        gradeLevel: gradeBand,
        writingGenre,
        requestHint: true,
        sentenceNumber,
        completedStages: completedStageIds,
        skippedStages,
      });

      const resolvedMode: CoachMode = apiResponse.mode ?? "offline_rules";
      setCoachMode(resolvedMode);
      setLiveMicroLesson(
        resolvedMode === "live_ai" && apiResponse.microLesson
          ? apiResponse.microLesson
          : null,
      );
      setShowMicroLesson(true);

      onUpdateWritingState((prev) => {
        const pm =
          prev.activeStretcher.progressMetrics ?? createEmptyProgressMetrics();
        return {
          ...prev,
          activeStretcher: {
            ...prev.activeStretcher,
            progressMetrics: {
              ...pm,
              hintsRequested: pm.hintsRequested + 1,
            },
          },
        };
      });
    } finally {
      setIsLoadingHint(false);
    }
  };

  const handleRecordSpellingAttempt = (
    issue: ClientSpellingIssue,
    attempt: string,
    result: SpellingValidationResult,
  ) => {
    onUpdateWritingState((prev) => {
      const tracker = { ...(prev.activeStretcher.spellingTracker ?? {}) };
      const existing = tracker[issue.normalizedKey] ?? {
        word: issue.word,
        attempts: 0,
        hintsUsed: 0,
        solved: false,
        solvedIndependently: false,
        manuallyFixedInSentence: false,
        dismissed: false,
      };

      const nextAttempts = existing.attempts + 1;
      const nextHints = result.correct
        ? existing.hintsUsed
        : existing.hintsUsed + 1;

      tracker[issue.normalizedKey] = {
        ...existing,
        attempts: nextAttempts,
        hintsUsed: nextHints,
        solved: result.correct || existing.solved,
        solvedSpelling: result.correct
          ? result.matchedSpelling ?? attempt
          : existing.solvedSpelling,
        solvedIndependently: result.correct
          ? nextHints === 0
          : existing.solvedIndependently,
      };

      const pm =
        prev.activeStretcher.progressMetrics ?? createEmptyProgressMetrics();

      return {
        ...prev,
        activeStretcher: {
          ...prev.activeStretcher,
          spellingTracker: tracker,
          progressMetrics: {
            ...pm,
            spellingMistakesDetected: addUnique(
              pm.spellingMistakesDetected,
              issue.normalizedKey,
            ),
            correctionAttempts: pm.correctionAttempts + 1,
            hintsRequested: result.correct
              ? pm.hintsRequested
              : pm.hintsRequested + 1,
          },
        },
      };
    });
  };

  const handleDismissSpellingWord = (issue: ClientSpellingIssue) => {
    setSelectedSpellingKey(null);
    onUpdateWritingState((prev) => ({
      ...prev,
      activeStretcher: {
        ...prev.activeStretcher,
        dismissedSpellingWords: addUnique(
          prev.activeStretcher.dismissedSpellingWords ?? [],
          issue.normalizedKey,
        ),
      },
    }));
  };

  const handleSelectStage = (stageId: StretchStageId) => {
    setShowMicroLesson(false);
    setLiveMicroLesson(null);
    setSelectedGrammarIssue(null);
    setSelectedStyleTip(null);
    onUpdateWritingState((prev) => ({
      ...prev,
      activeStretcher: {
        ...prev.activeStretcher,
        currentStage: stageId,
        isSentenceComplete: false,
        showingSummary: false,
        extendedWorkshopActive:
          prev.activeStretcher.extendedWorkshopActive ||
          coachingEngine.getStageConfig(stageId).group !== "foundation",
        lastFeedback: null,
      },
    }));
  };

  const handleSkipCurrentStage = () => {
    const stageToSkip = activeStretcher.currentStage;
    onUpdateWritingState((prev) => {
      const current = prev.activeStretcher;
      const nextSkipped = Array.from(
        new Set([...(current.skippedStages ?? []), stageToSkip]),
      );
      const nextAdaptive = analyzeAdaptiveSteps({
        sentence: current.draft,
        completedStages: current.evolution.map((e) => e.stage),
        skippedStages: nextSkipped,
        writingGenre: prev.writingGenre ?? "text_dependent",
        gradeBand,
        writingPrompt: prev.writingPrompt,
        capturedNotes: notes,
        priorParagraphSentences: prev.assembledSentences.map((s) => s.sentence),
        dismissedSpellingWords: current.dismissedSpellingWords ?? [],
      });

      const pm = current.progressMetrics ?? createEmptyProgressMetrics();
      const updatedMetrics: SentenceProgressMetrics = {
        ...pm,
        skippedDimensions: nextSkipped,
      };

      if (nextAdaptive.recommendedNextStage) {
        return {
          ...prev,
          activeStretcher: {
            ...current,
            currentStage: nextAdaptive.recommendedNextStage,
            skippedStages: nextSkipped,
            lastFeedback: null,
            progressMetrics: updatedMetrics,
          },
        };
      }

      return {
        ...prev,
        activeStretcher: {
          ...current,
          skippedStages: nextSkipped,
          isSentenceComplete: true,
          showingSummary: true,
          lastFeedback: null,
          progressMetrics: updatedMetrics,
        },
      };
    });
  };

  const handleContinuePolishing = () => {
    const targetStage =
      adaptiveSummary.recommendedNextStage ?? "strong_verbs";
    onUpdateWritingState((prev) => ({
      ...prev,
      activeStretcher: {
        ...prev.activeStretcher,
        currentStage: targetStage,
        isSentenceComplete: false,
        showingSummary: false,
        extendedWorkshopActive: true,
        lastFeedback: null,
      },
    }));
  };

  const handleFinishAndShowSummary = () => {
    const trimmed = activeStretcher.draft.trim();
    if (!trimmed) return;
    setAnalyzedDraft(trimmed);
    onUpdateWritingState((prev) => {
      const current = prev.activeStretcher;
      const pm = current.progressMetrics ?? createEmptyProgressMetrics();
      const acceptedCore =
        pm.acceptedCoreSentence || current.evolution[0]?.sentence || trimmed;
      const synced = syncMetricsForDiagnostics(
        {
          ...pm,
          acceptedCoreSentence: acceptedCore,
          originalSentence: acceptedCore,
          finalSentence: trimmed,
        },
        trimmed,
        detectSpellingIssues(trimmed, current.dismissedSpellingWords ?? []).map(
          toClientSpellingIssue,
        ),
        detectGrammarIssues(trimmed),
        current.spellingTracker ?? {},
      );
      return {
        ...prev,
        activeStretcher: {
          ...current,
          draft: trimmed,
          isSentenceComplete: true,
          showingSummary: true,
          progressMetrics: synced,
        },
      };
    });
  };

  const handleAdvanceAnyway = () => {
    if (!activeStretcher.draft.trim()) return;
    const baseFeedback: CoachEvaluationResponse =
      activeStretcher.lastFeedback ?? {
        status: "stage_complete",
        praise: "Great effort!",
        whatImproved: null,
        addedWords: [],
        guidingQuestion: "",
        checklist: [],
        nextStage: getNextStretchStage(activeStretcher.currentStage),
        detectedStrengths: ["Kept momentum going"],
        coachMode,
      };
    advanceStageWithFeedback(baseFeedback, true);
    setShowMicroLesson(false);
    setLiveMicroLesson(null);
  };

  const handleAddSentenceToParagraph = () => {
    const finalizedText =
      activeStretcher.draft.trim() ||
      (activeStretcher.evolution.length > 0
        ? activeStretcher.evolution[activeStretcher.evolution.length - 1]
            .sentence
        : "");

    if (!finalizedText) return;

    const acceptedCore =
      metrics.acceptedCoreSentence ||
      activeStretcher.evolution[0]?.sentence ||
      metrics.originalSentence ||
      finalizedText;

    const finalMetrics: SentenceProgressMetrics = {
      ...metrics,
      acceptedCoreSentence: acceptedCore,
      originalSentence: acceptedCore,
      finalSentence: finalizedText,
      completedDimensions: Array.from(
        new Set([
          ...metrics.completedDimensions,
          ...activeStretcher.evolution.map((e) => e.stage),
        ]),
      ),
      skippedDimensions: skippedStages,
    };

    const newSentence: AssembledSentence = {
      id: `sent-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sentence: finalizedText,
      evolution: [...activeStretcher.evolution],
      createdAt: Date.now(),
      metrics: finalMetrics,
    };

    onUpdateWritingState((prev) => ({
      ...prev,
      assembledSentences: [...prev.assembledSentences, newSentence],
      activeStretcher: createInitialActiveStretcher(),
    }));
    setAnalyzedDraft("");
    setServerSpellingSnapshot(null);
    setShowMicroLesson(false);
    setLiveMicroLesson(null);
    setSelectedSpellingKey(null);
    setSelectedGrammarIssue(null);
    setSelectedStyleTip(null);

    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const handleResetCurrentSentence = () => {
    // Resets ONLY the active sentence session (including after a failed Stage 1 attempt),
    // preserving reading notes, writing genre, and all assembled paragraph sentences.
    onUpdateWritingState((prev) => ({
      ...prev,
      activeStretcher: createInitialActiveStretcher(),
    }));
    setAnalyzedDraft("");
    setServerSpellingSnapshot(null);
    setShowMicroLesson(false);
    setLiveMicroLesson(null);
    setSelectedSpellingKey(null);
    setSelectedGrammarIssue(null);
    setSelectedStyleTip(null);
    textareaRef.current?.focus();
  };

  const handleGenreChange = (nextGenre: WritingGenre) => {
    onUpdateWritingState((prev) => ({
      ...prev,
      writingGenre: nextGenre,
    }));
  };

  const handleMoveAssembledSentence = (
    id: string,
    direction: "up" | "down",
  ) => {
    onUpdateWritingState((prev) => {
      const list = [...prev.assembledSentences];
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) return prev;
      const swapIdx = direction === "up" ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= list.length) return prev;
      const temp = list[idx];
      list[idx] = list[swapIdx];
      list[swapIdx] = temp;
      return { ...prev, assembledSentences: list };
    });
  };

  const handleDeleteAssembledSentence = (id: string) => {
    onUpdateWritingState((prev) => ({
      ...prev,
      assembledSentences: prev.assembledSentences.filter(
        (item) => item.id !== id,
      ),
    }));
  };

  const handleCloseHint = () => {
    setShowMicroLesson(false);
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const detectedStrengths =
    activeStretcher.lastFeedback?.detectedStrengths ?? [];
  const showAdvanceOverride =
    !activeStretcher.isSentenceComplete &&
    activeStretcher.lastFeedback?.status === "needs_revision" &&
    activeStretcher.draft.trim().length >= 3;

  const isExtendedStage = currentStageConfig.group !== "foundation";
  const showExtendedPanel =
    Boolean(activeStretcher.extendedWorkshopActive) ||
    foundationCompleted ||
    isExtendedStage;

  const recommendationMap = new Map(
    adaptiveSummary.recommendations.map((rec) => [rec.stageId, rec]),
  );

  const activeGenreOption =
    WRITING_GENRE_OPTIONS.find((opt) => opt.id === writingGenre) ??
    WRITING_GENRE_OPTIONS[0];

  const canResetActiveSentence =
    activeStretcher.evolution.length > 0 ||
    activeStretcher.lastFeedback !== null ||
    activeStretcher.draft.trim().length > 0;

  return (
    <div id="writing-studio-view" className="space-y-5">
      {/* 1. Active Writing Prompt Banner */}
      <section
        id="writing-prompt-banner"
        aria-labelledby="active-writing-prompt-heading"
        className="rounded-2xl border border-[#DDD5C0] bg-[#1E3A5F] px-5 py-4 text-[#FCFBF7] shadow-sm sm:px-6 sm:py-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#F6EBD4] uppercase">
            <PenLine className="h-3 w-3" aria-hidden="true" />
            Active Writing Prompt · Stretch Your Sentence Studio
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            <label
              htmlFor="writing-genre-select"
              className="text-[11px] font-semibold text-[#DCE6F2]"
            >
              Genre:
            </label>
            <select
              id="writing-genre-select"
              aria-label="Writing genre"
              value={writingGenre}
              onChange={(e) => handleGenreChange(e.target.value as WritingGenre)}
              className="rounded-lg border border-white/25 bg-[#152B47] px-2.5 py-1 text-xs font-semibold text-white focus:border-[#F6EBD4] focus:outline-none"
            >
              {WRITING_GENRE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <span className="font-mono text-[11px] text-[#DCE6F2]">
              {currentStageConfig.teksFocus}
            </span>
          </div>
        </div>
        <h2
          id="active-writing-prompt-heading"
          className="mt-2 font-serif text-xl font-bold leading-snug tracking-tight text-white sm:text-2xl"
        >
          &ldquo;{writingPrompt}&rdquo;
        </h2>
        <p className="mt-1.5 text-xs text-[#DCE6F2]">
          {activeGenreOption.focusNote}
        </p>
      </section>

      {/* 2. Captured Reading Notes Reference Strip */}
      <ReferenceNotesStrip
        notes={notes}
        onReturnToReading={onReturnToReading}
      />

      {/* 3. Main Two-Column Studio Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column: Live Whole-Paragraph Preview (when 1+ sentences exist) + Active Sentence Stretcher */}
        <div className="space-y-4 lg:col-span-7">
          {assembledSentences.length >= 1 && (
            <LiveParagraphPreviewCard
              assembledSentences={assembledSentences}
              activeDraft={activeStretcher.draft}
              nextSentenceNumber={sentenceNumber}
              isSentenceComplete={activeStretcher.isSentenceComplete}
              cohesion={paragraphCohesion}
            />
          )}

          <section
            aria-label="Stretch Your Sentence Coach"
            className="space-y-4 rounded-2xl border border-[#E5DEC9] bg-white p-5 shadow-[0_2px_14px_rgba(28,36,48,0.04)] sm:p-6"
          >
          {/* Header + Foundation Steps 1–4 Stepper */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-[#EFE9DA] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1E3A5F]">
                    Crafting Sentence #{sentenceNumber}
                  </span>
                  <span
                    id="coach-mode-badge"
                    data-coach-mode={coachMode}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      coachMode === "live_ai"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-[#DDD5C0] bg-[#FAF7F0] text-[#5B6573]"
                    }`}
                  >
                    <Cpu className="h-3 w-3" aria-hidden="true" />
                    {coachMode === "live_ai"
                      ? "Live AI Mode"
                      : "Offline Rule Coach Mode (Add GEMINI_API_KEY in .env.local)"}
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-bold text-[#1C2430] sm:text-lg">
                  {activeStretcher.isSentenceComplete
                    ? "Sentence Ready — Review Your Growth Summary!"
                    : currentStageConfig.title}
                </h3>
              </div>

              {canResetActiveSentence && (
                <button
                  id="reset-sentence-button"
                  type="button"
                  onClick={handleResetCurrentSentence}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DDD5C0] bg-[#FAF8F2] px-2.5 py-1.5 text-xs font-semibold text-[#4B5563] transition-colors hover:bg-[#EFE9DA] hover:text-[#1C2430]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start Sentence Over</span>
                </button>
              )}
            </div>

            {/* Steps 1–4 Foundation Stepper (Preserved Existing Flow) */}
            <ol
              aria-label="Foundation sentence stretching stages (Steps 1–4)"
              className="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              {foundationStages.map((stage) => {
                const isDone = completedStageIds.includes(stage.id);
                const isActive =
                  !activeStretcher.isSentenceComplete &&
                  activeStretcher.currentStage === stage.id;

                return (
                  <li
                    key={stage.id}
                    data-stage-pill={stage.id}
                    data-stage-state={
                      isDone ? "complete" : isActive ? "active" : "upcoming"
                    }
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs transition-all ${
                      isDone
                        ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                        : isActive
                          ? "border-[#1E3A5F] bg-[#1E3A5F] text-white shadow-xs"
                          : "border-[#E5DEC9] bg-[#FAF8F2] text-[#6B7280]"
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        isDone
                          ? "bg-emerald-600 text-white"
                          : isActive
                            ? "bg-white text-[#1E3A5F]"
                            : "bg-[#E7E0D0] text-[#5B6573]"
                      }`}
                    >
                      {isDone ? "✓" : stage.stepNumber}
                    </span>
                    <span className="truncate font-semibold">
                      {stage.shortTitle}
                    </span>
                  </li>
                );
              })}
            </ol>

            {/* Adaptive Extended Craft & Mastery Navigation (Steps 5–15) */}
            <div
              id="extended-steps-nav"
              className="rounded-xl border border-[#E5DEC9] bg-[#FCFBF7] p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E3A5F]">
                  <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Adaptive Craft &amp; Polish Dimensions (Steps 5–15)</span>
                </div>
                <button
                  id="toggle-extended-steps"
                  type="button"
                  onClick={() =>
                    onUpdateWritingState((prev) => ({
                      ...prev,
                      activeStretcher: {
                        ...prev.activeStretcher,
                        extendedWorkshopActive: !showExtendedPanel,
                      },
                    }))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DDD5C0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#4B5563] hover:bg-[#F3EFE4]"
                >
                  <span>{showExtendedPanel ? "Hide" : "Explore Steps 5–15"}</span>
                  {showExtendedPanel ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              </div>

              {showExtendedPanel && (
                <div className="mt-2.5 space-y-2">
                  <p className="text-[11px] text-[#5B6573]">
                    Pick only the dimensions that make your sentence stronger—you
                    can skip irrelevant steps or finish anytime.
                    {adaptiveSummary.shouldAvoidOverExpanding && (
                      <span className="ml-1 font-semibold text-amber-800">
                        Tip: Your sentence is already rich—try Clarity (14) or
                        Proofreading (15) instead of crowding it!
                      </span>
                    )}
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {extendedStages.map((stage) => {
                      const isDone = completedStageIds.includes(stage.id);
                      const isSkipped = !isDone && skippedStages.includes(stage.id);
                      const isActive =
                        !activeStretcher.isSentenceComplete &&
                        activeStretcher.currentStage === stage.id;
                      const rec = recommendationMap.get(stage.id);
                      const isRecommended =
                        !isDone &&
                        !isSkipped &&
                        rec?.relevance === "recommended";

                      return (
                        <button
                          key={stage.id}
                          id={`stage-btn-${stage.id}`}
                          type="button"
                          data-stage-pill={stage.id}
                          data-stage-state={
                            isDone
                              ? "complete"
                              : isActive
                                ? "active"
                                : isSkipped
                                  ? "skipped"
                                  : isRecommended
                                    ? "recommended"
                                    : "optional"
                          }
                          title={rec?.reason ?? stage.goalSummary}
                          onClick={() => handleSelectStage(stage.id)}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-all ${
                            isActive
                              ? "border-[#1E3A5F] bg-[#1E3A5F] text-white shadow-2xs"
                              : isDone
                                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                                : isSkipped
                                  ? "border-dashed border-[#D7CEBA] bg-white text-[#8B95A5]"
                                  : isRecommended
                                    ? "border-amber-300 bg-amber-50/75 text-amber-950 hover:bg-amber-100"
                                    : "border-[#E5DEC9] bg-white text-[#5B6573] hover:bg-[#F3EFE4]"
                          }`}
                        >
                          <span>
                            {isDone
                              ? "✓"
                              : isSkipped
                                ? "↷"
                                : `${stage.stepNumber}.`}
                          </span>
                          <span>{stage.shortTitle}</span>
                          {isRecommended && !isActive && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-amber-500"
                              aria-label="Recommended"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Socratic Coach Feedback & Guiding Question Box */}
          <div
            id="socratic-coach-panel"
            className={`rounded-2xl border p-4 transition-colors ${
              activeStretcher.isSentenceComplete
                ? "border-emerald-300 bg-emerald-50/70"
                : activeStretcher.lastFeedback?.status === "needs_revision"
                  ? "border-amber-200 bg-amber-50/50"
                  : "border-[#DCE4EE] bg-[#F4F7FA]"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1E3A5F] text-white">
                  {isChecking || isLoadingHint ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Compass className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <div className="text-xs font-bold tracking-wide text-[#1E3A5F] uppercase">
                    Socratic Writing Coach
                  </div>
                  <p
                    id="coach-praise-text"
                    className="mt-0.5 text-sm font-semibold text-[#1C2430]"
                  >
                    {isChecking
                      ? "Reading your sentence carefully..."
                      : activeStretcher.lastFeedback
                        ? activeStretcher.lastFeedback.praise
                        : currentStageConfig.goalSummary}
                  </p>
                </div>
              </div>

              {!activeStretcher.isSentenceComplete && (
                <button
                  id="hint-button"
                  type="button"
                  disabled={isLoadingHint || isChecking}
                  onClick={handleToggleHint}
                  aria-expanded={showMicroLesson}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950 shadow-2xs transition-colors hover:bg-amber-100 disabled:opacity-60"
                >
                  {isLoadingHint ? (
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin text-amber-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <Lightbulb
                      className="h-3.5 w-3.5 text-amber-600"
                      aria-hidden="true"
                    />
                  )}
                  <span>
                    {isLoadingHint
                      ? "Loading Hint..."
                      : "Need a Hint / What is this?"}
                  </span>
                </button>
              )}
            </div>

            {/* Detected Strengths */}
            {detectedStrengths.length > 0 && !isChecking && (
              <div
                id="coach-detected-strengths"
                className="mt-3 flex flex-wrap gap-1.5"
              >
                {detectedStrengths.map((strength) => (
                  <span
                    key={strength}
                    className="inline-flex items-center gap-1 rounded-lg bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 shadow-2xs"
                  >
                    <Sparkles
                      className="h-3 w-3 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{strength}</span>
                  </span>
                ))}
              </div>
            )}

            {/* Single Focused Guiding Socratic Question */}
            <p
              id="coach-guiding-question"
              className="mt-3 rounded-xl bg-white px-3.5 py-2.5 text-sm font-medium leading-relaxed text-[#1C2430] shadow-2xs"
            >
              {isChecking
                ? "Thinking of the best next question to help you grow your sentence..."
                : activeStretcher.lastFeedback
                  ? activeStretcher.lastFeedback.guidingQuestion
                  : openingPrompt}
            </p>

            {/* Friendly Validation Checklist when revising */}
            {!isChecking &&
              activeStretcher.lastFeedback?.status === "needs_revision" &&
              activeStretcher.lastFeedback.checklist.length > 0 && (
                <ul
                  aria-label="Sentence check feedback"
                  className="mt-3 flex flex-wrap gap-2"
                >
                  {activeStretcher.lastFeedback.checklist.map((item) => (
                    <li
                      key={item.id}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        item.passed
                          ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                          : "border-amber-300 bg-white text-amber-950"
                      }`}
                    >
                      {item.passed ? (
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-emerald-600"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="h-3.5 w-3.5 text-amber-600"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.label}</span>
                    </li>
                  ))}
                </ul>
              )}
          </div>

          {/* Bite-Sized Grammar Micro-Lesson Card */}
          {showMicroLesson && !activeStretcher.isSentenceComplete && (
            <MicroLessonCard
              lesson={activeMicroLesson}
              apiLesson={liveMicroLesson}
              onClose={handleCloseHint}
            />
          )}

          {/* Completion Summary OR Student Drafting Editor + Annotated Proofing */}
          {activeStretcher.isSentenceComplete ? (
            <CompletionSummaryCard
              sentenceNumber={sentenceNumber}
              originalSentence={
                metrics.originalSentence ||
                activeStretcher.evolution[0]?.sentence ||
                activeStretcher.draft
              }
              finalSentence={activeStretcher.draft}
              evolution={activeStretcher.evolution}
              skippedStages={skippedStages}
              metrics={metrics}
              stages={stages}
              onAddToParagraph={handleAddSentenceToParagraph}
              onContinuePolishing={handleContinuePolishing}
              onStartOver={handleResetCurrentSentence}
            />
          ) : (
            <div className="space-y-3.5">
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleEvaluateStretch();
                }}
                className="space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="sentence-draft-input"
                    className="text-xs font-bold text-[#1C2430]"
                  >
                    Your Sentence Draft ({currentStageConfig.shortTitle})
                  </label>
                  <span className="font-mono text-[11px] text-[#5B6573]">
                    {draftWordCount} {draftWordCount === 1 ? "word" : "words"} ·
                    Auto-correct off (you are the editor!)
                  </span>
                </div>

                {/* Native browser auto-correction disabled per Section 4 */}
                <textarea
                  ref={textareaRef}
                  id="sentence-draft-input"
                  rows={3}
                  spellCheck={false}
                  autoCorrect="off"
                  autoCapitalize="off"
                  autoComplete="off"
                  value={activeStretcher.draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      void handleEvaluateStretch();
                    }
                  }}
                  placeholder={currentStageConfig.inputPlaceholder}
                  className="w-full resize-y rounded-xl border border-[#D7CEBA] bg-[#FCFBF7] px-4 py-3 font-serif text-base leading-relaxed text-[#1C2430] placeholder:font-sans placeholder:text-sm placeholder:text-[#9AA3AF] focus:border-[#1E3A5F] focus:bg-white focus:ring-2 focus:ring-[#1E3A5F]/15 focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      id="check-stretch-button"
                      type="submit"
                      disabled={isChecking}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#152B47] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] disabled:opacity-65"
                    >
                      {isChecking ? (
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>
                        {isChecking ? "Checking..." : "Check My Sentence"}
                      </span>
                    </button>

                    {showAdvanceOverride && (
                      <button
                        id="advance-anyway-button"
                        type="button"
                        onClick={handleAdvanceAnyway}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#D7CEBA] bg-[#FAF8F2] px-3.5 py-2.5 text-xs font-semibold text-[#4B5563] transition-colors hover:bg-[#EFE9DA] hover:text-[#1C2430]"
                      >
                        <span>Advance Anyway</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}

                    {isExtendedStage && currentStageConfig.isOptional && (
                      <button
                        id="skip-step-button"
                        type="button"
                        onClick={handleSkipCurrentStage}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD5C0] bg-white px-3 py-2.5 text-xs font-semibold text-[#5B6573] transition-colors hover:bg-[#F3EFE4]"
                      >
                        <FastForward className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Skip This Step</span>
                      </button>
                    )}

                    {foundationCompleted && (
                      <button
                        id="finish-summary-button"
                        type="button"
                        onClick={handleFinishAndShowSummary}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100"
                      >
                        <Award className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Finish &amp; View Summary</span>
                      </button>
                    )}

                    {!foundationCompleted &&
                      activeStretcher.evolution.length >= 1 && (
                        <button
                          id="lock-sentence-early-button"
                          type="button"
                          onClick={handleAddSentenceToParagraph}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900 transition-colors hover:bg-emerald-100"
                        >
                          <PlusCircle
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                          <span>Add Sentence to My Paragraph</span>
                        </button>
                      )}
                  </div>
                </div>
              </form>

              {/* Synchronized Annotated Proofing Preview (Red = Spelling, Amber = Grammar, Blue = Optional Tip) */}
              {analyzedDraft.trim().length > 0 && (
                <AnnotatedSentencePreview
                  sentence={analyzedDraft}
                  spellingIssues={spellingIssues}
                  grammarIssues={grammarIssues}
                  styleSuggestions={styleSuggestions}
                  activeSpellingWord={selectedSpellingKey}
                  activeGrammarId={selectedGrammarIssue?.id ?? null}
                  onSelectSpelling={(issue) => {
                    setSelectedSpellingKey(issue.normalizedKey);
                    setSelectedGrammarIssue(null);
                    setSelectedStyleTip(null);
                  }}
                  onSelectGrammar={(issue) => {
                    setSelectedGrammarIssue(issue);
                    setSelectedSpellingKey(null);
                    setSelectedStyleTip(null);
                  }}
                  onSelectStyle={(tip) => {
                    setSelectedStyleTip(tip);
                    setSelectedSpellingKey(null);
                    setSelectedGrammarIssue(null);
                  }}
                />
              )}

              {/* Guided Spelling Correction Panel (Never Auto-Replaces Text) */}
              {activeSpellingIssue && (
                <SpellingCoachPanel
                  key={activeSpellingIssue.id}
                  issue={activeSpellingIssue}
                  record={spellingTracker[activeSpellingIssue.normalizedKey]}
                  onRecordAttempt={handleRecordSpellingAttempt}
                  onDismissWord={handleDismissSpellingWord}
                  onClose={() => setSelectedSpellingKey(null)}
                />
              )}

              {/* Guided Grammar Clue Callout */}
              {selectedGrammarIssue && (
                <div
                  id="grammar-clue-panel"
                  className="rounded-xl border border-amber-300 bg-amber-50/80 p-3.5 text-xs text-amber-950"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold uppercase tracking-wide">
                      Grammar Clue · {selectedGrammarIssue.ruleLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedGrammarIssue(null)}
                      className="rounded px-1.5 py-0.5 font-semibold hover:bg-amber-200/60"
                    >
                      Close
                    </button>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-[#1C2430]">
                    {selectedGrammarIssue.guidingQuestion}
                  </p>
                  <p className="mt-1 text-[11px] text-amber-900">
                    Try fixing it manually in your sentence box above, then
                    click Check My Sentence!
                  </p>
                </div>
              )}

              {/* Optional Style Improvement Callout (Blue Underline) */}
              {selectedStyleTip && (
                <div
                  id="style-tip-panel"
                  className="rounded-xl border border-sky-300 bg-sky-50/80 p-3.5 text-xs text-sky-950"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold uppercase tracking-wide">
                      Optional Writing Tip · {selectedStyleTip.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleSelectStage(selectedStyleTip.stageId)
                        }
                        className="rounded-lg bg-[#1E3A5F] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#152B47]"
                      >
                        Practice This Dimension
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedStyleTip(null)}
                        className="rounded px-1.5 py-0.5 font-semibold hover:bg-sky-200/60"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-[#1C2430]">
                    {selectedStyleTip.guidingQuestion}
                  </p>
                </div>
              )}
            </div>
          )}
          </section>
        </div>

        {/* Right Column: Live Sentence Evolution + Paragraph Assembly Bank */}
        <div className="space-y-6 lg:col-span-5">
          <SentenceEvolutionTracker
            sentenceNumber={sentenceNumber}
            stages={stages}
            currentStage={activeStretcher.currentStage}
            isSentenceComplete={activeStretcher.isSentenceComplete}
            evolution={activeStretcher.evolution}
            skippedStages={skippedStages}
          />

          <ParagraphAssemblyBank
            sentences={assembledSentences}
            activeDraft={activeStretcher.draft}
            isSentenceComplete={activeStretcher.isSentenceComplete}
            onMoveSentence={handleMoveAssembledSentence}
            onDeleteSentence={handleDeleteAssembledSentence}
          />
        </div>
      </div>
    </div>
  );
}
