"use client";

import { BookOpen, Compass, PenLine, Sparkles } from "lucide-react";
import type {
  GradeBand,
  GradeBandConfig,
  WorkspaceTab,
} from "@/domain/reading";

interface StudioHeaderProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  gradeBand: GradeBand;
  gradeBandConfigs: readonly GradeBandConfig[];
  onGradeBandChange: (gradeBand: GradeBand) => void;
  assembledSentenceCount?: number;
}

export function StudioHeader({
  activeTab,
  onTabChange,
  gradeBand,
  gradeBandConfigs,
  onGradeBandChange,
  assembledSentenceCount = 0,
}: StudioHeaderProps) {
  const activeConfig =
    gradeBandConfigs.find((cfg) => cfg.id === gradeBand) ?? gradeBandConfigs[0];

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5DEC9] bg-[#FCFBF7]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        {/* Brand & Subtitle */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1E3A5F] text-[#FCFBF7] shadow-sm"
              aria-hidden="true"
            >
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-[#1C2430] sm:text-xl">
                  Texas ELAR Socratic Studio
                </h1>
                <span className="rounded-md bg-[#EFE9DA] px-2 py-0.5 font-mono text-[11px] font-medium text-[#4A5568]">
                  {activeConfig.gradeLabel}
                </span>
              </div>
              <p className="text-xs text-[#5B6573]">
                Guided Reading, Structured Note-Taking &amp; Socratic Writing
              </p>
            </div>
          </div>
        </div>

        {/* Workspace Module Tabs + Grade-Level Mode Switcher */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:justify-end">
          {/* Module Navigation */}
          <nav
            aria-label="Studio modules"
            className="inline-flex rounded-xl border border-[#E5DEC9] bg-[#F4EFE4] p-1"
          >
            <button
              id="tab-reading-canvas"
              type="button"
              onClick={() => onTabChange("reading")}
              aria-pressed={activeTab === "reading"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
                activeTab === "reading"
                  ? "bg-white text-[#1C2430] shadow-xs"
                  : "text-[#5B6573] hover:text-[#1C2430]"
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reading &amp; Notes</span>
            </button>
            <button
              id="tab-writing-studio"
              type="button"
              onClick={() => onTabChange("writing")}
              aria-pressed={activeTab === "writing"}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all sm:text-sm ${
                activeTab === "writing"
                  ? "bg-white text-[#1C2430] shadow-xs"
                  : "text-[#5B6573] hover:text-[#1C2430]"
              }`}
            >
              <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Writing Studio</span>
              {assembledSentenceCount > 0 && (
                <span className="rounded-full bg-emerald-100 px-1.5 py-0.2 font-mono text-[10px] font-bold text-emerald-900">
                  {assembledSentenceCount}
                </span>
              )}
            </button>
          </nav>

          {/* Grade-Level Mode Switcher */}
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 text-xs font-medium text-[#5B6573] xl:inline-flex">
              <Sparkles className="h-3.5 w-3.5 text-[#C27803]" aria-hidden="true" />
              Canvas Mode:
            </span>
            <div
              role="tablist"
              aria-label="Grade-level note canvas mode"
              className="inline-flex flex-wrap rounded-xl border border-[#DDD5C0] bg-white p-1 shadow-2xs"
            >
              {gradeBandConfigs.map((cfg) => {
                const isSelected = cfg.id === gradeBand;
                return (
                  <button
                    key={cfg.id}
                    id={`grade-mode-${cfg.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => onGradeBandChange(cfg.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] ${
                      isSelected
                        ? "bg-[#1E3A5F] text-white shadow-xs"
                        : "text-[#4B5563] hover:bg-[#F5F1E6] hover:text-[#1C2430]"
                    }`}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
