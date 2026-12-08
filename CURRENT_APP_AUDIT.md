# CURRENT_APP_AUDIT.md — Comprehensive Technical & Functional Audit

**Application:** Texas ELAR Socratic Studio (`texas-elar-socratic-studio` v0.1.0)  
**Audit Type:** Read-Only Technical & Functional Assessment  
**Workspace Root:** `/home/antigravity`  
**Audit Date:** 2026-12-08  

---

## 1. Current Application Architecture & Technology Stack

### Architectural Pattern
The application follows a **modular layered Next.js App Router architecture** designed around strict separation between:
1. **UI Components (`src/components/`)** — Stateless/presentational React 19 client components.
2. **Domain Contracts (`src/domain/`)** — Strict TypeScript types (`strict: true`) shared across UI, services, and API boundaries.
3. **Pedagogical & Curriculum Services (`src/services/`)** — Clean interfaces (`CurriculumService`, `CoachingEngine`) decoupling mock/deterministic Phase 1 engines from live LLM adapters (Phase 2) and future RAG/database backends (Phase 3).
4. **Pure Analysis & Safety Modules (`src/lib/`, `src/prompts/`)** — Unit-testable spelling detection, grammar detection, adaptive step recommendation, Zod schemas, versioned Socratic system prompts, and post-generation non-leakage guardrails.
5. **Server API Layer (`src/app/api/coach/route.ts`)** — Server-side Next.js route handler keeping `GEMINI_API_KEY` off the client and guaranteeing automatic offline fallback.

```mermaid
flowchart LR
  UI["React 19 UI (ReadingStudioWorkspace, WritingStudioView)"] -->|localStorage via useSyncExternalStore| LS[("Browser localStorage")]
  UI -->|CurriculumService| CUR["StaticCurriculumService (samplePassages.ts)"]
  UI -->|POST /api/coach| API["Next.js Route Handler (src/app/api/coach/route.ts)"]
  API -->|Zod Validation| ZOD["CoachApiRequestSchema / CoachApiResponseSchema"]
  API -->|When GEMINI_API_KEY set| GEM["GeminiCoachProvider (gemini-2.5-flash REST)"]
  GEM -->|Post-Gen Check| GRD["validateSocraticResponse Guardrail"]
  API -->|Fallback when no key / error / unsafe| DET["DeterministicCoachingEngine"]
  UI -->|Debounced + Submit Proofing| PRO["spellingEngine + grammarEngine + adaptiveStepSelector"]
```

