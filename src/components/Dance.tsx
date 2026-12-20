'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CardSet, Ed, SetCard } from '../lib/data';
import { sigOf } from '../lib/data';
import { Balance, Num, shuffle, tx } from './ui';

type Place = Record<string, string>; // 자리 → 카드
/** 놓은 카드가 맞는지 봅니다. 칸 말이 맞아야 하고, 같은 표시(●▲■)의 묶음은 묶음끼리 자리를 바꿔도 맞습니다. */
export function judge(right: SetCard[], traps: SetCard[], place: Place, byId: Record<string, SetCard>): string[] {
  const bad = new Set<string>();
  right.forEach((r, i) => { const c = byId[place[`s${i}`]]; if (!c || c.n === 0 || sigOf(c) !== sigOf(r)) { if (c) bad.add(c.id); } });
  traps.forEach((_, i) => { const c = byId[place[`t${i}`]]; if (c && c.n !== 0) bad.add(c.id); });
  // 표시가 이어지는 자리(●●●, ▲▲▲)는 한 묶음입니다. 한 묶음 안의 카드는 같은 표시여야 합니다.
  let i = 0;
  while (i < right.length) {
    if (!right[i].mark) { i++; continue; }
    let j = i; while (j + 1 < right.length && right[j + 1].mark === right[i].mark) j++;
    const cs = right.slice(i, j + 1).map((_, k) => byId[place[`s${i + k}`]]).filter(Boolean);
    const head = cs[0]?.mark; cs.forEach((c) => { if (c.mark !== head) bad.add(c.id); });
    i = j + 1;
  }
  // 묶음이 서로 다른 표시를 써야 합니다(같은 묶음을 두 번 쓰지 않게).
  return [...bad];
}

