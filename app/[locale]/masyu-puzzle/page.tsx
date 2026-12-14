import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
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
  const {locale: lang}=await params;
  if (lang!=='en' && lang!=='zh') notFound();
  const zh=lang==='zh';
  const locale=zh?'zh':'en';
  const other=zh?'en':'zh';
  return <main className="mx-auto max-w-4xl space-y-5 px-4 py-8">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({
      '@context':'https://schema.org','@type':'Game',name:zh?'珍珠回路 Masyu':'Masyu Puzzle',
      inLanguage:locale,url:buildLocalizedUrl(locale,path),description:intro[locale],
      numberOfPlayers:{'@type':'QuantitativeValue',value:1}
    })}}/>
    <header className="space-y-2">
      <div className="flex justify-between text-sm"><span>{zh?'逻辑谜题 · 4 × 4':'LOGIC PUZZLES · 4 × 4'}</span>
        <Link href={'/'+other+path} lang={other} hrefLang={other} className="underline">{zh?'English':'简体中文'}</Link></div>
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
    <section className="space-y-2">
      <h2 className="text-xl font-bold">{zh?'两个容易混淆的走法':'Two common mistakes'}</h2>
      <p>{zh?'黑珠转弯后，能马上再拐吗？假设黑珠在 B3，从上方走进来，向右走到 C3。如果在 C3 就向下拐，虽然黑珠处转对了，紧邻的 C3 却没有直走。向右这一侧必须再走到 D3。也要回头检查进来的那一侧，若贴着边界没有空间直行，这个方向就不能用。':'Can you turn twice in a row at a black pearl? Imagine turning right at a black pearl and then immediately down at the next dot. The first turn is fine, but the second comes too soon. Extend at least one more segment before turning. Check the approach side as well.'}</p>
      <p>{zh?'白珠两侧都要拐弯吗？只需一侧转弯。假设白珠在一条横线上，左边紧邻的点已经向下转，右边就可以继续水平前进。如果你在左边隔了一个点才拐弯，这一侧就不算，必须检查右侧紧邻的点有没有转弯。':'Does a white pearl need two turns? One is enough. If the dot just to the left turns down, the path to the right may continue straight. A turn two dots away does not count.'}</p>
      <p>{zh?'操作提示：列从左到右标为 A 到 D，行从上到下标为 1 到 4。第一题要先选一条边，再选理由。答错可以重试。进入第二题后不会提供答案线条，检查按钮只指出违反了哪一类规则。':'Columns run from A to D and rows from 1 to 4. Choose an edge and a reason on the first board. On the second, Check loop identifies a broken rule without drawing the answer.'}</p>
    </section>
    <nav className="flex flex-wrap gap-4 underline">
      <Link href={'/'+locale+'/nonogram-solver'}>{zh?'试试数织求解器':'Try the Nonogram solver'}</Link>
      <Link href={'/'+locale+'/games/samurai'}>{zh?'每日武士数独':'Daily Samurai Sudoku'}</Link>
    </nav>
  </main>;
}
