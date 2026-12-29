#!/usr/bin/env python3
"""KPI из отчёта Power BI (4-я вкладка, таблица) -> kpi.json для вкладки «Мои показатели».
Запуск: python3 scripts/kpi.py <таблица.txt> "18.12 11:56"
Строка таблицы: регион ; менеджер ; План Ед ; Факт Ед ; План Кт ; Факт Кт ; План Зв ; Факт Зв ; План Вд ; Факт Вд
Берутся категория (Кт), звонки (Зв) и выезды (Вд). Единицы берём из «Сводной НКБ» (plan.json), она свежее."""
import sys, json, re
TEAMS = {'Б/У Команда А': 'Команда А', 'Б/У Команда В': 'Команда В', 'Актобе': 'Актобе', 'Уральск': 'Уральск', 'Костанай': 'Костанай'}
COL = {'cat': 4, 'calls': 6, 'visits': 8}
tr = str.maketrans('қңғүұөәіһё', 'кнгууоаихе')
norm = lambda s: s.lower().translate(tr).split()
html = open('index.html', encoding='utf-8').read()
a = re.search(r'var MOP_DATA\s*=', html).start()
mops = re.findall(r'"team":"([^"]*)","name":"([^"]*)"', html[a:html.index('];', a)])


def find(team, short):
    x = norm(short)
    r = [n for t, n in mops if t == team and norm(n)[-1] == x[0] and norm(n)[0][0] == x[1][0]]
    return r[0] if len(r) == 1 else None


n = lambda s: int(s) if s.strip() else 0
out, tot, err = {}, {}, []
for line in open(sys.argv[1], encoding='utf-8'):
    c = [x.strip() for x in line.rstrip('\n').split(';')]
    if len(c) != 10 or c[0] not in TEAMS:
        continue
    t = TEAMS[c[0]]
    v = {k: [n(c[i + 1]), n(c[i])] for k, i in COL.items()}   # [факт, план]
    if c[1] == 'Всего':
        tot[t] = v
        continue
    full = find(t, c[1])
    if full:
        out.setdefault(t, {})[full] = v
    else:
        err.append(f'{t}: не нашёл в дашборде «{c[1]}»')
for t in TEAMS.values():
    if t not in tot:
        err.append(f'{t}: нет строки «Всего»')
        continue
    for k in COL:
        for i in (0, 1):
            s = sum(m[k][i] for m in out[t].values())
            if s != tot[t][k][i]:
                err.append(f'{t} {k}: сумма {s}, в BI {tot[t][k][i]}')
if err:
    sys.exit('НЕ СОШЛОСЬ, kpi.json не изменён:\n' + '\n'.join(err))
json.dump({'updated': sys.argv[2], 'teams': {t: {'total': tot[t], 'mops': out[t]} for t in tot}}, open('kpi.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('МОП', sum(len(x) for x in out.values()), tot)
