# 地下2階から地下5階の戦闘背景（320×300。上の120行は、縦長の画面で表示する樹冠）。地下1階は bg.py
import numpy as np
from PIL import Image
from engine import *
W,H,UP=320,180,120
Y,X=np.mgrid[0:H,0:W].astype(float)
def C(s): return np.array([rgb(c) for c in s.split()])
def pick(v,p): return p[np.clip(np.floor(v*len(p)),0,len(p)-1).astype(int)]
def fb(sx,sy,seed): return vnoise(X/sx,Y/sy,seed)*.6+vnoise(X*2.1/sx,Y*2.1/sy,seed+1)*.4
def trunk(o,cx,w,base,p,lean=0,seed=0,roots=2,top=0,dark=0.):
    """幹。根元に向かって広がる"""
    c=cx+lean*(base-Y)/base+1.6*np.sin(Y/11+seed);hw=w/2+roots*np.exp(-(base-Y)/6.)+w*.12*np.exp(-np.maximum(Y-top,0)/9.);u=(X-c)/hw;m=(np.abs(u)<1)&(Y<=base+vnoise(X/3,X*0+seed,seed)*2)&(Y>=top)
    v=.62-.46*u+(vnoise((X-c)/1.4,Y/9,seed)-.5)*.5-.12*(np.abs(u)>.8)-dark;o[m]=pick(np.clip(v,0,.99),p)[m];return m
def rays(o,l,color,hz):
    for x0,w,a,s in l: q=X-(x0+(hz-Y)*s);m=(np.abs(q)<w/2*(.5+Y/hz*.7))&(Y<hz+10);o[m]=o[m]*(1-a)+rgb(color)*a
def canopy(o,p,depth=13,seed=41,light=150,dip=17):
    TOP[0]=crown(p,depth,seed,light)
    nz=vnoise(X/5.5,Y/4.5,seed)*.6+vnoise(X/2.2,Y/2,seed+1)*.4;edge=np.minimum(X,W-X);lim=depth-4+15*np.clip(1-edge/110,0,1)+dip*(vnoise(X/13,X*0,seed+2)-.4);m=Y<lim+6*(nz-.5);v=.08+.62*(nz-.2)+.26*np.clip(1-np.abs(X-light)/110,0,1)-.012*(lim-Y);o[m]=pick(np.clip(v,0,.99),p)[m]
TOP=[None]
def crown(p,depth=13,seed=41,light=150,dip=17):
    """絵の上端より上に続く樹冠。縦長の画面では、行動順の表示の背景になる"""
    y,x=np.mgrid[-UP:0,0:W].astype(float);nz=vnoise(x/5.5,y/4.5,seed)*.6+vnoise(x/2.2,y/2,seed+1)*.4;big=vnoise(x/24,y/15,seed+5);lit=np.clip(1-np.abs(x-light)/130,0,1)
    v=.08+.62*(nz-.2)+.26*lit-.012*np.clip(depth-y,0,24)+.34*(big-.5)-.10*np.clip(-y/UP,0,1);return pick(np.clip(v,0,.99),p)
def put(o,s,**k):
    im=np.array(s.render(outline=k.pop('outline',False),**k));m=im[...,3]>0;o[m]=im[...,:3][m]
def ground(o,hz,p,glow,seed=11,amp=.55):
    """奥行きのある地面。戻り値は、奥行き方向の座標"""
    e=hz+1.5*np.sin(X/17)+vnoise(X/5,X*0,3)*2.4;G=Y>=e;d=np.maximum(Y-hz+9,1);gx=(X-150)*46/d;gz=1250/d;n=vnoise(gx/7,gz/3.2,seed)*.55+vnoise(gx/2.4,gz/1.1,seed+1)*.45;o[G]=pick(np.clip(.12+.42*glow+amp*(n-.42),0,.99),p)[G];return G,gx,gz,n
