import { NextResponse } from 'next/server';
import { AiError, callClaude } from '../../../lib/claude';
import { checkCode, isOpen } from '../../../lib/codes';
import { TEMPLATES, type FormId, type Kind } from '../../../lib/make';
import { askFor, systemFor } from '../../../lib/prompt';

export const dynamic = 'force-dynamic';
const KINDS = ['topic', 'question', 'set', 'sift'];
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { kind?: string; ed?: string; form?: string; hint?: string; code?: string };
  if (!isOpen() && !checkCode(b.code || '')) return NextResponse.json({ error: '상자 코드가 있어야 쓸 수 있습니다.' }, { status: 403 });
  if (!KINDS.includes(b.kind || '') || (b.ed !== 'cho' && b.ed !== 'adult')) return NextResponse.json({ error: '무엇을 만들지 알 수 없습니다.' }, { status: 400 });
  const form = (b.form && b.form in TEMPLATES ? b.form : 'base') as FormId;
  try {
    const text = await callClaude({ system: systemFor(b.ed), maxTokens: 1200, messages: [{ role: 'user', content: askFor(b.kind as Kind, b.ed, form, String(b.hint || '')) }] });
    return NextResponse.json({ text });
  } catch (e) {
    const err = e as AiError; return NextResponse.json({ error: err.message || 'AI가 답하지 못했습니다.' }, { status: err.status || 500 });
  }
}
