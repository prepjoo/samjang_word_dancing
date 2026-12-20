import Link from 'next/link';
import { EDITIONS } from '../../content/editions';

const FIX = [[1, '주장', '내가 하고 싶은 말 한 문장'], [2, '근거', '그렇게 생각한 까닭'], [3, '증명', '누구나 확인할 수 있는 것. 사실, 사례, 믿을 수 있는 자료, 전문가의 의견']] as const;
export default function Home() {
  return (<main>
    <section className="hero">
      <span className="tag">삼지작법으로 세 마디 말하기를 익히는 카드 놀이</span>
      <h1>삼장법사의 워드댄싱</h1>
      <p className="lead">둘에서 넷이 한 상에 앉아, 카드를 섞고, 가르고, 내려놓으며 말로만 하는 놀이입니다. 상자 속 카드와 함께 쓰고, 카드가 없을 때는 화면에서 해 봅니다.</p>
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
        <div className="grid g3">
          <div className="card"><h3>놀이 순서 보기</h3><p>판마다 할 일을 한 줄씩 짚어 주고, 시계를 켜 줍니다. 전화기를 상 옆에 세워 두고 따라 하십시오.</p></div>
          <div className="card"><h3>화면에서 해 보기</h3><p>화면의 탁자에서 카드를 섞고, 뽑고, 끌어다 놓습니다. 말은 소리 내어 합니다.</p></div>
          <div className="card"><h3>새 세트</h3><p>상자 속 세트를 다 해 보았다면, 판마다 새 세트 셋으로 같은 놀이를 또 합니다.</p></div>
        </div>
        <p className="center gap"><Link href="/cho/read">읽기 자료</Link> · <Link href="/record">내 기록</Link></p>
      </section>
    </div>
  </main>);
}
