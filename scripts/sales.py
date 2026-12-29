#!/usr/bin/env python3
"""Проданная техника по отделам и МОП -> sales.json (раздел отдела маркетинга во вкладке «Мои показатели»).
Вызывается сам из scripts/plan.py после успешной сверки; отдельно: python3 scripts/sales.py <сводная.xlsx>
Обновляет ТОЛЬКО текущий месяц, прошлые месяцы в файле не трогает.
В sales.json — модель, МОП, признак БУ и ссылка на Битрикс. Клиентов, цены, маржу и комментарии не добавлять: сайт открыт всем."""
import sys, json, re, os, datetime
import openpyxl

FILE = 'sales.json'


def link(cell):
    u = (cell.hyperlink.target if cell.hyperlink and cell.hyperlink.target else '') or str(cell.value or '')
    m = re.search(r'/crm/(deal|contact|company|lead)/details/(\d+)', u)
    return [m[1][0] if m[1] != 'contact' else 'k', int(m[2])] if m else None


def update(path, month_no, facts, tabs, who, norm, num):
    """facts — {отдел: факт}; при расхождении файл не меняется."""
    wb = openpyxl.load_workbook(path, data_only=True)
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5)))
    year = now.year - 1 if month_no > now.month + 6 else now.year
    key = f'{year}-{month_no:02d}'
    rows, err = [], []
    for tab, team in tabs.items():
        w = wb[tab]
        hdr = {c: norm(w.cell(1, c).value) for c in range(1, 12)}
        fc = next(c for c in hdr if hdr[c] == 'факт')
        lc = next(c for c in hdr if hdr[c].startswith('ссылка'))
        bc = next(c for c in hdr if hdr[c] == 'бу')
        end = next(r for r in range(2, w.max_row + 1) if any(norm(w.cell(r, c).value).startswith('бонус') for c in (1, 2, 3)))
        s = 0
        for r in range(2, end):
            q = num(w.cell(r, fc).value)
            if not q:
                continue
            s += q
            row = {'t': team, 'm': who[team].get(norm(w.cell(r, 3).value), str(w.cell(r, 3).value).strip()),
                   'x': re.sub(r'\s+', ' ', str(w.cell(r, 2).value or '')).strip() or 'модель не указана', 'l': link(w.cell(r, lc))}
            if norm(w.cell(r, bc).value) == 'да':
                row['b'] = 1
            if q != 1:
                row['q'] = q
            rows.append(row)
        if s != facts[team]:
            err.append(f'{team}: продаж {s}, факт {facts[team]}')
    if err:
        print('sales.json не изменён, не сошлось: ' + '; '.join(err), file=sys.stderr)
        return False
    d = json.load(open(FILE, encoding='utf-8')) if os.path.exists(FILE) else {'months': {}}
    old = d['months'].get(key, {}).get('rows', [])
    # таблицу очистили под новый месяц, а название ещё старое — не затираем итог месяца
    if len(old) >= 5 and len(rows) < len(old) / 2:
        print(f'sales.json не изменён: за {key} было {len(old)} продаж, стало {len(rows)}', file=sys.stderr)
        return False
    d['months'][key] = {'rows': rows}
    d['updated'] = now.strftime('%d.%m %H:%M')
    save(d)
    print('sales.json', key, 'строк', len(rows), 'без ссылки', sum(not r['l'] for r in rows))
    return True


def save(d):
    M = d['months']
    s = ',\n'.join(f'  {json.dumps(k)}: ' + '{' + (f'"tot": {json.dumps(M[k]["tot"], ensure_ascii=False)}, ' if M[k].get('tot') else '')
                   + '"rows": [\n' + ',\n'.join('   ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in M[k]['rows']) + '\n  ]}' for k in sorted(M))
    s = '{\n "updated": ' + json.dumps(d['updated']) + ',\n "months": {\n' + s + '\n }\n}\n'
    json.loads(s)
    open(FILE, 'w', encoding='utf-8').write(s)


if __name__ == '__main__':
    os.execvp('python3', ['python3', os.path.join(os.path.dirname(__file__), 'plan.py'), sys.argv[1]])
