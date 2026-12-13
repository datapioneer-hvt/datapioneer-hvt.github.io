import json, re
D='/tmp/mapwork/v2/'
st=json.load(open(D+'states.json')); ol=json.load(open(D+'outline.json')); lb=json.load(open(D+'labels.json')); gr=json.load(open(D+'grat.json'))
def rings(g):
    if g['type']=='Polygon': return g['coordinates']
    if g['type']=='MultiPolygon': return [r for p in g['coordinates'] for r in p]
    return []
xs=[];ys=[]
for f in st['features']:
    for r in rings(f['geometry']):
        for x,y in r: xs.append(x); ys.append(y)
x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
W=760; S=W/(x1-x0); H=(y1-y0)*S
PAD=34
PADT=56
def T(x,y): return round((x-x0)*S*10), round((y1-y)*S*10)   # tenths of a unit
def num(v):
    s=f"{v/10:.1f}"; s=s.rstrip('0').rstrip('.') if '.' in s else s
    return s.replace('-0','-0') if s!='-0' else '0'
def pathd(rs, close=True):
    out=[]
    for r in rs:
        pts=[T(x,y) for x,y in r]
        ded=[pts[0]]+[p for i,p in enumerate(pts[1:],1) if p!=pts[i-1]]
        if close and len(ded)>1 and ded[-1]==ded[0]: ded=ded[:-1]
        if len(ded)<2: continue
        s='M'+num(ded[0][0])+' '+num(ded[0][1])+'l'
        prev=ded[0]; parts=[]
        for p in ded[1:]:
            parts.append(num(p[0]-prev[0])+' '+num(p[1]-prev[1])); prev=p
        s+=' '.join(parts)
        out.append(s+('z' if close else ''))
    return ''.join(out)
def area(r):
    a=0
    for i in range(len(r)-1): a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1]
    return abs(a)/2*S*S
CODE={'Uttar Pradesh':'UP','Maharashtra':'MH','Bihar':'BR','West Bengal':'WB','Madhya Pradesh':'MP','Tamil Nadu':'TN','Rajasthan':'RJ','Karnataka':'KA','Gujarat':'GJ','Andhra Pradesh':'AP','Odisha':'OD','Telangana':'TG','Kerala':'KL','Jharkhand':'JH','Assam':'AS','Punjab':'PB','Chhattisgarh':'CG','Haryana':'HR','Delhi':'DL','Jammu & Kashmir':'JK','Uttarakhand':'UK','Himachal Pradesh':'HP','Tripura':'TR','Meghalaya':'ML','Manipur':'MN','Nagaland':'NL','Goa':'GA','Arunachal Pradesh':'AR','Puducherry':'PY','Mizoram':'MZ','Chandigarh':'CH','Sikkim':'SK','Dadra and Nagar Haveli and Daman and Diu':'DH','Andaman & Nicobar':'AN','Ladakh':'LA','Lakshadweep':'LD'}
slug=lambda s: re.sub(r'[^a-z0-9]+','-',s.lower().replace('&','and')).strip('-')
LP={f['properties']['id']:f['geometry']['coordinates'] for f in lb['features']}
paths=[]
for f in st['features']:
    n=f['properties']['id']; rs=rings(f['geometry'])
    big=max(area(r) for r in rs)
    lx,ly=T(*LP[n])
    paths.append({'name':n,'slug':slug(n),'code':CODE[n],'d':pathd(rs),'lx':lx/10,'ly':ly/10,'label':big>1100})
olg=[f['geometry'] for f in ol['features']] if 'features' in ol else ([ol['geometry']] if ol.get('type')=='Feature' else ol.get('geometries',[ol]))
outline=pathd([r for g in olg for r in rings(g)])
grat=[]; glab=[]
L,R,TOP,BOT=-PAD,W+PAD,-PADT,round(H)+PAD
for f in gr['features']:
    c=f['geometry']['coordinates']; k=f['properties']['k']; v=f['properties']['v']
    grat.append({'k':k,'v':v,'d':pathd([c],close=False)})
    pts=[((x-x0)*S,(y1-y)*S) for x,y in c]
    for (ax,ay),(bx,by) in zip(pts,pts[1:]):
        if k=='lat' and (ax-(L+3))*(bx-(L+3))<=0 and ax!=bx:
            t=((L+3)-ax)/(bx-ax); yy=ay+t*(by-ay)
            if TOP+40<yy<BOT-14: glab.append({'t':f"{v}°N",'x':round(L+6,1),'y':round(yy-4,1),'a':'start'})
            break
        if k=='lon' and (ay-(BOT-3))*(by-(BOT-3))<=0 and ay!=by:
            t=((BOT-3)-ay)/(by-ay); xx=ax+t*(bx-ax)
            if L+20<xx<R-48: glab.append({'t':f"{v}°E",'x':round(xx+4,1),'y':round(BOT-7,1),'a':'start'})
            break
vb=f"{-PAD} {-PADT} {W+2*PAD} {round(H)+PAD+PADT}"
out={'viewBox':vb,'w':W,'h':round(H),'pad':PAD,'paths':paths,'outline':outline,'graticule':grat,'gratlabels':glab,
     'attribution':'State boundaries: DataMeet India community (github.com/datameet/maps, CC BY 4.0), following the official map of India; simplified for web display.'}
json.dump(out,open('/home/claude/datapioneer-hvt.github.io/_build/data/india_states_map.json','w'),separators=(',',':'))
print('viewBox',vb,'size',len(json.dumps(out)))
print('labels shown:',[p['code'] for p in paths if p['label']]); print('hidden:',[p['code'] for p in paths if not p['label']])