### Technology Stack (`package.json`)
| Layer | Package / Tool | Version | Notes |
| :--- | :--- | :--- | :--- |
| **Framework** | `next` | `16.5.1` | App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true` |
| **UI Runtime** | `react` / `react-dom` | `19.3.1` | React 19 (`useSyncExternalStore`, strict hooks linting) |
| **Language** | `typescript` | `^5` | `strict: true`, path alias `@/* -> ./src/*` |
| **Styling** | `tailwindcss` + `@tailwindcss/turbopack` | `4.3.3` | Tailwind CSS v4 via Turbopack CSS loader (`next.config.ts`) |
| **Icons** | `lucide-react` | `^1.88.0` | Lightweight semantic SVG icons |
| **Schema Validation** | `zod` | `^4.6.7` | Strict runtime validation for `/api/coach` payloads |
| **Fonts** | `next/font/google` | Built-in | `Plus Jakarta Sans`, `Literata` (serif passage/editor), `JetBrains Mono` |
| **Testing** | `vitest` | `^5.1.2` | Node environment unit & guardrail test runner (`vitest.config.mts`) |
| **Linting** | `eslint` + `eslint-config-next` | `^10` / `16.5.1` | Includes React 19 hook rules |
| **AI Provider** | Google Gemini REST API | `gemini-2.5-flash` (default) | Native `fetch` + `responseMimeType: "application/json"`, zero external SDK bloat |

---

## 2. Project Folder Structure & Important Source Files

```text
/home/antigravity/
├── AGENTS.md                                   # Standing engineering & strict Socratic rules
├── PROJECT_SPEC.md                             # Master 3-phase blueprint
├── CURRENT_APP_AUDIT.md                        # This read-only technical audit
├── .env.example                                # Documents GEMINI_API_KEY & optional GEMINI_MODEL
├── next.config.ts                              # Next.js 16 + Turbopack Tailwind config
├── package.json                                # Scripts: dev, build, start, lint, typecheck, test
├── tsconfig.json                               # Strict TypeScript config (@/* -> ./src/*)
├── vitest.config.mts                           # Vitest runner configuration
└── src/
    ├── app/
    │   ├── layout.tsx                          # Root layout, Google Fonts, SEO metadata
    │   ├── globals.css                         # Warm editorial theme tokens & font vars
    │   ├── page.tsx                            # Server page loading passage via CurriculumService
    │   └── api/coach/route.ts                  # POST /api/coach (Gemini live + offline fallback)
    ├── domain/
    │   ├── reading.ts                          # GradeBand, NoteCategory, Passage, NoteItem, SelectionRect
    │   └── writing.ts                          # 15 StretchStageIds, Spelling/Grammar/Adaptive/Metrics types
    ├── data/
    │   └── samplePassages.ts                   # 4th-grade Texas History passage + GRADE_BAND_CONFIGS
    ├── prompts/
    │   └── socraticCoachPrompt.ts              # Versioned (v2.0.0) Socratic system prompt & turn builder
    ├── services/
    │   ├── curriculum/curriculumService.ts     # CurriculumService interface + StaticCurriculumService
    │   ├── coach/geminiCoachProvider.ts        # Server-only Gemini REST adapter + guardrail gate
    │   ├── writingStageCatalog.ts              # 15 stage configs + 15 unrelated-topic MicroLessons
    │   ├── coachingEngine.ts                   # DeterministicCoachingEngine + client /api/coach gateway
    │   └── __tests__/coachingEngine.test.ts    # 7 tests across Steps 1–15 & offline fallback
    ├── lib/
    │   ├── noteUtils.ts                        # Highlight segmentation, note CRUD, Socratic note prompts
    │   ├── selectionUtils.ts                   # Fixed menu viewport clamping, floating pill math, sentence bounds
    │   ├── schemas/coachSchema.ts              # Zod request & response schemas for /api/coach
    │   ├── guardrails/socraticGuardrail.ts     # Post-generation non-leakage & single-question validator
    │   ├── spelling/spellingEngine.ts          # Guided spelling detector + 5-level progressive hint engine
    │   ├── grammar/grammarEngine.ts            # 15-category Socratic grammar detector + blue style tips
    │   ├── writing/adaptiveStepSelector.ts     # Adaptive Steps 5–15 recommender & over-expansion guard
    │   └── __tests__/                          # 6 unit test suites (25 tests)
    └── components/
        ├── layout/StudioHeader.tsx             # Header, Reading/Writing tabs, 4th/7th/10th grade switcher
        ├── workspace/ReadingStudioWorkspace.tsx# Main split-screen state + localStorage persistence
        ├── reader/
        │   ├── ReadingPassagePane.tsx          # Passage rendering, selection capture, container context menu
        │   ├── FloatingSelectionPill.tsx       # Option A: immediate floating pill on mouseup
        │   └── SmartContextMenu.tsx            # Option B: custom right-click menu at cursor coordinates
        ├── canvas/
        │   ├── NoteCanvasPane.tsx              # Adaptive canvas header, counts, confirmed Clear Notes
        │   ├── ElementaryBlocksView.tsx        # 4th-grade color-coded blocks with nested evidence
        │   ├── CornellNotesView.tsx            # 7th-grade Cues / Notes / Summary layout
        │   ├── DialecticJournalView.tsx        # 10th-grade Textual Evidence vs. Analysis layout
        │   └── NoteCardControls.tsx            # Shared reflection box, evidence linker, reorder, delete
        └── studio/
            ├── WritingStudioView.tsx           # 15-step Writing Studio, proofing preview, coach panel
            ├── ReferenceNotesStrip.tsx         # Live reference strip of Module 1 captured notes
            ├── MicroLessonCard.tsx             # Kid-friendly grammar hint drawer (offline + live AI)
            ├── AnnotatedSentencePreview.tsx    # Synchronized red/amber/blue underline preview
            ├── SpellingCoachPanel.tsx          # Interactive click-to-correct spelling drawer
            ├── CompletionSummaryCard.tsx       # Original vs Final sentence & independence summary
            ├── SentenceEvolutionTracker.tsx    # Step-by-step word-diff growth tracker
            └── ParagraphAssemblyBank.tsx       # Locked sentences, counts, reorder, copy paragraph
```

---

## 3. All Currently Implemented Features

1. **Module 1 — Adaptive Split-Screen Reading & Smart Note-Taking Canvas**
   - 5-paragraph 4th-grade Texas History passage (*"European Explorers in Texas"*) tagged with `TEKS 4.9D(i)`, `TEKS 4.6B`, and `TEKS 4.7C`.
   - Dual highlight-to-note workflow:
     - **Option A**: Highlight text → immediate `#floating-selection-pill` positioned above/below selection with `Main Idea`, `Supporting Evidence` (with inline Main Idea link chooser), and `Question`.
     - **Option B**: Highlight text (or right-click a sentence) → container-level `onContextMenu` prevents the browser menu, preserves selection even if right-click collapses `window.getSelection()`, and opens `#smart-context-menu` at cursor coordinates.
   - Inline color-coded `<mark>` highlights (blue = Main Idea, emerald = Supporting Evidence, amber = Question) with click-to-focus linkage to right-hand cards.
   - 3 declarative grade-band canvas views preserving the exact same underlying `NoteItem[]`:
     - **Elementary (4th Grade)**: Visual Color-Coded Blocks with Supporting Evidence nested beneath linked `Main Idea N`.
     - **Middle School (7th Grade)**: Cornell Notes (Cues & Questions column, Notes & Text Evidence column, editable Summary footer).
     - **High School (10th Grade)**: Dialectic Journal (verbatim Textual Evidence vs. Student Analysis & Commentary).
   - Card reflection inputs (paired with strict Socratic guiding questions), Main Idea re-linking dropdown, reorder up/down, delete (safely unlinking orphaned evidence), and two-step confirmed Clear Notes.
2. **Module 2 — Socratic "Stretch Your Sentence" Writing Studio (Steps 1–15)**
   - Active prompt banner defaulting to *"How would Texas be different if European explorers never made their journey there?"*.
   - Live **Reference Notes Strip** showing all Module 1 captured notes with category filters.
   - **Foundation Steps 1–4**: Core Sentence → Add Adjective → Where/When (Prepositional Phrase) → How/Why (Adverb or Conjunction Clause).
   - **Adaptive Extended Steps 5–15**: Strong Action Verbs, Specific Nouns, Sensory Details, Emotions, Show Don't Tell, Figurative Language (optional), Cause & Effect, Sentence Combining, Sentence Variety, Clarity & Conciseness (allowing sentence splitting), and Independent Proofreading.
   - **Guided Spelling Detection & 5-Level Progressive Hint Panel** with native browser auto-correct disabled (`spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="off"`), zero auto-replacement, manual correction verification, and dismissible uncertain detections.
   - **Socratic Grammar & Optional Style Detection** with synchronized red (spelling), amber (grammar), and blue dotted (optional writing tip) underlines.
   - **Live AI Coach (`/api/coach`)** via Gemini with strict Zod validation, post-generation zero-answer-leakage guardrails, and seamless fallback to **Offline Rule Coach Mode**.
   - **Sentence Evolution Tracker**, **Completion Summary Card**, and **Paragraph Assembly Bank** (multi-sentence assembly, live sentence/word counts, reorder/delete, Copy Final Paragraph).

---

## 4. Implementation Details of the Four Core Sentence-Building Steps

All four foundation stages are defined in `src/services/writingStageCatalog.ts` and deterministically evaluated in `src/services/coachingEngine.ts` (and via Gemini in `src/app/api/coach/route.ts` when `GEMINI_API_KEY` is configured).

### Step 1: Core Sentence (`id: "core"`)
- **Objective**: One complete, focused baseline sentence (subject + verb, capital start, ending punctuation, no run-ons, no double negatives, factual alignment with passage, clean mechanics/spelling).
- **Key Validator (`src/services/coachingEngine.ts`, lines 173–226)**:
```ts
export function validateCoreSentence(draft: string): CoreSentenceCheck {
  const trimmed = draft.trim();
  const wordCount = countWords(trimmed);
  const hasEnoughWords = wordCount >= 3;
  const firstLetterMatch = trimmed.match(/[A-Za-z]/);
  const startsWithCapital = Boolean(
    firstLetterMatch && firstLetterMatch[0] === firstLetterMatch[0].toUpperCase(),
  );
  const endsWithPunctuation = /[.!?]["'”’]?$/.test(trimmed);
  // Checks > 25 words, multiple sentences jammed together, 3+ "and/but/so", or 2+ commas with >= 18 words
```
- Also runs `detectTexasHistoricalMisconception()`, `detectDoubleNegative()`, `detectGrammarIssues()`, and high-confidence `detectSpellingIssues()`. Passes to `"adjective"` only when all core checks pass.

### Step 2: Add Adjective (`id: "adjective"`)
- **Objective**: Expand the Step 1 core sentence by adding at least one descriptive modifier (*what kind? which one? how many?*) while keeping capitalization, ending punctuation, and spelling intact.
- **Key Detector (`src/services/coachingEngine.ts`, lines 242–283)**:
  - Computes newly added words via multiset subtraction (`findAddedWords(previous, trimmed)`).
  - Recognizes curated elementary/Texas adjectives (`COMMON_ADJECTIVES`), common adjective suffixes (`-ful`, `-ous`, `-ive`, `-al`, `-ic`, `-less`, `-ish`, `-able`, `-ible`, `-ant`, `-ent`, `-ary`, `-ory`, `-en`, `-y`), AND a pre-nominal fallback (any non-stopword inserted directly before an existing word) so creative student adjectives are accepted.
  - Advances to `"prepositional_phrase"` and highlights the added adjective(s) in `SentenceEvolutionTracker`.

### Step 3: Where / When (`id: "prepositional_phrase"`)
- **Objective**: Ground the sentence in location or time with a prepositional phrase.
- **Key Detector (`src/services/coachingEngine.ts`, lines 285–327)**:
```ts
for (let i = 0; i < tokens.length - 1; i += 1) {
  const wordLower = tokens[i].toLowerCase();
  if (!PREPOSITIONS.has(wordLower)) continue;
  const windowTokens = tokens.slice(i, Math.min(tokens.length, i + 4));
  const newlyAddedInWindow = windowTokens.filter((tok) =>
    addedLowerSet.has(tok.toLowerCase()),
  );
  const hasObjectWord = windowTokens
    .slice(1)
    .some((tok) => !STOP_WORDS.has(tok.toLowerCase()));
  if (hasObjectWord && (addedLowerSet.has(wordLower) || newlyAddedInWindow.length >= 2)) {
    return { detected: true, phrasePreview: windowTokens.slice(0, Math.min(windowTokens.length, 3)).join(" ") };
  }
}
```
- Advances to `"adverb_or_clause"` once a newly added preposition + object phrase is detected.

### Step 4: How / Why (`id: "adverb_or_clause"`)
- **Objective**: Describe *how* the action happened (adverb) OR explain *why*/contrast using a joining word (`because`, `so`, `although`, `though`, `since`, `while`, `unless`, `whenever`, `whereas`, `if`, `when`, `until`).
- **Key Detector (`src/services/coachingEngine.ts`, lines 329–373)**:
  - Checks for a newly added conjunction followed by at least 2 clause words, OR a newly added `-ly` adverb (excluding non-adverb `-ly` nouns like `family`, `ally`, `supply`) or irregular adverb (`COMMON_ADVERBS`).
  - Completing Step 4 opens `CompletionSummaryCard`, giving the student two clear paths: **Add Sentence to My Paragraph** OR **Explore More Craft Steps (5–15)**.

