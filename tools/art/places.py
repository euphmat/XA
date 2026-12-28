# 町の全景と施設の内観（320x180）
import numpy as np
from PIL import Image
from engine import *
W,H=320,180
Y,X=np.mgrid[0:H,0:W].astype(float)
def pick(v,p): i=np.clip(np.floor(v*len(p)),0,len(p)-1).astype(int);return np.array([rgb(c) for c in p])[i]
def bump(h,k=1.):
    gx=np.gradient(h,axis=1);gy=np.gradient(h,axis=0);n=np.stack([-gx*k,-gy*k,np.ones_like(h)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);return np.clip(n@L,0,1)
LEAF=['#0f2420','#17382b','#225237','#34743f','#569a48','#8cc05a','#c3dc7c'];WOOD=['#1f1618','#38252a','#573a36','#7d5644','#a87c58','#d0a878'];STONE=['#20292f','#33434a','#4c6060','#6c8075','#95a487','#c2c99c','#e4e6c0']
def paste(o,s,**k):
    im=np.array(s.render(**k)).astype(float);m=im[...,3]>0;o[m]=im[...,:3][m]
def leafmass(o,m,seed,b=0,p=LEAF):
    h=vnoise(X/7,Y/6,seed)*5+vnoise(X/3.4,Y/3,seed+1)*3.4+vnoise(X/1.7,Y/1.6,seed+2)*1.2;v=bump(h,1.)*.82-.06+b+.24*(vnoise(X/18,Y/14,seed+3)-.5);o[m]=pick(v,p)[m]
def finish(o,n=72): return Image.fromarray(np.clip(o,0,255).astype(np.uint8)).quantize(n,method=0,dither=0).convert('RGB')
def town():
    o=pick(np.clip(.02+Y/112+.05*(vnoise(X/22,Y/6,1)-.5),0,.99),['#3f8a94','#5aa6a0','#7dbfaa','#a6d5b4','#cfe8c0','#ecf4cf']);
    for a,b,c,s in((60,30,34,3),(262,22,40,5),(210,48,26,8)):
        m=(((X-a)/c)**2+((Y-b)/7)**2+.9*(vnoise(X/6,Y/4,s)-.5))<.8;o[m]=pick(.55+.4*(b+5-Y)/12,['#cfe8c0','#e6f3d2','#f8fbe6'])[m]
    for k,(y0,p,sc) in enumerate(((84,['#4f9a8c','#66ad97'],26),(96,['#2f7a6a','#3f8d74','#559f7c'],15))):
        t=y0-16*vnoise(X/sc,X*0,40+k)-7*vnoise(X/5,X*0,44+k);m=Y>t;o[m]=pick(.3+.5*vnoise(X/4,Y/4,50+k),p)[m]
    # 巨木
    c=160+3*np.sin(Y/19);r=25+30*np.exp(-(122-Y)/13.)+9*np.exp(-np.clip(Y-20,0,200)/18.);q=(X-c)/r;m=(np.abs(q)<1)&(Y<124)
    h=np.sqrt(np.clip(1-q*q,0,1))*13+vnoise((X-c)/3.6*25/r,Y/22,60)*6.5+vnoise((X-c)/1.7*25/r,Y/9,61)*2.4;v=bump(h)*.98-.1-.2*np.clip(q-.2,0,1);o[m]=pick(v,['#241c22','#40303a','#62484a','#8a6a58','#b3906a','#d9bb87'])[m]
    ms=m&((vnoise(X/8,Y/7,63)*.7+vnoise(X/3,Y/3,64)*.3+.25*(Y>96))>.70)&(q<.6);leafmass(o,ms,65)
    e=(np.abs(np.abs(q)-1)<.8/r)&(Y<124);o[e]=rgb('#1a161c')
    for a,b,ra,rb,s,bb in((160,6,150,26,70,.02),(80,20,62,15,74,.0),(244,20,64,15,78,-.04),(160,28,44,11,82,.05),(26,14,44,20,86,-.02),(300,12,40,22,88,-.06)):
        d=((X-a)/ra)**2+((Y-b)/rb)**2+.75*(vnoise(X/7,Y/6,s)-.5)+.35*(vnoise(X/2.6,Y/2.6,s+1)-.5);m=d<.9;o[(d<1.0)&(Y>b)]=rgb('#122a24');leafmass(o,m,s+90,bb-.10*np.clip((Y-b)/rb,0,1)+.06)
    # 地面
    g=Y>118+2*np.sin(X/23)+2*vnoise(X/6,X*0,90);d=np.maximum(Y-108,1);u=(X-160)*40/d;w=700/d;v=.36+.42*(vnoise(u/5,w/2.4,91)*.5+vnoise(X/2,Y/2,92)*.5-.4)+.12*np.exp(-((X-160)/90)**2);o[g]=pick(v,['#17382b','#235238','#3b7442','#5f964e','#93b95f','#c3d680'])[g]
    pw=(np.abs(u+3*np.sin(w/7))<17+3*vnoise(w/2,w*0,93))|((np.abs(Y-133-1.5*np.sin(X/19))<4.6+1.4*vnoise(X/5,X*0,94)));pw&=g&(Y>120);row=np.floor(w/2.1);cu=(u+(row%2)*3)/6;f=cu-np.floor(cu);fz=w/2.1-row;idh=vnoise(np.floor(cu)*3.3,row*5.7,95);v=.5+.35*(idh-.5)+.12*(vnoise(X/2,Y/2,96)-.5);o[pw]=pick(v,STONE[1:])[pw];o[pw&((f<.1)|(fz<.14))]=rgb('#33434a')
    s=Scene(W,H);wl=s.ramp('#4a3a3c','#7a6558','#a89478','#d3c39b','#efe6c2');wd=s.ramp(*WOOD[:5]);st=s.ramp(*STONE);lt=s.ramp('#c9782c','#f3bc4e','#fff0a8');dk=s.ramp('#130f16','#251a20')
    R=[s.ramp('#3a1a22','#6d2a2c','#a3463a','#cf7350','#edaa74'),s.ramp('#16303c','#23525c','#36807c','#5fae98','#a3d6b0'),s.ramp('#2c2344','#4a3c6a','#6f5f96','#9d8dc0','#cfc3e2'),s.ramp('#23381f','#3d5e2c','#62873c','#90b055','#c6d686'),s.ramp('#40281a','#74481f','#a87430','#d5a34a','#f3d683')]
    pl=lambda A,B:np.cos(A*2.1)*.12+vnoise(A,B,7)*.4;tl=lambda A,B:np.abs(np.sin((A+np.floor(B/2.6)*1.7)*.95))*.6-np.mod(B,2.6)*.38
    def house(x,y,w,h,rh,rf,z,sign):
        s.poly([(x-w/2,y-h),(x+w/2,y-h),(x+w/2,y),(x-w/2,y)],wl,n=(-.35,-.15,1),z0=z,tex=pl,bias=.04);s.poly([(x+w/2-w*.22,y-h),(x+w/2,y-h),(x+w/2,y),(x+w/2-w*.22,y)],wl,n=(.6,0,1),z0=z+.1,bias=-.1)
        s.poly([(x-w/2-1,y-3),(x+w/2+1,y-3),(x+w/2+1,y+1),(x-w/2-1,y+1)],st,n=(-.2,-.3,1),z0=z+1,tex=lambda A,B:vnoise(A*.7,B*.7,3)*1.4)
        for t in(-.5,-.17,.2,.5): s.cap((x+w*t,y-h),(x+w*t,y-3),.9,.9,wd,z0=z+1)
        s.cap((x-w/2,y-h*.52),(x+w/2,y-h*.52),.8,.8,wd,z0=z+1)
        s.poly([(x-w/2-4,y-h+2),(x-w*.28,y-h-rh),(x+w*.34,y-h-rh),(x+w/2+4,y-h+2)],rf,n=(-.3,-.7,1),z0=z+4,tex=tl);s.cap((x-w*.28,y-h-rh),(x+w*.34,y-h-rh),1.1,1.1,rf,z0=z+5,bias=.1)
        s.poly([(x-4,y-11.5),(x+4,y-11.5),(x+4,y-1),(x-4,y-1)],wd,n=(-.2,0,1),z0=z+3,tex=lambda A,B:np.cos(A*2.4)*.5);s.ell(x,y-11.4,4,2.6,wd,z0=z+3.2,depth=.6);s.ell(x+2.4,y-6,.8,.8,lt,z0=z+6)
        for t in(-.36,.36):
            a=x+w*t;s.poly([(a-3.4,y-h*.80),(a+3.4,y-h*.80),(a+3.4,y-h*.30),(a-3.4,y-h*.30)],wd,z0=z+2);s.poly([(a-2.4,y-h*.74),(a+2.4,y-h*.74),(a+2.4,y-h*.36),(a-2.4,y-h*.36)],lt,n=(-.2,-.4,1),z0=z+3,bias=.02);s.cap((a,y-h*.74),(a,y-h*.36),.45,.45,wd,z0=z+4)
        s.cap((x-7,y-13.6),(x-12,y-13.6),.6,.6,wd,z0=z+7);s.ell(x-10,y-10,3.3,3.1,wd,z0=z+7);s.ell(x-10,y-10,2.1,1.9,sign,z0=z+10)
        s.cap((x+w*.22,y-h-rh+1),(x+w*.22,y-h-rh-7),2,2,st,z0=z+3)
    house(83,129,40,18,14,R[0],10,lt);house(213,127,34,17,13,R[2],10,s.ramp('#7fcf8f','#e6ffe0'));house(254,134,36,19,15,R[3],24,s.ramp('#e6f6ff','#ffffff'))
    house(30,147,46,22,17,R[1],40,s.ramp('#7cc4e8','#e6f6ff'));house(297,149,42,22,17,R[4],44,s.ramp('#ee8f45','#ffe0a0'))
    # 迷宮の入口（根の間の石門）
    t=lambda A,B:vnoise(A*.6,B*.6,5)*.9
    s.ell(160,112,11,13,dk,z0=20,depth=.4);s.poly([(149,111),(171,111),(171,126),(149,126)],dk,z0=20)
    for x in(147,173):
        for k,y in enumerate((106,112,118,123)): s.ell(x+(k%2)*.6,y+3,5,4.6,st,z0=24,tex=t,group=900+x+k,clip=lambda A,B,y=y:(B>y)&(B<y+5.6))
    for k in range(8):
        a=np.pi*(1-k/8);b=np.pi*(1-(k+1)/8);P=lambda q,r:(160+r*np.cos(q),108-r*.92*np.sin(q));s.poly([P(a,11),P(b,11),P(b,17.5),P(a,17.5)],st,n=(np.cos(a)*.6-.2,-np.sin(a)*.6,1),z0=26,group=950+k)
    for k in range(3): s.poly([(149-k*2,122+k*2.4),(171+k*2,122+k*2.4),(172+k*2,124.6+k*2.4),(148-k*2,124.6+k*2.4)],st,n=(-.1,-.9,1),z0=28+k,bias=-.06)
    for x,y in((120,146),(200,146),(84,160),(238,162)):   # 街灯
        s.cap((x,y),(x,y-19),.9,.8,wd,z0=60);s.poly([(x-2.6,y-25),(x+2.6,y-25),(x+1.9,y-19),(x-1.9,y-19)],lt,n=(-.2,-.2,1),z0=61);s.poly([(x-3.4,y-25),(x,y-28),(x+3.4,y-25)],wd,z0=62)
    ms=s.ramp(*LEAF[:6]);fl=[s.ramp('#8a3056','#e2709a','#ffd0de'),s.ramp('#a0651f','#f2c65c','#fff0b0'),s.ramp('#4a5aa8','#8fa6ee','#e0e8ff')];bt=lambda A,B:vnoise(A*.8,B*.8,9)*2.2;rn=np.random.RandomState(5)
    for x,y,a in((4,152,8),(60,146,7),(128,130,6),(193,131,6),(232,140,6),(270,150,7),(8,172,14),(312,174,15),(60,176,10),(262,177,11)):
        s.ell(x,y,a,a*.62,ms,z0=70+y*.1,tex=bt)
        for _ in range(int(a*.7)): s.ell(x+rn.uniform(-.7,.7)*a,y+rn.uniform(-.45,.2)*a,1,.9,fl[rn.randint(3)],z0=100)
    paste(o,s,amb=.3,gain=.84);return finish(o,96)
def room(k):
    P=dict(guild=(['#2a1d22','#4a3030','#6e4a3c','#946a4e','#bd9468'],'#ffd890',.5),shop=(['#22222a','#3a3a3c','#5a554a','#827660','#ab9c7c'],'#ffe2a0',.55),inn=(['#2c1a1c','#50302a','#7c4e38','#a87650','#d2a474'],'#ffb060',.35),clinic=(['#26343a','#46605e','#6d8c80','#9db8a0','#cfdcc0'],'#e6fff0',.55),tavern=(['#1f181f','#3a2826','#5c3e30','#85603f','#b0875a'],'#ffbe60',.45))[k];wp,glow,gx=P;FY=112
    o=np.zeros((H,W,3));pw=14;f=np.mod(X,pw);i=np.floor(X/pw);h=np.clip(np.minimum(f,pw-f),0,1.6)*1.4+vnoise(X/1.6,Y/16,3)*1.8+vnoise(X/4,Y/9,4);v=bump(h,.8)*.72+.10*(vnoise(i*3.1,i*0,5)-.5)-.04;o[:]=pick(v,wp)
    if k=='clinic': m=Y>74;o[m]=pick(v*.8,['#1f2b30','#35494a','#4f6a64','#748f80'])[m]
    d=np.maximum(Y-FY+26,1);u=(X-160)*60/d;fl=Y>=FY;f=np.mod(u,11);jj=np.floor(u/11);zz=900/d;h=vnoise(u/1.5,zz/5,8)*.5;q=.42+.3*(vnoise(jj*2.7,np.floor(zz/7+jj*.37)*3.1,9)-.5)+.2*(h-.25);q-=.10*(Y-FY)/60;o[fl]=pick(q,['#1c1519','#38282a','#57403a','#7a5c4c','#9d7c62'])[fl];o[fl&((f<.55)|(np.mod(zz+jj*2.6,7)<.35))]=rgb('#1c1519')
    s=Scene(W,H);wd=s.ramp(*WOOD);dw=s.ramp('#171014','#2c1e22','#46302e','#654840','#8a6852');st=s.ramp(*STONE);lt=s.ramp('#d08a34','#ffd873','#fff6c8');gd=s.ramp('#4a2616','#8b4f1f','#cf8f35','#f7d777');dk=s.ramp('#0c0a10','#1a141a');gr=s.ramp(*LEAF[:6]);cl=s.ramp('#8a9a98','#b9c6bc','#e0e6d6','#ffffff');RED=s.ramp('#4e1622','#8c2a32','#c8463e','#ee8a5e');BLU=s.ramp('#182850','#2c4d8a','#4f82c0','#9cc6e8');gl=[s.ramp('#7a2030','#d6503f','#ffc0a0'),s.ramp('#1d6a72','#38b3a6','#c0fff0'),s.ramp('#4a7a2c','#8fcf50','#eaffb0'),s.ramp('#5a3a86','#9d6fd0','#ead0ff'),s.ramp('#a0651f','#f2c65c','#fff6c8')];gn=lambda A,B:vnoise(A*.25,B*1.5,5)*1.3;gv=lambda A,B:vnoise(A*1.5,B*.25,6)*1.3
    box=lambda x0,y0,x1,y1,m,z=0,n=(-.2,0,1),**q:s.poly([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],m,n=n,z0=z,**q)
    box(0,0,320,7,dw,30,(0,.4,1),tex=gn);box(0,FY-5,320,FY,dw,6,(-.1,-.4,1),tex=gn)
    for x in(3,107,213,317): box(x-5,0,x+5,FY,wd,20,(-.4,0,1),tex=gv,bias=-.06);box(x-7,6,x+7,11,wd,31,(-.2,-.2,1))
    def window(x,y,w=26,h=32):
        box(x-w/2-3,y-3,x+w/2+3,y+h+3,wd,8);box(x-w/2,y,x+w/2,y+h,s.ramp('#7dbfaa','#b7dcb0','#e6f3d2','#ffffff'),9,(-.2,-.5,1),tex=lambda A,B:vnoise(A*.2,B*.25,4)*2.4);s.cap((x,y),(x,y+h),1,1,wd,z0=12);s.cap((x-w/2,y+h*.45),(x+w/2,y+h*.45),1,1,wd,z0=12);box(x-w/2-5,y+h+2,x+w/2+5,y+h+6,wd,13,(-.1,-.7,1))
    def lamp(x,y,l=12): s.cap((x,7),(x,y),.6,.6,dk,z0=32);s.poly([(x-4,y),(x+4,y),(x+3,y+9),(x-3,y+9)],lt,n=(-.2,-.1,1),z0=34,bias=.05);s.poly([(x-5.4,y+.6),(x,y-4),(x+5.4,y+.6)],gd,z0=35);box(x-3.6,y+8.4,x+3.6,y+10,gd,35)
    def bottle(x,y,c,z,b=0):
        s.ell(x,y-2.6,2.1,2.7,c,z0=z);s.cap((x,y-5),(x,y-6.8),.9,.8,c,z0=z+1);s.cap((x,y-7.4),(x,y-7.6),.9,.9,wd,z0=z+2)
    def shelf(x0,x1,y,z=8): box(x0,y,x1,y+3,wd,z+8,(-.1,-.8,1),tex=gn);box(x0,y+3,x1,y+4.4,dw,z+7);[s.poly([(x,y+3),(x+4,y+3),(x,y+9)],dw,z0=z+6) for x in(x0+4,x1-8)]
    def counter(x0,x1,y0=112,y1=140,m=wd):
        box(x0,y0,x1,y0+5,m,80,(-.1,-.9,1),tex=gn);box(x0+2,y0+5,x1-2,y1,m,78,(-.2,.1,1),tex=gv,bias=-.10);box(x0+2,y0+5,x1-2,y0+7,dk,79)
        for x in np.arange(x0+5,x1-10,18): box(x,y0+10,x+13,y1-4,m,81,(-.3,-.1,1),tex=gv,bias=-.03);box(x+1.6,y0+11.6,x+11.4,y1-5.6,m,82,(.1,.2,1),tex=gv,bias=-.12)
        box(x0,y1-2,x1,y1+1,dw,83)
    def plant(x,y,z=60):
        s.poly([(x-5,y-8),(x+5,y-8),(x+3.6,y),(x-3.6,y)],RED,n=(-.3,0,1),z0=z)
        for a,b in((-8,-17),(-4,-22),(1,-24),(6,-20),(9,-15)): s.path([(x,y-8),(x+a*.6,y+b*.7),(x+a,y+b)],2,.6,gr,z0=z+2)
    def barrel(x,y,z): s.ell(x,y-9,7,10.4,wd,z0=z,tex=gv,clip=lambda A,B:(B>y-18)&(B<y));s.ell(x,y-18,5.7,1.8,wd,z0=z+8,depth=.8);[box(x-7,y-b,x+7,y-b+1.7,st,z+8,(-.4,0,1),bias=-.1) for b in(15,6)]
    if k=='guild':
        window(160,24,34,38);box(24,22,86,64,wd,10);box(27,25,83,61,s.ramp('#8a6a44','#b8965e','#dcc48a','#f2e4b4'),12,(-.2,-.3,1),tex=lambda A,B:vnoise(A*.4,B*.4,6)*1.2)
        for q in(((32,55),(40,46),(47,50),(56,38),(66,42),(76,30)),((40,46),(38,34)),((56,38),(52,29)),((66,42),(72,54))): s.path(q,.7,.7,RED,z0=16)
        for a,b,c in((32,55,1),(76,30,0),(38,34,4)): s.ell(a,b,2,2,gl[c],z0=18)
        for x,c in((236,BLU),(296,RED)): s.poly([(x-11,14),(x+11,14),(x+11,58),(x,68),(x-11,58)],c,n=(-.3,0,1),z0=12,tex=lambda A,B:np.cos(A*.7)*.6);box(x-13,12,x+13,15,gd,18);s.ell(x,34,6,7,gd,z0=16);s.cap((x,43),(x,52),1.2,1.2,gd,z0=16)
        box(252,62,284,FY-4,wd,14,tex=gv);[s.cap((x,68),(x,FY-8),1.2,1,c,z0=20) for x,c in((258,st),(265,st),(272,wd),(279,st))];[s.ell(x,b,r,r*1.3,c,z0=22) for x,b,r,c in((258,67,2.4,st),(272,66,3.2,gl[1]),(279,66,3.4,st))];box(254,82,282,85,wd,24)
        counter(14,104);box(30,109,52,113,cl,90,(-.2,-.8,1));bottle(70,113,gl[0],90);s.cap((80,112),(80,104),2.4,2.4,gd,z0=88);lamp(133,24);lamp(187,24);plant(122,116)
    if k=='shop':
        for y in(34,60,86):
            shelf(12,100,y)
            for n,x in enumerate(range(19,98,8)):
                q=(n*7+y)%6
                if q<4: bottle(x,y,gl[(n+y)%5],14)
                elif q==4: s.ell(x,y-3.4,3.2,3.6,gd if n%2 else st,z0=14)
                else: box(x-3,y-7,x+3,y,RED if n%2 else BLU,14)
        window(160,26,34,36)
        for x,c,g_ in((226,st,gd),(238,gl[2],gd),(250,st,gd),(262,gl[0],gd)): s.cap((x,28),(x,60),1.5,1.5,c,z0=14);s.cap((x-5,61),(x+5,61),1.2,1.2,g_,z0=16);s.cap((x,62),(x,69),1.2,1.2,wd,z0=16)
        box(220,22,310,26,wd,20,tex=gn);s.ell(291,46,13,15,st,z0=12);s.ell(291,46,9.6,11.6,BLU,z0=16);s.ell(291,46,3,3.4,gd,z0=24);box(224,80,300,FY-3,wd,12,tex=gv);[s.ell(x,80,6.4,5,c,z0=20) for x,c in((234,gl[4]),(250,gl[2]),(266,gl[0]),(284,gl[4]))]
        counter(10,108);bottle(28,113,gl[1],90);bottle(35,113,gl[0],90);s.ell(84,110,5,3,gd,z0=92);s.cap((84,108),(84,101),.8,.8,gd,z0=93);s.cap((77,101),(91,101),.8,.8,gd,z0=93);[s.ell(x,106,3.2,1.6,gd,z0=94) for x in(77,91)];lamp(134,22);lamp(186,22);barrel(204,120,60)
    if k=='inn':
        box(222,40,298,FY,st,14,tex=lambda A,B:vnoise(A*.4,B*.4,5)*1.6);[box(222+((b//9)%2)*7+a*15-7,b,222+((b//9)%2)*7+a*15+7,b+8,st,15,(-.3,-.3,1),bias=.05*((a*3+b)%3-1),tex=lambda A,B:vnoise(A*.6,B*.6,5)*.9) for b in range(42,110,9) for a in range(0,6) if 222<=222+((b//9)%2)*7+a*15-7 and 222+((b//9)%2)*7+a*15+7<=298]
        box(238,72,282,FY,dk,22);s.ell(260,72,22,9,dk,z0=22,depth=.3);box(216,34,304,41,wd,30,(-.1,-.6,1),tex=gn);fi=[s.ramp('#a02a1c','#e8622c'),s.ramp('#f0862c','#ffc64a'),s.ramp('#ffe27a','#fffbd8')]
        for a,b,r,c,z in((260,98,14,0,30),(251,100,7,0,30),(270,100,7,0,30),(260,101,9.6,1,36),(253,103,5,1,36),(268,103,5,1,36),(260,104,5,2,44)): s.ell(a,b,r,r*1.25,fi[c],z0=z,clip=lambda A,B:B<109);s.poly([(a-r*.6,b-r*.7),(a+r*.1,b-r*2.1),(a+r*.7,b-r*.6)],fi[c],z0=z+3)
        s.cap((244,108),(276,109),2.6,2.6,dw,z0=60);s.cap((247,110),(273,106),2.4,2.4,wd,z0=62);[s.ell(x,31,2.4,2.8,c,z0=36) for x,c in((228,gl[0]),(292,gl[4]))];s.ell(260,24,10,8,gd,z0=32);s.ell(260,24,8,6.2,gr,z0=38,tex=lambda A,B:vnoise(A*.7,B*.7,2)*2)
        window(160,26,34,36);box(16,28,90,86,wd,8);[s.cap((x,34+(j%2)*0),(x,40),1,1,gd,z0=16) or s.ell(x,43,2,2.6,gd,z0=16) for j,x in enumerate(range(24,88,9))];[box(20,b,86,b+2.6,wd,18,(-.1,-.7,1)) for b in(50,68,84)];[box(x,55,x+6,68,c,14) for x,c in zip(range(23,82,8),[RED,BLU,wd,gd,RED,BLU,wd,RED])];[bottle(x,84,gl[j%5],16) for j,x in enumerate(range(26,86,11))]
        counter(14,104);lamp(134,24);lamp(187,24);box(26,106,42,113,RED,90,(-.2,-.5,1));s.ell(78,111,4,2.6,gd,z0=90);s.cap((78,109),(78,106),.7,.7,gd,z0=91);plant(202,118)
    if k=='clinic':
        for y in(30,54):
            shelf(12,100,y);[bottle(x,y,gl[(n*3+y)%5],14) for n,x in enumerate(range(18,98,7))]
        box(16,64,96,FY,wd,8,tex=gv);[box(19+a*26,68+b*14,41+a*26,79+b*14,wd,14,(-.2,-.2,1),tex=gn) or s.ell(30+a*26,73.5+b*14,1.4,1.4,gd,z0=20) for a in range(3) for b in range(3)]
        window(160,24,38,40);[s.path([(x,8),(x+1,16),(x,24)],1.4,3,gr,z0=22,tex=lambda A,B:vnoise(A,B,3)*2) or s.cap((x,8),(x,13),.8,.8,RED,z0=30) for x in(122,197,206)]
        for x in(226,280):
            box(x-4,58,x+34,FY+4,cl,18,(-.2,0,1),bias=-.22,tex=lambda A,B:np.cos(A*1.1)*.7);box(x-6,55,x+36,58,gd,24)
        box(232,98,304,106,cl,60,(-.1,-.8,1));box(232,106,304,122,BLU,58,(-.2,.1,1),tex=lambda A,B:np.cos(A*.6)*.7);box(228,84,234,128,wd,64);box(302,92,308,128,wd,64);s.ell(243,96,9,4.6,cl,z0=70)
        counter(14,104);s.ell(34,110,6,4,st,z0=90);s.cap((36,107),(41,100),1.1,1.1,wd,z0=96);bottle(56,113,gl[1],90);bottle(64,113,gl[2],90);bottle(86,113,gl[0],90);lamp(133,22);plant(212,122)
    if k=='tavern':
        for y in(32,56): shelf(12,100,y);[bottle(x,y,gl[(n*2+y)%5],14) if (n+y)%3 else s.ell(x,y-3.4,3,3.4,wd,z0=14,tex=gv) for n,x in enumerate(range(18,98,8))]
        for a,b in((26,FY),(48,FY),(70,FY),(92,FY)): s.ell(a,b-16,10,10.4,wd,z0=10,tex=lambda A,B:np.cos(A*1.5)*.5);s.ell(a,b-16,7.6,8,dw,z0=18,depth=1.2,tex=lambda A,B:np.cos(A*1.5)*.4);s.cap((a,b-11),(a,b-8.4),1.1,1.1,gd,z0=26)
        window(160,26,30,32);box(222,20,304,76,wd,10,tex=gn);box(226,24,300,72,dw,12,bias=.05,tex=lambda A,B:vnoise(A*.8,B*.8,3)*1.3)
        for a,b,c,r in((232,28,13,17),(249,30,15,12),(268,27,12,18),(284,31,12,14),(233,50,16,15),(253,47,12,18),(270,51,15,13),(287,49,10,16)): s.poly([(a,b),(a+c,b+.8),(a+c-.6,b+r),(a+.6,b+r-.8)],s.ramp('#a8925e','#d3c08a','#f0e4b8','#fffbe0'),n=(-.2,-.2,1),z0=18,group=700+int(a*3+b),tex=lambda A,B:-.35*(np.mod(B,3)<1)*(np.mod(A*1.3,7)<5.6));s.ell(a+c/2,b+1.6,1.1,1.1,gl[int(a)%5],z0=26)
        counter(12,106);[s.poly([(x-3,105),(x+3,105),(x+2.6,113),(x-2.6,113)],wd,n=(-.3,0,1),z0=90) or s.ell(x,105,3.2,1.6,cl,z0=94) or s.path([(x+3,107),(x+5.4,108.6),(x+3,111)],.7,.7,wd,z0=90) for x in(28,40,84)]
        s.ell(262,128,30,8,wd,z0=60,depth=2,tex=gn);s.cap((262,134),(262,154),4,5,dw,z0=52);[s.poly([(x-3,117),(x+3,117),(x+2.6,126),(x-2.6,126)],wd,n=(-.3,0,1),z0=72) or s.ell(x,117,3.2,1.6,cl,z0=76) for x in(250,276)];s.ell(263,125,6,2.6,cl,z0=70);[s.ell(263+a,122.6,2.4,2.2,gl[c],z0=74) for a,c in((-2,0),(2.4,2))];lamp(133,24);lamp(187,24);lamp(262,88 if 0 else 14);barrel(206,118,60)
    paste(o,s,amb=.3,gain=.82)
    # 灯りと周辺減光
    gxp=dict(guild=160,shop=160,inn=258,clinic=160,tavern=200)[k];gyp=dict(inn=98).get(k,46);r=np.hypot((X-gxp)/150,(Y-gyp)/92);lv=np.floor(np.clip(1.18-.52*r,.5,1.12)*14)/14;o*=lv[...,None];w=np.floor(np.clip(1-r*1.25,0,1)*6)/6*.17;o=o*(1-w[...,None])+rgb(glow)*w[...,None]
    lr=np.floor(np.clip(1-np.hypot((X-60)/70,(Y-104)/50),0,1)*5)/5*.12;o=o*(1-lr[...,None])+rgb('#ffdf9a')*lr[...,None]
    return finish(o,96)
if __name__=='__main__':
    # 例: python3 places.py town inn（省略時はすべて作成する）
    import sys
    for k in sys.argv[1:] or ('town','guild','shop','inn','clinic','tavern'):
        (town() if k=='town' else room(k)).save(f'../../assets/bg_{k}.png')
