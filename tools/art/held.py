# 戦闘中に手に持つ武器のうち、4番以降と変わり種の形。関数と素体の id の対応は gear_icons.py の HEIR に従う。t は手元から先端への距離、p は刃の向きに対する左右（負が刃の側）
import math
import numpy as np
from PIL import Image
import gear_icons
from icons import R,cv
hx=lambda c:tuple(int(c[i:i+2],16) for i in(1,3,5))
N=4
class Held:
    """3方向（斜め上、左、真上）で同じ形を描き、光は常に左上から当てる"""
    DIR={'diag':((.7071,-.7071),(17,16.5)),'left':((-1,0),(16.5,17)),'up':((0,-1),(17,16.5))}
    def __init__(s,d):
        s.u,(ox,oy)=s.DIR[d];s.v=(-s.u[1],s.u[0]);y,x=np.mgrid[0:32*N,0:32*N];x=(x+.5)/N-ox;y=(y+.5)/N-oy
        s.T=x*s.u[0]+y*s.u[1];s.P=x*s.v[0]+y*s.v[1];s.o=(ox,oy);s.C=np.zeros((32*N,32*N,3),np.uint8);s.M=np.zeros((32*N,32*N),bool);s.px=[]
    def lit(s,m,np_,nt): # 面の向きから、明るさの段階を決める
        x=np_*s.v[0]+nt*s.u[0];y=np_*s.v[1]+nt*s.u[1];k=np.clip(((-.6*x-.8*y)*.5+.5)*4,0,3.99).astype(int)+1;return np.array([hx(c) for c in R[m]],np.uint8)[k]
    def put(s,k,c): s.M|=k;s.C[k]=c[k] if getattr(c,'ndim',1)==3 else c
    def poly(s,pts,m,n=None):
        k=np.zeros(s.T.shape,bool);j=len(pts)-1
        for i in range(len(pts)):
            (a,b),(c,d)=pts[i],pts[j];k^=((b>s.P)!=(d>s.P))&(s.T<(c-a)*(s.P-b)/((d-b) or 1e-9)+a);j=i
        s.put(k,np.array(hx(m)) if n is None else s.lit(m,np.array(float(n[0])),np.array(float(n[1]))))
    def disc(s,t,p,r,m,rt=None): a=(s.T-t)/(rt or r);b=(s.P-p)/r;s.put(a*a+b*b<1,s.lit(m,b*1.1,a*1.1))
    def rod(s,a,b,r,m,r2=None):
        r2=r if r2 is None else r2;dt,dp=b[0]-a[0],b[1]-a[1];l=dt*dt+dp*dp+1e-9;k=np.clip(((s.T-a[0])*dt+(s.P-a[1])*dp)/l,0,1);q=r+(r2-r)*k;x=s.T-a[0]-dt*k;y=s.P-a[1]-dp*k
        s.put(x*x+y*y<q*q,s.lit(m,y/q*.9,x/q*.9))
    def arc(s,t,p,r,a0,a1,w,m,w2=None,n=9):
        """a は先端方向を0度とし、正が背の側"""
        P=[(t+r*math.cos(math.radians(a0+(a1-a0)*i/n)),p+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)];w2=w if w2 is None else w2
        for i in range(n): s.rod(P[i],P[i+1],w+(w2-w)*i/n,m,w+(w2-w)*(i+1)/n)
    def blade(s,t0,t1,w,m,c=lambda k:0,back=None):
        """w(k) は幅の半分、c(k) は反り。k は根元0〜切っ先1"""
        f=w if callable(w) else lambda k:w*min(1,(1-k)*3.2);K=[i/14 for i in range(15)];T=lambda k:t0+(t1-t0)*k
        A=[(T(k),c(k)-f(k)) for k in K];B=[(T(k),c(k)+(back or f)(k)) for k in K];M=[(T(k),c(k)) for k in K];s.poly(A+M[::-1],m,(-.9,.1));s.poly(M+B[::-1],m,(.9,-.1))
    def dot(s,*a): s.px+=a
    def out(s):
        im=Image.new('RGBA',(32,32));S=set()
        for y in range(32):
            for x in range(32):
                b=(slice(y*N,y*N+N),slice(x*N,x*N+N));k=s.M[b]
                if k.sum()<N*N*.5: continue
                v,c=np.unique(s.C[b][k],axis=0,return_counts=True);im.putpixel((x,y),tuple(int(q) for q in v[c.argmax()])+(255,));S.add((x,y))
        for t,p,c in s.px:
            x=int(math.floor(s.o[0]+t*s.u[0]+p*s.v[0]));y=int(math.floor(s.o[1]+t*s.u[1]+p*s.v[1]))
            if 0<=x<32 and 0<=y<32: im.putpixel((x,y),hx(c)+(255,));S.add((x,y))
        for x,y in S:
            for a,b in((1,0),(-1,0),(0,1),(0,-1)):
                q=(x+a,y+b)
                if 0<=q[0]<32 and 0<=q[1]<32 and im.getpixel(q)[3]==0: im.putpixel(q,hx('#1b1626')+(255,))
        return im
