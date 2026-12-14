import { dots, edges } from './shingoki/board';

export const boards = [
  { black: ['A1', 'C1'], white: ['B3'] },
  { black: ['A1', 'C4'], white: ['C1'] },
];

export function checkLoop(board: typeof boards[number], lines: string[]) {
  const graph = dots.map((): number[] => []);
  for (const id of lines) {
    const e = edges.find(edge => edge.id === id);
    if (!e || graph[e.a].includes(e.b)) return 'degree';
    graph[e.a].push(e.b);
    graph[e.b].push(e.a);
  }
  if (graph.some(n => n.length > 2)) return 'degree';
  if ([...board.black, ...board.white].some(p => !graph[dots.indexOf(p)].length)) return 'missing';
  if (graph.some(n => n.length === 1)) return 'open';
  const seen = new Set<number>();
  function visit(i: number) {
    if (seen.has(i)) return;
    seen.add(i);
    graph[i].forEach(visit);
  }
  visit(dots.indexOf(board.black[0]));
  if (seen.size !== lines.length) return 'multiple';
  const turns = (i: number) => graph[i][0] + graph[i][1] !== 2 * i;
  for (const dot of board.black) {
    const i = dots.indexOf(dot);
    if (!turns(i) || graph[i].some(turns)) return 'black';
  }
  for (const dot of board.white) {
    const i = dots.indexOf(dot);
    if (turns(i) || !graph[i].some(turns)) return 'white';
  }
  return 'solved';
}
