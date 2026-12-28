# アイコンの生成。立体の部品を組み合わせて24×24の限定色に変換し、1枚の画像（assets/icons.png）と対応表（js/icon-map.js）を出力する
import math
import numpy as np
from PIL import Image
from engine import Scene, rgb

R={ # 暗い色から明るい色の順
 'gold':'#5a2f1e #9a5a24 #d0923a #f2c65c #fff3b0','steel':'#2c3450 #55668c #8fa3c4 #c8d6ea #fbfeff','iron':'#1e2234 #363e5a #59688a #8596b6 #bccbe0',
 'bone':'#6a4438 #a07a58 #cfb487 #efdfb6 #fffbe8','jade':'#0d3f44 #1a7060 #38a878 #82dc9a #e6ffd8','relic':'#561830 #952836 #d64c38 #f88f4a #fff0b0',
 'wood':'#3a1e1a #5d3622 #8a5a34 #b88552 #e2b87e','bark':'#2c1a20 #4a2e28 #6e4a36 #94694a #bd9468','leather':'#40201e #6e3a28 #9c5c36 #c4854c #e6b478',
 'red':'#4c1428 #8c2438 #c43c40 #ec7058 #ffb890','blue':'#1a2450 #2c4488 #4676bc #7cb0e4 #cdeaff','purple':'#2c1650 #523080 #8250b0 #b484dc #ead0ff',
 'green':'#123a34 #20603f #3f9050 #80c45e #d4f08c','leaf':'#0f3c30 #1c683c #46a048 #92d454 #e4fa9c','moss':'#1c3a28 #365c30 #5c8438 #8eb04a #c8dc7c',
 'paper':'#7a5038 #b08a60 #d8bc8a #f2e2b8 #fffbe6','stone':'#2c3240 #4a5460 #707c80 #9caaa4 #cfd8c8','ink':'#17121f #241c30 #3a3048 #564a64 #7c7088',
 'fire':'#7c1428 #cc3828 #f4742c #ffbc48 #fffad0','ice':'#28508c #4888c8 #7cc4ec #bce8fa #ffffff','volt':'#4a2c90 #8050d0 #c49aff #fff08c #ffffff',
 'venom':'#38104c #6a2484 #a044b4 #d484dc #ffd8fc','amber':'#6c2c14 #b05c18 #e89428 #ffc850 #fff6b8','pink':'#701c48 #b04070 #e87898 #ffb0c0 #ffe8ec',
 'skin':'#7c3c34 #b86c4c #e8a474 #ffd0a0 #fff0d0','teal':'#0c3848 #186470 #2c9c9c #6cd4c4 #d0fff0','cream':'#7c6858 #b8a488 #e0d4b4 #f8f4dc #ffffff','sky':'#1c3c70 #3068a8 #58a0d8 #98d4f4 #e8fcff','night':'#10142c #1c2450 #2c3c78 #4c64a8 #88a4dc',
}
R={k:v.split() for k,v in R.items()}

class Ic(Scene):
    SS=4
    def __init__(s,n=24): super().__init__(n,n);s.zz=0;s.top=0;s.rm={};s.px=[];s.under=[]
    def m(s,k):
        if k not in s.rm: s.rm[k]=s.ramp(*(R[k] if k in R else [k]))
        return s.rm[k]
    def zn(s,same): 
        if not same: s.zz+=2.4
        elif same=='up': s.zz+=.4
        return s.zz
    def e(s,cx,cy,rx,ry,m,same=0,**k): s.ell(cx,cy,rx,ry,s.m(m),z0=s.zn(same),**k);s.top=max(s.top,s.zz+(k.get('depth') or min(rx,ry)))
    def up(s): s.zz=max(s.zz,s.top-1.6)
    def c(s,p,q,r1,r2,m,same=0,**k): s.cap(p,q,r1,r2,s.m(m),z0=s.zn(same),**k)
    def l(s,pts,r1,r2,m,same=0,**k): s.path(pts,r1,r2,s.m(m),z0=s.zn(same),**k)
    def p(s,pts,m,n=(0,0,1),same=0,**k): s.poly(pts,s.m(m),n=n,z0=s.zn(same),**k)
    def b(s,pts,m,w=2,t=.95,same=0,bias=0):
        """縁に面取りを施した板"""
        X,Y=s.X,s.Y;M=np.zeros(X.shape,bool);D=np.full(X.shape,1e9);nx=np.zeros(X.shape);ny=np.zeros(X.shape);j=len(pts)-1
        ar=sum(pts[i-1][0]*pts[i][1]-pts[i][0]*pts[i-1][1] for i in range(len(pts)));sg=1 if ar>0 else -1
        for i in range(len(pts)):
            (xi,yi),(xj,yj)=pts[i],pts[j]
            M^=((yi>Y)!=(yj>Y))&(X<(xj-xi)*(Y-yi)/((yj-yi) or 1e-9)+xi)
            dx,dy=xi-xj,yi-yj;L=math.hypot(dx,dy) or 1e-9;u=np.clip(((X-xj)*dx+(Y-yj)*dy)/L/L,0,1);d=np.hypot(X-xj-dx*u,Y-yj-dy*u)
            q=d<D;D=np.where(q,d,D);nx=np.where(q,dy/L*sg,nx);ny=np.where(q,-dx/L*sg,ny);j=i
        k=np.where(D<w,t,0.);s._put(M,np.zeros(X.shape),nx*k,ny*k,np.ones(X.shape)*.8,s.m(m),z0=s.zn(same),bias=bias)
    def r(s,x,y,w,h,m,bw=1.5,**k): s.b([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],m,bw,**k)
    def blade(s,p,q,w,m,tip=3,w2=None,same=0):
        """2面からなる刃。p は根元、q は切っ先"""
        dx,dy=q[0]-p[0],q[1]-p[1];L=math.hypot(dx,dy);dx/=L;dy/=L;px,py=-dy,dx;w2=w if w2 is None else w2;e=(q[0]-dx*tip,q[1]-dy*tip);z=0
        for sg in(1,-1):
            P=[p,(p[0]+px*w*sg,p[1]+py*w*sg),(e[0]+px*w2*sg,e[1]+py*w2*sg),q];s.p(P,m,n=(px*.75*sg,py*.75*sg,.75),same=same or z);z=1
    def dot(s,*a): # (x,y,色) を仕上げに置く
        for x,y,c in a: s.px.append((x,y,c))
    def star(s,x,y,c='#ffffff',n=1): s.dot((x,y,c),*[(x+a*k,y+b*k,c) for k in range(1,n+1) for a,b in((1,0),(-1,0),(0,1),(0,-1))])
    def out(s):
        im=s.render(amb=.32,gain=.84);W=im.width
        for x,y,c in s.px:
            if 0<=x<W and 0<=y<W: im.putpixel((x,y),tuple(int(v) for v in rgb(c))+(255,))
        return im
def cv(P,n=6,closed=True):
    """点を通る滑らかな曲線"""
    N=len(P);o=[]
    for i in range(N if closed else N-1):
        a,b,c,d=(P[(i+k)%N] if closed else P[min(max(i+k,0),N-1)] for k in(-1,0,1,2))
        for j in range(n):
            t=j/n;o.append(tuple(.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t**3) for q in(0,1)))
    return o if closed else o+[P[-1]]
def arc(cx,cy,r,a0,a1,n=14,ry=None): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+(ry or r)*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def cres(cx,cy,r,a0,a1,w,n=14):
    """三日月形の軌跡。端に向けて細くなる"""
    A=[math.radians(a0+(a1-a0)*i/n) for i in range(n+1)]
    return [(cx+r*math.cos(a),cy+r*math.sin(a)) for a in A]+[(cx+(r-w*math.sin(math.pi*i/n)**.7)*math.cos(A[i]),cy+(r-w*math.sin(math.pi*i/n)**.7)*math.sin(A[i])) for i in range(n,-1,-1)]
