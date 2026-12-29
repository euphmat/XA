# 後衛スキルのアイコンと、交代、シールド、ブレイク、BPの印。関数の名称は js/skills-rear.js の id と同じにする
# 後衛スキルには、共通の目印として、背後に青緑の輪を描く
import icons
from icons import ic,cv,arc,cres,spark,leaf,shield,flameshape,book,snow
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
def warcry(s): s.b([(5,10),(15,4.6),(17.6,17),(6.6,14.6)],'gold',2);s.c((4.4,12.4),(7,12.4),1.8,2.2,'leather');s.e(16.4,10.8,2,6.4,'amber');s.e(16.6,10.8,1,4.4,'ink');[s.l([pol(16,10.8,5.6,a),pol(16,10.8,8,a)],.9,.5,'fire',same=a>-34) for a in(-34,0,34)];flameshape(s,8,22.6,3.4,7.4)
@rear
def avenge(s): s.p(spark(13,10,9.6,.5,8),'#8c2438');swordup(s,(8,16.4),(18.8,5.2),'relic',2.1);s.l([(3,7.4),(7.4,11.4)],.7,.5,'red');drop(s,18.6,17.6,1.2);drop(s,14.6,20.4,.8)
# ---- 盾兵 ----
@rear
def rearward(s): [shield(s,x,y,4.6,5.8,'teal','steel',same=i>0) for i,(x,y) in enumerate(((6,9),(18,9)))];shield(s,12,13.4,7,8.4,'blue');s.r(8.2,11.4,7.6,2,'cream',.6);s.r(11,8.8,2,8.6,'cream',.6,same=1)
@rear
def handover(s): shield(s,8,14,6,7.6,'blue');s.l(cv([(11,5),(16,3.6),(20,7),(20,12)],5,False),1.3,1.3,'gold');s.b([(17,11.4),(23,11.4),(20,16)],'gold',1);s.b(spark(8,13,3.2,.36),'gold',.7)
@rear
def rearguard(s): shield(s,12,12.4,8,9.4,'iron');swordup(s,(12,17.4),(12,3.4),'steel',1.7);[s.c((x,23),(x,17.4),.7,.6,'wood',same=i>0) for i,x in enumerate((4.6,19.4))];s.b([(4.6,17.4),(9,18.6),(4.6,20.4)],'red',.7);s.b([(19.4,17.4),(15,18.6),(19.4,20.4)],'red',.7)
@rear
def aegisvow(s): s.p(spark(12,11,11,.62,12),'#f2c65c');shield(s,12,12,7.4,9,'cream','gold');s.b(cv([(12,17.6),(8,12.4),(7.8,9.6),(10,8.6),(12,10.6),(14,8.6),(16.2,9.6),(16,12.4)],5),'red',1.8);s.star(20,3,W,1)
# ---- 術師 ----
@rear
def backcast(s): sigil(s,12,18.6,8.6,3.4,'purple');s.c((12,20),(12,9),1,.9,'wood');orb(s,12,7,3.6,'volt');[orb(s,x,y,1.9,m) for x,y,m in((4.6,9.6,'fire'),(19.4,9.6,'sky'))];s.star(17,3,W,1)
@rear
def circulate(s): s.p(cres(12,12,8.6,-160,10,3.4),'#4676bc');s.p(cres(12,12,8,-150,0,1.8),'#cdeaff');s.b([(17.4,10.4),(23,10.4),(20.2,15)],'sky',1);s.p(cres(12,12,8.6,20,190,3.4),'#523080');s.p(cres(12,12,8,30,180,1.8),'#ead0ff');s.b([(1,13.6),(6.6,13.6),(3.8,9)],'volt',1);s.b(cv([(12,7),(15,12),(12,16.4),(9,12)],4),'sky',1.4)
@rear
def spellaid(s): book(s,'purple');s.b(spark(12.4,11,5.4,.36),'volt',1);s.b([(17.4,17.6),(20,13.6),(22.6,17.6),(20.9,17.6),(20.9,22),(19.1,22),(19.1,17.6)],'gold',.9)
@rear
def accumulate(s): s.e(12,10.4,7,7,'night',depth=2.4);s.up();s.e(12,10.4,4.8,4.8,'volt',depth=2);s.b(spark(12,10.4,4,.34),'cream',.8);beads(s,'purple')
# ---- 薬師 ----
@rear
def backheal(s): leaf(s,(8,19),(1.6,12.4),2.2);leaf(s,(16,19),(22.4,12.4),2.2);s.b(cv([(12,20),(5,12.4),(4.4,8.4),(7.6,5.6),(12,8.4),(16.4,5.6),(19.6,8.4),(19,12.4)],6),'green',2.4);cross(s,12,11.6,3.8)
@rear
def lifehand(s): s.b(cv([(1.6,16),(7,13.6),(12,15),(18.6,13.4),(22.4,15.4),(17,19.4),(11,21.4),(3,20.6)],4),'skin',1.8);s.b(cv([(12,13.6),(7.4,8.6),(7,5.6),(9.2,3.8),(12,5.8),(14.8,3.8),(17,5.6),(16.6,8.6)],6),'pink',2);s.star(4,7,W,1);s.star(20,8,W,0)
@rear
def purifier(s): s.b(cv([(12,2.4),(16.6,9.4),(17.4,14.6),(12,19),(6.6,14.6),(7.4,9.4)],6),'sky',3);s.b(spark(12,12.6,4.4,.32),'cream',.8);s.l(arc(12,20.4,7.6,0,360,24,ry=2),.7,.7,'gold');s.star(4,5,W,1);s.star(20,6,W,1)
@rear
def blessing(s): wing(s,9.4,14.6,-1,'cream',.92,4);wing(s,14.6,14.6,1,'cream',.92,4);s.l(arc(12,4.4,4.2,0,360,20,ry=1.5),.8,.8,'gold');s.b(spark(12,13,5.4,.42,6),'gold',1.4);s.e(12,13,1.7,1.7,'cream')
# ---- アーチャー ----
@rear
def coverfire(s): bow(s,7,16.6,10.4,-45,'wood','gold',pull=1.4,w=1.3);arrow(s,(3.6,20.4),(20.4,3.6),'wood','steel','red',k=1.2);s.l([(14,21),(20,15)],.5,.3,'sky');s.l([(18,22),(22,18)],.5,.3,'sky')
@rear
def linkshot(s): arrow(s,(2,14.6),(14.6,2.6),'wood','steel','teal',k=1.1);arrow(s,(9.4,21.4),(22,9.4),'wood','steel','red',k=1.1);s.l(cv([(8.4,8.6),(13.6,9.4),(15.4,15.4)],5,False),1,1,'gold');s.b(spark(12.6,11.4,3.6,.36),'amber',.8)
@rear
def deadeye(s): s.l(arc(12,11,7.8,0,360,28),1,1,'red');[s.c(pol(12,11,5.4,a),pol(12,11,10.4,a),.7,.7,'cream',same=a>0) for a in(0,90,180,270)];eye(s,12,11,4.8,2.8,'cream','amber');beads(s,'red',2,21.6)
@rear
def sunder(s): shield(s,9.6,11.4,7,8.6,'iron','steel');s.p([(10,3),(12,8),(9,11),(12,14.6),(9.4,20.6),(7.6,15),(9.4,11.6),(7.6,8)],B);arrow(s,(23,21.6),(10.4,11),'wood','amber','red',k=1.2);[s.b([(x,y),(x+2.4,y+.6),(x+1,y+2.4)],'steel',.5) for x,y in((3,20),(14.6,3),(18,8))]
# ---- サモナー ----
@rear
def sprite(s): ghost(s,12.6,11,1.5,'leaf',1,B);leaf(s,(8.4,8),(3,3.6),1.7,'teal');leaf(s,(16.6,8),(21.4,3.6),1.7,'teal');s.star(5,17,'#e4fa9c',1);s.star(20,17,'#e4fa9c',0)
@rear
def farpact(s): s.b([(4,3.4),(16.6,2.4),(18,17.4),(5.6,19)],'paper',1.2,t=.6);[s.c((7,6.4+i*2.6),(14.6-i*1.4,5.8+i*2.6),.35,.35,'leather',same=i>0) for i in range(3)];s.l(cv([(14,20.6),(19,20),(22,15.6),(20.6,10)],5,False),.8,.8,'gold');s.e(13,18.4,3,3,'purple');s.b(spark(13,18.4,2.2,.4),'gold',.5)
@rear
def omen(s): s.b(cres(11,10,8.4,60,300,5.4),'gold',1.4);eye(s,14,11.4,5.2,3,'cream','purple');s.star(18,4,'#ead0ff',1);s.star(20,18,'#ead0ff',0);beads(s,'volt',2,21)
@rear
def longpact(s): s.b([(7,5),(17,5),(13,11.4),(17,18),(7,18),(11,11.4)],'ice',1.4);s.p([(8.8,17.4),(15.2,17.4),(12,13.4)],'#d484dc');s.p([(9.4,7.6),(14.6,7.6),(12,10.6)],'#d484dc');s.r(5.4,2.4,13.2,2.6,'gold',1);s.r(5.4,18,13.2,2.6,'gold',1);s.star(20,9,'#ffd8fc',1);s.star(4,13,'#ffd8fc',0)
# ---- 双剣士 ----
@rear
def shadowrun(s): slash(s,9,17,15,-80,10,3.4,DARK);dag(s,(8,16),(18.4,5.6),'steel');s.p([(1,21),(8,13),(6.4,18.4),(13,15),(4,23)],'#2c1650');s.p([(2.4,20.8),(7,16),(6,19.4),(10.6,17.4),(4.4,22)],'#8250b0')
@rear
def entryblade(s): slash(s,3,12,17,-60,60,5,AIR);dag(s,(6,8.4),(17.4,5.4),'steel',k=.9);dag(s,(6,15.6),(17.4,18.6),'jade',k=.9);s.star(20,12,W,1)
@rear
def distance(s): s.l(arc(12,17.4,9,0,360,30,ry=4),.9,.9,'sky');s.l(arc(12,17.4,4.8,0,360,22,ry=2.1),.7,.7,'sky');dag(s,(12,7.6),(12,17.4),'steel',k=.9);s.b([(2,8.6),(5.6,5.4),(5.6,11.8)],'gold',.9);s.b([(22,8.6),(18.4,5.4),(18.4,11.8)],'gold',.9)
@rear
def tempo(s): dag(s,(7.4,14.6),(15.6,2.6),'steel',k=.9);dag(s,(16.6,14.6),(8.4,2.6),'jade',k=.9);beads(s,'amber',3,20.6)
# ---- リーパー ----
@rear
def deathgaze(s): skull(s,12,10,1.36,'bone','#ff6a5c');s.l([(3,18),(7,20.6)],.7,.4,'relic');s.l([(21,18),(17,20.6)],.7,.4,'relic');s.star(9,10,'#ff6a5c',0)
@rear
def reapgift(s): ghost(s,14.4,8.6,1.05,'sky',1,B);s.b(cv([(1.6,17),(7,14.6),(12,16),(18.6,14.4),(22.4,16.4),(17,20.4),(11,22.4),(3,21.6)],4),'purple',1.8);s.star(5,8,'#cdeaff',1);s.star(20,5,W,0)
@rear
def duskstep(s): s.b(cres(14,9,7.4,80,310,5),'gold',1.3);s.b(cv([(3,22),(4.6,12),(9.4,7.4),(14,12),(15.4,22)],5),'ink',2);s.b(cv([(6.4,13.6),(9.4,10.4),(12.2,13.6),(9.4,16)],4),'night',.8);s.dot((8,13,'#ffbc48'),(11,13,'#ffbc48'))
@rear
def deathmark(s): s.l(arc(12,11.6,8,0,360,28),1.1,1.1,'relic');[s.b([pol(12,11.6,4.6,a),pol(12,11.6,10.8,a-9),pol(12,11.6,10.8,a+9)],'relic',.8,same=a>45) for a in(45,135,225,315)];skull(s,12,10.6,.78,'bone');sickle(s,(3.4,22.6),(20,17.4),6.4,'steel','wood',-1,.6)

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
