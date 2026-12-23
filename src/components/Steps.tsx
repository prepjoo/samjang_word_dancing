'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { Step } from '../../content/editions';
import type { CardSet, Ed, ManSec, Q, SetCard, Topic } from '../lib/data';
import { addLog, hasPass, loadDone, loadOpt, loadPass, saveOpt } from '../lib/store';
import CardTable, { type TMode } from './CardTable';
import Deck from './Deck';
import { Balance, Clock, FACE, ManBox, ManSteps, Num, Rows, tx } from './ui';

type P = { ed: 'cho' | 'adult'; data: Ed; step: Step; done: (what: string) => void };
const pick = <T,>(a: T[], not?: T) => { const b = a.length > 1 ? a.filter((x) => x !== not) : a; return b[Math.floor(Math.random() * b.length)]; };
/** 그 칸의 말이 빠졌을 때 삼장법사가 짚는 물음. 설명서 셋째 판의 풀이를 따릅니다. */
const askFor = (label: string, words: string[]) => (/방법/.test(label) && words.includes('어떻게?') ? '어떻게?' : /근거|이유|손실|이익/.test(label) ? '왜?' : /증명|문제/.test(label) ? '정말?' : '그래서?');

/** 판 하나: 위에는 놀이 순서(설명서 그대로), 아래에는 화면에서 해 보는 도구 하나. */
export default function StepShell({ ed, data, step, man, boxes, prev, next }: { ed: 'cho' | 'adult'; data: Ed; step: Step; man?: ManSec; boxes: ManSec[]; prev?: Step; next?: Step }) {
  const [n, setN] = useState(0); const [pass, setPass] = useState(true); const [fin, setFin] = useState(false); const [view, setView] = useState<'play' | 'rules'>('play');
  const only2 = step.mins[0] === '없음'; const [two, setTwo] = useState(only2);
  useEffect(() => {
    setN(loadDone()[`${ed}:${step.id}`]?.n || 0);
    fetch('/api/pass').then((r) => r.json()).then((j: { open: boolean }) => setPass(j.open || hasPass(loadPass()))).catch(() => {});
  }, [ed, step.id]);
  const done = (what: string) => { addLog(ed, step.id, what); setN((x) => x + 1); };
  const mins = parseInt(two ? step.mins[1] : step.mins[0], 10) || 0;
  const p: P = { ed, data, step, done };
  return (<main className={step.kind === 'dance' && view === 'play' ? 'wrap' : 'wrap narrow'}>
    <p className="muted" style={{ margin: 0 }}><Link href={`/${ed}`}>← 모든 판 보기</Link></p>
    <div className="shead">
      <div><span className="tag">{step.no} · {only2 ? `두 시간 할 때만 · ${step.mins[1]}` : `${step.mins[0]}쯤 (두 시간 할 때는 ${step.mins[1]})`}</span><h1>{step.name}</h1>
        {n > 0 && <span className="chip" style={{ color: 'var(--c3)' }}>✓ 이 기기에서 {n}번 했어요</span>}</div>
      <img src={`/img/${step.img}.jpg`} alt="" />
    </div>
    <div className="seg" role="tablist">
      <button role="tab" aria-selected={view === 'play'} className={view === 'play' ? 'on' : ''} onClick={() => setView('play')}><b>화면에서 해 보기</b><small>{tx(ed, '카드가 없어도 돼요', '카드가 없어도 됩니다')}</small></button>
      <button role="tab" aria-selected={view === 'rules'} className={view === 'rules' ? 'on' : ''} onClick={() => setView('rules')}><b>놀이 순서</b><small>{tx(ed, '카드를 상에 놓고 할 때', '카드를 상에 놓고 할 때')}</small></button>
    </div>
    {view === 'rules' ? <>
    <section className="card">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>놀이 순서</h2>
          {!only2 && <div className="row"><button className={`chip ${!two ? 'on' : ''}`} onClick={() => setTwo(false)}>한 시간 할 때</button><button className={`chip ${two ? 'on' : ''}`} onClick={() => setTwo(true)}>두 시간 할 때</button></div>}
        </div>
        <p className="muted" style={{ margin: '6px 0 12px' }}>{tx(ed, '카드를 상에 놓고 한 줄씩 따라 해요. 끝낸 줄을 누르면 흐려지고, 다음 줄이 빛나요.', '카드를 상에 놓고 한 줄씩 따라 합니다. 끝낸 줄을 누르면 흐려지고, 다음 줄이 빛납니다.')}</p>
        {man && <ManSteps sec={man} />}
        {mins > 0 && <div className="gap"><Clock key={mins} secs={mins * 60} /></div>}
        <div className="row gap center"><button className="btn pri" disabled={fin} onClick={() => { done('카드로 이 판을 함'); setFin(true); }}>{fin ? tx(ed, '기록했어요', '기록했습니다') : tx(ed, '다 했어요 · 기록 남기기', '다 했습니다 · 기록 남기기')}</button></div>
      </section>
      {boxes.map((b) => <ManBox key={b.h} sec={b} />)}
      </> : <>
    <section>
      <p className="muted" style={{ marginTop: 0 }}>{tx(ed, '카드가 없어도 화면에서 해 볼 수 있어요. 말은 소리 내어 해요.', '카드가 없어도 화면에서 해 볼 수 있습니다. 말은 소리 내어 합니다.')}</p>
      {!step.free && !pass ? (<div className="card center"><p>카드 상자에 든 코드를 넣으면 열립니다.</p><Link className="btn pri" href="/pass">코드 넣기</Link></div>)
        : <div key={step.kind}>{step.kind === 'stubborn' && <Stubborn {...p} />}{step.kind === 'dance' && <DanceStep {...p} />}{step.kind === 'speak' && <Speak {...p} />}{step.kind === 'omit' && <Omit {...p} />}{step.kind === 'sift' && <Sift {...p} />}{step.kind === 'five' && <Five {...p} />}</div>}
    </section>
    </>}
    <p className="gap"><Link href={`/${ed}/read/${step.page}`}>{tx(ed, '이 판의 이야기 읽기 (카드북) →', '이 판의 이야기 읽기 (카드북) →')}</Link></p>
    <div className="row gap" style={{ justifyContent: 'space-between', marginTop: 30 }}>
      {prev ? <Link className="btn sm ghost" href={`/${ed}/play/${prev.id}`}>← {prev.no}</Link> : <span />}
      {next ? <Link className="btn pri" href={`/${ed}/play/${next.id}`}>다음 · {next.no} {next.name} →</Link> : <Link className="btn pri" href="/record">내 기록 보기 →</Link>}
    </div>
  </main>);
}

