# 後衛スキルのアイコンと、交代、シールド、ブレイク、BPの印。関数の名称は js/skills-rear.js の id と同じにする
# 後衛スキルには、共通の目印として、背後に青緑の輪を描く
import icons
from icons import ic,cv,arc,cres,spark,leaf,shield,flameshape,flask
from skill_icons import pol,drop,bolt,eye
from job_icons import arrow,bow,dag,sickle,skull,ghost,hand,sigil,wing,slash,orb,AIR,BLOOD,DARK,GOLDEN

W,B='#ffffff','#17121f'
def rear(f):
    """背後に青緑の輪を添えて登録する"""
    def g(s): s.l(arc(12,12,10.6,0,360,36),1.1,1.1,'teal');s.l(arc(12,12,10.6,200,250,8),.5,.5,'#d0fff0',same='up');f(s)
    g.__name__=f.__name__;return ic(g)
def beads(s,m='gold',n=3,y=21): # 蓄えを示す珠
    for i in range(n): orb(s,12+(i-(n-1)/2)*5.2,y,2,m)
def cross(s,x,y,r=4,m='cream'): s.r(x-r*.34,y-r,r*.68,r*2,m,.7);s.r(x-r,y-r*.34,r*2,r*.68,m,.7,same=1)
def swordup(s,p,q,m='steel',w=1.9):
    dx,dy=q[0]-p[0],q[1]-p[1];L=(dx*dx+dy*dy)**.5;dx/=L;dy/=L;s.blade(p,q,w,m,tip=4);s.c(p,(p[0]-dx*4.4,p[1]-dy*4.4),1.1,1,'leather');s.e(p[0]-dx*5.2,p[1]-dy*5.2,1.4,1.4,'gold');s.c((p[0]-dy*3.4,p[1]+dx*3.4),(p[0]+dy*3.4,p[1]-dx*3.4),1.1,1.1,'gold')