def spark(cx,cy,r,k=.32,n=4,a0=-90): return [(cx+(r if i%2==0 else r*k)*math.cos(math.radians(a0+180/n*i)),cy+(r if i%2==0 else r*k)*math.sin(math.radians(a0+180/n*i))) for i in range(2*n)]

I={};ORDER=[]
def ic(f): I[f.__name__]=f;ORDER.append(f.__name__);return f

# ---- 部品 ----
def leaf(s,p,q,w,m='leaf',same=0):
    dx,dy=q[0]-p[0],q[1]-p[1];L=math.hypot(dx,dy);px,py=-dy/L*w,dx/L*w;a=(p[0]+dx*.4,p[1]+dy*.4);b=(p[0]+dx*.75,p[1]+dy*.75);z=same
    for sg in(1,-1):
        s.p(cv([p,(a[0]+px*sg,a[1]+py*sg),(b[0]+px*.62*sg,b[1]+py*.62*sg),q],closed=False),m,n=(px/w*.62*sg,py/w*.62*sg,.8),same=z);z=1
def flask(s,cx,cy,r,liq,neck='cream',cork='wood',nh=5,lv=.1):
    s.r(cx-1.7,cy-r-nh+1,3.4,nh+1,neck,1);s.e(cx,cy,r,r,'cream');s.e(cx,cy,r-1,r-1,liq,clip=lambda X,Y:Y>cy-r*lv,depth=r*1.1)
    s.r(cx-2.6,cy-r-nh+.4,5.2,1.8,neck,.8);s.r(cx-1.6,cy-r-nh-2,3.2,2.8,cork,1)
    x,y=int(cx-r*.5),int(cy-r*.1);s.dot((x,y,'#ffffff'),(x,y+1,'#ffffff'),(x+1,y-1,'#ffffff'))
def shield(s,cx,cy,w,h,m,rim='gold',same=0):
    f=lambda k:cv([(cx,cy-h*k),(cx+w*.55*k,cy-h*.86*k),(cx+w*k,cy-h*.8*k),(cx+w*k*.96,cy+h*.1*k),(cx+w*.55*k,cy+h*.66*k),(cx,cy+h*k),(cx-w*.55*k,cy+h*.66*k),(cx-w*k*.96,cy+h*.1*k),(cx-w*k,cy-h*.8*k),(cx-w*.55*k,cy-h*.86*k)],4)
    s.b(f(1),rim,1.5);k=1-1.9/w;P=f(k);s.p([p for p in P if p[0]<=cx+.01],m,n=(-.35,-.1,.9));s.p([p for p in P if p[0]>=cx-.01],m,n=(.5,.1,.8),same=1)
def flameshape(s,cx,by,w,h,m='fire',lean=0):
    f=lambda k,o:cv([(cx,by-o),(cx-w*.9*k,by-h*.16*k-o),(cx-w*k,by-h*.42*k-o),(cx-w*.5*k+lean*.3,by-h*.68*k-o),(cx-w*.1*k+lean,by-h*k-o),(cx+w*.38*k+lean*.6,by-h*.72*k-o),(cx+w*.55*k,by-h*.55*k-o),(cx+w*.8*k,by-h*.66*k-o),(cx+w*k,by-h*.36*k-o),(cx+w*.8*k,by-h*.1*k-o)],5)
    c=R[m];s.p(f(1,0),c[1]);s.p(f(.8,.5),c[2]);s.p(f(.58,.8),c[3]);s.p(f(.34,1),c[4])
def coin(s,x,y,r=4,m='gold',same=0): s.up();s.e(x,y,r+.9,r+.9,'bark',same=same,depth=.8);s.e(x,y,r,r,m,same=same,depth=1.2);s.e(x,y,r-1.5,r-1.5,m,bias=-.2,depth=.4);s.r(x-.6,y-r*.4,1.3,r*.8,m,.4,bias=.1)
def hilt(s,g,grip='leather',gem=None,a=(9.2,14.8),wd=4.4):
    x,y=a;s.c((x-.4,y+.4),(4.6,19.4),1.25,1.1,grip);s.e(3.9,20.1,1.8,1.8,g);s.c((x-wd*.72,y-wd*.72),(x+wd*.72,y+wd*.72),1.25,1.25,g)
    if gem: s.e(x,y,1.5,1.5,gem)
def shaft(s,p,q,m='wood',r=1.2): s.c(p,q,r,r,m)
def boot(s,x,y,m='leather',c='gold'):
    s.b(cv([(x,y),(x+6,y),(x+6,y+7),(x+11,y+9),(x+12,y+13),(x,y+13)],4),m,2);s.r(x-.6,y-1,7.4,3,c,1);s.r(x-.3,y+12,12.6,2,'ink',.8)
def scroll(s,x,y,w,h,m='paper'): s.b([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],m,1,t=.5);s.c((x-.6,y),(x+w+.6,y),1.8,1.8,m);s.c((x-.6,y+h),(x+w+.6,y+h),1.8,1.8,m)
def lines(s,x,y,w,n,c='#8a5a44',step=2):
    for i in range(n): s.dot(*[(x+k,y+i*step,c) for k in range(w-(i%2)*2)])
def tunic(s,m,trim,belt=None,sl=None):
    P=[(8,3),(16,3),(22,8),(20,12.5),(17.5,11),(18.5,21.5),(5.5,21.5),(6.5,11),(4,12.5),(2,8)];s.b(P,m,2.2,.8);s.c((9.4,3.6),(12,8),1.1,1.1,trim);s.c((14.6,3.6),(12,8),1.1,1.1,trim,same=1)
    if belt: s.r(6.2,14.4,11.6,2.4,belt,.9);s.r(10.7,13.8,2.8,3.4,'gold',.9)

# ---- 武器 ----
@ic
def sword1(s): s.blade((9,15),(21.6,2.4),1.9,'steel');hilt(s,'gold')
@ic
def sword2(s):
    s.p(cv([(8.4,13.4),(12.5,7.5),(17,3.6),(21.8,1.8)],closed=False)+cv([(21.8,1.8),(20.2,6.8),(16,11.4),(10.8,15.8)],closed=False),'bone',n=(-.35,-.35,.85))
    s.p(cv([(9.6,14.6),(14.5,9.2),(18.6,5),(21.8,1.8)],closed=False)+[(20.6,6.6),(18.4,7.4),(18.2,9.6),(15.8,10.4),(15.4,12.6),(12.8,13.2),(10.8,15.8)],'bone',n=(.62,.55,.5),same='up');hilt(s,'red','leather')
@ic
def sword3(s): s.blade((9,15),(22,2),3,'jade',tip=5,w2=2.6);s.c((11,13),(18,6),.55,.4,'gold');hilt(s,'gold','wood','amber',wd=5)
@ic
def gale(s): s.p(cres(12,12,11,150,300,2.6),'#6cd4c4');s.p(cres(12,12,10.5,-20,120,2.4),'#a8f4d8');s.blade((9,15),(21.6,2.4),2.4,'jade',tip=5);hilt(s,'relic','purple','amber',wd=5);s.star(20,14,'#e6fff4',1);s.star(4,7,'#e6fff4',1)
@ic
def mace1(s):
    shaft(s,(4,20),(14,10));s.e(3.9,20.1,1.6,1.6,'gold')
    for a in range(0,360,45): s.c((16,8),(16+6.6*math.cos(math.radians(a+20)),8+6.6*math.sin(math.radians(a+20))),1.6,.7,'iron')
    s.e(16,8,4.5,4.5,'steel')
@ic
def mace2(s):
    shaft(s,(4,20),(14,10),'bark');s.e(3.9,20.1,1.6,1.6,'red')
    s.e(16,8,4.6,4.6,'wood');s.up()
    for a in(-160,-115,-70,-25,20,65,110): s.b([(16+3.2*math.cos(math.radians(a-24)),8+3.2*math.sin(math.radians(a-24))),(16+7.6*math.cos(math.radians(a)),8+7.6*math.sin(math.radians(a))),(16+3.2*math.cos(math.radians(a+24)),8+3.2*math.sin(math.radians(a+24)))],'bone',1)
    s.c((12.2,11.8),(13.4,13),1.6,1.6,'red')
