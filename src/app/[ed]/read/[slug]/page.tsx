import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isEd } from '../../../../../content/editions';
import { BookBody, EdNav } from '../../../../components/ui';
import { edMeta, getPage, getPages, stepsOf } from '../../../../lib/data';

export function generateStaticParams() { return (['cho', 'adult'] as const).flatMap((ed) => getPages(ed).map((p) => ({ ed, slug: p.slug }))); }
export default async function Page({ params }: { params: Promise<{ ed: string; slug: string }> }) {
  const { ed, slug } = await params; if (!isEd(ed)) notFound();
  const pages = getPages(ed); const i = pages.findIndex((p) => p.slug === slug); const page = getPage(ed, slug); if (!page) notFound();
  const st = stepsOf(ed).find((s) => s.page === slug);
  return (<main className="wrap narrow">
    <p className="muted" style={{ margin: 0 }}><Link href={`/${ed}/read`}>← 읽기 자료 차례</Link></p>
    <span className="tag">{edMeta(ed).name} · 카드북 {i + 1} / {pages.length}</span><h1 style={{ fontSize: 'clamp(25px,4.4vw,36px)' }}>{page.title}</h1><EdNav ed={ed} />
    <BookBody body={page.body} img={st && st.id !== 'open' ? st.img : undefined} />
    {st && <div className="card center gap"><p style={{ marginBottom: 10 }}>이 장의 놀이를 해 봅니다.</p><Link className="btn pri" href={`/${ed}/play/${st.id}`}>{st.no} · {st.name} 하러 가기</Link></div>}
    <div className="row gap" style={{ justifyContent: 'space-between', marginTop: 30 }}>
      {pages[i - 1] ? <Link className="btn sm ghost" href={`/${ed}/read/${pages[i - 1].slug}`}>← {pages[i - 1].title.slice(0, 16)}</Link> : <span />}
      {pages[i + 1] && <Link className="btn sm" href={`/${ed}/read/${pages[i + 1].slug}`}>{pages[i + 1].title.slice(0, 16)} →</Link>}
    </div>
  </main>);
}
