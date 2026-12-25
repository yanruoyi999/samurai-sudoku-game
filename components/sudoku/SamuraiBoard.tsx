"use client";

import { useEffect, useCallback, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useSudokuStore } from "@/stores/sudoku-store";
import { GlobalPosition, globalToLocal, getAffectedCells, getGridCells, positionsEqual } from "@/lib/sudoku/coordinates";
import { trackInteraction } from "@/lib/analytics/events";
import { trackInteractionOncePerPuzzle } from "@/lib/analytics/once";
import { includesCell, viewForSelection, type GridView } from "@/lib/sudoku/board-view";
import { Cell } from "./Cell";

const BOARD_SIZE = 21;

// Origins (row, col) of the five overlapping 9x9 grids
const SUBGRIDS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [0, 12],
  [12, 0],
  [12, 12],
  [6, 6],
];

const VALID_CELL_KEYS = (() => {
  const keys = new Set<string>();

  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (globalToLocal({ row, col }).length > 0) {
        keys.add(`${row},${col}`);
      }
    }
  }

  return keys;
})();

const BOARD_CELLS: Array<{
  key: string;
  coordinateKey: string;
  isValid: boolean;
  position: GlobalPosition;
}> = Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, idx) => {
  const row = Math.floor(idx / BOARD_SIZE);
  const col = idx % BOARD_SIZE;
  const coordinateKey = `${row},${col}`;
  const position: GlobalPosition = { row, col };

  return {
    key: `${row}-${col}`,
    coordinateKey,
    isValid: VALID_CELL_KEYS.has(coordinateKey),
    position,
  };
});

const GRID_VIEWS = [null, 0, 1, 2, 3, 4] as const;
const SINGLE_GRID_CELLS = [0, 1, 2, 3, 4].map(index =>
  getGridCells(index).map(pos => BOARD_CELLS[pos.row * BOARD_SIZE + pos.col])
);
const GRID_NAMES = {
  en: ["Full", "Top left", "Top right", "Center", "Bottom left", "Bottom right"],
  zh: ["全盘", "左上", "右上", "中盘", "左下", "右下"],
};