@ic
def mace3(s):
    shaft(s,(4,20),(14,10));s.e(3.9,20.1,1.7,1.7,'gold');s.b([(12,2.4),(18,1.4),(22.6,6),(21.6,12),(16,14),(10,8)],'jade',2.6);s.c((11.4,10.4),(13.8,12.8),1.6,1.6,'gold');s.b(spark(16.4,7.6,3,.5),'amber',1)
@ic
def warden(s):
    shaft(s,(4,20),(14,10),'bark',1.5);s.e(16,8,6,6,'relic');leaf(s,(14,11),(7.4,4.4),2.2);leaf(s,(15,12),(20.6,17),2.2);s.b(spark(16.4,7.6,4,.4),'gold',1);s.e(16.5,7.7,1.5,1.5,'jade');s.star(21,2,'#fff3b0',1)
@ic
def staff1(s): s.l(cv([(4,21),(9,15.5),(13,12),(15,8.6),(19,9.6),(20.6,6),(18,3)],4,False),1.4,.9,'wood');leaf(s,(12.4,11.6),(8.6,6.4),1.6);s.e(17.6,6.8,2,2,'teal')
@ic
def staff2(s): shaft(s,(3.6,20.6),(14,10),'bone',1.25);s.e(16.4,7.6,5,5,'bone');s.e(14.6,7,1.4,1.6,'ink');s.e(18.2,8.8,1.3,1.5,'ink',same=1);s.b([(13,11),(16,13.4),(12.4,13.8),(10.6,12)],'bone',1);s.dot((14,7,'#d484dc'),(18,9,'#d484dc'));leaf(s,(18.6,3.6),(22,1),1.3,'red')
@ic
def staff3(s): shaft(s,(3.4,20.8),(14,10),'wood',1.25);s.l(arc(17,7,5.2,100,340),1.3,.7,'gold');s.b([(17,2.4),(20.4,6),(17.6,11.4),(13.8,7.6)],'jade',2);s.c((12,10.6),(13.8,12.4),1.4,1.4,'gold');s.star(20,3,'#ffffff',1)
@ic
def firefly(s): shaft(s,(3.4,20.8),(13.4,10.8),'bark',1.25);s.l(cv([(13,11.4),(11,6),(15,2.4),(20.6,4)],5,False),1.2,.7,'gold');s.c((17.2,4.4),(17.2,6),.5,.5,'gold');flameshape(s,17,14,4,8.6);s.dot((21,8,'#fffad0'),(11,15,'#ffbc48'),(21,16,'#ffbc48'),(8,9,'#fffad0'))
@ic
def knife1(s): s.blade((10,14),(19.6,4.4),1.9,'steel',tip=4);hilt(s,'green','wood',a=(10,14),wd=3.2)
@ic
def knife2(s): s.p(cv([(8.6,12.6),(12,7),(20,2.6)],5,False)+cv([(20,2.6),(17.6,10),(11.6,15.4)],5,False),'bone',n=(-.2,-.3,.9));s.p([(10,14),(14,10),(20,2.6)]+cv([(20,2.6),(17.6,10),(11.6,15.4)],5,False)[1:],'bone',n=(.62,.55,.5),same='up');hilt(s,'red','leather',a=(9.8,14.2),wd=3.2)
@ic
def knife3(s): s.blade((10,14),(20.4,3.6),2.8,'jade',tip=6,w2=2.6);hilt(s,'gold','purple','amber',a=(9.8,14.2),wd=3.6)
@ic
def dew(s): s.blade((10,14),(20.4,3.6),2.4,'ice',tip=5,w2=2.2);hilt(s,'relic','blue','sky',a=(9.8,14.2),wd=3.6);s.b(cv([(18,12),(20.6,17),(18,20),(15.4,17)],5),'sky',1.6);s.star(17,17,'#ffffff',0);s.star(9,5,'#e8fcff',1)

# ---- 防具 ----
@ic
def cloth1(s): tunic(s,'wood','cream','leather')
@ic
def cloth2(s): 
    s.b(cv([(12,2),(17.6,4.6),(21,13),(22,21.6),(12,22.4),(2,21.6),(3,13),(6.4,4.6)],5),'moss',3,.8);s.p([(12,7),(15.4,22),(8.6,22)],'leather',n=(.2,0,.8));s.e(12,6.6,4,3.6,'ink')
    for x,y in((5,15),(7,10),(18,16),(17,10),(4,19),(19,20)): s.dot((x,y,'#e4fa9c'),(x+1,y,'#92d454'))
    s.e(12,11,1.7,1.7,'gold')
@ic
def cloth3(s): tunic(s,'purple','gold','sky');s.star(8,18,'#ffd8fc',0);s.star(15,19,'#fff6b8',0);s.star(16,11,'#ffd8fc',0);s.star(8,11,'#ffffff',0);s.star(12,20,'#ead0ff',0)
def cuir(s,m,trim,pl):
    s.b([(7.4,3),(10,5.4),(14,5.4),(16.6,3),(20,5.4),(19,11),(19.4,20.6),(12,22.4),(4.6,20.6),(5,11),(4,5.4)],m,2.4);s.e(4.6,6.6,3.4,3.4,pl);s.e(19.4,6.6,3.4,3.4,pl,same=1);s.c((5.4,16.4),(18.6,16.4),1.1,1.1,trim)
@ic
def mail1(s): cuir(s,'leather','iron','wood');s.c((12,7),(12,14),.5,.5,'ink');s.dot(*[(x,y,'#e6b478') for y in(8,10,12) for x in(10,14)])
@ic
def mail2(s): cuir(s,'jade','bone','jade');s.c((6.6,9.6),(17.4,9.6),.8,.8,'teal');s.c((6.6,13),(17.4,13),.8,.8,'teal')
@ic
def mail3(s): cuir(s,'stone','moss','stone');s.b(spark(12,10.6,4.6,.45),'gold',1);s.e(12,10.6,1.5,1.5,'sky')
@ic
def cap1(s): s.e(12,11.6,9,8.2,'cream',clip=lambda X,Y:Y<15);s.c((3.4,15),(20.6,15),2.1,2.1,'red');s.b([(18.6,15),(22.6,20),(19.6,22.4),(16.8,16.6)],'red',1.2)
@ic
def cap2(s):
    s.e(12,11,8.6,8.4,'leather',clip=lambda X,Y:Y<16)
    for x in range(4,22,3): s.e(x,16.4,2.5,2.8,'cream',same=x>4)
    s.c((5,17),(5,21),2,1.4,'cream');s.c((19,17),(19,21),2,1.4,'cream');s.e(12,3.4,2.2,2,'cream')
@ic
def helm2(s): s.b(cv([(12,2),(19.6,6),(20.6,14),(18.6,21),(12,22),(5.4,21),(3.4,14),(4.4,6)],5),'stone',3);s.b([(6.2,11),(10.6,12.4),(10.6,14.6),(6.6,14)],'ink',.6);s.b([(17.8,11),(13.4,12.4),(13.4,14.6),(17.4,14)],'ink',.6,same=1);s.c((12,4),(12,17),1,1,'stone');s.dot((8,13,'#98d4f4'),(15,13,'#98d4f4'),(6,6,'#8eb04a'),(7,5,'#c8dc7c'),(6,7,'#8eb04a'),(17,18,'#8eb04a'),(16,19,'#8eb04a'))
@ic
def helm3(s): s.l(cv([(12,4),(16,1.6),(21,3),(22.4,8)],4,False),2,1,'red');s.e(12,11.4,8.4,8.8,'jade');s.r(5,12,14,2.6,'gold',1);s.b([(6,14.6),(11,14.6),(9.6,21),(6.4,20)],'jade',1.4);s.b([(18,14.6),(13,14.6),(14.4,21),(17.6,20)],'jade',1.4);s.b([(12,8),(13.8,13.4),(12,18),(10.2,13.4)],'gold',1);s.e(12,9.4,1.3,1.3,'relic')
@ic
def charm1(s): s.l(arc(12,8,6.6,190,350),.8,.8,'red');s.b([(6,8),(18,8),(18,18),(12,22.4),(6,18)],'wood',2);s.b(spark(12,14,4.4,.4),'gold',1)
@ic
def charm2(s):
    s.l(arc(12,7,9,0,180,16,ry=8),.8,.8,'leather')
    for x,y,k in((4.6,11,.8),(8,14,1),(12,15.4,1.25),(16,14,1),(19.4,11,.8)): s.b([(x-1.6*k,y),(x+1.6*k,y),(x+.2,y+6*k)],'bone',1)
    s.e(12,14.6,1.6,1.6,'red')
