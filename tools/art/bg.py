import numpy as np
from PIL import Image
from engine import *
from fields import crown
W,H,HZ=320,180,70
def field():
    Y,X=np.mgrid[0:H,0:W].astype(float);out=np.zeros((H,W,3))
    P=[rgb(c) for c in('#0d2529','#123236','#194445','#235a55','#337466','#4f9478','#7bb58c','#b2d5a4','#e2eec0')]
    def pick(v,pal=P): i=np.clip(np.floor(v*len(pal)),0,len(pal)-1).astype(int);return np.array(pal)[i]
    # 霧の奥の光
    d=np.hypot((X-150)/1.7,(Y-52));out[:]=pick(np.clip(.98-d/105+.05*(vnoise(X/14,Y/7,2)-.5),0,.99))
    rng=np.random.RandomState(4)
    def trunk(cx,w,base,pal,lean,seed,roots):
        c=cx+lean*(base-Y)/base+1.3*np.sin(Y/11+seed);flare=roots*np.exp(-(base-Y)/5.)+1.2*np.exp(-Y/9.);hw=w/2+flare
        u=(X-c)/hw;m=(np.abs(u)<1)&(Y<=base+vnoise(X/3,X*0+seed,seed)*2);bark=(vnoise((X-c)/1.3,Y/9,seed)-.5)*.42
        v=.62-.5*u+bark-.1*(np.abs(u)>.8);col=pick(np.clip(v,0,.99),pal);out[m]=col[m]
    far=[P[4],P[4],P[5],P[5]];mid=[P[2],P[2],P[3],P[4]]
    for i in range(17): trunk(6+i*19.5+rng.rand()*9,3.5+rng.rand()*2.5,HZ-5,far if abs(6+i*19.5-150)>45 else[P[5],P[5],P[6],P[6]],rng.rand()*6-3,i,1)
    for x in(20,62,108,205,246,292): trunk(x+rng.rand()*5,8+rng.rand()*3,HZ-1,mid,rng.rand()*8-4,30+x,3)
    # 遠景の遺跡（拱門）
    s=Scene(W,H);st=s.ramp('#1f3f42','#2f5a55','#4a786a','#73997e','#a3bd94','#d3dcae');ms=s.ramp('#1a4038','#2a5f45','#4a8a52','#86b765')
    t=lambda A,B:vnoise(A*.6,B*.6,5)*.8
    for x,top in((128,30),(172,24)):
        for k,y in enumerate(range(top,HZ,8)): s.ell(x+(k%2)*.6,y+4.6,8.2,7.6,st,z0=0,tex=t,group=1000+x*10+k,clip=lambda A,B,y=y,x=x,k=k:(B>y)&(B<y+7.6)&(abs(A-x-(k%2)*.8)<5.6),depth=4.5)
        s.poly([(x-7,HZ-3),(x+7,HZ-3),(x+7.6,HZ+1.6),(x-7.6,HZ+1.6)],st,n=(-.3,-.5,1),z0=8)
    for k in range(9):
        a=np.pi*(1-k/9.);b=np.pi*(1-(k+1)/9.)
        if k in(1,2):continue
        c0=(150+22*np.cos(a),26-17*np.sin(a));c1=(150+22*np.cos(b),26-17*np.sin(b));e0=(150+31*np.cos(a),26-25*np.sin(a));e1=(150+31*np.cos(b),26-25*np.sin(b))
        s.poly([c0,c1,e1,e0],st,n=(np.cos(a)*.6-.2,-np.sin(a)*.5,1),z0=9,group=2000+k)
    m=lambda A,B:vnoise(A*.8,B*.8,9)*2
    for x,y,a,b in((172,24,6,2.4),(181,18,3,5),(128,31,6,2),(125,38,2,6),(176,50,2,7),(163,7,8,2.4)): s.ell(x,y,a,b,ms,z0=12,tex=m,group=3000)
    im=np.array(s.render(amb=.26,gain=.8,outline=False));mk=im[...,3]>0;out[mk]=im[...,:3][mk]
    # 光の筋
    for x0,w,a in((96,13,.17),(134,20,.2),(178,10,.15),(222,15,.13)):
        q=X-(x0+(HZ-Y)*.55);m=(np.abs(q)<w/2*(.6+Y/HZ*.7))&(Y<HZ+8);out[m]=out[m]*(1-a)+rgb('#eef5c8')*a
    # 地面
    g=[rgb(c) for c in('#101f1d','#1a302a','#274536','#3a6042','#56804c','#7fa35a','#b3c873')];stn=[rgb(c) for c in('#232f35','#36474a','#516562','#73877a','#9dac91','#c9cfa9')]
    e=HZ+1.5*np.sin(X/17)+vnoise(X/5,X*0,3)*2.4;G=Y>=e;dep=np.maximum(Y-HZ+9,1);px_=(X-150)*46/dep;pz=1250/dep
    n=vnoise(px_/7,pz/3.2,11)*.55+vnoise(px_/2.4,pz/1.1,12)*.45;glow=np.clip(1-np.hypot((X-158)/150,(Y-94)/40),0,1)
    v=.12+.42*glow+.55*(n-.42);out[G]=pick(np.clip(v,0,.99),g)[G]
    # 石畳
    row=np.floor(pz/4.6);off=(row%2)*6.5;cu=(px_+off)/13;fu=cu-np.floor(cu);fz=pz/4.6-row;cid=vnoise(np.floor(cu)*3.7,row*5.1,21)
    path=np.abs(px_+4*np.sin(pz/9))<46+8*(vnoise(pz/3,pz*0,8)-.5);keep=(vnoise(px_/9,pz/5,31)*.7+cid*.3)>.36
    joint=(fu<.07)|(fz<.12);lite=((fu>=.07)&(fu<.15))|(fz>.86);sv=.2+.36*glow+.34*(cid-.4)+.18*(n-.5)+.13*lite
    S=G&path&keep&(Y>HZ+4);out[S&~joint]=pick(np.clip(sv,0,.99),stn)[S&~joint];out[S&joint]=g[1]
    # 草むら
    for i in range(150):
        x=rng.randint(2,W-3);y=rng.randint(HZ+1,H-1);u=(x-150)*46/(y-HZ+9)
        if abs(u)<44 and rng.rand()<.86: continue
        h=2+int((y-HZ)/16)+rng.randint(0,2);b=glow[y,x]
        for dx,hh in((-1,h-1),(0,h),(1,h-1),(2,h-2)):
            for k in range(max(0,hh)):
                yy,xx=y-k,x+dx+(k>1)*(dx>0)-(k>1)*(dx<0)
                if 0<=yy<H and 0<=xx<W: out[yy,xx]=g[min(6,int(1+k*1.2+b*3))]
    # 前景の樹冠と幹
    nz=vnoise(X/5.5,Y/4.5,41)*.6+vnoise(X/2.2,Y/2,42)*.4;edge_=np.minimum(X,W-X);lim=9+15*np.clip(1-edge_/110,0,1)+17*(vnoise(X/13,X*0,43)-.4);cn=Y<lim+6*(nz-.5)
    lf=[rgb(c) for c in('#0a1a1c','#10292a','#173c33','#22563c','#3a7a45','#64a050')];lv=.08+.62*(nz-.2)+.22*np.clip(1-np.abs(X-150)/110,0,1)-.012*(lim-Y);out[cn]=pick(np.clip(lv,0,.99),lf)[cn]
    dk=[rgb(c) for c in('#0a1518','#0f2022','#17302f','#24473f')]
    trunk(-1,26,102,dk,-4,77,9);trunk(W+1,24,98,dk,4,78,9)
    out=np.vstack([crown(np.array(lf),13,41),out]) # 縦長の画面で表示する樹冠
    im=Image.fromarray(np.clip(out,0,255).astype(np.uint8)).quantize(56,method=0,dither=0).convert('RGB');return im
if __name__=='__main__': field().save('../../assets/bg_battle.png')