H={}
def w(f): H[f.__name__]=f;return f
def hilt(s,g,grip='leather',gem=None,wd=2.6,t=2.2): s.rod((-2.6,0),(1.4,0),1,grip);s.disc(-3,0,1.25,g);s.rod((t,-wd),(t,wd),.95,g);gem and s.disc(t,0,1.1,gem)
def haft(s,m,e,g,b=-3.2): s.rod((b,0),(e,0),1,m);s.disc(b,0,1.3,g)
# ---- 剣 ----
@w
def sword4(s): s.blade(2.4,14,1.7,'honey');s.rod((3,0),(8,0),.4,'bark');hilt(s,'bark','leather','red')
@w
def sword5(s): s.blade(2.4,14.6,1.4,'moon');s.arc(3.4,0,2.8,115,245,.7,'brass',.7);s.rod((-2.6,0),(1.6,0),1,'night2');s.disc(-3,0,1.3,'moon')
@w
def sword6(s): s.blade(2.4,14.6,1.9,'holy');s.rod((3,0),(10,0),.45,'gold');hilt(s,'gold','cream','jade',3);s.rod((2.6,2.4),(4.6,3.4),.8,'leaf',.3);s.rod((2.6,-2.4),(4.6,-3.4),.8,'leaf',.3)
@w
def crag(s): s.poly([(2.4,-2),(5,-2.6),(6,-2),(9,-3),(11,-2.4),(14.4,-1),(14.4,0),(2.4,0)],'stone',(-.9,.1));s.poly([(2.4,0),(14.4,0),(13.4,1.8),(10.6,1.6),(9.4,2.8),(6,2),(4.6,2.6),(2.4,2)],'stone',(.9,-.1));s.rod((3,-.4),(7,.6),.45,'amber');s.rod((7,.6),(11,-.4),.45,'amber');hilt(s,'brass','leather',None,2.8)
@w
def moonrise(s): s.blade(2.2,15,lambda k:1.25*min(1,(1-k)*4),'moon',lambda k:2.4*k*k);s.rod((-3.4,-.4),(1.6,0),1,'night2');s.disc(2,0,1.5,'moon')
@w
def wildfire(s):
    s.poly([(2.4,-2.4),(4.6,-3),(5.6,-1.8),(8,-3),(9.4,-1.4),(12,-2.2),(15,.4),(11.6,2.4),(10,1.6),(8.4,3),(6.4,1.8),(4.4,2.8),(2.4,2.2)],'#cc3828');s.poly([(2.4,-1.6),(5.6,-1),(8,-1.8),(10,-.6),(14,.4),(9.6,1),(7.6,1.8),(5.6,1),(2.4,1.4)],'#f4742c');s.poly([(2.4,-.8),(8,-.6),(12,.2),(8,.8),(2.4,.8)],'#fff0a0');hilt(s,'coal','red','fire')
@w
def crimson(s): s.blade(2.2,14.8,lambda k:1.35*min(1,(1-k)*4),'maple',lambda k:1.8*k*k);s.rod((3,.2),(11,1),.4,'gold');s.rod((-3.4,-.3),(1.6,0),1,'coal');s.disc(2,0,1.6,'gold');s.poly([(3.4,2.2),(5.2,1.6),(4.8,3),(6,4),(4.2,3.8),(3.4,5),(3,3.6),(1.6,3.4),(2.8,2.8)],'maple',(-.4,.4))
@w
def jadehorn(s):
    s.blade(2.4,14.6,lambda k:2.2*(1-k)**.7,'jade',lambda k:3*k*k)
    for t in(4.6,7,9.4): s.rod((t,-1.8+t*.1),(t+1.4,1.6+t*.12),.35,'teal')
    hilt(s,'gold','leather','jade')