@ic
def charm3(s): s.l(arc(12,14.6,7,0,360,24),1.7,1.7,'gold');s.b([(12,1.6),(16.4,5.4),(12,10.4),(7.6,5.4)],'purple',2);s.star(18,3,'#ffffff',1);s.dot((5,5,'#ead0ff'),(18,8,'#ead0ff'))
@ic
def charm4(s):
    s.l(arc(12,12,8,0,360,26,ry=7.4),1.6,1.6,'iron')
    for a in(-90,-18,54,126,198): s.e(12+8*math.cos(math.radians(a)),12+7.4*math.sin(math.radians(a)),2.9,2.9,'amber')

# ---- 道具と素材 ----
@ic
def potion(s): flask(s,12,14.6,7,'red')
@ic
def potion2(s): s.b([(8,10),(16,10),(20.4,20),(18.6,22.2),(5.4,22.2),(3.6,20)],'cream',1.2);s.b([(7.4,14),(16.6,14),(19,20),(18,21.2),(6,21.2),(5,20)],'pink',2);s.r(9.6,4.6,4.8,7,'cream',1);s.r(8.6,4,6.8,2,'gold',.8);s.b(cv([(12,4),(9.4,2.4),(12,1),(14.6,2.4)],4),'red',1);s.r(10.8,15,2.4,5.4,'cream',.6);s.r(9.3,16.5,5.4,2.4,'cream',.6,same=1);s.dot((7,16,'#ffffff'),(6,18,'#ffffff'))
@ic
def tonic(s): s.b(cv([(12,2),(15,8),(19,14.6),(16.8,20.8),(12,22.4),(7.2,20.8),(5,14.6),(9,8)],6),'sky',3.4);s.e(12,15.6,3.2,3.4,'ice');s.dot((8,14,'#ffffff'),(8,15,'#ffffff'),(9,12,'#ffffff'));s.star(19,5,'#e8fcff',1);s.star(4,8,'#e8fcff',0)
@ic
def antidote(s): s.c((12,22),(12,11),1,.8,'green');leaf(s,(12,16),(3,10.4),3);leaf(s,(12,16),(21,10.4),3);leaf(s,(12,13),(12,2),3.2);s.r(9.4,17,5.2,2.6,'paper',.8);s.b([(14,18),(18,16.6),(17.6,20.6)],'paper',.8)
@ic
def salts(s): s.r(5,10.6,14,11.6,'purple',2);s.b([(5,10.6),(19,10.6),(16,6.6),(8,6.6)],'purple',1);s.r(9.4,3,5.2,4.6,'gold',1.2);s.r(7,13,10,6.4,'paper',.8);s.b(spark(12,16.2,2.8,.4),'gold',.8);s.l(cv([(15,4),(19,3),(18,.8),(22,1.6)],3,False),.6,.5,'cream')
@ic
def bell(s): s.l(arc(12,4.4,2.4,0,360,14),.8,.8,'red');s.b(cv([(12,4.4),(16.6,7),(17.8,14),(21,18.6),(12,20),(3,18.6),(6.2,14),(7.4,7)],5),'gold',3.4);s.e(12,20.4,2.4,2.2,'amber');s.c((4.4,17.6),(19.6,17.6),.8,.8,'amber');s.b(cv([(17,2),(22,4),(18.6,8),(15.6,5)],4),'red',1.2)
@ic
def fang(s): s.p(cv([(7,4),(12,3),(17,5),(16.6,12),(12.6,18),(6,22)],6),'bone',n=(-.3,-.3,.8));s.p(cv([(14,4.4),(17,5),(16.6,12),(12.6,18),(6,22),(11.6,14)],6),'bone',n=(.62,.45,.5),same='up');s.e(11.8,4.4,6,2.8,'red');s.e(11.8,3.8,4.4,1.7,'pink')
@ic
def mossfur(s):
    s.b(cv([(6,3),(12,4.6),(18,3),(21,8),(19,13),(21.6,20),(15,19),(12,22.4),(9,19),(2.4,20),(5,13),(3,8)],4),'moss',2.4)
    for x,y in((8,8),(14,7),(11,12),(6,16),(16,14),(12,17),(17,9)): s.dot((x,y,'#e4fa9c'),(x+1,y+1,'#365c30'),(x,y+1,'#c8dc7c'))
@ic
def shell(s): s.e(12,12.6,9.6,9,'jade',depth=5);s.up();s.b(cv([(6,6),(12,3.4),(18,6),(12,9.4)],5),'teal',1.6);s.l(cv([(12,3.8),(12.6,12),(12,21.4)],5,False),.7,.7,'teal');s.l(cv([(4,9),(8,12),(9,20)],4,False),.5,.5,'teal');s.l(cv([(20,9),(16,12),(15,20)],4,False),.5,.5,'teal');s.dot((7,7,'#ffffff'),(8,6,'#ffffff'),(6,8,'#ffffff'))
@ic
def shard(s): s.b([(5,4),(13,2),(20,7),(18,12),(21,17),(13,22),(9,17),(4,16),(7,10)],'stone',2.2);s.b([(9,8),(14,7.4),(15.4,10.6),(10.4,11.6)],'ink',.6);s.dot((12,9,'#98d4f4'),(13,9,'#e8fcff'),(6,14,'#8eb04a'),(7,15,'#c8dc7c'),(8,15,'#8eb04a'),(16,18,'#8eb04a'),(15,19,'#c8dc7c'))
@ic
def dust(s): s.e(12,16.4,9,6.4,'purple');s.e(12,13.4,6.6,3,'ink');s.b(cv([(6.4,13.4),(9.4,9),(12,7),(14.6,9),(17.6,13.4),(12,15.4)],5),'volt',2);s.star(5,5,'#fff08c',1);s.star(17,3,'#ffffff',1);s.dot((11,3,'#ead0ff'),(20,8,'#fff08c'),(8,8,'#ead0ff'))
@ic
def herb(s):
    for q,w in(((3,8),3.4),((21,8),3.4),((7.6,2),3)): leaf(s,(12,17),q,w,'green')
    leaf(s,(12,16),(16.4,2.4),3,'leaf');s.c((12,15),(10.6,22.4),1.2,1,'moss');s.c((12.6,16),(14,22),.8,.8,'moss');s.c((9.6,18.4),(14.8,18.4),1.1,1.1,'red');s.up()
    for a in range(0,360,72): s.e(12+2.5*math.cos(math.radians(a-90)),11+2.5*math.sin(math.radians(a-90)),1.7,1.7,'cream',same=a>0)
    s.up();s.e(12,11,1.4,1.4,'gold')
