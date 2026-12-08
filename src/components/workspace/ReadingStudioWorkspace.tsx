"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  GradeBand,
  GradeBandConfig,
  NoteCategory,
  Passage,
  WorkspaceTab,
} from "@/domain/reading";
import type { WritingStudioState } from "@/domain/writing";
import {
  createNoteItem,
  deleteNoteAndCleanLinks,
  linkEvidenceToMainIdea,
  reorderNotes,
  updateNoteReflection,
} from "@/lib/noteUtils";
import {
  createDefaultPersistedState,
  parseWorkspaceState,
  STORAGE_KEY_PREFIX,
  type PersistedWorkspaceState,
} from "@/lib/workspacePersistence";
import { NoteCanvasPane } from "@/components/canvas/NoteCanvasPane";
import { StudioHeader } from "@/components/layout/StudioHeader";
import { PassageSelectorBar } from "@/components/reader/PassageSelectorBar";
import { ReadingPassagePane } from "@/components/reader/ReadingPassagePane";
import { WritingStudioView } from "@/components/studio/WritingStudioView";

interface ReadingStudioWorkspaceProps {
  passages: readonly Passage[];
  defaultPassageId?: string;
  gradeBandConfigs: readonly GradeBandConfig[];
}

const STORAGE_CHANGE_EVENT = "tx-elar-workspace-storage-change";

function subscribeToWorkspaceStorage(onStoreChange: () => void): () => void {
  const handleChange = () => onStoreChange();
  window.addEventListener("storage", handleChange);
  window.addEventListener(STORAGE_CHANGE_EVENT, handleChange);
  return () => {
    window.removeEventListener("storage", handleChange);
    window.removeEventListener(STORAGE_CHANGE_EVENT, handleChange);
  };
}

function readRawWorkspaceSnapshot(
  storageKey: string,
  legacyStorageKeys: readonly string[],
  fallbackSnapshot: string,
): string {
  try {
    const direct = window.localStorage.getItem(storageKey);
    if (direct !== null) {
      return direct;
    }
    for (const legacyKey of legacyStorageKeys) {
      const legacyValue = window.localStorage.getItem(legacyKey);
      if (legacyValue !== null) {
        return legacyValue;
      }
    }
    return fallbackSnapshot;
  } catch {
    return fallbackSnapshot;
  }
}

function writeWorkspaceState(
  storageKey: string,
  nextState: PersistedWorkspaceState,
): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(nextState));
    window.dispatchEvent(new Event(STORAGE_CHANGE_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors gracefully.
  }
}

