# 装備のアイコン（腕と足の防具、および頭と装飾の追加分）。形は種類ごと、飾りは素材ごとに定義し、両者を組み合わせて描く
import math
from icons import R,ic,I,ORDER,leaf,flameshape,cv,arc,cres,spark
from gear_icons import C,S,F,orb,edge,feather,dome,band,cord,claw,antler,flower,drop,crescent,zap

def maple(s,x,y,r,m='maple',a=-90,same=0):
    """紅葉の葉"""
    s.b([(x+(r if i%2==0 else r*.42)*C(a+36*i),y+(r if i%2==0 else r*.42)*S(a+36*i)) for i in range(10)],m,1,same=same);s.c((x,y+r*.4),(x-r*.2,y+r*1.1),.4,.3,'bark')
def rhomb(s,x,y,w,h,m,same=0): s.b([(x,y-h),(x+w,y),(x,y+h),(x-w,y)],m,.8,same=same)

# ---- 素材ごとの色（地, 縁取り, 差し色） ----
LIGHT=[('paper','leather','red'),('moss','bone','bark'),('dusk','lemon','venom'),('aqua','cream','pink'),('honey','bark','cream'),('maple','gold','coal'),('night2','moon','sky'),('coal','brass','ghost'),('holy','gold','jade'),('mist','gold','ice')]
HEAVY=[('leather','iron','brass'),('jade','bone','teal'),('teal','gold','jade'),('steel','aqua','sky'),('bark','honey','leaf'),('maple','coal','bone'),('moon','night2','lemon'),('stone','iron','sky'),('cream','gold','sky'),('ice','gold','dragon')]

# ---- 素材ごとの飾り。o は種類ごとの位置: e=中央の印, w=縁（左右の点）, t=先端の並びと向き, u=上端の並び, k=大きさ ----
def deco_light(s,n,o):
    (ex,ey),((ax,ay),(bx,by)),k=o['e'],o['w'],o['k'];mx,my=(ax+bx)/2,(ay+by)/2;at=lambda t:(ax+(bx-ax)*t,ay+(by-ay)*t)
    if n==1: s.dot(*[(int(at(t)[0]),int(at(t)[1]-2),'#fff3cf') for t in(.1,.36,.62,.88)]);s.c((ex-1.4*k,ey-1),(ex+1.4*k,ey+1),.5,.5,'red');s.c((ex+1.4*k,ey-1),(ex-1.4*k,ey+1),.5,.5,'red',same=1)
    if n==2:
        for i,t in enumerate((0,.2,.4,.6,.8,1)): x,y=at(t);leaf(s,(x,y-1.4),(x+(t-.5)*2.4,y+2.6),1.5,'bone' if i%2 else 'paper',same=i>0)
        leaf(s,(ex-1.6*k,ey+1.6),(ex+1.8*k,ey-2),1.5,'leaf')
    if n==3:
        s.l(arc(ex,ey,2.1*k,-60,230,12),.5,.35,'lemon');s.dot((int(ex),int(ey),'#fff070'),(int(ax+1),int(ay-3),'#fff070'),(int(bx-2),int(by-4),'#fff070'));s.star(int(o['t'][0][0])-2,int(o['t'][0][1])+1,'#fff8a0',0);s.star(int(bx)+1,int(by)-8,'#fff8a0',0)
    if n==4:
        for dy in(-1.4,1.2): s.l(F([(ex-3*k,ey+dy),(ex-1.4*k,ey+dy-1),(ex,ey+dy),(ex+1.4*k,ey+dy-1),(ex+3*k,ey+dy)]),.4,.4,'#e4fff8')
        orb(s,mx,my,1.7,'pink')
    if n==5:
        for x,y in((ex-1.5*k,ey-1.2),(ex+1.5*k,ey-1.2),(ex,ey+1.4)): s.b([(x+1.5*C(a),y+1.5*S(a)) for a in range(30,390,60)],'amber',.6)
        for t,r in((.22,1.1),(.62,1.4)): x,y=at(t);drop(s,x,y+1.4,r,'honey')
    if n==6: maple(s,ex,ey,2.9*k);s.l([(ax+.6,ay),(bx-.6,by)],.5,.5,'coal')
    if n==7:
        for i,t in enumerate((.02,.98,.26,.74,.5)): x,y=at(t);feather(s,(x,y-2.2),(x+(t-.5)*3,y+2.6),1.6,'night' if i%2 else 'night2',None,same=i>0)
        crescent(s,ex,ey,2.7*k,150,'moon',.72)
    if n==8: s.up();s.e(ex,ey+.4,2.6*k,2.6*k,'brass');s.e(ex,ey+.4,1.7*k,1.7*k,'coal',same=1);flameshape(s,ex,ey+2.4,1.7*k,5.4*k,'ghost');s.dot((int(bx)+1,int(by)-7,'#a0fce4'),(int(ax)-1,int(ay)-5,'#48d8c0'))
    if n==9:
        for i,(d,x,y) in enumerate(((-1,ax,ay),(1,bx,by))):
            for j in(0,1): feather(s,(x-d*.8,y-1),(x+d*(2.6-j*.9),y-6.4+j*3),1.5,'cream' if j else 'holy',None,same=i+j>0)
        s.up();s.b(spark(ex,ey,2.7*k,.45),'gold',.8);s.e(ex,ey,1.1,1.1,'jade')
    if n==10:
        for i,t in enumerate((.12,.5,.88)): x,y=at(t);h=4.4 if i==1 else 3.2;s.b([(x,y-h),(x+1.4,y-h*.4),(x,y+1.4),(x-1.4,y-h*.4)],'ice',.8,same=i>0)
        s.l(F([(ex-2.6*k,ey+1.6),(ex,ey-1.6),(ex+2.6*k,ey+1.6)]),.4,.4,'gold');s.star(int(ex),int(ey)-1,'#ffffff',1);s.star(int(bx)+1,int(by)-9,'#ffffff',0)
