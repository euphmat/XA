# 迷宮の壁・床・天井の質感（64x64、左右がつながる）と、置物の絵
import numpy as np
from PIL import Image
from engine import rgb,L,Scene,vnoise
S=64
def th(i,j,p,seed):
    i=np.mod(i,p).astype(np.int64);j=np.mod(j,p).astype(np.int64);n=(i*374761393+j*668265263+seed*1442695041)&0xffffffff
    n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&1023)/1023.
def tn(X,Y,cx,cy,seed):   # 周期的なノイズ（cx,cy は1目の大きさ。64の約数）
    x=X/cx;y=Y/cy;x0,y0=np.floor(x),np.floor(y);fx,fy=x-x0,y-y0;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);px,py=S//cx,S//cy
    h=lambda a,b:th(np.mod(a,px),np.mod(b,py),64,seed)
    return (h(x0,y0)*(1-fx)+h(x0+1,y0)*fx)*(1-fy)+(h(x0,y0+1)*(1-fx)+h(x0+1,y0+1)*fx)*fy
Y,X=np.mgrid[0:S,0:S].astype(float)
def light(h,k=1.):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))/2;gy=np.gradient(h,axis=0);n=np.stack([-gx*k,-gy*k,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return np.clip(n@L,0,1)
def pal(v,p): i=np.clip(np.floor(v*len(p)),0,len(p)-1).astype(int);return np.array([rgb(c) for c in p])[i]
# 階層ごとの配色。暗い順。js/floors.js の fog（遠景の霧の色）と組み合わせて使用する
THEMES={
 1:dict(bark='#131c22 #1f2f31 #30483f #486449 #6b8557 #98a868',leaf='#0f2420 #17382b #225237 #34743f #569a48 #8cc05a',stone='#20292f #33434a #4c6060 #6c8075 #95a487 #c2c99c',mist='#1d4440 #2b5f54 #3f7d68 #5f9f7c',grass='#14282a #1f3b31 #2f5539 #477441 #6d9750',sky='#5f9f7c #93c796 #cfe8b4 #eef7d0',hole='#0c1a1a #1a3a34 #3f7d68 #a9d8a0 #e8f5c6',joint='#171f26',glow='#7ff5e0'),
 2:dict(bark='#0e1e2a #18323e #284a52 #426868 #6a8e82 #a2ba9c',leaf='#0b2830 #11404a #1a5f5a #32886c #62b482 #aee0a8',stone='#1a2a36 #2a4452 #42626e #628488 #8ea89c #c8d4b8',mist='#1d4c58 #2d6c78 #52969c #8cc6c2',grass='#0f2830 #173c40 #235450 #3a7464 #66a080',sky='#62a8ac #9acec8 #d0ece4 #f6fdf4',hole='#0a1a22 #174048 #4a949a #a8dcd4 #eefaf0',joint='#122230',glow='#8cf0ff'),
 3:dict(bark='#1c1218 #38202a #583430 #80503a #ae7a4a #dcac6c',leaf='#38121c #681e20 #a03820 #d2642a #f29e3e #ffd87c',stone='#2a2026 #46363a #685250 #8c7464 #b69e7e #dec8a0',mist='#5a2c28 #8a4630 #be743e #eab466',grass='#2a181c #462624 #683a2a #94562e #c6823c',sky='#e8a650 #f4c870 #fce4a0 #fff8d8',hole='#1c1014 #5a2820 #c06830 #f4bc64 #fff0c0',joint='#1c1218',glow='#ffc850'),
 4:dict(bark='#0c0e22 #181c38 #282e52 #3e466e #626c94 #98a4c4',leaf='#0e122c #1a224e #2a3a74 #425c9e #6c90ca #b0d0f2',stone='#14182e #242a48 #3a4268 #566288 #848fb0 #bcc6d8',mist='#10163a #1c265a #304284 #5474bc',grass='#0c1026 #161c3a #222c56 #36467a #5a74ae',sky='#1c2456 #34489a #a8bcf0 #ffffff',hole='#060818 #141c4a #3c58b0 #9cc0ff #f0f8ff',joint='#0a0c1e',glow='#7fd4ff'),
 5:dict(bark='#463026 #705038 #9c784a #c6a466 #e8ce92 #fff0c4',leaf='#64461c #986c24 #cc9c34 #ecc654 #fce690 #fffcd4',stone='#565870 #7e849a #a6acb8 #cacecc #e6e6dc #fffcf0',mist='#8a9a7c #b2ba8a #dcd6a0 #fbf2c4',grass='#3a5438 #527040 #76924c #a2b45c #d2da80',sky='#f0dc98 #faeebc #fffae0 #ffffff',hole='#5a4a28 #a88c40 #ecd078 #fff4c0 #ffffff',joint='#4c4c62',glow='#ffd450'),
}
def use(n): globals().update({k.upper():(v if k in('joint','glow') else v.split()) for k,v in THEMES[n].items()});globals().update(FLOOR=n)
use(1)
def leaves(o,mask,seed,b=0):
    h=tn(X,Y,8,8,seed)*4+tn(X,Y,4,4,seed+1)*3+tn(X,Y,2,2,seed+2)*1.2;v=light(h,1.1)*.9-.06+b+.18*(tn(X,Y,8,8,seed)-.5);o[mask]=pal(v,LEAF)[mask]
def forest(seed,trunks):
    o=pal(.95-Y/64*.75+.25*(tn(X,Y,8,16,seed)-.5),MIST)
    for cx,w,d in sorted(trunks,key=lambda t:t[2]):
        c=cx+2.2*np.sin(Y/64*2*np.pi+cx);u=(np.mod(X-c+32,64)-32);r=w/2*(1+.55*np.exp(-(63-Y)/6)+.18*np.exp(-Y/8));m=np.abs(u)<r;q=u/r
        h=np.sqrt(np.clip(1-q*q,0,1))*w*.42+tn(X,Y,4,16,seed+cx)*2.4+tn(X,Y,2,8,seed+cx+3)*1.0
        gx=np.gradient(h,axis=1);gy=np.gradient(h,axis=0);n=np.stack([-gx,-gy,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);v=np.clip(n@L,0,1)*.95-.05-(.0 if d else .16)
        v-=.22*np.clip(q-.3,0,1);edge=np.abs(q)>1-1.6/r;o[m]=pal(v,BARK)[m];o[m&edge]=rgb(BARK[0])
        mo=m&(tn(X,Y,8,8,seed+cx+7)>.62)&(q<.5);leaves(o,mo&~edge,seed+cx+9,.02)
    top=15+9*(tn(X,Y*0,8,8,seed+20)-.5)+5*(tn(X,Y*0,4,8,seed+21)-.5);dk=np.abs(Y-top)<1.2;leaves(o,Y<top,seed+30,.04);o[dk]=rgb(LEAF[0])
    bot=52-9*(tn(X,Y*0,16,8,seed+40)-.4)-5*(tn(X,Y*0,4,8,seed+41)-.5);dk=np.abs(Y-bot)<1;leaves(o,Y>bot,seed+50,.02);o[dk]=rgb(LEAF[0]);return o
def ruin(seed,rows=5):
    rh=S/rows;row=np.floor(Y/rh);off=np.where(row%2==0,0,10.7);bw=21.34;cu=np.mod(X+off,64)/bw;ci=np.floor(cu);fx=(cu-ci)*bw;fy=Y-row*rh
    d=np.minimum(np.minimum(fx,bw-fx),np.minimum(fy,rh-fy));idh=th(ci+row*7,row,64,seed);h=np.clip(d,0,2.6)*1.5+tn(X,Y,8,8,seed+1)*2.2+tn(X,Y,4,4,seed+2)*1.4+tn(X,Y,2,2,seed+3)*.6
    v=light(h,.8)*.86-.02+(idh-.5)*.26-.10*Y/64;o=pal(v,STONE);o[d<.9]=rgb(JOINT)
    for k in range(3):
        cx=th(np.array(k),np.array(3),64,seed)*64;ln=np.abs(np.mod(X-cx-3*np.sin(Y/5+k)-Y*.2+32,64)-32)<.6;o[ln&(tn(X,Y,16,16,seed+60+k)>.62)]=rgb(STONE[0])
    mm=(tn(X,Y,16,16,seed+9)*.7+tn(X,Y,4,4,seed+10)*.3+.28*(1-Y/64)+.12*(fy<3))>.74;leaves(o,mm,seed+11,.03)
    for k,vx in enumerate((9,40,55)):
        l=18+26*float(th(np.array(k),np.array(1),64,seed+5));q=np.abs(X-vx-1.6*np.sin(Y/4.+k))<1;w=q&(Y<l);o[w]=rgb(LEAF[3]);o[(np.abs(X-vx-1-1.6*np.sin(Y/4.+k))<.6)&(Y<l)]=rgb(LEAF[1])
        for t in range(4,int(l),6):
            a=np.hypot((X-vx-(3 if t//6%2 else -3))/1.5,Y-t)<1.7;o[a]=rgb(LEAF[4]);o[a&(Y>t)]=rgb(LEAF[2])
    return o
def door(seed):
    o=ruin(seed);a=((X-32)/19)**2+((Y-26)/20)**2<1;arch=(a&(Y<=26))|((np.abs(X-32)<19)&(Y>26));b=((X-32)/15)**2+((Y-26)/16)**2<1;inn=(b&(Y<=26))|((np.abs(X-32)<15)&(Y>26));fr=arch&~inn
    h=tn(X,Y,8,8,seed)*2;ang=np.where(Y<26,np.arctan2(Y-26,X-32)*7,Y/5.);v=light(h,.8)*.95+.06;o[fr]=pal(v,['#33434a','#6c8075','#95a487','#c2c99c','#e2e4bb'])[fr];o[fr&(np.mod(ang,1.6)<.22)]=rgb('#33434a');o[arch&(np.hypot((X-32)/19,(Y-26)/20)>.95)&(Y<27)]=rgb(JOINT)
    W=['#251a1c','#40292a','#623f33','#8a5d41','#b28556'];pl=np.mod(X-17,6);h=tn(X,Y,2,16,seed+4)*2.2+tn(X,Y,4,8,seed+5);v=light(h,.9)*.9-.04;o[inn]=pal(v,W)[inn];o[inn&(pl<.9)]=rgb(W[0]);o[inn&(np.abs(X-32)<.9)]=rgb('#171216')
    for y in(24,46):
        q=inn&(np.abs(Y-y)<2.2);o[q]=pal(light(tn(X,Y,4,4,9)*1.2)*.95+(Y<y)*.1,['#2a3038','#4a5660','#76858a','#a5b3ac'])[q]
        o[inn&(np.abs(Y-y)>=2.2)&(np.abs(Y-y)<3.2)]=rgb('#171216')
    for x in(28.5,35.5): r=np.hypot(X-x,Y-36);o[(r<2.9)]=rgb('#8b4f1f');o[(r<2.9)&(r>1.5)&(X+Y<x+36)]=rgb('#f7d777');o[r<1.2]=rgb('#251a1c')
    return o
def gap(seed):
    o=forest(seed,[(8,15,1),(57,15,1),(32,7,0)]);r=np.hypot((X-32)/10,(Y-48)/15);m=(r<1)&(Y<64);o[m]=pal(np.clip(1-r+.1*(tn(X,Y,4,4,5)-.5),0,.99),HOLE)[m];e=(r>=1)&(r<1.16);o[e]=rgb(HOLE[0])
    for k in range(9):
        t=np.pi*(1+k/8);x=32+11*np.cos(t);y=48+16*np.sin(t);q=np.hypot((X-x)/1.7,Y-y)<1.8;o[q]=rgb(LEAF[4 if k<5 else 3]);o[q&(Y>y)]=rgb(LEAF[2])
    return o
def tile(X_,cx): return X_
def grass(seed):
    v=.26+.5*(tn(X,Y,16,16,seed)*.4+tn(X,Y,8,4,seed+1)*.3+tn(X,Y,2,2,seed+2)*.3);o=pal(v,GRASS);rng=np.random.RandomState(seed)
    for _ in range(26):
        x,y=rng.randint(0,64,2)
        for d,c in((0,LEAF[4]),(1,LEAF[3])): o[(y-d)%64,x]=rgb(c);o[y,(x+1)%64]=rgb(LEAF[1])
    return o
def paved(seed):
    o=grass(seed);R=16;row=np.floor(Y/R);off=np.where(row%2==0,0,8);cu=np.mod(X+off,64)/R;ci=np.floor(cu);fx=(cu-ci)*R;fy=Y-row*R;d=np.minimum(np.minimum(fx,R-fx),np.minimum(fy,R-fy));i=th(ci,row,64,seed+2);h=np.clip(d,0,2)*1.2+tn(X,Y,8,8,seed+3)*1.6+tn(X,Y,2,2,seed+4)*.7;v=light(h,.8)*.72-.02+(i-.5)*.2
    k=(d>1.1)&((i>.16)|(tn(X,Y,8,8,seed+5)>.55))&(tn(X,Y,8,8,seed+8)<.80);o[k]=pal(v,STONE[:5])[k];return o
def canopy(seed):
    h=tn(X,Y,16,16,seed)*5+tn(X,Y,8,8,seed+1)*4+tn(X,Y,4,4,seed+2)*2;v=light(h,1)*.8-.1;o=pal(v,LEAF);m=(tn(X,Y,16,16,seed+4)*.6+tn(X,Y,4,4,seed+5)*.4)>.66;o[m]=pal(.5+.5*tn(X,Y,8,8,seed+6),SKY)[m]
    if FLOOR==4: # 夜空。葉の切れ間に星が見える
        o[m]=rgb('#141a40');st=m&(th(X,Y,64,seed+9)>.965);o[st]=rgb('#ffffff');st=m&(th(X,Y,64,seed+12)>.95);o[st]=rgb('#6c8cd8')
    return o
def rune(o,cx=32,cy=30,r=10):
    """壁に刻まれた、光る樹紋"""
    d=np.hypot(X-cx,Y-cy);g=rgb(GLOW);k=(np.abs(d-r)<.8)|((np.abs(X-cx)<.8)&(np.abs(Y-cy)<r*.72))|((np.abs(np.abs(X-cx)-(cy-Y)*.8)<.9)&(Y<cy)&(Y>cy-r*.55))|((np.abs(np.abs(X-cx)-(Y-cy)*.8)<.9)&(Y>cy)&(Y<cy+r*.55))
    hl=np.clip(1-np.abs(d-r)/5,0,1)*.32+np.clip(1-d/r,0,1)*.16;o[:]=o*(1-hl[...,None])+g*hl[...,None];o[k]=g*.72+72;return o
def gate():  # 封印の扉。石の両開きの扉に、樹紋が光る
    o=ruin(29);a=(np.abs(X-32)<25)&(Y>5);inn=(np.abs(X-32)<21)&(Y>10);h=tn(X,Y,8,8,71)*2.4+tn(X,Y,4,4,72)*1.2;o[a]=pal(light(h,.8)*.9+.1,STONE)[a];e=a&~((np.abs(X-32)<24)&(Y>6));o[e]=rgb(JOINT)
    h=tn(X,Y,16,16,73)*2+tn(X,Y,4,4,74)+np.clip(np.minimum(np.minimum(np.abs(X-32),21-np.abs(X-32)),np.minimum(Y-10,63-Y)),0,2.4)*1.4;o[inn]=pal(light(h,.8)*.72-.02,STONE)[inn];e=(np.abs(X-32)<22)&(Y>9)&~inn;o[e]=rgb(JOINT)
    rune(o,32,34,14);o[inn&(np.abs(X-32)<.9)]=rgb(JOINT)
    for y in(16,56): q=inn&(np.abs(Y-y)<1.3);o[q]=rgb(GLOW)*.55+rgb(STONE[1])*.45
    return o
def water(seed):
    p={2:'#123a4c #1c5a6c #2f828e #62b4b4 #c0ece0',5:'#3c7c88 #5ca4a4 #8cc8b8 #c8ecd0 #ffffff'}.get(FLOOR,'#123a4c #1c5a6c #2f828e #62b4b4 #c0ece0').split()
    v=tn(X,Y,16,8,seed)*.5+tn(X,Y,8,4,seed+1)*.35+tn(X,Y,4,4,seed+2)*.15;o=pal(.12+v*.62,p);c=np.abs(tn(X,Y,16,16,seed+3)*.6+tn(X,Y,8,8,seed+4)*.4-.5);o[c<.018]=rgb(p[4]);o[(c>=.018)&(c<.04)]=rgb(p[3]);return o
def flow(seed):  # 上（北）へ向かう水の流れ
    p='#123a4c #1c5a6c #2f828e #62b4b4 #e0fcf4'.split();v=tn(X,Y,4,32,seed)*.55+tn(X,Y,8,16,seed+1)*.45;o=pal(.1+v*.62,p);d=np.mod(Y-np.abs(np.mod(X,32)-16)*.8,32);k=np.abs(np.mod(X,32)-16)<11;o[k&(d<3)]=rgb(p[4]);o[k&(d>=3)&(d<6)]=rgb(p[3]);return o
def thorn(seed):
    o=grass(seed)*.8;tp='#2a0e1c #561c34 #943c4c #d8806c #ffd8b0'.split()
    for k in range(7):
        x0=th(np.array(k),np.array(1),64,seed)*64;a=8+6*th(np.array(k),np.array(2),64,seed);ph=th(np.array(k),np.array(3),64,seed)*6.28;axis=k%2;u,v=(X,Y) if axis else (Y,X);c=x0+a*np.sin(v/64*2*np.pi+ph)+2.4*np.sin(v/64*6*np.pi+ph);d=np.mod(u-c+32,64)-32;w=2.6
        s_=np.abs(d+1.6)<w+.9;o[s_]=o[s_]*.55;m=np.abs(d)<w;o[m]=pal(np.clip(.62-d/w*.36,0,.99),tp)[m]
        for j in range(8):
            y=j*8+3;cc=x0+a*np.sin(y/64*2*np.pi+ph)+2.4*np.sin(y/64*6*np.pi+ph);sg=1 if j%2 else -1;du=(np.mod(u-cc+32,64)-32)*sg;q=(du>w-1)&(du<w+4.6)&(np.abs(v-y+du*.3)<(w+4.6-du)*.34);o[q]=rgb(tp[4]);o[q&(v>y)]=rgb(tp[2])
    return o
def warp(seed):  # 転移の陣
    o=paved(seed);d=np.hypot(X-32,Y-32);an=np.arctan2(Y-32,X-32);g=rgb(GLOW);h=np.clip(1-d/30,0,1)*.45;o=o*(1-h[...,None])+g*h[...,None]
    k=(np.abs(d-26)<1)|(np.abs(d-20)<.7)|((d>20)&(d<26)&(np.mod(an+.2,np.pi/6)<.14))|(np.abs(d-7)<.8);tri=np.max([np.cos(an-t)*d for t in(np.pi/2,np.pi/2+2.094,np.pi/2+4.189)],0);k|=np.abs(tri-9.6)<.8;tri=np.max([np.cos(an-t)*d for t in(-np.pi/2,-np.pi/2+2.094,-np.pi/2+4.189)],0);k|=np.abs(tri-9.6)<.8;o[k]=g*.6+102;return o
NAMES=['forest0','forest1','forest2','ruin0','ruin1','door','gap','grass','paved','canopy','gate','water','flow','thorn','warp']
def row(n):
    """1階層分の質感。並び順は NAMES（js/view3d.js の T と一致させる）"""
    use(n);b=ruin(17)
    if n in(4,5): rune(b)
    return [forest(3,[(12,14,1),(40,17,1),(27,7,0),(57,6,0)]),forest(11,[(20,18,1),(50,13,1),(4,7,0),(36,6,0)]),forest(23,[(6,12,1),(32,15,1),(55,12,1),(20,6,0)]),ruin(5),b,door(29),gap(31),grass(2),paved(8),canopy(4),gate(),water(41),flow(43),thorn(45),warp(8)]
# 置物
def objs():
    out=[];wd=('#2a1a1c','#4a2c28','#74462f','#a06a3e','#cf9a5a');gd=('#5a3018','#a0651f','#e0ab45','#fbe08c')
    for op in(0,1):
        s=Scene(32,32);w=s.ramp(*wd);g=s.ramp(*gd);k=s.ramp('#0e0a10','#1c1218');gl=s.ramp('#c98a2c','#ffe9a0','#fffbe0')
        s.poly([(4,18),(28,18),(27,29),(5,29)],w,n=(-.15,.1,1),tex=lambda A,B:np.cos(B*1.9)*.35)
        if op:
            s.poly([(5,7),(27,7),(28,14),(4,14)],w,n=(-.1,.6,1),bias=-.12);s.poly([(4,14),(28,14),(28,19),(4,19)],k,z0=1);s.ell(16,18.6,9,2.6,gl,z0=2)
            s.poly([(4,19),(28,19),(27,29),(5,29)],w,n=(-.15,.1,1),z0=6,tex=lambda A,B:np.cos(B*1.9)*.35)
        else: s.cap((8,14.5),(24,14.5),5.2,5.2,w,z0=2,tex=lambda A,B:np.cos(B*1.9)*.3)
        for x in(6,25): s.poly([(x-1.4,10 if not op else 19),(x+1.6,10 if not op else 19),(x+1.4,29),(x-1.4,29)],g,n=(-.3,-.2,1),z0=12)
        if not op: s.poly([(4,17.4),(28,17.4),(28,19.4),(4,19.4)],g,n=(-.2,-.4,1),z0=11);s.ell(16,19.6,2.6,3,g,z0=14);s.ell(16,20.2,.9,1.2,k,z0=18)
        out.append(('chest_open' if op else 'chest',s.render(amb=.3,gain=.85)))
    for used in(0,1):   # 採取場所
        s=Scene(32,32);lf=s.ramp('#143024','#235338','#3c8248','#6fb656','#b8e07c');fl=s.ramp('#6a2a58','#c04f86','#f59ab4','#ffe6ea');st=s.ramp('#2a3038','#454f55','#69766f','#929d85','#bcc29c')
        s.ell(9,27.5,5,3,st,z0=0);s.ell(23,28,4,2.6,st,z0=0)
        for a,b in(((16,28),(8,17)),((16,28),(12.4,12)),((16,28),(19,11)),((16,28),(24.4,16)),((16,28),(5.5,23)),((16,28),(27,23))):
            s.path([a,((a[0]+b[0])/2+(b[0]-a[0])*.1,(a[1]+b[1])/2-1.4),b],2.4,.7,lf,z0=3)
        if not used:
            for x,y in((8,15.4),(12.4,10),(19.4,9),(25,14.4)):
                for q in range(5): t=q*1.2566;s.ell(x+1.9*np.cos(t),y+1.7*np.sin(t),1.6,1.4,fl,z0=9)
                s.ell(x,y,.9,.9,s.ramp('#d99a2c','#ffe27a'),z0=12)
        out.append(('herb_used' if used else 'herb',s.render(amb=.3,gain=.85)))
    for used in(0,1):   # 泉
        s=Scene(32,32);st=s.ramp('#2a3038','#454f55','#69766f','#929d85','#bcc29c','#e0e2bd');wa=s.ramp('#123a4a','#1c6a7c','#35a7a8','#86e6cf','#e6fff2') if not used else s.ramp('#16282e','#20393e','#2d4c4e','#3f6362');ms=s.ramp('#16301f','#28502c','#477a34','#76a644')
        t=lambda A,B:vnoise(A*.6,B*.6,5)*.9
        s.ell(16,25,13,5.6,st,depth=4,z0=0,tex=t);s.ell(16,23.4,10.4,3.5,wa,z0=7,depth=1.2,tex=lambda A,B:np.cos(np.hypot(A-16,(B-23.4)*2.4)*1.5)*.5)
        s.cap((16,22),(16,11),2.6,2,st,z0=9,tex=t);s.ell(16,10.6,5.4,2.6,st,z0=11,tex=t)
        if not used: s.ell(16,9.4,3.9,1.3,wa,z0=16);s.cap((11.6,11),(10,21.4),.8,.9,wa,z0=16);s.cap((20.4,11),(22,21.4),.8,.9,wa,z0=16);s.cap((16,9),(16,5.4),1.2,.6,wa,z0=17)
        s.ell(5.6,24,2.8,1.8,ms,z0=14);s.ell(25.6,26.6,3.2,1.6,ms,z0=14);out.append(('spring_used' if used else 'spring',s.render(amb=.32,gain=.84)))
    def stair(up):
        s=Scene(64,64);st=s.ramp('#20292f','#33434a','#4c6060','#6c8075','#95a487','#c2c99c','#e4e6c0');dk=s.ramp('#060a0e','#0c141a','#142129','#1e3138') if not up else s.ramp('#5f9f7c','#a9d8a0','#e8f5c6','#ffffff');ms=s.ramp('#16301f','#28502c','#477a34','#76a644','#b4cf66');t=lambda A,B:vnoise(A*.45,B*.45,5)*1.2
        s.poly([(16,18),(48,18),(48,62),(16,62)],dk,z0=0,tex=lambda A,B:-((B-18)/44)*0+0*A,bias=.0)
        for i in range(6):
            y=60-i*5.4 if up else 38+i*4.4;w=16-i*1.1 if up else 11+i*.9;s.poly([(32-w,y-2.6),(32+w,y-2.6),(32+w,y),(32-w,y)],st,n=(-.1,-1.3,1),z0=2+i*.1,bias=(-.32+i*.075) if not up else -.05);s.poly([(32-w,y),(32+w,y),(32+w,y+2.6),(32-w,y+2.6)],st,n=(0,.3,1),z0=2+i*.1,bias=(-.42+i*.075) if not up else -.2)
        for x in(11,53):
            for k,y in enumerate(range(16,62,8)): s.ell(x+(k%2)*.8,y+4.4,8.4,8,st,z0=6,tex=t,group=100+x*10+k,clip=lambda A,B,y=y,x=x:(B>y)&(B<y+7.7)&(abs(A-x)<6.4),depth=5)
        for k in range(9):
            a=np.pi*(1-k/9.);b=np.pi*(1-(k+1)/9.);P=lambda q,r:(32+r*np.cos(q),18-r*.8*np.sin(q));s.poly([P(a,15),P(b,15),P(b,27.4),P(a,27.4)],st,n=(np.cos(a)*.6-.2,-np.sin(a)*.6,1),z0=8,group=300+k)
        s.ell(32,18,15,12,dk,z0=-4,depth=.2)
        m=lambda A,B:vnoise(A*.8,B*.8,9)*2
        for x,y,a,b in((12,12,8,4),(40,0,12,3.4),(54,18,6,3),(8,58,7,4),(56,59,6,3.4)): s.ell(x,y,a,b,ms,z0=16,tex=m,group=400)
        return s.render(amb=.3,gain=.86)
    out+=[('stair_down',stair(0)),('stair_up',stair(1))]
    for lit in(0,1):   # 樹紋の灯
        s=Scene(32,48);st=s.ramp('#20283a','#38445a','#5a6a7c','#86949c','#b8c0b4','#e6e8d0');gd=s.ramp('#5a3018','#a0651f','#e0ab45','#fbe08c');fl=s.ramp('#d86820','#ffa83c','#ffe07a','#ffffff') if lit else s.ramp('#141822','#242c3a','#3c4656');ms=s.ramp('#16301f','#28502c','#477a34','#76a644');t=lambda A,B:vnoise(A*.6,B*.6,5)*.9
        s.poly([(9,43),(23,43),(24.6,47),(7.4,47)],st,n=(-.2,-.2,1),z0=2,tex=t);s.cap((16,42),(16,24),3.4,2.6,st,z0=0,tex=t);s.cap((12.4,24.4),(19.6,24.4),1.3,1.3,gd,z0=6);s.ell(16,20.6,7.4,4,st,z0=4,tex=t,clip=lambda A,B:B>19);s.ell(16,19,7,2,gd,z0=8);s.ell(16,18.8,5.4,1.3,fl,z0=11)
        if lit: s.path([(16,18.6),(13.4,14),(15.6,9),(16.6,4)],4.2,.5,fl,z0=12);s.path([(18,18),(20,13.4),(18.6,10)],2.6,.4,fl,z0=11)
        s.ell(12.4,43,3,1.4,ms,z0=8);s.cap((18.4,33),(18.8,38),1,.6,ms,z0=8);out.append(('lamp_lit' if lit else 'lamp',s.render(amb=.32,gain=.84)))
    # ボスを討伐した後に残る、樹心の琥珀
    s=Scene(48,56);am=s.ramp('#7a2408','#c85010','#f89020','#ffc848','#fff4b0','#ffffff');bk=s.ramp('#2a1c26','#50383c','#80604c','#b48c5c','#e4c488');ms=s.ramp('#16301f','#28502c','#477a34','#76a644','#b4cf66');s.b=0
    s.poly([(24,4),(33,15),(24,38)],am,n=(.5,-.1,.9),z0=4);s.poly([(24,4),(15,15),(24,38)],am,n=(-.55,-.3,1),z0=4,bias=.1);s.poly([(24,4),(28,16),(24,38),(20,16)],am,n=(-.1,-.3,1),z0=6,bias=.16)
    for q in([(6,53),(9,42),(16,36),(19,24)],[(42,53),(39,42),(32,37),(29,26)],[(16,54),(18,46),(24,41),(25,34)],[(32,54),(31,47),(26,42),(22,37)]): s.path(q,3.4,.9,bk,z0=9,tex=lambda A,B:np.cos(A*1.6+B*.5)*.4)
    for x,y in((8,51),(39,52),(24,53)): s.ell(x,y,5,2,ms,z0=16)
    out.append(('echo',s.render(amb=.34,gain=.82)))
    for used in(0,1):   # 睡蓮
        s=Scene(32,32);lf=s.ramp('#0f3a34','#1c5e48','#38905c','#74c478','#c4eca0');fl=s.ramp('#7a2a6c','#d060a0','#ffa8cc','#fff0f4');gd=s.ramp('#d0901c','#ffe27a')
        for x,y,a,b in((9,27,7,2.6),(22,28.4,8,2.6),(16,25,6,2)): s.ell(x,y,a,b,lf,z0=1,depth=1.4,tex=lambda A,B,x=x:np.cos(np.arctan2(B-26,A-x)*7)*.3)
        s.path([(16,27),(15.4,22),(16,19)],1.1,.9,lf,z0=3)
        if not used:
            for k,(dx,h) in enumerate(((-7,5),(7,5),(-4.6,8.6),(4.6,8.6),(0,10.4),(-2.6,6),(2.6,6))): s.path([(16,20),(16+dx*.8,20-h*.5),(16+dx,20-h)],2.2,.5,fl,z0=5+k)
            s.ell(16,18,2,1.4,gd,z0=16);s.path([(6,26),(5.4,22)],.8,.6,lf,z0=4);s.ell(5.4,20.6,1.5,2.2,fl,z0=6)
        out.append(('lotus_used' if used else 'lotus',s.render(amb=.32,gain=.84)))
    for used in(0,1):   # 月長石の結晶
        s=Scene(32,32);st=s.ramp('#242a40','#3e4862','#626e88','#929cac','#c8d0cc');cr=s.ramp('#3a4cb0','#5c90ec','#a4dcff','#e8fcff','#ffffff');t=lambda A,B:vnoise(A*.6,B*.6,5)*1.1
        s.ell(16,27,12,4.4,st,z0=0,tex=t);s.ell(9,25,5,3.6,st,z0=1,tex=t);s.ell(23,25.6,4.6,3,st,z0=1,tex=t)
        if not used:
            for x,X_,y,w in((10,6.4,13,2.6),(15,14,5,3.6),(20,22.6,9.4,3),(24.6,28,16,2),(12.8,10,8.4,2)): s.poly([(x-w,25),((x-w)*.35+X_*.65,y+4),(X_,y),(x,26)],cr,n=(-.5,-.4,1),z0=8,bias=.1);s.poly([(x,26),(X_,y),((x+w)*.35+X_*.65,y+4),(x+w,25)],cr,n=(.6,0,.8),z0=8,bias=-.04)
        else: s.poly([(12,25),(13,21),(16,20),(18,25)],cr,n=(-.4,-.3,1),z0=8,bias=-.2)
        out.append(('ore_used' if used else 'ore',s.render(amb=.32,gain=.84)))
    return out
if __name__=='__main__':
    A=Image.new('RGB',(64*len(NAMES),64*len(THEMES)))
    for n in THEMES:
        for i,o in enumerate(row(n)): A.paste(Image.fromarray(np.clip(o,0,255).astype(np.uint8)),(i*64,(n-1)*64))
    A.save('../../assets/dungeon.png');O=objs();B=Image.new('RGBA',(64*len(O),64))
    for i,(n,o) in enumerate(O): B.paste(o,(i*64+(64-o.width)//2,64-o.height))
    B.save('../../assets/objects.png');print(NAMES,[n for n,_ in O])
