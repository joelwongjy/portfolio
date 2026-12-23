import json,math,sys
d=json.load(open('data/osm.json'))['elements'];N={e['id']:e for e in d if e['type']=='node'}
la0,lo0=33.8105,-117.9190
xy=lambda p:((p['lon']-lo0)*111320*math.cos(math.radians(la0)),(la0-p['lat'])*110940)
x0,x1,y0,y1=map(float,sys.argv[1:5]);k=float(sys.argv[5])
o=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{(x1-x0)*k}" height="{(y1-y0)*k}" font-family="Arial" font-size="9"><rect width="100%" height="100%" fill="#fff"/>']
P=lambda q:f"{(q[0]-x0)*k:.1f},{(q[1]-y0)*k:.1f}"
col=lambda t:('#d8b9a0','#844') if 'building' in t else ('none','#c0f') if 'railway' in t else ('#cde8bd','#6a6') if t.get('leisure')=='garden' or 'landuse' in t else ('none','#000') if t.get('barrier')=='kerb' else ('none','#b60') if 'barrier' in t else ('none','#39c') if 'highway' in t else ('none','#bbb')
ws=[e for e in d if e['type']=='way'];ws.sort(key=lambda e:'building' in e.get('tags',{}))
for e in ws:
    t=e.get('tags',{});g=[xy(N[n]) for n in e['nodes'] if n in N]
    if len(g)<2 or not any(x0<a<x1 and y0<b<y1 for a,b in g): continue
    f,s=col(t);cl=e['nodes'][0]==e['nodes'][-1]
    o.append(f'<polyline points="{" ".join(P(q) for q in g)}" fill="{f if cl else "none"}" fill-opacity=".6" stroke="{s}" stroke-width="1.2"/>')
    if 'name' in t or 'height' in t or 'width' in t or 'surface' in t:
        c=(sum(a for a,_ in g)/len(g),sum(b for _,b in g)/len(g));lab=' '.join(filter(None,[t.get('name','')[:26],'h'+t['height'] if 'height' in t else '','w'+t['width'] if 'width' in t else '',t.get('surface','') ]))
        o.append(f'<text x="{(c[0]-x0)*k}" y="{(c[1]-y0)*k}" fill="{s if s!="none" else "#333"}">{lab.replace("&","+")}</text>')
for e in N.values():
    t=e.get('tags',{});p=xy(e)
    if not t or not(x0<p[0]<x1 and y0<p[1]<y1): continue
    c,l=('#fa0','') if t.get('highway')=='street_lamp' else ('#0a0','') if t.get('natural')=='tree' else ('#06f',next((v for q,v in t.items() if q in('amenity','shop','barrier','man_made','emergency')),'')+' '+t.get('name','')[:18])
    if l.strip()=='' and c=='#06f': continue
    o.append(f'<circle cx="{(p[0]-x0)*k}" cy="{(p[1]-y0)*k}" r="4" fill="{c}"/><text x="{(p[0]-x0)*k+5}" y="{(p[1]-y0)*k+3}" fill="#036">{l.replace("&","+").replace("<","")}</text>')
for v in range(int(y0),int(y1),10): o.append(f'<text x="2" y="{(v-y0)*k}" fill="red">{v}</text>')
for v in range(int(x0),int(x1),10): o.append(f'<text x="{(v-x0)*k}" y="9" fill="red">{v}</text>')
open(sys.argv[6],'w').write('\n'.join(o)+'</svg>')