@ic
def resin(s): s.b(cv([(13,1.6),(16,7),(20,13),(18,20),(12,22.4),(6,20),(4,13),(9,7)],5),'amber',3.8);leaf(s,(9.4,18),(14,10.4),1.7,'moss');s.dot((7,12,'#ffffff'),(7,13,'#ffffff'),(8,11,'#ffffff'),(12,5,'#ffffff'))
@ic
def relic(s): s.b(arc(12,12,10.4,22,382,8),'stone',2.4);s.b(arc(12,12,6.6,22,382,8),'ink',.8);s.e(12,12,4.6,4.6,'teal');s.b(spark(12,12,4,.36),'ice',1);s.dot((4,9,'#6cd4c4'),(19,15,'#6cd4c4'),(9,4,'#6cd4c4'),(14,19,'#6cd4c4'))
@ic
def antler(s):
    for sg in(1,-1):
        x=lambda v:12+sg*v
        s.l(cv([(x(1),21),(x(3),15),(x(7.4),12),(x(9.6),6),(x(8),2)],5,False),1.7,.7,'bone');s.l(cv([(x(4),14.6),(x(4),9),(x(5.6),5)],4,False),1.1,.6,'bone');s.l([(x(8.4),10),(x(10.8),9)],1,.6,'bone')
    s.e(12,20,3,2.4,'moss');leaf(s,(12,19),(6,18),1.6);leaf(s,(12,19),(18,18),1.6);s.star(12,8,'#fff6b8',1)

# ---- 剣士の技 ----
def slashes(s,c1='#ffffff',c2='#7fe0c4',c3='#2c9c9c'): s.p(cres(9,15,14,-75,15,5.6),c3);s.p(cres(9.4,14.6,13,-70,10,4),c2);s.p(cres(9.8,14.2,12.2,-64,4,2.2),c1)
@ic
def power(s): slashes(s,'#ffffff','#ffd873','#d64c38');s.blade((7,17),(16.6,7.4),1.9,'steel');hilt(s,'gold',a=(7,17),wd=3.6)
@ic
def whirl(s): s.p(cres(12,12,11,-170,20,4.4),'#7fe0c4');s.p(cres(12,12,10,-160,0,2.4),'#ffffff');s.p(cres(12,12,11,10,200,4.4),'#2c9c9c');s.p(cres(12,12,10,20,180,2.2),'#d0fff0');s.b(spark(12,12,5,.4),'steel',1)
@ic
def flame(s): flameshape(s,13.6,20,7.6,17.6,lean=3);s.blade((8.4,15.6),(19.6,4.4),1.7,'amber');hilt(s,'gold',a=(8,16),wd=3.6)
@ic
def chase(s): s.p(cres(6,17,14,-80,10,3.4),'#7fe0c4');s.p(cres(6,17,13,-74,4,1.6),'#ffffff');s.p(cres(3,20,12,-78,8,3),'#2c9c9c');s.p(cres(3,20,11.2,-72,2,1.4),'#d0fff0');s.b(spark(17,17.4,5.6,.36),'gold',1.2)
@ic
def blade(s): s.b([(4,3),(20,3),(20,17),(12,22.4),(4,17)],'red',1.6);s.r(3,2,18,2.6,'gold',1);s.blade((12,16),(12,6),1.7,'steel',tip=2.6);s.c((8.6,15.6),(15.4,15.6),.9,.9,'gold');s.c((12,16),(12,19),.8,.8,'gold')
# ---- 盾兵の技 ----
@ic
def taunt(s): s.c((9,12),(5,12.6),2,1.6,'leather');s.b([(8,8.6),(16,4),(17.6,18.4),(8,15)],'gold',2);s.e(16.8,11.2,2,7.2,'amber');s.e(17,11.2,1,5,'ink');s.b([(20,7),(23,5),(21,9.6)],'#ff8468',.5);s.b([(20.4,11),(23.4,11.4),(20.4,13)],'#ffd873',.5);s.b([(20,14.8),(22.6,17.6),(19.4,16.8)],'#ff8468',.5)
@ic
def cover(s): shield(s,6.6,13.6,5.4,7.4,'teal','steel');shield(s,17.4,13.6,5.4,7.4,'teal','steel');shield(s,12,11.6,7.4,9.6,'blue');s.b(spark(12,10.6,4.4,.38),'gold',1)
@ic
def smash(s): s.b(spark(16,8,8.4,.52,8),'amber',1.4);s.b(spark(16,8,5,.55,8,-70),'cream',1);shield(s,9,14.4,6.8,8.6,'jade');s.e(9,13.4,2.2,2.2,'gold')
@ic
def armor(s): shield(s,12,12,9.4,10.6,'iron');shield(s,12,11.6,5.6,6.8,'jade','steel')
@ic
def endure(s): flameshape(s,12,22.6,9.6,21,'volt');f=cv([(12,21),(5,14.4),(3.8,9.6),(7.4,6.4),(12,9.4),(16.6,6.4),(20.2,9.6),(19,14.4)],6);s.b(f,'red',2.6);s.dot((7,9,'#ffffff'),(8,8,'#ffffff'),(6,10,'#ffffff'));s.l([(12,10),(10.4,13),(13.4,15),(12,18)],.6,.5,'gold')
# ---- 術師の技 ----
@ic
def fire(s): flameshape(s,12,22,9.4,20.6);s.dot((4,5,'#ffbc48'),(20,4,'#f4742c'),(21,8,'#ffbc48'))
@ic
def ice(s): 
    s.b([(12,1),(15.4,7),(14.6,19),(12,22.6),(9.4,19),(8.6,7)],'ice',2.2);s.b([(4,8),(7.4,11),(9.4,20),(8,22),(4.6,18)],'sky',1.8);s.b([(20,8),(16.6,11),(14.6,20),(16,22),(19.4,18)],'sky',1.8);s.star(19,3,'#ffffff',1);s.star(5,3,'#e8fcff',0)
@ic
def volt(s): s.b([(14,1),(4.6,12.6),(10.6,12.6),(7.4,22.6),(19.6,9.4),(13,9.4),(18,1)],'amber',1.8);s.dot((3,6,'#ead0ff'),(4,7,'#c49aff'),(20,15,'#ead0ff'),(19,16,'#c49aff'),(21,16,'#c49aff'),(20,17,'#ead0ff'),(3,18,'#c49aff'),(4,17,'#ead0ff'))
def book(s,m,gem=None): s.b([(4,4),(17,2.4),(19.6,19),(6.6,21.6)],m,2);s.b([(6.6,21.6),(19.6,19),(20,21),(7.4,23)],'paper',.6);s.c((4.4,4.6),(6.8,21.2),1.2,1.2,'gold')
@ic
def lore(s): book(s,'purple');s.b(spark(12.4,11.4,5,.4),'gold',1.2);s.e(12.4,11.4,1.5,1.5,'sky')
@ic
def calm(s):
    for q in((3.4,14),(20.6,14),(6.6,9.6),(17.4,9.6),(12,7.4)): leaf(s,(12,20.6),q,2.9,'pink')
    leaf(s,(12,21),(4,19.4),2,'purple');leaf(s,(12,21),(20,19.4),2,'purple');s.b(cv([(12,.8),(14,4),(12,6.2),(10,4)],5),'sky',1)
# ---- 薬師の技 ----
@ic
def heal(s): s.b(cv([(12,22),(4,14),(2.6,8.4),(6.8,4),(12,7.4),(17.2,4),(21.4,8.4),(20,14)],6),'green',3);s.r(10.4,8,3.2,10,'cream',.8);s.r(7,11.4,10,3.2,'cream',.8,same=1);s.dot((6,7,'#ffffff'),(5,8,'#ffffff'))
@ic
def healall(s): s.l(arc(12,12,9.8,0,360,28),1,1,'leaf');s.r(9.8,5,4.4,14,'cream',1.2);s.r(5,9.8,14,4.4,'cream',1.2,same=1);[s.e(12+9.8*math.cos(math.radians(a)),12+9.8*math.sin(math.radians(a)),2,2,'gold') for a in(-45,45,135,225)]
@ic
def revive(s):
    for sg in(1,-1):
        for i,(a,b) in enumerate((((10.4,3.4),5.6),((10.8,8),4.6),((9,12.6),3.6))): leaf(s,(12+sg*2.4,14+i*1.4),(12+sg*a[0],a[1]+1),1.9,'cream')
    s.b(cv([(12,22),(7.4,16.4),(6.6,12.6),(9.2,10.4),(12,12.4),(14.8,10.4),(17.4,12.6),(16.6,16.4)],5),'pink',2);s.l(arc(12,4,4,0,360,18,ry=1.7),.7,.7,'gold')
