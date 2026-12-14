'use client';
import { useRef, useState } from 'react';
import { trackInteraction } from '@/lib/analytics/events';
import { boards, checkLoop } from '@/lib/masyu';
import { qaSource } from '@/lib/shingoki/traffic';
import { ShingokiBoard } from './shingoki/ShingokiBoard';

const primary = 'rounded-xl bg-teal-800 px-5 py-3 font-semibold text-white disabled:opacity-50';
const secondary = 'rounded-xl border px-4 py-3 disabled:opacity-50';
export function Masyu({ locale }: {locale: 'en'|'zh'}) {
  const t = (en:string, zh:string) => locale === 'zh' ? zh : en;
  const [stage, setStage] = useState(0);
  const [lines, draw] = useState<string[]>([]);
  const [reason, choose] = useState('');
  const [feedback, set] = useState('');
  const [done, finish] = useState(false);
  const sent = useRef(new Set<string>());
  const level = stage === 2 ? 2 : 1;
  const board = boards[level - 1];
  function emit(event:string, outcome:string) {
    const key = level + event;
    if (sent.current.has(key)) return;
    sent.current.add(key);
    trackInteraction('masyu_' + event,{ locale, puzzle_number:level, outcome,
      qa_source:qaSource(new URLSearchParams(window.location.search).get('qa') ?? undefined) });
  }
  function select(id:string) {
    if (done) return;
    set('');
    draw(lines.includes(id) ? lines.filter(x=>x!==id) : stage===0 ? [id] : [...lines,id]);
    emit('start','first_edge');
  }
  function check() {
    if (stage===0) {
      const correct = ['A1-B1','A1-A2'].includes(lines[0]) && reason==='1';
      emit('reason_submit',correct?'correct':'incorrect');
      if (!correct) {
        set(t('Try again. Look at the pearl color and the two sides of the corner.','再试一次，留意珠子的颜色和角落的两条边。'));
        return;
      }
      setStage(1);
      set(t('Exactly right. Keep that edge.','正确，已保留这条边。'));
      return;
    }
    const result=checkLoop(board,lines);
    const messages={
      degree:t('A point has too many lines.','有点连接了超过两条边。'),
      missing:t('A pearl is still unconnected.','还有珍珠没连上。'),
      open:t('There are loose ends.','线条还没有闭合。'),
      multiple:t('Join everything in a single loop.','只能有一个闭环。'),
      black:t('Check the turn and both straight neighbors at each black pearl.','检查每颗黑珠的转弯和两侧的直行点。'),
      white:t('Check the straight path and adjacent turn at each white pearl.','检查每颗白珠的直行和相邻转弯。'),
      solved:t('One loop, every pearl satisfied!','闭环完成，所有珍珠都符合规则！')
    };
    set(messages[result]);
    if(result==='solved') finish(true);
    emit('first_check',result);
    if(result==='solved') emit('complete',level===1?'guided':'independent');
  }
  return <section className="grid gap-5 rounded-3xl border bg-card p-3 sm:p-6 md:grid-cols-2">
    <div className="mx-auto w-full max-w-sm">
      <ShingokiBoard locale={locale} selected={lines} disabled={done} onSelect={select}
        clues={[...board.black.map(dot=>({dot,color:'black' as const})),...board.white.map(dot=>({dot,color:'white' as const}))]}/>
    </div>
    <div className="space-y-3">
      <p className="text-sm font-bold tracking-wider">MASYU · 0{level} / 02</p>
      <h2 className="text-xl font-bold">{stage===0?t('Which edge must touch A1?','哪条必走边与 A1 相接？'):stage===1?t('Close the first loop','完成第一条回路'):t('Solve a fresh board on your own','独立完成新棋盘')}</h2>
      {stage===0 && <fieldset className="space-y-2"><legend>{t('Tap one dashed line at A1, then choose why.','点选 A1 旁的一段虚线，再选原因。')}</legend>
        {[t('All empty dots must be visited.','每个空点都要经过。'),t('A black corner must turn using its only two exits.','角落的黑珠必须转弯，只有两个出口。'),t('The loop must start on a white pearl.','回路必须从白珠出发。')].map((r,i)=>
          <label key={r} className="flex cursor-pointer items-center gap-3 rounded-xl border p-3"><input type="radio" name="reason" value={i} checked={reason===String(i)} onChange={e=>choose(e.target.value)}/>{r}</label>)}</fieldset>}
      {stage===1 && <p>{t('A1 can only exit right and down. Both neighboring dots must be straight, so extend to C1 and A3.','A1 只能向右和向下走。两侧相邻点都要直行，因此横线延至 C1，竖线延至 A3。')}</p>}
      {stage>0 && <p>{t('Tap between dots to draw. Tap a solid line to erase it.','点两点之间连线，再点一次擦除。')}</p>}
      <p role="status" className="font-semibold">{feedback}</p>
      <div className="flex flex-wrap gap-2">
        {done ? <button className={primary} onClick={()=>{setStage(level===1?2:0);finish(false);draw([]);choose('');set('');}}>
          {level===1?t('Play puzzle 2','进入第二题'):t('Play again','再玩一次')}</button> : <>
          <button className={primary} disabled={!lines.length || (stage===0&&!reason)} onClick={check}>{stage===0?t('Check reason','核对理由'):t('Check loop','检查回路')}</button>
          <button className={secondary} disabled={!lines.length} onClick={()=>{draw(lines.slice(0,-1));set('')}}>{t('Remove last','移除末边')}</button>
          <button className={secondary} disabled={!lines.length} onClick={()=>{draw([]);set('')}}>{t('Clear','清空')}</button>
        </>}
      </div>
    </div>
  </section>;
}
