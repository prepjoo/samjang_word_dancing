'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { EDITIONS, STEPS } from '../../../content/editions';
import { clearAll, day, exportAll, importAll, loadDone, loadLog, loadMore, type Done, type Log } from '../../lib/store';

export default function Record() {
  const [done, setDone] = useState<Done>({}); const [log, setLog] = useState<Log[]>([]); const [msg, setMsg] = useState(''); const [made, setMade] = useState<Record<string, number>>({}); const file = useRef<HTMLInputElement>(null);
  const load = () => { setDone(loadDone()); setLog(loadLog()); setMade(Object.fromEntries((['cho', 'adult'] as const).map((e) => { const m = loadMore(e); return [e, m.topics.length + m.questions.length + m.sets.length + m.sift.length]; }))); };
  useEffect(load, []);
  const out = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportAll()], { type: 'application/json' })); a.download = `워드댄싱-내-기록-${new Date().toISOString().slice(0, 10)}.json`; a.click(); };
  const inn = async (f?: File) => { if (!f) return; try { importAll(await f.text()); load(); setMsg('기록을 가져왔습니다.'); } catch (e) { setMsg((e as Error).message || '파일을 읽지 못했습니다.'); } };
  const name = (ed: string, id: string) => { const s = STEPS[ed as 'cho' | 'adult']?.find((x) => x.id === id); return s ? `${s.no} · ${s.name}` : id; };
  return (<main className="wrap">
    <span className="tag">이 기기에만 남는 기록</span><h1>내 기록</h1>
    <p>어느 판을 언제, 몇 번 했는지 보여 줍니다. 점수와 등급은 없습니다. 번호는 잘한 정도가 아니라 해 본 차례입니다.</p>
    <div className="grid g2">{EDITIONS.filter((e) => e.ready).map((e) => { const steps = STEPS[e.id as 'cho' | 'adult']; const n = steps.filter((s) => done[`${e.id}:${s.id}`]).length; return (
      <div className="card" key={e.id}>
        <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ margin: 0 }}>{e.name}</h2><span className="chip">{steps.length}마디 가운데 {n}마디 해 봄</span></div>
        <table className="rec gap"><tbody>{steps.map((s) => { const d = done[`${e.id}:${s.id}`]; return (
          <tr key={s.id}><td><Link href={`/${e.id}/play/${s.id}`}>{s.no} · {s.name}</Link>{d && <><br /><span className="muted">처음 {day(d.first)} · 최근 {day(d.last)}</span></>}</td><td style={{ whiteSpace: 'nowrap', textAlign: 'right' }}>{d ? <b className="ok">✓ {d.n}번</b> : <span className="muted">아직</span>}</td></tr>); })}</tbody></table>
        <p className="muted gap" style={{ margin: '10px 0 0' }}>더해 둔 연습 거리 {made[e.id] || 0}개</p>
      </div>); })}</div>
    <div className="card gap"><h2>지나온 일</h2>
      {log.length ? <table className="rec"><tbody>{log.slice(0, 60).map((l, i) => <tr key={i}><td className="muted" style={{ whiteSpace: 'nowrap' }}>{day(l.at)}</td><td style={{ whiteSpace: 'nowrap' }}>{EDITIONS.find((e) => e.id === l.ed)?.name}</td><td>{name(l.ed, l.step)}<br /><span className="muted">{l.what}</span></td></tr>)}</tbody></table> : <p className="muted">아직 한 것이 없습니다. <Link href="/cho">초급판</Link>이나 <Link href="/adult">성인판</Link>에서 시작해 보세요.</p>}</div>
    <div className="card gap"><h2>기록 옮기기</h2><p className="muted">기록은 이 기기의 이 브라우저에만 있습니다. 다른 기기로 옮기려면 파일로 내보낸 뒤 그 기기에서 가져옵니다.</p>
      <div className="row"><button className="btn sm" onClick={out}>파일로 내보내기</button><button className="btn sm" onClick={() => file.current?.click()}>파일에서 가져오기</button><input ref={file} type="file" accept="application/json" hidden onChange={(e) => inn(e.target.files?.[0])} />
        <button className="btn sm ghost" onClick={() => { if (confirm('이 기기의 기록과 더해 둔 연습 거리를 모두 지웁니다. 되돌릴 수 없습니다. 지울까요?')) { clearAll(); load(); setMsg('모두 지웠습니다.'); } }}>모두 지우기</button></div>
      {msg && <p className="ok gap" role="status">{msg}</p>}</div>
  </main>);
}
