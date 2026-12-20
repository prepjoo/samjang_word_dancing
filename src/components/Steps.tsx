'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Step } from '../../content/editions';
import type { Block, CardSet, Ed, Page, Q, Topic } from '../lib/data';
import { section } from '../lib/data';
import type { FormId } from '../lib/make';
import { addLog, hasPass, loadDone, loadMore, loadOpt, loadPass, saveOpt, type More } from '../lib/store';
import Dance from './Dance';
import MorePanel from './More';
import { Balance, BookBody, Clock, FACE, Flip, Num, Rows, shuffle, tx } from './ui';

type Guide = { todo: string[]; ready: string[]; steps: string[]; notes: string[] };
type P = { ed: 'cho' | 'adult'; data: Ed; step: Step; page: Page; aiOn: boolean; more: More; setMore: (m: More) => void; done: (what: string) => void };
const pick = <T,>(a: T[], not?: T) => { const b = a.length > 1 ? a.filter((x) => x !== not) : a; return b[Math.floor(Math.random() * b.length)]; };
const paras = (bs: Block[]) => bs.filter((b) => b.k === 'p' || b.k === 'ul').flatMap((b) => (b.k === 'ul' ? b.items! : [b.t || '']));
/** 그 칸의 말이 빠졌을 때 삼장법사가 짚는 물음. 설명서 셋째 판의 풀이를 따릅니다. */
const askFor = (label: string, words: string[]) => (/방법/.test(label) && words.includes('어떻게?') ? '어떻게?' : /근거|이유|손실|이익/.test(label) ? '왜?' : /증명|문제/.test(label) ? '정말?' : '그래서?');

export default function StepShell({ ed, data, step, page, guide, subGuide, prev, next }: { ed: 'cho' | 'adult'; data: Ed; step: Step; page: Page; guide: Guide; subGuide?: Guide; prev?: Step; next?: Step }) {
  const [tab, setTab] = useState<'play' | 'table' | 'read'>('play'); const [env, setEnv] = useState({ open: true, ai: false, ready: false });
  const [more, setMore] = useState<More>({ topics: [], questions: [], sets: [], sift: [] }); const [n, setN] = useState(0); const [pass, setPass] = useState(true); const [sub, setSub] = useState(false);
  useEffect(() => {
    setMore(loadMore(ed)); setN(loadDone()[`${ed}:${step.id}`]?.n || 0);
    fetch('/api/pass').then((r) => r.json()).then((j: { open: boolean; ai: boolean }) => { setEnv({ ...j, ready: true }); setPass(j.open || hasPass(loadPass())); }).catch(() => setEnv({ open: true, ai: false, ready: true }));
  }, [ed, step.id]);
  const done = (what: string) => { addLog(ed, step.id, what); setN((x) => x + 1); };
  const locked = !step.free && !pass;
  const p: P = { ed, data, step, page, aiOn: env.ai, more, setMore, done };
  const kind = sub && step.sub ? step.sub.kind : step.kind;
  const g = sub && subGuide ? subGuide : guide;
  return (<main className="wrap">
    <p className="muted" style={{ margin: 0 }}><Link href={`/${ed}`}>← 놀이 길</Link></p>
    <div className="shead">
      <div><span className="tag">{step.no} · 한 시간 판 {step.mins[0]} · 두 시간 판 {step.mins[1]}</span><h1>{step.name}</h1>
        {g.todo.map((t, i) => <p key={i} style={{ maxWidth: 620 }}>{t}</p>)}
        {n > 0 && <span className="chip" style={{ color: 'var(--c3)' }}>✓ 이 기기에서 {n}번 함</span>}</div>
      <img src={`/img/${step.img}.jpg`} alt="" />
    </div>
    {step.sub && <div className="row"><button className={`chip ${!sub ? 'on' : ''}`} onClick={() => setSub(false)}>{step.name}</button><button className={`chip ${sub ? 'on' : ''}`} onClick={() => setSub(true)}>두 시간 판 · {step.sub.name}</button></div>}
    <div className="tabs" role="tablist">
      <button role="tab" aria-selected={tab === 'play'} className={tab === 'play' ? 'on' : ''} onClick={() => setTab('play')}>화면으로 해 보기</button>
      <button role="tab" aria-selected={tab === 'table'} className={tab === 'table' ? 'on' : ''} onClick={() => setTab('table')}>카드 한 벌로 상에서</button>
      <button role="tab" aria-selected={tab === 'read'} className={tab === 'read' ? 'on' : ''} onClick={() => setTab('read')}>카드북 읽기</button>
    </div>
    {locked ? (<div className="card center"><h3>카드 상자에 든 코드로 열립니다</h3><p>여는 이야기, 첫째 판, 둘째 판은 누구나 해 볼 수 있습니다. 이 판은 카드 한 벌에 든 코드를 넣으면 열립니다.</p><Link className="btn pri" href="/pass">코드 넣기</Link></div>)
      : tab === 'play' ? (<div key={kind}>
        {kind === 'open' && <Open {...p} />}{kind === 'stubborn' && <Stubborn {...p} />}{kind === 'dance' && <DanceStep {...p} />}
        {kind === 'speak' && <Speak {...p} />}{kind === 'omit' && <Omit {...p} />}{kind === 'sift' && <Sift {...p} />}{kind === 'five' && <Five {...p} />}
      </div>)
      : tab === 'table' ? <TableGuide ed={ed} g={g} mins={step.mins} onDone={() => done('상에서 함')} />
      : (<div className="narrow"><BookBody body={section(page, '장면').length ? [{ k: 'h2', t: '장면' }, ...section(page, '장면'), { k: 'h2', t: '맞게 놓았나요?' }, ...section(page, '맞게 놓았나요?')] : page.body} img={step.img} /><Link className="btn gap" href={`/${ed}/read/${page.slug}`}>이 장 전체 읽기</Link></div>)}
    <div className="row gap" style={{ justifyContent: 'space-between', marginTop: 34 }}>
      {prev ? <Link className="btn sm ghost" href={`/${ed}/play/${prev.id}`}>← {prev.no}</Link> : <span />}
      {next ? <Link className="btn pri" href={`/${ed}/play/${next.id}`}>다음 · {next.no} {next.name} →</Link> : <Link className="btn pri" href="/record">내 기록 보기 →</Link>}
    </div>
  </main>);
}

