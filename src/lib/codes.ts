// 카드 상자에 든 코드. 코드는 Vercel의 비밀 값에만 둡니다(저장소에 적지 않음).
// PASS_CODES: 쉼표로 나눈 상자 코드. 비어 있으면 모두에게 열려 있습니다.
const norm = (s: string) => s.trim().toUpperCase().replace(/\s+/g, '');
const list = (v?: string) => (v || '').split(',').map(norm).filter(Boolean);
export const isOpen = () => !process.env.PASS_CODES;
export function checkCode(code: string): { all?: boolean } | null {
  const c = norm(code); if (!c) return null;
  return list(process.env.PASS_CODES).includes(c) ? { all: true } : null;
}
