"use client";

import { BookMarked, Layers } from "lucide-react";
import type { Passage } from "@/domain/reading";

interface PassageSelectorBarProps {
  passages: readonly Passage[];
  activePassage: Passage;
  onSelectPassage: (passageId: string) => void;
}

export function PassageSelectorBar({
  passages,
  activePassage,
  onSelectPassage,
}: PassageSelectorBarProps) {
  return (
    <section
      id="passage-selector-bar"
      aria-label="Reading passage and TEKS selector"
      className="rounded-2xl border border-[#E5DEC9] bg-white px-4 py-3.5 shadow-[0_2px_10px_rgba(28,36,48,0.03)] sm:px-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Passage Picker */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1E3A5F] text-white">
            <BookMarked className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="passage-select"
              className="text-xs font-bold tracking-wide text-[#1E3A5F] uppercase"
            >
              Passage:
            </label>
            <select
              id="passage-select"
              aria-label="Select reading passage"
              value={activePassage.id}
              onChange={(e) => onSelectPassage(e.target.value)}
              className="max-w-full rounded-xl border border-[#D7CEBA] bg-[#FAF8F2] px-3 py-1.5 font-serif text-sm font-bold text-[#1C2430] transition-colors hover:border-[#1E3A5F]/50 focus:border-[#1E3A5F] focus:bg-white focus:ring-2 focus:ring-[#1E3A5F]/15 focus:outline-none"
            >
              {passages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.topic})
                </option>
              ))}
            </select>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EFE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#4B5563]">
              <Layers className="h-3 w-3 text-[#1E3A5F]" aria-hidden="true" />
              {passages.length} passages
            </span>
          </div>
        </div>

        {/* Active Passage TEKS Metadata Tags */}
        <div
          id="active-passage-teks-tags"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="text-[11px] font-semibold text-[#5B6573]">
            TEKS Focus:
          </span>
          {activePassage.teksCodes.map((code) => {
            const matchedStandard = activePassage.teksStandards.find((s) =>
              s.code.toUpperCase().endsWith(code.toUpperCase()),
            );
            return (
              <span
                key={code}
                data-teks-code={code}
                title={
                  matchedStandard
                    ? `${matchedStandard.label}: ${matchedStandard.description}`
                    : `TEKS ${code}`
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4EE] bg-[#F4F7FA] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1E3A5F]"
              >
                <span>{code}</span>
                {matchedStandard && (
                  <span className="hidden font-sans font-medium text-[#4B5563] xl:inline">
                    · {matchedStandard.label}
                  </span>
                )}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
