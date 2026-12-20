import { notFound } from 'next/navigation';
import { isEd, STEPS } from '../../../../../content/editions';
import StepShell from '../../../../components/Steps';
import { getEd, getPage, stepsOf, tableGuide } from '../../../../lib/data';

export function generateStaticParams() { return (['cho', 'adult'] as const).flatMap((ed) => STEPS[ed].map((s) => ({ ed, step: s.id }))); }
export default async function Page({ params }: { params: Promise<{ ed: string; step: string }> }) {
  const { ed, step: id } = await params; if (!isEd(ed)) notFound();
  const steps = stepsOf(ed); const i = steps.findIndex((s) => s.id === id); if (i < 0) notFound();
  const step = steps[i]; const page = getPage(ed, step.page)!;
  return <StepShell ed={ed} data={getEd(ed)} step={step} page={page} guide={tableGuide(ed, step)} subGuide={step.sub ? tableGuide(ed, step, step.sub.section) : undefined} prev={steps[i - 1]} next={steps[i + 1]} />;
}