def tiles(o,G,gx,gz,n,p,glow,joint,sx=13,sz=4.6,wide=60,keep=1.,base=.2):
    row=np.floor(gz/sz);cu=(gx+(row%2)*sx/2)/sx;fu=cu-np.floor(cu);fz=gz/sz-row;cid=vnoise(np.floor(cu)*3.7,row*5.1,21);path=np.abs(gx+3*np.sin(gz/9))<wide;k=(vnoise(gx/9,gz/5,31)*.7+cid*.3)<keep;j=(fu<.06)|(fz<.12);lite=((fu>=.06)&(fu<.14))|(fz>.87)
    m=G&path&k;o[m&~j]=pick(np.clip(base+.4*glow+.3*(cid-.4)+.2*(n-.5)+.12*lite,0,.99),p)[m&~j];o[m&j]=rgb(joint)
def sprinkle(o,rng,n,y0,cols,sz=1,x0=0,x1=W):
    for _ in range(n): x=rng.randint(x0+2,x1-3);y=rng.randint(y0,H-1);c=rgb(cols[rng.randint(len(cols))]);o[y,x:x+1+rng.randint(0,2)*sz]=c
def pillar(s,x,top,base,r,st,t,z=0,cap=True,g=0,broken=False):
    k=0
    for y in np.arange(top,base,8): s.ell(x,y+4.4,r*1.25,8,st,z0=z,tex=t,group=5000+g*100+k,clip=lambda A,B,y=y:(B>y)&(B<y+7.8)&(np.abs(A-x)<r)&((not broken)|(B>top+3*np.sin(A*1.3))),depth=r*.8);k+=1
    s.poly([(x-r*1.4,base-3),(x+r*1.4,base-3),(x+r*1.6,base+2.6),(x-r*1.6,base+2.6)],st,n=(-.3,-.5,1),z0=z+8)
    if cap and not broken: s.poly([(x-r*1.6,top-4),(x+r*1.6,top-4),(x+r*1.25,top+1),(x-r*1.25,top+1)],st,n=(-.3,-.4,1),z0=z+8)
def quant(o,n=64): return Image.fromarray(np.clip(np.vstack([TOP[0],o]),0,255).astype(np.uint8)).quantize(n,method=0,dither=0).convert('RGB')