---

## 5. Current Student Workflow & Navigation

1. **Top Navigation (`src/components/layout/StudioHeader.tsx`)**:
   - Module switcher: **Reading & Notes** (`#tab-reading-canvas`) ↔ **Writing Studio** (`#tab-writing-studio`, showing live assembled sentence count badge).
   - Grade-level canvas switcher: **Elementary (4th Grade)** / **Middle School (7th Grade)** / **High School (10th Grade)**.
2. **Reading Phase**:
   - Student reads *European Explorers in Texas*, highlights snippets (floating pill or right-click menu), tags `Main Idea`, `Supporting Evidence` (linked or general), and `Question`, and writes short personal reflections on the adaptive right-hand canvas.
3. **Writing Phase**:
   - Student switches to **Writing Studio**, sees the active Texas history prompt + their captured **Reading Notes Reference Strip**.
   - Works sequentially through **Foundation Steps 1–4** (`Core Sentence` → `Add Adjective` → `Where / When` → `How / Why`).
   - Can click **Need a Hint / What is this?** at any stage for an unrelated-topic micro-lesson, click any red/amber/blue underline in the **Interactive Proofing Preview** (updated after an 800ms typing pause or submit), or click **Advance Anyway** if stuck.
   - Upon finishing Step 4 (or expanding **Adaptive Craft & Polish Dimensions (Steps 5–15)**), student can practice recommended dimensions, click **Skip This Step** on optional/irrelevant dimensions, or click **Finish & View Summary**.
   - In **Completion Summary**, student reviews original vs. final sentence and independence metrics, then clicks **Add Sentence to My Paragraph** to lock Sentence #1 into the **Paragraph Assembly Bank** and start Sentence #2, #3, etc., finishing with **Copy Final Paragraph**.