def deco_heavy(s,n,o):
    (ex,ey),((ax,ay),(bx,by)),k,T=o['e'],o['w'],o['k'],o['t'];at=lambda t:(ax+(bx-ax)*t,ay+(by-ay)*t)
    if n==1: s.dot(*[(int(at(t)[0]),int(at(t)[1]),'#fbfeff') for t in(.12,.5,.86)]);s.c((ex-2.2*k,ey),(ex+2.2*k,ey),.9,.9,'brass')
    if n==2:
        for dy in(-1.6,.6,2.8): s.l(F([(ex-3*k,ey+dy),(ex,ey+dy+1),(ex+3*k,ey+dy)]),.55,.55,'teal')
        for i,(x,y,dx,dy) in enumerate(T[::2]): s.c((x,y),(x+dx*2.4,y+dy*2.4),1,.2,'bone',same=i>0)
    if n==3: s.up();s.e(ex,ey,2.9*k,2.9*k,'gold');orb(s,ex,ey,2*k,'jade');s.star(int(ex)+4,int(ey)-4,'#e6ffd8',0)
    if n==4:
        for i,(x,y) in enumerate(((ex-2*k,ey-1),(ex+2*k,ey-1),(ex,ey+1.2))): s.e(x,y,1.7*k,1.5*k,'aqua',same=i>0,depth=1)
        leaf(s,(bx-1.4,by-1),(bx+2.4,by-6),1.8,'aqua');s.dot((int(ax),int(ay)-4,'#e4fff8'))
    if n==5: s.l(arc(ex,ey,2*k,0,330,12),.5,.4,'honey');s.dot((int(ex),int(ey),'#ffc24c'));antler(s,bx-1.4,by-2,1,'bark',.5,1);leaf(s,(ax+1,ay-1),(ax-2,ay-5),1.4,'leaf')
    if n==6:
        for i,(x,y,dx,dy) in enumerate(T): s.c((x,y),(x+dx*3.4,y+dy*3.4),1.15,.2,'bone',same=i>0)
        flameshape(s,ex,ey+2.4,2*k,5*k,'fire')
    if n==7: crescent(s,ex,ey,3.1*k,150,'lemon',.7);s.star(int(ex)+1,int(ey)-1,'#ffffff',0);s.star(int(bx)+1,int(by)-8,'#d4e4ff',0)
    if n==8: rhomb(s,ex,ey,2.1*k,3*k,'sky');s.dot((int(ex),int(ey)-1,'#ffffff'),(int(ex),int(ey),'#ffffff'),(int(ax)+1,int(ay)-1,'#98d4f4'),(int(bx)-2,int(by)-1,'#98d4f4'))
    if n==9:
        for i,(d,x,y) in enumerate(((-1,ax,ay),(1,bx,by))): feather(s,(x-d*.6,y-1),(x+d*2.2,y-6.4),1.7,'holy',None,same=i>0)
        s.up();s.b(spark(ex,ey,3.2*k,.44),'gold',.9);s.e(ex,ey,1.2,1.2,'sky')
    if n==10:
        for i,(x,y) in enumerate(((ex-1.9*k,ey-.6),(ex+1.9*k,ey-.6),(ex,ey-2.8*k),(ex,ey+1.8*k))): rhomb(s,x,y,1.6*k,1.9*k,'sky' if i%2 else 'ice',same=i>0)
        for i,t in enumerate((.05,.95)): x,y=at(t);s.b([(x,y-4),(x+1.2,y-1),(x,y+1),(x-1.2,y-1)],'ice',.7,same=i>0)
        s.star(int(bx)+1,int(by)-8,'#ffffff',0)

