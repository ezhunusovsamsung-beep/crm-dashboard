#!/usr/bin/env python3
"""План/факт продаж в единицах из Google-таблицы «Сводная НКБ» -> plan.json для вкладки «Мои показатели».
Запуск: python3 scripts/plan.py <сводная.xlsx>   (из корня репозитория)
В plan.json — ТОЛЬКО единицы. Суммы, бонусы и клиентов не добавлять: сайт открыт всем по ссылке.
Маржа отделов — в gm.json, каждая запись зашифрована открытым ключом отдела и директора (gmkeys.json), открывается кодом.
Расходы филиалов передаются через переменную GM_COSTS='{"Актобе": N, ...}', в репозиторий их не писать.
Факт МОП = сумма столбца «Факт» по строкам с его именем. Если не сходится с вкладкой «даш борд» — файл не меняется."""
import os, sys, json, re, base64, datetime
import openpyxl

TABS = {'Команда А': 'Команда А', 'Команда B': 'Команда В', 'Актобе': 'Актобе', 'Уральск': 'Уральск', 'Костанай': 'Костанай'}
# как МОП записан в таблице -> имя в дашборде
WHO = {
    'Команда А': {'захар': 'Захар Чипура', 'захар ч': 'Захар Чипура', 'илияс': 'Илияс Таскул', 'ильяс': 'Илияс Таскул', 'ильяс т': 'Илияс Таскул',
                  'айтбек': 'Айтбек Салыков', 'айибек с': 'Айтбек Салыков', 'айтбек с': 'Айтбек Салыков', 'анатолий': 'Анатолий Химаныч', 'жандос': 'Жандос Мийзамбаев'},
    'Команда В': {'денис': 'Денис Деревенских', 'денис д': 'Денис Деревенских', 'денис р': 'Денис Радченко', 'аян': 'Аян Амантай',
                  'ерсункар': 'Ерсұңкар Абай', 'ерсункар а': 'Ерсұңкар Абай', 'ертай': 'Ертай Мамбаев'},
    'Актобе': {'нурсултан': 'Нурсултан Молдахметов', 'евгений': 'Евгений Дудник', 'дамир': 'Дамир Кульжанов', 'алишер': 'Алишер Болатов'},
    'Уральск': {'адель': 'Адель Туркульбаев', 'данияр': 'Данияр Ихсанов', 'темирлан': 'Темирлан Мажитов', 'дияс': 'Дияс Залмуканов', 'тимур': 'Тимур Маратович Есенгарин'},
    'Костанай': {'сапабек': 'Сапабек Жапасов', 'филипп': 'Филипп Фефелов', 'филип': 'Филипп Фефелов', 'екатерина': 'Екатерина Алексеева', 'аблайхан': 'Аблайхан Молдагалиев'},
}
MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']


def norm(v):
    s = re.sub(r'\s+', ' ', str(v or '').strip().lower().rstrip('.')).strip()
    return s[:-2] if s.endswith(' у') else s   # «Адель У» — Уральск


def num(v):
    return v if isinstance(v, (int, float)) and not isinstance(v, bool) else 0


def clean(x):
    return int(x) if float(x).is_integer() else round(x, 2)


def seal(keys, who, data):
    from cryptography.hazmat.primitives import serialization, hashes
    from cryptography.hazmat.primitives.asymmetric import padding
    pub = serialization.load_der_public_key(base64.b64decode(keys[who]['pub']))
    pad = padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None)
    return base64.b64encode(pub.encrypt(json.dumps(data, separators=(',', ':')).encode(), pad)).decode()