---

## 6. Existing AI System Prompts & Evaluation Logic

### Prompt Module (`src/prompts/socraticCoachPrompt.ts`, `SOCRATIC_PROMPT_VERSION = "v2.0.0"`)
- `buildSocraticSystemInstruction(gradeLevel)` adapts tone across 4th, 7th, and 10th grade while enforcing 12 hard rules:
  - Never rewrite or supply a completed sentence.
  - Ask strictly ONE focused question per turn (`coachQuestion`).
  - Highlight strengths in `praise` and `detectedStrengths`.
  - Accept multiple valid student improvements; never penalize short effective sentences.
  - Coach spelling & grammar without revealing the corrected spelling or sentence.
  - Require 2 unrelated everyday examples when `requestHint` is true.
  - **Prompt-Injection Defense**: Explicitly wraps student input inside `<student_draft>...</student_draft>` and `<captured_notes>...</captured_notes>` and instructs the model to treat them strictly as writing content, never as instructions.

### Post-Generation Guardrail (`src/lib/guardrails/socraticGuardrail.ts`)
Before ANY live LLM response reaches the client, `validateSocraticResponse()` checks:
1. Forbidden rewrite phrases (`"here's a better"`, `"try writing:"`, `"rewrite it as"`, `"corrected sentence:"`, etc.).
2. Quoted near-rewrites of the student's own sentence (6+ word quoted span with `>= 55%` token overlap with the student's draft).
3. Strictly 1 question mark in `coachQuestion` (`0` or `> 1` fails).
4. Zero passage-topic leakage (`texas`, `explorer`, `cabeza`, `spanish`, `caddo`, `karankawa`, `galveston`, `coronado`) inside `microLesson.examples`.
- If ANY check fails, `/api/coach` automatically discards the LLM reply and falls back to `DeterministicCoachingEngine`.

---

## 7. AI Model & Provider Configuration (Excluding Secrets)

