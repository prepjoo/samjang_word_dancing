import { notFound } from 'next/navigation';
import { isEd } from '../../../content/editions';

export function generateStaticParams() { return [{ ed: 'cho' }, { ed: 'adult' }]; }
export const dynamicParams = false;
export default async function EdLayout({ children, params }: { children: React.ReactNode; params: Promise<{ ed: string }> }) {
  const { ed } = await params; if (!isEd(ed)) notFound();
  return <>{children}</>;
}
