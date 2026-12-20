import { notFound } from 'next/navigation';
import { isEd } from '../../../content/editions';
import EdHome from '../../components/EdHome';
import { edMeta, getPage, section, stepsOf } from '../../lib/data';

export default async function Page({ params }: { params: Promise<{ ed: string }> }) {
  const { ed } = await params; if (!isEd(ed)) notFound();
  const p3 = getPage(ed, 'p03');
  return <EdHome ed={ed} meta={edMeta(ed)} steps={stepsOf(ed)} box={section(p3, '상자에 든 카드')} seat={section(p3, '자리와 사람 수')} rules={section(p3, '놀이하는 동안 지킬 약속')} />;
}
