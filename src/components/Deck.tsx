'use client';
// 카드 더미: 엎어 둔 카드를 섞고, 맨 위에서 한 장 뽑거나, 펼쳐서 한 장 고릅니다.
// 뽑은 카드는 뒤집혀 글 면이 보입니다. 두 칸이 마주 보는 카드(주제카드, 질문카드, 연꽃카드)는 돌려서 반대쪽을 읽습니다.
import { useEffect, useState } from 'react';
import { shuffle, tx } from './ui';

type Props<T> = {
  ed: string; label: string; back: string; items: T[]; keyOf: (t: T) => string;
  face: (t: T) => React.ReactNode; other?: (t: T) => React.ReactNode; turn?: boolean;
  onDraw?: (t: T) => void; small?: boolean;
};
export default function Deck<T>({ ed, label, back, items, keyOf, face, other, turn, onDraw, small }: Props<T>) {
  const [pile, setPile] = useState<T[]>([]); const [cur, setCur] = useState<T | null>(null); const [up, setUp] = useState(false);
  const [rot, setRot] = useState(false); const [fan, setFan] = useState(false); const [mix, setMix] = useState(false); const [alt, setAlt] = useState(false);
  useEffect(() => { setPile(shuffle(items)); setCur(null); }, [items]);
  const doMix = () => { setMix(true); setFan(false); setTimeout(() => { setPile((p) => shuffle(cur ? [...p, cur] : p)); setCur(null); setMix(false); }, 520); };
  const take = (t: T) => {
    const rest = pile.filter((x) => x !== t); setPile(cur ? [...rest, cur] : rest); setCur(t); setUp(false); setRot(false); setAlt(false); setFan(false);
    setTimeout(() => setUp(true), 60); onDraw?.(t);
  };
  const W = small ? 150 : 200, H = small ? 210 : 280;
  return (<div className="deckbox">
    <div className="deckrow">
      <div className="pileside">
        <button className={`pilestack${mix ? ' mixing' : ''}`} style={{ width: W, height: H }} onClick={() => pile.length && take(pile[0])} disabled={!pile.length} aria-label={`${label} 맨 위 한 장 뽑기`}>
          {pile.slice(0, 4).map((_, i) => <span key={i} className="pc-back img" style={{ width: W, height: H, left: i * 4, top: -i * 3, backgroundImage: `url(/img/${back})` }}><span>{label}</span></span>)}
          {!pile.length && <span className="muted">{tx(ed, '다 뽑았어요', '다 뽑았습니다')}</span>}
        </button>
        <div className="row center" style={{ gap: 6 }}>
          <button className="btn sm gold" onClick={() => pile.length && take(pile[0])} disabled={!pile.length}>{tx(ed, '한 장 뽑기', '한 장 뽑기')}</button>
          <button className="btn sm" onClick={doMix}>섞기</button>
          <button className="btn sm" onClick={() => setFan(!fan)} disabled={!pile.length}>{fan ? '접기' : tx(ed, '펼쳐서 고르기', '펼쳐서 고르기')}</button>
        </div>
        <span className="muted" style={{ fontSize: 13 }}>{label} {pile.length}장 남음</span>
      </div>
      <div className="drawside">
        {cur ? (<>
          <div className="drawn" style={{ width: W + 40, height: H + 56 }}>
            <div className={`flipper${up ? '' : ' flipped'}`} style={{ transform: `${up ? '' : 'rotateY(180deg)'} rotate(${rot ? 180 : 0}deg)` }}>
              <div className="face text big">{alt && other ? other(cur) : face(cur)}</div>
              <div className="face fpic" style={{ backgroundImage: `url(/img/${back})` }} />
            </div>
          </div>
          <div className="row center" style={{ gap: 6 }}>
            {turn && <button className="btn sm" onClick={() => setRot(!rot)}>{tx(ed, '카드 돌리기', '카드 돌리기')}</button>}
            {other && <button className="btn sm" onClick={() => setAlt(!alt)}>뒤집기</button>}
          </div>
        </>) : <div className="drawn empty" style={{ width: W + 40, height: H + 56 }}><span>{tx(ed, '뽑은 카드가 여기에 놓여요', '뽑은 카드가 여기에 놓입니다')}</span></div>}
      </div>
    </div>
    {fan && <div className="fan">{pile.map((t, i) => <button key={keyOf(t)} className="pc-back img fanc" style={{ backgroundImage: `url(/img/${back})`, transform: `rotate(${(i - pile.length / 2) * 2}deg)` }} onClick={() => take(t)} aria-label={`${i + 1}번째 카드 고르기`}><span>{label}</span></button>)}</div>}
  </div>);
}
