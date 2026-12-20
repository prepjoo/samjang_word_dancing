import { notFound } from 'next/navigation';
import { isEd, STEPS } from '../../../../../content/editions';
import StepShell from '../../../../components/Steps';
import { getEd, manSec, stepsOf, type ManSec } from '../../../../lib/data';

export function generateStaticParams() { return (['cho', 'adult'] as const).flatMap((ed) => STEPS[ed].map((s) => ({ ed, step: s.id }))); }
export default async function Page({ params }: { params: Promise<{ ed: string; step: string }> }) {
  const { ed, step: id } = await params; if (!isEd(ed)) notFound();
  const steps = stepsOf(ed); const i = steps.findIndex((s) => s.id === id); if (i < 0) notFound();
  const step = steps[i];
  const boxes = (step.box || []).map((h) => manSec(ed, h)).filter(Boolean) as ManSec[];
  return <StepShell ed={ed} data={getEd(ed)} step={step} man={manSec(ed, step.man)} boxes={boxes} prev={steps[i - 1]} next={steps[i + 1]} />;
}
