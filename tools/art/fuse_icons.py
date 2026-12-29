# 合体技のアイコン。関数の名称は js/skills-fuse.js の id と同じにする
import icons
from icons import ic,cv,arc,cres,spark,leaf,shield,flameshape,flask
from skill_icons import pol,drop,rock,bolt
from job_icons import arrow,dag,sickle,skull,ghost,wing,slash,orb,AIR,BLOOD,DARK,GOLDEN

W,B='#ffffff','#17121f'
def pair(a='gold',b='red'):
    """合体技の目印として、元の2つの技を表す2色の弧を背後で組み合わせて登録する"""
    def deco(f):
        def g(s):
            s.l(arc(12,12,10.6,125,275,20),1.25,1.25,a);s.l(arc(12,12,10.6,-55,95,20),1.25,1.25,b)
            for m,t in((a,275),(a,125),(b,-55),(b,95)): x,y=pol(12,12,10.6,t);s.e(x,y,1.7,1.7,m)
            s.up();f(s)
        g.__name__=f.__name__;return ic(g)
    return deco
def sword(s,p,q,m='steel',w=1.9,g='gold'):
    dx,dy=q[0]-p[0],q[1]-p[1];L=(dx*dx+dy*dy)**.5;dx/=L;dy/=L;s.blade(p,q,w,m,tip=4);s.c(p,(p[0]-dx*3.8,p[1]-dy*3.8),1,.9,'leather');s.c((p[0]-dy*3.2,p[1]+dx*3.2),(p[0]+dy*3.2,p[1]-dx*3.2),1.1,1.1,g)
def petals(s,cx,cy,r,m='pink',n=5,k=2.4,a=-90): [s.b(cv([pol(cx,cy,r*.2,a+i*360/n),pol(cx,cy,r*.75,a+i*360/n-k*9),pol(cx,cy,r,a+i*360/n),pol(cx,cy,r*.75,a+i*360/n+k*9)],4),m,1) for i in range(n)]
def crack(s,x,y,k=1,c='#ff8c3c'): s.p([(x,y),(x+1.6*k,y+4*k),(x-.6*k,y+6*k),(x+1.4*k,y+10*k),(x-1.6*k,y+6.4*k),(x+.2*k,y+4.2*k)],c)

