import sys
from PIL import Image
# 味方 16x24 左向き。文字=色
PAL={
'k':'#1b1626','t':'#fbd9b0','s':'#e8ac7d','S':'#b56f52','e':'#27203a','w':'#fff8ee','E':'#3f6fb0',
}
JOBS={}
JOBS['swordsman']=dict(name='剣士',pal={'q':'#6d2a1c','h':'#b8502a','i':'#ee8f45','C':'#1d3566','c':'#3463a8','d':'#6fa3dc','N':'#5c5470','n':'#a39db4','m':'#e6e4ee','Y':'#a0651f','y':'#efc054','B':'#3d2420','b':'#7c4a30','r':'#c8323c','R':'#7d1a30'},g='''
......kkkkk.....
....kkihhhhkk...
..kkihiihhhhqk..
.kihhihhhhhhhqk.
..kqhhhhhhhhhqk.
..khqhhqhhhhqhqk
..kqttqhqhhhqqqk
...kteetqsShhqk.
...ktEttssShqqk.
...ktttttSqhqk..
....ksstSSkqk...
.....kkrrrrkk...
...kkmrRrrRrRk..
..kmnnkddccrRRk.
..knNkdccCcCkRrk
..ktskdccCcCk.kk
...kkkyyYyYYk...
....kdcckcCCk...
....kdccCkcCk...
...kmnNk.knNNk..
...kmnNk.kmnNk..
...kbbBk.kbbBk..
..kbbbBk.kbbbBk.
..kkkkkk.kkkkkk.''')
# 盾兵：兜と厚い鎧
JOBS['guard']=dict(name='盾兵',pal={'E':'#7a5430','q':'#4a3524','h':'#7d5a38','i':'#b58a55','N':'#3a4460','n':'#6f7f9f','m':'#aebcd2','W':'#eef4fb','Y':'#8a5a1e','y':'#e3b34a','C':'#1f4a3c','c':'#3b7f5c','d':'#79b980','B':'#2b3048','b':'#59657f','r':'#c8443a','R':'#80202c'},g='''
.......kkkk.....
.....kkrrrRkk...
....krrRRRRRRk..
...kkmmmnnkRRk..
..kmWmmnnnnkRk..
..kmmmnnnnnNkk..
.kyyyyYnnnNNk...
.kkkkkkYnnNNk...
...kteekynNNk...
...ktEttsYNNk...
...ktttssSYk....
....kssSShqk....
...kkkyyYYkkk...
..kmWmnkknmnNk..
.kmWmnNkdckmnNk.
.kmmnNNkdcCkNNk.
.kknNNkkdcCCkkk.
..ktskyyyYYYk...
...kkkdcckcCCk..
...kmnkdcCknNk..
...kmnNkkknmNk..
...kmnNk.kmnNk..
..kmmnNk.kmnnNk.
..kkkkkk.kkkkkk.''')
# 術師：頭巾と外套、長い髪
JOBS['mage']=dict(name='術師',pal={'E':'#2f9a8c','q':'#54608a','h':'#8f9fc6','i':'#d5def2','C':'#3a1f52','c':'#6b3a86','d':'#a569b4','N':'#231637','n':'#432a5e','Y':'#a0651f','y':'#f2c65c','r':'#38b3a6','R':'#1d6a72','B':'#2b1c2e','b':'#5a3d4a'},g='''
................
......kkkkk.....
....kkddccckk...
...kddcccccCCk..
..kdccccccccCCk.
..kdcyyccccccCk.
.kdcykkyyccccCk.
.kckihhqkycccCk.
.kkihhqhhkyccCk.
..kiqtqshqkcCCk.
..khteetshkcCk..
..khtEttsqkCCk..
..kihttsSqkCk...
...khkSSkqkkk...
...kikdykhqCCk..
..kihkdcyckkCCk.
..khkddccykcCCk.
..ktskdccyckCCk.
...kkrRccyckCCk.
...kdkcccyccCCk.
...kdcccCyccCCCk
..kddccCCyccCCCk
..kyyyyyyyYYYYYk
..kkkkbBkkbBkkk.''')
# 薬師：束ねた髪、前掛け、鞄
JOBS['healer']=dict(name='薬師',pal={'E':'#3f8a52','q':'#a8683a','h':'#e0a955','i':'#ffe39a','C':'#9aa7b0','c':'#dfe5e2','d':'#ffffff','N':'#235548','n':'#3f8f6e','m':'#86cf97','Y':'#6e3d22','y':'#a8693a','r':'#d6503f','R':'#8a2536','B':'#4a2a22','b':'#8b5636'},g='''
................
.....kkkkk......
...kkiihhhkk....
..kiiihhhhhqkkk.
..kihhhhhhhqrRhk
.kihhhhhhhhqRhhk
.khhqhhhhhqqkihk
.khqthqhhqhqkhqk
..kqteetqshqkhqk
...ktEttsShqkhqk
...ktttttSqk.kqk
....kssSSkk..kk.
....kknkkmnk....
...kmnkdckmnk...
..kmnnkdcckmNk..
..kmnNkdccCkNkk.
..ktskkdcckyyYYk
...kkkrrRRkyrYYk
....kddcckNkYYk.
....kdccCknNkk..
...kddccCknNk...
...kkkkkkkkkk...
...kbbBk.kbBk...
..kkkkkk.kkkkk..''')
def rows(j):
    r=[l for l in JOBS[j]['g'].strip('\n').split('\n')]
    assert len(r)==24,(j,len(r))
    for i,l in enumerate(r): assert len(l)==16,(j,i,l,len(l))
    return r
def sprite(j):
    im=Image.new('RGBA',(16,24));p={**PAL,**JOBS[j]['pal']}
    for y,l in enumerate(rows(j)):
        for x,c in enumerate(l):
            if c!='.': h=p[c]; im.putpixel((x,y),tuple(int(h[i:i+2],16) for i in(1,3,5))+(255,))
    return im
