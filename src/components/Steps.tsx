'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Step } from '../../content/editions';
import type { CardSet, Ed, ManSec, Q, Topic } from '../lib/data';
import { addLog, hasPass, loadDone, loadOpt, loadPass, saveOpt } from '../lib/store';
import Dance from './Dance';
import { Balance, Clock, FACE, Flip, ManBox, ManSteps, Num, Rows, shuffle, tx } from './ui';

type P = { ed: 'cho' | 'adult'; data: Ed; step: Step; done: (what: string) => void };
const pick = <T,>(a: T[], not?: T) => { const b = a.length > 1 ? a.filter((x) => x !== not) : a; return b[Math.floor(Math.random() * b.length)]; };
/** 그 칸의 말이 빠졌을 때 삼장법사가 짚는 물음. 설명서 셋째 판의 풀이를 따릅니다. */
const askFor = (label: string, words: string[]) => (/방법/.test(label) && words.includes('어떻게?') ? '어떻게?' : /근거|이유|손실|이익/.test(label) ? '왜?' : /증명|문제/.test(label) ? '정말?' : '그래서?');

/** 판 하나: 위에는 놀이 설명서의 차례, 아래에는 그 판을 화면에서 돕는 도구 하나. */
export default function StepShell({ ed, data, step, man, boxes, prev, next }: { ed: 'cho' | 'adult'; data: Ed; step: Step; man?: ManSec; boxes: ManSec[]; prev?: Step; next?: Step }) {
  const [n, setN] = useState(0); const [pass, setPass] = useState(true); const [fin, setFin] = useState(false);
  const [two, setTwo] = useState(step.mins[0] === '없음');
  useEffect(() => {
    setN(loadDone()[`${ed}:${step.id}`]?.n || 0);
    fetch('/api/pass').then((r) => r.json()).then((j: { open: boolean }) => setPass(j.open || hasPass(loadPass()))).catch(() => {});
  }, [ed, step.id]);
  const done = (what: string) => { addLog(ed, step.id, what); setN((x) => x + 1); };
  const mins = parseInt(two ? step.mins[1] : step.mins[0], 10) || 0;
  const p: P = { ed, data, step, done };
  return (<main className="wrap narrow">
    <p className="muted" style={{ margin: 0 }}><Link href={`/${ed}`}>← {tx(ed, '놀이 설명서', '놀이 설명서')}</Link></p>
    <div className="shead">
      <div><span className="tag">{step.no} · 한 시간 판 {step.mins[0]} · 두 시간 판 {step.mins[1]}</span><h1>{step.name}</h1>
        {n > 0 && <span className="chip" style={{ color: 'var(--c3)' }}>✓ 이 기기에서 {n}번 함</span>}</div>
      <img src={`/img/${step.img}.jpg`} alt="" />
    </div>
    <section className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2 style={{ margin: 0 }}>{tx(ed, '이렇게 해요', '이렇게 합니다')}</h2>
        {mins > 0 && <div className="row"><button className={`chip ${!two ? 'on' : ''}`} disabled={step.mins[0] === '없음'} onClick={() => setTwo(false)}>한 시간 판</button><button className={`chip ${two ? 'on' : ''}`} onClick={() => setTwo(true)}>두 시간 판</button></div>}
      </div>
      <p className="muted" style={{ margin: '6px 0 12px' }}>{tx(ed, '카드 한 벌을 상에 펼치고, 한 줄을 마칠 때마다 눌러요.', '카드 한 벌을 상에 펼치고, 한 줄을 마칠 때마다 누릅니다.')}</p>
      {man && <ManSteps sec={man} />}
      {mins > 0 && <div className="gap"><Clock key={mins} secs={mins * 60} /></div>}
      <div className="row gap center"><button className="btn pri" disabled={fin} onClick={() => { done('상에서 이 판을 함'); setFin(true); }}>{fin ? tx(ed, '기록했어요', '기록했습니다') : tx(ed, '이 판을 마쳤어요', '이 판을 마쳤습니다')}</button></div>
    </section>
    {boxes.map((b) => <ManBox key={b.h} sec={b} />)}
    <section className="sec" style={{ marginTop: 34 }}>
      <h2 style={{ textAlign: 'left', marginBottom: 6 }}>{tx(ed, '카드가 없을 때 · 화면으로 해 보기', '카드가 없을 때 · 화면으로 해 보기')}</h2>
      <p className="muted">{tx(ed, '카드 대신 화면을 써요. 말은 소리 내어 해요.', '카드 대신 화면을 씁니다. 말은 소리 내어 합니다.')}</p>
      {!step.free && !pass ? (<div className="card center"><p>카드 상자에 든 코드를 넣으면 열립니다.</p><Link className="btn pri" href="/pass">코드 넣기</Link></div>)
        : <div key={step.kind}>{step.kind === 'stubborn' && <Stubborn {...p} />}{step.kind === 'dance' && <DanceStep {...p} />}{step.kind === 'speak' && <Speak {...p} />}{step.kind === 'omit' && <Omit {...p} />}{step.kind === 'sift' && <Sift {...p} />}{step.kind === 'five' && <Five {...p} />}</div>}
    </section>
    <p className="gap"><Link href={`/${ed}/read/${step.page}`}>카드북에서 이 판의 장면 읽기 →</Link></p>
    <div className="row gap" style={{ justifyContent: 'space-between', marginTop: 30 }}>
      {prev ? <Link className="btn sm ghost" href={`/${ed}/play/${prev.id}`}>← {prev.no}</Link> : <span />}
      {next ? <Link className="btn pri" href={`/${ed}/play/${next.id}`}>다음 · {next.no} {next.name} →</Link> : <Link className="btn pri" href="/record">내 기록 보기 →</Link>}
    </div>
  </main>);
}