@ic
def venom(s): flask(s,12,14.6,7,'venom','cream','ink');s.e(12,15,3,2.6,'cream');s.dot((11,15,'#38104c'),(13,15,'#38104c'),(11,17,'#cfb487'),(13,17,'#cfb487'),(4,5,'#d484dc'),(5,4,'#ffd8fc'),(19,6,'#d484dc'))
@ic
def care(s): s.b(cv([(3,8),(15,8),(15,20),(12,22),(6,22),(3,20)],4,True),'cream',2.4);s.b(cv([(14,18),(22.6,19),(22,22.8),(12,22)],3),'cream',1);s.e(9,8,6.4,3.6,'paper',depth=1.4);s.l(arc(9,8,3.6,0,360,18,ry=1.9),.5,.5,'leather');s.dot((9,8,'#6e3a28'),(8,8,'#6e3a28'));s.r(7.8,13,2.6,6.4,'red',.6);s.r(5.9,14.9,6.4,2.6,'red',.6,same=1);leaf(s,(15,10),(22,3),2.6)

# ---- 施設と項目 ----
@ic
def m_guild(s): s.c((3.4,2),(20.6,2),1.1,1.1,'gold');s.b([(4,3),(20,3),(20,18),(16,22.4),(12,18.6),(8,22.4),(4,18)],'blue',2);s.l(arc(12,10.6,5.2,0,360,24),.9,.9,'cream');s.b(spark(12,10.6,7,.3),'gold',1.2);s.e(12,10.6,1.5,1.5,'red');s.e(3.4,2,1.6,1.6,'gold');s.e(20.6,2,1.6,1.6,'gold')
@ic
def m_shop(s): s.b([(3.6,10),(20.4,10),(19.4,22),(4.6,22)],'wood',1.6);s.r(9.6,14,4.8,8,'ink',.6);s.r(9.9,14.4,4.2,7.6,'amber',1);[s.b([(2+i*4,3),(6+i*4,3),(6.4+i*4,10),(4.2+i*4,12),(1.8+i*4,10)],'red' if i%2==0 else 'cream',1,same=i>0) for i in range(5)];s.c((2,3),(22,3),1.2,1.2,'gold')
@ic
def m_inn(s): s.r(1.8,8,2.8,14,'wood',1);s.r(19.4,12,2.8,10,'wood',1);s.r(4,15.6,16,4,'wood',1);s.e(8,12.8,4,2.8,'cream');s.b(cv([(8,13),(19.6,12.4),(20,17.6),(5,17.6)],4),'blue',2);s.p(cres(16.6,5,4.6,60,300,3),'#fff3b0');s.star(20,4,'#ffffff',0);s.star(9,4,'#fff3b0',1)
@ic
def m_clinic(s): s.b(cv([(3,11),(21,11),(19,18.6),(16,21),(8,21),(5,18.6)],4),'cream',2.4);s.r(7.4,20.4,9.2,2.2,'cream',.8);s.c((13,11),(19.6,2.6),1.3,1.8,'wood');leaf(s,(10,11),(4,3.4),2.4);leaf(s,(10,11),(12,2),2);s.c((2.6,11),(21.4,11),1.1,1.1,'stone');s.r(11,13,2,6,'red',.4);s.r(9,15,6,2,'red',.4,same=1)
@ic
def m_tavern(s): s.l(arc(16,14,5,-80,80,14),1.6,1.6,'wood');s.r(4,8,12.4,14,'wood',2.2);s.c((4,11.6),(16.4,11.6),.9,.9,'gold');s.c((4,19),(16.4,19),.9,.9,'gold');[s.e(x,y,r,r,'cream') for x,y,r in((5,7,3),(9.4,5,3.8),(14.6,6.6,3.2))];s.c((6,8),(6,12.6),1.3,1,'cream')
@ic
def m_gate(s): s.b(cv([(2.6,22.4),(2.4,10),(6,3.4),(12,1.6),(18,3.4),(21.6,10),(21.4,22.4)],5),'stone',2.6);s.b([(7,22.4)]+arc(12,11,5,180,360,10)+[(17,22.4)],'ink',.8);s.p([(9,22.4),(12,13),(15,22.4)],'#46a048');s.p([(10.6,22.4),(12,15),(13.4,22.4)],'#e4fa9c');leaf(s,(4,6),(1.4,13),1.8);leaf(s,(6,4),(12,1),1.6);leaf(s,(18,4),(22.4,9.4),1.8);leaf(s,(19,6),(20,14),1.6,'green')
@ic
def m_record(s): book(s,'teal');[s.c((15+3*math.cos(math.radians(a+22)),14.6+3*math.sin(math.radians(a+22))),(15+6.6*math.cos(math.radians(a+22)),14.6+6.6*math.sin(math.radians(a+22))),1.5,1.3,'gold',same=a>0) for a in range(0,360,45)];s.e(15,14.6,5.2,5.2,'gold',depth=1.4);s.e(15,14.6,2,2,'ink',depth=.6)
@ic
def m_form(s):
    for x,m,h in((5.4,'purple','night'),(18.6,'green','gold')): s.b(cv([(x-4.6,20),(x-3.6,14),(x,12.4),(x+3.6,14),(x+4.6,20)],4),m,2);s.up();s.e(x,8.4,3.6,3.8,h,depth=2);s.b(cv([(x-2.6,9),(x+2.6,9),(x+2,12),(x,12.8),(x-2,12)],4),'skin',1);s.dot((int(x-1),10,'#17121f'),(int(x+1),10,'#17121f'))
    s.b(cv([(4.4,23.4),(6.4,17.6),(12,15.6),(17.6,17.6),(19.6,23.4)],4),'blue',2.4);s.b([(9.6,16),(14.4,16),(12,20)],'red',1);s.e(12,9.4,5.2,5.4,'red',depth=2);s.b(cv([(8,10),(16,10),(15.4,14.4),(12,16),(8.6,14.4)],4),'skin',1.2);s.dot((10,12,'#17121f'),(13,12,'#17121f'),(10,11,'#17121f'),(13,11,'#17121f'))
