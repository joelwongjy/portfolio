import json, math
d = json.load(open('data/osm-castle.json'))['elements']
la0, lo0 = 33.8105, -117.9190
P = lambda e: (round((e['lon'] - lo0) * 111320 * math.cos(math.radians(la0)) - 3.77, 2), round((la0 - e['lat']) * 110940 + 4.95, 2))
N = {e['id']: e for e in d if e['type'] == 'node'}
box = lambda p: -56 < p[0] < 54 and -292 < p[1] < -96
def thin(g, t=0.08):
    if len(g) < 3: return g
    a, b = g[0], g[-1]; L = math.dist(a, b); m, k = 0, 0
    for i in range(1, len(g) - 1):
        q = g[i]; h = abs((b[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(b[1]-a[1]))/L if L > 1e-6 else math.dist(a, q)
        if h > m: m, k = h, i
    return thin(g[:k+1], t)[:-1] + thin(g[k:], t) if m > t else [a, b]
out = {k: [] for k in 'parts walls gardens fences hedges grass forest paths kerbs rail water buildings bridges rocks'.split()}
moat, castle = [], []
for e in d:
    if e['type'] != 'way': continue
    t = e.get('tags', {}); g = [P(N[i]) for i in e['nodes'] if i in N]
    if len(g) < 2 or not any(box(p) for p in g): continue
    h = t.get('height'); closed = e['nodes'][0] == e['nodes'][-1]; r = {'p': thin(g)}
    if h: r['h'] = float(h.split()[0])
    if 'name' in t: r['n'] = t['name']
    if 'Castle Moat' in t.get('name', ''): moat = [p for p in thin(g, 0.15)]; continue
    if t.get('building') == 'castle': castle = r['p']; continue
    c = (sum(p[0] for p in g)/len(g), sum(p[1] for p in g)/len(g))
    if 'building:part' in t:
        if len(g) > 15 and closed:
            rad = sum(math.dist(p, c) for p in g[:-1])/(len(g)-1)
            if max(abs(math.dist(p, c)-rad) for p in g) < 0.25: r = {'c': [round(c[0], 2), round(c[1], 2)], 'r': round(rad, 2), **({'h': r['h']} if 'h' in r else {})}
        out['parts'].append(r)
    elif 'bridge' in t: r['k'] = t.get('surface', ''); out['bridges'].append(r)
    elif 'building' in t: out['buildings'].append(r)
    elif t.get('natural') == 'water': out['water'].append(r)
    elif t.get('natural') == 'bare_rock': out['rocks'].append(r)
    elif t.get('barrier') == 'kerb': out['kerbs'].append(r)
    elif t.get('barrier') == 'hedge': out['hedges'].append(r)
    elif t.get('leisure') == 'garden': out['gardens'].append(r)
    elif t.get('landuse') in ('grass', 'forest'): out[t['landuse']].append(r)
    elif t.get('barrier') in ('wall', 'retaining_wall'): out['walls'].append(r)
    elif t.get('barrier') == 'fence': out['fences'].append(r)
    elif t.get('railway') == 'tram': out['rail'].append(r)
    elif 'highway' in t:
        r['k'] = t['highway'] + ('/area' if t.get('area') == 'yes' or closed else ''); r['w'] = float(t['width'].split()[0]) if 'width' in t and t['width'].split()[0].replace('.', '').isdigit() else 0; out['paths'].append(r)
pts = {k: [] for k in 'lamps trees benches fountains hydrants poles boxes'.split()}
for e in N.values():
    t = e.get('tags', {}); p = P(e)
    if not t or not box(p): continue
    k = 'poles' if 'Tower' in t.get('name', '') or 'Lighting' in t.get('name', '') else 'lamps' if t.get('highway') == 'street_lamp' else 'trees' if t.get('natural') == 'tree' else 'benches' if t.get('amenity') == 'bench' else 'fountains' if t.get('amenity') == 'fountain' else 'hydrants' if t.get('emergency') == 'fire_hydrant' else 'boxes' if t.get('amenity') == 'post_box' else None
    if k: pts[k].append(p)
D = lambda v: json.dumps(v, separators=(',', ':'))
s = 'import type { P } from "./plan";\nexport type Shape = { p: P[]; h?: number; n?: string; k?: string; w?: number };\nexport type Tower = { c: P; r: number; h?: number };\n'
s += f'export const MOAT: P[] = {D(moat)};\nexport const CASTLE: P[] = {D(castle)};\nexport const CASTLE_HEIGHT = 7;\nexport const WATER_LEVEL = -0.9;\nexport const FLOOR = 0.55;\nexport const HUB_SOUTH = -131;\nexport const deck = (z: number) => {{ const t = Math.min(1, Math.max(0, (-223 - z) / 16)); return FLOOR * t * t * (3 - 2 * t); }};\n'
for r in out['parts']: r.pop('n', None)
s += f'export const TOWERS: Tower[] = {D([r for r in out["parts"] if "c" in r])};\nexport const BLOCKS: Shape[] = {D([r for r in out["parts"] if "p" in r])};\n'
for k, v in out.items():
    if k != 'parts':
        for r in v:
            if k != 'bridges': r.pop('n', None)
        s += f'export const {k.upper()}: Shape[] = {D(v)};\n'
for k, v in pts.items(): s += f'export const HUB_{k.upper()}: P[] = {D(v)};\n'
open('src/core/castle-plan.ts', 'w').write(s)
print(len(s), {k: len(v) for k, v in {**out, **pts}.items()}, len(moat), len(castle))
print(sorted([(r.get('h', 0), r['c'], r['r']) for r in out['parts'] if 'c' in r], reverse=True))
sc = 7; X = lambda p: f'{(p[0]+56)*sc:.0f},{(p[1]+292)*sc:.0f}'
col = {'gardens': '#bfe0a8', 'grass': '#a8d890', 'forest': '#7fb870', 'walls': 'none', 'paths': 'none', 'buildings': '#ddd', 'bridges': '#d8b080', 'water': '#8cc6ee', 'parts': '#e9a0b0', 'rocks': '#999', 'hedges': '#4a4', 'kerbs': 'none', 'fences': 'none', 'rail': 'none'}
ln = {'walls': '#742', 'paths': '#39c', 'kerbs': '#000', 'fences': '#b60', 'rail': '#c0f'}
v = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{110*sc}" height="{196*sc}" font-family="Arial" font-size="10"><rect width="100%" height="100%" fill="#fff"/><polygon points="{" ".join(map(X, moat))}" fill="#8cc6ee"/>']
for k in 'gardens grass forest water buildings bridges rocks hedges walls paths kerbs fences rail'.split():
    for r in out[k]: v.append(f'<polyline points="{" ".join(map(X, r["p"]))}" fill="{col[k]}" stroke="{ln.get(k, "#666")}"/>')
v.append(f'<polygon points="{" ".join(map(X, castle))}" fill="#f6cdd6" stroke="#a24"/>')
for r in out['parts']:
    c = r['c'] if 'c' in r else [sum(p[i] for p in r['p'])/len(r['p']) for i in (0, 1)]; x, y = X(c).split(',')
    v.append(f'<circle cx="{x}" cy="{y}" r="{r["r"]*sc}" fill="#e9a0b0" stroke="#823"/>' if 'c' in r else f'<polygon points="{" ".join(map(X, r["p"]))}" fill="none" stroke="#823"/>')
    if r.get('h', 0) > 9: v.append(f'<text x="{x}" y="{y}">{r["h"]:.0f}</text>')
for k, c in (('lamps', '#e80'), ('trees', '#080'), ('benches', '#840'), ('fountains', '#06f')):
    for p in pts[k]: x, y = X(p).split(','); v.append(f'<circle cx="{x}" cy="{y}" r="3" fill="{c}"/>')
for z in range(-290, -96, 20): v.append(f'<text x="2" y="{(z+292)*sc}">{z}</text>')
open('data/castle.svg', 'w').write('\n'.join(v) + '</svg>')
