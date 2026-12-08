# AGENTS.md — Standing Rules & Engineering Standards

This document defines the mandatory operating rules for every human developer and AI coding agent working in this repository. All tasks must adhere to these rules and align with the master blueprint in `PROJECT_SPEC.md`.

---

## 1. Plan Before Coding

- **Always produce an Implementation Plan before creating or modifying application code.**
- Every Implementation Plan must clearly state:
  1. **Goal & Scope**: Which phase and milestone from `PROJECT_SPEC.md` is being addressed (and what is explicitly out of scope).
  2. **Files & Interfaces**: Exact files to create or modify, plus any shared TypeScript types, schemas, or service contracts.
  3. **Pedagogical Check**: How the change preserves strict Socratic coaching and age-appropriate UX.
  4. **Verification Plan**: Exact automated checks and manual/runtime verification steps to prove the change works cleanly.
- If requirements are ambiguous or conflict with `PROJECT_SPEC.md`, clarify before writing code.

---

## 2. Build Incrementally in Small, Verifiable Steps

- Work on **one clearly scoped task or milestone at a time**.
- **Never build future milestones or phases ahead of the current task.** For example, during Phase 1 (Next.js frontend with local state and mocks), do not wire up live LLM SDKs, vector databases, authentication, or billing from Phases 2–3.
- Keep pull requests, commits, and edits tightly scoped so each step can be reviewed, tested, and verified independently.
- Maintain clean boundaries between completed features and stubs/interfaces reserved for later phases.

---

## 3. Verify Every Change Before Reporting Completion

- Never report a task as complete until the change is verified end-to-end.
- After implementing any feature or fix, you must:
  1. **Write or update automated checks** covering the new behavior (unit tests, schema/guardrail tests, or component tests as appropriate).
  2. **Run all relevant checks** (TypeScript type-check, linter, automated test suite, and production/dev build).
  3. **Verify the app runs cleanly without runtime or console errors** (checking the affected user flows and routes).
- If any check fails, diagnose and fix the issue before concluding the task. Report exact commands run and outcomes truthfully.

---

## 4. Enforce Strict Socratic Pedagogy (Zero Answer Leakage)

This product is a **Socratic tutor**, never an answer generator or ghostwriter. This rule applies to **all AI system prompts, mock coach responses, hints, micro-lessons, and UI microcopy**.

### Mandatory Pedagogical Rules
1. **Never write or rewrite the student's final answer.**
   - Do not output a completed version of the student's sentence, paragraph, main-idea statement, or evidence explanation.
   - Do not offer "Here's a better way to write your sentence: ..." or fill-in-the-blank templates that practically hand over the final wording.
2. **Guide with focused questions and warm scaffolding.**
   - Ask **one clear, age-appropriate question at a time** (calibrated to 4th-grade Texas TEKS ELAR by default, and adaptable for middle/high school).
   - Acknowledge specific effort or progress before nudging the next step.
3. **Teach via bite-sized micro-lessons using unrelated examples.**
   - When the student triggers *"I need a hint / Explain this"*, explain the grammar or reading concept simply (2–4 short sentences) using a **fresh, unrelated example topic** (e.g., if the student is writing about a dog, teach adjectives using a bicycle or a thunderstorm).
   - Always end a micro-lesson by handing agency back to the student with a guiding question about their own work.
4. **Enforce guardrails in code, not just prose.**
   - All Phase 2+ LLM responses must use strict structured JSON schemas and pass post-generation non-leakage validation before reaching the UI.
   - Include automated tests verifying that prompts, mock responses, and validators reject answer leakage.

---

## 5. Modular Architecture & Clean Service Interfaces

Keep business logic, AI orchestration, and curriculum data strictly decoupled from React UI components.

- **AI Provider Abstraction**: Never call an LLM SDK or external HTTP API directly from React components or route handlers without a clean service interface (e.g., `SocraticCoachService`). Phase 1 mock implementations and Phase 2 live LLM adapters must implement the exact same TypeScript interface.
- **Prompt & Schema Separation**: Store system prompts, step-specific coaching instructions, and JSON output schemas (e.g., Zod schemas) in dedicated, testable modules—never inline inside UI code.
- **Curriculum & Passage Isolation**: Keep Texas TEKS ELAR standards metadata, grade-band configurations, and leveled reading passages behind a dedicated `CurriculumService` interface so Phase 1 static/mock datasets can transition seamlessly to the Phase 3 RAG pipeline and database.
- **Grade-Level Extensibility**: Avoid hardcoding 4th-grade-only assumptions into shared layout components. Drive adaptive UI modes (Elementary visual blocks, Middle School Cornell notes, High School dialectic journaling) from declarative grade-band configuration.

---

## 6. Code Quality & Documentation Discipline

- Use **strict TypeScript** (`strict: true`); avoid `any` and unvalidated external payloads.
- Keep components accessible (keyboard navigation, semantic HTML, clear focus states, readable typography and contrast suitable for elementary learners).
- Preserve existing comments and documentation unless directly superseded by a code change.
- Update `PROJECT_SPEC.md` only when intentionally evolving the product architecture or milestone plan.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
