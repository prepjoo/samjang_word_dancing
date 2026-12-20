import cho from '../../content/cho.json';
import adult from '../../content/adult.json';
import readCho from '../../content/read-cho.json';
import readAdult from '../../content/read-adult.json';
import manCho from '../../content/manual-cho.json';
import manAdult from '../../content/manual-adult.json';
import extraCho from '../../content/extra-cho.json';
import extraAdult from '../../content/extra-adult.json';
import { EDITIONS, STEPS, type Step } from '../../content/editions';

export type Row = { h: string; t: string };
export type SetCard = { id: string; n: number; label: string; mark: string; text: string; why?: string };
export type CardSet = { name: string; question: string; note: string; cards: SetCard[]; extra?: boolean };
export type Q = { no: number; easy: string; deep: string; term?: string; teach?: string };
export type Topic = { no: number; lines: string[] };
export type Sift = { text: string; problem: string; check: string; ask: string };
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

export type ManItem = { k: 'step' | 'li' | 'p' | 'eg'; m?: string; t: string };
export type ManSec = { h: string; box: boolean; items: ManItem[] };
// 상자에 든 세트 뒤에, 같은 놀이를 더 하도록 지은 추가 세트(시험판)를 잇습니다.
const withExtra = (e: Ed, x: unknown) => ({ ...e, sets: [...e.sets, ...(x as CardSet[])] });
const DATA = { cho: withExtra(cho as unknown as Ed, extraCho), adult: withExtra(adult as unknown as Ed, extraAdult) };
const MAN = { cho: manCho as unknown as ManSec[], adult: manAdult as unknown as ManSec[] };
export const getManual = (id: EdKey) => MAN[id];
/** 놀이 설명서에서 제목이 이 말로 시작하는 덩이를 찾습니다. */
export const manSec = (id: EdKey, head: string) => MAN[id].find((s) => s.h.startsWith(head));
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
export const sigOf = (c: SetCard) => `${c.n}|${c.label}`;