@ic
def m_reg(s): s.b([(3,5),(16,3),(18,21),(5,23)],'paper',1.2,t=.6);lines(s,6,9,8,5);s.p(cv([(11,18),(13,10),(18,3),(22.6,1),(22,7),(17,13)],5),'cream',n=(-.3,-.3,.8));s.p(cv([(11,18),(17,8),(22.6,1),(22,7),(17,13)],5),'sky',n=(.5,.4,.7),same=1);s.c((11.4,17.4),(9.4,20.4),.7,.4,'ink')
@ic
def m_skill(s): book(s,'blue');s.b(spark(12.4,11.4,6,.45,5),'gold',1.4)
@ic
def m_equip(s): s.blade((6,18),(20.6,3.4),1.7,'steel');s.c((4,20),(6,18),1.1,1.1,'leather');s.c((3.6,14.6),(9.4,20.4),1.1,1.1,'gold');shield(s,15,14.4,6.6,8.2,'green');s.b(spark(15,13.6,3.4,.4),'gold',1)
@ic
def m_talk(s): s.b(cv([(4,4),(12,2.6),(20,4),(22,10),(20,15.6),(12,17),(4,15.6),(2,10)],4),'cream',2,.7);s.b([(6,15),(12,16),(5,22)],'cream',1);s.e(7.4,10,1.5,1.5,'blue');s.e(12,10,1.5,1.5,'blue');s.e(16.6,10,1.5,1.5,'blue')
@ic
def m_leave(s): s.r(9,2,12.6,20,'ink',.8);s.b([(9,2),(16,4.6),(16,24),(9,22)],'wood',1.4);s.e(14,13,1,1,'gold');s.b([(10.6,12),(5.6,7),(5.6,10.2),(.8,10.2),(.8,13.8),(5.6,13.8),(5.6,17)],'amber',1.2)
@ic
def m_bag(s): s.l(arc(12,7,4.6,180,360),1,1,'leather');s.b(cv([(6,7),(18,7),(21,14),(20,21),(12,22.4),(4,21),(3,14)],4),'leather',2.8);s.b(cv([(5,6.4),(19,6.4),(18.4,12.4),(12,15),(5.6,12.4)],4),'wood',1.8);s.r(10.2,11.4,3.6,5,'gold',1);s.r(6,17,3,3,'wood',.8);s.r(15,17,3,3,'wood',.8)
@ic
def m_sell(s): s.b(cv([(8,8),(13,8),(18,15),(17,21),(10,22.4),(3,21),(2.6,15)],5),'leather',3);s.b(cv([(6.6,3),(10.4,4.6),(14.6,3),(13,8),(8,8)],4),'leather',1.4);s.c((7.6,8.2),(13.4,8.2),1,1,'red');coin(s,18,18.6,4);coin(s,19,12.4,3.4);s.b(spark(10,15.4,3,.45),'gold',.8)
@ic
def m_deliver(s): leaf(s,(8,10),(4,2),2.4);s.b([(12,2),(16,5),(14.6,10),(9.6,8)],'amber',1.6);s.e(18,8,3.4,3.4,'jade');s.b([(2.4,10),(21.6,10),(20.4,22),(3.6,22)],'wood',1.6);s.c((3,14),(21,14),.7,.7,'bark');s.c((3.4,18),(20.6,18),.7,.7,'bark');s.r(2,9,20,2.4,'wood',.9)
@ic
def m_stay(s): s.p(cres(11,11,9.6,50,330,8,20),'#fff3b0');s.p(cres(11.6,11.4,8.6,60,320,5,20),'#f2c65c');s.b(spark(18,7,4,.36),'cream',1);s.star(20,16,'#cdeaff',1);s.star(13,20,'#ffffff',0)
@ic
def m_cure(s): s.r(3,7.4,18,14.6,'cream',2);s.l([(8.4,7),(8.4,4),(15.6,4),(15.6,7)],1,1,'leather');s.r(10.2,10,3.6,10,'red',.8);s.r(7,13.2,10,3.6,'red',.8,same=1)
@ic
def m_quest(s): scroll(s,5,4,14,16);lines(s,7,8,9,4);s.e(16.6,17.6,3.9,3.9,'red',depth=1.4);s.b(spark(16.6,17.6,2.6,.5),'gold',.6)
@ic
def m_map(s): s.b([(2,5),(8.6,3),(15.4,5),(22,3),(22,19),(15.4,21),(8.6,19),(2,21)],'paper',1,t=.5);s.p([(8.6,3),(15.4,5),(15.4,21),(8.6,19)],'paper',n=(.5,0,.75));s.dot(*[(x,y,'#3f9050') for x,y in((4,15),(5,14),(5,13),(6,12),(7,12),(9,11),(10,11),(11,12),(12,13),(13,13),(14,12))]);s.l([(16.6,7),(20,10.4)],.8,.8,'red');s.l([(20,7),(16.6,10.4)],.8,.8,'red',same=1);s.dot((4,16,'#8c2438'),(4,8,'#46a048'),(5,7,'#46a048'),(6,8,'#46a048'))
@ic
def m_help(s): s.b(cv([(6,7),(18,7),(22,12),(22.6,18.6),(19,20),(15.6,16.6),(8.4,16.6),(5,20),(1.4,18.6),(2,12)],4),'iron',2.4);s.r(5.4,9,2,6,'cream',.5);s.r(3.4,11,6,2,'cream',.5,same=1);s.e(18,10.4,1.4,1.4,'red');s.e(20,12.4,1.3,1.3,'gold');s.e(16,12.4,1.3,1.3,'sky');s.e(18,14.2,1.3,1.3,'leaf');s.l(cv([(12,7),(12,4),(15,3),(15,1)],4,False),.6,.6,'ink')
@ic
def m_sound(s): s.l(arc(13,11.4,5.4,-52,52,10),.9,.9,'sky');s.l(arc(13,11.4,9,-48,48,14),1,1,'sky');s.c((7,3),(7,5.6),1.1,1.1,'gold');s.b(cv([(7,4.4),(11,7),(11.6,13),(13.6,17.6),(1.6,17.6),(3,13),(3,7)],5),'gold',2.6);s.c((2.4,17.8),(12.6,17.8),1.1,1.1,'gold');s.e(7.2,20.6,2,1.9,'wood')
@ic
def m_suspend(s): s.r(4,1.8,16,3.2,'gold',1.2);s.r(4,19.4,16,3.2,'gold',1.2);s.b([(6.4,5),(17.6,5),(13,12),(17.6,19.4),(6.4,19.4),(11,12)],'sky',1.4);s.p([(8.4,7.4),(15.6,7.4),(12,11.6)],'#ffc850');s.p([(8,19.4),(12,14.6),(16,19.4)],'#ffc850');s.dot((11,13,'#fff6b8'),(12,13,'#fff6b8'))
@ic
def m_walk(s): boot(s,8,4);s.c((2,8),(6,8),.6,.6,'cream');s.c((1.4,12),(6,12),.6,.6,'cream');s.c((3,16),(6,16),.6,.6,'cream')
@ic
def m_title(s): s.c((12,23),(12,11),2.4,1.8,'bark');[s.e(x,y,r,r*.9,'leaf',same=0) for x,y,r in((6,10,5),(18,10,5),(12,6,6),(12,11,4.6))];s.dot((8,7,'#ffffff'),(9,5,'#e4fa9c'))
@ic
def m_new(s): s.c((12,22),(12,12),1.2,1,'green');leaf(s,(12,15),(3,6),4);leaf(s,(12,14),(21,4),4.4);s.b(cv([(4,21),(12,18.6),(20,21),(20,23.4),(4,23.4)],4),'bark',1);s.star(12,3,'#fff3b0',1)
@ic
def m_load(s): s.b([(2,6),(11,4),(12,6),(13,4),(22,6),(22,20),(13,18.4),(12,20.4),(11,18.4),(2,20)],'paper',1.4,t=.6);s.c((12,5.6),(12,19.6),.6,.6,'wood');lines(s,4,9,6,4);s.b([(15,3),(19,3.6),(19,14),(17,11.6),(15,13.4)],'red',1)
# ---- 戦闘 ----
@ic
def m_guard(s): shield(s,12,12,9.4,10.6,'blue');s.b(spark(12,11,5.4,.36),'gold',1.4);s.e(12,11,1.5,1.5,'cream')
@ic
def m_spell(s): s.b(spark(12,12.6,10.6,.42,5),'gold',2.4);s.e(12,12.6,3.2,3.2,'sky');s.star(20,4,'#ffffff',1);s.star(3,5,'#fff3b0',0);s.star(20,20,'#fff3b0',0)
@ic
def m_flee(s): boot(s,9,6,'green');leaf(s,(11,10),(2,3),2,'cream');leaf(s,(11,12),(1,8),2,'cream');leaf(s,(11,14),(2,13),1.8,'cream');s.c((2,20),(6,20),.6,.6,'sky')
@ic
def m_prev(s): s.b([(2,12),(11,3.4),(11,8.4),(22,8.4),(22,15.6),(11,15.6),(11,20.6)],'steel',2.2)
@ic
def m_again(s): s.l(arc(12,12.4,7.6,-60,130,16),1.8,1.8,'amber');s.l(arc(12,12.4,7.6,120,310,16),1.8,1.8,'amber');s.b([(12,1),(12,9.4),(18.4,5.4)],'gold',1.2);s.b([(12,15.4),(12,23.8),(5.6,19.6)],'gold',1.2)
@ic
def m_close(s): s.l([(5,5),(19,19)],2.2,2.2,'red');s.l([(19,5),(5,19)],2.2,2.2,'red',same=1)
@ic
def m_ok(s): s.b([(2,13),(6,9),(10,13),(18.6,3),(22.4,6.6),(10.4,21)],'leaf',2)
@ic
def m_chest(s): s.b(cv([(3,11),(4,5.6),(8,3.6),(16,3.6),(20,5.6),(21,11)],4),'leather',1.8);s.r(3,11,18,10.6,'wood',1.8);s.c((3,11.4),(21,11.4),1,1,'gold');s.r(4.6,4.4,2.4,17,'gold',.9);s.r(17,4.4,2.4,17,'gold',.9);s.r(10,9.6,4,5.4,'gold',1.2);s.dot((12,12,'#17121f'),(12,13,'#17121f'),(11,12,'#17121f'),(11,13,'#17121f'))
@ic
def m_stairs(s): s.r(2,2,20,20,'ink',1);[s.r(3+i*4.4,4+i*4.4,18.4-i*4.4,4.2,'stone',1.1) for i in range(4)];s.b([(5,12),(8.4,16),(6.6,16),(6.6,21),(3.4,21),(3.4,16),(1.6,16)],'amber',1)
@ic
def m_exp(s): s.b(spark(12,13,10.8,.5,5),'sky',2.4);s.b([(12,7),(16,12.4),(13.6,12.4),(13.6,18),(10.4,18),(10.4,12.4),(8,12.4)],'cream',1)
@ic
def m_gold(s): coin(s,8,17,5.4);coin(s,16.4,16.4,5.4);coin(s,12,9,6.4);s.star(17,4,'#ffffff',1)