function TopicCard({ t }: { t?: Topic }) {
  return (<div className="qcard"><div className="pc txt"><span className="nm">주제카드{t ? ` · 주제-${t.no}` : ''}</span>{t ? t.lines.map((l, i) => <div key={i}>{l}</div>) : <span className="muted">주제를 뽑아요</span>}</div></div>);
}

function Stubborn({ ed, data, done }: P) {
  const topics = data.topics;
  const [t, setT] = useState<Topic>(); const [open, setOpen] = useState<number[]>([]); const [mine, setMine] = useState<number>(); const [q, setQ] = useState<string>(); const [end, setEnd] = useState(false);
  const disciples = data.roles.slice(0, 3); const sam = data.roles[3];
  const draw = () => { const i = pick([0, 1, 2], mine); setMine(i); setOpen([i]); setQ(undefined); setEnd(false); };
  const asked = mine !== undefined ? data.roles[mine].rows.find((r) => r.h === '물으면')?.t : undefined;
  return (<div>
    <div className="grid g2">
      <div className="card center"><span className="tag">먼저 · 주제 하나</span><div className="gap"><TopicCard t={t} /></div><button className="btn gap" onClick={() => { setT(pick(topics, t)); setQ(undefined); setEnd(false); }}>{t ? '다른 주제 뽑기' : '주제카드 뽑기'}</button></div>
      <div className="card center"><span className="tag">그다음 · 역할 하나</span>
        <p className="gap">{tx(ed, '세 제자는 한 가지만 말해요. 역할을 뽑아, 그 말버릇대로만 주제에 대해 한마디 해요.', '세 제자는 한 가지만 말합니다. 역할을 뽑아, 그 말버릇대로만 주제에 대해 한마디 합니다.')}</p>
        <button className="btn pri" onClick={draw}>{mine === undefined ? '역할카드 뽑기' : '역할 바꾸기'}</button>
        {mine !== undefined && <p className="said gap">{disciples[mine].name} · {disciples[mine].tag}</p>}</div>
    </div>
    <div className="cards4 gap">{data.roles.map((r, i) => (
      <Flip key={r.name} label={r.name} on={open.includes(i)} onFlip={() => setOpen(open.includes(i) ? open.filter((x) => x !== i) : [...open, i])}
        front={<div className="pc pic" style={{ backgroundImage: 'url(/img/frame1.jpg)' }}><span className="nm">역할카드</span><div><img src={`/img/${FACE[r.name]}.png`} alt="" style={{ height: 150, margin: '0 auto 6px' }} /><div className="plate">{r.name}<br /><small>{r.tag}</small></div></div></div>}
        back={<div className="pc" style={{ minHeight: 230, outline: mine === i ? '3px solid var(--gold)' : undefined }}><span className="nm">역할카드</span><h4>{r.name}</h4><Rows rows={r.rows} /></div>} />))}</div>
    <div className="card gap center">
      <span className="tag">삼장법사 질문카드</span>
      <p className="gap">{data.ask.pic}. {tx(ed, '삼장법사가 되어 물음을 짚어 봐요.', '삼장법사가 되어 물음을 짚어 봅니다.')}</p>
      <div className="row center">{data.ask.lines.map((l) => <button key={l.q} className={`btn ${q === l.q ? 'gold' : ''}`} onClick={() => setQ(l.q)}>“{l.q}”</button>)}</div>
      {q && <div className="bubble"><img src="/img/samjang-face.png" alt="" /><div><b>“{q}”</b><br />→ {data.ask.lines.find((l) => l.q === q)!.to} · {data.ask.lines.find((l) => l.q === q)!.t}</div></div>}
      {q && asked && <p className="muted">{disciples[mine!].name}{mine === 1 ? '는' : '은'} {tx(ed, '말버릇대로 이렇게 답해요', '말버릇대로 이렇게 답합니다')}: {asked}</p>}
      <button className="btn sm gap" onClick={() => setEnd(true)}>판을 맺는 물음 읽기</button>
      {end && <><p className="said">{sam.rows.find((r) => r.h === '판을 맺는 물음')?.t}</p><button className="btn pri" onClick={() => { done(`주제 하나 · ${t ? t.lines.join(' ') : ''}`); setEnd(false); setT(pick(topics, t)); draw(); }}>{tx(ed, '주제 하나 마쳤어요 · 새 주제로', '주제 하나를 마쳤습니다 · 새 주제로')}</button></>}
    </div>
  </div>);
}

