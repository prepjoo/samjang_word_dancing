'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { Block, Ed, ManSec, Row } from '../lib/data';

export const FACE: Record<string, string> = { 손오공: 'ogong', 저팔계: 'palgye', 사오정: 'ojeong', 삼장법사: 'samjang' };
/** 판의 말투에 맞춰 고릅니다. 초급판은 해요체, 성인판은 합니다체. */
export const tx = (ed: string, cho: string, adult: string) => (ed === 'cho' ? cho : adult);
export const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export function Num({ n, cls = '' }: { n: number; cls?: string }) { return <span className={`num n${n} ${cls}`}>{n || '함정'}</span>; }

export function EdNav({ ed }: { ed: string }) {
  const p = usePathname();
  const items = [[`/${ed}`, '놀이 차례'], [`/${ed}/read`, '읽기 자료'], ['/record', '내 기록']];
  const on = (h: string) => (h === `/${ed}` ? p === h || p.startsWith(`/${ed}/play`) : p.startsWith(h));
  return (<>
    <div className="subnav">{items.map(([h, t]) => <Link key={h} href={h} className={`chip ${on(h) ? 'on' : ''}`}>{t}</Link>)}</div>
    <div className="tabbar">{items.map(([h, t]) => <Link key={h} href={h} className={on(h) ? 'on' : ''}>{t}</Link>)}</div>
  </>);
}

export function Clock({ secs, auto = false, onEnd }: { secs: number; auto?: boolean; onEnd?: () => void }) {
  const [left, setLeft] = useState(secs); const [run, setRun] = useState(auto); const end = useRef(onEnd); end.current = onEnd;
  useEffect(() => { setLeft(secs); setRun(auto); }, [secs, auto]);
  useEffect(() => {
    if (!run) return; const t = setInterval(() => setLeft((l) => { if (l <= 1) { setRun(false); end.current?.(); return 0; } return l - 1; }), 1000);
    return () => clearInterval(t);
  }, [run]);
  const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0');
  return (<div className="row center">
    <div className="clock" style={{ ['--p' as string]: `${(1 - left / secs) * 100}%` }} role="timer" aria-label={`남은 시간 ${left}초`}><b>{secs >= 60 ? `${mm}:${ss}` : left}</b></div>
    <div className="row"><button className="btn sm" onClick={() => setRun(!run)} disabled={left === 0}>{run ? '멈춤' : left === secs ? '시계 시작' : '이어서'}</button><button className="btn sm ghost" onClick={() => { setLeft(secs); setRun(false); }}>처음으로</button></div>
  </div>);
}

/** 균형체크. 들은 쪽에 손가락을 얹고(누르고), 말한 사람이 셋을 세면 두 쪽이 다 있는지 봅니다. 점수는 없습니다. */
export function Balance({ ed, b }: { ed: string; b: Ed['balance'][number] }) {
  const [d, setD] = useState(false); const [l, setL] = useState(false); const [shown, setShown] = useState(false);
  const both = d && l; const emptySide = !d ? b.dark : b.light;
  const fill = b.title === '사실과 생각'
    ? (emptySide === '사실' ? tx(ed, '누구나 확인할 수 있는 것 하나를 더해 한 번 더 말해요.', '누구나 확인할 수 있는 것 하나를 더해 한 번 더 말합니다.') : tx(ed, '하고 싶은 말 한 문장을 더해 한 번 더 말해요.', '하고 싶은 말 한 문장을 더해 한 번 더 말합니다.'))
    : '빈 쪽만 채워 한 번 더 말합니다. 손실과 이익은 듣는 사람의 것입니다.';
  return (<div className="bal">
    <span className="tag">균형체크 · {b.title}</span>
    <p className="muted center" style={{ margin: 0 }}>{tx(ed, '들은 말이 있는 쪽을 눌러요. 생각과 사실 둘 다 들었으면 두 쪽 다 눌러요.', '들은 말이 있는 쪽을 누릅니다. 두 쪽 다 들었으면 두 쪽 다 누릅니다.')}</p>
    <svg className="tg" viewBox="-4 -4 108 108" role="group" aria-label={b.title}>
      <circle cx="50" cy="50" r="50" fill="#fff" stroke="#1b1b1b" strokeWidth="1.5" onClick={() => { setL(!l); setShown(false); }} opacity={l ? 1 : 0.82} />
      <path d="M50 0A50 50 0 0 0 50 100A25 25 0 0 0 50 50A25 25 0 0 1 50 0Z" fill="#1b1b1b" onClick={() => { setD(!d); setShown(false); }} opacity={d ? 1 : 0.78} />
      <text x="24" y="50" textAnchor="middle" fontSize="11" fill="#fff">{b.dark}</text><text x="76" y="56" textAnchor="middle" fontSize="11" fill="#1b1b1b">{b.light}</text>
      {d && <text x="24" y="66" textAnchor="middle" fontSize="13">☝️</text>}{l && <text x="76" y="72" textAnchor="middle" fontSize="13">☝️</text>}
    </svg>
    <button className="btn pri" onClick={() => setShown(true)}>하나, 둘, 셋!</button>
    {shown && (both ? <div className="balres ok" role="status">있다!</div>
      : <div className="center" role="status"><div className="balres">비어 있다!</div><p style={{ margin: '4px 0 0' }}>{d || l ? <>‘{emptySide}’ 쪽이 비었어요. {fill}</> : tx(ed, '들은 쪽을 먼저 눌러요.', '들은 쪽을 먼저 누릅니다.')}</p><p className="muted" style={{ margin: 0 }}>{tx(ed, '틀렸다는 뜻이 아니라, 한 마디만 더하면 된다는 뜻이에요.', '틀렸다는 뜻이 아니라, 한 마디만 더하면 된다는 뜻입니다.')}</p></div>)}
  </div>);
}

