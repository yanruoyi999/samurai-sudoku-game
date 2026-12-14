import type { Metadata } from 'next';
import Link from 'next/link';
import { Masyu } from '@/components/Masyu';
import { buildLanguageAlternates, buildLocalizedUrl } from '@/lib/seo';

const path = '/masyu-puzzle';
type Props = { params: Promise<{locale:string}> };
const intro = {
  en: 'Draw one unbroken loop through all the pearls. Move horizontally or vertically between neighboring dots. Never cross or branch. Empty dots can be skipped.',
  zh: '用一条闭合的线穿过所有珍珠。只能连接水平或竖直相邻的点，不能交叉、分叉或重复经过同一点。空点可以跳过。'
};
export async function generateMetadata({params}:Props):Promise<Metadata> {
  const zh = (await params).locale==='zh';
  const title = zh?'珍珠回路 Masyu 在线玩｜两道入门题':'Masyu Puzzle Online – Two Interactive 4×4 Loops';
  const description = zh?'学会黑珠和白珠的走法，在第一题选择必走边并解释理由，再独立解开第二道原创珍珠回路。':'Learn the black and white pearl rules, pick a forced edge and explain it, then solve a second original Masyu puzzle without a walkthrough.';
  const canonical = buildLocalizedUrl(zh?'zh':'en',path);
  return {title,description,alternates:{canonical,languages:buildLanguageAlternates(path)},robots:{index:true,follow:true},openGraph:{title,description,url:canonical,type:'website'}};
}

export default async function Page({params}:Props) {
  const zh=(await params).locale==='zh';
  const locale=zh?'zh':'en';
  const other=zh?'en':'zh';
  return <main className="mx-auto max-w-4xl space-y-5 px-4 py-8">
    <header className="space-y-2">
      <div className="flex justify-between text-sm"><span>{zh?'逻辑谜题 · 4 × 4':'LOGIC PUZZLES · 4 × 4'}</span>
        <Link href={'/'+other+path} hrefLang={other} className="underline">{zh?'English':'简体中文'}</Link></div>
      <h1 className="text-3xl font-bold">{zh?'珍珠回路 Masyu':'Masyu Puzzle'}</h1>
      <p>{intro[locale]}</p>
    </header>
    <div className="grid gap-2 sm:grid-cols-2">
      <p className="rounded-xl bg-muted p-3"><strong>{zh?'● 黑珠　':'● Black pearl　'}</strong>{zh?'在珠上转弯，前后紧邻的两个点都必须直行。':'Turn on the pearl. Go straight at the dots immediately before and after it.'}</p>
      <p className="rounded-xl bg-muted p-3"><strong>{zh?'○ 白珠　':'○ White pearl　'}</strong>{zh?'在珠上直行，前后紧邻的两个点中至少一个要转弯。':'Go straight through the pearl. Turn at one or both of its immediate neighbors.'}</p>
    </div>
    <Masyu locale={locale}/>
    <section className="space-y-2">
      <h2 className="text-xl font-bold">{zh?'怎样检查自己的回路？':'How do I check a Masyu loop?'}</h2>
      <p>{zh?'选一个黑珠当起点，沿线走一圈。每个经过的点恰好连接两条边。如果走回起点还有没走过的线段，就画出了不相连的回路。':'Trace the line from any black pearl. Every visited dot needs exactly two connections. If you return to the start with lines left over, you have separate loops.'}</p>
      <p>{zh?'再沿相反方向走一遍。白珠两侧都转弯也可以，只要转弯发生在相邻点。黑珠旁边即使是空点，也要检查它是否直行。两道题各有唯一解，反向走仍是同一个解。':'Now trace it backwards. A white pearl can have a turn on both sides, provided the turns are directly next to it. Beside a black pearl, even an empty dot must continue straight. Each board has one solution, whichever way you trace it.'}</p>
    </section>
    <nav className="flex flex-wrap gap-4 underline">
      <Link href={'/'+locale+'/nonogram-solver'}>{zh?'试试数织求解器':'Try the Nonogram solver'}</Link>
      <Link href={'/'+locale+'/games/samurai'}>{zh?'每日武士数独':'Daily Samurai Sudoku'}</Link>
    </nav>
  </main>;
}
