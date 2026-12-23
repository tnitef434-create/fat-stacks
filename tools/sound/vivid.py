# Remasters old tape recordings: evens out the dull tone and rebuilds the missing top octaves from the sound's own upper band
import numpy as np
SR=48000
# how bright each kind of sound really is outdoors, in dB against its own 300-2000 Hz level, at 3k 6k 10k 14k 18k
T=dict(rain=(1,-2,-6,-11,-17),water=(0,-4,-10,-16,-23),wind=(-9,-17,-25,-33,-42),city=(-8,-15,-23,-31,-40),engine=(-8,-15,-23,-31,-39),tyre=(-4,-10,-17,-25,-34),rotor=(-5,-10,-16,-23,-31),rail=(-4,-10,-17,-24,-32),people=(-9,-16,-25,-33,-42),
 thunder=(-11,-19,-28,-36,-45),horn=(-6,-15,-25,-35,-46),bird=(4,-7,-16,-25,-35),dog=(-5,-14,-23,-31,-40),siren=(-8,-20,-30,-40,-50),step=(-3,-6,-10,-15,-22),leaf=(0,-2,-6,-11,-18),paper=(3,1,-4,-9,-16),coin=(16,14,7,1,-6),cloth=(-4,-7,-11,-17,-24),thud=(-9,-15,-22,-29,-37),metal=(-1,-4,-9,-14,-21),rico=(-3,-9,-16,-23,-31),glass=(4,5,2,-3,-9),crash=(-3,-7,-12,-18,-25),gun=(-4,-9,-14,-18,-25),gunfar=(-7,-13,-20,-27,-35),click=None)
FC=np.array([3000,6000,10000,14000,18000.])
def stft(x,n,h):
    w=np.hanning(n+1)[:-1]**.5; p=np.concatenate([np.zeros(n),x,np.zeros(2*n)]); k=(len(p)-n)//h+1; i=np.arange(n)[None]+h*np.arange(k)[:,None]; return np.fft.rfft(p[i]*w,axis=1),w,len(p)
def istft(F,w,n,h,L,N):
    y=np.zeros(L); s=np.zeros(L); f=np.fft.irfft(F,n,axis=1)*w
    for r in range(n//h): # overlap-add in non-overlapping sets
        a=f[r::n//h]; k=len(a); o=r*h; y[o:o+k*n]+=a.reshape(-1); s[o:o+k*n]+=np.tile(w*w,k)
    return (y/np.maximum(s,1e-3))[n:n+N]
def vivid(x,kind,most=17):
    t=T.get(kind)
    if t is None: return x
    n=512; h=128; R=np.random.default_rng(3); f=np.fft.rfftfreq(n,1/SR); out=[]
    for c in range(x.shape[1]):
        F,w,L=stft(x[:,c].astype(np.float64),n,h); P=np.abs(F)**2; e=P.sum(1); A=P[e>e.max()*1e-3].mean(0) if (e>e.max()*1e-3).any() else P.mean(0)
        A=np.convolve(np.pad(A,3,'edge'),np.ones(7)/7,'valid'); m=A[(f>=300)&(f<2000)].mean(); lv=10*np.log10(A/m+1e-14); want=np.interp(np.log2(np.maximum(f,60)),np.log2([1400,*FC,22000]),[0,*t,t[-1]-8])
        # real content up to the point where the recording falls away
        ok=np.where((lv>want-most-4)&(lv>-46))[0]; top=min(20000,max(2400,f[ok[-1]] if len(ok) else 2400)); bad=np.where((f>2000)&(lv<want-most-4))[0]
        if len(bad): top=min(top,max(2400,f[bad[0]]))
        gain=np.where(f>1400,np.clip(want-lv,-3,most),0); gain=np.convolve(np.pad(gain,4,'edge'),np.ones(9)/9,'valid'); G=F*10**(gain/20)
        # above that: copies of the band below, following its every attack, shaped to the natural slope
        kt=int(round(top/(SR/n))); k0=max(4,int(kt*.5)); band=G[:,k0:kt]; B=band.shape[1]; Q=np.zeros_like(F)
        if kt<n//2-4:
            pos=kt
            while pos<n//2+1:
                m2=min(B,n//2+1-pos); Q[:,pos:pos+m2]=band[:,:m2]*np.exp(1j*2*np.pi*R.random((1,m2))); pos+=m2
            q=(np.abs(Q[e>e.max()*1e-3])**2).mean(0); q=np.convolve(np.pad(q,6,'edge'),np.ones(13)/13,'valid'); Q*=np.sqrt(m*10**(want/10)/np.maximum(q,1e-18))*(np.arange(n//2+1)>=kt)
            fade=np.clip((kt-np.arange(n//2+1))/6,0,1); G=G*fade+Q*np.clip((np.arange(n//2+1)-kt+6)/6,0,1)
        out.append(istft(G,w,n,h,L,len(x)))
    return np.stack(out,1).astype(np.float32)
