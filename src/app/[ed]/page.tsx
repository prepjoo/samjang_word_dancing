import { notFound } from 'next/navigation';
import { isEd } from '../../../content/editions';
import EdHome from '../../components/EdHome';
import { edMeta, getEd, getManual, getPage, stepsOf } from '../../lib/data';

export default async function Page({ params }: { params: Promise<{ ed: string }> }) {
  const { ed } = await params; if (!isEd(ed)) notFound();
  const box = getPage(ed, 'p03')?.body.find((b) => b.k === 'table')?.rows || [];
  const d = getEd(ed);
  return <EdHome ed={ed} meta={edMeta(ed)} steps={stepsOf(ed)} man={getManual(ed)} box={box} extra={d.sets.filter((s) => s.extra).map((s) => s.name)} />;
}
