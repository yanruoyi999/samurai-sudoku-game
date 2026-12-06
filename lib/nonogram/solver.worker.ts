import { solveNonogram } from './solver';

self.addEventListener('message', (event: MessageEvent<{ rows: number[][]; columns: number[][] }>) => {
  const { rows, columns } = event.data;
  self.postMessage(solveNonogram(rows, columns));
});
