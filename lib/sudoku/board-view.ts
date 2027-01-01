import { globalToLocal, type GlobalPosition, type LocalPosition } from "./coordinates";

export type GridView = LocalPosition["grid"] | null;

export function includesCell(grid: GridView, pos: GlobalPosition) {
  return grid === null || globalToLocal(pos).some(part => part.grid === grid);
}

// A hint or arrow key can move beyond a magnified grid. Stay on the current side
// of a shared box until the selected cell actually leaves the grid.
export function viewForSelection(grid: GridView, pos: GlobalPosition | null): GridView {
  if (!pos || includesCell(grid, pos)) return grid;
  return globalToLocal(pos)[0]?.grid ?? null;
}
