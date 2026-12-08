"use client";

import { Bookmark, CheckCircle2, CornerDownRight, HelpCircle } from "lucide-react";
import type { GradeBandConfig, NoteItem } from "@/domain/reading";
import { NoteCardControls } from "./NoteCardControls";

interface ElementaryBlocksViewProps {
  notes: readonly NoteItem[];
  gradeConfig: GradeBandConfig;
  focusedNoteId: string | null;
  onUpdateReflection: (noteId: string, reflection: string) => void;
  onLinkEvidence: (evidenceNoteId: string, mainIdeaId: string | null) => void;
  onMove: (
    noteId: string,
    direction: "up" | "down",
    scopeIds?: readonly string[],
  ) => void;
  onDelete: (noteId: string) => void;
}

export function ElementaryBlocksView({
  notes,
  gradeConfig,
  focusedNoteId,
  onUpdateReflection,
  onLinkEvidence,
  onMove,
  onDelete,
}: ElementaryBlocksViewProps) {
  const sorted = [...notes].sort((a, b) => a.order - b.order);

  const mainIdeas = sorted.filter((n) => n.category === "main_idea");
  const allEvidence = sorted.filter((n) => n.category === "supporting_evidence");
  const generalEvidence = allEvidence.filter((n) => !n.linkedMainIdeaId);
  const questions = sorted.filter((n) => n.category === "question");

  const mainIdeaIds = mainIdeas.map((n) => n.id);
  const generalEvidenceIds = generalEvidence.map((n) => n.id);
  const questionIds = questions.map((n) => n.id);

  return (
    <div id="canvas-view-elementary" className="space-y-5">
      {/* Section 1: Main Ideas (with nested linked Supporting Evidence) */}
      <section aria-labelledby="section-main-ideas-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h3
              id="section-main-ideas-heading"
              className="text-sm font-bold text-sky-950"
            >
              Main Ideas
            </h3>
          </div>
          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-900">
            {mainIdeas.length}
          </span>
        </div>

        {mainIdeas.length === 0 ? (
          <div className="rounded-xl border border-dashed border-sky-200 bg-sky-50/40 px-4 py-3 text-xs text-sky-900/80">
            No Main Ideas tagged yet. Look for a sentence that captures what a
            whole paragraph is mostly about!
          </div>
        ) : (
          <div className="space-y-3">
            {mainIdeas.map((idea, index) => {
              const linkedEvidence = allEvidence.filter(
                (ev) => ev.linkedMainIdeaId === idea.id,
              );
              const linkedIds = linkedEvidence.map((ev) => ev.id);
              const isFocused = focusedNoteId === idea.id;

              return (
                <div
                  key={idea.id}
                  id={`note-card-${idea.id}`}
                  data-note-category="main_idea"
                  className={`rounded-2xl border bg-sky-50/60 p-4 transition-all ${
                    isFocused
                      ? "border-sky-500 ring-2 ring-sky-400/50"
                      : "border-sky-200/90"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      Main Idea {idea.mainIdeaNumber}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-sky-800">
                      ¶ {idea.paragraphNumber}
                    </span>
                  </div>

                  <blockquote className="mt-2.5 rounded-xl bg-white/85 px-3.5 py-2.5 font-serif text-sm leading-relaxed text-[#1C2430] shadow-2xs">
                    &ldquo;{idea.text}&rdquo;
                  </blockquote>

                  <div className="mt-3">
                    <NoteCardControls
                      note={idea}
                      gradeBand="elementary"
                      notePlaceholder={gradeConfig.notePlaceholder}
                      mainIdeas={mainIdeas}
                      canMoveUp={index > 0}
                      canMoveDown={index < mainIdeas.length - 1}
                      onUpdateReflection={onUpdateReflection}
                      onLinkEvidence={onLinkEvidence}
                      onMove={(id, dir) => onMove(id, dir, mainIdeaIds)}
                      onDelete={onDelete}
                    />
                  </div>

                  {/* Nested Supporting Evidence linked to this Main Idea */}
                  <div className="mt-3.5 border-t border-sky-200/70 pt-3">
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-900">
                      <CornerDownRight
                        className="h-3.5 w-3.5 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>
                        Supporting Evidence for Main Idea {idea.mainIdeaNumber} (
                        {linkedEvidence.length})
                      </span>
                    </div>

                    {linkedEvidence.length === 0 ? (
                      <p className="pl-5 text-xs italic text-sky-900/70">
                        Highlight a fact or detail in the passage and link it to
                        Main Idea {idea.mainIdeaNumber}.
                      </p>
                    ) : (
                      <div className="space-y-2.5 pl-3 sm:pl-4">
                        {linkedEvidence.map((ev, evIndex) => {
                          const evFocused = focusedNoteId === ev.id;
                          return (
                            <div
                              key={ev.id}
                              id={`note-card-${ev.id}`}
                              data-note-category="supporting_evidence"
                              className={`rounded-xl border bg-emerald-50/75 p-3 transition-all ${
                                evFocused
                                  ? "border-emerald-500 ring-2 ring-emerald-400/50"
                                  : "border-emerald-200/90"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-0.5 text-[11px] font-semibold text-white">
                                  Evidence
                                </span>
                                <span className="font-mono text-[11px] font-medium text-emerald-800">
                                  ¶ {ev.paragraphNumber}
                                </span>
                              </div>
                              <blockquote className="mt-2 rounded-lg bg-white/90 px-3 py-2 font-serif text-xs leading-relaxed text-[#1C2430] sm:text-sm">
                                &ldquo;{ev.text}&rdquo;
                              </blockquote>
                              <div className="mt-2.5">
                                <NoteCardControls
                                  note={ev}
                                  gradeBand="elementary"
                                  notePlaceholder={gradeConfig.notePlaceholder}
                                  mainIdeas={mainIdeas}
                                  canMoveUp={evIndex > 0}
                                  canMoveDown={
                                    evIndex < linkedEvidence.length - 1
                                  }
                                  onUpdateReflection={onUpdateReflection}
                                  onLinkEvidence={onLinkEvidence}
                                  onMove={(id, dir) =>
                                    onMove(id, dir, linkedIds)
                                  }
                                  onDelete={onDelete}
                                  compact
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 2: General (Unlinked) Supporting Evidence */}
      <section
        aria-labelledby="section-general-evidence-heading"
        className="space-y-3"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h3
              id="section-general-evidence-heading"
              className="text-sm font-bold text-emerald-950"
            >
              General Supporting Evidence
            </h3>
          </div>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">
            {generalEvidence.length}
          </span>
        </div>

        {generalEvidence.length === 0 ? (
          <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/35 px-4 py-3 text-xs text-emerald-900/80">
            {allEvidence.length > 0
              ? "All of your evidence clues are linked to a Main Idea above!"
              : "No general evidence clues yet. Highlight specific facts, names, dates, or examples from the passage."}
          </div>
        ) : (
          <div className="space-y-3">
            {generalEvidence.map((ev, index) => {
              const isFocused = focusedNoteId === ev.id;
              return (
                <div
                  key={ev.id}
                  id={`note-card-${ev.id}`}
                  data-note-category="supporting_evidence"
                  className={`rounded-2xl border bg-emerald-50/60 p-4 transition-all ${
                    isFocused
                      ? "border-emerald-500 ring-2 ring-emerald-400/50"
                      : "border-emerald-200/90"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-0.5 text-xs font-bold text-white">
                      Supporting Evidence
                    </span>
                    <span className="font-mono text-[11px] font-medium text-emerald-800">
                      ¶ {ev.paragraphNumber}
                    </span>
                  </div>

                  <blockquote className="mt-2.5 rounded-xl bg-white/85 px-3.5 py-2.5 font-serif text-sm leading-relaxed text-[#1C2430] shadow-2xs">
                    &ldquo;{ev.text}&rdquo;
                  </blockquote>

                  <div className="mt-3">
                    <NoteCardControls
                      note={ev}
                      gradeBand="elementary"
                      notePlaceholder={gradeConfig.notePlaceholder}
                      mainIdeas={mainIdeas}
                      canMoveUp={index > 0}
                      canMoveDown={index < generalEvidence.length - 1}
                      onUpdateReflection={onUpdateReflection}
                      onLinkEvidence={onLinkEvidence}
                      onMove={(id, dir) => onMove(id, dir, generalEvidenceIds)}
                      onDelete={onDelete}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Questions */}
      <section aria-labelledby="section-questions-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h3
              id="section-questions-heading"
              className="text-sm font-bold text-amber-950"
            >
              Questions I Wonder About
            </h3>
          </div>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-950">
            {questions.length}
          </span>
        </div>

        {questions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/40 px-4 py-3 text-xs text-amber-950/80">
            Curiosity makes you a stronger reader! Highlight any sentence that
            makes you wonder &ldquo;Why?&rdquo; or &ldquo;How?&rdquo;
          </div>
        ) : (
          <div className="space-y-3">
            {questions.map((question, index) => {
              const isFocused = focusedNoteId === question.id;
              return (
                <div
                  key={question.id}
                  id={`note-card-${question.id}`}
                  data-note-category="question"
                  className={`rounded-2xl border bg-amber-50/65 p-4 transition-all ${
                    isFocused
                      ? "border-amber-500 ring-2 ring-amber-400/50"
                      : "border-amber-200/90"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-0.5 text-xs font-bold text-white">
                      Question
                    </span>
                    <span className="font-mono text-[11px] font-medium text-amber-900">
                      ¶ {question.paragraphNumber}
                    </span>
                  </div>

                  <blockquote className="mt-2.5 rounded-xl bg-white/85 px-3.5 py-2.5 font-serif text-sm leading-relaxed text-[#1C2430] shadow-2xs">
                    &ldquo;{question.text}&rdquo;
                  </blockquote>

                  <div className="mt-3">
                    <NoteCardControls
                      note={question}
                      gradeBand="elementary"
                      notePlaceholder={gradeConfig.notePlaceholder}
                      mainIdeas={mainIdeas}
                      canMoveUp={index > 0}
                      canMoveDown={index < questions.length - 1}
                      onUpdateReflection={onUpdateReflection}
                      onLinkEvidence={onLinkEvidence}
                      onMove={(id, dir) => onMove(id, dir, questionIds)}
                      onDelete={onDelete}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