def mere():  # 霧雨の水郷
    hz=72;sky=C('#0d2832 #12343f #1a4852 #276470 #3a868c #58a8a6 #86cac0 #bce4d4 #e8f8ec');o=pick(np.clip(.98-np.hypot((X-148)/1.8,Y-50)/104+.05*(vnoise(X/14,Y/7,2)-.5),0,.99),sky);rng=np.random.RandomState(4)
    for i in range(15): trunk(o,4+i*22+rng.rand()*9,3+rng.rand()*2.6,hz-2,sky[[4,4,5,5]] if abs(4+i*22-148)>48 else sky[[5,5,6,6]],rng.rand()*6-3,i,2)
    for x in(24,66,104,206,250,296): trunk(o,x+rng.rand()*5,8+rng.rand()*3,hz+1,sky[[1,2,2,3]],rng.rand()*8-4,30+x,6)
    s=Scene(W,H);st=s.ramp('#1a3c48','#285862','#427c80','#6ca49c','#a2ccb4','#d8ecca');ms=s.ramp('#164038','#256248','#46905a','#86bc6c');t=lambda A,B:vnoise(A*.6,B*.6,5)*.8
    pillar(s,122,26,hz,5.6,st,t,cap=False,g=1);pillar(s,176,34,hz,5.6,st,t,g=2,broken=True)
    for k in range(9):
        a=np.pi*(1-k/9.);b=np.pi*(1-(k+1)/9.)
        if k>5: continue
        P=lambda q,r,v:(149+r*np.cos(q),25-v*np.sin(q));s.poly([P(a,22,15),P(b,22,15),P(b,32,23),P(a,32,23)],st,n=(np.cos(a)*.6-.2,-np.sin(a)*.5,1),z0=9,group=2000+k)
    m=lambda A,B:vnoise(A*.8,B*.8,9)*2
    for x,y,a,b in((122,20,7,2.6),(118,34,2,6),(148,2,9,2),(177,36,5,2),(180,46,2,6)): s.ell(x,y,a,b,ms,z0=12,tex=m,group=3000)
    put(o,s,amb=.28,gain=.8);rays(o,((92,14,.16,.5),(132,22,.18,.5),(186,11,.14,.5),(232,16,.12,.5)),'#e8faec',hz)
    # 水面。景色を上下に反転し、波で横にずらす
    G=Y>=hz;src=np.clip(2*hz-Y-1,0,hz-1).astype(int);dp=np.maximum(Y-hz,0);sh=np.round(np.sin(Y*1.9)*dp*.09+np.sin(Y*.7+X/30)*1.6).astype(int);r=o[src,np.clip(X.astype(int)+sh,0,W-1)];tone=rgb('#1a5560');k=np.clip(.36+dp/120,0,.66)[...,None];o[G]=(r*(1-k)+tone*k)[G]
    pz=900/(dp+7);wv=vnoise((X-150)*30/(dp+7)/5,pz*1.7,6);o[G&(wv>.80)]=rgb('#9ad8d0');o[G&(wv>.74)&(wv<=.80)]=rgb('#4e9a9c')
    # 手前の浅瀬と石
    glow=np.clip(1-np.hypot((X-152)/160,(Y-96)/40),0,1);gp=C('#0f2a30 #17403f #245a50 #3c7a62 #64a07c #a0c898');n=fb(26,7,51);shore=(Y>86+10*(vnoise(X/22,X*0,52)-.5)+7*np.cos((X-150)/60))&(n>.34);d=np.maximum(Y-hz+9,1);gx=(X-150)*46/d;gz=1250/d;g=vnoise(gx/6,gz/2.6,11)*.6+vnoise(gx/2,gz,12)*.4;o[shore]=pick(np.clip(.1+.5*glow+.6*(g-.42),0,.99),gp)[shore]
    ed=shore&~np.roll(shore,1,0);o[ed]=rgb('#b8e8d8');tiles(o,shore,gx,gz,g,C('#1c3440 #2c4c56 #46707a #6e9894 #a2c4b0 #d4e4c8'),glow,'#14303a',13,4.6,58,.62,.16)
    s=Scene(W,H);lf=s.ramp('#0f3a34','#1c5e48','#38905c','#74c478','#c4eca0');fl=s.ramp('#7a2a6c','#d060a0','#ffa8cc','#fff0f4');rk=s.ramp('#142c36','#24464e','#3f6a6c','#6c9688','#acc8a4')
    for x,y,a in((22,88,9),(38,92,7),(9,96,8),(300,86,9),(286,90,6),(312,93,8),(66,82,6),(238,82,6),(210,79,4),(94,79,4)): s.ell(x,y,a,a*.3,lf,z0=1,depth=1,tex=lambda A,B,x=x,y=y:np.cos(np.arctan2((B-y)*3,A-x)*7)*.3)
    for x,y in((22,84),(301,82),(66,79.6)):
        for dx,h in((-5,3),(5,3),(-3,6),(3,6),(0,7)): s.path([(x,y+1),(x+dx*.8,y-h*.5),(x+dx,y-h)],1.7,.4,fl,z0=5)
    for x,y,a,b in((5,122,14,8),(316,124,16,9),(44,84,6,3),(262,80,5,3)): s.ell(x,y,a,b,rk,z0=2,tex=t);s.ell(x,y-b*.6,a*.8,b*.36,ms,z0=9,tex=m)
    put(o,s,amb=.3,gain=.82);sprinkle(o,rng,46,90,['#8cc88c','#5aa07c'])
    canopy(o,C('#08181e #0d262c #133a3c #1c544c #34785e #5ca07a'),11,41);dk=C('#08161c #0c2129 #143038 #20484c');trunk(o,-1,24,102,dk,-4,77,9);trunk(o,W+1,22,98,dk,4,78,9)
    for x in(34,47,270,288,61,255): 
        L=20+int(14*vnoise(np.array(x*1.),np.array(2.),3));o[14:14+L,x]=rgb('#1c544c');o[14:14+L:4,x+1]=rgb('#3c8468')
    return quant(o)

