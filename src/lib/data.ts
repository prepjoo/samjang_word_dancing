import cho from '../../content/cho.json';
import adult from '../../content/adult.json';
import readCho from '../../content/read-cho.json';
import readAdult from '../../content/read-adult.json';
import { EDITIONS, STEPS, type Step } from '../../content/editions';

export type Row = { h: string; t: string };
export type SetCard = { id: string; n: number; label: string; mark: string; text: string; why?: string };
export type CardSet = { name: string; question: string; note: string; cards: SetCard[]; made?: string };
export type Q = { no: number; easy: string; deep: string; term?: string; teach?: string; made?: string };
export type Topic = { no: number; lines: string[]; made?: string };
export type Sift = { text: string; problem: string; check: string; ask: string; made?: string };
export type Form = { name: string; seq: { n: number; label: string }[]; rows: Row[] };
export type Ed = {
  roles: { name: string; tag: string; rows: Row[] }[];
  ask: { words: string[]; pic: string; lines: { q: string; to: string; t: string }[]; foot: string };
  balance: { title: string; dark: string; light: string; rows: Row[] }[];
  numbers: { n: number; label: string; rows: Row[] }[];
  proof?: { pic: string[]; rows: Row[] };
  topics: Topic[]; sets: CardSet[]; questions: Q[]; lotus: Q[]; forms: Form[]; sift?: Sift[];
  qfoot: string; lfoot: string;
};
export type Block = { k: string; t?: string; items?: string[]; rows?: string[][] };
export type Page = { slug: string; title: string; body: Block[] };

const DATA = { cho: cho as unknown as Ed, adult: adult as unknown as Ed };
const READ = { cho: readCho as unknown as Page[], adult: readAdult as unknown as Page[] };
export type EdKey = 'cho' | 'adult';
export const getEd = (id: EdKey) => DATA[id];
export const getPages = (id: EdKey) => READ[id];
export const getPage = (id: EdKey, slug: string) => READ[id].find((p) => p.slug === slug);
export const edMeta = (id: string) => EDITIONS.find((e) => e.id === id)!;
export const stepsOf = (id: EdKey) => STEPS[id];

/** 카드북 한 쪽에서 작은 제목 아래의 글만 꺼냅니다. */
export function section(page: Page | undefined, head: string): Block[] {
  if (!page) return [];
  const out: Block[] = []; let on = false;
  for (const b of page.body) {
    if (b.k === 'h2') { on = !!b.t?.startsWith(head); continue; }
    if (on) out.push(b);
  }
  return out;
}
/** 그 판을 상에서 할 때의 차례. 카드북의 '오늘 할 일'과 '카드 놓기'를 그대로 씁니다. */
export function tableGuide(id: EdKey, step: Step, head = '카드 놓기') {
  const page = getPage(id, step.page);
  const lines = section(page, head).filter((b) => b.k === 'p').map((b) => b.t || '');
  return {
    todo: section(page, '오늘 할 일').filter((b) => b.k === 'p').map((b) => b.t || ''),
    ready: lines.filter((l) => l.startsWith('준비.')).map((l) => l.replace(/^준비\.\s*/, '')),
    steps: lines.filter((l) => /^[ㄱ-ㅎ]\.\s/.test(l)).map((l) => l.replace(/^[ㄱ-ㅎ]\.\s*/, '')),
    notes: lines.filter((l) => !l.startsWith('준비.') && !/^[ㄱ-ㅎ]\.\s/.test(l)),
  };
}
export const sigOf = (c: SetCard) => `${c.n}|${c.label}`;
