'use client';
// 워드댄싱 탁자: 카드 테이블 앱의 탁자를 이 놀이에 맞게 옮긴 것입니다.
// 카드를 나눠 주고, 섞고, 모으고, 펼치고, 끌어서(또는 눌러서) 자리에 놓습니다.
// 놀이 규칙대로 다 늘어놓기 전에는 카드를 뒤집을 수 없습니다.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CardSet, SetCard } from '../lib/data';
import { tx } from './ui';

export type TMode = 'sort' | 'line';
type Zone = { id: string; x: number; y: number; w: number; h: number; kind: 'pile' | 'slot'; n: number; label: string; expect?: SetCard };
type P = { c: SetCard; x: number; y: number; r: number; up: boolean; z: number; zone: string | null; ord: number };
type Plan = { W: number; H: number; CW: number; CH: number; fs: number; per: number; free: { x: number; y: number; w: number; h: number }; zones: Zone[] };

const key = (c: SetCard) => `${c.n}|${c.label}`;
/** 늘어놓은 자리가 맞는지 봅니다. 같은 표시(●▲■)끼리 묶인 자리는 묶음끼리 바뀌어도 맞습니다. */
function judgeLine(expect: SetCard[], placed: (SetCard | null)[]) {
  const map = new Map<string, string>(); const used = new Set<string>();
  return expect.map((e, i) => {
    const p = placed[i];
    if (!p || p.n === 0 || key(p) !== key(e)) return false;
    if (!e.mark || !p.mark) return e.mark === p.mark;
    if (map.has(e.mark)) return map.get(e.mark) === p.mark;
    if (used.has(p.mark)) return false;
    map.set(e.mark, p.mark); used.add(p.mark); return true;
  });
}

/** 글이 다 들어가는 카드 높이. 글 면의 문장과 그림 면의 함정 풀이를 함께 봅니다. */
function heightFor(set: CardSet, cw: number, fs: number) {
  const inner = cw - 24; const lines = (t: string, f: number, w: number) => Math.ceil((t.length * f * 0.84) / (w - f)) + (t.length > 24 ? 1 : 0);
  const text = Math.max(...set.cards.map((c) => 32 + lines(c.text, fs, inner) * fs * 1.45 + 10));
  const why = Math.max(0, ...set.cards.map((c) => (c.why ? 74 + lines(c.why, 11, inner - 6) * 11 * 1.4 : 0)));
  return Math.round(Math.max(128, text, why));
}
/** 탁자 너비에 맞춰 한 줄에 놓을 장수를 정합니다. 위쪽 자리를 끝까지 채워 가장 낮은 탁자가 되는 장수를 고릅니다. */
function plan(set: CardSet, mode: TMode, W: number): Plan {
  const M = W < 560 ? 10 : 16, G = 10, n = set.cards.length;
  const fs = Math.max(...set.cards.map((c) => c.text.length)) > 45 ? 14 : 15;
  let best = { per: 1, CW: 150, CH: 200, h: Infinity };
  for (let per = 2; per <= n; per++) {
    const cw = Math.min(200, Math.floor((W - 2 * M - (per - 1) * G) / per)); if (cw < 124) break;
    const ch = heightFor(set, cw, fs), h = Math.ceil(n / per) * (ch + 14);
    if (h < best.h) best = { per, CW: cw, CH: ch, h };
  }
  const { per, CW, CH } = best;
  const free = { x: M, y: M, w: W - 2 * M, h: best.h + 4 };
  const zones: Zone[] = []; let H = free.y + free.h + 14;
  const right = set.cards.filter((c) => c.n !== 0); const traps = set.cards.filter((c) => c.n === 0);
  if (mode === 'sort') {
    const list = ([[1, '1 · 하고 싶은 말'], [2, '2 · 까닭'], [3, '3 · 누구나 확인할 수 있는 것'], [0, '함정 · 어디에도 맞지 않는 카드']] as [number, string][])
      .filter(([k]) => set.cards.some((c) => c.n === k));
    const cols = per >= list.length ? list.length : Math.min(2, list.length), zw = (W - 2 * M - (cols - 1) * G) / cols, zh = CH + (zw < CW + 50 ? 116 : 58);
    list.forEach(([k, label], i) => zones.push({ id: `p${k}`, kind: 'pile', n: k, label, x: M + (i % cols) * (zw + G), y: H + Math.floor(i / cols) * (zh + 12), w: zw, h: zh }));
    H += Math.ceil(list.length / cols) * (zh + 12) + M - 12;
  } else {
    const all = [...right, ...traps.map(() => null)];
    const rows = Math.ceil(all.length / per); const rowW = Math.min(all.length, per) * (CW + G) - G; const x0 = (W - rowW) / 2;
    all.forEach((c, i) => zones.push({ id: c ? `s${i}` : `t${i}`, kind: 'slot', n: c ? c.n : 0, label: c ? `${c.label}${c.mark ? ' ' + c.mark : ''}` : '함정', expect: c || undefined, x: x0 + (i % per) * (CW + G), y: H + Math.floor(i / per) * (CH + 34), w: CW, h: CH }));
    H += rows * (CH + 34) + M;
  }
  return { W, H, CW, CH, fs, per, free, zones };
}

