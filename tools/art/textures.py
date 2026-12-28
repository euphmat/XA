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
BARK=['#131c22','#1f2f31','#30483f','#486449','#6b8557','#98a868'];LEAF=['#0f2420','#17382b','#225237','#34743f','#569a48','#8cc05a'];STONE=['#20292f','#33434a','#4c6060','#6c8075','#95a487','#c2c99c'];MIST=['#1d4440','#2b5f54','#3f7d68','#5f9f7c']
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
    v=light(h,.8)*.86-.02+(idh-.5)*.26-.10*Y/64;o=pal(v,STONE);o[d<.9]=rgb('#171f26')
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
    h=tn(X,Y,8,8,seed)*2;ang=np.where(Y<26,np.arctan2(Y-26,X-32)*7,Y/5.);v=light(h,.8)*.95+.06;o[fr]=pal(v,['#33434a','#6c8075','#95a487','#c2c99c','#e2e4bb'])[fr];o[fr&(np.mod(ang,1.6)<.22)]=rgb('#33434a');o[arch&(np.hypot((X-32)/19,(Y-26)/20)>.95)&(Y<27)]=rgb('#171f26')
    W=['#251a1c','#40292a','#623f33','#8a5d41','#b28556'];pl=np.mod(X-17,6);h=tn(X,Y,2,16,seed+4)*2.2+tn(X,Y,4,8,seed+5);v=light(h,.9)*.9-.04;o[inn]=pal(v,W)[inn];o[inn&(pl<.9)]=rgb(W[0]);o[inn&(np.abs(X-32)<.9)]=rgb('#171216')
    for y in(24,46):
        q=inn&(np.abs(Y-y)<2.2);o[q]=pal(light(tn(X,Y,4,4,9)*1.2)*.95+(Y<y)*.1,['#2a3038','#4a5660','#76858a','#a5b3ac'])[q]
        o[inn&(np.abs(Y-y)>=2.2)&(np.abs(Y-y)<3.2)]=rgb('#171216')
    for x in(28.5,35.5): r=np.hypot(X-x,Y-36);o[(r<2.9)]=rgb('#8b4f1f');o[(r<2.9)&(r>1.5)&(X+Y<x+36)]=rgb('#f7d777');o[r<1.2]=rgb('#251a1c')
    return o
def gap(seed):
    o=forest(seed,[(8,15,1),(57,15,1),(32,7,0)]);r=np.hypot((X-32)/10,(Y-48)/15);m=(r<1)&(Y<64);o[m]=pal(np.clip(1-r+.1*(tn(X,Y,4,4,5)-.5),0,.99),['#0c1a1a','#1a3a34','#3f7d68','#a9d8a0','#e8f5c6'])[m];e=(r>=1)&(r<1.16);o[e]=rgb('#0c1a1a')
    for k in range(9):
        t=np.pi*(1+k/8);x=32+11*np.cos(t);y=48+16*np.sin(t);q=np.hypot((X-x)/1.7,Y-y)<1.8;o[q]=rgb(LEAF[4 if k<5 else 3]);o[q&(Y>y)]=rgb(LEAF[2])
    return o
def tile(X_,cx): return X_
def grass(seed):
    v=.26+.5*(tn(X,Y,16,16,seed)*.4+tn(X,Y,8,4,seed+1)*.3+tn(X,Y,2,2,seed+2)*.3);o=pal(v,['#14282a','#1f3b31','#2f5539','#477441','#6d9750']);rng=np.random.RandomState(seed)
    for _ in range(26):
        x,y=rng.randint(0,64,2)
        for d,c in((0,LEAF[4]),(1,LEAF[3])): o[(y-d)%64,x]=rgb(c);o[y,(x+1)%64]=rgb(LEAF[1])
    return o
def paved(seed):
    o=grass(seed);R=16;row=np.floor(Y/R);off=np.where(row%2==0,0,8);cu=np.mod(X+off,64)/R;ci=np.floor(cu);fx=(cu-ci)*R;fy=Y-row*R;d=np.minimum(np.minimum(fx,R-fx),np.minimum(fy,R-fy));i=th(ci,row,64,seed+2);h=np.clip(d,0,2)*1.2+tn(X,Y,8,8,seed+3)*1.6+tn(X,Y,2,2,seed+4)*.7;v=light(h,.8)*.72-.02+(i-.5)*.2
    k=(d>1.1)&((i>.16)|(tn(X,Y,8,8,seed+5)>.55))&(tn(X,Y,8,8,seed+8)<.80);o[k]=pal(v,STONE[:5])[k];return o
def canopy(seed):
    h=tn(X,Y,16,16,seed)*5+tn(X,Y,8,8,seed+1)*4+tn(X,Y,4,4,seed+2)*2;v=light(h,1)*.8-.1;o=pal(v,LEAF);m=(tn(X,Y,16,16,seed+4)*.6+tn(X,Y,4,4,seed+5)*.4)>.66;o[m]=pal(.5+.5*tn(X,Y,8,8,seed+6),['#5f9f7c','#93c796','#cfe8b4','#eef7d0'])[m];return o
TEX=[('forest0',forest(3,[(12,14,1),(40,17,1),(27,7,0),(57,6,0)])),('forest1',forest(11,[(20,18,1),(50,13,1),(4,7,0),(36,6,0)])),('forest2',forest(23,[(6,12,1),(32,15,1),(55,12,1),(20,6,0)])),('ruin0',ruin(5)),('ruin1',ruin(17)),('door',door(29)),('gap',gap(31)),('grass',grass(2)),('paved',paved(8)),('canopy',canopy(4))]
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
    out+=[('stair_down',stair(0)),('stair_up',stair(1))];return out
if __name__=='__main__':
    A=Image.new('RGB',(64*len(TEX),64))
    for i,(n,o) in enumerate(TEX): A.paste(Image.fromarray(np.clip(o,0,255).astype(np.uint8)),(i*64,0))
    A.save('../../assets/dungeon.png');O=objs();B=Image.new('RGBA',(64*len(O),64))
    for i,(n,o) in enumerate(O): B.paste(o,(i*64+(64-o.width)//2,64-o.height))
    B.save('../../assets/objects.png');print([n for n,_ in TEX],[n for n,_ in O])
    z=3;P=Image.new('RGB',(64*5*z,64*4*z),'#3f7d68');q=A.resize((A.width*z,64*z),0);P.paste(q.crop((0,0,64*5*z,64*z)),(0,0));P.paste(q.crop((64*5*z,0,64*10*z,64*z)),(0,64*z));q=B.resize((B.width*z,64*z),0)
    for r in range(2): c=q.crop((64*4*z*r,0,64*4*z*(r+1),64*z));P.paste(c,(0,64*z*(2+r)),c)
    P.save('/tmp/tex.png')