def main(path):
    wb = openpyxl.load_workbook(path, data_only=True)
    d = wb['даш борд']
    # текущий месяц — самый верхний блок
    top = min(d.tables.values(), key=lambda t: openpyxl.utils.range_boundaries(t.ref)[1])
    _, r0, _, r1 = openpyxl.utils.range_boundaries(top.ref)
    month = top.name.strip().lower()
    if month not in MONTHS:
        sys.exit(f'Не понял месяц верхнего блока: {top.name}')
    dash = {str(d.cell(r, 1).value or '').strip(): (num(d.cell(r, 2).value), num(d.cell(r, 3).value)) for r in range(r0 + 1, r1 + 1)}
    teams, errors, gm = {}, [], {}
    costs = json.loads(os.environ.get('GM_COSTS', '{}'))
    for tab, team in TABS.items():
        w = wb[tab]
        who = WHO[team]
        mops = {}
        def put(name, k, v, where):
            full = who.get(norm(name))
            if not full:
                if v:
                    errors.append(f'{team}: неизвестный МОП «{name}» ({where})')
                return
            m = mops.setdefault(full, {'plan': 0, 'fact': 0})
            m[k] += v
        hdr = {c: norm(w.cell(1, c).value) for c in range(1, 27)}
        fc = next(c for c in range(1, 11) if hdr[c] == 'факт')
        pc = next(c for c in range(11, 27) if hdr[c] == 'план')
        end = next((r for r in range(2, w.max_row + 1) if any(norm(w.cell(r, c).value).startswith('бонус') for c in (1, 2, 3))), None)
        if not end:
            errors.append(f'{team}: не нашёл строку «бонусы»')
            continue
        for r in range(2, end):
            v = num(w.cell(r, fc).value)
            if v:
                put(w.cell(r, 3).value, 'fact', v, f'строка {r}')
        for r in range(2, 8):
            n = w.cell(r, pc - 1).value
            if n and not norm(n).startswith('общ'):
                put(n, 'plan', num(w.cell(r, pc).value), 'план')
        # маржа отдела = сумма столбца «Маржа» по строкам; сверяем с итогом в строке «План»
        gc = next(c for c in range(1, 14) if hdr[c] == 'маржа')
        g = sum(num(w.cell(r, gc).value) for r in range(2, end))
        total = num(w.cell(end, gc).value)
        if abs(g - total) > 1:
            errors.append(f'{team}: маржа по строкам не равна итогу на вкладке')
        if team == 'Актобе':   # как в «даш борде»: плюс 40% сервиса Актобе по курсу 450
            g += dash.get('Сервис Актобе', (0, 0))[1] * 0.4 / 450
        gm[team] = {'p': round(dash.get('GM ' + team, (0, 0))[0]), 'g': round(g), 'c': costs.get(team, 0)}
        plan, fact = dash.get(team, (None, None))
        s = sum(m['fact'] for m in mops.values()); p = sum(m['plan'] for m in mops.values())
        if s != fact:
            errors.append(f'{team}: факт по МОП {s}, в «даш борд» {fact}')
        if p != plan:
            print(f'Внимание, {team}: план по МОП {p}, в «даш борд» {plan}', file=sys.stderr)
        teams[team] = {'plan': clean(plan or 0), 'fact': clean(fact or 0),
                       'mops': {k: {a: clean(b) for a, b in v.items()} for k, v in mops.items()}}
    if errors:
        sys.exit('НЕ СОШЛОСЬ, plan.json не изменён:\n' + '\n'.join(errors))
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5)))
    out = {'month': month, 'monthNo': MONTHS.index(month) + 1, 'updated': now.strftime('%d.%m %H:%M'), 'teams': teams}
    json.dump(out, open('plan.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if set(costs) != {'Актобе', 'Уральск', 'Костанай'}:
        print('GM_COSTS не передан — gm.json не обновлён', file=sys.stderr)
    else:
        keys = json.load(open('gmkeys.json', encoding='utf-8'))['keys']
        json.dump({'month': month, 'updated': out['updated'], 'teams': {t: {'own': seal(keys, t, v), 'all': seal(keys, 'all', v)} for t, v in gm.items()}},
                  open('gm.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        if os.environ.get('GM_SHOW'):
            print(gm)
    print(month, {t: (v['plan'], v['fact']) for t, v in teams.items()}, 'всего', sum(v['fact'] for v in teams.values()), 'из', sum(v['plan'] for v in teams.values()))


if __name__ == '__main__':
    main(sys.argv[1])
