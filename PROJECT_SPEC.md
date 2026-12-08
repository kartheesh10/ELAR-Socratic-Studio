# PROJECT_SPEC.md — Master Product & Architecture Blueprint

## 1. Product Vision

A **Synthesis Tutor-style Socratic reading and writing coach** web application designed to build deep comprehension, analytical note-taking, and expressive writing skills through warm, interactive, step-by-step guidance.

- **Launch Audience**: 4th-grade students in Texas, aligned with **Texas TEKS ELAR** (Texas Essential Knowledge and Skills — English Language Arts and Reading, Grade 4, §110.6).
- **Long-Term Scalability**: Architected from day one to scale smoothly across grade bands—**Elementary (Grades 3–5)**, **Middle School (Grades 6–8)**, and **High School (Grades 9–12)**—adapting both reading complexity and note-taking scaffolding automatically.
- **Pedagogical Core**: Strict **Socratic coaching**. The coach encourages curiosity, asks targeted guiding questions, offers bite-sized grammar/reading micro-lessons on demand, and **never writes or rewrites the student's final answer**.

---

## 2. Core Learning Modules

### Module 1 — Adaptive Split-Screen Note-Taking Canvas

An interactive split-screen workspace pairing active reading with structured, grade-adaptive note organization.

#### Workspace Layout
- **Left Pane — Leveled Reading Passage**:
  - Displays grade-leveled fiction and informational passages tagged with TEKS ELAR standards (e.g., central/main idea, text evidence, author's purpose, inference).
  - Clean, distraction-free typography with clear paragraph/sentence structure.
  - Visual highlights persist on sentences the student has already captured, color-coded by category for instant cross-referencing.
- **Right Pane — Grade-Adaptive Note-Taking Canvas**:
  - **Elementary (Grades 3–5 — Launch Default)**: Visual, color-coded note blocks grouped into approachable cards (`Main Idea`, `Supporting Evidence`, `Questions`), with friendly icons, brief reflection prompts, and simple reorganization.
  - **Middle School (Grades 6–8)**: Structured **Cornell Notes** layout featuring a left Cue/Questions column, a right Main Notes & Evidence column, and a bottom Summary section.
  - **High School (Grades 9–12)**: **Dialectic Journaling** layout pairing verbatim Textual Evidence/Quotations on the left with Analytical Commentary, Rhetorical Analysis, and Counter-Arguments on the right.

#### Core Highlight-to-Canvas Interaction
1. The student selects or highlights any sentence (or text span) in the reading passage.
2. Selecting text triggers a **smart context menu** (available via floating selection toolbar and right-click context menu).
3. The menu offers three primary categorization actions:
   - `Main Idea`
   - `Supporting Evidence`
   - `Question`
4. Choosing a category:
   - Highlights the passage snippet in the category's signature color.
   - Automatically creates and organizes a structured note block in the corresponding section of the right-hand canvas.
   - Optionally invites a quick Socratic reflection (e.g., *"What clue in this sentence makes you think it's the main idea?"* or *"How does this detail back up the main idea?"*)—always coaching, never summarizing for the student.

---

### Module 2 — Socratic Writing & "Stretch Your Sentence" Studio

A guided writing studio that transforms simple baseline sentences into vivid, grammatically rich sentences before scaffolding students into full multi-sentence paragraphs.

#### 5-Step "Stretch Your Sentence" Progression
Starting from a student's baseline sentence (for example, *"The dog ran."*), the coach guides one focused expansion at a time:

| Step | Grammar Focus | Guiding Questions | TEKS ELAR Alignment (Grade 4) |
| :--- | :--- | :--- | :--- |
| **1. Core Sentence** | Subject + strong verb | *Who or what is the sentence about? What action is happening?* | Complete simple sentences with subject-verb agreement |
| **2. Adjectives** | Descriptive modifiers | *What kind? Which one? How many?* | Using adjectives (including comparative/superlative) to add vivid detail |
| **3. Prepositional Phrases** | Location & time grounding | *Where did it happen? When did it happen?* | Using prepositions and prepositional phrases to show relationships |
| **4. Adverbs** | Action & manner modifiers | *How did it happen? To what degree?* | Using adverbs that convey frequency and degree/manner |
| **5. Subordinating Conjunctions / Clauses** | Complex sentence reasoning | *Why did it happen? Under what condition? (because, although, when, while, since)* | Composing complex sentences with subordinating conjunctions |

#### Progression to Multi-Sentence Paragraphs
- Once a student masters stretching individual sentences through Steps 1–5, the studio unlocks **Paragraph Building**:
  - Guides students from a stretched anchor sentence into a cohesive paragraph: **Topic Sentence -> Supporting Detail Sentences (drawn from notes or ideas) -> Concluding Sentence**, aligned with Grade 4 TEKS composition and revision standards.

#### "I Need a Hint / Explain This" Micro-Lesson Trigger
- Permanently accessible alongside every coaching step.
- Clicking the trigger opens a bite-sized, 4th-grade-friendly **grammar micro-lesson** that:
  1. Explains the target grammar concept in plain, encouraging language.
  2. Shows 1–2 short, concrete examples using an **unrelated topic** (never the student's actual draft sentence).
  3. Prompts the student to return to their own sentence and try adding the concept themselves.

#### Non-Leakage Coaching Contract
- At every step, the coach responds to the student's latest revision with:
  - Specific praise for what improved.
  - A gentle diagnostic check (did the revision actually add the target element?).
  - **One focused Socratic question** to prompt the next attempt or advance to the next step.
- The coach **never** outputs a rewritten version of the student's sentence or supplies the final words to paste in.

---

## 3. Architecture & Phased Roadmap

The system is intentionally structured in three incremental phases so UI workflows, Socratic pedagogy, and curriculum retrieval can each be validated cleanly before adding downstream complexity.

### Phase 1 — Next.js Frontend & Local Mock Services (MVP UI & Workflows)
- **Tech Stack**: Next.js (App Router), TypeScript (`strict: true`), Tailwind CSS.
- **State & Data**: Local React state + `localStorage` persistence backed by curated mock data:
  - Sample Grade 4 Texas TEKS ELAR reading passages (plus preview presets for Middle and High School canvas modes).
  - Deterministic mock `SocraticCoachService` and grammar micro-lesson bank to test the full 5-step sentence-stretching flow and hint system without live LLM costs.
- **Deliverables**:
  - Adaptive Split-Screen Note-Taking Canvas (left passage + smart highlight context menu + right grade-adaptive canvas).
  - Socratic Writing & "Stretch Your Sentence" Studio (5-step progression + micro-lesson trigger + paragraph preview/scaffolding).
  - Clean TypeScript service interfaces (`CurriculumService`, `SocraticCoachService`) ready for Phase 2–3 adapters.
  - Automated unit/component tests and clean build verification.

### Phase 2 — Modular LLM Socratic Coach Service
- **Provider-Agnostic AI Layer**: Implement a live LLM adapter behind `SocraticCoachService` (swappable across model providers via environment configuration).
- **Strict JSON Response Schemas**: Enforce runtime-validated structured outputs (e.g., via Zod) separating:
  - `praise` (specific encouragement),
  - `detectedTargetElement` (boolean + brief rationale),
  - `stepStatus` (`"try_again" | "ready_to_advance"`),
  - `guidingQuestion` (single Socratic prompt),
  - `microLesson` (optional structured explanation + unrelated examples).
- **Non-Leakage Guardrails**:
  - Dedicated, versioned prompt templates forbidding answer generation or sentence rewrites.
  - Post-generation guardrail validator that checks LLM output for draft-sentence rewriting or verbatim answer leakage and triggers a safe Socratic fallback if violated.
  - Automated pedagogy test suite exercising edge cases (e.g., student asks *"Just write it for me"*).

### Phase 3 — TEKS RAG Pipeline, Progress Tracking & Subscription Gating
- **TEKS ELAR RAG Pipeline**:
  - Ingest official Texas TEKS ELAR standards (Grades 3–12) and leveled reading passages into a retrieval-augmented index with metadata filtering (`gradeLevel`, `teksCode`, `genre`, `lexileBand`).
  - Ground coach prompts and reading exercises in the exact TEKS skill being practiced.
- **User Progress & Mastery Tracking**:
  - Persistent database storage for student reading canvases, writing drafts, revision histories, and TEKS skill mastery metrics.
  - Parent/educator dashboard showing growth across reading comprehension and sentence/paragraph complexity.
- **Accounts & Subscription Gating**:
  - Parent and student account authentication.
  - Feature entitlements, tier limits, and subscription billing integration.

---

## 4. Planned Modular Directory Structure

To keep UI, pedagogy, AI providers, and curriculum cleanly separated across all three phases, the codebase will follow this layout once Phase 1 implementation begins:

```text
src/
├── app/                     # Next.js App Router pages & API route handlers
├── components/
│   ├── reader/              # Split-screen passage reader & highlight context menu
│   ├── canvas/              # Grade-adaptive note canvases (Elementary, Cornell, Dialectic)
│   ├── studio/              # "Stretch Your Sentence" studio & micro-lesson drawer
│   └── ui/                  # Shared accessible UI primitives
├── domain/                  # Core types (GradeBand, NoteCategory, StretchStep, Passage, Draft)
├── services/
│   ├── coach/               # SocraticCoachService interface, Phase 1 mock, Phase 2 LLM adapters
│   └── curriculum/          # CurriculumService interface, Phase 1 TEKS mock data, Phase 3 RAG adapter
├── prompts/                 # Versioned Socratic system prompts & micro-lesson templates (Phase 2+)
└── lib/
    ├── schemas/             # Zod schemas for strict coach JSON outputs & persistence
    └── guardrails/          # Non-leakage validators & pedagogical safety checks
```

---

## 5. Key Domain Contracts (Reference)

These conceptual contracts guide interface design from Phase 1 onward:

- **Grade Bands**: `"elementary" | "middle" | "high"` (maps to Visual Blocks, Cornell Notes, and Dialectic Journal modes).
- **Note Categories**: `"main_idea" | "supporting_evidence" | "question"`.
- **Sentence Stretch Steps**: `"core" | "adjectives" | "prepositional_phrases" | "adverbs" | "subordinating_clauses" | "paragraph"`.
- **Service Interfaces**:
  - `CurriculumService`: Fetches passages by grade band / TEKS tag and returns grade-band canvas configuration.
  - `SocraticCoachService`: Accepts the current step, student draft history, and optional hint request; returns a schema-validated Socratic coaching response guaranteed not to leak the final answer.
