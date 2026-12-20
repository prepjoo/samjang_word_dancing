'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { hasPass, loadPass, savePass } from '../../lib/store';

export default function PassPage() {
  const [code, setCode] = useState(''); const [msg, setMsg] = useState(''); const [ok, setOk] = useState(false); const [open, setOpen] = useState(false);
  useEffect(() => { setOk(hasPass(loadPass())); fetch('/api/pass').then((r) => r.json()).then((j: { open: boolean }) => setOpen(j.open)).catch(() => {}); }, []);
  const go = async () => {
    setMsg(''); const res = await fetch('/api/pass', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) });
    const j = (await res.json()) as { all?: boolean; open?: boolean; error?: string };
    if (!res.ok) { setMsg(j.error || '확인하지 못했습니다.'); return; }
    savePass({ all: j.all, open: j.open, code }); setOk(true);
  };
  return (<main className="wrap narrow">
    <span className="tag">카드 한 벌에 든 코드</span><h1>코드 넣기</h1>
    {open ? <p className="note">지금은 모든 판이 열려 있습니다. 코드를 넣지 않아도 됩니다.</p>
      : ok ? <p className="note">코드를 확인했습니다. 이 기기에서 모든 판이 열렸습니다.</p>
        : <div className="card"><p>카드 상자 안의 코드를 넣으면 셋째 판부터 맺음까지, 그리고 '더 하기'가 열립니다. 코드는 이 기기에만 기억해 둡니다.</p>
          <label htmlFor="code" className="muted">코드</label><input id="code" className="inp" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" onKeyDown={(e) => e.key === 'Enter' && go()} />
          <div className="row gap"><button className="btn pri" onClick={go} disabled={!code.trim()}>확인</button>{msg && <span className="err" role="alert">{msg}</span>}</div></div>}
    <div className="row gap"><Link className="btn" href="/cho">초급판으로</Link><Link className="btn" href="/adult">성인판으로</Link></div>
  </main>);
}
