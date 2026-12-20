import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isEd } from '../../../../content/editions';
import { EdNav } from '../../../components/ui';
import { edMeta, getPages, stepsOf } from '../../../lib/data';

export default async function Page({ params }: { params: Promise<{ ed: string }> }) {
  const { ed } = await params; if (!isEd(ed)) notFound();
  const pages = getPages(ed); const steps = stepsOf(ed);
  const mins = (n: number) => Math.max(1, Math.round(n / 450));
  return (<main className="wrap narrow">
    <span className="tag">{edMeta(ed).name} · 카드북</span><h1>읽기 자료</h1><EdNav ed={ed} />
    <p>카드북을 장마다 나누어 실었습니다. 첫째 장부터 다섯째 장까지가 놀이의 다섯 마디(네 판과 맺음)입니다.</p>
    <div className="toc">{pages.map((p) => { const len = JSON.stringify(p.body).length; const st = steps.find((s) => s.page === p.slug && s.id !== 'open'); return (
      <Link key={p.slug} href={`/${ed}/read/${p.slug}`} className="card"><span><b>{p.title}</b>{st && <><br /><span className="muted">{st.no} · {st.name}</span></>}</span><small>읽는 데 {mins(len)}분쯤</small></Link>); })}</div>
  </main>);
}
