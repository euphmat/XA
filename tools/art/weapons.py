# 手に持つ武器：手の位置を中心(16,16)とし、斜め上・左向き・真上の3方向を描く。画像（assets/weapons.png）は1単位を2ドットとし、64×64 の枠を横に3つ並べる
from PIL import Image
def col(h): return tuple(int(h[i:i+2],16) for i in(1,3,5))+(255,)
WOOD=('#8a5a34','#5d3622');GOLD=('#f2c65c','#a0651f')
LOOK={'iron':('#f4f8ff','#9fb2cc','#62708c'),'fang':('#fff6dc','#d2b98a','#8a6a4c'),'jade':('#e2ffd8','#4fc48a','#1f7a5c'),'relic':('#fff0b0','#ee6a3c','#9a2c34')}
GRD={'iron':GOLD,'fang':('#c8584a','#7d2a30'),'jade':GOLD,'relic':('#8f5ab0','#4a2a66')}
KINDS={}
for _t,_n in(('sword',12),('mace',10),('staff',12),('knife',8)):
    for _l,(_a,_b,_c) in LOOK.items():
        if _t=='staff' and _l=='iron': _a,_b,_c='#a6fff0','#38b3a6','#1d6a72'
        KINDS[_t+'_'+_l]=dict(t='sword' if _t=='knife' else _t,a=_a,b=_b,c=_c,g=GRD[_l] if _t!='knife' or _l!='iron' else('#7fcf8f','#2f7d5c'),n=_n)
def weapon(k,d):
    w=KINDS[k];im=Image.new('RGBA',(32,32));C={}
    ux,uy={'diag':(1,-1),'left':(-1,0),'up':(0,-1)}[d];ox,oy={'diag':(1,0),'left':(0,1),'up':(1,0)}[d];px,py={'diag':(1,1),'left':(0,1),'up':(1,0)}[d]
    s=.74 if d=='diag' else 1
    def at(t,q=0,p=0): return (16+ux*t+ox*q+px*p,16+uy*t+oy*q+py*p)
    n=round(w['n']*s)
    if w['t']=='sword':
        for t in(-2,-1,0,1): C[at(t)]=WOOD[0];C[at(t,1)]=WOOD[1]
        for t in range(3,3+n):
            C[at(t)]=w['a'];C[at(t,1)]=w['b']
        C.pop(at(2+n,1),None)
        for p in(-2,-1,0,1,2,3) if d!='diag' else(-2,-1,0,1,2): C[at(2,0,p)]=w['g'][0 if p<1 else 1]
        if d=='diag': C[at(2,1)]=w['g'][1]
        C[at(-3)]=w['g'][1]
    if w['t']=='mace':
        for t in range(-3,n): C[at(t)]=WOOD[0];C[at(t,1)]=WOOD[1]
        cx,cy=at(n+2,.5)
        for y in range(-4,5):
            for x in range(-4,5):
                r=(x*x+y*y)**.5;X,Y=round(cx-.01)+x,round(cy-.01)+y
                if r<3.3: C[(X,Y)]=w['a'] if x+y<-1.5 else w['b'] if x+y<2 else w['c']
                elif (x,y) in((0,-4),(-4,0),(4,0),(0,4),(3,-3),(-3,-3),(3,3),(-3,3)): C[(X,Y)]=w['g'][0 if x+y<1 else 1]
    if w['t']=='staff':
        for t in range(-6,n): C[at(t)]=WOOD[0];C[at(t,1)]=WOOD[1]
        cx,cy=at(n+2,.5);X0,Y0=round(cx-.01),round(cy-.01)
        for y in range(-3,4):
            for x in range(-3,4):
                r=(x*x+y*y)**.5
                if r<2.3: C[(X0+x,Y0+y)]=w['a'] if x+y<0 else w['b'] if x+y<2 else w['c']
                elif r<3.3 and (x*-ux+y*-uy)>=0: C[(X0+x,Y0+y)]=w['g'][0 if x+y<1 else 1]
    for (x,y),c in C.items():
        for a,b in((1,0),(-1,0),(0,1),(0,-1)):
            q=(x+a,y+b)
            if q not in C and 0<=q[0]<32 and 0<=q[1]<32: im.putpixel(q,col('#1b1626'))
    for (x,y),c in C.items():
        if 0<=x<32 and 0<=y<32: im.putpixel((x,y),col(c))
    return im
if __name__=='__main__':
    import json,os
    from held import H,held
    from engine import twice
    names=[*KINDS,*H];D3=os.path.join(os.path.dirname(os.path.abspath(__file__)),'held3d') # held3d/＜id＞.png（model/item.py が出力した立体の絵）がある武器は、その絵を使用する
    # 素体の id と、描く関数の番号の対応。1〜3は素材ごとの絵、その他は held.py の絵。流用の割り当ては、アイコンと共通（gear_icons.py の HEIR）
    from gear_icons import HEIR
    art={**{t+str(i+1):f'{t}_{l}' for t in('sword','mace','staff','knife') for i,l in enumerate(('iron','fang','jade'))},**{u:t+'_relic' for u,t in(('gale','sword'),('warden','mace'),('firefly','staff'),('dew','knife'))},**{k:k for k in H}}
    row={k:names.index(v) for k,v in {**{k:v for k,v in art.items() if k not in{*HEIR,*HEIR.values()}},**{k:art[v] for k,v in HEIR.items() if v in art}}.items()}
    ids=[*row,*sorted(f[:-4] for f in os.listdir(D3) if f[:-4] not in row)];W=Image.new('RGBA',(192,64*len(ids)))
    for r,k in enumerate(ids):
        if os.path.exists(f'{D3}/{k}.png'): W.paste(Image.open(f'{D3}/{k}.png').convert('RGBA'),(0,r*64));continue
        n=names[row[k]]
        for c,d in enumerate(('diag','left','up')): W.paste(twice((held if n in H else weapon)(n,d)),(c*64,r*64))
    W.save('../../assets/weapons.png',optimize=True)
    open('../../js/weapon-map.js','w').write('// tools/art/weapons.py が出力した、assets/weapons.png 上の行。手作業では変更しない\nexport const WEAPON_ROW = '+json.dumps({k:r for r,k in enumerate(ids)},separators=(',',':'))+';\n');print(len(ids))