/** 카드 놓을 칸. 왼쪽 위부터 오른쪽으로 채웁니다. */
const cell = (pl: Plan, i: number) => { const used = pl.per * (pl.CW + 10) - 10; return { x: pl.free.x + (pl.free.w - used) / 2 + (i % pl.per) * (pl.CW + 10), y: pl.free.y + 4 + Math.floor(i / pl.per) * (pl.CH + 14) }; };
function scatter(n: number, pl: Plan, neat = false) {
  const order = Array.from({ length: n }, (_, i) => i); if (!neat) for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const jit = (d: number) => (neat ? 0 : (Math.random() - 0.5) * d);
  return order.map((i) => { const c = cell(pl, i); return { x: c.x + jit(8), y: c.y + jit(8), r: jit(5) }; });
}
/** 탁자로 돌아온 카드가 들어갈 자리: 위에서부터 처음 만나는 빈칸. */
function home(pl: Plan, list: P[]) {
  const loose = list.filter((p) => !p.zone); const n = list.length;
  for (let i = 0; i < n; i++) { const c = cell(pl, i); if (!loose.some((p) => Math.abs(p.x - c.x) < pl.CW * 0.6 && Math.abs(p.y - c.y) < pl.CH * 0.6)) return { ...c, r: (Math.random() - 0.5) * 5 }; }
  return { ...cell(pl, n - 1), r: 0 };
}