export function SamuraiBoard({ mobile = false }: { mobile?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const viewControls = useRef<HTMLDivElement>(null);
  const [grid, setGrid] = useState<GridView>(null);
  const size = grid === null ? BOARD_SIZE : 9;
  const cells = grid === null ? BOARD_CELLS : SINGLE_GRID_CELLS[grid];
  const frames = grid === null ? SUBGRIDS : SUBGRIDS.slice(0, 1);
  const t = useTranslations("game");
  const locale = useLocale();
  const puzzleId = useSudokuStore((state) => state.puzzleId);
  const board = useSudokuStore((state) => state.board);
  const initial = useSudokuStore((state) => state.initial);
  const selectedCell = useSudokuStore((state) => state.selectedCell);
  const showConflicts = useSudokuStore((state) => state.showConflicts);
  const showCandidates = useSudokuStore((state) => state.showCandidates);
  const engine = useSudokuStore((state) => state.engine);
  const candidates = useSudokuStore((state) => state.candidates);
  const selectCell = useSudokuStore((state) => state.selectCell);
  const setCell = useSudokuStore((state) => state.setCell);
  const clearCell = useSudokuStore((state) => state.clearCell);
  const toggleCandidate = useSudokuStore((state) => state.toggleCandidate);
  const undo = useSudokuStore((state) => state.undo);
  const redo = useSudokuStore((state) => state.redo);
  const difficulty = useSudokuStore((state) => state.difficulty);
  const trackedFirstSelectionPuzzleId = useRef<string | null>(null);

  useEffect(() => {
    if (!mobile) return;
    return useSudokuStore.subscribe((state, previous) => {
      if (state.selectedCell !== previous.selectedCell) {
        setGrid(current => viewForSelection(current, state.selectedCell));
      }
    });
  }, [mobile]);

  const changeView = (next: GridView) => {
    if (next === grid) return;
    if (selectedCell && !includesCell(next, selectedCell)) selectCell(null);
    setGrid(next);
    viewControls.current?.scrollIntoView({ block: "start" });
    trackInteraction("samurai_board_view", {
      locale,
      puzzle_id: puzzleId,
      view: next === null ? "full" : "grid",
      grid_index: next ?? "all",
    });
  };

  const highlightedCellKeys = useMemo(() => {
    if (!selectedCell) return new Set<string>();

    const affected = getAffectedCells(selectedCell);
    return new Set(
      [...affected.row, ...affected.col, ...affected.box, ...affected.overlap]
        .filter((pos) => !positionsEqual(pos, selectedCell))
        .map((pos) => `${pos.row},${pos.col}`)
    );
  }, [selectedCell]);

  const conflictCellKeys = useMemo(() => {
    if (!showConflicts || !engine) return new Set<string>();

    const conflicts = new Set<string>();

    for (const { coordinateKey, isValid, position } of BOARD_CELLS) {
      if (!isValid) continue;

      const value = board[position.row][position.col];
      if (value !== 0 && engine.hasConflict(position, value)) {
        conflicts.add(coordinateKey);
      }
    }

    return conflicts;
  }, [showConflicts, engine, board]);

  const findNextSelectableCell = useCallback(
    (start: GlobalPosition, delta: { row: number; col: number }) => {
      let row = start.row + delta.row;
      let col = start.col + delta.col;

      while (row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE) {
        if (VALID_CELL_KEYS.has(`${row},${col}`) && !initial[row][col]) {
          return { row, col };
        }

        row += delta.row;
        col += delta.col;
      }

      return start;
    },
    [initial]
  );

  const trackFirstCellSelection = useCallback(
    (pos: GlobalPosition, source: "click" | "keyboard") => {
      if (!puzzleId || trackedFirstSelectionPuzzleId.current === puzzleId) return;

      trackedFirstSelectionPuzzleId.current = puzzleId;
      trackInteraction("sudoku_first_cell_select", {
        locale,
        puzzle_id: puzzleId,
        row: pos.row + 1,
        col: pos.col + 1,
        source,
      });
      trackInteractionOncePerPuzzle("first_cell_selected", puzzleId, {
        locale,
        row: pos.row + 1,
        col: pos.col + 1,
        source,
      });
    },
    [locale, puzzleId]
  );

  const trackFirstKeyboardInput = useCallback(
    (value: number) => {
      trackInteractionOncePerPuzzle("sudoku_first_number_input", puzzleId, {
        locale,
        value,
        note_mode: showCandidates,
        source: "keyboard",
      });
      trackInteractionOncePerPuzzle("first_number_entered", puzzleId, {
        locale,
        value,
        note_mode: showCandidates,
        source: "keyboard",
      });
    },
    [locale, puzzleId, showCandidates]
  );

  // Handle cell click
  const handleCellClick = useCallback(
    (pos: GlobalPosition) => {
      selectCell(pos);
      trackFirstCellSelection(pos, "click");
    },
    [selectCell, trackFirstCellSelection]
  );

  // Handle keyboard input
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      // The responsive layouts mount three boards with one shared store.
      // Only the visible board may act on a keystroke.
      if (!root.current?.getClientRects().length) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }

      if (!selectedCell) return;

      // Number keys (1-9)
      if (e.key >= "1" && e.key <= "9") {
        e.preventDefault();
        if (initial[selectedCell.row][selectedCell.col]) return;
        const num = parseInt(e.key);
        const currentValue = engine?.getValue(selectedCell) ?? 0;

        if (showCandidates) {
          if (currentValue !== 0) return;

          toggleCandidate(selectedCell, num);
          trackInteraction("sudoku_candidate_toggle", {
            difficulty: difficulty ?? "",
            input_method: "keyboard",
            puzzle_id: puzzleId ?? "",
            value: num,
          });
        } else {
          if (currentValue === num) return;

          setCell(selectedCell, num);
          trackInteraction("sudoku_cell_input", {
            difficulty: difficulty ?? "",
            input_method: "keyboard",
            puzzle_id: puzzleId ?? "",
            value: num,
          });
        }
        trackFirstKeyboardInput(num);
        return;
      }

      // Backspace or Delete to clear
      if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
        e.preventDefault();
        if (initial[selectedCell.row][selectedCell.col]) return;
        const key = `${selectedCell.row},${selectedCell.col}`;
        const hasValue = (engine?.getValue(selectedCell) ?? 0) !== 0;
        const hasCandidates = candidates.has(key);

        if (!hasValue && !hasCandidates) return;

        clearCell(selectedCell);
        trackInteraction("sudoku_cell_clear", {
          difficulty: difficulty ?? "",
          input_method: "keyboard",
          puzzle_id: puzzleId ?? "",
        });
        trackInteraction("cell_cleared", {
          difficulty: difficulty ?? "",
          input_method: "keyboard",
          puzzle_id: puzzleId ?? "",
        });
        return;
      }

      // Arrow keys for navigation
      const navigation: Record<string, { row: number; col: number }> = {
        ArrowUp: { row: -1, col: 0 },
        ArrowDown: { row: 1, col: 0 },
        ArrowLeft: { row: 0, col: -1 },
        ArrowRight: { row: 0, col: 1 },
      };
      const delta = navigation[e.key];
      if (delta) {
        e.preventDefault();
        const nextCell = findNextSelectableCell(selectedCell, delta);
        selectCell(nextCell);
        trackFirstCellSelection(nextCell, "keyboard");
      }
    },
    [
      selectedCell,
      showCandidates,
      setCell,
      clearCell,
      toggleCandidate,
      selectCell,
      difficulty,
      puzzleId,
      findNextSelectableCell,
      trackFirstCellSelection,
      trackFirstKeyboardInput,
      undo,
      redo,
      engine,
      candidates,
      initial,
    ]
  );

  // Add keyboard listener
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return (
    <div className="w-full max-w-3xl mx-auto" ref={root}>
      {mobile && (
        <div ref={viewControls} role="group" aria-label={locale === "zh" ? "选择要放大的棋盘" : "Choose a grid to enlarge"} className="mb-2 scroll-mt-24">
          <p className="mb-2 flex items-center justify-between text-sm">
            <strong aria-live="polite">
              {grid === null
                ? (locale === "zh" ? "全盘 · 21 × 21" : "Full board · 21 × 21")
                : GRID_NAMES[locale === "zh" ? "zh" : "en"][grid + 1] + " · 9 × 9"}
            </strong>
            <span className="text-xs text-muted-foreground">
              {grid === null ? (locale === "zh" ? "点小图放大单盘" : "Tap a grid to enlarge")
                : (locale === "zh" ? "重叠格同步" : "Shared cells stay in sync")}
            </span>
          </p>
          <div className="grid grid-cols-6 gap-1">
            {GRID_VIEWS.map((view, index) => {
              const label = GRID_NAMES[locale === "zh" ? "zh" : "en"][index];
              return (
                <button key={index} type="button" aria-pressed={grid === view} aria-label={label}
                  onClick={() => changeView(view)}
                  className="flex min-h-11 items-center justify-center rounded-lg border bg-background text-sm font-medium aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground">
                  {view === null ? label : (
                    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
                      {[[1, 1], [17, 1], [9, 9], [1, 17], [17, 17]].map(([x, y], id) => (
                        <rect key={id} x={x} y={y} width="10" height="10" rx="1.5" stroke="currentColor"
                          strokeWidth={id === view ? 2 : 1} opacity={id === view ? 1 : 0.45}
                          fill={id === view ? "currentColor" : "none"} />
                      ))}
                    </svg>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="relative w-full aspect-square">
      <div
        className="grid gap-0 w-full aspect-square"
        data-board-size={size}
        style={{
          gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
          gridTemplateRows: `repeat(${size}, minmax(0, 1fr))`
        }}
      >
        {cells.map(({ coordinateKey, isValid, key, position }) => {
          const { row, col } = position;

          // Skip cells that don't belong to any grid
          if (!isValid) {
            return (
              <div
                key={key}
                className="bg-muted/50"
              />
            );
          }

          // Show user-entered candidate notes. Engine candidates are surfaced in the number pad.
          const candidateNotes = candidates.get(coordinateKey);

          return (
            <Cell
              key={key}
              position={position}
              value={board[row][col]}
              isInitial={initial[row][col]}
              isSelected={
                selectedCell?.row === row && selectedCell?.col === col
              }
              isHighlighted={
                !!selectedCell && highlightedCellKeys.has(coordinateKey)
              }
              hasConflict={conflictCellKeys.has(coordinateKey)}
              candidates={candidateNotes}
              showCandidates={showCandidates}
              onClick={() => handleCellClick(position)}
            />
          );
        })}
      </div>

      {/* Box & sub-grid separators drawn on top so the samurai cross reads clearly */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox={`0 0 ${size} ${size}`}
        preserveAspectRatio="none"
        aria-hidden
      >
        {frames.map(([br, bc], i) => (
          <g key={i} stroke="hsl(var(--cell-box-line))" fill="none" strokeLinecap="square">
            {/* internal 3x3 lines */}
            {[3, 6].map((k) => (
              <line key={`v${k}`} x1={bc + k} y1={br} x2={bc + k} y2={br + 9} strokeWidth={0.1} />
            ))}
            {[3, 6].map((k) => (
              <line key={`h${k}`} x1={bc} y1={br + k} x2={bc + 9} y2={br + k} strokeWidth={0.1} />
            ))}
            {/* outer 9x9 frame */}
            <rect x={bc} y={br} width={9} height={9} strokeWidth={0.18} />
          </g>
        ))}
      </svg>
      </div>

      {/* Legend for mobile */}
      <div className="mt-4 text-sm text-center text-muted-foreground md:hidden">
        <p>{t("hintTapCell")}</p>
      </div>

      {/* Legend for desktop */}
      <div className="mt-4 text-sm text-center text-muted-foreground hidden md:block">
        <p>{t("hintKeyboard")}</p>
      </div>
    </div>
  );
}
