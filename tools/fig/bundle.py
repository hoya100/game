# 폰 시험판 한 파일: 스크립트와 그림을 index.html 안에 넣는다. 자리가 모자라 못 넣은 그림은 fig/ 파일로 둔다.
import re,os,shutil,json,subprocess
R=os.path.abspath(os.path.dirname(__file__)+'/../../combat')+'/'; O=os.path.abspath(__import__('sys').argv[1])+'/'   # 새로 만들 폴더(있으면 지우고 다시 만든다)
A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&()*+,./:;-=>?@[]^_`{|}~ '
def enc(d):
    b=n=0; o=[]
    for c in d:
        b|=c<<n; n+=8
        if n>13:
            v=b&8191
            if v>88: b>>=13; n-=13
            else: v=b&16383; b>>=14; n-=14
            o.append(A[v%91]+A[v//91])
    if n:
        o.append(A[b%91]); 
        if n>7 or b>90: o.append(A[b//91])
    return ''.join(o)
h=open(R+'index.html').read()
h=re.sub(r'\s*<link rel="manifest"[^>]*>','',h); h=re.sub(r'\s*<script src="pwa\.js[^"]*"[^>]*></script>','',h); h=re.sub(r'\s*<link rel="(?:apple-touch-)?icon"[^>]*>','',h)
if 'claude:search' not in h: h=h.replace('</title>','</title>\n<meta name="claude:search" content="무명의 왕관 전투 시제품. 어두운 던전에서 구르고 막고 베는 도트 액션 게임. 직업 넷, 전직과 이명, 보스 열.">',1)
def js(m):
    s=open(R+m[1].split('?')[0]).read(); assert '</script' not in s; return '<script>\n'+s+'\n</script>'
h=re.sub(r'<script src="([\w.]+\.js(?:\?[^"]*)?)"></script>',js,h)
assert not re.search(r'<script src="(?!http)',h), re.findall(r'<script src="[^"]*',h)
fs={f[:-5]:open(R+'fig/'+f,'rb').read() for f in os.listdir(R+'fig')}
T=lambda n:n.replace('_h','')
import base64
snd='<script>\nwindow.SNDIN = {'+','.join(f'"{f}":"{base64.b64encode(open(R+"snd/"+f,"rb").read()).decode()}"' for f in sorted(os.listdir(R+'snd')))+'};\n</script>\n'   # 소리도 안에 넣는다
base='mage knight rogue summoner'.split()
def pri(n):
    t=T(n)
    if t in base: return 0
    if re.fullmatch(r'b\d+',t): return 1
    if len(fs[t])<200000 and not t[-1]=='4' and t not in SUB: return 2
    if t in SUB: return 3
    if t[-1]=='4': return 5
    if t[-1]=='5': return 6
    return 4
SUB=set(re.findall(r"id: '(\w+)'",re.search(r'const SUBS = \{(.*?)\n\};',open(R+'data.js').read(),re.S)[1]))
lim=16*1024*1024-60000-len(h.encode())-len(snd); I={}; out=[]
for n in sorted(fs,key=lambda n:(pri(n),T(n),n)):
    e=enc(fs[n]); 
    if len(e)+20<lim: I[n]=e; lim-=len(e)+20
    else: out.append(n)
figin='<script>\nwindow.FIGIN = {\n'+',\n'.join(f'{n}: "{e}"' for n,e in I.items())+'\n};\n</script>\n'
assert '</' not in figin[10:-12] and '<!--' not in figin
i=h.index('<script>\n'); h=h[:i]+snd+figin+h[i:]
shutil.rmtree(O,ignore_errors=True); os.makedirs(O+'fig')
open(O+'index.html','w').write(h)
for n in out: shutil.copy(R+'fig/'+n+'.webp',O+'fig/')
print(len(h.encode())/1048576,'MB 안에',len(I),'밖에',len(out),out)