# ---- 種類ごとの形 ----
def glove(s,n):
    m,t,x=LIGHT[n-1]
    for i,(p,q) in enumerate((((8.6,11),(7.4,5)),((11.3,10.4),(11,3)),((14,10.6),(14.6,3.6)),((16.6,11.8),(18,6.4)))): s.c(p,q,1.75,1.45,m,same=i>0)
    s.c((8,14.4),(3.6,10),1.9,1.5,m);s.b(cv([(7.2,9.6),(12.4,8.8),(17.8,10),(18,14),(16.8,18),(8.2,18),(6.8,14)],4),m,2.4)
    s.b([(7,16.4),(18,16.4),(19.8,22.4),(5.2,22.4)],t if n in(2,7) else m,1.6);s.l([(6.8,16.8),(18.2,16.8)],1,1,t);s.l([(5.6,21.9),(19.4,21.9)],.9,.9,t,same=1)
    deco_light(s,n,dict(e=(12.6,13),w=((6,20),(19,20)),t=((7.4,5),),k=.92))
def gaunt(s,n):
    m,t,x=HEAVY[n-1]
    s.c((7,11.4),(4.6,7.6),2,1.6,m);s.b(cv([(6.6,12.6),(6.4,6.6),(8.8,3.4),(15.8,3.4),(18.4,6.6),(18,12.6)],4),m,2.6)
    for i,px in enumerate((8.2,10.9,13.6,16.3)): s.e(px,5.4,1.75,2.1,m,same=i>0,depth=1.8)
    s.l(F([(6.8,8.6),(12.4,9.6),(17.8,8.6)]),.7,.7,t)
    s.b([(6.8,11.6),(17.8,11.6),(20.6,22.4),(4,22.4)],m,2.2);s.l(F([(6.6,12),(12.3,13),(18,12)]),1.1,1.1,t);s.l([(4.6,21.8),(20,21.8)],1.05,1.05,t,same=1)
    deco_heavy(s,n,dict(e=(12.3,17),w=((5.4,20.6),(19.2,20.6)),t=((8.2,4.4,-.15,-1),(10.9,3.8,-.05,-1),(13.6,3.8,.05,-1),(16.3,4.4,.15,-1)),k=.92))
def boot1(s,x,y,m,t,k=1,hi=1):
    s.b(cv([(x,y),(x+6.2,y),(x+6,y+6.6*hi),(x+10.4,y+8.4*hi),(x+12.4,y+10.4*hi),(x+12.2,y+12.6*hi),(x+.2,y+12.6*hi)],4),m,2.1);s.r(x-.2,y+12*hi,12.8,1.7,'ink',.7);s.r(x-.8,y-1.2,7.8,2.8,t,1)
