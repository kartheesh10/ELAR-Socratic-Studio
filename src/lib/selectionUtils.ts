import type { SelectionRect } from "@/domain/reading";

export interface ViewportSize {
  width: number;
  height: number;
}

export interface FixedPosition {
  left: number;
  top: number;
}

/**
 * Clamps a fixed-position menu (such as a right-click context menu) inside
 * the viewport with a comfortable margin on all four edges.
 */
export function clampFixedMenuPosition(
  anchor: { x: number; y: number },
  menuSize: { width: number; height: number },
  viewport: ViewportSize,
  margin: number = 12,
): FixedPosition {
  const maxLeft = Math.max(margin, viewport.width - menuSize.width - margin);
  const maxTop = Math.max(margin, viewport.height - menuSize.height - margin);

  // If opening downward would clip the bottom edge, flip upward when space allows.
  const fitsBelow = anchor.y + menuSize.height + margin <= viewport.height;
  const preferredTop = fitsBelow
    ? anchor.y
    : anchor.y - menuSize.height >= margin
      ? anchor.y - menuSize.height
      : maxTop;

  // If opening rightward would clip the right edge, flip leftward when space allows.
  const fitsRight = anchor.x + menuSize.width + margin <= viewport.width;
  const preferredLeft = fitsRight
    ? anchor.x
    : anchor.x - menuSize.width >= margin
      ? anchor.x - menuSize.width
      : maxLeft;

  return {
    left: Math.max(margin, Math.min(preferredLeft, maxLeft)),
    top: Math.max(margin, Math.min(preferredTop, maxTop)),
  };
}

/**
 * Computes the fixed viewport position for the floating selection action pill.
 * Prefers placing the pill directly above the highlighted text; flips below
 * if the highlight is near the top edge / sticky header.
 */
export function computeFloatingPillPosition(
  selectionRect: SelectionRect,
  pillSize: { width: number; height: number },
  viewport: ViewportSize,
  margin: number = 12,
  gap: number = 10,
): FixedPosition & { placement: "above" | "below" } {
  const centerX = selectionRect.left + selectionRect.width / 2;
  const rawLeft = centerX - pillSize.width / 2;
  const maxLeft = Math.max(margin, viewport.width - pillSize.width - margin);
  const left = Math.max(margin, Math.min(rawLeft, maxLeft));

  // Leave room for the sticky studio header (~76px) when placing above.
  const topBoundary = Math.max(margin, 76);
  const aboveTop = selectionRect.top - pillSize.height - gap;

  if (aboveTop >= topBoundary) {
    return { left, top: aboveTop, placement: "above" };
  }

  const belowTop = selectionRect.bottom + gap;
  const maxTop = Math.max(margin, viewport.height - pillSize.height - margin);
  return {
    left,
    top: Math.max(margin, Math.min(belowTop, maxTop)),
    placement: "below",
  };
}

/**
 * Finds sentence boundaries around a character offset so right-clicking directly
 * on a sentence without dragging first still selects a clean sentence.
 */
export function findSentenceBounds(
  text: string,
  caretOffset: number,
): { start: number; end: number } {
  if (text.length === 0) {
    return { start: 0, end: 0 };
  }

  const safeOffset = Math.max(0, Math.min(text.length - 1, caretOffset));
  let start = safeOffset;
  while (start > 0) {
    const prev = text[start - 1];
    if (prev === "." || prev === "!" || prev === "?") {
      break;
    }
    start -= 1;
  }
  while (start < text.length && /\s/.test(text[start])) {
    start += 1;
  }

  let end = safeOffset;
  while (end < text.length) {
    const ch = text[end];
    end += 1;
    if (ch === "." || ch === "!" || ch === "?") {
      break;
    }
  }
  while (end > start && /\s/.test(text[end - 1])) {
    end -= 1;
  }

  return { start, end };
}