export default function CardTable({ ed, set, mode, onDone }: { ed: string; set: CardSet; mode: TMode; onDone: (placed: SetCard[]) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1000);
  const W = width < 560 ? 460 : Math.floor(width / 20) * 20; // 전화기는 460칸을 줄여 보이고, 그보다 넓으면 너비를 다 씁니다.
  const pl = useMemo(() => plan(set, mode, W), [set, mode, W]);
  const { CW, CH } = pl; const scale = width / pl.W;
  const [ps, setPs] = useState<P[]>([]); const [dealt, setDealt] = useState(false); const [dealing, setDealing] = useState(false);
  const [sel, setSel] = useState<string | null>(null); const [msg, setMsg] = useState(''); const [done, setDone] = useState(false); const [shake, setShake] = useState<string[]>([]);
  const zc = useRef(10); const ord = useRef(0); const drag = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const tag = `워드댄싱카드 ${set.name}`;

  useEffect(() => { const el = wrap.current; if (!el) return; const fit = () => el.clientWidth > 0 && setWidth(el.clientWidth); const ro = new ResizeObserver(fit); ro.observe(el); fit(); return () => ro.disconnect(); }, []);
  const zoneOf = useCallback((id: string) => pl.zones.find((z) => z.id === id), [pl]);
  const restack = useCallback((list: P[]) => {
    const out = list.map((p) => ({ ...p }));
    pl.zones.filter((z) => z.kind === 'pile').forEach((z) => {
      const inz = out.filter((p) => p.zone === z.id).sort((a, b) => a.ord - b.ord);
      const slim = z.w < CW + 50; // 좁은 칸에서는 아래로 조금씩 어긋나게 쌓습니다.
      const step = inz.length > 1 ? Math.min(slim ? 22 : 30, (slim ? z.h - 56 - CH : z.w - 20 - CW) / (inz.length - 1)) : 0;
      inz.forEach((p, i) => { p.x = slim ? z.x + (z.w - CW) / 2 : z.x + 10 + i * step; p.y = z.y + (slim ? 50 + i * step : 44); p.r = 0; p.z = 20 + i; });
    });
    return out;
  }, [pl, CW]);

  const first = useRef(true);
  useEffect(() => {
    const dx = pl.free.x + pl.free.w / 2 - CW / 2, dy = pl.free.y + 14;
    if (first.current) { first.current = false; setPs(set.cards.map((c, i) => ({ c, x: dx + i * 0.6, y: dy - i * 0.6, r: 0, up: true, z: 2 + i, zone: null, ord: 0 }))); return; }
    setPs((cur) => { const loose = cur.filter((p) => !p.zone); const sp = scatter(loose.length, pl); let k = 0;
      return restack(cur.map((p) => { const z = p.zone ? zoneOf(p.zone) : undefined; if (z?.kind === 'slot') return { ...p, x: z.x, y: z.y }; if (z) return p; return dealt ? { ...p, ...sp[k++] } : { ...p, x: dx, y: dy }; })); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pl]);

  const deal = () => { setDealt(true); setDealing(true); requestAnimationFrame(() => requestAnimationFrame(() => { setPs((cur) => { const sp = scatter(cur.length, pl); return cur.map((p, i) => ({ ...p, ...sp[i] })); }); setTimeout(() => setDealing(false), 500 + set.cards.length * 60); })); };
  const looseDo = (fn: (l: P[]) => { x: number; y: number; r: number }[]) => setPs((cur) => { const loose = cur.filter((p) => !p.zone); const sp = fn(loose); let k = 0; return cur.map((p) => (p.zone ? p : { ...p, ...sp[k++] })); });
  const mid = () => ({ x: pl.free.x + pl.free.w / 2 - CW / 2, y: pl.free.y + pl.free.h / 2 - CH / 2 });
  const shuffle = () => { const m = mid(); looseDo((l) => l.map((_, i) => ({ x: m.x + i * 0.5, y: m.y - i * 0.5, r: 0 }))); setTimeout(() => looseDo((l) => scatter(l.length, pl)), 380); };
  const gather = () => { const m = mid(); looseDo((l) => l.map((_, i) => ({ x: m.x + i * 1.2, y: m.y - i * 1.2, r: 0 }))); };
  const spread = () => looseDo((l) => scatter(l.length, pl, true));
  const flipAll = () => setPs((cur) => cur.map((p) => ({ ...p, up: !p.up })));

  const send = useCallback((id: string, zid: string | null, at?: { x: number; y: number }) => {
    setPs((cur) => {
      const list = cur.map((p) => ({ ...p })); const me = list.find((p) => p.c.id === id)!; const z = zid ? zoneOf(zid) : undefined;
      if (z?.kind === 'slot') { const occ = list.find((p) => p.zone === z.id && p.c.id !== id); if (occ) Object.assign(occ, home(pl, list), { zone: null, z: ++zc.current }); Object.assign(me, { x: z.x, y: z.y, r: 0, zone: z.id, z: ++zc.current }); }
      else if (z) Object.assign(me, { zone: z.id, ord: ++ord.current });
      else { const pos = at || home(pl, list); Object.assign(me, { zone: null, x: Math.max(0, Math.min(pl.W - CW, pos.x)), y: Math.max(0, Math.min(pl.H - CH, pos.y)), z: ++zc.current }); }
      return restack(list);
    });
    setMsg('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pl, zoneOf, restack]);
  const nextEmpty = () => pl.zones.find((z) => z.kind === 'slot' && !ps.some((p) => p.zone === z.id))?.id;

  const down = (e: React.PointerEvent, p: P) => { if (!dealt || done) return; try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* */ } drag.current = { id: p.c.id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, moved: false }; setPs((cur) => cur.map((q) => (q.c.id === p.c.id ? { ...q, z: ++zc.current + 100 } : q))); };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (!d) return; const dx = (e.clientX - d.sx) / scale, dy = (e.clientY - d.sy) / scale; if (!d.moved && Math.hypot(dx, dy) < 7) return; if (!d.moved) { d.moved = true; setDragId(d.id); } setPs((cur) => cur.map((q) => (q.c.id === d.id ? { ...q, x: d.ox + dx, y: d.oy + dy, r: 0 } : q))); };
  const up = () => {
    const d = drag.current; drag.current = null; setDragId(null); if (!d) return;
    if (!d.moved) { setSel(sel === d.id ? null : d.id); return; }
    const me = ps.find((p) => p.c.id === d.id); if (!me) return; const cx = me.x + CW / 2, cy = me.y + CH / 2;
    const z = pl.zones.find((q) => cx >= q.x - 8 && cx <= q.x + q.w + 8 && cy >= q.y - 8 && cy <= q.y + q.h + 8);
    send(d.id, z ? z.id : null, { x: me.x, y: me.y }); setSel(null);
  };

  const check = () => {
    let wrong: string[] = []; let left = 0;
    if (mode === 'sort') {
      left = ps.filter((p) => !p.zone).length;
      wrong = ps.filter((p) => p.zone && p.zone !== `p${p.c.n}`).map((p) => p.c.id);
    } else {
      const slots = pl.zones.filter((z) => z.id.startsWith('s')); const placed = slots.map((z) => ps.find((p) => p.zone === z.id)?.c || null);
      const ok = judgeLine(slots.map((z) => z.expect!), placed);
      wrong = slots.flatMap((z, i) => (placed[i] && !ok[i] ? [placed[i]!.id] : []));
      ps.forEach((p) => { if (p.zone?.startsWith('t') && p.c.n !== 0) wrong.push(p.c.id); });
      left = pl.zones.filter((z) => !ps.some((p) => p.zone === z.id)).length;
    }
    if (wrong.length) {
      setPs((cur) => { const list = cur.map((p) => ({ ...p })); list.forEach((p) => { if (wrong.includes(p.c.id)) Object.assign(p, home(pl, list), { zone: null, z: ++zc.current }); }); return restack(list); });
      setShake(wrong); setTimeout(() => setShake([]), 600);
      setMsg(tx(ed, `다시 볼 카드 ${wrong.length}장이 탁자로 돌아왔어요. 왜 그 자리가 아닌지 따져 봐요.`, `다시 볼 카드 ${wrong.length}장이 탁자로 돌아왔습니다. 왜 그 자리가 아닌지 따져 봅니다.`));
    } else if (left) setMsg(tx(ed, `여기까지는 맞아요. 아직 ${mode === 'sort' ? `탁자에 ${left}장` : `빈 자리 ${left}곳`}이 남았어요.`, `여기까지는 맞습니다. 아직 ${mode === 'sort' ? `탁자에 ${left}장` : `빈 자리 ${left}곳`}이 남았습니다.`));
    else {
      setDone(true); setSel(null); setMsg(tx(ed, '맞게 놓았어요! 이제 카드를 뒤집어 그림 면을 볼 수 있어요.', '맞게 놓았습니다. 이제 카드를 뒤집어 그림 면을 볼 수 있습니다.'));
      const slots = pl.zones.filter((z) => z.id.startsWith('s'));
      onDone(mode === 'line' ? (slots.map((z) => ps.find((p) => p.zone === z.id)?.c).filter(Boolean) as SetCard[]) : []);
    }
  };

  const lift = done ? pl.free.h : 0; // 다 놓으면 빈 위쪽을 접어 올립니다.
  const selP = ps.find((p) => p.c.id === sel);
  return (<div className="tbl">
    <div className="tools">
      {!dealt ? <button className="btn gold" onClick={deal}>{tx(ed, '카드 펼치기', '카드 펼치기')}</button> : (<>
        {!done && <><button className="btn sm" onClick={shuffle}>섞기</button><button className="btn sm" onClick={gather}>모으기</button><button className="btn sm" onClick={spread}>가지런히</button>
          <button className="btn gold" onClick={check}>{tx(ed, '맞게 놓았나요?', '맞게 놓았나요?')}</button></>}
        {done && <button className="btn gold" onClick={flipAll}>{tx(ed, '뒤집어 그림 면 보기', '뒤집어 그림 면 보기')}</button>}
      </>)}
      {msg && <span className="msg" role="status">{msg}</span>}
    </div>
    <div ref={wrap} className="stagewrap" style={{ height: (pl.H - lift) * scale, transition: 'height .5s' }}>
      <div className="stage" style={{ width: pl.W, height: pl.H, top: -lift * scale, transition: 'top .5s', transform: `scale(${scale})` }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {pl.zones.map((z) => (<div key={z.id} className={`zone ${z.kind}`} style={{ left: z.x, top: z.y, width: z.w, height: z.h }}
          onClick={() => { if (sel && z.kind === 'slot') { send(sel, z.id); setSel(null); } }}>
          <span className={`zlabel ${z.kind}`} style={z.kind === 'pile' && z.w < 150 ? { fontSize: 12.5, paddingLeft: 8, paddingRight: 4 } : undefined}>{z.kind === 'slot' && z.n ? <i className={`dt d${z.n}`}>{z.n}</i> : null}{z.label}</span></div>))}
        {!dealt && <button className="deckstack" style={{ left: pl.free.x + pl.free.w / 2 - CW / 2, top: pl.free.y + 14, width: CW, height: CH }} onClick={deal} aria-label="카드 펼치기">{[0, 1, 2].map((i) => <span key={i} className="pc-back" style={{ width: CW, height: CH, left: i * 5, top: -i * 4 }}><span>{tag}</span></span>)}</button>}
        {ps.map((p, i) => (
          <div key={p.c.id} className={`pcd${p.c.id === dragId ? ' drag' : ''}${p.c.id === sel ? ' sel' : ''}${shake.includes(p.c.id) ? ' shake' : ''}`}
            style={{ left: p.x, top: p.y, width: CW, height: CH, zIndex: p.z, transform: `rotate(${p.r}deg)`, visibility: dealt ? 'visible' : 'hidden', transitionDelay: dealing ? `${i * 60}ms` : '0ms' }}
            onPointerDown={(e) => down(e, p)} role="button" tabIndex={0} aria-label={p.c.text}>
            <div className={`flipper${p.up ? '' : ' flipped'}`}>
              <div className="face text"><span className="tag">{tag}</span><span className="tx" style={{ fontSize: pl.fs }}>{p.c.text}</span></div>
              <div className="face fpic" style={{ backgroundImage: `url(/img/frame${p.c.n || 2}.jpg)` }}>
                <span className="tag2">{tag}</span>
                {p.c.n ? <><i className={`dt big d${p.c.n}`}>{p.c.n}</i><b>{p.c.label} {p.c.mark}</b></> : <><b className="trap">함정</b><em>{p.c.why}</em></>}
              </div>
            </div>
          </div>))}
      </div>
    </div>
    {selP && dealt && !done && (<div className="handp">
      <p className="handcard">{selP.c.text}</p>
      <div className="row" style={{ gap: 8 }}>
        {pl.zones.filter((z) => z.kind === 'pile').map((z) => <button key={z.id} className="btn sm" onClick={() => { send(selP.c.id, z.id); setSel(null); }}>{z.n ? <i className={`dt d${z.n}`}>{z.n}</i> : '함정'} {tx(ed, '무더기에', '무더기에')}</button>)}
        {mode === 'line' && !selP.zone && nextEmpty() && <button className="btn sm" onClick={() => { send(selP.c.id, nextEmpty()!); setSel(null); }}>{tx(ed, '다음 빈 자리에', '다음 빈 자리에')}</button>}
        {selP.zone && <button className="btn sm ghost" onClick={() => { send(selP.c.id, null); setSel(null); }}>{tx(ed, '탁자로 돌려놓기', '탁자로 돌려놓기')}</button>}
      </div>
      <p className="muted" style={{ margin: 0, fontSize: 13.5 }}>{mode === 'line' ? tx(ed, '놓을 자리를 누르거나, 카드를 끌어서 옮겨요.', '놓을 자리를 누르거나, 카드를 끌어서 옮깁니다.') : tx(ed, '무더기를 고르거나, 카드를 끌어서 옮겨요.', '무더기를 고르거나, 카드를 끌어서 옮깁니다.')}</p>
    </div>)}
  </div>);
}
