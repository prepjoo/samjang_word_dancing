# 카드 자료와 카드북 글을 앱이 읽는 자료 파일로 바꿉니다.
# 쓰는 법: python3 scripts/build_content.py <원본 폴더> content
# 원본 폴더에는 cho/cards.json, cho/book.txt, adult/cards.json, adult/book.txt 가 있어야 합니다.
# 카드 문장은 여기서 새로 짓지 않습니다. 원본을 옮기기만 합니다.
import json, re, sys

SRC, OUT = sys.argv[1], sys.argv[2]
J = lambda ls: ' '.join(t for _, t in ls).replace('\xa0', ' ').strip()
T = lambda s: s.replace('\xa0', ' ').strip()


def blocks(lines, body):
    """글자 크기로 제목 줄과 본문 줄을 가릅니다."""
    out = []
    for s, t in lines:
        t = T(t)
        kind = 'big' if s >= body + 2.5 else 'h' if (s > body + 0.3 or (s < body - 0.3 and len(t) <= 12)) else 'p' if abs(s - body) <= 0.3 else 'foot'
        if out and out[-1]['k'] == 'foot' and s < body - 0.3:
            kind = 'foot'
        if out and out[-1]['k'] == kind and kind in ('p', 'foot'):
            out[-1]['t'] += ' ' + t
        else:
            out.append({'k': kind, 't': t})
    return out


def body_size(lines):
    w = {}
    for s, t in lines:
        w[round(s, 1)] = w.get(round(s, 1), 0) + len(t)
    return max(w, key=w.get)


def pairs(bl):
    """제목-본문 짝으로 묶습니다."""
    out, cur = [], None
    for b in bl:
        if b['k'] == 'h':
            cur = {'h': b['t'], 't': ''}
            out.append(cur)
        elif b['k'] == 'p' and cur is not None:
            cur['t'] = (cur['t'] + ' ' + b['t']).strip()
        elif b['k'] == 'foot':
            out.append({'h': '', 't': b['t']})
    return out


def build(ed):
    C = json.load(open(f'{SRC}/{ed}/cards.json'))
    D = {'roles': [], 'numbers': [], 'balance': [], 'topics': [], 'sets': [], 'questions': [], 'lotus': [], 'forms': []}
    sets = {}
    for c in C:
        pic, txt, rot = c['pic'], c['txt'], c['rot']
        name = T(pic[0][1])
        if name == '역할카드':
            rest = txt[2:]
            D['roles'].append({'name': T(pic[1][1]), 'tag': T(pic[2][1]), 'rows': pairs(blocks(rest, body_size(rest)))})
        elif name == '삼장법사 질문카드':
            words = [T(t) for _, t in pic[1:-1]]
            lines, i = [], 2
            while i < len(txt) and '→' in txt[i][1]:
                q, to = [x.strip() for x in T(txt[i][1]).split('→')]
                lines.append({'q': q, 'to': to, 't': T(txt[i + 1][1])})
                i += 2
            D['ask'] = {'words': words, 'pic': T(pic[-1][1]), 'lines': lines, 'foot': J(txt[i:])}
        elif name == '균형체크카드':
            rest = txt[2:]
            title = T(txt[1][1])
            two = title.split('과 ')
            dark = [x for x in two if x in ('생각', '손실')][0]
            light = [x for x in two if x != dark][0]
            D['balance'].append({'title': title, 'dark': dark, 'light': light, 'rows': pairs(blocks(rest, body_size(rest)))})
        elif name == '번호카드':
            rest = txt[3:]
            D['numbers'].append({'n': int(T(pic[1][1])), 'label': T(pic[2][1]), 'rows': pairs(blocks(rest, body_size(rest)))})
        elif name == '증명점검카드':
            rest = txt[1:]
            D['proof'] = {'pic': [T(t) for _, t in pic[1:]], 'rows': pairs(blocks(rest, body_size(rest)))}
        elif name == '주제카드':
            for side in (txt, rot):
                D['topics'].append({'no': int(T(side[1][1]).split('-')[1]), 'lines': [T(t) for _, t in side[2:]]})
        elif name.startswith('워드댄싱카드'):
            sid = name.split(' ', 1)[1]
            mx = max(s for s, _ in txt)
            sent = J([x for x in txt if x[0] == mx])
            head = [x for x in txt[1:] if x[0] != mx]
            q = J([x for x in head if not T(x[1]).startswith('(') and not T(x[1]).endswith(')')])
            note = J([x for x in head if T(x[1]).startswith('(') or T(x[1]).endswith(')')])
            st = sets.setdefault(sid, {'name': sid, 'question': q, 'note': note, 'cards': []})
            num = T(pic[1][1])
            if num == '함정':
                st['cards'].append({'n': 0, 'label': '함정', 'mark': '', 'text': sent, 'why': J(pic[2:])})
            else:
                lab = T(pic[2][1]).split(' ')
                mark = lab[-1] if lab[-1] in '●▲■' else ''
                st['cards'].append({'n': int(num), 'label': ' '.join(lab[:-1]) if mark else ' '.join(lab), 'mark': mark, 'text': sent})
        elif name in ('질문카드', '연꽃카드'):
            def side(ls):
                ls = [x for x in ls[1:] if not T(x[1]).startswith('□')]
                return int(T(ls[0][1]).split('-')[1]), ls[1:]
            no, e = side(txt)
            _, d = side(rot)
            if name == '질문카드':
                D['questions'].append({'no': no, 'easy': J(e), 'deep': J(d)})
                D['qfoot'] = J(pic[1:-1]) if T(pic[-1][1]) == '질문카드' else J(pic[2:])
            else:
                D['lotus'].append({'no': no, 'easy': J(e), 'term': J([x for x in d if x[0] >= 11]), 'teach': J([x for x in d if 8 <= x[0] < 11]), 'deep': J([x for x in d if x[0] < 8])})
                D['lfoot'] = J(pic[2:])
        elif name == '짜임카드':
            seq, items = [], [T(t) for _, t in pic[2:]]
            # 그림 면은 '번호, 칸 말'이 차례로 놓이고 끝의 둘은 '칸 말, 번호'로 놓여 있습니다.
            flat = items[:6] + [items[7], items[6]]
            for i in range(0, 8, 2):
                seq.append({'n': int(flat[i]), 'label': flat[i + 1]})
            rest = txt[2:]
            D['forms'].append({'name': T(pic[1][1]), 'seq': seq, 'rows': pairs(blocks(rest, body_size(rest)))})
    D['topics'].sort(key=lambda t: t['no'])
    D['questions'].sort(key=lambda t: t['no'])
    D['lotus'].sort(key=lambda t: t['no'])
    for i, (sid, st) in enumerate(sets.items()):
        for k, cd in enumerate(st['cards']):
            cd['id'] = f'{ed}-{i}-{k}'
        D['sets'].append(st)
    return D