/** 카드 한 벌을 놓고 상에서 할 때 보는 차례. 카드북의 '카드 놓기'를 한 줄씩 짚어 갑니다. */
function TableGuide({ ed, g, mins, onDone }: { ed: string; g: Guide; mins: [string, string]; onDone: () => void }) {
  const [at, setAt] = useState(0); const [two, setTwo] = useState(mins[0] === '없음'); const m = parseInt(two ? mins[1] : mins[0], 10) || 0; const [fin, setFin] = useState(false);
  const ga = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊ';
  return (<div className="guide narrow">
    <p className="note">{tx(ed, '전화기나 태블릿을 상 옆에 세워 두고, 한 줄을 마칠 때마다 눌러요. 놀이는 카드와 말로만 해요.', '전화기나 태블릿을 상 옆에 세워 두고, 한 줄을 마칠 때마다 누릅니다. 놀이는 카드와 말로만 합니다.')}</p>
    {g.ready.length > 0 && <div className="card gap"><span className="tag">준비</span>{g.ready.map((t, i) => <p key={i} style={{ margin: '4px 0 0' }}>{t}</p>)}</div>}
    <div className="row gap" style={{ justifyContent: 'space-between' }}>
      <div className="row"><button className={`chip ${!two ? 'on' : ''}`} onClick={() => setTwo(false)} disabled={mins[0] === '없음'}>한 시간 판 {mins[0]}</button><button className={`chip ${two ? 'on' : ''}`} onClick={() => setTwo(true)}>두 시간 판 {mins[1]}</button></div>
      {m > 0 && <Clock secs={m * 60} />}
    </div>
    <ol className="gap">{g.steps.map((t, i) => <li key={i} className={i < at ? 'done' : i === at ? 'now' : ''} onClick={() => setAt(i < at ? i : i + 1)}><i>{ga[i]}</i><span>{t}</span></li>)}</ol>
    {g.notes.map((t, i) => <p key={i} className="muted gap">{t}</p>)}
    <div className="row gap"><button className="btn pri" disabled={fin} onClick={() => { onDone(); setFin(true); }}>{fin ? '기록했어요' : '이 판을 마쳤어요'}</button><button className="btn sm ghost" onClick={() => { setAt(0); setFin(false); }}>처음부터</button></div>
  </div>);
}

function AfterBook({ page }: { page: Page }) {
  const b = section(page, '맞게 놓았나요?'); if (!b.length) return null;
  return <details className="more"><summary>맞게 놓았나요? · 놀이 뒤에 해 보기</summary><BookBody body={b} /></details>;
}