def shoes(s,n):
    m,t,x=LIGHT[n-1];boot1(s,9.6,3.2,m,t);boot1(s,2.4,7.6,m,t)
    deco_light(s,n,dict(e=(6,15),w=((2.2,8.4),(9,8.4)),t=((4,6),),k=.8))
def greave(s,n):
    m,t,x=HEAVY[n-1]
    for ox,oy in((8.2,-2.6),(0,0)):
        s.b([(4.4+ox,17+oy),(10.6+ox,17+oy),(15.4+ox,19.4+oy),(16.2+ox,22.8+oy),(3.8+ox,22.8+oy)],m,1.6);s.l([(4+ox,22.4+oy),(15.8+ox,22.4+oy)],.7,.7,t);s.l(F([(9.8+ox,18+oy),(11.4+ox,19.6+oy),(11.2+ox,22+oy)]),.55,.55,t,same=1)
        s.b(cv([(3.6+ox,7.6+oy),(11+ox,7.6+oy),(10.8+ox,13+oy),(10.2+ox,18+oy),(4.6+ox,18+oy),(3.8+ox,13+oy)],3),m,2.2);s.l([(4.2+ox,17.4+oy),(10.6+ox,17.4+oy)],.9,.9,t)
        s.b(cv([(3+ox,8+oy),(4+ox,4.2+oy),(7.4+ox,2.8+oy),(10.8+ox,4.2+oy),(11.6+ox,8+oy),(7.4+ox,10+oy)],4),t if n in(4,7) else m,2);s.l(F([(3.4+ox,8+oy),(7.4+ox,9.8+oy),(11.2+ox,8+oy)]),.75,.75,t)
    deco_heavy(s,n,dict(e=(7.3,13.4),w=((3.6,16.6),(11,16.6)),t=((4,5,-.6,-1),(7.4,3.4,0,-1),(10.6,5,.6,-1)),k=.74))
for _k,_f in(('glove',glove),('gaunt',gaunt),('shoes',shoes),('greave',greave)):
    for _n in range(1,11): I[f'{_k}{_n}']=lambda s,f=_f,n=_n:f(s,n);ORDER.append(f'{_k}{_n}')

# ---- 頭と装飾の追加分 ----
@ic
def cap6(s):
    """紅葉の髪飾り"""
    s.l(F([(3,16),(7,19.4),(12,20.6),(17,19.4),(21,16)]),1.5,1.5,'brass');s.l(F([(6,18),(5,12),(8,7),(13,4.6)]),.7,.5,'bark');s.l(F([(17.6,18.4),(19.4,13),(17,9)]),.7,.5,'bark',same=1)
    maple(s,8.6,8.6,6,'maple',-110);maple(s,16.6,10.8,4.8,'fire',-60);maple(s,12.6,16.4,4.2,'honey',-90);s.e(4.6,14.2,1.5,1.5,'red');s.e(20,16.6,1.4,1.4,'red',same=1);s.dot((20,5,'#ff8c48'),(3,5,'#e84830'))
@ic
def cap7(s):
    """夜梟の羽帽子"""
    s.b(cv([(12,4),(18.4,7),(20,14),(18.6,19.4),(12,20.6),(5.4,19.4),(4,14),(5.6,7)],5),'night2',3.2)
    for i,(d,x) in enumerate(((-1,6.4),(1,17.6))): leaf(s,(x,8.4),(x+3.4*d,1),2.1,'night',same=i>0)
    for i,(d,x) in enumerate(((-1,8.2),(1,15.8))): s.e(x,11.4,3.3,3.3,'mist',same=i>0);
    s.up()
    for i,x in enumerate((8.2,15.8)): s.e(x,11.4,1.9,1.9,'lemon',same=i>0);
    s.dot((8,11,'#17121f'),(7,11,'#17121f'),(16,11,'#17121f'),(15,11,'#17121f'));s.b([(12,11.4),(13.4,13.4),(12,16),(10.6,13.4)],'honey',.7);s.l(F([(3.4,18.4),(8,20.6),(16,20.6),(20.6,18.4)]),1.6,1.6,'moon');feather(s,(18.6,17.6),(22.6,9.4),1.7,'night',None);s.dot((9,16,'#a0b8f0'),(14,17,'#a0b8f0'))
