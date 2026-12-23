import json, math
d = json.load(open('data/osm-castle.json'))['elements']
la0, lo0 = 33.8105, -117.9190
P = lambda e: (round((e['lon'] - lo0) * 111320 * math.cos(math.radians(la0)) - 3.77, 2), round((la0 - e['lat']) * 110940 + 4.95, 2))
N = {e['id']: e for e in d if e['type'] == 'node'}
near = lambda p: 26 < p[0] < 216 and -236 < p[1] < -60
wide = lambda p: 26 < p[0] < 262 and -400 < p[1] < -10
def thin(g, t=0.08):
    if len(g) < 3: return g
    a, b = g[0], g[-1]; L = math.dist(a, b); m, k = 0, 0
    for i in range(1, len(g) - 1):
        q = g[i]; h = abs((b[0]-a[0])*(a[1]-q[1])-(a[0]-q[0])*(b[1]-a[1]))/L if L > 1e-6 else math.dist(a, q)
        if h > m: m, k = h, i
    return thin(g[:k+1], t)[:-1] + thin(g[k:], t) if m > t else [a, b]
keys = 'buildings roofs parts gardens grass forest rocks water walls fences rails hedges kerbs paths steps paving seating people_mover monorail coaster towers wires'.split()
out = {k: [] for k in keys}
num = lambda s: float(s.split()[0]) if s and s.split()[0].replace('.', '', 1).isdigit() else None
for e in d:
    if e['type'] != 'way': continue
    t = e.get('tags') or {}; g = [P(N[i]) for i in e['nodes'] if i in N]
    if len(g) < 2: continue
    rail = t.get('railway'); far = rail in ('monorail', 'abandoned', 'disused') or 'roller_coaster' in t or 'building' in t or 'building:part' in t or t.get('natural') == 'water'
    if not any((wide if far else near)(p) for p in g): continue
    if t.get('layer', '0').startswith('-'): continue
    r = {'p': thin(g)}
    if 'name' in t: r['n'] = t['name']
    if num(t.get('height')): r['h'] = num(t['height'])
    if t.get('layer') and t['layer'] != '0': r['l'] = int(float(t['layer']))
    if t.get('surface'): r['k'] = t['surface']
    if num(t.get('width')): r['w'] = num(t['width'])
    k = ('people_mover' if rail in ('abandoned', 'disused') else 'monorail' if rail == 'monorail' else 'coaster' if 'roller_coaster' in t else 'towers' if t.get('man_made') == 'tower'
        else 'wires' if t.get('man_made') == 'wire' else 'parts' if 'building:part' in t else 'roofs' if t.get('building') == 'roof' else 'buildings' if 'building' in t
        else 'rocks' if t.get('natural') == 'bare_rock' else 'water' if t.get('natural') == 'water' else 'gardens' if t.get('leisure') == 'garden' else 'seating' if t.get('leisure') == 'outdoor_seating'
        else t['landuse'] if t.get('landuse') in ('grass', 'forest') else 'walls' if t.get('barrier') in ('wall', 'retaining_wall') else 'fences' if t.get('barrier') in ('fence', 'chain', 'rope')
        else 'rails' if t.get('barrier') == 'handrail' else 'hedges' if t.get('barrier') == 'hedge' else 'kerbs' if t.get('barrier') == 'kerb' else 'paving' if 'area:highway' in t
        else 'steps' if t.get('highway') == 'steps' else 'paths' if 'highway' in t else None)
    if k: out[k].append(r)
pts = {k: [] for k in 'lamps trees benches bins fountains hydrants posts'.split()}
for e in N.values():
    t = e.get('tags') or {}; p = P(e)
    if not t or not near(p): continue
    k = {('highway', 'street_lamp'): 'lamps', ('natural', 'tree'): 'trees', ('amenity', 'bench'): 'benches', ('amenity', 'waste_basket'): 'bins', ('amenity', 'fountain'): 'fountains', ('amenity', 'drinking_water'): 'fountains', ('emergency', 'fire_hydrant'): 'hydrants', ('barrier', 'bollard'): 'posts'}
    for (a, b), v in k.items():
        if t.get(a) == b: pts[v].append(p)
D = lambda v: json.dumps(v, separators=(',', ':'))
s = 'import type { P } from "./plan";\nexport type Survey = { p: P[]; n?: string; h?: number; l?: number; k?: string; w?: number };\nexport const AVENUE_WEST = 55;\n'
for k in keys: s += f'export const T_{k.upper()}: Survey[] = {D(out[k])};\n'
for k, v in pts.items(): s += f'export const T_{k.upper()}: P[] = {D(v)};\n'
open('src/core/tomorrow-plan.ts', 'w').write(s)
print(len(s), {k: len(v) for k, v in {**out, **pts}.items()})
sc = 7; x0, z0, x1, z1 = 24, -330, 262, -10
X = lambda p: f'{(p[0]-x0)*sc:.0f},{(p[1]-z0)*sc:.0f}'
fill = {'buildings': '#ddd', 'roofs': '#f3d9a8', 'parts': '#e9a0b055', 'gardens': '#bfe0a8', 'grass': '#a8d890', 'forest': '#7fb870', 'rocks': '#999', 'water': '#8cc6ee', 'paving': '#f6f2ea', 'seating': '#fbe3c8', 'towers': '#fc6'}
line = {'people_mover': '#e0007a', 'monorail': '#06f', 'coaster': '#bbb', 'walls': '#742', 'fences': '#b60', 'kerbs': '#000', 'paths': '#39c', 'hedges': '#4a4', 'wires': '#f0f', 'steps': '#555'}
v = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{(x1-x0)*sc}" height="{(z1-z0)*sc}" font-family="Arial" font-size="14"><rect width="100%" height="100%" fill="#fff"/>']
for k in 'paving grass forest gardens water seating buildings parts roofs rocks towers coaster hedges walls fences kerbs paths steps wires people_mover monorail'.split():
    for r in out[k]: v.append(f'<polyline points="{" ".join(map(X, r["p"]))}" fill="{fill.get(k, "none")}" stroke="{line.get(k, "#666")}" stroke-width="{4 if k in ("people_mover", "monorail") else 1}"/>')
for k in 'buildings parts roofs towers water'.split():
    for r in out[k]:
        c = [sum(p[i] for p in r['p'])/len(r['p']) for i in (0, 1)]; x, y = X(c).split(',')
        if 'n' in r or 'h' in r: v.append(f'<text x="{x}" y="{y}" text-anchor="middle">{r.get("n", "")[:22].replace("&", "+")} {r.get("h", "")}</text>')
for k, c in (('lamps', '#e80'), ('trees', '#080'), ('benches', '#840'), ('fountains', '#06f')):
    for p in pts[k]: x, y = X(p).split(','); v.append(f'<circle cx="{x}" cy="{y}" r="4" fill="{c}"/>')
for z in range(-320, -10, 20): v.append(f'<text x="2" y="{(z-z0)*sc}" fill="#c00">{z}</text>')
for x in range(40, 262, 20): v.append(f'<text x="{(x-x0)*sc}" y="14" fill="#c00">{x}</text>')
open('data/tomorrow.svg', 'w').write('\n'.join(v) + '</svg>')