export function Rows({ rows }: { rows: Row[] }) {
  return <dl>{rows.map((r, i) => r.h ? <div key={i}><dt>{r.h}</dt><dd>{r.t}</dd></div> : <dd key={i} className="muted">{r.t}</dd>)}</dl>;
}
export function Flip({ front, back, on, onFlip, label }: { front: React.ReactNode; back: React.ReactNode; on: boolean; onFlip: () => void; label: string }) {
  return <button className={`flip ${on ? 'on' : ''}`} onClick={onFlip} aria-label={`${label} 뒤집기`}><div className="in"><div className="f">{front}</div><div className="f b">{back}</div></div></button>;
}

const lead = (t: string) => { const m = t.match(/^([123]) (.*)$/); return m ? <><Num n={+m[1]} /><span>{m[2]}</span></> : <span>{t}</span>; };
/** 카드북 글 한 덩이를 화면에 옮깁니다. '먼저 해 보고 나서 보세요'가 붙은 곳은 접어 둡니다. */
export function BookBody({ body, img }: { body: Block[]; img?: string }) {
  const groups: { head?: Block; items: Block[] }[] = [{ items: [] }];
  for (const b of body) { if (b.k === 'h2') groups.push({ head: b, items: [] }); else groups[groups.length - 1].items.push(b); }
  const one = (b: Block, i: number) => {
    if (b.k === 'h3') return <h3 key={i}>{b.t}</h3>;
    if (b.k === 'ul') return <ul key={i}>{b.items!.map((t, j) => <li key={j}>{t}</li>)}</ul>;
    if (b.k === 'box') return <div className="box" key={i}><b className="t">{b.t}</b>{b.items!.map((t, j) => <div key={j}>{lead(t)}</div>)}</div>;
    if (b.k === 'cap') return img ? <figure key={i}><img src={`/img/${img}.jpg`} alt="" /><figcaption>{b.t}</figcaption></figure> : <p key={i} className="muted">{b.t}</p>;
    if (b.k === 'table') {
      if (!b.rows!.length) return <div className="four-in" key={i}>{Object.values(FACE).map((f) => <img key={f} src={`/img/${f}.png`} alt="" />)}</div>;
      const [h, ...rs] = b.rows!;
      return <div className="tw" key={i}><table><thead><tr>{h.map((c, j) => <th key={j}>{c}</th>)}</tr></thead><tbody>{rs.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{k === 0 ? <span className="row" style={{ gap: 7, flexWrap: 'nowrap' }}>{lead(c)}</span> : c}</td>)}</tr>)}</tbody></table></div>;
    }
    const m = (b.t || '').match(/^(손오공|저팔계|사오정|삼장법사)\s{2,}(.+)$/);
    if (m) return <div className="talk" key={i}><img src={`/img/${FACE[m[1]]}-face.png`} alt="" /><div><b>{m[1]}</b>{m[2]}</div></div>;
    return <p key={i}>{b.t}</p>;
  };
  return (<div className="read">{groups.map((g, gi) => {
    const inner = g.items.map(one);
    if (g.head && /먼저 (해|따져) 보고/.test(g.head.t || '')) return <details key={gi}><summary>{g.head.t}</summary><div className="gap">{inner}</div></details>;
    return <div key={gi}>{g.head && <h2>{g.head.t}</h2>}{inner}</div>;
  })}</div>);
}

const q3 = (t: string) => t.split(/(\s[123]\s)/).map((x, i) => (/^\s[123]\s$/.test(x) ? <span key={i}> <Num n={+x.trim()} /> </span> : x));
/** 놀이 설명서의 한 덩이. ㄱ, ㄴ, ㄷ 줄은 누르면 마친 줄로 바뀝니다. */
export function ManSteps({ sec }: { sec: ManSec }) {
  const [at, setAt] = useState(0); let k = -1;
  return (<div className="guide">{(() => {
    const out: React.ReactNode[] = []; let list: React.ReactNode[] = []; let ul: React.ReactNode[] = [];
    const flush = () => { if (list.length) { out.push(<ol key={`o${out.length}`}>{list}</ol>); list = []; } if (ul.length) { out.push(<ul key={`u${out.length}`} className="manli">{ul}</ul>); ul = []; } };
    sec.items.forEach((it, i) => {
      if (it.k === 'step') { if (ul.length) flush(); k += 1; const me = k; list.push(<li key={i} className={me < at ? 'done' : me === at ? 'now' : ''} onClick={() => setAt(me < at ? me : me + 1)}><i>{it.m}</i><span>{q3(it.t)}</span></li>); return; }
      if (it.k === 'li') { if (list.length) flush(); ul.push(<li key={i}>{q3(it.t)}</li>); return; }
      flush();
      if (it.k === 'eg') out.push(<p key={i} className="note gap"><b>보기 </b>{it.t}</p>);
      else if (it.t.length < 10) out.push(<h3 key={i} className="gap" style={{ fontSize: 16, color: 'var(--gold)', margin: '14px 0 6px' }}>{it.t}</h3>);
      else out.push(<p key={i} className="gap" style={{ margin: '10px 0 0' }}>{q3(it.t)}</p>);
    });
    flush(); return out;
  })()}</div>);
}
export function ManBox({ sec }: { sec: ManSec }) {
  return <section className="card gap manbox"><h3>{sec.h}</h3><ManSteps sec={sec} /></section>;
}