/* 카드 앞의 글 면 모양 */
function Halves({ name, a, b, top, bot }: { name: string; a: string; b: string; top: React.ReactNode; bot: React.ReactNode }) {
  return (<div className="halves"><span className="nm">{name}</span>
    <div className="h"><small>{a}</small><div>{top}</div></div>
    <div className="slash" />
    <div className="h flip"><small>{b}</small><div>{bot}</div></div></div>);
}
const topicFace = (pair: Topic[]) => <Halves name="주제카드" a={`주제-${pair[0].no}`} b={`주제-${pair[1]?.no ?? ''}`} top={pair[0].lines.map((l, i) => <div key={i}>{l}</div>)} bot={pair[1]?.lines.map((l, i) => <div key={i}>{l}</div>)} />;
const pairsOf = (ts: Topic[]) => ts.reduce<Topic[][]>((o, x, i) => (i % 2 ? o[o.length - 1].push(x) : o.push([x]), o), []);
const qFace = (q: Q, lotus: boolean) => <Halves name={lotus ? '연꽃카드' : '질문카드'} a={`쉬운 질문-${q.no}`} b={`깊은 질문-${q.no}`} top={q.easy} bot={<>{q.term && <b className="term">{q.term}</b>}{q.teach && <span className="teach">{q.teach}</span>}{q.deep}</>} />;
const TURN = (ed: string) => tx(ed, '위쪽 질문이 쉬운 질문이에요. 깊은 질문을 읽으려면 \'카드 돌리기\'를 눌러요.', '위쪽이 쉬운 질문입니다. 깊은 질문은 \'카드 돌리기\'를 눌러 읽습니다.');