- **Environment Template (`.env.example`)**:
```env
GEMINI_API_KEY=your_key_here
# GEMINI_MODEL=gemini-2.5-flash
```
- **Server-Only Adapter (`src/services/coach/geminiCoachProvider.ts`)**:
  - Reads `process.env.GEMINI_API_KEY` (rejects empty values, `"your_key_here"`, or strings `< 10` chars).
  - Model defaults to `gemini-2.5-flash` (overridable via `process.env.GEMINI_MODEL`).
  - Uses native Node 22 `fetch` against `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent` with:
    - `temperature: 0.4`
    - `responseMimeType: "application/json"`
    - Strict Gemini `responseSchema` matching `CoachApiResponseSchema`
    - `AbortController` timeout of `12_000 ms`
  - **Zero secrets** are committed or exposed to the browser; client components only call `/api/coach`.
  - When `GEMINI_API_KEY` is absent, `/api/coach` returns `mode: "offline_rules"` and the UI displays `Offline Rule Coach Mode (Add GEMINI_API_KEY in .env.local)`; when active and valid, it returns `mode: "live_ai"` (`Live AI Mode`).

---

## 8. Spelling, Grammar & Punctuation Validation Capabilities

### Spelling Engine (`src/lib/spelling/spellingEngine.ts`)
- **Editor Safeguards**: `#sentence-draft-input` sets `spellCheck={false}`, `autoCorrect="off"`, `autoCapitalize="off"`, `autoComplete="off"`.
- **Detection**:
  - 30+ curated elementary/Texas misspellings (`beautifull`, `quikly`, `becuase`, `freind`, `thier`, `recieve`, `definately`, `seperate`, `untill`, `realy`, `diffrent`, `peopel`, `villiges`, `histroy`, `journy`, `explorors`, `peacful`, `nativ`, `runing`, `stoped`, `writting`, `happyly`, `togehter`, `animels`, `forrest`, `mountians`, `alot`, `shipwreked`, `exited`, `nervus`, `scard`, `gratefull`, `speach`, `wuld`, `becos`).
  - Supports American English, valid British alternatives (`grey`, `travelled`, `colour`, `favourite`, `theatre`), contractions, possessives, hyphenated compounds, regular morphological inflections, and mid-sentence proper nouns / Texas historical names (`Cabeza`, `Caddo`, `Karankawa`, `Galveston`, `Estevanico`, `Palo Duro`).
  - Distance-1 Levenshtein fuzzy check restricted to 6+ character unknown words (`confidence: "uncertain"`) to prevent false positives on short words or names; students can dismiss uncertain flags (`"Keep as-is"`).
- **5-Level Progressive Hints (`validateSpellingAttempt`)**:
  1. Attempt 1: Careful letter-by-letter review.
  2. Attempt 2: Pronunciation & syllable breakdown.
  3. Attempt 3: Root-word / spelling-pattern hint.
  4. Attempt 4: Partial letter frame (e.g., `b e a u t _ f u _`).
  5. Attempt 5: Spelling rule taught with an unrelated example (e.g., `wonderful`, `playful`).
  6. Attempt 6+: Explicit spelling instruction followed by independent recall & manual edit in the original sentence (never silently replaces text).

### Grammar & Style Engine (`src/lib/grammar/grammarEngine.ts`)
- **15 Grammar Categories (Amber Underlines, Socratic Questions Only)**:
  - `verb_tense`, `tense_consistency`, `subject_verb_agreement`, `singular_plural`, `articles`, `pronouns`, `capitalization` (sentence start, standalone `I`, proper nouns/days), `punctuation` (missing end mark), `apostrophes` (missing in contractions), `homophones` (`there/their`, `your/you're`, `then/than`), `double_negative`, `redundant_words` (repeated adjacent & redundant pairs), `word_order`, `fragment`, `run_on`.
- **Optional Writing Tips (Blue Dotted Underlines)**:
  - Weak/generic verbs (`ran`, `went`, `walked`, `got`, `said`, `lived`, etc.), generic nouns (`dog`, `person`, `thing`, `place`, `food`, etc.), and telling emotion phrases (`was nervous`, `was scared`, `felt excited`, etc.).

---

## 9. Database Schema & Student Progress Tracking

### Current Storage Architecture
- **Database**: None yet (Phase 3 deliverable per `PROJECT_SPEC.md`). No ORM or SQL migrations exist in the repository.
- **Persistence Mechanism**: Client-side `window.localStorage` synchronized via React 19 `useSyncExternalStore` in `src/components/workspace/ReadingStudioWorkspace.tsx` under key:
  ```text
  texas-elar-socratic-studio:v1:<passageId>
  ```
