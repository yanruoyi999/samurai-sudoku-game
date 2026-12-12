import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import MinesweeperGameClient from "./MinesweeperGameClient";

vi.stubGlobal("React", React);

describe("Minesweeper beginner board", () => {
  it("renders nine flexible columns with square buttons that fill each track", () => {
    const html = renderToStaticMarkup(<MinesweeperGameClient locale="en" isZh={false} />);
    const cells = html.match(/<button [^>]*aria-label="Row [^>]+>/g) ?? [];

    expect(html).toContain("grid-template-columns:repeat(9, minmax(0, 2.25rem))");
    expect(cells).toHaveLength(81);
    for (const cell of cells) {
      expect(cell).toContain("aspect-square");
      expect(cell).toContain("w-full");
    }
  });
});