@w
def dragonfang(s): s.blade(1.6,14.4,lambda k:2.8*(1-k)**.6,'horn',lambda k:2*k*k);s.rod((3,0),(8,.4),.5,'fire',.3);s.arc(4.4,0,3.4,115,245,1,'dragon');s.rod((-2.6,0),(1.4,0),1.1,'dragon');s.disc(-3,0,1.3,'honey');s.disc(1.6,0,1.3,'honey')
# ---- 鎚矛 ----
@w
def mace4(s): haft(s,'bark',8,'honey');s.disc(10.6,0,3.8,'honey');s.rod((7,-1.6),(10,-3.4),.8,'bark',.4);s.rod((7,1.6),(10,3.4),.8,'bark',.4);s.rod((7,0),(10.4,0),.7,'bark',.3)
@w
def mace5(s): haft(s,'night2',8,'moon');s.arc(10.4,0,3.6,-150,100,.6,'moon',.6);s.arc(10.4,0,3.4,-120,60,1.2,'moon');s.disc(9.6,0,1.7,'sky')
@w
def mace6(s): haft(s,'cream',7.6,'gold');s.poly([(7.4,-3.2),(14,-3.6),(14,0),(7.4,0)],'holy',(-.8,.3));s.poly([(7.4,0),(14,0),(14,3.6),(7.4,3.2)],'holy',(.7,-.2));s.rod((7.8,-3.2),(7.8,3.2),.7,'gold');s.rod((13.4,-3.4),(13.4,3.4),.7,'gold');s.disc(10.6,0,1.5,'jade');s.rod((6.6,1),(5,3),.8,'leaf',.4)
@w
def thunderous(s): haft(s,'bark',8,'gold');s.rod((10.6,-3.4),(10.6,3.4),3,'brass');s.disc(10.6,-4.4,2.7,'lemon',2.9);s.disc(10.6,4.4,2.7,'lemon',2.9);s.rod((8.4,-2),(12.8,-2),.6,'red');s.rod((8.4,2),(12.8,2),.6,'red');s.dot((12,1,'#ffffff'),(11,0,'#ffffff'),(10,0,'#ffffff'),(9,-1,'#ffffff'))
@w
def jaws(s):
    haft(s,'bark',7,'red');s.poly([(6,-1),(8,-3.6),(14.6,-3.4),(14.6,-2),(10,-1.2),(8,0)],'aqua',(-.8,.3));s.poly([(6,1),(8,3.4),(13.6,3.8),(13.8,2.4),(10,1.2),(8,0)],'aqua',(.7,-.1));s.disc(6.6,0,1.7,'gold')
    for t in(10,12,13.8): s.dot((t,-1.4,'#fffbe8'))
    for t in(10.6,12.6): s.dot((t,1.4,'#fffbe8'))
    s.dot((8.6,-2.4,'#fff070'))
@w
def payback(s):
    haft(s,'coal',8,'maple')
    for a in range(0,360,45): s.rod((10.6,0),(10.6+5*math.cos(math.radians(a)),5*math.sin(math.radians(a))),1.3,'iron',.4)
    s.disc(10.6,0,3.1,'iron');s.disc(10.6,0,1.6,'fire');s.dot((10.4,-.2,'#17121f'))