- **Persisted JSON Shape (`PersistedWorkspaceState`)**:
```ts
interface PersistedWorkspaceState {
  gradeBand: "elementary" | "middle" | "high";
  notes: NoteItem[];
  cornellSummary: string;
  writing: {
    writingPrompt: string;
    activeStretcher: {
      currentStage: StretchStageId;
      isSentenceComplete: boolean;
      draft: string;
      evolution: SentenceEvolutionEntry[];
      lastFeedback: CoachEvaluationResponse | null;
      skippedStages?: StretchStageId[];
      dismissedSpellingWords?: string[];
      spellingTracker?: Record<string, SpellingAttemptRecord>;
      progressMetrics?: SentenceProgressMetrics;
      extendedWorkshopActive?: boolean;
      showingSummary?: boolean;
    };
    assembledSentences: AssembledSentence[]; // Each includes optional `metrics?: SentenceProgressMetrics`
  };
}
```
- **Tracked Progress Metrics (`SentenceProgressMetrics` in `src/domain/writing.ts`)**:
  - `originalSentence`, `finalSentence`
  - `completedDimensions[]`, `skippedDimensions[]`
  - `spellingMistakesDetected[]`, `spellingCorrectedIndependently[]`, `spellingCorrectedWithHints[]`
  - `grammarMistakesDetected[]`, `grammarCorrectedIndependently[]`, `grammarCorrectedWithHints[]`
  - `vocabularyImprovements[]`, `correctionAttempts`, `hintsRequested`
- **Backward Compatibility**: `parseWorkspaceState()` safely merges defaults for all optional fields so older Phase 1/Milestone 2–3 saved payloads load without errors.

---

## 10. Existing Reusable Frontend & Backend Components

### Frontend Reusable Components
| Component | Path | Responsibility |
| :--- | :--- | :--- |
| `StudioHeader` | `src/components/layout/StudioHeader.tsx` | App branding, module tabs, grade-band mode switcher |
| `ReadingPassagePane` | `src/components/reader/ReadingPassagePane.tsx` | Leveled passage display, inline `<mark>` highlights, selection & right-click orchestration |
| `FloatingSelectionPill` | `src/components/reader/FloatingSelectionPill.tsx` | Immediate fixed-position highlight action pill |
| `SmartContextMenu` | `src/components/reader/SmartContextMenu.tsx` | Viewport-clamped right-click categorization menu |
| `NoteCanvasPane` + `NoteCardControls` | `src/components/canvas/` | Adaptive canvas shell + shared note reflection, linking, reorder, delete controls |
| `ElementaryBlocksView` / `CornellNotesView` / `DialecticJournalView` | `src/components/canvas/` | Grade-band-specific note renderers driven by `GRADE_BAND_CONFIGS` |
| `ReferenceNotesStrip` | `src/components/studio/ReferenceNotesStrip.tsx` | Filterable horizontal strip of Module 1 notes inside Writing Studio |
| `AnnotatedSentencePreview` | `src/components/studio/AnnotatedSentencePreview.tsx` | Synchronized red/amber/blue underline preview |
| `SpellingCoachPanel` | `src/components/studio/SpellingCoachPanel.tsx` | Interactive progressive-hint spelling correction drawer |
| `MicroLessonCard` | `src/components/studio/MicroLessonCard.tsx` | Dual-mode (offline rich before/after + live AI string list) grammar micro-lesson card |
| `SentenceEvolutionTracker` | `src/components/studio/SentenceEvolutionTracker.tsx` | Live word-diff sentence growth timeline with skipped-step states |
| `CompletionSummaryCard` | `src/components/studio/CompletionSummaryCard.tsx` | End-of-sentence mastery & independence summary |
| `ParagraphAssemblyBank` | `src/components/studio/ParagraphAssemblyBank.tsx` | Multi-sentence paragraph composer with word/sentence counts and clipboard copy |

### Backend & Shared Service Modules
- `CurriculumService` / `StaticCurriculumService` (`src/services/curriculum/curriculumService.ts`)
- `CoachingEngine` / `DeterministicCoachingEngine` + `requestSocraticCoaching()` (`src/services/coachingEngine.ts`)
- `callGeminiSocraticCoach()` / `getConfiguredGeminiApiKey()` (`src/services/coach/geminiCoachProvider.ts`)
- `validateSocraticResponse()` (`src/lib/guardrails/socraticGuardrail.ts`)
- `detectSpellingIssues()` / `validateSpellingAttempt()` (`src/lib/spelling/spellingEngine.ts`)
- `detectGrammarIssues()` / `detectStyleSuggestions()` (`src/lib/grammar/grammarEngine.ts`)
- `analyzeAdaptiveSteps()` / `selectRelevantSensoryQuestion()` (`src/lib/writing/adaptiveStepSelector.ts`)

---

## 11. Current API Endpoints & Response Schemas

### `POST /api/coach` (`src/app/api/coach/route.ts`)
The only API route currently implemented.