# ---- 剣士 ----
@pair('gold','teal')
def swallowfall(s): s.p(cres(21,14,15,150,262,4.6),AIR[0]);s.p(cres(21,14,14.4,154,256,2.8),AIR[1]);s.p(cres(21,14,13.8,160,250,1.2),W);sword(s,(14.6,6.2),(14.6,20.4),'steel',2.3);s.b(spark(14.6,20.6,4.4,.36),'gold',.9);s.star(5,19,W,0)
@pair('pink','fire')
def emberbloom(s): petals(s,12,12,9.4,'pink',6,2.2);s.up();flameshape(s,12,18.4,5,13,'fire');s.b(spark(12,14.6,2.6,.42),'gold',.7);s.dot((4,4,'#ffc8d8'),(20,19,'#ffbc48'),(19,4,'#ffc8d8'))
@pair('sky','fire')
def hellcleave(s): s.p([(9,0),(15,0),(13.4,24),(10.6,24)],'#ffc850');s.p([(10.4,0),(13.6,0),(12.6,24),(11.4,24)],W);flameshape(s,5.4,22.6,3.4,12.6,'fire',-1);flameshape(s,18.6,22.6,3.4,12.6,'fire',1);s.up();sword(s,(12,4.8),(12,19.4),'steel',2.2)
# ---- 盾兵 ----
@pair('cream','red')
def glarecounter(s): s.p(spark(9.4,11,10,.5,10),'#fff3b0');shield(s,8.8,12,6.4,8.2,'cream','gold');s.b(spark(8.8,11.2,3.6,.34),'amber',.9);s.up();s.p(spark(18,7.4,6.6,.46,8),'#d03848');s.p(spark(18,7.4,4.2,.46,8,-70),'#ffc4b0');s.c((14.4,16.6),(18,7.4),1,1,'wood');s.b(spark(18,7.4,2.8,.7,6),'iron',1)
@pair('ice','bark')
def crystaljail(s): rock(s,4.8,18.6,4,'bark',10);rock(s,19.2,18.6,4,'bark',40);rock(s,5,5.4,3,'wood',20);rock(s,19,5.4,3,'wood',50);s.up();s.b([(7.4,6.4),(16.6,6.4),(20,11),(12,20.8),(4,11)],'ice',2);s.p([(9.4,11),(14.6,11),(12,19)],'#bce8fa');s.p([(9.4,11),(12,7.4),(14.6,11)],W);s.star(7,9,W,0)
@pair('leaf','stone')
def treefall(s): s.b(cv([(2,22.8),(5,17.6),(9,15.4),(14,16.4),(19,17),(22,22.8)],3),'stone',1.8);crack(s,11.6,15,.78);s.up();s.c((8.4,14.6),(16.6,5.4),1.7,1.3,'wood');[s.e(x,y,r,r*.92,'leaf') for x,y,r in((14,3.8,3.4),(19.6,8.6,3.4),(18.4,4.6,3.8))];s.dot((17,3,'#d4f08c'),(20,7,'#d4f08c'),(14,3,'#d4f08c'));s.b(spark(8,15,3.6,.4),'gold',.8)
# ---- 術師 ----
@pair('fire','ice')
def steamburst(s): s.p(spark(13,11,9.8,.56,9),'#cc3828');s.p(spark(13,11,7.8,.56,9,-70),'#f4742c');s.p(spark(13,11,5,.56,9),'#fff08c');s.up();s.b([(1.6,22.4),(4,16),(14.6,6.6),(20.4,3.6),(17.4,9.4),(8,20)],'sky',1.8);s.p([(3,21),(5.4,16.4),(16,7),(18.8,5)],W);s.e(20,18.6,2.6,2.2,'cream');s.e(17,20.4,2,1.7,'cream')
@pair('blue','volt')
def mirrorstorm(s): s.e(12,17.2,9.2,4.6,'blue',depth=1.4);s.up();s.l(arc(12,17.2,6.4,0,360,20,2.8),.5,.5,'sky');s.l(arc(12,17.2,3,0,360,14,1.3),.45,.45,'ice');s.up();bolt(s,12,9.4,1.05,'amber',1.3);bolt(s,4.6,8.6,.56,'volt',.9);bolt(s,19.4,8.6,.56,'volt',.9);s.star(12,18,W,1)
@pair('amber','volt')
def solarbolt(s): s.b(spark(11,10.6,9.6,.7,12),'fire',1.2);s.b(spark(11,10.6,7.6,.8,12,-75),'amber',1);s.e(11,10.6,5.2,5.2,'amber',depth=3);s.up();s.b([(18.4,3.6),(10.4,13),(14.4,13),(9.4,23),(21,11),(16,11),(22,3.6)],'cream',1.4);s.dot((8,8,W),(9,8,W),(8,9,W))
# ---- 薬師 ----
@pair('green','purple')
def antivenin(s): flask(s,12,14,7,'leaf','cream');s.up();s.p(cv([(12,8.6),(16.6,10.4),(18,14.4),(15.6,19),(12,20.2),(14,16.6),(10.4,13),(12,10.4)],5),'#8250b0');s.e(9.4,13,1.2,1.2,'cream');s.e(14.8,16,1.2,1.2,'night');s.star(4,6,'#d4f08c',0);s.star(20,5,'#ead0ff',0);s.star(19,21,'#ead0ff',0)
@pair('purple','teal')
def cleardrop(s): s.e(12,19,9.6,3.6,'night',depth=1);s.up();s.l(arc(12,19,6.4,0,360,20,2.2),.5,.5,'teal');s.up();s.b(cv([(12,2.4),(15.4,8.4),(16.6,12.4),(14.8,15.8),(12,16.8),(9.2,15.8),(7.4,12.4),(8.6,8.4)],6),'sky',2.6);s.p(cv([(10.4,8.6),(9.4,12),(10.4,14),(11,11)],4),W);s.star(4,7,'#cdeaff',0);s.star(20,8,'#cdeaff',0)
@pair('leaf','gold')
def paradisetear(s): [leaf(s,(12,20.8),q,w,m) for q,w,m in(((2.6,14.4),2.8,'pink'),((21.4,14.4),2.8,'pink'),((5.4,8.6),2.8,'pink'),((18.6,8.6),2.8,'pink'))];s.up();s.b(cv([(12,3),(15.2,9.6),(16.4,14),(14.6,18),(12,19.2),(9.4,18),(7.6,14),(8.8,9.6)],6),'leaf',2.6);s.b(spark(12,13.8,3.4,.34),'cream',.8);s.star(4,4,'#fff3b0',1);s.star(20,4,'#fff3b0',1)
# ---- 弓兵 ----
@pair('steel','teal')
def helixshot(s): s.l(cv([(2,17),(6,12.6),(10.6,16.6),(12.6,20.6)],6,False),1.1,.9,'teal');s.up();arrow(s,(3.4,20.6),(20.8,3.2),'wood','steel','red',.9,1.3);s.up();s.l(cv([(7,9.4),(12.4,8.6),(14.6,13),(18.6,14.4)],6,False),1.1,.7,'teal');s.l(cv([(12.4,3),(16.6,3.4),(17.6,7),(21.4,9)],6,False),.9,.5,'ice')
@pair('gold','green')
def arrowgarden(s): s.e(12,19,9.4,3.6,'green',depth=1);s.up();s.l(arc(12,19,6.8,0,360,22,2.4),.5,.5,'gold');s.up();arrow(s,(5.6,4.4),(6.6,18.4),'wood','fire','red',.75,1);arrow(s,(18.4,4.4),(17.4,18.4),'wood','amber','volt',.75,1);arrow(s,(12,2),(12,20.4),'wood','sky','ice',.85,1.15)
@pair('gold','blue')
def starfall(s): s.p([(23,0),(20,10),(9.4,18),(5.6,14.4),(14,4)],'#2c4488');s.p([(22.6,1),(18,9.4),(9.6,17),(7,14.6),(15,5.4)],'#7cb0e4');s.p([(22,2),(16,9),(10,16),(8.6,15),(16,7)],W);s.up();s.b(spark(8.2,16,7,.42,5,-60),'gold',1.8);s.e(8.2,16,1.8,1.8,'cream');s.star(4,5,W,1);s.star(20,18,'#fff3b0',0)
# ---- 召喚士 ----
@pair('fire','ice')
def duofang(s): s.b(cv([(3.4,3.4),(9,4.2),(11,8),(10.6,14),(8.4,21.6),(5.6,14.6),(3.2,9)],5),'fire',2.2);s.b(cv([(20.6,3.4),(15,4.2),(13,8),(13.4,14),(15.6,21.6),(18.4,14.6),(20.8,9)],5),'ice',2.2);s.dot((6,6,'#fff08c'),(6,7,'#fff08c'),(7,6,'#fff08c'),(18,6,W),(18,7,W),(17,6,W));s.up();s.b(spark(12,19.4,3.4,.36),'cream',.8)
@pair('bark','gold')
def colossalance(s): [s.l(cv([(12+d*2,16),(12+d*7,15),(12+d*9.6,10),(12+d*8,5)],6,False),2.2,.8,'bone') for d in(-1,1)];s.e(12,17,5.4,4.2,'bark',depth=2);s.up();s.c((12,22.6),(12,12),1.1,1.1,'gold');s.b([(12,.8),(14.8,8.4),(13.4,14),(10.6,14),(9.2,8.4)],'cream',1.8);s.c((8.4,14.4),(15.6,14.4),1,1,'gold');s.dot((9,18,'#ffbc48'),(15,18,'#ffbc48'))
@pair('purple','gold')
def elementline(s): [wing(s,12+d*2.4,13.4,d,'cream',.8,4) for d in(-1,1)];s.up();sword(s,(12,17),(12,3.4),'steel',1.8);s.up();[orb(s,x,y,2.5,m) for x,y,m in((4.2,18.4,'fire'),(9.4,20.8,'sky'),(14.6,20.8,'teal'),(19.8,18.4,'amber'))]
# ---- 双剣士 ----
@pair('teal','sky')
def skycross(s): slash(s,22,-1,19.4,96,170,4.2,AIR);slash(s,2,-1,19.4,10,84,4.2,AIR);s.up();dag(s,(6,20.8),(14.6,9),'steel','gold','leather',1.6,4,.9);dag(s,(18,20.8),(9.4,9),'jade','gold','leather',1.6,4,.9);s.b(spark(12,12.6,3.6,.34),'cream',.8)
@pair('purple','red')
def phantomrose(s): dag(s,(4,20.4),(19.6,4),'night','purple','purple',2,5,1);s.up();petals(s,11.4,12.6,7.4,'red',6,3,-60);s.up();s.e(11.4,12.6,3.4,3.2,'red',depth=2);s.l(arc(11.4,12.6,1.8,-60,220,10),.5,.4,'pink');leaf(s,(16.4,17),(21.6,20.6),1.9,'green');s.star(20,9,'#ead0ff',0);s.star(4,5,'#ead0ff',0)
@pair('red','steel')
def crimsonthousand(s): s.e(12,10.6,8.4,8.4,'red',depth=2.4);s.dot((8,7,'#ffc4b0'),(9,6,'#ffc4b0'),(14,13,'#6c1830'),(15,9,'#6c1830'));s.up();[dag(s,p,q,'steel','gold','leather',1.2,3.4,.6) for p,q in(((3.4,21.4),(8,9.6)),((9.6,22.6),(11,7.6)),((15.4,22.6),(14.2,8.4)),((21,20.6),(17,10)))]
# ---- リーパー ----
@pair('iron','purple')
def deadscaffold(s): s.c((4.6,2.6),(4.6,22),1.2,1.3,'bark');s.c((19.4,2.6),(19.4,22),1.2,1.3,'bark');s.c((4,2.8),(20,2.8),1.3,1.3,'bark');s.up();s.b([(6.4,6),(17.6,6),(17.6,10.4),(6.4,15)],'steel',1.5);s.p([(6.6,14.4),(17.4,10),(17.4,11),(6.6,15.6)],'#d03848');s.up();ghost(s,12,19.4,.74,'purple');s.star(21,16,'#ead0ff',0)
@pair('red','purple')
def bloodrequiem(s): s.b(cv([(5,4.4),(19,4.4),(18,11),(14.4,14.6),(9.6,14.6),(6,11)],4),'gold',2);s.e(12,5,6.6,1.9,'red',depth=.8);s.c((12,14.6),(12,19.4),1.2,1.1,'gold');s.b(cv([(6.4,21.8),(8.6,19.4),(15.4,19.4),(17.6,21.8)],3),'gold',1.2);s.up();skull(s,12,10.2,.52,'bone');drop(s,20.2,12.6,.9);drop(s,3.8,14.4,.9);drop(s,19,18,.6)
@pair('red','night')
def lifereap(s): s.b(cv([(10,21.6),(4,15.4),(3.4,11),(6.4,8.6),(10,11.4),(13.6,8.6),(16.6,11),(16,15.4)],5),'red',2.4);s.dot((6,11,'#ffc4b0'),(7,10,'#ffc4b0'));s.up();sickle(s,(5.4,22.4),(17.4,4.6),14,'steel','bark',1,1.15);s.p(cres(8,16,13.4,-72,-6,2),'#d03848');s.star(21,19,'#ffc4b0',0)