export default function Dance({ ed, data, set, onDone, tryMine }: { ed: 'cho' | 'adult'; data: Ed; set: CardSet; onDone: (what: string) => void; tryMine?: string }) {
  const right = useMemo(() => set.cards.filter((c) => c.n !== 0), [set]);
  const traps = useMemo(() => set.cards.filter((c) => c.n === 0), [set]);
  const byId = useMemo(() => Object.fromEntries(set.cards.map((c) => [c.id, c])), [set]);
  const [pile, setPile] = useState<string[]>([]); const [place, setPlace] = useState<Place>({}); const [sel, setSel] = useState<string | null>(null);
  const [again, setAgain] = useState<string[]>([]); const [ok, setOk] = useState(false); const [face, setFace] = useState(false); const [msg, setMsg] = useState('');
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null); const down = useRef<{ id: string; x: number; y: number } | null>(null);
  const reset = () => { setPile(shuffle(set.cards.map((c) => c.id))); setPlace({}); setSel(null); setAgain([]); setOk(false); setFace(false); setMsg(''); };
  useEffect(reset, [set]); // eslint-disable-line react-hooks/exhaustive-deps
  const slotIds = [...right.map((_, i) => `s${i}`), ...traps.map((_, i) => `t${i}`)];
  const put = (id: string, slot: string) => {
    if (ok) return;
    const p = { ...place }; const from = Object.keys(p).find((k) => p[k] === id); const there = p[slot];
    if (from) delete p[from]; p[slot] = id;
    let np = pile.filter((x) => x !== id);
    if (there && there !== id) { if (from) p[from] = there; else np = [...np, there]; }
    setPlace(p); setPile(np); setSel(null); setAgain(again.filter((x) => x !== id)); setMsg('');
  };
  const back = (id: string) => { if (ok) return; const p = { ...place }; const from = Object.keys(p).find((k) => p[k] === id); if (from) { delete p[from]; setPlace(p); setPile([...pile, id]); } setSel(null); };
  const check = () => {
    const bad = judge(right, traps, place, byId);
    if (!bad.length) { setOk(true); setFace(true); setMsg(''); onDone(`${set.name} 세트를 맞게 놓음`); return; }
    const p = { ...place }; Object.keys(p).forEach((k) => { if (bad.includes(p[k])) delete p[k]; });
    setPlace(p); setPile([...pile, ...bad]); setAgain(bad);
    setMsg(tx(ed, `다시 볼 카드 ${bad.length}장을 돌려보냈어요. 나머지는 제자리에 있어요.`, `다시 볼 카드 ${bad.length}장을 돌려보냈습니다. 나머지는 제자리에 있습니다.`));
  };
  // 마우스로는 끌어 놓을 수 있습니다. 손가락으로는 카드를 누른 뒤 자리를 누릅니다.
  const pd = (id: string) => (e: React.PointerEvent) => { if (e.pointerType === 'mouse' && !ok) down.current = { id, x: e.clientX, y: e.clientY }; };
  useEffect(() => {
    const mv = (e: PointerEvent) => { const d = down.current; if (!d) return; if (drag || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) setDrag({ id: d.id, x: e.clientX, y: e.clientY }); };
    const up = (e: PointerEvent) => {
      const d = down.current; down.current = null; if (!d || !drag) { setDrag(null); return; }
      const el = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest('[data-drop]') as HTMLElement | null;
      if (el?.dataset.drop === 'pile') back(d.id); else if (el?.dataset.drop) put(d.id, el.dataset.drop);
      setDrag(null);
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    return () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
  });
  const tap = (id: string) => { if (drag || ok) return; setSel(sel === id ? null : id); };
  const cardEl = (c: SetCard, where: 'pile' | 'slot') => (
    <button key={c.id} className={`sc ${sel === c.id ? 'sel' : ''} ${again.includes(c.id) ? 'again' : ''}`} onClick={(e) => { e.stopPropagation(); tap(c.id); }} onPointerDown={pd(c.id)} style={drag?.id === c.id ? { opacity: 0.35 } : undefined}>
      {ok && face && where === 'slot' && c.n !== 0 ? <><b className="lab" style={{ color: 'var(--gold)', fontSize: 12 }}>{c.label} {c.mark}</b><br /></> : null}{c.text}
      {ok && face && c.n === 0 && <span className="muted" style={{ display: 'block', marginTop: 4 }}>{c.why}</span>}
    </button>);
  const slotEl = (slot: string, n: number) => {
    const c = byId[place[slot]];
    return (<div className="slot" key={slot} data-drop={slot}>
      <Num n={n} />
      {c ? cardEl(c, 'slot') : <button className={`hole ${sel ? 'hot' : ''}`} onClick={() => sel && put(sel, slot)}>{sel ? '여기에 놓기' : n ? '' : tx(ed, '어디에도 맞지 않는 카드', '어디에도 맞지 않는 카드')}</button>}
    </div>);
  };
  const full = slotIds.every((s) => place[s]);
  return (<div>
    <div className="qbar">{set.question}{set.note && <small>{set.note}</small>}{set.made && <small>더 만든 세트 · 연습용으로 지은 문장입니다.</small>}</div>
    <div className="dance">
      <div data-drop="pile">
        <h4>섞인 카드 · 글 면 {pile.length > 0 && `(${pile.length}장)`}</h4>
        <div className="pile">{pile.map((id) => cardEl(byId[id], 'pile'))}</div>
        {!pile.length && !ok && <p className="muted">{tx(ed, '다 놓았어요. 처음부터 소리 내어 읽어 보고, 뒤집어 확인해요.', '다 놓았습니다. 처음부터 소리 내어 읽어 보고, 뒤집어 확인합니다.')}</p>}
        <div className="row gap">
          {!ok && <button className="btn pri" disabled={!full} onClick={check}>뒤집어 확인하기</button>}
          {!ok && <button className="btn sm ghost" onClick={() => setPile(shuffle(pile))}>다시 섞기</button>}
          <button className="btn sm ghost" onClick={reset}>{ok ? '처음부터 다시' : '모두 거두기'}</button>
          {ok && <button className="btn sm" onClick={() => setFace(!face)}>{face ? '글 면만 보기' : '그림 면 함께 보기'}</button>}
        </div>
        {msg && <p className="note gap" role="status">{msg}</p>}
        {!ok && <p className="muted gap">{tx(ed, '카드를 누르고 놓을 자리를 눌러요. 컴퓨터에서는 끌어다 놓아도 돼요. 다 늘어놓기 전에는 그림 면을 볼 수 없어요.', '카드를 누르고 놓을 자리를 누릅니다. 컴퓨터에서는 끌어다 놓아도 됩니다. 다 늘어놓기 전에는 그림 면을 볼 수 없습니다.')}</p>}
      </div>
      <div>
        <h4>늘어놓는 자리</h4>
        <div className="slots">{right.map((r, i) => slotEl(`s${i}`, r.n))}<hr />{traps.map((_, i) => slotEl(`t${i}`, 0))}</div>
      </div>
    </div>
    {sel && !ok && (<div className="hand" role="dialog" aria-label="놓을 자리 고르기">
      <p><b>어디에 놓을까요?</b> {byId[sel].text}</p>
      <div className="where">
        {right.map((r, i) => <button key={i} className={place[`s${i}`] ? 'full' : ''} onClick={() => put(sel, `s${i}`)} aria-label={`${i + 1}째 자리, ${r.n}`}><Num n={r.n} /><sup>{i + 1}</sup></button>)}
        {traps.map((_, i) => <button key={`t${i}`} className={place[`t${i}`] ? 'full' : ''} onClick={() => put(sel, `t${i}`)}><Num n={0} /></button>)}
        {Object.values(place).includes(sel) && <button className="btn sm ghost" style={{ padding: '4px 12px', border: '1.5px solid var(--line)', borderRadius: 99 }} onClick={() => back(sel)}>도로 거두기</button>}
        <button className="btn sm ghost" style={{ padding: '4px 12px', border: '1.5px solid var(--line)', borderRadius: 99 }} onClick={() => setSel(null)}>그만</button>
      </div>
    </div>)}
    {drag && <div className="sc ghost-card" style={{ left: drag.x, top: drag.y }}>{byId[drag.id].text}</div>}
    {ok && (<div className="card gap">
      <div className="said ok">{tx(ed, '맞게 놓았어요!', '맞게 놓았습니다.')}</div>
      <h3>소리 내어 읽기</h3>
      <p className="muted">{tx(ed, '처음부터 끝까지 한 사람이 소리 내어 읽어요. 일 분이 넘지 않아요.', '처음부터 끝까지 한 사람이 소리 내어 읽습니다.')}</p>
      <ol className="readout">{right.map((_, i) => { const c = byId[place[`s${i}`]]; return <li key={i}><Num n={c.n} /><div><span className="lab">{c.label} {c.mark}</span><br />{c.text}</div></li>; })}</ol>
      {tryMine && <><h3 className="gap">내 말로 바꿔 보기</h3><p>{tryMine}</p></>}
      <div className="gap"><Balance ed={ed} b={data.balance[0]} /></div>
    </div>)}
  </div>);
}