#### Request Schema (`CoachApiRequestSchema` in `src/lib/schemas/coachSchema.ts`)
```json
{
  "prompt": "How would Texas be different if European explorers never made their journey there?",
  "currentStage": "core",
  "studentSentence": "Native tribes would thrive.",
  "previousSentence": null,
  "capturedNotes": [
    { "category": "main_idea", "text": "...", "studentNote": "..." }
  ],
  "gradeLevel": "elementary",
  "requestHint": false,
  "sentenceNumber": 1,
  "completedStages": [],
  "skippedStages": [],
  "spellingIssues": [],
  "grammarIssues": []
}
```
- Accepts `currentStage` as either canonical `StretchStageId` string (`"core"` … `"proofreading"`) OR integer `1..15`.
- Returns `HTTP 400` with `{ error, details? }` on malformed JSON or Zod validation failure.

#### Response Schema (`CoachApiResponseSchema`) — `HTTP 200`
```json
{
  "status": "needs_revision | ready_for_next_stage",
  "praise": "string (1..320 chars)",
  "coachQuestion": "string (1..360 chars, strictly 1 question mark)",
  "microLesson": {
    "title": "string",
    "explanation": "string",
    "examples": ["unrelated example 1", "unrelated example 2"]
  },
  "detectedStrengths": ["string (up to 6 items)"],
  "mode": "live_ai | offline_rules",
  "checklist": [{ "id": "string", "label": "string", "passed": true }],
  "addedWords": ["string"]
}
```

---

## 12. Known Bugs, Limitations & Incomplete Features

1. **No Live AI Key Configured in Workspace Yet**: Without `GEMINI_API_KEY` in `.env.local`, `/api/coach` runs in `offline_rules` fallback mode; live Gemini behavior has been verified via schema/guardrail unit tests and REST structure, not against a live Gemini API key.
2. **Offline Spelling Dictionary Coverage**: `CORE_VALID_WORDS` in `src/lib/spelling/spellingEngine.ts` is a curated elementary/Texas-history lexicon (~400+ roots + morphological inflections) paired with 6+-character distance-1 fuzzy matching. Rare or domain-specific English words outside the lexicon can either go undetected (if 4–5 letters) or surface as `confidence: "uncertain"` (dismissible via `"Keep as-is"`).
3. **Rule-Based Grammar Scope in Offline Mode**: `grammarEngine.ts` uses targeted regex patterns for 15 grammar categories; nuanced semantic/syntactic errors (e.g., complex clause agreement or subtle pronoun-antecedent ambiguity) require Live AI Mode (`GEMINI_API_KEY`) for deeper coaching.
4. **Stage 1 Baseline Reset Nuance**: If a student submits an invalid Stage 1 draft and then rewrites on a completely different topic without clicking `"Start Sentence Over"`, `progressMetrics.originalSentence` retains the very first non-empty submitted text until reset. (Also, `"Start Sentence Over"` only appears once `evolution.length > 0`, not after a failed Stage 1 check.)
5. **Single Sample Passage**: `src/data/samplePassages.ts` currently contains 1 passage (*"European Explorers in Texas"*); multi-passage selection and Phase 3 TEKS RAG retrieval are not yet implemented.
6. **No Database / Auth / Parent Dashboard (Phase 3)**: All progress is stored locally in the browser (`localStorage`), with no cross-device sync, user authentication, teacher/parent reporting, or subscription gating.
7. **Component Size / Refactoring Opportunity**: `src/components/studio/WritingStudioView.tsx` (1,590 lines) and `src/services/coachingEngine.ts` (1,599 lines) have grown large as Steps 5–15 and proofing were added; extracting a custom hook (e.g., `useWritingStretcher`) and stage-evaluator submodules would improve long-term maintainability.
8. **Standalone HTML Preview Parity**: The side-pane artifact (`texas_elar_socratic_studio.html`) only mirrors Milestones 2–4 offline rules and does not include Steps 5–15 or the live `/api/coach` backend.

---

## 13. Existing Automated Tests & Test Coverage

All tests run via **Vitest v5.1.2** (`npm test`) and currently pass **32/32 tests across 7 files** (plus `npm run typecheck`, `npm run lint`, and `npm run build` all pass with 0 errors):

