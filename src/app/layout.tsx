import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: '삼장법사의 워드댄싱',
  description: '삼지작법으로 세 마디 말하기를 익히는 카드 놀이. 카드 한 벌과 함께 쓰는 차례 안내, 화면으로 하는 연습, 카드북 읽기 자료.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#1b2a52' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@600;700;900&display=swap" rel="stylesheet" />
      </head>
      <body>
        <header className="top">
          <Link href="/" className="brand"><img src="/img/lotus.jpg" alt="" /><span>삼장법사의 <b>워드댄싱</b></span></Link>
          <nav><Link href="/cho">초급판</Link><Link href="/adult">성인판</Link><Link href="/record">내 기록</Link></nav>
        </header>
        {children}
        <footer className="foot">
          <p>강호주 지음 · 삼지작법, 옛 불교 논리학에서 온 세 마디 말하기</p>
          <p>점수와 순위를 매기지 않습니다 · 기록은 이 기기에만 남습니다 · 카드 속 인물과 숫자는 이 놀이를 위해 지은 것입니다 · 시험판</p>
        </footer>
      </body>
    </html>
  );
}