def burrow():  # 朽葉の根窟
    hz=71;sky=C('#24121c #3c1c20 #5c2c24 #84422a #b0622e #d88a3c #f2b454 #fcd884 #fff4c4');o=pick(np.clip(1.0-np.hypot((X-150)/1.7,(Y-50))/92+.06*(vnoise(X/14,Y/7,2)-.5),0,.99),sky);rng=np.random.RandomState(9)
    for i in range(13): trunk(o,14+i*24+rng.rand()*9,3.4+rng.rand()*3,hz-3,sky[[4,4,5,5]] if abs(14+i*24-150)>46 else sky[[5,6,6,7]],rng.rand()*8-4,i,2)
    # 遠景の紅葉
    n=fb(9,6,61);lim=30+14*(vnoise(X/18,X*0,62)-.5)-14*np.exp(-((X-150)/46)**2);m=(Y<lim)&(n>.36);o[m]=pick(np.clip(.2+n*.62+.3*np.exp(-((X-150)/70)**2),0,.99),C('#6a2020 #9c3820 #cc5c24 #ec8c34 #fcc058 #ffe49c'))[m]
    for x in(38,84,216,262): trunk(o,x+rng.rand()*5,10+rng.rand()*4,hz+1,sky[[1,1,2,3]],rng.rand()*10-5,30+x,7)
    rays(o,((104,14,.2,.5),(142,22,.22,.5),(190,11,.16,.5)),'#fff0b8',hz)
    s=Scene(W,H);bk=s.ramp('#1c0f18','#331c22','#54302c','#7e4a34','#ae7444','#dca864');am=s.ramp('#8a3408','#d8701c','#ffac34','#ffe07c','#ffffff');t=lambda A,B:np.cos(A*.9+B*.5)*.4+vnoise(A*.4,B*.4,5)*1.5
    # 天井から地面へ渡る太い根
    for p,a,b,z in(([(72,-6),(66,18),(78,44),(64,68),(48,76)],9,5,0),([(228,-6),(238,20),(226,46),(242,68),(262,75)],9.6,5,0),([(66,18),(96,8),(130,2),(156,-4)],5,3,1),([(238,20),(208,9),(182,3),(160,-4)],5,3,1),([(78,44),(92,58),(96,72)],3.6,2.2,2),([(226,46),(212,60),(206,73)],3.6,2,2),([(40,-4),(30,24),(36,50),(18,76)],6,4,-2),([(284,-4),(296,26),(286,52),(306,76)],6,4,-2)): s.path(p,a,b,bk,z0=z*3,tex=t)
    for x,y,a in((70,30,3.4),(233,34,3.8),(82,52,2.6),(222,56,2.4),(33,44,2.8),(290,46,2.8)): s.ell(x,y,a,a*1.5,am,z0=20,bias=.1)
    put(o,s,amb=.25,gain=.82)
    glow=np.clip(1-np.hypot((X-156)/150,(Y-92)/42),0,1);G,gx,gz,n=ground(o,hz,C('#20101a #3a1c20 #5c2c24 #84442a #ae6432 #d49044 #f4c468'),glow,amp=.7);tiles(o,G&(Y>hz+4),gx,gz,n,C('#2c1c24 #48302f #6a4a3e #8e6a50 #b8946c #dcc090'),glow,'#24141a',13,4.6,50,.46,.16)
    s=Scene(W,H);lf=s.ramp('#5c1820','#a03420','#dc6a28','#f8a83c','#ffe080');bk=s.ramp('#1c0f18','#331c22','#54302c','#7e4a34','#ae7444')
    for p,a in(([(0,96),(22,90),(48,95),(70,88)],4.6),([(320,94),(296,88),(270,94),(248,86)],4.6),([(0,122),(26,116),(40,126)],6),([(320,124),(292,117),(280,127)],6)): s.path(p,a,1.2,bk,z0=0,tex=t)
    for i in range(64):
        x=rng.randint(0,W);y=rng.randint(hz+6,H);k=.5+(y-hz)/70
        if abs((x-150)/(y-hz+9))<1.1 and rng.rand()<.75: continue
        a=rng.rand()*6
        for q in range(3): s.cap((x,y),(x+np.cos(a+q*2.09)*2.6*k,y+np.sin(a+q*2.09)*1.2*k),1.1*k,.3,lf,z0=9+i*.01,group=100+i,bias=((i*7)%5-2)*.08)
    put(o,s,amb=.3,gain=.82)
    for x,y in((92,20),(118,52),(196,44),(174,24),(212,64),(134,66),(246,14),(58,60)): o[y,x:x+3]=rgb('#ffd070');o[y+1,x+1:x+3]=rgb('#e8742c')
    canopy(o,C('#1c0c16 #38141c #641e1e #983420 #cc5c28 #f09c40'),10,47,dip=20);dk=C('#160a14 #26121a #3c1e22 #5a302a');trunk(o,-1,26,102,dk,-4,77,9);trunk(o,W+1,24,98,dk,4,78,9);return quant(o)

