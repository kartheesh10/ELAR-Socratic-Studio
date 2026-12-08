# Texas ELAR Socratic Studio

A **Socratic reading and writing coach** built with Next.js (App Router), TypeScript (`strict: true`), and Tailwind CSS v4. Designed for **4th-grade Texas TEKS ELAR** learners—and grade-adaptive across Elementary (4th), Middle (7th), and High School (10th)—the studio helps students read closely, organize evidence, and stretch sentences into cohesive paragraphs **without ever writing or rewriting their answers for them**.

## Key Features

- **Module 1 — Adaptive Split-Screen Reading & Note-Taking Canvas**
  - Multi-passage TEKS selector (*European Explorers in Texas*, *The Four Natural Regions of Texas*, *Longhorns and Legends: The Great Texas Cattle Trails*) backed by a RAG-ready `CurriculumService`.
  - Highlight-to-canvas tagging (`Main Idea`, `Supporting Evidence`, `Question`) via both a floating selection pill and right-click context menu.
  - Automatic layout switching between **Visual Color-Coded Blocks (4th)**, **Cornell Notes (7th)**, and **Dialectic Journal (10th)** while preserving the exact same notes.
- **Module 2 — 15-Step Socratic Writing Studio & Paragraph Assembly**
  - Guides students from a core sentence through adjectives, prepositional phrases, adverbs/clauses, and genre-aware craft steps (strong verbs, specific nouns, sensory details, cause & effect, sentence combining, clarity, and proofreading).
  - **Live Cohesive Paragraph Preview** alongside the active stretcher with optional Socratic paragraph-flow check-ins (opening variety, transitions, and reading-note evidence links).
  - **Guided Spelling & Grammar Coaching**: Locally executable `nspell` + `dictionary-en` server spellcheck (`/api/spellcheck`) with 5-level progressive hints and zero auto-replacement.
  - **Live Gemini AI Coach + Automatic Offline Fallback**: Server-side `/api/coach` connects to Google Gemini (`gemini-3.5-flash-lite` default) with strict Zod JSON validation and post-generation non-leakage guardrails, automatically falling back to `DeterministicCoachingEngine` whenever no API key is configured or a network/guardrail check triggers.
  - Per-passage browser `localStorage` persistence (`texas-elar-socratic-studio:v1:<passageId>`).

---

## Local Development Setup

### Prerequisites
- **Node.js 20+** (tested on Node.js 22)
- **npm**

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy `.env.example` to `.env.local` (already gitignored):

```bash
cp .env.example .env.local
```

Edit `.env.local` and add your Google AI Studio Gemini API key:

```env
GEMINI_API_KEY=your_google_ai_studio_api_key

# Optional: override the default Gemini model (defaults to gemini-3.5-flash-lite)
# GEMINI_MODEL=gemini-3.5-flash-lite
```

> **Note**: If `GEMINI_API_KEY` is omitted, the Writing Studio works fully in **Offline Rule Coach Mode** with zero setup errors.

### 3. Run the development server
```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## Verification & Quality Scripts

```bash
npm test          # Run Vitest unit, spelling, grammar, curriculum, and guardrail suites
npm run typecheck # Run TypeScript strict type-checking (tsc --noEmit)
npm run lint      # Run ESLint
npm run build     # Build optimized production bundle
```

---

## Deploying to Vercel (Beta Sharing)

This repository is production-ready for Vercel Serverless Functions:
- No hardcoded `localhost` URLs or local filesystem writes.
- `/api/coach` and `/api/spellcheck` run on the standard Node.js runtime, and Next.js automatically traces `dictionary-en` (`index.aff` / `index.dic`) into the serverless bundle.

### Step-by-Step Vercel Setup
1. Push this repository to a **private GitHub repository**.
2. Go to [vercel.com/new](https://vercel.com/new) and import your private GitHub repository.
3. Keep the detected **Next.js** framework preset (Build Command: `npm run build`, Install Command: `npm install`).
4. Under **Environment Variables**, add:
   - **Name**: `GEMINI_API_KEY`
   - **Value**: your Google AI Studio Gemini API key
   - **Environments**: Production (and Preview if desired)
   - *(Optional)* `GEMINI_MODEL` = `gemini-3.5-flash-lite`
5. Click **Deploy**.
6. Once deployed, share the generated `https://<your-project>.vercel.app` URL with beta parents. You can continue pushing updates to `main` and Vercel will automatically redeploy.

> **Security**: Never commit `.env.local` or real API keys. All `.env*` files except `.env.example` are excluded in `.gitignore`.