function Stubborn({ ed, data, done }: P) {
  const [role, setRole] = useState<Ed['roles'][number]>(); const [topic, setTopic] = useState<Topic[]>(); const [q, setQ] = useState<string>(); const [end, setEnd] = useState(false);
  const sam = data.roles[3]; const asked = role?.rows.find((r) => r.h === '물으면')?.t;
  const rows = (r: Ed['roles'][number]) => <div className="cardtext"><span className="nm">역할카드</span><h4>{r.name}</h4><Rows rows={r.rows} /></div>;
  return (<div>
    <h3>{tx(ed, '첫째, 역할카드를 한 장 뽑아요', '첫째, 역할카드를 한 장 뽑습니다')}</h3>
    <Deck ed={ed} label="역할카드" back="frame1.jpg" items={data.roles} keyOf={(r) => r.name} onDraw={(r) => { setRole(r); setQ(undefined); setEnd(false); }}
      face={(r) => <div className="cardpic"><span className="nm">역할카드</span><img src={`/img/${FACE[r.name]}.png`} alt="" /><b>{r.name}</b><small>{r.tag}</small></div>} other={rows} />
    {role && <p className="note">{role.name === '삼장법사' ? tx(ed, '삼장법사를 뽑았어요. 이번에는 묻는 사람이에요. 다른 사람이 말버릇대로 말하면, 아래 물음을 짚어요.', '삼장법사를 뽑았습니다. 이번에는 묻는 사람입니다. 다른 사람이 말버릇대로 말하면, 아래 물음을 짚습니다.') : tx(ed, `${role.name}을 뽑았어요. 카드의 '뒤집기'를 눌러 말버릇을 읽고, 그 말버릇대로만 말해요.`, `${role.name}을 뽑았습니다. '뒤집기'를 눌러 말버릇을 읽고, 그 말버릇대로만 말합니다.`)}</p>}
    <h3 className="gap">{tx(ed, '둘째, 주제카드를 한 장 뒤집어요', '둘째, 주제카드를 한 장 뒤집습니다')}</h3>
    <Deck ed={ed} label="주제카드" back="back-topic.jpg" items={pairsOf(data.topics)} keyOf={(t) => String(t[0].no)} face={topicFace} turn small onDraw={(t) => { setTopic(t); setEnd(false); }} />
    {topic && <p className="muted">{tx(ed, '두 주제 가운데 하나를 골라 소리 내어 읽어요. 다른 주제는 \'카드 돌리기\'로 읽어요.', '두 주제 가운데 하나를 골라 소리 내어 읽습니다. 다른 주제는 \'카드 돌리기\'로 읽습니다.')}</p>}
    <h3 className="gap">{tx(ed, '셋째, 삼장법사가 물어요', '셋째, 삼장법사가 묻습니다')}</h3>
    <div className="card center">
      <p style={{ margin: 0 }}>{data.ask.pic}</p>
      <div className="row center gap">{data.ask.lines.map((l) => <button key={l.q} className={`btn ${q === l.q ? 'gold' : ''}`} onClick={() => setQ(l.q)}>“{l.q}”</button>)}</div>
      {q && <div className="bubble"><img src="/img/samjang-face.png" alt="" /><div><b>“{q}”</b>{role && role.name !== '삼장법사' && asked && <><br /><span className="muted">{role.name}{tx(ed, '의 대답', '의 대답')}: {asked}</span></>}</div></div>}
      <button className="btn sm gap" onClick={() => setEnd(true)}>{tx(ed, '판을 맺는 물음 읽기', '판을 맺는 물음 읽기')}</button>
      {end && <><p className="said">{sam.rows.find((r) => r.h === '판을 맺는 물음')?.t}</p><button className="btn pri" onClick={() => { done(`주제 하나 · ${topic ? topic[0].lines.join(' ') : ''}`); setEnd(false); setQ(undefined); }}>{tx(ed, '주제 하나 끝 · 기록 남기기', '주제 하나 끝 · 기록 남기기')}</button></>}
    </div>
  </div>);
}