def shrine():  # 月影の祭殿
    hz=72;sky=C('#070918 #0c1028 #121a3c #1b2856 #283c78 #3c58a0 #5c80c8 #90b4ec');d=np.hypot(X-152,Y-34);o=pick(np.clip(.86-d/128+.10*(fb(30,9,2)-.5),0,.99),sky);rng=np.random.RandomState(5)
    for i in range(130):
        x,y=rng.randint(0,W),rng.randint(0,62)
        if np.hypot(x-152,y-34)>34: o[y,x]=rgb(('#ffffff','#a8c4f8','#6484cc')[rng.randint(3)])
    # 月。左下に影の海
    m=d<25;mo=C('#8890c4 #b4bce0 #dce0f0 #f6f6f4 #ffffff');v=.62-.2*((X-152)*.4+(Y-34)*.6)/25*1.1+.35*(fb(9,8,71)-.5);o[m]=pick(np.clip(v,0,.99),mo)[m];o[(d>=25)&(d<26.4)]=rgb('#c8d8ff');h=(d>=26.4)&(d<37);o[h]=o[h]*.74+rgb('#90b4ec')*.26;h=(d>=37)&(d<50);o[h]=o[h]*.88+rgb('#90b4ec')*.12
    c=(np.abs(Y-52-3*np.sin(X/21))<2.4+2*fb(26,8,73))&(X>90)&(X<230);o[c]=o[c]*.5+rgb('#3c58a0')*.5
    m=Y>hz-9-9*vnoise(X/9,X*0,75)-6*vnoise(X/3,X*0,76);o[m]=rgb('#121a3c');m=Y>hz-3-6*vnoise(X/6,X*0,77);o[m]=rgb('#0c1028')
    s=Scene(W,H);st=s.ramp('#0e1230','#1c2448','#303c68','#50608c','#8494b8','#c4d0e4','#f0f4f8');gd=s.ramp('#3c2824','#80602c','#cca048','#f8e08c');fl=s.ramp('#2c6cf0','#6cc0ff','#d0f4ff','#ffffff');t=lambda A,B:vnoise(A*.5,B*.5,5)*.9
    for x,top,r in((104,26,4.6),(200,26,4.6),(72,14,6),(232,14,6),(30,-4,8),(274,-4,8)): pillar(s,x,top,hz+(r-4.6)*2.6,r,st,t,z=r*3,g=int(x))
    s.poly([(94,16),(210,16),(206,22.6),(98,22.6)],st,n=(-.1,-.3,1),z0=24);s.poly([(90,11),(214,11),(211,16.4),(93,16.4)],st,n=(-.1,-.8,1),z0=26)
    for x in range(102,206,10): s.ell(x,19,1.7,1.7,gd,z0=30)
    s.poly([(152,1),(172,11),(132,11)],st,n=(-.1,-.5,1),z0=25);s.ell(152,7.6,2.6,2.6,gd,z0=30)
    for i in range(4): s.poly([(116-i*7,hz-6+i*3),(188+i*7,hz-6+i*3),(188+i*7,hz-3+i*3),(116-i*7,hz-3+i*3)],st,n=(-.1,-.7 if i%2 else -.5,1),z0=20+i,bias=-.05*(i%2))
    for x,y,r in((88,hz-1,1),(216,hz-1,1),(51,hz+3,1.3),(253,hz+3,1.3)):
        s.cap((x,y+5*r),(x,y-7*r),1.6*r,1.3*r,st,z0=30);s.ell(x,y-8*r,3.6*r,1.6*r,gd,z0=32);s.path([(x,y-8.4*r),(x-1.2*r,y-12*r),(x+.4*r,y-17*r)],2.5*r,.4,fl,z0=36,bias=.12)
    put(o,s,amb=.26,gain=.84)
    glow=np.clip(1-np.hypot((X-152)/120,(Y-94)/44),0,1);G,gx,gz,n=ground(o,hz+4,C('#080b1c #0e1430 #182248 #263664 #3c5490 #6484c4'),glow,amp=.4);tiles(o,G,gx,gz,n,C('#0e1430 #1a2448 #2a3a68 #44588c #6c86b8 #a8c0e4 #e0ecfc'),glow,'#080c20',16,5.4,80,.86,.12)
    # 床に映る月と、灯の明かり
    q=np.hypot((X-152)/2.6,(Y-90)/1.);r=G&(q<14)&(np.mod(Y,3)<2);o[r]=o[r]*.62+rgb('#dce8ff')*.38
    for x,y in((51,84),(253,84),(88,80),(216,80)): q=np.hypot((X-x)/2.4,Y-y);r=G&(q<9);o[r]=o[r]*.74+rgb('#4c9cff')*.26
    # 床の樹紋
    e=np.hypot(gx,(gz-23)*1.5);r=G&((np.abs(e-33)<.8)|(np.abs(e-27)<.6));o[r]=o[r]*.45+rgb('#6cc8ff')*.55
    for i in range(26):
        x,y=rng.randint(8,W-8),rng.randint(20,H-8);o[y,x]=rgb('#c4ecff');o[y+1,x]=rgb('#4c88d8')
    canopy(o,C('#05070f #0a0d20 #111736 #1b2650 #2e4078 #4c68ac'),7,53,dip=18);dk=C('#04060e #080b1a #10142c #1c2444');trunk(o,-3,22,102,dk,-4,77,9);trunk(o,W+3,20,98,dk,4,78,9);return quant(o)