function Open({ ed, data, page, done }: P) {
  const story = section(page, '강가에 닿은 네 사람'); const box = story.find((b) => b.k === 'box'); const [at, setAt] = useState(0); const [fin, setFin] = useState(false);
  const qs = ['왜?', '정말?', '그래서?'];
  return (<div className="narrow">
    <BookBody body={[{ k: 'h2', t: '강가에 닿은 네 사람' }, ...story.filter((b) => b.k !== 'box')]} />
    {box && <div className="card gap">
      <span className="tag">{box.t}</span>
      <p className="muted">{tx(ed, '삼장법사처럼 물어 봐요. 물음을 누르면 다음 마디가 나와요.', '삼장법사처럼 물어봅니다. 물음을 누르면 다음 마디가 나옵니다.')}</p>
      <ol className="readout">{box.items!.slice(0, at + 1).map((t, i) => <li key={i}><Num n={+t[0]} /><div>{t.slice(2)}</div></li>)}
        {at >= 3 && <li><Num n={1} /><div><span className="lab" style={{ color: 'var(--gold)', fontWeight: 700, fontSize: 12 }}>1을 다시</span><br />{tx(ed, '처음 한 말을 다른 말로 한 번 더 해요. 여러분이라면 어떻게 말할까요?', '처음 한 말을 다른 말로 한 번 더 합니다. 여러분이라면 어떻게 말하겠습니까?')}</div></li>}</ol>
      {at < 3 && <div className="bubble"><img src="/img/samjang-face.png" alt="삼장법사" /><div><button className="btn gold" onClick={() => setAt(at + 1)}><b>“{qs[at]}”</b></button></div></div>}
    </div>}
    <BookBody body={page.body.filter((_, i) => i >= page.body.findIndex((b) => b.k === 'h2' && b.t?.startsWith('듣는 사람')))} />
    <div className="card"><Rows rows={data.ask.lines.map((l) => ({ h: `${l.q} → ${l.to}`, t: l.t }))} /></div>
    <button className="btn pri gap" disabled={fin} onClick={() => { done('여는 이야기를 읽음'); setFin(true); }}>{fin ? '기록했어요' : tx(ed, '다 읽었어요', '다 읽었습니다')}</button>
  </div>);
}

function TopicCard({ t }: { t?: Topic }) {
  return (<div className="qcard"><div className="pc txt"><span className="nm">주제카드{t?.made ? ' · 더한 주제' : t ? ` · 주제-${t.no}` : ''}</span>{t ? t.lines.map((l, i) => <div key={i}>{l}</div>) : <span className="muted">주제를 뽑아요</span>}</div></div>);
}

function Stubborn({ ed, data, page, aiOn, more, setMore, done }: P) {
  const topics = useMemo(() => [...data.topics, ...more.topics], [data, more]);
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
    <AfterBook page={page} />
    <MorePanel ed={ed} kind="topic" aiOn={aiOn} more={more} onChange={setMore} />
  </div>);
}

function DanceStep({ ed, data, page, aiOn, more, setMore, done }: P) {
  const base = data.sets; const warm: CardSet | null = ed === 'adult' ? { ...base[0], name: '프렙 석 장 먼저', cards: [base[0].cards[0], base[0].cards[1], base[0].cards[2]] } : null;
  const all = [...(warm ? [warm] : []), ...base, ...more.sets]; const [i, setI] = useState(0); const [chain, setChain] = useState(false);
  const [form, setForm] = useState<FormId>(ed === 'cho' ? 'base' : '프렙'); const set = all[Math.min(i, all.length - 1)];
  const mine = paras(section(page, '맞게 놓았나요?').slice(-1))[0];
  const story = ed === 'adult' ? [base[2], base[0], base[1]] : [];
  return (<div>
    <div className="row" style={{ marginBottom: 12 }}>{all.map((s, k) => <button key={k} className={`chip ${k === i && !chain ? 'on' : ''}`} onClick={() => { setI(k); setChain(false); }}>{s.made ? `${s.name} ${k - all.length + more.sets.length + 1}` : s.name.startsWith('(') ? `${s.name} 세트` : s.name}</button>)}
      {ed === 'adult' && <button className={`chip ${chain ? 'on' : ''}`} onClick={() => setChain(!chain)}>세 세트 이어 읽기</button>}</div>
    {chain ? (<div className="card"><p>크립, 프렙, 아하 차례로 이어 읽으면 한 사람의 이야기가 됩니다.</p>{story.map((s) => <div key={s.name} className="gap"><h3>{s.name} · {s.question}</h3><ol className="readout">{s.cards.filter((c) => c.n).map((c) => <li key={c.id}><Num n={c.n} /><div><span className="lab">{c.label} {c.mark}</span><br />{c.text}</div></li>)}</ol></div>)}</div>)
      : <Dance key={set.name + set.cards[0].id + set.cards.length} ed={ed} data={data} set={set} tryMine={mine} onDone={done} />}
    {ed === 'adult' && <div className="row gap"><span className="muted">더 만들 짜임:</span>{(['프렙', '아하', '크립'] as FormId[]).map((f) => <button key={f} className={`chip ${form === f ? 'on' : ''}`} onClick={() => setForm(f)}>{f}</button>)}</div>}
    <MorePanel ed={ed} kind="set" form={form} aiOn={aiOn} more={more} onChange={(m) => { setMore(m); if (m.sets.length > more.sets.length) { setI((warm ? 1 : 0) + base.length + m.sets.length - 1); setChain(false); } }} />
  </div>);
}