function DanceStep({ ed, data, done }: P) {
  const sets = data.sets; const base = sets.filter((x) => !x.extra); const extra = sets.filter((x) => x.extra);
  const warm: CardSet | null = ed === 'adult' ? { ...base[0], name: '프렙 석 장', cards: [base[0].cards[0], base[0].cards[1], base[0].cards[2]] } : null;
  const all = [...(warm ? [warm] : []), ...sets]; const [i, setI] = useState(warm ? 1 : 0); const [stage, setStage] = useState<TMode>('sort'); const [said, setSaid] = useState<SetCard[] | null>(null);
  const [chain, setChain] = useState(false);
  const set = all[i]; const pack = set.extra ? extra : base; const by = (nm: string) => pack.find((x) => x.name.startsWith(nm))!;
  const label = (s: CardSet) => (s.name.startsWith('(') ? `${s.name} 세트` : s.name);
  const go = (k: number) => { setI(k); setStage('sort'); setSaid(null); setChain(false); };
  const chip = (s: CardSet) => { const k = all.indexOf(s); return <button key={k} className={`chip ${k === i && !chain ? 'on' : ''}`} onClick={() => go(k)}>{label(s)}</button>; };
  return (<div>
    <div className="row" style={{ marginBottom: 8 }}><span className="muted" style={{ minWidth: 70 }}>기본 세트</span>{all.filter((s) => !s.extra).map(chip)}</div>
    <div className="row" style={{ marginBottom: 12 }}><span className="muted" style={{ minWidth: 70 }}>새 세트</span>{extra.map(chip)}
      {ed === 'adult' && <button className={`chip ${chain ? 'on' : ''}`} onClick={() => setChain(!chain)}>세 세트 이어 읽기</button>}</div>
    {set.extra && !chain && <p className="note" style={{ margin: '0 0 10px' }}>{tx(ed, '새 세트는 상자에 없고 화면에서만 하는 세트예요. 기본 세트를 다 해 봤다면 같은 놀이를 새 문장으로 해 봐요.', '새 세트는 상자에 없고 화면에서만 하는 세트입니다. 기본 세트를 다 해 보았다면 같은 놀이를 새 문장으로 해 봅니다.')}</p>}
    {chain ? (<div className="card"><p>크립, 프렙, 아하 차례로 이어 읽으면 한 사람의 이야기가 됩니다.</p>{[by('크립'), by('프렙'), by('아하')].map((s) => <div key={s.name} className="gap"><h3>{s.name} · {s.question}</h3><ol className="readout">{s.cards.filter((c) => c.n).map((c) => <li key={c.id}><Num n={c.n} /><div><span className="lab">{c.label} {c.mark}</span><br />{c.text}</div></li>)}</ol></div>)}</div>) : (<>
      <div className="qbar">{set.question}{set.note && <small>{set.note}</small>}</div>
      <div className="row gap" style={{ marginBottom: 10 }}>
        <button className={`chip ${stage === 'sort' ? 'on' : ''}`} onClick={() => { setStage('sort'); setSaid(null); }}>{tx(ed, '먼저 · 1, 2, 3으로 가르기', '먼저 · 1, 2, 3으로 가르기')}</button>
        <button className={`chip ${stage === 'line' ? 'on' : ''}`} onClick={() => { setStage('line'); setSaid(null); }}>{tx(ed, '이어서 · 차례대로 늘어놓기', '이어서 · 차례대로 늘어놓기')}</button>
      </div>
      <p className="muted" style={{ marginTop: 0 }}>{stage === 'sort' ? tx(ed, '카드를 펼친 뒤, 한 장씩 1, 2, 3, 함정 무더기로 옮겨요. 다 옮기면 \'맞게 놓았나요?\'를 눌러요.', '카드를 펼친 뒤, 한 장씩 1, 2, 3, 함정 무더기로 옮깁니다. 다 옮기면 \'맞게 놓았나요?\'를 누릅니다.') : tx(ed, '아래 자리의 번호대로 카드를 놓아요. 2 다음에는 그 2를 받치는 3 두 장이 와요.', '아래 자리의 번호대로 카드를 놓습니다. 같은 표시(●, ▲, ■)의 카드끼리 이어집니다.')}</p>
      <CardTable key={`${set.name}-${stage}-${i}`} ed={ed} set={set} mode={stage} onDone={(cards) => { done(`${label(set)} · ${stage === 'sort' ? '가르기' : '늘어놓기'}`); if (stage === 'line') setSaid(cards); }} />
      {stage === 'sort' && <p className="muted gap">{tx(ed, '가르기를 마치면 \'이어서 · 차례대로 늘어놓기\'를 눌러요.', '가르기를 마치면 \'이어서 · 차례대로 늘어놓기\'를 누릅니다.')}</p>}
      {said && <div className="card gap">
        <h3>{tx(ed, '처음부터 소리 내어 읽어요', '처음부터 소리 내어 읽습니다')}</h3>
        <ol className="readout">{said.map((c) => <li key={c.id}><Num n={c.n} /><div><span className="lab">{c.label} {c.mark}</span><br />{c.text}</div></li>)}</ol>
        <div className="gap"><Balance ed={ed} b={data.balance[0]} /></div>
      </div>}
    </>)}
  </div>);
}
function Speak({ ed, data, done }: P) {
  const [lotus, setLotus] = useState(false); useEffect(() => setLotus(!!loadOpt().lotus), []);
    const [q, setQ] = useState<Q>();
  const [form, setForm] = useState(0); const [at, setAt] = useState(0); const [no, setNo] = useState(0); const [stuck, setStuck] = useState(false); const [turn, setTurn] = useState(0);
  const seq = ed === 'adult' ? data.forms[form].seq : [{ n: 1, label: '주장' }, { n: 2, label: '근거' }, { n: 3, label: '증명' }, { n: 1, label: '1을 다시' }];
  const fin = at >= seq.length; const nextQ = !fin && at > 0 ? askFor(seq[at].label === '1을 다시' ? '주장' : seq[at].label, data.ask.words) : '';
  
  const lay = (n: number) => { if (fin || !q) return; if (seq[at].n === n) { setAt(at + 1); setStuck(false); if (at + 1 >= seq.length) done(`${ed === 'adult' ? data.forms[form].name + ' 짜임으로 ' : ''}말함 · ${q.easy}`); } else { setNo(n); setStuck(true); setTimeout(() => setNo(0), 450); } };
  return (<div>
    <div className="grid" style={{ gap: 20 }}>
      <div>
        <h3>{tx(ed, '첫째, 질문카드를 한 장 뽑아요', '첫째, 질문카드를 한 장 뽑습니다')}</h3>
        <div className="row" style={{ marginBottom: 8 }}><button className={`chip ${!lotus ? 'on' : ''}`} onClick={() => { setLotus(false); saveOpt({ ...loadOpt(), lotus: false }); }}>질문카드</button><button className={`chip ${lotus ? 'on' : ''}`} onClick={() => { setLotus(true); saveOpt({ ...loadOpt(), lotus: true }); }}>{tx(ed, '연꽃카드 (절에서 할 때)', '연꽃카드 (절에서 할 때)')}</button></div>
        <Deck key={lotus ? 'l' : 'q'} ed={ed} label={lotus ? '연꽃카드' : '질문카드'} back={lotus ? 'frame3.jpg' : 'back-q.jpg'} items={lotus ? data.lotus : data.questions} keyOf={(x) => String(x.no)} turn small
          face={(x) => qFace(x, lotus)} onDraw={(x) => { setQ(x); setAt(0); setStuck(false); }} />
        {q && <p className="muted">{TURN(ed)}</p>}
        {lotus && <p className="muted">{data.lfoot} {tx(ed, '스님의 감수를 받기 전의 시험판이에요.', '스님의 감수를 받기 전의 시험판입니다.')}</p>}
      </div>
      <div className="card center">
        <h3 style={{ marginTop: 0 }}>{ed === 'adult' ? '둘째, 짜임을 고르고 번호카드를 내려놓으며 말합니다' : '둘째, 번호카드를 내려놓으며 말해요'}</h3>
        {ed === 'adult' && <><div className="row center gap">{data.forms.map((f, k) => <button key={f.name} className={`chip ${form === k ? 'on' : ''}`} disabled={at > 0 && !fin} onClick={() => { setForm(k); setAt(0); }}>{f.name}</button>)}</div><p className="muted" style={{ margin: '8px 0 0' }}>{data.forms[form].rows[0].t}</p></>}
        <div className="seq gap">{seq.map((s, k) => <div key={k} className={`s ${k < at ? 'did' : k === at && q ? 'on' : ''}`}><Num n={s.n} />{s.label}</div>)}</div>
        {!fin && <><p className="gap" style={{ margin: '14px 0 0' }}>{!q ? tx(ed, '먼저 질문카드를 뽑아요.', '먼저 질문카드를 뽑습니다.') : tx(ed, '한 마디를 말할 때마다 그 번호카드를 눌러 상에 내려놓아요.', '한 마디를 말할 때마다 그 번호카드를 눌러 상에 내려놓습니다.')}</p>
          <div className="nhand">{[1, 2, 3].map((n) => <button key={n} className={`ncard ${no === n ? 'no' : ''}`} style={{ backgroundImage: `url(/img/frame${n}.jpg)` }} disabled={!q} onClick={() => lay(n)} aria-label={`번호카드 ${n} 내려놓기`}><Num n={n} cls="big" /></button>)}</div>
          {q && at > 0 && <button className="btn sm" onClick={() => setStuck(true)}>{tx(ed, '말이 멈췄어요', '말이 멈췄습니다')}</button>}
          {stuck && nextQ && <div className="bubble"><img src="/img/samjang-face.png" alt="삼장법사" /><div><b>“{nextQ}”</b><br /><span className="muted">{tx(ed, '삼장법사는 이 한 마디만 짚어요. 답은 말하는 사람이 해요.', '삼장법사는 이 한 마디만 짚습니다. 답은 말하는 사람이 합니다.')}</span></div></div>}</>}
        {fin && q && <div className="gap"><div className="said ok">{tx(ed, '석 장을 다 놓고, 1을 다시 말했어요.', '짜임의 네 칸을 다 말했습니다.')}</div>
          <Balance key={`a${turn}`} ed={ed} b={data.balance[0]} />
          {ed === 'adult' && data.forms[form].name === '크립' && <div className="gap"><Balance key={`b${turn}`} ed={ed} b={data.balance[1]} /></div>}
          <button className="btn pri gap" onClick={() => { setTurn(turn + 1); setAt(0); setQ(undefined); }}>{tx(ed, '다음 사람 차례 · 새 질문카드 뽑기', '다음 사람 차례 · 새 질문카드 뽑기')}</button></div>}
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
    <div className="row" style={{ marginBottom: 14 }}><button className={`chip ${mode === 'with' ? 'on' : ''}`} onClick={() => setMode('with')}>여럿이 할 때</button><button className={`chip ${mode === 'solo' ? 'on' : ''}`} onClick={() => setMode('solo')}>혼자 할 때 · 빠진 번호 찾기</button></div>
    {mode === 'with' ? (<div className="grid" style={{ gap: 20 }}>
      <div><h3>{tx(ed, '삼장법사가 주제카드를 뒤집어 읽어 줘요', '삼장법사가 주제카드를 뒤집어 읽어 줍니다')}</h3><Deck ed={ed} label="주제카드" back="back-topic.jpg" items={pairsOf(topics)} keyOf={(x) => String(x[0].no)} face={topicFace} turn small onDraw={(x) => { setT(x[0]); setHid(0); setShow(false); }} /></div>
      <div className="card center"><h3 style={{ marginTop: 0 }}>{tx(ed, '말할 사람이 번호 하나를 몰래 빼요', '말할 사람이 번호 하나를 몰래 뺍니다')}</h3>
        {!hid ? <><p className="gap">{tx(ed, '말할 사람만 화면을 보고, 뺄 번호를 하나 눌러요. 그 카드는 엎어 둬요.', '말할 사람만 화면을 보고, 뺄 번호를 하나 누릅니다. 그 카드는 엎어 둡니다.')}</p><div className="nhand">{[1, 2, 3].map((n) => <button key={n} className="ncard" style={{ backgroundImage: `url(/img/frame${n}.jpg)` }} onClick={() => { setHid(n); setShow(false); }} aria-label={`${n} 빼기`}><Num n={n} cls="big" /></button>)}</div></>
          : !show ? <><p className="gap">{tx(ed, '고른 번호는 엎어 두었어요. 속으로 열을 세며 생각하고, 그 번호만 빼고 말해요. 말을 마치면 "하나, 둘, 셋!" 하고 세요. 듣는 사람은 빠졌다고 생각하는 번호만큼 손가락을 펴요.', '고른 번호는 엎어 두었습니다. 속으로 열을 세며 생각하고, 그 번호만 빼고 말합니다. 말을 마치면 "하나, 둘, 셋!" 하고 셉니다. 듣는 사람은 빠졌다고 생각하는 번호만큼 손가락을 폅니다.')}</p><div className="nhand"><div className="ncard" style={{ backgroundImage: 'url(/img/back-topic.jpg)' }} /></div><button className="btn pri" onClick={() => { setShow(true); done(`하나 빼고 말함 · ${t ? t.lines.join(' ') : ''}`); }}>{tx(ed, '엎어 둔 카드 보여 주기', '엎어 둔 카드 보여 주기')}</button></>
            : <><div className="nhand"><div className="ncard" style={{ backgroundImage: `url(/img/frame${hid}.jpg)` }}><Num n={hid} cls="big" /></div></div><p className="said">{tx(ed, `${hid}${hid === 2 ? '를' : '을'} 뺐어요`, `${hid}${hid === 2 ? '를' : '을'} 뺐습니다`)}</p><p>{tx(ed, '빠진 마디를 채워 처음부터 다시 말해요. 점수는 세지 않아요.', '빠진 마디를 채워 처음부터 다시 말합니다. 점수는 세지 않습니다.')}</p><button className="btn" onClick={() => { setHid(0); setShow(false);  }}>다음 사람 차례</button></>}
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


/** 손 그림. 접은 손가락은 짧아지고, 지금 접을 손가락은 빛납니다. */
function Hand({ folded, now, hidden }: { folded: number[]; now: number; hidden: number[] }) {
  const F = [
    { x: 8, y: 118, w: 40, h: 92, r: -38 }, { x: 66, y: 26, w: 36, h: 126, r: -6 }, { x: 108, y: 10, w: 38, h: 140, r: 0 },
    { x: 152, y: 22, w: 36, h: 128, r: 6 }, { x: 194, y: 58, w: 32, h: 100, r: 13 },
  ];
  return (<svg className="handsvg" viewBox="0 0 250 270" role="img" aria-label="다섯 손가락">
    {F.map((f, i) => { const off = folded.includes(i) || hidden.includes(i); return (
      <g key={i} style={{ transform: `rotate(${f.r}deg)`, transformOrigin: `${f.x + f.w / 2}px ${f.y + f.h}px` }}>
        <rect className={`fg${off ? ' off' : ''}${i === now ? ' now' : ''}`} x={f.x} y={f.y} width={f.w} height={f.h} rx={f.w / 2} />
        {i >= 1 && i <= 3 && <g style={{ transition: 'transform .45s', transform: off ? `translateY(${f.h * 0.7}px)` : 'none' }}><circle cx={f.x + f.w / 2} cy={f.y + 24} r="13" fill={['', '#c8372d', '#2460b8', '#1f7a43'][i]} /><text x={f.x + f.w / 2} y={f.y + 29} textAnchor="middle" fontSize="15" fill="#fff" fontWeight="700">{i}</text></g>}
      </g>); })}
    <rect className="palm" x="50" y="140" width="170" height="120" rx="48" />
  </svg>);
}

function Five({ ed, data, done }: P) {
  const [five, setFive] = useState(true); const [at, setAt] = useState(0); const [stage, setStage] = useState<'talk' | 'fist' | 'hi' | 'minds'>('talk');
  const [q, setQ] = useState<Q>(); const [run, setRun] = useState(0); const [opened, setOpened] = useState<number[]>([]);
  const names = ['엄지', '검지', '중지', '약지', '새끼손가락'];
  const say = [
    tx(ed, '듣는 사람이 무엇을 궁금해할지, 어디에서 "그건 아닌데?" 할지 떠올려요. 그 말이 옳으면 먼저 인정해요.', '듣는 사람이 무엇을 궁금해할지, 어디에서 "그건 아닌데?" 할지 떠올립니다. 그 말이 옳으면 먼저 인정합니다.'),
    data.numbers[0].rows[0].t, data.numbers[1].rows[0].t, data.numbers[2].rows[0].t,
    tx(ed, '처음 말을 다른 말로 한 번 더 해요. 새끼손가락 걸고 하는 약속처럼, 내 말에 책임져요.', '처음 말을 다른 말로 한 번 더 합니다. 새끼손가락 걸고 하는 약속처럼, 내 말에 책임집니다.'),
  ];
  const order = five ? [0, 1, 2, 3, 4] : [1, 2, 3]; const hidden = five ? [] : [0, 4]; const cur = order[at];
  const fold = () => { if (at === 0) setRun(run + 1); if (at + 1 >= order.length) setStage('fist'); setAt(at + 1); };
  const reset = (f = five) => { setFive(f); setAt(0); setStage('talk'); setOpened([]); };
  const minds = data.numbers.map((n) => ({ n: n.n, r: n.rows.find((r) => ['용기', '배려', '정직'].includes(r.h))! }));
  return (<div>
    <h3>{tx(ed, '첫째, 내 앞에 모인 질문카드에서 한 장을 골라요', '첫째, 내 앞에 모인 질문카드에서 한 장을 고릅니다')}</h3>
    <Deck ed={ed} label="질문카드" back="back-q.jpg" items={data.questions} keyOf={(x) => String(x.no)} turn small face={(x) => qFace(x, false)} onDraw={(x) => { setQ(x); reset(); }} />
    <h3 className="gap">{tx(ed, '둘째, 카드 없이 손가락을 접으며 30초 동안 말해요', '둘째, 카드 없이 손가락을 접으며 30초 동안 말합니다')}</h3>
    <div className="card center">
      <div className="row center">
        <button className={`chip ${five ? 'on' : ''}`} onClick={() => reset(true)}>{tx(ed, '다섯 손가락', '다섯 손가락')}</button>
        {ed === 'cho' && <button className={`chip ${!five ? 'on' : ''}`} onClick={() => reset(false)}>세 손가락 · 처음 하는 어린이</button>}
      </div>
      <p className="muted" style={{ margin: '8px 0 0' }}>{five ? tx(ed, '하이파이브 하듯 손을 활짝 펴고 시작해요. 엄지부터 하나씩 접어요.', '하이파이브 하듯 손을 활짝 펴고 시작합니다. 엄지부터 하나씩 접습니다.') : '엄지로 새끼손가락을 눌러 세 손가락만 세워요. 검지부터 접어요.'}</p>
      {stage === 'talk' && <>
        <Hand folded={order.slice(0, at)} now={cur} hidden={hidden} />
        <div className="fingerline"><b>{names[cur]}{cur === 4 ? '을' : '를'} 접으며</b>{cur >= 1 && cur <= 3 ? <><Num n={cur} /> {say[cur]}</> : <span>{say[cur]}</span>}</div>
        <div className="row center gap"><button className="btn pri" disabled={!q} onClick={fold}>{names[cur]} 접기</button></div>
        {!q && <p className="muted">{tx(ed, '먼저 질문카드를 뽑아요.', '먼저 질문카드를 뽑습니다.')}</p>}
        <ol className="fingers">{order.map((k, j) => <li key={k} className={j < at ? 'done' : j === at ? 'now' : ''}><b>{names[k]}</b> {k >= 1 && k <= 3 ? <><Num n={k} /> {say[k]}</> : say[k]}</li>)}</ol>
      </>}
      {stage === 'fist' && <>
        <Hand folded={[0, 1, 2, 3, 4]} now={-1} hidden={[]} />
        <p className="said">{tx(ed, '주먹이 됐어요. 내 말을 내 손에 꽉 쥐었어요.', '주먹이 되었습니다. 내 말을 내 손에 꽉 쥐었습니다.')}</p>
        <button className="btn gold" onClick={() => { setStage('hi'); done(`다섯 손가락 말하기 · ${q?.easy || ''}`); setTimeout(() => setStage('minds'), 1400); }}>{tx(ed, '손을 펴서 하이파이브!', '손을 펴서 하이파이브!')}</button>
      </>}
      {stage === 'hi' && <div className="hiwrap"><span className="hand l">✋</span><span className="clap">짝!</span><span className="hand r">🤚</span></div>}
      {stage === 'minds' && <>
        <p className="said ok">{tx(ed, '하이파이브!', '하이파이브!')}</p>
        <p>{tx(ed, '끝으로 번호카드 석 장을 뒤집어, 글 면에 적힌 세 마음(용기, 배려, 정직)을 함께 소리 내어 읽어요.', '끝으로 번호카드 석 장을 뒤집어, 글 면에 적힌 세 마음(용기, 배려, 정직)을 함께 소리 내어 읽습니다.')}</p>
        <div className="minds">{minds.map((m) => { const o = opened.includes(m.n); return (
          <button key={m.n} className="mindcard" onClick={() => setOpened(o ? opened.filter((x) => x !== m.n) : [...opened, m.n])} aria-label={`번호카드 ${m.n} 뒤집기`}>
            <div className={`flipper${o ? ' flipped' : ''}`}>
              <div className="face num2" style={{ backgroundImage: `url(/img/frame${m.n}.jpg)` }}><Num n={m.n} cls="big" /><small>{tx(ed, '눌러서 뒤집기', '눌러서 뒤집기')}</small></div>
              <div className="face back2"><span className="nm">번호카드 {m.n}</span><h4>{m.r.h}</h4><p>{m.r.t}</p></div>
            </div>
          </button>); })}</div>
        <button className="btn gap" onClick={() => { setQ(undefined); reset(); }}>{tx(ed, '다음 사람 차례', '다음 사람 차례')}</button>
      </>}
      <div className="gap"><Clock key={run} secs={30} auto={run > 0} /></div>
      <p className="muted" style={{ fontSize: 14 }}>{tx(ed, '엄지를 잊으면 혼잣말, 새끼손가락을 잊으면 흩어진 말이 돼요.', '엄지를 잊으면 혼잣말, 새끼손가락을 잊으면 흩어진 말이 됩니다.')}</p>
    </div>
  </div>);
}
