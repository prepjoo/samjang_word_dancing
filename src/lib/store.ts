// 기기에만 남기는 기록. 가입이 없으므로 서버에는 아무것도 저장하지 않습니다.
import type { CardSet, Q, Sift, Topic } from './data';
const K = { pass: 'swd:pass', log: 'swd:log', done: 'swd:done', more: 'swd:more', opt: 'swd:opt' };
function get<T>(k: string, d: T): T { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } }
function set(k: string, v: unknown) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장이 막힌 기기 */ } }

export type Pass = { all?: boolean; open?: boolean; code?: string };
export const loadPass = () => get<Pass>(K.pass, {});
export const savePass = (p: Pass) => set(K.pass, p);
export const hasPass = (p: Pass) => !!(p.open || p.all);

export type Log = { at: string; ed: string; step: string; what: string };
export const loadLog = () => get<Log[]>(K.log, []);
/** 마친 일을 적습니다. 점수가 아니라 '무엇을 했는지'만 남깁니다. */
export function addLog(ed: string, step: string, what: string) {
  const l = loadLog(); l.unshift({ at: new Date().toISOString(), ed, step, what }); set(K.log, l.slice(0, 500));
  const d = loadDone(); const k = `${ed}:${step}`; const cur = d[k] || { first: new Date().toISOString(), n: 0, last: '' };
  d[k] = { first: cur.first, n: cur.n + 1, last: new Date().toISOString() }; set(K.done, d);
}
export type Done = Record<string, { first: string; n: number; last: string }>;
export const loadDone = () => get<Done>(K.done, {});

// 더 만든 연습 거리(주제, 질문, 세트, 걸러낼 말). 판마다 따로 둡니다.
export type More = { topics: Topic[]; questions: Q[]; sets: CardSet[]; sift: Sift[] };
const empty = (): More => ({ topics: [], questions: [], sets: [], sift: [] });
export const loadMore = (ed: string) => ({ ...empty(), ...get<Record<string, More>>(K.more, {})[ed] });
export function saveMore(ed: string, m: More) { const all = get<Record<string, More>>(K.more, {}); all[ed] = m; set(K.more, all); }

export type Opt = { lotus?: boolean };
export const loadOpt = () => get<Opt>(K.opt, {});
export const saveOpt = (o: Opt) => set(K.opt, o);

export function exportAll() { return JSON.stringify({ app: 'samjang-word-dancing', at: new Date().toISOString(), log: loadLog(), done: loadDone(), more: get(K.more, {}), opt: loadOpt() }, null, 1); }
export function importAll(text: string) {
  const o = JSON.parse(text) as { app?: string; log?: Log[]; done?: Done; more?: Record<string, More>; opt?: Opt };
  if (o.app !== 'samjang-word-dancing') throw new Error('이 앱에서 내보낸 파일이 아닙니다.');
  if (o.log) set(K.log, o.log); if (o.done) set(K.done, o.done); if (o.more) set(K.more, o.more); if (o.opt) set(K.opt, o.opt);
}
export function clearAll() { try { [K.log, K.done, K.more, K.opt].forEach((k) => localStorage.removeItem(k)); } catch { /* */ } }
export const day = (iso: string) => { const d = new Date(iso); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };
