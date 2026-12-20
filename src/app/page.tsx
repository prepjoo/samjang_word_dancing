import Link from 'next/link';
import { EDITIONS } from '../../content/editions';

const FIX = [[1, '주장', '내가 하고 싶은 말 한 문장'], [2, '근거', '그렇게 생각한 까닭'], [3, '증명', '누구나 확인할 수 있는 것. 사실, 사례, 믿을 수 있는 자료, 전문가의 의견']] as const;
export default function Home() {
  return (<main>
    <section className="hero">
      <span className="tag">삼지작법으로 세 마디 말하기를 익히는 카드 놀이</span>
      <h1>삼장법사의 워드댄싱</h1>
      <p className="lead">둘에서 넷이 한 상에 앉아, 카드를 섞고, 가르고, 내려놓으며 말로만 합니다. 이곳은 그 카드 한 벌과 함께 쓰는 자리입니다.</p>
      <div className="row center"><Link className="btn pri" href="/cho">초급판 시작하기</Link><Link className="btn" href="/adult">성인판 시작하기</Link></div>
      <div className="four">{['ogong', 'palgye', 'ojeong', 'samjang'].map((f) => <img key={f} src={`/img/${f}.png`} alt="" />)}</div>
    </section>
    <div className="wrap">
      <section className="sec" style={{ marginTop: 28 }}>
        <h2>세 제자는 한 가지만 말합니다</h2>
        <div className="grid g3">
          {[['ogong', '손오공', '주장만 말합니다', 1], ['palgye', '저팔계', '이유만 말합니다', 2], ['ojeong', '사오정', '사실만 말합니다', 3]].map(([f, n, t, k]) => (
            <div className="card" key={f as string} style={{ display: 'flex', gap: 14, alignItems: 'center' }}><img src={`/img/${f}-face.png`} alt="" style={{ width: 72, height: 72, borderRadius: '50%' }} /><div><b>{n}</b><br /><span className={`num n${k}`} style={{ fontSize: 14, marginRight: 6 }}>{k}</span>{t}</div></div>))}
        </div>
        <p className="center gap" style={{ maxWidth: 640, margin: '18px auto 0' }}>틀린 말을 하는 사람은 없는데, 이상하게 말이 통하지 않습니다. 삼장법사는 답을 알려 주지 않고 묻기만 합니다.</p>
        <div className="chain gap"><span className="num n1 mid">1</span><span className="q">“왜?”</span>→<span className="num n2 mid">2</span><span className="q">“정말?”</span>→<span className="num n3 mid">3</span><span className="q">“그래서?”</span>→<span className="num n1 mid">1</span><span>다시</span></div>
        <div className="fix">{FIX.map(([n, a, b]) => <div key={n}><span className={`num n${n}`}>{n}</span><span><b>{a}</b> · {b}</span></div>)}</div>
      </section>
      <section className="sec">
        <h2>판을 고르세요</h2>
        <div className="grid g3">{EDITIONS.map((e) => e.ready ? (
          <Link key={e.id} href={`/${e.id}`} className="card edcard"><span className="tag">{e.who}</span><h3>{e.name}</h3><p style={{ maxWidth: '75%' }}>{e.line}</p><span className="go">카드 {e.cards}장 · 들어가기 →</span><img className="deco" src={`/img/${e.id === 'cho' ? 'ogong' : 'samjang'}.png`} alt="" /></Link>)
          : (<div key={e.id} className="card edcard soon"><span className="tag">{e.who}</span><h3>{e.name}</h3><p>{e.line}</p><span className="go">준비 중</span></div>))}</div>
      </section>
      <section className="sec">
        <h2>이곳에서 할 수 있는 일</h2>
        <div className="grid g2">
          <div className="card"><h3>카드 한 벌로 상에서</h3><p>판마다 상 차리는 법과 차례를 한 줄씩 짚어 줍니다. 전화기를 상 옆에 세워 두고, 시계와 함께 쓰십시오. 설명서를 들고 있지 않아도 됩니다.</p></div>
          <div className="card"><h3>화면으로 해 보기</h3><p>카드가 손에 없을 때, 혼자 다시 해 보고 싶을 때 씁니다. 워드댄싱카드를 가르고 늘어놓고, 번호카드를 내려놓으며 소리 내어 말합니다. 글로 쓰는 것은 없습니다.</p></div>
          <div className="card"><h3>더 하기</h3><p>상자에 든 카드를 다 해 보았다면 새 주제, 새 질문, 새 워드댄싱 세트를 더해 같은 놀이를 또 할 수 있습니다.</p></div>
          <div className="card"><h3>읽기 자료와 내 기록</h3><p>카드북을 장마다 나누어 실었습니다. 어느 판을 몇 번 했는지는 이 기기에만 남깁니다. 점수와 순위는 없습니다.</p></div>
        </div>
      </section>
    </div>
  </main>);
}
