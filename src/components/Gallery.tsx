'use client';
import { useState } from 'react';
import type { Ed } from '../lib/data';
import { EdNav, FACE, Flip, Num, Rows, tx } from './ui';

/** 상자에 든 카드를 종류마다 봅니다. 카드를 누르면 그림 면과 글 면이 바뀝니다. */
export default function Gallery({ ed, name, count, data }: { ed: string; name: string; count: number; data: Ed }) {
  const [on, setOn] = useState<string[]>([]); const f = (k: string) => ({ on: on.includes(k), onFlip: () => setOn(on.includes(k) ? on.filter((x) => x !== k) : [...on, k]) });
  const pic = (nm: string, bg: string, inner: React.ReactNode) => <div className="pc pic" style={{ backgroundImage: `url(/img/${bg}.jpg)` }}><span className="nm">{nm}</span><div>{inner}</div></div>;
  const txt = (nm: string, inner: React.ReactNode) => <div className="pc" style={{ minHeight: 230 }}><span className="nm">{nm}</span>{inner}</div>;
  const pairs = <T,>(a: T[]) => a.reduce<T[][]>((o, x, i) => (i % 2 ? o[o.length - 1].push(x) : o.push([x]), o), []);
  return (<main className="wrap">
    <span className="tag">{name} · 카드 {count}장</span><h1>카드 한 벌</h1><EdNav ed={ed} />
    <p>{tx(ed, '카드를 누르면 그림 면과 글 면이 바뀌어요. 상에서 카드를 찾을 때 견주어 보세요.', '카드를 누르면 그림 면과 글 면이 바뀝니다. 상에서 카드를 찾을 때 견주어 보십시오.')}</p>
    <h2 className="gap">역할카드 · 삼장법사 질문카드</h2>
    <div className="cards4">
      {data.roles.map((r) => <Flip key={r.name} label={r.name} {...f(r.name)} front={pic('역할카드', 'frame1', <><img src={`/img/${FACE[r.name]}.png`} alt="" style={{ height: 150, margin: '0 auto 6px' }} /><div className="plate">{r.name}<br /><small>{r.tag}</small></div></>)} back={txt('역할카드', <><h4>{r.name}</h4><Rows rows={r.rows} /></>)} />)}
      <Flip label="삼장법사 질문카드" {...f('ask')} front={pic('삼장법사 질문카드', 'frame2', <div className="plate">{data.ask.words.map((w) => <div key={w} style={{ fontSize: 24 }}>{w}</div>)}<small>{data.ask.pic}</small></div>)} back={txt('삼장법사 질문카드', <><Rows rows={data.ask.lines.map((l) => ({ h: `${l.q} → ${l.to}`, t: l.t }))} /><p className="muted gap">{data.ask.foot}</p></>)} />
    </div>
    <h2 className="gap">번호카드 · 균형체크카드{data.proof ? ' · 증명점검카드' : ''}</h2>
    <div className="cards4">
      {data.numbers.map((n) => <Flip key={n.n} label={`번호카드 ${n.n}`} {...f(`n${n.n}`)} front={pic('번호카드', `frame${n.n}`, <><Num n={n.n} cls="big" /><div className="plate gap">{n.label}</div></>)} back={txt('번호카드', <><div className="row" style={{ gap: 8, marginBottom: 8 }}><Num n={n.n} cls="mid" /><b>{n.label}</b></div><Rows rows={n.rows} /></>)} />)}
      {data.balance.map((b) => <Flip key={b.title} label={b.title} {...f(b.title)} front={pic('균형체크카드', 'frame2', <><svg viewBox="-4 -4 108 108" width="130"><circle cx="50" cy="50" r="50" fill="#fff" stroke="#1b1b1b" strokeWidth="1.5" /><path d="M50 0A50 50 0 0 0 50 100A25 25 0 0 0 50 50A25 25 0 0 1 50 0Z" fill="#1b1b1b" /><text x="24" y="54" textAnchor="middle" fontSize="11" fill="#fff" fontWeight="700">{b.dark}</text><text x="76" y="54" textAnchor="middle" fontSize="11" fontWeight="700">{b.light}</text></svg><div className="plate gap">{b.title}</div></>)} back={txt('균형체크카드', <><h4>{b.title}</h4><Rows rows={b.rows} /></>)} />)}
      {data.proof && <Flip label="증명점검카드" {...f('proof')} front={pic('증명점검카드', 'frame3', <><Num n={3} cls="big" /><div className="plate gap">{data.proof.pic.slice(1).join(' ')}</div></>)} back={txt('증명점검카드', <Rows rows={data.proof.rows} />)} />}
      {data.forms.map((fm) => <Flip key={fm.name} label={fm.name} {...f(fm.name)} front={pic('짜임카드', 'frame1', <div className="plate"><div style={{ fontSize: 24, marginBottom: 6 }}>{fm.name}</div>{fm.seq.map((s, i) => <div key={i} className="row" style={{ gap: 7, justifyContent: 'flex-start', fontSize: 15 }}><Num n={s.n} />{s.label}</div>)}</div>)} back={txt('짜임카드', <><h4>{fm.name}</h4><Rows rows={fm.rows} /></>)} />)}
    </div>
    <h2 className="gap">주제카드 · 한 장에 두 주제</h2>
    <div className="cards4">{pairs(data.topics).map((p) => <Flip key={p[0].no} label={`주제카드 ${p[0].no}`} {...f(`t${p[0].no}`)} front={pic('주제카드', 'back-topic', <div className="plate">주제카드</div>)} back={txt('주제카드', <dl>{p.map((t) => <div key={t.no}><dt>주제-{t.no}</dt><dd style={{ fontSize: 17 }}>{t.lines.join(' ')}</dd></div>)}</dl>)} />)}</div>
    <h2 className="gap">질문카드 · 쉬운 질문과 깊은 질문</h2>
    <div className="cards4">{data.questions.map((q) => <Flip key={q.no} label={`질문카드 ${q.no}`} {...f(`q${q.no}`)} front={pic('질문카드', 'back-q', <div className="plate" style={{ fontSize: 14 }}>{data.qfoot}</div>)} back={txt('질문카드', <dl><div><dt>쉬운 질문-{q.no}</dt><dd>{q.easy}</dd></div><div><dt>깊은 질문-{q.no}</dt><dd>{q.deep}</dd></div></dl>)} />)}</div>
    <h2 className="gap">연꽃카드</h2>
    <p className="muted">{tx(ed, '절에서 쓰는 말이 한 줄씩 있어요. 믿으라는 말이 아니라, 정말 그런지 내 생활에서 따져 보자는 말이에요. 절 밖에서 할 때는 빼도 돼요. 스님의 감수를 받기 전의 시험판이에요.', '절에서 쓰는 말이 한 줄씩 있습니다. 믿으라는 말이 아니라, 정말 그런지 내 생활에서 따져 보자는 말입니다. 절 밖에서 할 때는 빼도 됩니다. 스님의 감수를 받기 전의 시험판입니다.')}</p>
    <div className="cards4">{data.lotus.map((q) => <Flip key={q.no} label={`연꽃카드 ${q.no}`} {...f(`l${q.no}`)} front={pic('연꽃카드', 'frame3', <><img src="/img/lotus.jpg" alt="" style={{ width: 120, borderRadius: '50%', margin: '0 auto' }} /><div className="plate gap" style={{ fontSize: 13 }}>{data.lfoot}</div></>)} back={txt('연꽃카드', <dl><div><dt>쉬운 질문-{q.no}</dt><dd>{q.easy}</dd></div><div><dt>깊은 질문-{q.no} · {q.term}</dt><dd>{q.teach} {q.deep}</dd></div></dl>)} />)}</div>
    <h2 className="gap">워드댄싱카드</h2>
    <p className="note">{tx(ed, '워드댄싱카드는 여기서 글 면만 보여 줘요. 그림 면에는 번호와 함정의 까닭이 있어서, 다 늘어놓기 전에는 보지 않아요. 둘째 판에서 맞게 놓으면 볼 수 있어요.', '워드댄싱카드는 여기서 글 면만 보여 줍니다. 그림 면에는 번호와 함정의 까닭이 있어, 다 늘어놓기 전에는 보지 않습니다. 둘째 판에서 맞게 놓으면 볼 수 있습니다.')}</p>
    {data.sets.map((s) => <div key={s.name} className="gap"><h3>{s.name.startsWith('(') ? `${s.name} 세트` : s.name} · {s.question}</h3><div className="cards4">{[...s.cards].sort((a, b) => a.text.localeCompare(b.text, 'ko')).map((c) => <div key={c.id} className="pc"><span className="nm">워드댄싱카드 {s.name}</span>{c.text}</div>)}</div></div>)}
  </main>);
}
