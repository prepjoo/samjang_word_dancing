import { notFound } from 'next/navigation';
import { isEd } from '../../../../content/editions';
import Gallery from '../../../components/Gallery';
import { edMeta, getEd } from '../../../lib/data';

export default async function Page({ params }: { params: Promise<{ ed: string }> }) {
  const { ed } = await params; if (!isEd(ed)) notFound();
  return <Gallery ed={ed} name={edMeta(ed).name} count={edMeta(ed).cards} data={getEd(ed)} />;
}
