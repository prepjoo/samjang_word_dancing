'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Step } from '../../content/editions';
import type { Block } from '../lib/data';
import { day, loadDone, type Done } from '../lib/store';
import { BookBody, EdNav, tx } from './ui';

export default function EdHome({ ed, meta, steps, box, seat, rules }: { ed: string; meta: { name: string; who: string; cards: number }; steps: Step[]; box: Block[]; seat: Block[]; rules: Block[] }) {
  const [done, setDone] = useState<Done>({}); const [two, setTwo] = useState(false);
  useEffect(() => setDone(loadDone()), []);
  const next = steps.find((s) => !done[`${ed}:${s.id}`]) || steps[0]; const any = steps.some((s) => done[`${ed}:${s.id}`]);
  return (<main className="wrap">
    <div className="edhead"><div><span className="tag">삼장법사의 워드댄싱 · {meta.who} · 카드 {meta.cards}장</span><h1>{meta.name}</h1></div>
      <Link className="btn pri" href={`/${ed}/play/${next.id}`}>{any ? '이어서 하기' : '처음부터 시작하기'} · {next.no}</Link></div>
    <EdNav ed={ed} />
    <div className="row" style={{ marginBottom: 14 }}><span className="muted">{tx(ed, '오늘은 얼마나 할까요?', '오늘은 얼마나 하시겠습니까?')}</span><button className={`chip ${!two ? 'on' : ''}`} onClick={() => setTwo(false)}>한 시간 판</button><button className={`chip ${two ? 'on' : ''}`} onClick={() => setTwo(true)}>두 시간 판</button></div>
    <div className="path">{steps.map((s) => { const d = done[`${ed}:${s.id}`]; const off = !two && s.mins[0] === '없음'; return (
      <Link key={s.id} href={`/${ed}/play/${s.id}`} className={`card stepcard ${off ? 'off' : ''}`}>
        <img src={`/img/${s.img}.jpg`} alt="" />
        <div><span className="tag">{s.no} · {off ? '두 시간 판에서만' : two ? s.mins[1] : s.mins[0]}</span><h3>{s.name}</h3>{s.sub && two && <span className="muted">마지막 10분은 {s.sub.name}</span>}</div>
        {d ? <span className="stamp">✓ {d.n}번 · {day(d.last)}</span> : <span className="stamp no">아직</span>}
      </Link>); })}</div>
    <p className="muted gap">{tx(ed, '처음 하는 날은 한 시간 판을 권해요. 한 번에 다 하지 않고, 하루에 한 판씩 나누어 해도 돼요.', '처음 하는 날은 한 시간 판을 권합니다. 한 번에 다 하지 않고, 하루에 한 판씩 나누어 해도 됩니다.')}</p>
    <details className="more"><summary>상자에 든 카드와 자리 잡기</summary><BookBody body={[{ k: 'h2', t: '상자에 든 카드' }, ...box, { k: 'h2', t: '자리와 사람 수' }, ...seat, { k: 'h2', t: '놀이하는 동안 지킬 약속' }, ...rules]} /></details>
  </main>);
}
