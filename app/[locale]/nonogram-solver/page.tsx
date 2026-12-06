import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NonogramPractice } from '@/components/nonogram/NonogramPractice';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Nonogram Solver | Samurai Sudoku',
  robots: { index: false, follow: false },
};

export default async function NonogramPreview({ params }: { params: Promise<{ locale: string }> }) {
  // Remove this preview gate only in a separately reviewed publication change.
  if (process.env.NODE_ENV !== 'development') notFound();

  const { locale } = await params;
  const language = locale === 'zh' ? 'zh' : 'en';
  return <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 leading-relaxed sm:px-8">
    <header className="space-y-2">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
        {language === 'zh' ? '数织求解器' : 'Nonogram Solver'}
      </h1>
      <p className="text-muted-foreground">
        {language === 'zh' ? '输入行列线索求解，或练习根据冲突纠正抄错的数字。' : 'Solve a puzzle from its row and column clues, or practise correcting a copied clue.'}
      </p>
    </header>
    <NonogramPractice locale={language} />
  </main>;
}