@w
def moonbreak(s): haft(s,'night2',7.4,'moon');s.poly([(7,-4.4),(12.6,-4.8),(13.8,-1.6),(12,0),(7,0)],'moon',(-.8,.3));s.poly([(7,0),(11.6,.4),(12.4,2.4),(10.8,4.6),(7,4.2)],'moon',(.7,-.2));s.rod((8,-.4),(12,-1.6),.45,'night2');s.disc(14.2,2.8,1.1,'moon');s.rod((7,-1.4),(7,1.4),.9,'brass')
@w
def dragonhorn(s): haft(s,'bark',8,'honey');s.arc(10,-3,3.4,200,320,.9,'horn',.4);s.arc(10,3,3.4,160,40,.9,'horn',.4);s.poly([(7.4,-2.6),(11,-3),(14.6,0),(7,0)],'dragon',(-.8,.3));s.poly([(7,0),(14.6,0),(11,3),(7.4,2.6)],'dragon',(.7,-.2));s.disc(9.6,0,1.6,'honey')
# ---- 杖 ----
def rodstaff(s,m,e=8.6,b=-7): s.rod((b,0),(e,0),1,m)
@w
def staff4(s): rodstaff(s,'bark');s.arc(11.2,0,3.4,200,-60,1.1,'bark',.6);s.disc(11.4,.2,1.9,'honey');s.rod((8.4,1),(7.4,3.2),.9,'leaf',.4)
@w
def staff5(s): rodstaff(s,'night2');s.arc(11.6,0,3.6,-40,-300,.9,'moon',.5);s.arc(11.6,0,3.3,-110,-230,1.3,'moon');s.disc(12,0,1.6,'sky')
@w
def staff6(s): rodstaff(s,'holy');s.arc(11.4,0,3.6,0,360,.75,'gold',.75,14);s.poly([(8.6,0),(11.4,-2),(14.2,0)],'ice',(-.8,.2));s.poly([(8.6,0),(11.4,2),(14.2,0)],'ice',(.7,-.2));s.rod((7.6,1),(6,3),1,'leaf',.4);s.rod((6.6,-1),(5,-3),1,'leaf',.4)
@w
def sleet(s): rodstaff(s,'bone');s.blade(8,15,1.6,'ice');s.rod((8.4,-1),(12,-4.2),1.2,'ice',.3);s.rod((8.4,1),(12,4.2),1.2,'ice',.3);s.disc(8,0,1.7,'blue')
@w
def distant(s): rodstaff(s,'night');s.arc(11,0,3.8,130,-10,.9,'purple',.4);s.arc(11,0,3.8,-130,10,.9,'purple',.4);s.disc(11,0,2.4,'dusk');s.dot((12,.4,'#fff08c'),(11,.4,'#ffffff'),(11,-.6,'#ffffff'),(10,-.6,'#fff08c'))
@w
def triad(s): rodstaff(s,'cream');s.rod((8,0),(10,-3.4),.8,'gold');s.rod((8,0),(10,3.4),.8,'gold');s.disc(10.4,-3.8,1.8,'fire');s.disc(13,0,2.1,'ice');s.disc(10.4,3.8,1.8,'volt');s.disc(8.4,0,1.2,'gold')
@w
def witchlight(s): rodstaff(s,'coal',9);s.poly([(8.4,-2.6),(13,-2),(13,2),(8.4,2.6)],'#189088');s.disc(10.4,0,1.6,'ghost',2.2);s.rod((8.2,-2.6),(8.2,2.6),.75,'brass');s.rod((13.2,-2.2),(13.2,2.2),.75,'brass');s.rod((14.4,-.6),(14.4,.6),.6,'brass')
@w
def dragoneye(s): rodstaff(s,'dragon');s.arc(10.8,0,4,140,20,1.1,'horn',.4);s.arc(10.8,0,4,-140,-20,1.1,'horn',.4);s.disc(10.8,0,2.5,'honey');s.rod((9.4,0),(12.2,0),.45,'coal')
# ---- 小刀 ----
@w
def knife4(s): s.blade(2,10.4,1.7,'honey');hilt(s,'bark','cream','red',2,1.6)
@w
def knife5(s): s.blade(2,10.8,lambda k:1.7*(1-k)**.5*(.7+k*.6),'moon',lambda k:1.4*k*k);s.rod((-2.6,0),(1.4,0),1,'night2');s.rod((1.8,-2),(1.8,2),.8,'brass');s.disc(-3,0,1.1,'sky')
@w
def knife6(s): s.blade(2,11,1.7,'holy');s.rod((2.6,0),(8,0),.4,'gold');s.rod((-2.6,0),(1.4,0),1,'gold');s.rod((1.6,.6),(3.4,3.4),1,'holy',.4);s.rod((1.6,-.6),(3.4,-3.4),1,'holy',.4);s.disc(1.6,0,1.1,'jade');s.disc(-3,0,1.1,'jade')
@w
def viper(s):
    s.poly([(2,-1.6),(4,-2.2),(5.6,-1),(7.6,-1.8),(9,-.4),(11.4,.4),(8.6,1.6),(7,.8),(5,2),(3.6,1.2),(2,1.4)],'venom',(-.4,.3));s.rod((2.4,0),(9.4,.4),.4,'pink');s.rod((-2.6,0),(1.4,0),.9,'coal')
    for t in(-3,-1.4,.2): s.rod((t,-1),(t+.8,1),.6,'green')
    s.disc(1.8,-1.2,1.3,'green');s.dot((1.8,-1.6,'#fff070'))
@w
def mercy(s): s.blade(2,10.8,1.4,'cream');s.rod((-2.6,0),(1.4,0),1,'rose');s.disc(-3,0,1.1,'gold');s.disc(2.2,-1.1,1.5,'rose');s.disc(2.2,1.1,1.5,'rose');s.poly([(1.8,-2.4),(1.8,2.4),(-.6,0)],'rose',(0,.2))
@w
def requiem(s):
    s.blade(2,11.2,1.4,'dusk',lambda k:1.2*k*k);s.rod((-2.6,0),(1.4,0),1,'coal')
    for a in range(0,360,72): s.disc(1.8+1.7*math.cos(math.radians(a)),1.7*math.sin(math.radians(a)),1.3,'dusk')
    s.disc(1.8,0,.9,'pink')
@w
def dragonclaw(s): s.blade(1.6,11,lambda k:2.2*(1-k)**.6,'honey',lambda k:3*k*k-.4*k);s.rod((-2.6,0),(1.2,0),1.1,'dragon');s.rod((1.6,-2.2),(1.6,2.2),1,'dragon');s.disc(-3,0,1.2,'horn')
def held(k,d): s=Held(d);H[k](s);return s.out()
