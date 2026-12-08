import { describe, expect, it } from "vitest";
import { curriculumService } from "@/services/curriculum/curriculumService";

describe("CurriculumService — multi-passage catalog & structured TEKS ELAR metadata", () => {
  it("preserves 'European Explorers in Texas' as the default passage with id 'texas-explorers' and legacy lookup compatibility", () => {
    const defaultPassage = curriculumService.getDefaultPassage();
    expect(defaultPassage.id).toBe("texas-explorers");
    expect(defaultPassage.title).toBe("European Explorers in Texas");
    expect(defaultPassage.suggestedWritingPrompt).toContain(
      "How would Texas be different if European explorers never made their journey there?",
    );
    expect(defaultPassage.teksCodes).toContain("4.9D(i)");
    expect(defaultPassage.teksCodes).toContain("4.6B");
    expect(defaultPassage.teksCodes).toContain("4.7C");

    // Both canonical ID and legacy ID resolve cleanly
    expect(curriculumService.getPassageById("texas-explorers")?.id).toBe(
      "texas-explorers",
    );
    expect(curriculumService.getPassageById("tx-4-european-explorers")?.id).toBe(
      "texas-explorers",
    );
    expect(curriculumService.getPassageById("nonexistent")).toBeUndefined();
  });

  it("lists at least 3 4th-grade passages with complete structured TEKS, topic, genre, and prompt metadata", () => {
    const passages = curriculumService.listPassages();
    expect(passages.length).toBeGreaterThanOrEqual(3);

    const ids = new Set(passages.map((p) => p.id));
    expect(ids.size).toBe(passages.length);
    expect(ids.has("texas-explorers")).toBe(true);
    expect(ids.has("texas-natural-regions")).toBe(true);
    expect(ids.has("texas-cattle-trails")).toBe(true);

    for (const passage of passages) {
      expect(passage.title.length).toBeGreaterThan(5);
      expect(passage.topic.length).toBeGreaterThan(3);
      expect(passage.genre.length).toBeGreaterThan(3);
      expect(passage.teksCodes.length).toBeGreaterThanOrEqual(3);
      expect(passage.teksStandards.length).toBeGreaterThanOrEqual(3);
      expect(passage.suggestedWritingPrompt.trim().endsWith("?")).toBe(true);
      expect(passage.paragraphs.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("supports listing topics/TEKS codes and filtering/querying passages for RAG-ready retrieval", () => {
    const topics = curriculumService.listTopics();
    expect(topics).toContain("Texas History");
    expect(topics).toContain("Texas Geography");

    const teksCodes = curriculumService.listTeksCodes();
    expect(teksCodes).toContain("4.9D(i)");
    expect(teksCodes).toContain("4.9D(iii)");
    expect(teksCodes).toContain("4.6B");
    expect(teksCodes).toContain("4.7C");
    expect(teksCodes).toContain("4.6E");

    const geographyPassages =
      curriculumService.filterPassagesByTopic("Texas Geography");
    expect(geographyPassages.map((p) => p.id)).toEqual([
      "texas-natural-regions",
    ]);

    const historyPassages =
      curriculumService.filterPassagesByTopic("Texas History");
    expect(historyPassages.map((p) => p.id)).toEqual([
      "texas-explorers",
      "texas-cattle-trails",
    ]);

    // Accepts both bare code ("4.6E") and prefixed ("TEKS 4.6E")
    expect(
      curriculumService.filterPassagesByTeksCode("4.6E").map((p) => p.id),
    ).toEqual(["texas-cattle-trails"]);
    expect(
      curriculumService.filterPassagesByTeksCode("TEKS 4.9D(iii)").map(
        (p) => p.id,
      ),
    ).toEqual(["texas-natural-regions", "texas-cattle-trails"]);

    // Combined multi-facet query
    const combined = curriculumService.queryPassages({
      topic: "Texas History",
      teksCode: "4.9D(iii)",
      searchText: "cattle",
    });
    expect(combined.map((p) => p.id)).toEqual(["texas-cattle-trails"]);
  });
});