function DanceStep({ ed, data, done }: P) {
  const sets = data.sets; const base = sets.filter((x) => !x.extra); const extra = sets.filter((x) => x.extra);
  const warm: CardSet | null = ed === 'adult' ? { ...base[0], name: '프렙 석 장 먼저', cards: [base[0].cards[0], base[0].cards[1], base[0].cards[2]] } : null;
  const all = [...(warm ? [warm] : []), ...sets]; const [i, setI] = useState(0); const [chain, setChain] = useState(false);
  const set = all[Math.min(i, all.length - 1)];
  const pack = set.extra ? extra : base; const by = (nm: string) => pack.find((x) => x.name.startsWith(nm))!;
  const story = ed === 'adult' ? [by('크립'), by('프렙'), by('아하')] : [];
  const label = (s: CardSet) => (s.name.startsWith('(') ? `${s.name} 세트` : s.name);
  const chip = (s: CardSet) => { const k = all.indexOf(s); return <button key={k} className={`chip ${k === i && !chain ? 'on' : ''}`} onClick={() => { setI(k); setChain(false); }}>{label(s)}</button>; };
  return (<div>
    <div className="row" style={{ marginBottom: 8 }}><span className="muted" style={{ minWidth: 92 }}>상자에 든 세트</span>{all.filter((s) => !s.extra).map(chip)}</div>
    <div className="row" style={{ marginBottom: 12 }}><span className="muted" style={{ minWidth: 92 }}>더 해 보는 세트</span>{extra.map(chip)}
      {ed === 'adult' && <button className={`chip ${chain ? 'on' : ''}`} onClick={() => setChain(!chain)}>세 세트 이어 읽기</button>}</div>
    {set.extra && !chain && <p className="note" style={{ margin: '0 0 10px' }}>{tx(ed, '상자에 없는 세트예요. 카드 한 벌을 다 해 본 뒤, 같은 놀이를 한 번 더 하도록 화면에만 둔 세트예요.', '상자에 없는 세트입니다. 카드 한 벌을 다 해 본 뒤, 같은 놀이를 한 번 더 하도록 화면에만 둔 세트입니다.')}</p>}
    {chain ? (<div className="card"><p>크립, 프렙, 아하 차례로 이어 읽으면 한 사람의 이야기가 됩니다.</p>{story.map((s) => <div key={s.name} className="gap"><h3>{s.name} · {s.question}</h3><ol className="readout">{s.cards.filter((c) => c.n).map((c) => <li key={c.id}><Num n={c.n} /><div><span className="lab">{c.label} {c.mark}</span><br />{c.text}</div></li>)}</ol></div>)}</div>)
      : <Dance key={set.name + set.cards[0].id + set.cards.length} ed={ed} data={data} set={set} onDone={done} />}
  </div>);
}

