import { describe, expect, it } from "vitest";
import {
  clampFixedMenuPosition,
  computeFloatingPillPosition,
  findSentenceBounds,
} from "@/lib/selectionUtils";

describe("selectionUtils — floating pill & context menu positioning", () => {
  it("clamps right-click context menu inside viewport bounds near bottom-right corner", () => {
    const pos = clampFixedMenuPosition(
      { x: 1220, y: 760 },
      { width: 310, height: 280 },
      { width: 1280, height: 800 },
      12,
    );
    expect(pos.left).toBeGreaterThanOrEqual(12);
    expect(pos.left + 310).toBeLessThanOrEqual(1280 - 12);
    expect(pos.top).toBeGreaterThanOrEqual(12);
    expect(pos.top + 280).toBeLessThanOrEqual(800 - 12);
  });

  it("places floating pill above the highlight when space permits and flips below near the sticky header", () => {
    const above = computeFloatingPillPosition(
      { top: 320, bottom: 344, left: 200, right: 500, width: 300 },
      { width: 340, height: 48 },
      { width: 1280, height: 800 },
    );
    expect(above.placement).toBe("above");
    expect(above.top).toBeLessThan(320);

    const below = computeFloatingPillPosition(
      { top: 90, bottom: 114, left: 200, right: 500, width: 300 },
      { width: 340, height: 48 },
      { width: 1280, height: 800 },
    );
    expect(below.placement).toBe("below");
    expect(below.top).toBeGreaterThanOrEqual(114);
  });

  it("extracts clean sentence bounds around a character offset", () => {
    const paragraph =
      "First sentence here. Second sentence about Texas! Third sentence?";
    const midSecond = paragraph.indexOf("Texas");
    const bounds = findSentenceBounds(paragraph, midSecond);
    expect(paragraph.slice(bounds.start, bounds.end)).toBe(
      "Second sentence about Texas!",
    );
  });
});
