import { describe, expect, it } from "vitest";
import { getGridCells, globalToLocal } from "./coordinates";
import { includesCell, viewForSelection } from "./board-view";

describe("phone grid view", () => {
  it("keeps the full board interactive and reveals a hint outside the current grid", () => {
    const hint = { row: 19, col: 20 };
    expect(viewForSelection(null, hint)).toBeNull();
    expect(viewForSelection(0, hint)).toBe(4);
    expect(viewForSelection(0, null)).toBe(0);
  });
  for (const corner of [0, 1, 3, 4] as const) {
    it(`keeps the same nine shared cells between grid ${corner} and the center`, () => {
      const shared = getGridCells(corner).filter(cell => includesCell(2, cell));
      expect(shared).toHaveLength(9);
      for (const pos of shared) {
        expect(globalToLocal(pos)).toHaveLength(2);
        expect(viewForSelection(corner, pos)).toBe(corner);
        expect(viewForSelection(2, pos)).toBe(2);
      }
    });
  }
});