function QCard({ q, side, lotus, foot }: { q: Q; side: 'easy' | 'deep'; lotus: boolean; foot: string }) {
  return (<div className="qcard"><div className="pc txt"><span className="nm">{lotus ? '연꽃카드' : '질문카드'} · {`${side === 'easy' ? '쉬운' : '깊은'} 질문-${q.no}`}</span>
    {side === 'deep' && q.term && <><div className="term">{q.term}</div><div className="teach">{q.teach}</div></>}
    <div>{side === 'easy' ? q.easy : q.deep}</div><div className="muted" style={{ fontFamily: 'Noto Sans KR', fontWeight: 400, marginTop: 14 }}>{foot}</div></div></div>);
}

function Speak({ ed, data, done }: P) {
  const [lotus, setLotus] = useState(false); useEffect(() => setLotus(!!loadOpt().lotus), []);
  const deck = useMemo(() => [...data.questions, ...(lotus ? data.lotus : [])], [data, lotus]);
  const [q, setQ] = useState<Q>(); const [side, setSide] = useState<'easy' | 'deep'>('easy'); const [swapped, setSwapped] = useState(false);
  const [form, setForm] = useState(0); const [at, setAt] = useState(0); const [no, setNo] = useState(0); const [stuck, setStuck] = useState(false); const [turn, setTurn] = useState(0);
  const seq = ed === 'adult' ? data.forms[form].seq : [{ n: 1, label: '주장' }, { n: 2, label: '근거' }, { n: 3, label: '증명' }, { n: 1, label: '1을 다시' }];
  const fin = at >= seq.length; const nextQ = !fin && at > 0 ? askFor(seq[at].label === '1을 다시' ? '주장' : seq[at].label, data.ask.words) : '';
  const draw = (swap = false) => { setQ(pick(deck, q)); setSide('easy'); setAt(0); setStuck(false); setSwapped(swap); };
  const lay = (n: number) => { if (fin || !q) return; if (seq[at].n === n) { setAt(at + 1); setStuck(false); if (at + 1 >= seq.length) done(`${ed === 'adult' ? data.forms[form].name + ' 짜임으로 ' : ''}말함 · ${side === 'easy' ? q.easy : q.deep}`); } else { setNo(n); setStuck(true); setTimeout(() => setNo(0), 450); } };
  const isLotus = !!q && data.lotus.includes(q);
  return (<div>
    <div className="grid g2">
      <div className="card center">
        <span className="tag">ㄱ · 질문 뽑기</span>
        <div className="gap">{q ? <QCard q={q} side={side} lotus={isLotus} foot={isLotus ? data.lfoot : data.qfoot} /> : <div className="qcard"><div className="pc pic" style={{ backgroundImage: 'url(/img/back-q.jpg)' }}><div className="plate">질문카드</div></div></div>}</div>
        <div className="row center gap">
          {!q && <button className="btn pri" onClick={() => draw()}>맨 위 한 장 뒤집기</button>}
          {q && <><button className={`chip ${side === 'easy' ? 'on' : ''}`} onClick={() => setSide('easy')}>쉬운 질문</button><button className={`chip ${side === 'deep' ? 'on' : ''}`} onClick={() => setSide('deep')}>깊은 질문</button></>}
          {q && at === 0 && !swapped && <button className="btn sm ghost" onClick={() => draw(true)}>한 번 바꿔 뽑기</button>}
        </div>
        <label className="row center gap muted"><input type="checkbox" checked={lotus} onChange={(e) => { setLotus(e.target.checked); saveOpt({ ...loadOpt(), lotus: e.target.checked }); }} /> 연꽃카드 다섯 장도 섞기 (절에서 할 때 · 감수 전 시험판)</label>
      </div>
      <div className="card center">
        <span className="tag">ㄴ · {ed === 'adult' ? '짜임을 고르고, 번호카드를 내려놓으며 말하기' : '번호카드를 내려놓으며 말하기'}</span>
        {ed === 'adult' && <><div className="row center gap">{data.forms.map((f, k) => <button key={f.name} className={`chip ${form === k ? 'on' : ''}`} disabled={at > 0 && !fin} onClick={() => { setForm(k); setAt(0); }}>{f.name}</button>)}</div><p className="muted" style={{ margin: '8px 0 0' }}>{data.forms[form].rows[0].t}</p></>}
        <div className="seq gap">{seq.map((s, k) => <div key={k} className={`s ${k < at ? 'did' : k === at && q ? 'on' : ''}`}><Num n={s.n} />{s.label}</div>)}</div>
        {!fin && <><p className="gap" style={{ margin: '14px 0 0' }}>{!q ? tx(ed, '먼저 질문을 뽑아요.', '먼저 질문을 뽑습니다.') : tx(ed, '말하는 마디마다, 그 번호카드를 눌러 내려놓아요. 말은 소리 내어 해요.', '말하는 마디마다, 그 번호카드를 눌러 내려놓습니다. 말은 소리 내어 합니다.')}</p>
          <div className="nhand">{[1, 2, 3].map((n) => <button key={n} className={`ncard ${no === n ? 'no' : ''}`} style={{ backgroundImage: `url(/img/frame${n}.jpg)` }} disabled={!q} onClick={() => lay(n)} aria-label={`번호카드 ${n} 내려놓기`}><Num n={n} cls="big" /></button>)}</div>
          {q && at > 0 && <button className="btn sm" onClick={() => setStuck(true)}>{tx(ed, '말이 멈췄어요', '말이 멈췄습니다')}</button>}
          {stuck && nextQ && <div className="bubble"><img src="/img/samjang-face.png" alt="삼장법사" /><div><b>“{nextQ}”</b><br /><span className="muted">{tx(ed, '삼장법사는 이 한 마디만 짚어요. 답은 말하는 사람이 해요.', '삼장법사는 이 한 마디만 짚습니다. 답은 말하는 사람이 합니다.')}</span></div></div>}</>}
        {fin && q && <div className="gap"><div className="said ok">{tx(ed, '석 장을 다 놓고, 1을 다시 말했어요.', '짜임의 네 칸을 다 말했습니다.')}</div>
          <Balance key={`a${turn}`} ed={ed} b={data.balance[0]} />
          {ed === 'adult' && data.forms[form].name === '크립' && <div className="gap"><Balance key={`b${turn}`} ed={ed} b={data.balance[1]} /></div>}
          <button className="btn pri gap" onClick={() => { setTurn(turn + 1); draw(); }}>{tx(ed, '다음 사람 차례 · 새 질문', '다음 사람 차례 · 새 질문')}</button></div>}
      </div>
    </div>
  </div>);
}

