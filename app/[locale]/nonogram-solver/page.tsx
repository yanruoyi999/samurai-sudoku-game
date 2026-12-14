import type { Metadata } from 'next';
import Link from 'next/link';
import { NonogramPractice } from '@/components/nonogram/NonogramPractice';
import { buildLanguageAlternates, buildLocalizedUrl } from '@/lib/seo';

const path = '/nonogram-solver';
type Props = { params: Promise<{ locale: string }> };

const copy = {
  en: {
    title: 'Nonogram Solver | Check Clues and Find Conflicts',
    heading: 'Nonogram Solver',
    description: 'Solve a Nonogram, Picross, or Griddlers puzzle from its row and column clues. Check uniqueness and see what proves a conflict.',
    help: 'How to enter your clues',
    steps: [
      'Choose the number of rows and columns. Enter row clues from top to bottom and column clues from left to right.',
      'Type each run of filled cells as shown, separated by spaces or commas. Use 0 or leave the input blank for a line with no filled cells.',
      'Check clues to see a grid, a warning if more than one grid fits, or an explanation if the clues cannot all hold.',
    ],
    meaning: 'Reading a conflict',
    explanation: 'When a row and column force opposite states at the same cell, the checker shows both clues. Recheck the original puzzle to decide which clue to correct. If the search reaches its limit, the checker leaves the result undetermined.',
    local: 'The checker supports black-and-white grids up to 15 × 15 and solves them locally in your browser.',
    many: 'If several grids fit, compare your copy against the original before treating any sample grid as the answer. A missing separator or an accidentally blank clue can change which grids fit.',
    practice: 'Try the two practice boards if you want to check your reasoning. Look for one conflict in the first board, then repair a copied line in the second using the same rule.',
    sudoku: 'Looking for the classic Sudoku solver?',
    otherLanguage: '简体中文',
  },
  zh: {
    title: '数织求解器｜检查行列线索与冲突格',
    heading: '数织求解器',
    description: '输入数织（Nonogram、Picross、Griddlers）的行列线索，检查是否唯一解，查看能证明的冲突。',
    help: '怎样输入线索',
    steps: [
      '先选行数和列数。行线索从上到下填，列线索从左到右填。',
      '按原题抄入每段黑格的长度，数字间用空格或逗号分隔。整行或整列没有黑格时填 0 或留白。',
      '检查线索可以看到一个符合条件的棋盘、多个解的提示，或无法同时满足线索的说明。',
    ],
    meaning: '怎样看懂冲突',
    explanation: '当一行和一列要求同一格处于相反状态时，工具会给出这两条线索。请回看原题确认要改哪条。若达到搜索上限，工具会保留未判定状态。',
    local: '求解在浏览器本地完成，支持最大 15 × 15 的黑白数织。',
    many: '如果同一组线索有多个解，请先对照原题复查，再把任何一个示例棋盘作为答案。抄漏两段中间的分隔，或把一条有黑格的线索留白，都会改变可行的棋盘。',
    practice: '想判断自己是否理解冲突，可以选「数织练习」做两题。先判断哪一格具有互相矛盾的要求，再用同一条规则纠正另一题里抄错的线索。',
    sudoku: '打开经典数独求解器',
    otherLanguage: 'English',
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = (await params).locale === 'zh' ? 'zh' : 'en';
  const c = copy[locale];
  const canonical = buildLocalizedUrl(locale, path);
  return {
    title: c.title,
    description: c.description,
    alternates: { canonical, languages: buildLanguageAlternates(path) },
    openGraph: { title: c.title, description: c.description, url: canonical, type: 'website' },
    robots: { index: true, follow: true },
  };
}

export default async function NonogramPage({ params }: Props) {
  const locale = (await params).locale === 'zh' ? 'zh' : 'en';
  const other = locale === 'zh' ? 'en' : 'zh';
  const c = copy[locale];
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: c.heading,
    description: c.description,
    url: buildLocalizedUrl(locale, path),
    inLanguage: locale,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Web browser',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
  return <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 leading-relaxed sm:px-8">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    <header className="space-y-2">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{c.heading}</h1>
      <p className="text-muted-foreground">{c.description}</p>
    </header>
    <NonogramPractice locale={locale} startWithTool={process.env.NODE_ENV === 'production'} />
    <section aria-labelledby="nonogram-instructions" className="space-y-2">
      <h2 className="text-xl font-semibold" id="nonogram-instructions">{c.help}</h2>
      <ol className="list-decimal space-y-1 pl-5">{c.steps.map((step) => <li key={step}>{step}</li>)}</ol>
    </section>
    <section aria-labelledby="nonogram-conflict" className="space-y-2">
      <h2 className="text-xl font-semibold" id="nonogram-conflict">{c.meaning}</h2>
      <p>{c.explanation}</p>
      <p>{c.many}</p>
      <p>{c.practice}</p>
      <p>{c.local}</p>
    </section>
    <nav className="flex flex-wrap gap-x-5 gap-y-2 text-primary underline underline-offset-4">
      <Link href={`/${locale}/masyu-puzzle`}>{locale === "zh" ? "玩两道珍珠回路" : "Try two Masyu loop puzzles"}</Link>
      <Link href={`/${locale}/sudoku-solver`}>{c.sudoku}</Link>
      <Link href={`/${other}${path}`} hrefLang={other} lang={other}>{c.otherLanguage}</Link>
    </nav>
  </main>;
}