# ---- 剣士 ----
@rear
def assist(s): slash(s,10,16,14,-85,20,4,GOLDEN);swordup(s,(5.4,18.6),(17.6,6.4),'steel');swordup(s,(18.6,18.6),(6.4,6.4),'jade',1.7);s.b(spark(12,12.4,4,.34),'gold',.9)
@rear
def iaido(s): s.c((2.6,20.6),(16.4,6.8),2.1,1.9,'red');s.c((14.6,8.6),(16.8,6.4),2.3,2.3,'gold');s.c((17.4,5.8),(21.4,1.8),1.3,1.2,'leather');s.p([(12,3),(13.6,8.6),(20,12),(13.4,10.6),(8,14),(11.4,9)],W);s.l(arc(8.4,14.6,2.6,0,360,14),.6,.6,'amber');s.star(20,17,'#cdeaff',1)
@rear
def warcry(s): flameshape(s,12,22.6,9.4,21.6,'fire');swordup(s,(12,18.4),(12,3.2),'steel',2);[s.l(cv([(12+d*9.6,20),(12+d*10.4,13),(12+d*7.6,8)],5,False),.8,.3,'amber') for d in(-1,1)];s.star(4,5,'#ffbc48',0);s.star(20,4,'#ffbc48',0)
@rear
def avenge(s): s.p(spark(13,10,9.6,.5,8),'#8c2438');swordup(s,(8,16.4),(18.8,5.2),'relic',2.1);s.l([(3,7.4),(7.4,11.4)],.7,.5,'red');drop(s,18.6,17.6,1.2);drop(s,14.6,20.4,.8)
# ---- 盾兵 ----
@rear
def shelter(s): [s.e(16.6,9,3,3.2,'skin'),s.b(cv([(12.2,21),(13,14),(16.6,12.6),(20.4,14),(21.2,21)],4),'red',1.6)];s.up();shield(s,9,12.4,7.2,9.2,'blue');s.b(spark(9,12,4,.4),'gold',.9);[s.l([(1,y),(4.4,y+1.4)],.6,.4,'fire',same=i>0) for i,y in enumerate((5,10,15))]
@rear
def spreadguard(s): [shield(s,x,y,4.4,5.6,m,'gold',same=0) for x,y,m in((5,10,'teal'),(19,10,'teal'),(12,13.4,'blue'))];s.l(arc(12,20,10,200,340,12,ry=3),.8,.8,'gold');s.b(spark(12,12.6,2.6,.4),'cream',.6);s.star(12,3,W,1)
@rear
def backlash(s): s.p(spark(15,10,9.6,.5,9),'#cc3828');s.p(spark(15,10,7,.52,9,-70),'#ffbc48');shield(s,9.6,12.6,7,8.8,'iron','gold');[s.p(cres(9.6,12.4,r,-52,52,1.8),c) for r,c in((10.6,'#fff3b0'),(13.6,'#ffffff'))];s.l([(7,7),(9.6,11),(8,14),(10.6,18)],.5,.5,'amber')
@rear
def aegisvow(s): s.p(spark(12,11,11,.62,12),'#f2c65c');shield(s,12,12,7.4,9,'cream','gold');s.b(cv([(12,17.6),(8,12.4),(7.8,9.6),(10,8.6),(12,10.6),(14,8.6),(16.2,9.6),(16,12.4)],5),'red',1.8);s.star(20,3,W,1)
# ---- 術師 ----
@rear
def backcast(s): sigil(s,12,18.6,8.6,3.4,'purple');s.c((12,20),(12,9),1,.9,'wood');orb(s,12,7,3.6,'volt');[orb(s,x,y,1.9,m) for x,y,m in((4.6,9.6,'fire'),(19.4,9.6,'sky'))];s.star(17,3,W,1)
@rear
def circulate(s): s.b([(4,21.6),(20,21.6),(18,17),(6,17)],'stone',1.2);s.e(12,14.6,7.4,5.4,'iron',depth=2.6);s.up();s.e(12,14.6,4.6,3.2,'volt',depth=1.2);[orb(s,x,y,2.1,m) for x,y,m in((5.6,6.4,'fire'),(12,3.8,'sky'),(18.4,6.4,'leaf'))];[s.l([(x,y+2.4),(12+(x-12)*.4,11)],.4,.3,'volt') for x,y in((5.6,6.4),(12,3.8),(18.4,6.4))]
@rear
def analyze(s): s.l(arc(10.6,10.4,7,0,360,30),1.4,1.4,'gold');s.e(10.6,10.4,5.6,5.6,'sky',depth=.6);s.c((15.8,15.6),(21.4,21.4),1.5,1.8,'wood');s.b([(10.6,6.4),(14,10.4),(10.6,14.4),(7.2,10.4)],'red',1.2);s.dot((8,7,W),(7,8,W));s.star(19,4,'#ead0ff',1)
@rear
def trichain(s): s.l([pol(12,12.6,7.4,a) for a in(-90,30,150,270)],.9,.9,'volt');s.b(spark(12,12.6,5.4,.42,6),'cream',1.2);[orb(s,*pol(12,12.6,7.6,a),3,m) for a,m in((-90,'fire'),(30,'sky'),(150,'amber'))];s.star(20,5,W,1);s.star(4,6,W,0)
# ---- 薬師 ----
@rear
def backheal(s): leaf(s,(8,19),(1.6,12.4),2.2);leaf(s,(16,19),(22.4,12.4),2.2);s.b(cv([(12,20),(5,12.4),(4.4,8.4),(7.6,5.6),(12,8.4),(16.4,5.6),(19.6,8.4),(19,12.4)],6),'green',2.4);cross(s,12,11.6,3.8)
@rear
def sharedose(s): flask(s,7.4,9.6,4.6,'pink',nh=3.4);flask(s,17.4,15.6,4.6,'pink',nh=3.4);s.l(cv([(12.6,5),(17,5),(18.4,8.6)],5,False),.9,.9,'gold');s.b([(16,8),(21,8),(18.4,11.4)],'gold',.8);s.star(7,20,W,1)
@rear
def purifier(s): flask(s,10,14.4,6.4,'venom',nh=4.6);skull(s,10,14.2,.42,'bone');s.l(arc(12,12,9.8,-70,40,10),1,1,'teal');s.b([(16.6,17.6),(22.6,17.6),(19.4,22)],'teal',.9);[s.e(x,y,r,r,'venom') for x,y,r in((17,5,1.4),(20,8.6,1))]
@rear
def blessing(s): s.b(cv([(3,8.6),(21,8.6),(18,15),(12,17),(6,15)],5),'gold',2);s.e(12,8.6,8.8,2.6,'gold',depth=1);s.e(12,8.4,7.2,1.8,'leaf',depth=.6);leaf(s,(12,7.6),(16.4,1.8),1.7,'leaf');leaf(s,(12,7.6),(7.6,2.4),1.5,'green');drop(s,6.4,19,1.05,'leaf');drop(s,17.6,20,.95,'leaf');drop(s,12,21,.6,'leaf')
# ---- アーチャー ----
@rear
def coverfire(s): bow(s,7,16.6,10.4,-45,'wood','gold',pull=1.4,w=1.3);arrow(s,(3.6,20.4),(20.4,3.6),'wood','steel','red',k=1.2);s.l([(14,21),(20,15)],.5,.3,'sky');s.l([(18,22),(22,18)],.5,.3,'sky')
@rear
def intercept(s): s.p(cv([(23,2),(15,6),(11,12.6),(16,10.6),(23.4,7)],5),'#6c1830');s.p(cv([(23,3),(16,7),(13,11),(17,9.4),(23,6)],5),'#ec7058');s.p(spark(11.4,12.6,8,.36,8),'#ffc850');s.p(spark(11.4,12.6,5,.4,8,-67),'#ffffff');arrow(s,(1.6,22.4),(11.6,12.4),'wood','steel','teal',k=1.25)
@rear
def deadeye(s): s.b(cv([(3,18.4),(12,15.4),(21,18.4),(12,22)],5),'iron',1.2);[s.b([(x,18.6),(x+1.3,14.4),(x+2.6,18.6)],'steel',.6,same=i>0) for i,x in enumerate((4.6,8.2,13.2,16.8))];s.l(arc(12,9.4,6.6,0,360,26),1,1,'red');[s.c(pol(12,9.4,4.4,a),pol(12,9.4,8.8,a),.7,.7,'cream',same=a>0) for a in(0,90,180,270)];s.e(12,9.4,1.5,1.5,'red')
@rear
def sunder(s): shield(s,9.6,11.4,7,8.6,'iron','steel');s.p([(10,3),(12,8),(9,11),(12,14.6),(9.4,20.6),(7.6,15),(9.4,11.6),(7.6,8)],B);arrow(s,(23,21.6),(10.4,11),'wood','amber','red',k=1.2);[s.b([(x,y),(x+2.4,y+.6),(x+1,y+2.4)],'steel',.5) for x,y in((3,20),(14.6,3),(18,8))]
# ---- サモナー ----
@rear
def farewell(s): s.p(spark(12,12,11.4,.6,10),'#523080');s.p(spark(12,12,8.8,.6,10,-72),'#8250b0');ghost(s,12.4,10,1.28,'sky',1,B);[s.e(x,y,r,r,'ice') for x,y,r in((5,17.6,1.4),(19.4,18,1.2),(12,21.4,1),(3.6,8,.9),(21,7,1))]
@rear
def farpact(s): s.b(cv([(3,14.6),(8,14),(14,9),(17.4,3.6),(21.6,12),(16,15.6),(9,18),(3.4,17.6)],4),'bone',2);s.l([(8.4,13.8),(9.6,17.8)],1,1,'gold');s.l([(13.6,9.4),(16.2,15.4)],1,1,'gold');s.e(19.6,8,1.7,4.4,'ink');[s.l(arc(17.6,8.4,r,-44,30,8),.7,.5,'volt') for r in(6.2,)];[s.l(arc(4,8,r,190,300,8),.7,.5,'purple') for r in(3,)];ghost(s,6.4,6.2,.62,'volt',1,B)
@rear
def standin(s): ghost(s,9.4,11,1.42,'purple',1,'#fff08c');shield(s,17.4,14.6,5,6.6,'volt','gold');s.l([(17.4,10),(16.2,13.6),(18.6,15.4),(17,19)],.45,.45,B);s.star(4,4,'#ead0ff',0);s.star(20,5,W,1)
@rear
def possess(s): swordup(s,(6.6,17.6),(18.8,5.4),'steel',2.2);s.l(cv([(6,13),(9.4,7),(15,9.4),(12,15.6),(17.6,17),(21.4,11)],7,False),1.3,.6,'ice');ghost(s,18.6,16.2,.76,'ice',1,B);s.star(10,4,W,1);s.star(21,3,'#bce8fa',0)
# ---- 双剣士 ----
@rear
def shadowrun(s): dag(s,(3,17),(12.6,9.4),'steel','gold','red',k=1);dag(s,(21,17),(11.4,9.4),'night','gold','purple',k=1);s.p([(2,8),(10.4,5.6),(6,9.6)],'#2c1650');s.p([(22,8),(13.6,5.6),(18,9.6)],'#8250b0');s.b(spark(12,9.4,4.6,.34),'gold',.9)
@rear
def entryblade(s): slash(s,3,12,17,-60,60,5,AIR);dag(s,(6,8.4),(17.4,5.4),'steel',k=.9);dag(s,(6,15.6),(17.4,18.6),'jade',k=.9);s.star(20,12,W,1)
@rear
def distance(s): [s.b(cv([(x,21),(x+.4,13.6),(x+3.4,11.6),(x+6.4,13.6),(x+6.8,21)],4),m,1.2) for x,m in((1,'night'),(4.6,'blue'))];[s.e(x,y,2.7,2.9,m) for x,y,m in((4.4,8.4,'night'),(8,8.4,'blue'))];s.b(cv([(9.4,21),(9.8,13.6),(13,11.4),(16.4,13.6),(17,21)],4),'teal',1.4);s.e(13,8.2,2.9,3.1,'skin');s.b(cv([(10,7.6),(13,4.4),(16.2,7.4),(13,6.8)],4),'teal',.7);dag(s,(16.4,16),(22,8.6),'steel',k=.72)
@rear
def tempo(s): dag(s,(7.4,14.6),(15.6,2.6),'steel',k=.9);dag(s,(16.6,14.6),(8.4,2.6),'jade',k=.9);beads(s,'amber',3,20.6)
# ---- リーパー ----
@rear
def deathgaze(s): skull(s,12,10,1.36,'bone','#ff6a5c');s.l([(3,18),(7,20.6)],.7,.4,'relic');s.l([(21,18),(17,20.6)],.7,.4,'relic');s.star(9,10,'#ff6a5c',0)
@rear
def reapgift(s): ghost(s,14.4,8.6,1.05,'sky',1,B);s.b(cv([(1.6,17),(7,14.6),(12,16),(18.6,14.4),(22.4,16.4),(17,20.4),(11,22.4),(3,21.6)],4),'purple',1.8);s.star(5,8,'#cdeaff',1);s.star(20,5,W,0)
@rear
def bloodtithe(s): s.b(cv([(1.6,17),(7,14.6),(12,16),(18.6,14.4),(22.4,16.4),(17,20.4),(11,22.4),(3,21.6)],4),'skin',1.8);s.l([(9,16.6),(14,18.4)],.5,.4,'red');drop(s,8,8.6,1.7);orb(s,17,7.4,3,'sky');s.l(cv([(10.6,5),(12.6,3.4),(14.4,4.4)],4,False),.6,.6,'gold');s.b([(13.4,3),(16,3.8),(14,6)],'gold',.5)
@rear
def deathmark(s): s.l(arc(12,12,9,0,360,30),1,1,'purple');skull(s,12,11.2,.92,'bone','#d484dc');[s.b([pol(12,12,9,a),pol(12,12,11.6,a+16),pol(12,12,11.6,a-16)],'relic',.8,same=i>0) for i,a in enumerate((-90,30,150))];[s.e(*pol(12,12,9,a),1.9,1.9,'relic') for a in(-90,30,150)]
# ---- 操作と状態 ----
@ic
def m_swap(s):
    s.b([(8.6,1.6),(14.6,9),(10.8,9),(10.8,16.4),(6.4,16.4),(6.4,9),(2.6,9)],'gold',1.6);s.b([(15.4,22.4),(9.4,15),(13.2,15),(13.2,7.6),(17.6,7.6),(17.6,15),(21.4,15)],'teal',1.6)
