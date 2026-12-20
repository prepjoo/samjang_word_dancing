'use client';
import { useState } from 'react';
import { parseMade, TEMPLATES, slotLine, type FormId, type Kind } from '../lib/make';
import { copyText } from '../lib/prompt';
import { loadMore, loadPass, saveMore, type More as MoreT } from '../lib/store';
import { tx } from './ui';

const NAME: Record<Kind, string> = { topic: '주제', question: '질문', set: '워드댄싱 세트', sift: '걸러낼 말' };
const SHAPE: Record<Kind, string> = { topic: '한 줄에 하나, 물음표로 끝나게.\n보기: 여행은 산으로 갈까요, 바다로 갈까요?', question: '한 줄에 한 쌍.\n쉬운 질문: … | 깊은 질문: …', set: '', sift: '한 줄에 하나.\n보기: … | 문제: … | 점검: 대표적인가 | 물음: …' };

/** 같은 놀이를 더 할 수 있게 연습 거리를 더합니다. 직접 넣거나, AI가 지은 것을 받아 넣습니다. */
export default function MorePanel({ ed, kind, form = 'base', aiOn, more, onChange }: { ed: 'cho' | 'adult'; kind: Kind; form?: FormId; aiOn: boolean; more: MoreT; onChange: (m: MoreT) => void }) {
  const [hint, setHint] = useState(''); const [text, setText] = useState(''); const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [copied, setCopied] = useState('');
  const key = kind === 'topic' ? 'topics' : kind === 'question' ? 'questions' : kind === 'set' ? 'sets' : 'sift';
  const list = more[key] as { made?: string }[];
  const label = (x: unknown) => { const o = x as { lines?: string[]; easy?: string; question?: string; text?: string; name?: string }; return o.lines ? o.lines.join(' ') : o.easy || (o.question ? `${o.name} · ${o.question}` : o.text) || ''; };
  const put = (raw: string) => {
    setErr(''); setMsg('');
    try {
      const r = parseMade(kind, raw, form); const m = { ...loadMore(ed) };
      if (r.topics) m.topics = [...m.topics, ...r.topics]; if (r.questions) m.questions = [...m.questions, ...r.questions]; if (r.sift) m.sift = [...m.sift, ...r.sift]; if (r.set) m.sets = [...m.sets, r.set];
      saveMore(ed, m); onChange(m); setText(''); setMsg(tx(ed, '넣었어요. 위에서 골라 바로 해 볼 수 있어요.', '넣었습니다. 위에서 골라 바로 해 볼 수 있습니다.'));
    } catch (e) { setErr((e as Error).message); }
  };
  const ask = async () => {
    setBusy(true); setErr(''); setMsg('');
    try {
      const res = await fetch('/api/make', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, ed, form, hint, code: loadPass().code }) });
      const j = (await res.json()) as { text?: string; error?: string }; if (!res.ok || !j.text) throw new Error(j.error || 'AI가 답하지 못했습니다.');
      put(j.text);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  const copy = async () => { const t = copyText(kind, ed, form, hint); try { await navigator.clipboard.writeText(t); setCopied('ok'); } catch { setCopied(t); } };
  const del = (i: number) => { const m = { ...loadMore(ed) }; (m[key] as unknown[]) = (m[key] as unknown[]).filter((_, j) => j !== i); saveMore(ed, m); onChange(m); };
  const shape = kind === 'set' ? `질문: …\n${TEMPLATES[form].slots.map((s) => `${slotLine(s)}: …`).join('\n')}\n${Array.from({ length: TEMPLATES[form].traps }, () => '함정: 문장 | 까닭').join('\n')}` : SHAPE[kind];
  return (<details className="more">
    <summary>더 하기 · 새 {NAME[kind]} {list.length > 0 && <span className="muted">({list.length}개 넣어 둠)</span>}</summary>
    <p className="muted gap">{tx(ed, '상자에 든 카드를 다 해 봤다면, 새 연습 거리를 더해 같은 놀이를 또 할 수 있어요. 더한 것은 이 기기에만 남아요.', '상자에 든 카드를 다 해 보았다면, 새 연습 거리를 더해 같은 놀이를 또 할 수 있습니다. 더한 것은 이 기기에만 남습니다.')}</p>
    <label className="muted" htmlFor={`hint-${kind}`}>소재 (비워 두어도 됩니다)</label>
    <input id={`hint-${kind}`} type="text" value={hint} maxLength={60} onChange={(e) => setHint(e.target.value)} placeholder={kind === 'set' ? '예: 자전거, 동아리, 아침 운동' : '예: 학교, 여행, 음식'} />
    <div className="row gap">
      {aiOn && <button className="btn pri sm" onClick={ask} disabled={busy}>{busy ? 'AI가 짓는 중…' : `AI에게 새 ${NAME[kind]} 받기`}</button>}
      <button className="btn sm" onClick={copy}>부탁 글 복사</button>
    </div>
    {copied === 'ok' && <p className="ok gap">복사했습니다. 쓰던 AI에 붙여 넣고, 받은 답을 아래 칸에 붙여 넣으세요.</p>}
    {copied && copied !== 'ok' && <textarea className="gap" readOnly value={copied} onFocus={(e) => e.currentTarget.select()} aria-label="부탁 글" />}
    <p className="muted gap" style={{ marginBottom: 4 }}>{kind === 'topic' || kind === 'question' ? '직접 적어 넣거나, AI에게 받은 답을 붙여 넣습니다.' : 'AI에게 받은 답을 붙여 넣습니다. 직접 지어 넣어도 됩니다.'}</p>
    <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={shape} aria-label="넣을 글" />
    <div className="row gap"><button className="btn sm" onClick={() => put(text)} disabled={!text.trim()}>넣기</button>{msg && <span className="ok">{msg}</span>}{err && <span className="err" role="alert">{err}</span>}</div>
    <p className="muted gap">AI도 1, 2, 3을 모두 내놓을 수 있습니다. 하지만 그 3이 정말인지 확인하는 일, 그리고 내가 직접 겪고 센 3은 AI가 대신해 주지 못합니다. AI가 지은 문장은 연습용입니다. 맞는 말인지는 함께 따져 보세요.</p>
    {list.length > 0 && <ul>{list.map((x, i) => <li key={i}><span>{label(x)}</span><button className="btn sm ghost" onClick={() => del(i)} aria-label="지우기">지우기</button></li>)}</ul>}
  </details>);
}