export function ReadingStudioWorkspace({
  passages,
  defaultPassageId,
  gradeBandConfigs,
}: ReadingStudioWorkspaceProps) {
  const [activePassageId, setActivePassageId] = useState<string>(
    defaultPassageId ?? passages[0].id,
  );

  const activePassage = useMemo(
    () => passages.find((p) => p.id === activePassageId) ?? passages[0],
    [activePassageId, passages],
  );

  const storageKey = `${STORAGE_KEY_PREFIX}${activePassage.id}`;
  const legacyStorageKeys = useMemo(
    () =>
      (activePassage.legacyIds ?? []).map(
        (legacyId) => `${STORAGE_KEY_PREFIX}${legacyId}`,
      ),
    [activePassage.legacyIds],
  );

  const defaultSnapshotForPassage = useMemo(
    () =>
      JSON.stringify(
        createDefaultPersistedState(
          activePassage.suggestedWritingPrompt,
          activePassage.suggestedWritingGenre,
        ),
      ),
    [activePassage.suggestedWritingGenre, activePassage.suggestedWritingPrompt],
  );

  const rawSnapshot = useSyncExternalStore(
    subscribeToWorkspaceStorage,
    () =>
      readRawWorkspaceSnapshot(
        storageKey,
        legacyStorageKeys,
        defaultSnapshotForPassage,
      ),
    () => defaultSnapshotForPassage,
  );

  const persisted = useMemo(
    () =>
      parseWorkspaceState(
        rawSnapshot,
        activePassage.suggestedWritingPrompt,
        activePassage.suggestedWritingGenre,
      ),
    [
      activePassage.suggestedWritingGenre,
      activePassage.suggestedWritingPrompt,
      rawSnapshot,
    ],
  );

  const { gradeBand, notes, cornellSummary, writing } = persisted;

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("reading");
  const [focusedNoteId, setFocusedNoteId] = useState<string | null>(null);

  const focusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
    };
  }, []);

  const updatePersisted = useCallback(
    (updater: (prev: PersistedWorkspaceState) => PersistedWorkspaceState) => {
      const current = parseWorkspaceState(
        readRawWorkspaceSnapshot(
          storageKey,
          legacyStorageKeys,
          defaultSnapshotForPassage,
        ),
        activePassage.suggestedWritingPrompt,
        activePassage.suggestedWritingGenre,
      );
      const next = updater(current);
      writeWorkspaceState(storageKey, next);
    },
    [
      activePassage.suggestedWritingGenre,
      activePassage.suggestedWritingPrompt,
      defaultSnapshotForPassage,
      legacyStorageKeys,
      storageKey,
    ],
  );

  const handleSelectPassage = useCallback((nextPassageId: string) => {
    setActivePassageId(nextPassageId);
    setFocusedNoteId(null);
  }, []);

  const flashNoteFocus = useCallback((noteId: string) => {
    setFocusedNoteId(noteId);
    if (focusTimerRef.current !== null) {
      window.clearTimeout(focusTimerRef.current);
    }
    focusTimerRef.current = window.setTimeout(() => {
      setFocusedNoteId(null);
    }, 2200);

    window.requestAnimationFrame(() => {
      const cardEl = document.getElementById(`note-card-${noteId}`);
      cardEl?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }, []);

  const handleGradeBandChange = useCallback(
    (nextBand: GradeBand) => {
      updatePersisted((prev) => ({ ...prev, gradeBand: nextBand }));
    },
    [updatePersisted],
  );

  const handleSummaryChange = useCallback(
    (nextSummary: string) => {
      updatePersisted((prev) => ({ ...prev, cornellSummary: nextSummary }));
    },
    [updatePersisted],
  );

  const handleAddNote = useCallback(
    (input: {
      paragraphId: string;
      paragraphNumber: number;
      startOffset: number;
      endOffset: number;
      text: string;
      category: NoteCategory;
      linkedMainIdeaId?: string | null;
    }) => {
      let createdId = "";
      updatePersisted((prev) => {
        const nextNote = createNoteItem(prev.notes, {
          passageId: activePassage.id,
          ...input,
        });
        createdId = nextNote.id;
        return { ...prev, notes: [...prev.notes, nextNote] };
      });
      if (createdId) {
        flashNoteFocus(createdId);
      }
    },
    [activePassage.id, flashNoteFocus, updatePersisted],
  );

  const handleUpdateReflection = useCallback(
    (noteId: string, reflection: string) => {
      updatePersisted((prev) => ({
        ...prev,
        notes: updateNoteReflection(prev.notes, noteId, reflection),
      }));
    },
    [updatePersisted],
  );

  const handleLinkEvidence = useCallback(
    (evidenceNoteId: string, mainIdeaId: string | null) => {
      updatePersisted((prev) => ({
        ...prev,
        notes: linkEvidenceToMainIdea(prev.notes, evidenceNoteId, mainIdeaId),
      }));
    },
    [updatePersisted],
  );

  const handleMoveNote = useCallback(
    (
      noteId: string,
      direction: "up" | "down",
      scopeIds?: readonly string[],
    ) => {
      updatePersisted((prev) => ({
        ...prev,
        notes: reorderNotes(prev.notes, noteId, direction, scopeIds),
      }));
    },
    [updatePersisted],
  );

  const handleDeleteNote = useCallback(
    (noteId: string) => {
      updatePersisted((prev) => ({
        ...prev,
        notes: deleteNoteAndCleanLinks(prev.notes, noteId),
      }));
      setFocusedNoteId((current) => (current === noteId ? null : current));
    },
    [updatePersisted],
  );

  const handleClearAll = useCallback(() => {
    updatePersisted((prev) => ({
      ...prev,
      notes: [],
      cornellSummary: "",
    }));
    setFocusedNoteId(null);
  }, [updatePersisted]);

  const handleUpdateWritingState = useCallback(
    (updater: (prev: WritingStudioState) => WritingStudioState) => {
      updatePersisted((prev) => ({
        ...prev,
        writing: updater(prev.writing),
      }));
    },
    [updatePersisted],
  );

  const activeGradeConfig =
    gradeBandConfigs.find((cfg) => cfg.id === gradeBand) ?? gradeBandConfigs[0];

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F2E9] text-[#1C2430]">
      <StudioHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        gradeBand={gradeBand}
        gradeBandConfigs={gradeBandConfigs}
        onGradeBandChange={handleGradeBandChange}
        assembledSentenceCount={writing.assembledSentences.length}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-6">
        {activeTab === "reading" ? (
          <div className="space-y-5">
            {/* Multi-Passage & TEKS Selector Bar */}
            <PassageSelectorBar
              passages={passages}
              activePassage={activePassage}
              onSelectPassage={handleSelectPassage}
            />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              {/* Left Pane: Interactive Reading Passage */}
              <div className="lg:col-span-6 xl:col-span-6">
                <ReadingPassagePane
                  key={activePassage.id}
                  passage={activePassage}
                  notes={notes}
                  focusedNoteId={focusedNoteId}
                  onAddNote={handleAddNote}
                  onSelectExistingNote={flashNoteFocus}
                />
              </div>

              {/* Right Pane: Grade-Adaptive Note-Taking Canvas */}
              <div className="lg:col-span-6 xl:col-span-6">
                <NoteCanvasPane
                  notes={notes}
                  gradeConfig={activeGradeConfig}
                  passageTitle={activePassage.title}
                  cornellSummary={cornellSummary}
                  focusedNoteId={focusedNoteId}
                  onSummaryChange={handleSummaryChange}
                  onUpdateReflection={handleUpdateReflection}
                  onLinkEvidence={handleLinkEvidence}
                  onMove={handleMoveNote}
                  onDelete={handleDeleteNote}
                  onClearAll={handleClearAll}
                />
              </div>
            </div>
          </div>
        ) : (
          <WritingStudioView
            key={activePassage.id}
            notes={notes}
            gradeBand={gradeBand}
            writingState={writing}
            onUpdateWritingState={handleUpdateWritingState}
            onReturnToReading={() => setActiveTab("reading")}
          />
        )}
      </main>
    </div>
  );
}