function QCard({ q, side, lotus, foot }: { q: Q; side: 'easy' | 'deep'; lotus: boolean; foot: string }) {
  return (<div className="qcard"><div className="pc txt"><span className="nm">{lotus ? '연꽃카드' : '질문카드'} · {q.made ? '더한 질문' : `${side === 'easy' ? '쉬운' : '깊은'} 질문-${q.no}`}</span>
    {side === 'deep' && q.term && <><div className="term">{q.term}</div><div className="teach">{q.teach}</div></>}
    <div>{side === 'easy' ? q.easy : q.deep}</div><div className="muted" style={{ fontFamily: 'Noto Sans KR', fontWeight: 400, marginTop: 14 }}>{foot}</div></div></div>);
}

function Speak({ ed, data, page, aiOn, more, setMore, done }: P) {
  const [lotus, setLotus] = useState(false); useEffect(() => setLotus(!!loadOpt().lotus), []);
  const deck = useMemo(() => [...data.questions, ...more.questions, ...(lotus ? data.lotus : [])], [data, more, lotus]);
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
    <AfterBook page={page} />
    <MorePanel ed={ed} kind="question" aiOn={aiOn} more={more} onChange={setMore} />
  </div>);
}

function Omit({ ed, data, aiOn, more, setMore, done }: P) {
  const [mode, setMode] = useState<'with' | 'solo'>('with'); const topics = useMemo(() => [...data.topics, ...more.topics], [data, more]);
  const [t, setT] = useState<Topic>(); const [hid, setHid] = useState(0); const [show, setShow] = useState(false);
  // 혼자 할 때: 워드댄싱카드의 문장에서 번호 하나를 뺀 말을 보여 주고, 빠진 번호를 찾습니다.
  const sets = useMemo(() => [...data.sets, ...more.sets], [data, more]);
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
    <MorePanel ed={ed} kind="topic" aiOn={aiOn} more={more} onChange={setMore} />
  </div>);
}

function Sift({ ed, data, page, aiOn, more, setMore, done }: P) {
  const items = useMemo(() => [...(data.sift || []), ...more.sift, ...data.sets.map((s) => { const c = s.cards.find((x) => x.n === 0)!; return { text: c.text, problem: c.why || '', check: '', ask: '', made: undefined, trap: s.name }; })], [data, more]) as (NonNullable<Ed['sift']>[number] & { trap?: string })[];
  const [i, setI] = useState(0); const [g, setG] = useState(''); const it = items[i]; const checks = data.proof?.rows || [];
  return (<div className="narrow">
    <div className="card"><span className="tag">증명점검카드 · {data.proof?.pic.slice(1).join(' ')}</span><div className="gap"><Rows rows={checks} /></div></div>
    <div className="card gap">
      <span className="tag">{it.trap ? `워드댄싱카드 ${it.trap}의 함정` : it.made ? '더한 보기' : `보기 ${'ㄱㄴㄷㄹㅁㅂㅅㅇ'[i] || ''}`} · {i + 1} / {items.length}</span>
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
    <AfterBook page={page} />
    <MorePanel ed={ed} kind="sift" aiOn={aiOn} more={more} onChange={setMore} />
  </div>);
}

function Five({ ed, data, page, more, done }: P) {
  const deck = useMemo(() => [...data.questions, ...more.questions], [data, more]);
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
    <AfterBook page={page} />
  </div>);
}
