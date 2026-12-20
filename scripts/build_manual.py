# 놀이 설명서(설명서 네 장 가운데 앞의 두 장, 넷 쪽)를 화면용 자료로 옮깁니다.
# 쓰는 법: python3 scripts/build_manual.py <원본 폴더> content
# 원본 폴더에는 cho/manual.pdf, adult/manual.pdf 가 있어야 합니다. 글은 새로 짓지 않고 옮기기만 합니다.
import json, re, sys
import pymupdf as fitz

SRC, OUT = sys.argv[1], sys.argv[2]
MARK = re.compile(r'^([ㄱ-ㅎ])\n')


def blocks(page):
    out = []
    for b in page.get_text('dict')['blocks']:
        if 'lines' not in b:
            continue
        sp = [s for l in b['lines'] for s in l['spans'] if s['text'].strip()]
        if not sp:
            continue
        text = '\n'.join(''.join(s['text'] for s in l['spans']) for l in b['lines']).strip()
        x0, y0 = b['bbox'][0], b['bbox'][1]
        if y0 < 45 or (y0 > 780 and '놀이 설명서' in text):
            continue
        out.append({'x': x0, 'y': y0, 'size': max(s['size'] for s in sp), 't': text})
    return out


def order(bl):
    """두 칸으로 나뉜 곳은 왼쪽 칸을 먼저, 오른쪽 칸을 나중에 읽습니다."""
    heads = [b for b in bl if b['size'] >= 11.5]
    right = [h for h in heads if h['x'] >= 300 and len(h['t']) > 4 and not re.match(r'^\d+장$', h['t'])]
    if not right:
        return sorted(bl, key=lambda b: (round(b['y']), b['x']))
    ys = min(h['y'] for h in right)
    after = [h for h in heads if h['y'] > ys and 45 < h['x'] < 60]
    ye = min([h['y'] for h in after] + [10000])
    top = [b for b in bl if b['y'] < ys - 1]
    mid = [b for b in bl if ys - 1 <= b['y'] < ye - 1]
    bot = [b for b in bl if b['y'] >= ye - 1]
    k = lambda b: (round(b['y']), b['x'])
    return sorted(top, key=k) + sorted([b for b in mid if b['x'] < 300], key=k) + sorted([b for b in mid if b['x'] >= 300], key=k) + sorted(bot, key=k)


def clean(t):
    return re.sub(r'\s*\n\s*', ' ', t).strip()


def parse(ed):
    d = fitz.open(f'{SRC}/{ed}/manual.pdf')
    secs, cur = [], None
    for pn in range(4):
        bl = blocks(d[pn])
        if pn == 1:  # 자리 그림의 작은 글자는 옮기지 않습니다.
            bl = [b for b in bl if not (b['x'] > 330 and b['y'] < 245)]
        for b in order(bl):
            t = b['t']
            if b['size'] >= 20:
                continue
            if '→' in t:
                continue
            if b['size'] >= 11.5 and len(t) < 40 and not re.match(r'^\d+장$', t):
                cur = {'h': clean(t), 'box': 45 < b['x'] < 60, 'items': [], 'x': b['x']}
                secs.append(cur)
                continue
            if cur is None:
                continue
            m = MARK.match(t)
            last = cur['items'][-1] if cur['items'] else None
            if m:
                cur['items'].append({'k': 'step', 'm': m.group(1), 't': clean(t[2:]), 'x': b['x']})
            elif t.startswith('보기'):
                cur['items'].append({'k': 'eg', 't': clean(t[2:]), 'x': b['x']})
            elif t.startswith('·'):
                cur['items'].append({'k': 'li', 't': clean(t[1:]), 'x': b['x']})
            elif last and ((b['x'] > last['x'] + 5 and last['k'] in ('step', 'li', 'p', 'eg')) or (last['k'] in ('p', 'eg') and not re.search(r'[.?!"”)]$', last['t']) and last['t'] not in ('상 차리기', '차례'))):
                last['t'] += ' ' + clean(t)
            else:
                cur['items'].append({'k': 'p', 't': clean(t), 'x': b['x']})
    for s in secs:
        s.pop('x', None)
        for it in s['items']:
            it.pop('x', None)
    # 표 모양의 '상자에 든 것'과 '네 사람' 그림의 글은 화면이 자료에서 바로 그립니다.
    return [s for s in secs if s['h'] not in ('상자에 든 것',) and not s['h'].startswith('네 사람')]


for ed in ('cho', 'adult'):
    json.dump(parse(ed), open(f'{OUT}/manual-{ed}.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(ed, 'ok')