SMALL=icons.SMALL
SMALL['s_bp']='''.....kk.....
....klyk....
....klyk....
...klllyk...
.kkklwlykkk.
klllwwllyyyk
kyllllllyyYk
.kkkllyYkkk.
...klyYYk...
....kyYk....
....kyYk....
.....kk.....'''
SMALL['s_shield']='''.kkkkkkkkkk.
kwssssssssSk
kscccBBBBBSk
kscccBBBBBSk
kscccBBBBBSk
kscbbBBBBBSk
kscbbBBBBBSk
.ksbbBBBBSk.
.kssbBBBSSk.
..kssBBSSk..
...kkSSkk...
.....kk.....'''
SMALL['s_crack']='''.kkkk..kkkk.
kwssSkksssSk
kscbkk.kBBSk
kscbbkkBBBSk
kscbk..kBBSk
kscbbkkkBBSk
.kskk.kBBSk.
.kssbkkBBSk.
..kssk.kSk..
...kkSkkk...
.....kk.....
............'''
SMALL['s_unknown']='''...kkkkkk...
..ksssssSk..
.kssSkkssSk.
.kskk..kssk.
..kk...kssk.
......kssSk.
.....kssSk..
....kssSk...
....kskk....
....kkkk....
....kssk....
....kkkk....'''