def _gold(o,rng,hz,seed,cx=150,spread=90,lim0=34):
    n=fb(8,5.5,seed);lim=lim0+16*(vnoise(X/17,X*0,seed+1)-.5)+10*np.cos((X-cx)/spread*1.6);m=(Y<lim)&(n>.33);o[m]=pick(np.clip(.12+n*.78+.16*np.exp(-((X-cx)/70)**2)-.004*(lim-Y),0,.99),C('#8c6428 #b88830 #dcb044 #f2cc64 #fce698 #fffad4'))[m]
def sanctum():  # 樹心の聖域
    hz=72;sky=C('#8a9c84 #a0b490 #bccc9c #d8dea8 #eeecba #fbf6d4 #ffffff');o=pick(np.clip(1.02-np.hypot((X-150)/1.9,Y-46)/112+.05*(vnoise(X/14,Y/7,2)-.5),0,.99),sky);rng=np.random.RandomState(6);bk=C('#8c6c50 #ac8c68 #ccb088 #e8d4a8')
    for i in range(11): trunk(o,16+i*28+rng.rand()*9,3.4+rng.rand()*3,hz-3,C('#b8b890 #ccc89c #e0daae #eee8c0'),rng.rand()*8-4,i,2)
    trunk(o,150,30,hz+1,bk,2,5,15);
    for a,b,w in(((146,34),(104,10),4),((154,30),(200,8),4),((150,24),(136,-4),4.6),((153,24),(172,-4),4.6)):
        L=60
        for i in range(L+1): x,y=a[0]+(b[0]-a[0])*i/L,a[1]+(b[1]-a[1])*i/L+6*np.sin(i/L*3.1);r=w*(1-i/L*.6);m=np.hypot(X-x,Y-y)<r;o[m]=bk[1 if i%9<4 else 2]
    _gold(o,rng,hz,61)
    rays(o,((90,16,.26,.5),(134,24,.3,.5),(188,12,.22,.5),(232,16,.2,.5)),'#fffbe0',hz)
    s=Scene(W,H);st=s.ramp('#5c6078','#868ca2','#b0b6c0','#d4d6d4','#f0efe4','#ffffff');gd=s.ramp('#8a5a24','#c89434','#f4cc58','#fff4b4');iv=s.ramp('#3c5c30','#5c8840','#8cb450','#c8dc78');t=lambda A,B:vnoise(A*.5,B*.5,5)*.7
    for x,top,r,b in((100,24,4.4,0),(202,24,4.4,1),(66,10,6,0),(238,10,6,0),(24,-6,8,0),(282,-6,8,0)):
        pillar(s,x,top+(18 if b else 0),hz+(r-4.4)*2.6,r,st,t,z=r*3,g=int(x),broken=bool(b))
        if not b: s.cap((x-r*1.3,top+1.6),(x+r*1.3,top+1.6),1,1,gd,z0=r*3+14)
        s.path([(x-r*.8,top+20),(x+r*.6,top+28),(x-r*.7,top+38),(x+r*.5,hz-6)],1.5,.9,iv,z0=r*3+12,tex=lambda A,B:np.cos(A*2+B*2)*.5)
    for x0,x1,y in((60,107,6),(18,73,-6),(231,290,-6)): s.poly([(x0,y),(x1,y+13 if y>0 else y),(x1,y+19 if y>0 else y+7),(x0,y+7)],st,n=(-.1,-.35,1),z0=30)
    put(o,s,amb=.3,gain=.8)
    glow=np.clip(1-np.hypot((X-154)/160,(Y-94)/46),0,1);G,gx,gz,n=ground(o,hz,C('#4c6c44 #648a4c #84a858 #a8c468 #ccdc84 #ecf0ac'),glow,amp=.5);tiles(o,G&(Y>hz+3),gx,gz,n,C('#7c8498 #9ca4b0 #bcc2c4 #d8dad2 #eeece0 #fffdf4'),glow,'#8a9080',16,5.2,62,.80,.14)
    e=np.abs(np.abs(gx+3*np.sin(gz/9))-50);r=G&(e<1.6)&(Y>hz+3);o[r]=rgb('#e4bc50')
    for i in range(120):
        x=rng.randint(2,W-4);y=rng.randint(hz+3,H-1)
        if abs((x-150)*46/(y-hz+9))<60 and rng.rand()<.9: continue
        c=('#ffffff','#fff0a0','#ffc8d8')[rng.randint(3)];o[y,x]=rgb(c);o[min(H-1,y+1),x]=rgb('#6c9048')
    for i in range(34): x,y=rng.randint(8,W-8),rng.randint(18,H-6);o[y,x:x+2]=rgb(('#ffe88c','#fffbe0','#f0c450')[rng.randint(3)])
    canopy(o,C('#6c4c20 #94702c #c09a3c #e4c258 #f8e288 #fffac8'),8,57,dip=18);dk=C('#54402c #705840 #907458 #b49874');trunk(o,-3,22,102,dk,-4,77,9);trunk(o,W+3,20,98,dk,4,78,9);return quant(o)

