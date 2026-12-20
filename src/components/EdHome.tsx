'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { Step } from '../../content/editions';
import type { ManSec } from '../lib/data';
import { day, loadDone, type Done } from '../lib/store';
import { EdNav, FACE, ManBox, ManSteps, tx } from './ui';

/** 판 하나의 첫 화면. 놀이 설명서의 차례 그대로: 1, 2, 3 → 판 고르기 → 함께 알아 둘 것. */
export default function EdHome({ ed, meta, steps, man, box, extra }: { ed: string; meta: { name: string; who: string; cards: number }; steps: Step[]; man: ManSec[]; box: string[][]; extra: string[] }) {
  const [done, setDone] = useState<Done>({}); const [two, setTwo] = useState(false);
  useEffect(() => setDone(loadDone()), []);
  const sec = (h: string) => man.find((s) => s.h.startsWith(h));
  const next = steps.find((s) => !done[`${ed}:${s.id}`]) || steps[0]; const any = steps.some((s) => done[`${ed}:${s.id}`]);
  const one23 = sec('1, 2, 3'); const who = sec('판마다'); const later = ['삼장법사의 약속', '사람 수와 시간', '질문카드와 연꽃카드', '집에 돌아가서', '돌아가서', '함께하는'].map(sec).filter(Boolean) as ManSec[];
  const roles = [['손오공', tx(ed, '주장만 말해요', '주장만 말합니다'), 1], ['저팔계', tx(ed, '이유만 말해요', '이유만 말합니다'), 2], ['사오정', tx(ed, '사실만 말해요', '사실만 말합니다'), 3], ['삼장법사', tx(ed, '묻기만 해요', '묻기만 합니다'), 0]] as const;
  return (<main className="wrap narrow">
    <span className="tag">삼장법사의 워드댄싱</span><h1>{meta.name}</h1>
    <p style={{ fontSize: 18 }}>{meta.who} · 둘에서 넷이 한 상에 · 한 시간 또는 두 시간 · {tx(ed, '쓰는 것은 없어요. 카드를 섞고, 가르고, 내려놓으며 말로만 해요.', '쓰는 것은 없습니다. 카드를 섞고, 가르고, 내려놓으며 말로만 합니다.')}</p>
    <EdNav ed={ed} />
    <div className="row"><Link className="btn pri" href={`/${ed}/play/${next.id}`}>{any ? `이어서 하기 · ${next.no}` : '첫째 판부터 시작하기'}</Link><Link className="btn" href={`/${ed}/read/p04`}>{tx(ed, '여는 이야기 읽기', '여는 이야기 읽기')}</Link></div>

    <section className="card gap">
      <h2>{tx(ed, '네 사람을 소개해요', '네 사람을 소개합니다')}</h2>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: 10 }}>{roles.map(([n, t, k]) => <div key={n} className="row" style={{ gap: 10, flexWrap: 'nowrap' }}><img src={`/img/${FACE[n]}-face.png`} alt="" style={{ width: 54, height: 54, borderRadius: '50%', flex: 'none' }} /><div><b>{n}</b><br /><span style={{ fontSize: 14.5 }}>{k ? <span className={`num n${k}`} style={{ fontSize: 12, marginRight: 4 }}>{k}</span> : null}{t}</span></div></div>)}</div>
      {one23 && <><h2 className="gap">{one23.h}</h2><ManSteps sec={one23} /></>}
    </section>

    <section className="gap" style={{ marginTop: 30 }}>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}><h2 style={{ margin: 0 }}>{tx(ed, '놀이 차례', '놀이 차례')}</h2>
        <div className="row"><button className={`chip ${!two ? 'on' : ''}`} onClick={() => setTwo(false)}>한 시간 할 때</button><button className={`chip ${two ? 'on' : ''}`} onClick={() => setTwo(true)}>두 시간 할 때</button></div></div>
      <div className="pan">{steps.map((s) => { const d = done[`${ed}:${s.id}`]; const off = !two && s.mins[0] === '없음'; return (
        <Link key={s.id} href={`/${ed}/play/${s.id}`} className="card" style={off ? { opacity: 0.5 } : undefined}>
          <img src={`/img/${s.img}.jpg`} alt="" />
          <div><span className="tag">{s.no} · {off ? '두 시간 할 때만' : two ? s.mins[1] : s.mins[0]}</span><h3>{s.name}</h3>{s.kind === 'dance' && extra.length > 0 && <span className="muted">새 세트 {extra.length}개 더 {extra.join(', ')}</span>}</div>
          {d ? <span className="stamp ok" style={{ fontSize: 13 }}>✓ {d.n}번 · {day(d.last)}</span> : <span className="stamp muted" style={{ fontSize: 13 }}>아직</span>}
        </Link>); })}</div>
      <p className="muted gap">{tx(ed, '한 시간이면 셋째 판까지 하고 맺어요. 두 시간이면 셋째 판 뒤에 십 분 쉬고 넷째 판까지 해요.', '한 시간이면 셋째 판까지 하고 맺습니다. 두 시간이면 셋째 판 뒤에 십 분 쉬고 넷째 판까지 합니다.')}</p>
    </section>

    {who && <ManBox sec={who} />}
    <details className="more"><summary>{tx(ed, '상자에 든 것', '상자에 든 것')} · {meta.cards}장</summary>
      <ul className="boxlist gap">{box.slice(1).filter((r) => r[0] !== '모두').map((r) => <li key={r[0]}><span>{r[0]}</span><b>{r[1]}장</b></li>)}</ul></details>
    {later.map((s) => <details key={s.h} className="more"><summary>{s.h}</summary><div className="gap"><ManSteps sec={s} /></div></details>)}
    {sec('세 가지 이름') && <details className="more"><summary>세 가지 이름</summary><div className="gap"><ManSteps sec={sec('세 가지 이름')!} /></div></details>}
  </main>);
}