function Omit({ ed, data, done }: P) {
  const [mode, setMode] = useState<'with' | 'solo'>('with'); const topics = data.topics;
  const [t, setT] = useState<Topic>(); const [hid, setHid] = useState(0); const [show, setShow] = useState(false);
  // 혼자 할 때: 워드댄싱카드의 문장에서 번호 하나를 뺀 말을 보여 주고, 빠진 번호를 찾습니다.
  const sets = data.sets;
  const make = () => { const s = pick(sets); const first = [1, 2, 3].map((n) => s.cards.find((c) => c.n === n)).filter(Boolean) as CardSet['cards']; const out = pick(first.map((c) => c.n)); return { s, out, said: s.cards.filter((c) => c.n !== 0 && first.includes(c) && c.n !== out), miss: first.find((c) => c.n === out)! }; };
  const [ex, setEx] = useState<ReturnType<typeof make>>(); const [guess, setGuess] = useState(0);
  const speak = (text: string) => { try { const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = 0.95; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* 소리를 못 내는 기기 */ } };
  return (<div>
    <div className="row" style={{ marginBottom: 14 }}><button className={`chip ${mode === 'with' ? 'on' : ''}`} onClick={() => setMode('with')}>함께 · 말로 하기</button><button className={`chip ${mode === 'solo' ? 'on' : ''}`} onClick={() => setMode('solo')}>혼자 · 빠진 번호 찾기</button></div>
    {mode === 'with' ? (<div className="grid g2">
      <div className="card center"><span className="tag">삼장법사 · 주제 읽어 주기</span><div className="gap"><TopicCard t={t} /></div><button className="btn gap" onClick={() => { setT(pick(topics, t)); setHid(0); setShow(false); }}>{t ? '다른 주제' : '주제카드 뒤집기'}</button></div>
      <div className="card center"><span className="tag">말할 사람 · 뺄 번호 하나</span>
        {!hid ? <><p className="gap">{tx(ed, '남이 보지 못하게 화면을 가리고, 뺄 번호를 하나 눌러요.', '남이 보지 못하게 화면을 가리고, 뺄 번호를 하나 누릅니다.')}</p><div className="nhand">{[1, 2, 3].map((n) => <button key={n} className="ncard" style={{ backgroundImage: `url(/img/frame${n}.jpg)` }} onClick={() => { setHid(n); setShow(false); }} aria-label={`${n} 빼기`}><Num n={n} cls="big" /></button>)}</div></>
          : !show ? <><p className="gap">{tx(ed, '고른 번호는 엎어 두었어요. 속으로 열을 세며 생각하고, 그 번호만 빼고 말해요. 말을 마치면 "하나, 둘, 셋!" 하고 세요. 듣는 사람은 빠졌다고 생각하는 번호만큼 손가락을 펴요.', '고른 번호는 엎어 두었습니다. 속으로 열을 세며 생각하고, 그 번호만 빼고 말합니다. 말을 마치면 "하나, 둘, 셋!" 하고 셉니다. 듣는 사람은 빠졌다고 생각하는 번호만큼 손가락을 폅니다.')}</p><div className="nhand"><div className="ncard" style={{ backgroundImage: 'url(/img/back-topic.jpg)' }} /></div><button className="btn pri" onClick={() => { setShow(true); done(`하나 빼고 말함 · ${t ? t.lines.join(' ') : ''}`); }}>카드를 올려 확인하기</button></>
            : <><div className="nhand"><div className="ncard" style={{ backgroundImage: `url(/img/frame${hid}.jpg)` }}><Num n={hid} cls="big" /></div></div><p className="said">{tx(ed, `${hid}${hid === 2 ? '를' : '을'} 뺐어요`, `${hid}${hid === 2 ? '를' : '을'} 뺐습니다`)}</p><p>{tx(ed, '빠진 마디를 채워 처음부터 다시 말해요. 점수는 세지 않아요.', '빠진 마디를 채워 처음부터 다시 말합니다. 점수는 세지 않습니다.')}</p><button className="btn" onClick={() => { setHid(0); setShow(false); setT(pick(topics, t)); }}>다음 사람 차례</button></>}
      </div></div>)
      : (<div className="card narrow">
        {!ex ? <div className="center"><p>{tx(ed, '워드댄싱카드의 문장으로 만든 말을 들려줘요. 1, 2, 3 가운데 빠진 번호를 찾아요.', '워드댄싱카드의 문장으로 만든 말을 들려줍니다. 1, 2, 3 가운데 빠진 번호를 찾습니다.')}</p><button className="btn pri" onClick={() => { setEx(make()); setGuess(0); }}>시작</button></div>
          : <><div className="qbar">{ex.s.question}</div>
            <ol className="readout gap">{ex.said.map((c) => <li key={c.id}><span>🗣</span><div>{c.text}</div></li>)}</ol>
            <div className="row gap"><button className="btn sm" onClick={() => speak(ex.said.map((c) => c.text).join(' '))}>소리로 듣기</button></div>
            <p className="gap"><b>{tx(ed, '빠진 번호는 무엇일까요?', '빠진 번호는 무엇입니까?')}</b></p>
            <div className="row">{[1, 2, 3].map((n) => <button key={n} className="btn" onClick={() => { setGuess(n); if (n === ex.out) done('빠진 번호를 찾음'); }}><Num n={n} /> {data.numbers[n - 1].label.split(' ')[0]}</button>)}</div>
            {guess > 0 && guess !== ex.out && <p className="note gap">{tx(ed, '다시 들어 봐요. 하고 싶은 말, 까닭, 누구나 확인할 수 있는 것 가운데 무엇이 없나요?', '다시 들어 봅니다. 하고 싶은 말, 까닭, 누구나 확인할 수 있는 것 가운데 무엇이 없습니까?')}</p>}
            {guess === ex.out && <div className="gap"><p className="said ok"><Num n={ex.out} /> {ex.out === 2 ? '가' : '이'} {tx(ed, '빠졌어요', '빠졌습니다')}</p><p>{tx(ed, '빠진 마디를 채우면: ', '빠진 마디를 채우면: ')}<b>{ex.miss.text}</b></p><button className="btn pri" onClick={() => { setEx(make()); setGuess(0); }}>하나 더</button></div>}</>}
      </div>)}
  </div>);
}