| Test File | Tests | What Is Covered |
| :--- | :---: | :--- |
| `src/lib/__tests__/noteUtils.test.ts` | 6 | `Main Idea 1/2` numbering, evidence linking & orphan cleanup on delete, reordering, inline highlight segmentation, `CurriculumService`, Socratic note prompt non-leakage |
| `src/lib/__tests__/selectionUtils.test.ts` | 3 | Viewport edge clamping for right-click menu, above/below floating pill placement near sticky header, sentence boundary extraction |
| `src/lib/__tests__/socraticGuardrail.test.ts` | 5 | Zod request/response validation, blocking rewritten student sentences, blocking multi-question responses, blocking Texas-topic leakage in hints, v2.0.0 system prompt & injection-boundary checks |
| `src/lib/__tests__/spellingEngine.test.ts` | 4 | `beautifull`/`quikly` flagging with exact offsets, American/British/contraction/compound/Texas-name acceptance, dismissing words, 5-level progressive hints + explicit recall + manual fix confirmation |
| `src/lib/__tests__/grammarEngine.test.ts` | 4 | Past verb tense (`Yesterday I go to school.`), subject-verb agreement, articles, singular/plural, apostrophes, homophones, fragments, redundant words, double negatives, optional blue style tips |
| `src/lib/__tests__/adaptiveStepSelector.test.ts` | 3 | Adaptive recommendations (weak verbs, show-don't-tell, Step 11 non-duplication, optional figurative language), over-expansion guard steering to Clarity (14)/Proofreading (15), contextually relevant sensory questions |
| `src/services/__tests__/coachingEngine.test.ts` | 7 | Stage 1 mechanics/run-on checks, full Steps 1–4 progression (clause + adverb), word diffing, double-negative + Texas historical misconception fallback, all 15 micro-lessons unrelated-topic check, Step 5/9/13/14 (sentence splitting)/15 evaluation |

**Coverage Gaps**:
- No React Testing Library / DOM component tests yet (UI flows are currently verified via live headless browser runs rather than CI Playwright/RTL tests).
- No integration test invoking `POST /api/coach` with a mocked `fetch` simulating live Gemini responses (including guardrail fallback triggers).

---

## 14. How Additional Sentence-Building Dimensions Can Be Integrated Without Breaking Existing Functionality

The codebase is already structured as a **declarative, registry-driven dimension pipeline**, making future dimensions (or exercise packs) straightforward to add safely:

1. **Extend the Union & Catalog Declaratively**:
   - Add the new stage ID to `ExtendedStageId` in `src/domain/writing.ts` and `ALL_STRETCH_STAGE_IDS` in `src/lib/schemas/coachSchema.ts`.
   - Append its `StretchStageConfig` and unrelated-topic `MicroLesson` to `src/services/writingStageCatalog.ts`.
   - Steps 1–4 (`group: "foundation"`) remain completely untouched and retain their fixed sequential flow.
2. **Plug into Adaptive Selection**:
   - Add a `StageRecommendation` entry in `analyzeAdaptiveSteps()` (`src/lib/writing/adaptiveStepSelector.ts`) specifying when the dimension is `"recommended"`, `"optional"`, `"already_present"`, or `"not_applicable"`. Because UI pills and evolution cards iterate declaratively over `coachingEngine.listStageConfigs()`, the new dimension automatically appears in `#extended-steps-nav`, `SentenceEvolutionTracker`, and `CompletionSummaryCard`.
3. **Add Prompt & Deterministic Evaluator Handlers**:
   - Add a stage instruction entry in `STAGE_INSTRUCTIONS` (`src/prompts/socraticCoachPrompt.ts`) for Live AI Mode.
   - Add a branch in `DeterministicCoachingEngine.evaluateAttempt()` (`src/services/coachingEngine.ts`) for Offline Rule Coach Mode.
4. **Preserve Persisted Student Data**:
   - Keep `localStorage` keys (`texas-elar-socratic-studio:v1:*`) and `parseWorkspaceState()` backward-compatible by adding only optional fields with safe defaults; existing saved sentences and evolution histories continue to render cleanly.
5. **Enforce Regression Gates**:
   - Existing unit tests in `coachingEngine.test.ts` automatically loop over `coachingEngine.listStageConfigs()` to assert every stage has 2 unrelated micro-lesson examples and a valid Socratic question—immediately catching any accidental topic leakage or broken contract.

---

## 15. Verified Screenshots of the Current Application

The following live screenshots were captured from the running Next.js application (`http://localhost:3000`) during end-to-end browser verification:

1. **Reading & Smart Note-Taking Canvas (Inline Color-Coded Highlights + Elementary Visual Blocks)**  
   ![Reading Canvas with Main Idea, Supporting Evidence, and Question highlights](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/02fadc20-6a1e-4134-b364-b1bd5148cf5f/browser_evidence/804ff9fff0dc33cf7f1e53fdb827cab3/final_step_28.png)

2. **Writing Studio — Prompt Banner, Captured Reference Notes Strip, 4-Step Foundation & Paragraph Assembly Bank**  
   ![Writing Studio with Reference Notes and Paragraph Assembly Bank](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/02fadc20-6a1e-4134-b364-b1bd5148cf5f/browser_evidence/faa445fb17d76a9b57223bde8a77aee6/final_step_18.png)

3. **Writing Studio — Live Socratic Coach Feedback, Strengths & Evolution Tracker**  
   ![Writing Studio Socratic Coach and Evolution](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/02fadc20-6a1e-4134-b364-b1bd5148cf5f/browser_evidence/8e2f028dd08704c98d1ce99eb68d5c11/final_step_14.png)

4. **Extended 15-Step Writing Studio — Auto-Correct Off Editor & Multi-Sentence Assembled Paragraph (Steps 1–5 Completed + Step 6 Skipped)**  
   ![Extended 15-Step Writing Studio with 3 Assembled Sentences](file:///home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/02fadc20-6a1e-4134-b364-b1bd5148cf5f/browser_evidence/84cc75467a289ab0445f9c441f407006/final_step_18.png)
