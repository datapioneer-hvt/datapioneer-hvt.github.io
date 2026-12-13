#!/usr/bin/env python3
"""Make content/data/census2011_states.json from the Census 2011 Primary Census Abstract.

Input: pca-full.csv (district rows: Total / Rural / Urban), compiled from censusindia.gov.in
       by github.com/pigshell/india-census-2011.
Usage: python3 _build/tools/make_census_states.py /path/to/pca-full.csv

2011 districts are regrouped into today's 36 states and union territories:
  Telangana = 10 districts of undivided Andhra Pradesh; Ladakh = Leh + Kargil;
  Dadra and Nagar Haveli and Daman and Diu = the two former UTs combined.
"""
import csv, json, re, sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "content" / "data" / "census2011_states.json"
CODE = {'01': 'Jammu & Kashmir', '02': 'Himachal Pradesh', '03': 'Punjab', '04': 'Chandigarh', '05': 'Uttarakhand',
        '06': 'Haryana', '07': 'Delhi', '08': 'Rajasthan', '09': 'Uttar Pradesh', '10': 'Bihar', '11': 'Sikkim',
        '12': 'Arunachal Pradesh', '13': 'Nagaland', '14': 'Manipur', '15': 'Mizoram', '16': 'Tripura',
        '17': 'Meghalaya', '18': 'Assam', '19': 'West Bengal', '20': 'Jharkhand', '21': 'Odisha',
        '22': 'Chhattisgarh', '23': 'Madhya Pradesh', '24': 'Gujarat',
        '25': 'Dadra and Nagar Haveli and Daman and Diu', '26': 'Dadra and Nagar Haveli and Daman and Diu',
        '27': 'Maharashtra', '28': 'Andhra Pradesh', '29': 'Karnataka', '30': 'Goa', '31': 'Lakshadweep',
        '32': 'Kerala', '33': 'Tamil Nadu', '34': 'Puducherry', '35': 'Andaman & Nicobar'}
UT = {'Chandigarh', 'Delhi', 'Dadra and Nagar Haveli and Daman and Diu', 'Lakshadweep', 'Puducherry',
      'Andaman & Nicobar', 'Jammu & Kashmir', 'Ladakh'}
TELANGANA = {'Adilabad', 'Nizamabad', 'Karimnagar', 'Medak', 'Hyderabad', 'Rangareddy', 'Mahbubnagar',
             'Nalgonda', 'Warangal', 'Khammam'}
LADAKH = {'Leh(Ladakh)', 'Kargil'}
NOTES = {
    'Telangana': 'Part of Andhra Pradesh in 2011. Figures are for the 10 districts that formed Telangana in 2014.',
    'Andhra Pradesh': 'Figures are for the 13 districts that remain in Andhra Pradesh after Telangana was formed in 2014.',
    'Ladakh': 'Part of Jammu & Kashmir state in 2011. Figures are for Leh and Kargil districts.',
    'Jammu & Kashmir': 'Figures leave out Leh and Kargil districts, which now form Ladakh.',
    'Dadra and Nagar Haveli and Daman and Diu': 'Two separate union territories in 2011, merged in 2020. Figures are combined.',
}
F = ['TOT_P', 'TOT_M', 'TOT_F', 'P_06', 'M_06', 'F_06', 'P_SC', 'P_ST', 'P_LIT', 'TOT_WORK_P', 'No_HH']


def clean(name, state):
    n = re.sub(r'\s+', ' ', name).strip().replace(' - ', '-')
    n = n.replace('Leh(Ladakh)', 'Leh')
    if state == 'Delhi':
        n += ' Delhi'
    return n


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace('&', 'and')).strip('-')


def unit(r):
    s, n = CODE[r['State']], r['Name'].strip()
    if s == 'Andhra Pradesh' and n in TELANGANA:
        return 'Telangana'
    if s == 'Jammu & Kashmir' and n in LADAKH:
        return 'Ladakh'
    return s


def num(v):
    return float(v) if v not in ('', None) else 0.0


def figures(a, P):
    return {'sex_ratio': round(1000 * a['TOT_F'] / a['TOT_M']), 'child_sex_ratio': round(1000 * a['F_06'] / a['M_06']),
            'literacy': round(100 * a['P_LIT'] / (P - a['P_06']), 2), 'urban_pct': round(100 * a['URB_P'] / P, 2),
            'wpr': round(100 * a['TOT_WORK_P'] / P, 2), 'households': int(a['No_HH']), 'area': round(a['AREA']),
            'density': round(P / a['AREA'])}


def main(src):
    agg, dists = {}, {}
    for r in csv.DictReader(open(src, encoding='utf-8')):
        u = unit(r)
        a = agg.setdefault(u, {k: 0.0 for k in F + ['URB_P', 'AREA']})
        if r['TRU'] == 'Total':
            for k in F:
                a[k] += num(r[k])
            a['AREA'] += num(r['TRU1'])
            dists.setdefault(u, []).append((clean(r['Name'], u), int(num(r['TOT_P']))))
        elif r['TRU'] == 'Urban':
            a['URB_P'] += num(r['TOT_P'])
    I = {k: sum(a[k] for a in agg.values()) for k in F + ['URB_P', 'AREA']}
    IP = I['TOT_P']
    states = []
    for u, a in agg.items():
        P = a['TOT_P']
        d = sorted(dists[u], key=lambda x: -x[1])
        s = {'name': u, 'slug': slug(u), 'type': 'Union territory' if u in UT else 'State', 'pop': int(P),
             'sc': int(a['P_SC']), 'st': int(a['P_ST']), 'others': int(P - a['P_SC'] - a['P_ST']),
             'male': int(a['TOT_M']), 'female': int(a['TOT_F']), **figures(a, P),
             'districts': len(d), 'top5': [{'name': x[0], 'pop': x[1]} for x in d[:5]], 'note': NOTES.get(u, '')}
        states.append(s)
    states.sort(key=lambda s: -s['pop'])
    for i, s in enumerate(states):
        s['rank'], s['share'] = i + 1, round(100 * s['pop'] / IP, 2)
    india = {'pop': int(IP), 'sc': int(I['P_SC']), 'st': int(I['P_ST']), 'others': int(IP - I['P_SC'] - I['P_ST']),
             **figures(I, IP), 'districts': sum(len(v) for v in dists.values()), 'units': len(states)}
    meta = {'source': 'Census of India 2011, Primary Census Abstract, Office of the Registrar General & Census Commissioner, India',
            'compiled_from': 'District-level PCA totals, compiled from censusindia.gov.in by github.com/pigshell/india-census-2011',
            'checked': 'India total population (1,210,854,977), SC (201,378,372) and state ST totals match published Census 2011 figures.'}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({'meta': meta, 'india': india, 'states': states}, indent=1, ensure_ascii=False), encoding='utf-8')
    print(f"{len(states)} states/UTs, {india['districts']} districts, India population {india['pop']:,} -> {OUT}")


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'pca-full.csv')