@ic
def helm1(s): dome(s,'leather','iron');s.dot(*[(x,y,'#fbfeff') for x,y in((7,8),(16,8),(5,18),(18,18))])
@ic
def helm10(s):
    """晶竜の大兜"""
    for i,(d,x) in enumerate(((-1,6),(1,18))): s.l(F([(x,9),(x+4*d,7),(x+5.4*d,3.4),(x+4*d,.6)]),1.9,.4,'horn',same=i>0)
    dome(s,'ice','gold')
    for i,(x,h) in enumerate(((7.6,5.6),(16.4,5.6),(12,8))): s.b([(x,8.6-h),(x+1.6,7.4),(x,10),(x-1.6,7.4)],'sky' if i<2 else 'ice',.9,same=i>0)
    s.dot((8,14,'#ffc850'),(9,14,'#ffc850'),(14,14,'#ffc850'),(15,14,'#ffc850'));s.star(19,17,'#ffffff',0);s.star(12,3,'#ffffff',1)
@ic
def charm2(s):
    """草編みの腕輪"""
    P=arc(12,13,7.4,0,360,24,ry=6)
    for i in range(0,24,2): a,b=P[i],P[i+1];s.c(a,((b[0]+P[(i+2)%24][0])/2+(1.2 if i%4 else -1.2)*C(i*15),(b[1]+P[(i+2)%24][1])/2+(1.2 if i%4 else -1.2)*S(i*15)),1.5,1.1,'moss' if i%4 else 'leaf',same=i>0)
    leaf(s,(12,18.4),(6.6,22.6),1.7,'leaf');leaf(s,(12.6,18.4),(18,22),1.7,'moss');flower(s,12.2,18.6,2.6,'cream')
@ic
def charm10(s):
    """蜜壺の香袋"""
    cord(s,'red',3,6);s.b(cv([(9,8.4),(15,8.4),(19.6,14),(18,20.6),(12,22.4),(6,20.6),(4.4,14)],5),'honey',3);s.b(cv([(7.4,5.4),(12,6.8),(16.6,5.4),(15.4,9.4),(8.6,9.4)],3),'cream',1.2);s.l([(8.4,9),(15.6,9)],1,1,'red')
    for x,y in((10.2,14),(13.8,14),(12,17)): s.b([(x+1.9*C(a),y+1.9*S(a)) for a in range(30,390,60)],'amber',.7)
    drop(s,18.6,19.6,1.7,'honey')
@ic
def charm12(s):
    """金糸の組紐"""
    for i in range(9): x=3+i*2.2;s.c((x,9+(i%2)*2.6),(x+2.4,11.6-(i%2)*2.6),1.4,1.4,'gold' if i%2 else 'lemon',same=i>0)
    s.l(F([(3.4,10),(5,4.6),(12,2.6),(19,4.6),(21,10)]),.8,.8,'brass');s.up()
    for i,x in enumerate((8.4,15.6)): s.e(x,14.4,1.9,1.9,'red' if i else 'purple',same=i>0);s.b([(x-1.9,16),(x+1.9,16),(x+2.6,22.6),(x-2.6,22.6)],'lemon',.8);s.dot(*[(int(x)+k,y,'#b88818') for k in(-2,0,2) for y in(18,20,22)])
    s.star(20,15,'#ffffff',0)
@ic
def charm20(s):
    """晶竜の指輪"""
    band(s,12,15.6,7,6.2,'dragon',1.8);s.l(F([(5.4,13),(6.4,8.6),(10,6.8)]),1.5,.6,'dragon');s.l(F([(18.6,13),(17.6,8.6),(14,6.8)]),1.5,.6,'dragon',same=1);s.b([(12,.8),(16,5.4),(14.6,10.4),(9.4,10.4),(8,5.4)],'ice',2);s.p([(12,2),(12,9.4),(9.6,5.6)],'#ffffff');s.e(5,14,1.2,1.2,'lemon');s.dot((5,14,'#17121f'));s.star(18,3,'#ffffff',1);s.star(5,5,'#e8fcff',0)