def book(ed):
    """카드북을 큰 제목마다 한 쪽으로 자릅니다."""
    pages, cur, sec = [], None, None
    lines = open(f'{SRC}/{ed}/book.txt', encoding='utf8').read().split('\n')
    i = 0
    title = ''
    while i < len(lines):
        ln = lines[i].rstrip()
        i += 1
        if not ln:
            continue
        if ln.startswith('# '):
            cur = {'title': ln[2:].strip(), 'body': []}
            pages.append(cur)
            continue
        if cur is None:
            title += ln + '\n'
            continue
        if ln.startswith('## '):
            cur['body'].append({'k': 'h2', 't': ln[3:].strip()})
        elif ln.startswith('### '):
            cur['body'].append({'k': 'h3', 't': ln[4:].strip()})
        elif ln == '[[표]]':
            rows = []
            while lines[i].rstrip() != '[[/표]]':
                if lines[i].strip():
                    rows.append([c.strip() for c in lines[i].rstrip().split(' | ')])
                i += 1
            i += 1
            if len(rows) == 1 and len(rows[0]) == 1:
                cell = rows[0][0]
                if ' / ' in cell:
                    parts = cell.split(' / ')
                    cur['body'].append({'k': 'box', 't': parts[0], 'items': parts[1:]})
                else:
                    cur['body'].append({'k': 'cap', 't': cell})
            else:
                cur['body'].append({'k': 'table', 'rows': rows})
        elif ln.startswith('<List Paragraph>'):
            t = ln.split('>', 1)[1].strip()
            if cur['body'] and cur['body'][-1]['k'] == 'ul':
                cur['body'][-1]['items'].append(t)
            else:
                cur['body'].append({'k': 'ul', 'items': [t]})
        elif re.match(r'^<[^>]+>', ln):
            cur['body'].append({'k': 'p', 't': ln.split('>', 1)[1].strip()})
        else:
            cur['body'].append({'k': 'p', 't': ln})
    for n, p in enumerate(pages):
        p['slug'] = f'p{n + 1:02d}'
    return pages


for ed in ('cho', 'adult'):
    data, pages = build(ed), book(ed)
    for p in pages:  # 성인판 넷째 판의 여덟 보기는 카드가 아니라 카드북에 있습니다.
        for b in p['body']:
            if b['k'] == 'table' and b['rows'] and b['rows'][0][0] == '보기' and len(b['rows'][0]) == 4:
                data['sift'] = [{'text': re.sub(r'^[ㄱ-ㅎ]\. ', '', r[0]), 'problem': r[1], 'check': r[2], 'ask': r[3]} for r in b['rows'][1:]]
    json.dump(data, open(f'{OUT}/{ed}.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    json.dump(pages, open(f'{OUT}/read-{ed}.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print(ed, 'ok')
