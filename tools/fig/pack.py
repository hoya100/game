# out/*.png → game/combat/fig/*.webp + figdata.js
import json,os,sys,re
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
O='./out/';G='../../combat/';D=G+'fig/';os.makedirs(D,exist_ok=True)
SLUG={'심판관':'judge','빛의 사수':'lightbow','사령기사':'deadknt','마검사':'spellblade','혈마도사':'bloodmage','야만전사':'barbar','거인기사':'giantknt','빙벽기사':'iceknt','연금술사':'alchem','서리살수':'frostkill','폭풍술사':'tempest','암흑신도':'cultist','역병의사':'plague','정령검사':'spiritblade'}
def slug(i):
    m=re.match(r'^(.*?)([45]?)$',i); return SLUG[m[1]]+m[2] if m[1] in SLUG else i
def halo(i):
    s=slug(i);Image.open(O+i+"_h.png").convert("RGB").save(D+s+"_h.webp",quality=72,method=6);return i,s
def one(i):
    s=slug(i);a=Image.open(O+i+'.png').convert('RGBA');al=a.getchannel('A')
    q=a.convert('RGB').quantize(192 if re.match(r'^b\d',i) else 128,method=Image.Quantize.MEDIANCUT,dither=0).convert('RGB');q.putalpha(al)
    z=Image.new('RGBA',a.size,(0,0,0,0));z.paste(q,(0,0),al);z.save(D+s+'.webp',lossless=True,quality=60,method=4)
    Image.open(O+i+'_h.png').convert('RGB').save(D+s+'_h.webp',quality=72,method=6)
    return i,s
if __name__=='__main__':
    ids=[f[:-5] for f in sorted(os.listdir(O)) if f.endswith('.json')]
    with ProcessPoolExecutor(4) as ex: todo=[i for i in ids if 'halo' not in sys.argv and (len(sys.argv)<2 or i in sys.argv[1].split(',') or (sys.argv[1]=='heroes' and not re.match(r'^b\d',i)))]; R={i:slug(i) for i in ids}; list(ex.map(halo if 'halo' in sys.argv else one, ids if 'halo' in sys.argv else todo))
    M={}
    for i in ids:
        m=json.load(open(O+i+'.json')); m['f']=R[i]; M[i]=m
        m['clips']={k:{'hit':c['hit']} for k,c in m['clips'].items() if 'hit' in c}
    # 이번에 굽지 않은 그림은 있던 자리표를 그대로 둔다
    old=open(G+'figdata.js').read() if os.path.exists(G+'figdata.js') else ''
    if old:
        a,b=old.split('const FIGDATA = {T:',1)[1].split(',\nF:',1); OT=json.loads(a); OF=json.loads(b.rsplit('};',1)[0]); N={}
        for i,m in OF.items():
            if i in M: N[i]=M[i]
            else: m['clips']=OT[m['clips']]; N[i]=m
        for i in M: N.setdefault(i,M[i])
        M=N
    # 직업끼리 같은 동작 시간표는 한 번만
    T=[];
    for m in M.values():
        k=json.dumps(m['clips'],ensure_ascii=False,sort_keys=True)
        if k not in T:T.append(k)
        m['clips']=T.index(k)
    s='// 만들어진 파일: tools/fig 에서 구운 그림의 자리표(고치지 말 것)\nconst FIGDATA = {T:['+',\n'.join(t for t in T)+'],\nF:{'+',\n'.join(json.dumps(i,ensure_ascii=False)+':'+json.dumps(m,ensure_ascii=False,separators=(',',':')) for i,m in M.items())+'}};\n'
    open(G+'figdata.js','w').write(s); print(len(ids),len(T),'data',len(s))
    print(sum(os.path.getsize(D+f) for f in os.listdir(D))/1e6,'MB')