function Sift({ ed, data, done }: P) {
  const items = useMemo(() => [...(data.sift || []), ...data.sets.map((s) => { const c = s.cards.find((x) => x.n === 0)!; return { text: c.text, problem: c.why || '', check: '', ask: '', trap: s.name }; })], [data]) as (NonNullable<Ed['sift']>[number] & { trap?: string })[];
  const [i, setI] = useState(0); const [g, setG] = useState(''); const it = items[i]; const checks = data.proof?.rows || [];
  return (<div className="narrow">
    <div className="card"><span className="tag">증명점검카드 · {data.proof?.pic.slice(1).join(' ')}</span><div className="gap"><Rows rows={checks} /></div></div>
    <div className="card gap">
      <span className="tag">{it.trap ? `워드댄싱카드 ${it.trap}의 함정` : `보기 ${'ㄱㄴㄷㄹㅁㅂㅅㅇ'[i] || ''}`} · {i + 1} / {items.length}</span>
      <p className="said" style={{ textAlign: 'left', fontSize: 'clamp(19px,3.4vw,24px)' }}>{it.text}</p>
      <p className="muted">소리 내어 읽고, 네 질문 가운데 어디에 걸리는지, 무엇을 물으면 증명이 될지 말합니다.</p>
      <div className="row">{checks.map((c) => <button key={c.h} className={`chip ${g === c.h ? 'on' : ''}`} onClick={() => setG(c.h)}>{c.h}</button>)}</div>
      {g && <div className="note gap">
        <p style={{ margin: 0 }}><b>풀이</b> · {it.problem}{it.check && <> · 걸리는 점검: <b>{it.check}</b></>}</p>
        {it.ask && <p style={{ margin: '6px 0 0' }}><b>이렇게 묻습니다</b> · {it.ask}</p>}
        {it.check && g !== it.check && <p className="muted" style={{ margin: '6px 0 0' }}>풀이와 다르게 보았더라도 까닭을 댈 수 있으면 됩니다.</p>}
      </div>}
      <div className="row gap" style={{ justifyContent: 'space-between' }}><button className="btn sm ghost" disabled={i === 0} onClick={() => { setI(i - 1); setG(''); }}>← 앞 보기</button>
        {i < items.length - 1 ? <button className="btn pri" disabled={!g} onClick={() => { setI(i + 1); setG(''); }}>다음 보기 →</button> : <button className="btn pri" disabled={!g} onClick={() => { done('걸러내기를 끝까지 함'); setI(0); setG(''); }}>끝까지 했습니다</button>}</div>
    </div>
    <p className="muted gap">같은 기준을 어느 쪽 정보에든 똑같이 댑니다. 내 생각과 맞는 말일수록 한 번 더 확인합니다. 점수는 세지 않습니다.</p>
  </div>);
}

