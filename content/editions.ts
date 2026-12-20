// 판의 목록과 판마다의 놀이 차례. 새 판(중급판)을 더할 때는 여기에 한 줄과 자료 파일 한 벌을 더합니다.
// 판 이름, 놀이 이름, 시간은 카드북 '놀이 시간과 차례' 표를 그대로 옮긴 것입니다.
export type EdId = 'cho' | 'mid' | 'adult';
export type StepKind = 'open' | 'stubborn' | 'dance' | 'speak' | 'omit' | 'sift' | 'five';
export type Step = { id: string; kind: StepKind; no: string; name: string; page: string; img: string; mins: [string, string]; free?: boolean; sub?: { kind: StepKind; name: string; section: string } };

export const EDITIONS: { id: EdId; name: string; who: string; cards: number; ready: boolean; polite: boolean; line: string }[] = [
  { id: 'cho', name: '초급판', who: '가족 · 초등 3학년부터 어른까지', cards: 61, ready: true, polite: false, line: '둘에서 넷이 한 상에 앉아, 세 마디로 말하는 법을 놀이로 익혀요.' },
  { id: 'mid', name: '중급판', who: '청소년', cards: 0, ready: false, polite: true, line: '청소년을 위한 판은 준비하고 있습니다.' },
  { id: 'adult', name: '성인판', who: '대학생과 어른', cards: 63, ready: true, polite: true, line: '프렙, 아하, 크립 세 짜임으로 말하고, 증명처럼 보이는 말을 걸러냅니다.' },
];

export const STEPS: Record<'cho' | 'adult', Step[]> = {
  cho: [
    { id: 'open', kind: 'open', no: '여는 이야기', name: '강가에 닿은 네 사람', page: 'p04', img: 's5', mins: ['5분', '10분'], free: true },
    { id: 's1', kind: 'stubborn', no: '첫째 판', name: '고집 말하기', page: 'p05', img: 's1', mins: ['15분', '20분'], free: true },
    { id: 's2', kind: 'dance', no: '둘째 판', name: '워드댄싱', page: 'p06', img: 's2', mins: ['15분', '20분'], free: true },
    { id: 's3', kind: 'speak', no: '셋째 판', name: '내려놓으며 말하기', page: 'p07', img: 's3', mins: ['20분', '30분'] },
    { id: 's4', kind: 'omit', no: '넷째 판', name: '하나 빼고 말하기', page: 'p08', img: 's4', mins: ['없음', '20분'] },
    { id: 'end', kind: 'five', no: '맺음', name: '30초 하이파이브', page: 'p09', img: 's5', mins: ['5분', '10분'] },
  ],
  adult: [
    { id: 'open', kind: 'open', no: '여는 이야기', name: '강가에 닿은 네 사람', page: 'p04', img: 's5', mins: ['5분', '10분'], free: true },
    { id: 's1', kind: 'stubborn', no: '첫째 판', name: '고집 말하기', page: 'p05', img: 's1', mins: ['10분', '15분'], free: true },
    { id: 's2', kind: 'dance', no: '둘째 판', name: '워드댄싱, 세 짜임', page: 'p06', img: 's2', mins: ['20분', '25분'], free: true },
    { id: 's3', kind: 'speak', no: '셋째 판', name: '짜임 골라 말하기', page: 'p07', img: 's3', mins: ['20분', '30분'], sub: { kind: 'omit', name: '하나 빼고 말하기', section: '두 시간 판의 마지막 한 바퀴' } },
    { id: 's4', kind: 'sift', no: '넷째 판', name: '걸러내기', page: 'p08', img: 's4a', mins: ['없음', '20분'] },
    { id: 'end', kind: 'five', no: '맺음', name: '30초 하이파이브', page: 'p09', img: 's5', mins: ['5분', '10분'] },
  ],
};
export const isEd = (s: string): s is 'cho' | 'adult' => s === 'cho' || s === 'adult';
