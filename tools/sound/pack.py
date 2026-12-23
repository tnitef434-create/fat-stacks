# Cuts the recordings into game clips, matches their loudness to lev.json and packs them: pack.py OUT.bin OUT.js
import subprocess,sys,json,os,glob,struct,numpy as np
from concurrent.futures import ThreadPoolExecutor
from vivid import vivid
SR=48000; lev=json.load(open('lev.json')); C={}
KIND=dict(rain='rain',roof='rain',hum='city',wash='city',wind='wind',sea='water',fount='water',crowd='people',engine='engine',tyre='tyre',truck='engine',heli='rotor',train='rail',boat='engine',thunder='thunder',horn='horn',gull='bird',dog='dog',wail='siren',wings='cloth',splash='water',crash='crash',vault='crash',street='step',tile='step',wood='step',metal='metal',grass='leaf',wet='water',cash='paper',coin='coin',bag='cloth',cloth='cloth',thud='thud',clang='metal',tin='metal',rico='rico',glass='glass',glassbig='glass',paper='paper',pistol='gun',smg='gun',shotgun='gun',rifle='gun',sniper='gun',pistolF='gunfar',smgF='gunfar',shotgunF='gunfar',rifleF='gunfar',sniperF='gunfar')
def src(k): return next(f for f in glob.glob('mp3/*.mp3')+glob.glob('gun/*.wav') if os.path.basename(f).startswith(k+('-' if k[0]=='R' and k[1].isdigit() else '.')))
def load(k,af=''):
    if (k,af) not in C:
        r=subprocess.run(['ffmpeg','-v','error','-i',src(k),*(['-af',af] if af else []),'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True); C[k,af]=np.frombuffer(r.stdout,np.float32).reshape(-1,2).copy()
    return C[k,af]
db=lambda v:20*np.log10(v+1e-9)
def rms(x): return np.sqrt((x**2).mean()+1e-15)
def loud(x,w=2400): m=x.mean(1); c=np.concatenate([[0],np.cumsum(m.astype(np.float64)**2)]); w=min(w,len(m)-1); return np.sqrt((c[w:]-c[:-w]).max()/w)
def limit(x,top=.92): # soft peak limiter
    p=np.abs(x).max()
    if p<=top: return x
    a=np.abs(x); k=.6*top; return np.where(a>k,np.sign(x)*(k+(top-k)*np.tanh((a-k)/(top-k))),x)
def steady(x,D,z=1.2): # the steadiest D seconds
    m=x.mean(1); h=4800; n=len(m)//h; e=db(np.sqrt((m[:n*h].reshape(n,h)**2).mean(1))); w=int((D+z)*10); best=(9e9,0)
    for i in range(3,max(4,n-w-3)): s=e[i:i+w]; q=s.std()+.25*(s.max()-np.median(s))+.15*max(0,np.median(s)-s.min()); best=min(best,(q,i))
    return best[1]*h,best[0]
def drive(s,pk): # tape-style saturation until the body of the shot is as loud as it feels in person
    s=s/np.abs(s).max(); k=1.
    while loud(np.tanh(s*k)*pk)<10**(-7.5/20) and k<14: k*=1.12
    s=np.tanh(s*k); return s/np.abs(s).max()*pk
out=[]
def loop(name,k,D,like=None,af='highpass=f=35',g=0,ch=1,at=None,kb=72,z=1.0):
    x=load(k,af); D=min(D,len(x)/SR-z-.5); i,q=steady(x,D,z) if at is None else (int(at*SR),0); n=int(D*SR); m=int(z*SR); s=vivid(x[i:i+n+m].copy(),KIND.get(name),30 if name in('hum','engine') else 20); t=np.linspace(0,1,m)[:,None]; o=s[:n].copy(); o[:m]=s[:m]*np.sqrt(t)+s[n:n+m]*np.sqrt(1-t)
    if ch==2: o=np.stack([o[:,0],np.roll(o[:,0],n//2)],1) # wide: the same place heard twice, half a loop apart
    else: o=o.mean(1,keepdims=True)
    o*=10**((lev['~'+(like or name)]+g)/20)/rms(o); o=limit(o); p=int(.12*SR); kb=160 if ch==2 else 112; out.append((name,0,'loop',np.concatenate([o[-p:],o,o[:p]]),kb,D)); print(f'loop {name:8} {k} at {i/SR:5.1f} {D:4.1f}s rough {q:4.1f} peak {np.abs(o).max():.2f}')
cnt={}
def cut(name,k,at,d,like=None,af='highpass=f=45',g=0,fade=None,ch=1,kb=80,snap=1,pk=None,pre=.003,fi=0):
    x=load(k,af); a=int(at*SR); b=int(d*SR)
    if snap: # start right at the attack
        w=np.abs(x[max(0,a-int(.09*SR)):a+int(.25*SR)]).max(1); a=max(0,a-int(.09*SR))+int(np.argmax(w>w.max()*.10))-int(pre*SR); a=max(0,a)
    s=vivid(x[a:a+b].copy(),KIND.get(name)); kb=192 if ch==2 else max(kb,96); f=int((fade or min(.35*d,.6))*SR); s[-f:]*=(np.cos(np.linspace(0,np.pi,f))*.5+.5)[:,None]; q=max(48,int(fi*SR)); s[:q]*=np.linspace(0,1,q)[:,None]
    if ch==1: s=s.mean(1,keepdims=True)
    s=drive(s,pk) if pk else limit(s*10**((lev[like or name]+g)/20)/loud(s)); v=cnt.get(name,0); cnt[name]=v+1; out.append((name,v,'',s,kb,len(s)/SR)); print(f'cut  {name:10}{v} {k} at {a/SR:6.2f} {len(s)/SR:4.2f}s peak {np.abs(s).max():.2f}')
def steps(name,k,n,d=.32,af='highpass=f=60,afftdn=nr=14:nf=-45',like=None,g=0): # n clean single steps
    x=load(k,af); m=np.abs(x.mean(1)); h=240; N=len(m)//h; e=np.sqrt((m[:N*h].reshape(N,h)**2).mean(1)); L=[]; i=2
    while i<N-int(d*200)-2:
        if e[i]>e.max()*.16 and e[i]>=3*(e[max(0,i-8):i-1].mean()+1e-6): j=i+int(np.argmax(e[i:i+14])); w=e[i:i+int(d*200)]; tail=e[i+int(d*200):i+int(d*200)+12].max() if i+int(d*200)+12<N else 1; bump=w[int(.17*200):].max()/w.max(); L.append((bump+abs(db(w.max())-db(np.median(e[e>e.max()*.16])))*.05,i*h/SR)); i+=int(d*200*.8)
        else: i+=1
    L=sorted(L)[:n]
    for _,t in L: cut(name,k,t,d,like=like,af=af,g=g,kb=64)
    if len(L)<n: print('!! only',len(L),name)
# ----- places
loop('rain','R30-25a',16,g=0,ch=2,kb=96); loop('roof','R30-24',14,like='rain',kb=72); loop('hum','R20-05',26,ch=2,kb=80); loop('wash','R20-08',16,ch=2,kb=80); loop('wind','R27-28',20,ch=2,kb=72); loop('sea','R23-46',26,kb=80); loop('fount','R23-39',11,kb=72); loop('crowd','R27-38',28,ch=2,kb=80,g=6)
loop('engine','R20-37',7,kb=72); loop('tyre','R20-09',8,kb=64,af='highpass=f=260'); loop('truck','R03-29',7,kb=72); loop('heli','R03-02',13,kb=96,g=2); loop('train','R16-20',14,kb=80); loop('boat','R05-46',9,kb=72)
# ----- weather and town
for k,t,d in (('R22-13',.94,3.9),('R30-28',.54,8),('R30-30',.81,8),('R22-13',18.38,6.2),('R27-29',20.4,9)): cut('thunder',k,t,d,g=-3.5,af='highpass=f=28',fade=2.2,ch=1,kb=80,pre=.02)
cut('horn','R12-45',.27,.9); cut('horn','R04-22',.4,1.1,fade=.06); cut('horn','R12-48',1.58,3.4,fade=1.2); cut('horn','R04-23',.43,.55,fade=.05)
cut('gull','R04-46',5.78,2.2); cut('gull','R01-71',1.28,1.6); cut('gull','R01-25',8.04,2.2)
cut('dog','R01-53',3.4,1.5,g=3); cut('dog','R01-53',.55,1.1,g=3); cut('dog','R01-53',7.65,2.6,g=3)
cut('wail','R18-42',1,17,g=-7,snap=0,fi=3,fade=5,af='highpass=f=200,lowpass=f=2600'); cut('wail','R16-18',4,17,g=-7,snap=0,fi=3,fade=5,af='highpass=f=240,lowpass=f=2600')
cut('wings','R21-40b',.14,1.9,like='cloth',g=5); cut('splash','R23-25',1.01,1.5); cut('splash','R23-45',4.08,1.7); cut('crash','R29-28',.17,4.6); cut('vault','R19-29',.17,5,g=0)
# ----- feet
steps('street','R11-13',3); steps('street','R10-39',4); steps('tile','R10-05',5); steps('wood','R10-24',3,g=-3); steps('wood','R10-09',2,g=-3); steps('metal','R10-56',5,d=.42); steps('grass','R10-44',5,d=.36); steps('wet','R10-31',5,d=.36)
# ----- things in the hand
steps('cash','R17-42',5,d=.24,af='highpass=f=400'); steps('coin','R15-81',4,d=.34,af='highpass=f=500',g=-2); steps('bag','R17-26',3,d=.4,g=-3); steps('cloth','R18-14',4,d=.38,af='highpass=f=120'); steps('thud','R28-56',3,d=.36,af='highpass=f=35',g=-2); steps('clang','R27-37',4,d=.5,af='highpass=f=200'); cut('rico','R18-09',3.26,1.1); cut('rico','R18-09',4.84,1.4); cut('rico','R18-10',4.25,.75); cut('rico','R18-10',14.45,.7)
# ----- things being shot
for k,t,d in (('R28-13',.35,.75),('R28-13',8.55,1.2),('R28-13',12.6,1.3),('R28-11',4.6,1.5)): cut('glass',k,t,d,like='clang',g=1,af='highpass=f=180')
for k,t,d in (('R28-10',9.35,2.1),('R28-10',13.7,2.1)): cut('glassbig',k,t,d,like='clang',g=2,af='highpass=f=120')
for k,t in (('R16-31',.3),('R16-31',1.05),('R16-35',.75),('R16-35',1.8)): cut('tin',k,t,.6,like='clang',af='highpass=f=120')
steps('paper','R17-48',4,d=.3,like='cash',g=2,af='highpass=f=300')
# ----- guns: near for your own, far for everyone else's
G='highpass=f=30'
for n,k,T,d in (('pistol','X_39P',(1.4,6.44,10.66),1.7),('smg','G_31P',(.31,3.5,6.72),1.1),('shotgun','O_21P',(.43,3.46),2.2),('rifle','D_32P',(.7,5.64),1.9),('sniper','W_29P',(.57,5.66),3)):
    for t in T: cut(n,k,t,d,af=G,ch=2,kb=128,pk=.97,fade=d*.6,pre=.001)
for n,k,T,d in (('pistol','X_31P',(1.08,5.24),2),('smg','G_20P',(.34,2.25),1.5),('shotgun','O_17P',(.69,3.7),2.4),('rifle','D_24P',(.54,3.91),2.6),('sniper','W_24P',(.75,5.37),3.6)):
    for t in T: cut(n+'F',k,t,d,af=G,kb=96,pk=.95,fade=d*.6,pre=.001)
def best(name,k,d,back,like,g=0,w=None): # around the loudest click
    x=np.abs(load(k,'highpass=f=90').mean(1)); i=np.argmax(x)/SR; cut(name,k,max(0,i-back),d,like=like,af='highpass=f=90',snap=0,g=g,kb=96,fi=.01); 
cut('pistol_out','X_5',1.36,.5,like='magout',g=4,af='highpass=f=90'); best('pistol_in','X_4',.45,.12,'magin',4); best('pistol_rk','X_17',.32,.03,'bolt',4)
best('smg_out','G_9',.45,.1,'magout',4); best('smg_in','G_8',.45,.12,'magin',4); cut('smg_rk','G_2',.74,.55,like='bolt',g=4,af='highpass=f=90')
cut('rifle_out','D_5',1.22,.6,like='magout',g=4,af='highpass=f=90'); cut('rifle_in','D_4',.95,.5,like='magin',g=4,af='highpass=f=90'); cut('rifle_rk','D_14',.5,.5,like='bolt',g=4,af='highpass=f=90')
best('sniper_out','W_5',.4,.1,'magout',4); best('sniper_in','W_4',.45,.24,'magin',4); cut('sniper_rk','W_16',.37,1.35,like='bolt',g=5,af='highpass=f=90')
cut('pump','O_6',1.03,.5,g=5,af='highpass=f=90'); cut('shell','O_3',1.3,.62,g=4,af='highpass=f=90'); cut('shell','O_3',6.77,.75,g=4,af='highpass=f=90'); cut('shell','O_3',11.69,.4,g=4,af='highpass=f=90'); best('dry','X_18',.12,.01,'click',6)
def enc(i):
    n,v,kd,x,kb,d=out[i]; f=f'cut/{n}{v}{kd}'; ch=x.shape[1]
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-ar','48000','-c:a','libmp3lame','-b:a',f'{kb if ch==1 else int(kb*1.35)}k' if False else f'{kb}k','-write_xing','0','-id3v2_version','0',f+'.mp3'],input=x.astype(np.float32).tobytes(),check=True); return open(f+'.mp3','rb').read()
with ThreadPoolExecutor(8) as ex: B=list(ex.map(enc,range(len(out))))
o=0; M={}
for (n,v,kd,x,kb,d),b in zip(out,B): M.setdefault(n,[]).append([o,len(b),round(d,3),1 if kd else 0]); o+=len(b)
open(sys.argv[1],'wb').write(b''.join(B)); open(sys.argv[2],'w',encoding='utf8',newline='\n').write('// Written by tools/sound/pack.py: where each recording sits in assets/snd.bin: [start, bytes, seconds, 1 if it loops]\nconst RECS = '+json.dumps(M,separators=(',',':')).replace('"','')+';\n'); print(o//1024,'KB',len(out),'clips')