def heartwood():  # 地下5階の最奥。大樹の幹の内側に、琥珀の光が脈打つ
    hz=74;o=pick(np.clip(.92-np.hypot((X-168)/1.5,Y-42)/96+.10*(fb(18,12,2)-.5),0,.99),C('#0e0a18 #1a1022 #2c1828 #48242a #70382c #a0582e #d08838 #f4bc54 #ffe898'));rng=np.random.RandomState(12)
    s=Scene(W,H);bk=s.ramp('#130c18','#251724','#3e262c','#5e3c34','#865a40','#b48250','#e4b870');am=s.ramp('#8a3408','#d8701c','#ffac34','#ffe07c','#fffbe0','#ffffff');t=lambda A,B:np.cos(A*.55+np.cos(B*.13)*1.8)*1.1+vnoise(A*.35,B*.12,5)*1.8
    # 大樹の内壁。うねる根が左右から中央の光を囲む
    for p,a,b,z in(([(150,-8),(128,14),(120,40),(98,62),(60,76)],13,8,3),([(186,-8),(206,14),(214,40),(236,62),(276,76)],13,8,3),([(110,-8),(88,16),(82,42),(50,60),(8,70)],15,10,0),([(226,-8),(248,16),(254,42),(286,60),(324,70)],15,10,0),([(60,-8),(46,20),(36,44),(-4,58)],18,14,-3),([(272,-8),(288,20),(296,44),(326,58)],18,14,-3),([(168,-10),(160,6),(150,16),(152,28)],5,1.4,8),([(168,-10),(178,8),(188,18),(184,32)],5,1.4,8),([(134,30),(146,44),(142,60),(130,74)],4.6,3,6),([(200,30),(190,46),(196,62),(208,75)],4.6,3,6)): s.path(p,a,b,bk,z0=z*3,tex=t)
    # 琥珀の筋
    for p in([(104,34),(92,48),(70,60),(52,66)],[(222,30),(232,46),(256,60),(280,67)],[(66,10),(60,30),(44,46)],[(268,8),(276,30),(294,46)],[(126,12),(116,30),(108,44)],[(208,10),(218,24),(222,36)]): s.path(p,1.7,.6,am,z0=30,bias=.05)
    for x,y,a in((92,48,3.6),(232,46,3.6),(60,30,4),(276,30,4),(116,26,3),(212,18,3)): s.ell(x,y,a,a*1.5,am,z0=32,bias=.08)
    put(o,s,amb=.22,gain=.8);d=np.hypot((X-168),(Y-44)*1.0)
    for r0,a in((60,.10),(42,.14),(27,.2)): m=d<r0;o[m]=o[m]*(1-a)+rgb('#ffca5c')*a
    rays(o,((150,18,.16,.34),(176,12,.14,.1),(196,14,.12,-.14)),'#fff0b0',hz)
    glow=np.clip(1-np.hypot((X-164)/140,(Y-92)/44),0,1);G,gx,gz,n=ground(o,hz,C('#120b18 #241522 #3c2228 #5c3830 #84583a #b48450 #e8c078'),glow,amp=.55);tiles(o,G&(Y>hz+3),gx,gz,n,C('#282434 #443e4c #686068 #908680 #bcb098 #e8dcb4 #fff8d8'),glow,'#1c1420',16,5.2,74,.66,.10)
    e=np.hypot(gx-4,(gz-24)*1.5);r=G&((np.abs(e-40)<1.)|(np.abs(e-33)<.7)|((e>33)&(e<40)&(np.mod(np.arctan2((gz-24)*1.5,gx-4),np.pi/8)<.08)));o[r]=o[r]*.35+rgb('#ffc048')*.65
    s=Scene(W,H);bk=s.ramp('#130c18','#251724','#3e262c','#5e3c34','#865a40','#b48250');ms=s.ramp('#1c3424','#30562c','#588238','#98b850')
    for p,a in(([(0,92),(24,86),(50,91),(76,84)],5),([(320,90),(294,84),(266,90),(242,83)],5),([(0,124),(30,116),(48,128)],8),([(320,126),(288,117),(272,129)],8)): s.path(p,a,1.4,bk,z0=0,tex=lambda A,B:np.cos(A*.5+B*.4)*.6)
    for x,y,a in((20,84,8),(300,82,8),(20,114,9),(300,116,9)): s.ell(x,y,a,a*.3,ms,z0=12,tex=lambda A,B:vnoise(A*.8,B*.8,9)*2)
    put(o,s,amb=.24,gain=.8)
    for i in range(70): x,y=rng.randint(4,W-6),rng.randint(10,H-6);o[y,x:x+1+rng.randint(0,2)]=rgb(('#ffd060','#fff0b0','#f09c30')[rng.randint(3)])
    canopy(o,C('#0a0712 #170e1a #2a1822 #44262a #6c4032 #a06c40'),6,59,dip=14);return quant(o,72)

ALL=(('2',mere),('3',burrow),('4',shrine),('5',sanctum),('boss',heartwood))
if __name__=='__main__':
    for n,f in ALL: f().save(f'../../assets/bg_battle_{n}.png')