function Five({ ed, data, done }: P) {
  const deck = data.questions;
  const [q, setQ] = useState<Q>(); const [five, setFive] = useState(ed === 'adult'); const [at, setAt] = useState(0); const [hi, setHi] = useState(false); const [run, setRun] = useState(0);
  const names = ['엄지', '검지', '중지', '약지', '새끼손가락'];
  const say = [tx(ed, '듣는 사람이 무엇을 궁금해할지 떠올려요.', '듣는 사람이 무엇을 궁금해할지, 어디에서 "그건 아닌데?" 할지 떠올립니다.'), '1', '2', '3', tx(ed, '처음 말을 다른 말로 한 번 더 해요.', '처음 말을 다른 말로 한 번 더 합니다.')];
  const order = five ? [0, 1, 2, 3, 4] : [1, 2, 3]; const fist = at >= order.length; const cur = order[at];
  const hs = [108, 168, 190, 172, 128];
  const minds = data.numbers.map((n) => ({ n: n.n, r: n.rows.find((r) => ['용기', '배려', '정직'].includes(r.h))! }));
  const start = () => { setQ(pick(deck, q)); setAt(0); setHi(false); setRun(run + 1); };
  return (<div className="narrow">
    <div className="card center">
      <span className="tag">ㄱ · 질문 한 장 고르기</span>
      <div className="gap">{q ? <QCard q={q} side="easy" lotus={false} foot="" /> : <p>{tx(ed, '상에서는 내 앞에 모인 질문카드에서 한 장을 골라요. 화면에서는 한 장을 뽑아요.', '상에서는 내 앞에 모인 질문카드에서 한 장을 고릅니다. 화면에서는 한 장을 뽑습니다.')}</p>}</div>
      <button className="btn gap" onClick={start}>{q ? '다른 질문' : '질문 뽑기'}</button>
    </div>
    <div className="card center gap">
      <span className="tag">ㄴ · 다섯 손가락 말하기 · 30초</span>
      {ed === 'cho' && <div className="row center gap"><button className={`chip ${!five ? 'on' : ''}`} onClick={() => { setFive(false); setAt(0); setHi(false); }}>세 손가락 · 초등학생</button><button className={`chip ${five ? 'on' : ''}`} onClick={() => { setFive(true); setAt(0); setHi(false); }}>다섯 손가락 · 청소년과 어른</button></div>}
      {!hi ? <>
        <div className="palm" aria-hidden="true">{names.map((nm, k) => <div key={k} className={`fg ${!order.includes(k) ? 'hide' : order.indexOf(k) < at ? 'fold' : k === cur ? 'now' : ''}`} style={{ height: hs[k] }}>{k >= 1 && k <= 3 ? <Num n={k} /> : ''}</div>)}</div>
        {!fist ? <><p style={{ minHeight: 56 }}><b>{names[cur]}{cur === 4 ? '을' : '를'} 접으며</b> · {cur >= 1 && cur <= 3 ? <><Num n={cur} /> {data.numbers[cur - 1].rows[0].t}</> : say[cur]}</p>
          <button className="btn pri" disabled={!q} onClick={() => setAt(at + 1)}>{names[cur]} 접기</button></>
          : <><p className="said">{tx(ed, '주먹이 됐어요. 내 말을 내 손에 꽉 쥐었어요.', '주먹이 되었습니다.')}</p><button className="btn gold" onClick={() => { setHi(true); done(`다섯 손가락 말하기 · ${q?.easy || ''}`); }}>손을 펴서 하이파이브!</button></>}
        <div className="gap"><Clock key={run} secs={30} /></div>
      </> : <>
        <div className="hi">🙌</div><p className="said">하이파이브!</p>
        <p>{tx(ed, '끝으로 번호카드 석 장을 뒤집어, 글 면에 적힌 세 마음(용기, 배려, 정직)을 함께 소리 내어 읽어요.', '끝으로 번호카드 석 장을 뒤집어, 글 면에 적힌 세 마음(용기, 배려, 정직)을 함께 소리 내어 읽습니다.')}</p>
        <div className="cards4" style={{ textAlign: 'left' }}>{minds.map((m) => <div className="pc" key={m.n}><span className="nm">번호카드</span><div className="row" style={{ gap: 9 }}><Num n={m.n} cls="mid" /><h4 style={{ margin: 0 }}>{m.r.h}</h4></div><p style={{ margin: '8px 0 0' }}>{m.r.t}</p></div>)}</div>
        <button className="btn gap" onClick={start}>다음 사람 차례</button>
      </>}
    </div>
  </div>);
}
