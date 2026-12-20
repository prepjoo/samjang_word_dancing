// '더 하기'로 받은 글을 카드로 바꿉니다. AI에게 받은 글도, 붙여 넣은 글도 같은 꼴이어야 합니다.
import type { CardSet, Q, Sift, Topic } from './data';
export type Kind = 'topic' | 'question' | 'set' | 'sift';
export type FormId = 'base' | '프렙' | '아하' | '크립';
type Slot = { n: number; label: string; mark: string };
const S = (n: number, label: string, mark = ''): Slot => ({ n, label, mark });
export const TEMPLATES: Record<FormId, { slots: Slot[]; traps: number }> = {
  base: { slots: [S(1, '주장'), S(2, '근거', '●'), S(3, '증명', '●'), S(3, '증명', '●'), S(2, '근거', '▲'), S(3, '증명', '▲'), S(3, '증명', '▲'), S(1, '다시 주장')], traps: 2 },
  프렙: { slots: [S(1, '주장'), S(2, '근거', '●'), S(3, '증명', '●'), S(3, '증명', '●'), S(2, '근거', '▲'), S(3, '증명', '▲'), S(3, '증명', '▲'), S(1, '다시 주장')], traps: 1 },
  아하: { slots: [S(1, '행동'), S(2, '이유', '●'), S(2, '방법', '●'), S(2, '이유', '▲'), S(2, '방법', '▲'), S(2, '이유', '■'), S(2, '방법', '■'), S(1, '다시 행동')], traps: 1 },
  크립: { slots: [S(3, '문제 상황'), S(3, '문제 상황'), S(3, '문제 상황'), S(2, '손실'), S(2, '손실'), S(1, '아이디어'), S(2, '이익'), S(2, '이익')], traps: 1 },
};
export const CHECKS = ['정확한가', '구체적인가', '대표적인가', '믿을 수 있는 출처인가'];
export const slotLine = (s: Slot) => `${s.n} ${s.label}${s.mark ? ' ' + s.mark : ''}`;
const clean = (s: string) => s.replace(/^[\s\-*·•\d.)]+(?=[^\d])/, '').replace(/\*\*/g, '').trim();
const cut = (s: string, n = 220) => s.trim().replace(/^["“]|["”]$/g, '').slice(0, n);

export function parseMade(kind: Kind, text: string, form: FormId = 'base'): { topics?: Topic[]; questions?: Q[]; set?: CardSet; sift?: Sift[] } {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const stamp = new Date().toISOString();
  if (kind === 'topic') {
    const topics = lines.map(clean).filter((l) => l.length >= 6 && l.length <= 80 && /[?？]$/.test(l)).slice(0, 12)
      .map((l, i) => ({ no: i + 1, lines: l.includes(',') ? [l.slice(0, l.indexOf(',') + 1), l.slice(l.indexOf(',') + 1).trim()] : [l], made: stamp }));
    if (!topics.length) throw new Error('물음표로 끝나는 주제를 한 줄에 하나씩 적어 주세요.');
    return { topics };
  }
  if (kind === 'question') {
    const questions: Q[] = [];
    for (const l of lines) {
      const m = l.match(/쉬운\s*질문\s*[:：]\s*(.+?)\s*\|\s*깊은\s*질문\s*[:：]\s*(.+)$/);
      if (m) questions.push({ no: questions.length + 1, easy: cut(m[1]), deep: cut(m[2]), made: stamp });
    }
    if (!questions.length) throw new Error("'쉬운 질문: … | 깊은 질문: …' 꼴의 줄을 찾지 못했습니다.");
    return { questions: questions.slice(0, 12) };
  }
  if (kind === 'sift') {
    const sift: Sift[] = [];
    for (const l of lines) {
      const m = l.match(/보기\s*[:：]\s*(.+?)\s*\|\s*문제\s*[:：]\s*(.+?)\s*\|\s*점검\s*[:：]\s*(.+?)\s*\|\s*물음\s*[:：]\s*(.+)$/);
      if (m && CHECKS.includes(m[3].trim())) sift.push({ text: cut(m[1], 300), problem: cut(m[2]), check: m[3].trim(), ask: cut(m[4]), made: stamp });
    }
    if (!sift.length) throw new Error("'보기: … | 문제: … | 점검: … | 물음: …' 꼴의 줄을 찾지 못했습니다.");
    return { sift: sift.slice(0, 8) };
  }
  const tpl = TEMPLATES[form]; let question = ''; const got: { n: number; label: string; mark: string; text: string }[] = []; const traps: { text: string; why: string }[] = [];
  for (const raw of lines) {
    const l = raw.replace(/\*\*/g, '').replace(/^[-*·•]\s*/, '');
    let m = l.match(/^질문\s*[:：]\s*(.+)$/); if (m) { question = cut(m[1]); continue; }
    m = l.match(/^함정\s*[:：]\s*(.+?)\s*\|\s*(.+)$/); if (m) { traps.push({ text: cut(m[1]), why: cut(m[2].replace(/^까닭\s*[:：]\s*/, '')) }); continue; }
    m = l.match(/^([123])\s*([^:：●▲■]+?)\s*([●▲■])?\s*[:：]\s*(.+)$/); if (m) got.push({ n: +m[1], label: m[2].trim(), mark: m[3] || '', text: cut(m[4]) });
  }
  if (!question) throw new Error("'질문:'으로 시작하는 줄이 없습니다.");
  if (got.length !== tpl.slots.length || got.some((g, i) => slotLine(g) !== slotLine(tpl.slots[i]))) throw new Error(`문장 ${tpl.slots.length}줄이 정해진 차례(${tpl.slots.map(slotLine).join(', ')})와 다릅니다.`);
  if (traps.length < tpl.traps) throw new Error(`'함정: 문장 | 까닭' 줄이 ${tpl.traps}개 있어야 합니다.`);
  const id = 'm' + Date.now().toString(36);
  const cards = [...got.map((g, i) => ({ id: `${id}-${i}`, ...g })), ...traps.slice(0, tpl.traps).map((t, i) => ({ id: `${id}-t${i}`, n: 0, label: '함정', mark: '', text: t.text, why: t.why }))];
  return { set: { name: form === 'base' ? '더 만든 세트' : `더 만든 ${form}`, question, note: '', cards, made: stamp } };
}