# ---- 12×12 の小さな記号（属性、状態、数値） ----
C={'k':'#17121f','w':'#ffffff','r':'#ff6a5c','R':'#a8263c','p':'#ffc0b0','b':'#58b4f4','B':'#2458a8','c':'#c8f0ff','y':'#ffd45c','Y':'#b8701c','l':'#fff6b8','g':'#8ee070','G':'#2c7c4c','v':'#d08cf4','V':'#6c2c98','s':'#d8e2f0','S':'#7c8cac','o':'#ff9440','n':'#8a5a34','t':'#7fe0c4'}
SMALL={
's_hp':'''............
..kkk..kkk..
.krrrkkrrrk.
krpwrrrrrrRk
krwrrrrrrrRk
krrrrrrrrrRk
krrrrrrrrRRk
.krrrrrrRRk.
..krrrrRRk..
...krrRRk...
....kRRk....
.....kk.....''','s_tp':'''.....kk.....
....kbbk....
....kbbk....
...kbcbbk...
..kbcbbbBk..
..kbwbbbBk..
.kbcwbbbbBk.
.kbcbbbbbBk.
.kbbbbbbbBk.
.kbbbbbbBBk.
..kBbbbBBk..
...kkkkkk...''','s_cut':'''.........kkk
........ksSk
.......kswSk
......kswSk.
.....kswSk..
....kswSk...
.kkkswSk....
.kykwSk.....
..kykk......
.knkyk......
knkkkyk.....
kkk..kk.....''','s_bash':'''....kkkkkk..
...kssssSSk.
..kswsssSSSk
..kswsssSSSk
..kssssSSSSk
..ksssSSSSSk
...kSSSSSSk.
..knkkkkkk..
.knYk.......
knYk........
kYk.........
.k..........''','s_fire':'''.....kk.....
....krrk....
....krrk.k..
..k.krork.k.
.krkroorkrk.
.krroooorrk.
krrooyyoorrk
krooyllyoork
krooyllyoork
.kroylwyork.
..krrllrrk..
...kkkkkk...''','s_ice':'''.....kk.....
..k.kcck.k..
.kckkcckkck.
..kckcckck..
.kkkcwwckkk.
kccccwwcccck
kccccwwcccck
.kkkcwwckkk.
..kckcckck..
.kckkcckkck.
..k.kcck.k..
.....kk.....''','s_volt':'''.....kkkkk..
....kylyyk..
...kylyyk...
..kylyyk....
.kylyykkkk..
kylllyyyyk..
kkkkyylyk...
...kylyk....
..kylyk.....
..kyyk......
.kyyk.......
.kkk........''','s_poison':'''...k....k...
..kvk..kvk..
...k.kk.k...
....kvvk....
...kvwvvk...
..kvwvvvVk..
.kvvvvvvvVk.
.kvkkvvkkVk.
.kvkkvvkkVk.
.kvvvvvvvVk.
..kVvkkvVk..
...kkkkkk...''','s_stun':'''..kkk.......
.kylyk..kk..
.kyyykkkyyk.
..kkkylyyk..
....kyyk....
...kyyykkk..
..kylyyylk..
..kkkkyyk...
..kk.kyk....
.kylkyk.....
.kyykk......
..kk........''','s_ko':'''...kkkkkk...
..ksssssSk..
.kswssssSSk.
.kssssssSSk.
.kskksskkSk.
.kskksskkSk.
.kssskkssSk.
..kssssSSk..
...ksksSk...
...ksksSk...
....kkkk....
............''','s_gold':'''...kkkkkk...
..kyyyyyYk..
.kyllyyyyYk.
kylyYYYyyyYk
kylYyyyyyyYk
kyyYyyyyyyYk
kyyYyYYYyyYk
kyyYyyyYyyYk
.kyyYYYyyYk.
..kyyyyyYk..
...kYYYYk...
....kkkk....''','s_lock':'''...kkkkkk...
..ksssssSk..
..kskkkkSk..
..ksk..kSk..
.kkskkkkSkk.
kylyyyyyyyYk
kyyyykkyyyYk
kyyyykkyyyYk
kyyyyykyyyYk
kyyyykkyyyYk
kYYYYYYYYYYk
.kkkkkkkkkk.''','s_sp':'''.....kk.....
.....kk.....
....klyk....
....klyk....
kkkklyyykkkk
kllllyyyyyYk
.klyyyyyyYk.
..klyyyyYk..
..kyyyyyYk..
.kyyyYYyyYk.
.kyYkkkkYYk.
..kk....kk..''','s_buff':'''.....kk.....
....kcbk....
...kcbbBk...
..kcbbbbBk..
.kcbbbbbbBk.
kkkkcbbBkkkk
...kcbbBk...
...kcbbBk...
...kcbbBk...
...kcbbBk...
...kbBBBk...
....kkkk....''','s_new':'''.....kk.....
....kook....
kkkkkookkkkk
koooyyyyoook
.kooylwyook.
..kylwwlyk..
..kylwwlyk..
.kooylwyook.
koooyyyyoook
kkkkkookkkkk
....kook....
.....kk.....'''}
def small(k):
    im=Image.new('RGBA',(12,12))
    for y,r in enumerate(SMALL[k].split('\n')):
        for x,c in enumerate(r):
            if c!='.': im.putpixel((x,y),tuple(int(v) for v in rgb(C[c]))+(255,))
    return im
COLS=16
def build(only=None):
    out={}
    for k in ORDER:
        if only and k not in only: continue
        s=Ic();I[k](s);out[k]=s.out()
    return out
if __name__=='__main__':
    import json
    A=build();n=len(A);rows=-(-n//COLS);sm=list(SMALL);sr=-(-len(sm)//32);W=Image.new('RGBA',(COLS*26,rows*26+sr*13));M={}
    for i,k in enumerate(A): x,y=i%COLS*26+1,i//COLS*26+1;W.paste(A[k],(x,y));M[k]=[x,y]
    for i,k in enumerate(sm): x,y=i%32*13,rows*26+i//32*13;W.paste(small(k),(x,y));M[k]=[x,y]
    q=W.quantize(255,method=Image.Quantize.FASTOCTREE,dither=Image.Dither.NONE) if False else W
    q.save('../../assets/icons.png')
    open('../../js/icon-map.js','w').write('// tools/art/icons.py が出力した、assets/icons.png 上の位置。手作業では変更しない\n'+f'export const ATLAS = [{W.width}, {W.height}];\nexport const MAP = '+json.dumps(M,separators=(', ',':')).replace('"','')+';\n')
    print(n,W.size)
