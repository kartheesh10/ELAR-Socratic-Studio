import { GRADE_BAND_CONFIGS, SAMPLE_PASSAGES } from "@/data/samplePassages";
import type {
  GradeBand,
  GradeBandConfig,
  Passage,
  PassageQuery,
} from "@/domain/reading";

function normalizeTeksCode(code: string): string {
  return code
    .trim()
    .toUpperCase()
    .replace(/^TEKS\s+/, "");
}

/**
 * Clean abstraction for curriculum data, TEKS standards, and grade-band layouts.
 * Phase 1–2 uses curated local datasets; Phase 3 swaps in a vector/RAG-backed
 * implementation without modifying React UI components.
 */
export interface CurriculumService {
  getDefaultPassage(): Passage;
  getPassageById(id: string): Passage | undefined;
  listPassages(): readonly Passage[];
  listTopics(): readonly string[];
  listTeksCodes(): readonly string[];
  filterPassagesByTopic(topic: string): readonly Passage[];
  filterPassagesByTeksCode(teksCode: string): readonly Passage[];
  queryPassages(query: PassageQuery): readonly Passage[];
  getGradeBandConfig(gradeBand: GradeBand): GradeBandConfig;
  listGradeBandConfigs(): readonly GradeBandConfig[];
}

export class StaticCurriculumService implements CurriculumService {
  getDefaultPassage(): Passage {
    return SAMPLE_PASSAGES[0];
  }

  getPassageById(id: string): Passage | undefined {
    const trimmed = id.trim();
    return SAMPLE_PASSAGES.find(
      (passage) =>
        passage.id === trimmed || passage.legacyIds?.includes(trimmed),
    );
  }

  listPassages(): readonly Passage[] {
    return SAMPLE_PASSAGES;
  }

  listTopics(): readonly string[] {
    return Array.from(new Set(SAMPLE_PASSAGES.map((passage) => passage.topic)));
  }

  listTeksCodes(): readonly string[] {
    return Array.from(
      new Set(SAMPLE_PASSAGES.flatMap((passage) => passage.teksCodes)),
    );
  }

  filterPassagesByTopic(topic: string): readonly Passage[] {
    const target = topic.trim().toLowerCase();
    if (!target) return SAMPLE_PASSAGES;
    return SAMPLE_PASSAGES.filter(
      (passage) =>
        passage.topic.toLowerCase() === target ||
        passage.subject.toLowerCase().includes(target),
    );
  }

  filterPassagesByTeksCode(teksCode: string): readonly Passage[] {
    const normalizedTarget = normalizeTeksCode(teksCode);
    if (!normalizedTarget) return SAMPLE_PASSAGES;
    return SAMPLE_PASSAGES.filter((passage) =>
      passage.teksCodes.some(
        (code) => normalizeTeksCode(code) === normalizedTarget,
      ),
    );
  }

  queryPassages(query: PassageQuery): readonly Passage[] {
    return SAMPLE_PASSAGES.filter((passage) => {
      if (query.topic) {
        const targetTopic = query.topic.trim().toLowerCase();
        if (
          passage.topic.toLowerCase() !== targetTopic &&
          !passage.subject.toLowerCase().includes(targetTopic)
        ) {
          return false;
        }
      }

      if (query.teksCode) {
        const normalizedTarget = normalizeTeksCode(query.teksCode);
        const matchesTeks = passage.teksCodes.some(
          (code) => normalizeTeksCode(code) === normalizedTarget,
        );
        if (!matchesTeks) {
          return false;
        }
      }

      if (query.genre) {
        const targetGenre = query.genre.trim().toLowerCase();
        if (!passage.genre.toLowerCase().includes(targetGenre)) {
          return false;
        }
      }

      if (query.searchText) {
        const needle = query.searchText.trim().toLowerCase();
        const haystack = [
          passage.title,
          passage.subtitle,
          passage.topic,
          passage.genre,
          passage.suggestedWritingPrompt,
          ...passage.teksCodes,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(needle)) {
          return false;
        }
      }

      return true;
    });
  }

  getGradeBandConfig(gradeBand: GradeBand): GradeBandConfig {
    const match = GRADE_BAND_CONFIGS.find((config) => config.id === gradeBand);
    return match ?? GRADE_BAND_CONFIGS[0];
  }

  listGradeBandConfigs(): readonly GradeBandConfig[] {
    return GRADE_BAND_CONFIGS;
  }
}

export const curriculumService: CurriculumService =
  new StaticCurriculumService();
