# 立体の部品を組み合わせ、光源計算の後に限定色へ落とすドット絵の生成器
import numpy as np
from PIL import Image
def rgb(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
L=np.array([-.55,-.72,.62]);L/=np.linalg.norm(L)
def vnoise(X,Y,seed=0):
    def h(i,j):
        n=(i.astype(np.int64)*374761393+j.astype(np.int64)*668265263+seed*1442695041)&0xffffffff
        n=((n^(n>>13))*1274126177)&0xffffffff
        return ((n^(n>>16))&1023)/1023.
    x0,y0=np.floor(X),np.floor(Y);fx,fy=X-x0,Y-y0;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
    return (h(x0,y0)*(1-fx)+h(x0+1,y0)*fx)*(1-fy)+(h(x0,y0+1)*(1-fx)+h(x0+1,y0+1)*fx)*fy
class Scene:
    SS=3
    def __init__(s,w,h):
        s.w,s.h=w,h;n=s.SS
        y,x=np.mgrid[0:h*n,0:w*n];s.X=(x+.5)/n;s.Y=(y+.5)/n
        sh=s.X.shape;s.z=np.full(sh,-1e9);s.id=np.full(sh,-1);s.N=np.zeros(sh+(3,));s.mat=np.full(sh,-1);s.bias=np.zeros(sh);s.ramps=[];s.k=0;s.post=[]
    def ramp(s,*c): s.ramps.append([rgb(q) for q in c]);return len(s.ramps)-1
    def _put(s,mask,z,nx,ny,nz,mat,bias=0,tex=None,z0=0,group=None):
        zz=z+z0;m=mask&(zz>s.z)
        if tex is not None:
            t=tex(s.X,s.Y);e=1.0/s.SS
            gx=np.gradient(t,axis=1)/e;gy=np.gradient(t,axis=0)/e;nx=nx-gx;ny=ny-gy
        ln=np.sqrt(nx**2+ny**2+nz**2)+1e-9
        s.z[m]=zz[m];s.N[m]=np.stack([nx/ln,ny/ln,nz/ln],-1)[m];s.mat[m]=mat;s.id[m]=s.k if group is None else group
        s.bias[m]=(bias+np.zeros_like(z))[m];s.k+=1
    def ell(s,cx,cy,rx,ry,mat,rot=0,depth=None,z0=0,clip=None,**k):
        c,n=np.cos(rot),np.sin(rot);dx,dy=s.X-cx,s.Y-cy;u=(dx*c+dy*n)/rx;v=(-dx*n+dy*c)/ry;r2=u*u+v*v
        m=r2<1;d=depth or min(rx,ry);q=np.sqrt(np.clip(1-r2,0,1))
        nu,nv=u/rx,v/ry;nx=(nu*c-nv*n)*d;ny=(nu*n+nv*c)*d
        if clip is not None:m=m&clip(s.X,s.Y)
        s._put(m,q*d,nx,ny,q+.05,mat,z0=z0,**k)
    def cap(s,p,q,r1,r2,mat,z0=0,z1=None,**k):
        (x1,y1),(x2,y2)=p,q;dx,dy=x2-x1,y2-y1;l2=dx*dx+dy*dy+1e-9
        t=np.clip(((s.X-x1)*dx+(s.Y-y1)*dy)/l2,0,1);r=r1+(r2-r1)*t
        ox,oy=s.X-(x1+dx*t),s.Y-(y1+dy*t);d2=ox*ox+oy*oy;m=d2<r*r;h=np.sqrt(np.clip(r*r-d2,0,None))
        s._put(m,h+(0 if z1 is None else (z1-z0)*t),ox/r,oy/r,h/r+.05,mat,z0=z0,**k)
    def poly(s,pts,mat,n=(0,0,1),z0=0,**k):
        m=np.zeros(s.X.shape,bool);P=pts;j=len(P)-1
        for i in range(len(P)):
            (xi,yi),(xj,yj)=P[i],P[j];c=((yi>s.Y)!=(yj>s.Y))&(s.X<(xj-xi)*(s.Y-yi)/((yj-yi) or 1e-9)+xi);m^=c;j=i
        o=np.ones_like(s.X);s._put(m,o*0,o*n[0],o*n[1],o*n[2],mat,z0=z0,**k)
    def path(s,pts,r1,r2,mat,**k):
        g=s.k+100000;n=len(pts)-1
        for i in range(n): s.cap(pts[i],pts[i+1],r1+(r2-r1)*i/n,r1+(r2-r1)*(i+1)/n,mat,group=g,**k)
    def render(s,amb=.30,gain=.86,edge=1.6,ao=True,outline=True,rim=.0):
        n=s.SS;lum=np.clip((s.N@L),0,1)*gain+amb*(.5+.5*-s.N[...,1])
        spec=np.clip(s.N@((L+np.array([0,0,1]))/np.linalg.norm(L+np.array([0,0,1]))),0,1)**18
        lum=lum+spec*.18+s.bias
        lum+=rim*np.clip(s.N[...,0],0,1)**3
        if ao:
            # 手前の部品が落とす影
            zc=np.where(s.id>=0,s.z,-1e9)
            for dx,dy,w in((-2,-2,.10),(-4,-4,.09),(-1,-3,.07),(-3,-1,.05)):
                sh=np.roll(np.roll(zc,-dy*n//2,0),-dx*n//2,1);lum-=w*np.clip((sh-zc-1.2)/3,0,1)*(sh>-1e8)
        H,W=s.h,s.w;out=np.zeros((H,W,4),np.uint8);ID=np.full((H,W),-1);Z=np.full((H,W),-1e9);IX=np.zeros((H,W),int);MT=np.full((H,W),-1)
        for y in range(H):
            for x in range(W):
                b=(slice(y*n,y*n+n),slice(x*n,x*n+n));i=s.id[b]
                if (i>=0).sum()<n*n*.5: continue
                v,c=np.unique(i[i>=0],return_counts=True);k=v[c.argmax()];mm=i==k
                m=s.mat[b][mm][0];ID[y,x]=k;MT[y,x]=m;Z[y,x]=s.z[b][mm].mean();R=s.ramps[m];l=lum[b][mm].mean()
                IX[y,x]=int(np.clip(np.floor(l*len(R)),0,len(R)-1))
        # 孤立点の除去
        for _ in range(2):
            J=IX.copy()
            for y in range(1,H-1):
                for x in range(1,W-1):
                    if MT[y,x]<0:continue
                    nb=[IX[y+a,x+b] for a,b in((0,1),(1,0),(0,-1),(-1,0)) if MT[y+a,x+b]==MT[y,x]]
                    if len(nb)>=3 and IX[y,x] not in nb:J[y,x]=sorted(nb)[len(nb)//2]
            IX=J
        # 部品の境目を1段暗くする
        for y in range(H):
            for x in range(W):
                if MT[y,x]<0:continue
                for a,b in((0,-1),(-1,0),(0,1),(1,0)):
                    yy,xx=y+a,x+b
                    if 0<=yy<H and 0<=xx<W and MT[yy,xx]>=0 and ID[yy,xx]!=ID[y,x] and Z[yy,xx]-Z[y,x]>edge:
                        IX[y,x]=max(0,IX[y,x]-(2 if (a,b) in((0,-1),(-1,0)) else 1));break
        s.IX,s.MT=IX,MT
        for y in range(H):
            for x in range(W):
                if MT[y,x]>=0: out[y,x,:3]=s.ramps[MT[y,x]][IX[y,x]];out[y,x,3]=255
        if outline:
            o=out.copy();dark=rgb('#17121f')
            for y in range(H):
                for x in range(W):
                    if MT[y,x]>=0:continue
                    nb=[(yy,xx) for yy,xx in((y,x-1),(y,x+1),(y-1,x),(y+1,x)) if 0<=yy<H and 0<=xx<W and MT[yy,xx]>=0]
                    if nb:
                        c=min((s.ramps[MT[p]][0] for p in nb),key=lambda c:c.sum());o[y,x,:3]=c*.35+dark*.65;o[y,x,3]=255
            out=o
        return Image.fromarray(out,'RGBA')
    def fine(s,amb=.32,gain=.84,edge=1.6,zoom=2,steps=3,rim=.16):
        """1単位を zoom ドットに分けて描画する。色は、限定色の間を steps 段階で補う"""
        n=s.SS//zoom;H,W=s.h*zoom,s.w*zoom;q=(L+np.array([0,0,1]))/np.linalg.norm(L+np.array([0,0,1]));u=s.SS
        lum=np.clip(s.N@L,0,1)*gain+amb*(.5+.5*-s.N[...,1])+np.clip(s.N@q,0,1)**18*.18+s.bias+rim*np.clip(s.N[...,0]*.8+s.N[...,1]*.5,0,1)**3
        zc=np.where(s.id>=0,s.z,-1e9)
        for dx,dy,w in((-2,-2,.10),(-4,-4,.09),(-1,-3,.07),(-3,-1,.05)): sh=np.roll(np.roll(zc,-dy*u//2,0),-dx*u//2,1);lum-=w*np.clip((sh-zc-1.2)/3,0,1)*(sh>-1e8)
        B=lambda a:a.reshape(H,n,W,n).transpose(0,2,1,3).reshape(H*W,n*n)
        I,Lm,Zz,Mt=B(s.id),B(lum),B(s.z),B(s.mat);ids,inv=np.unique(I,return_inverse=True);inv=inv.reshape(I.shape);K=len(ids);cnt=np.zeros((H*W,K));np.add.at(cnt,(np.arange(H*W)[:,None],inv),1)
        if ids[0]<0: full=(n*n-cnt[:,0])>=n*n*.5;cnt[:,0]=0
        else: full=np.ones(H*W,bool)
        k=cnt.argmax(1);mm=inv==k[:,None];c=np.maximum(mm.sum(1),1);l=(Lm*mm).sum(1)/c;z=np.where(full,(np.where(mm,Zz,0)).sum(1)/c,-1e9).reshape(H,W);mt=np.where(full,(np.where(mm,Mt,0)).sum(1)//c,-1).reshape(H,W);ID=np.where(full,k,-1).reshape(H,W);l=l.reshape(H,W)
        # 部品の境目を暗くする
        for dy,dx,w in((0,-1,.26),(-1,0,.26),(0,1,.15),(1,0,.15)):
            zz=np.roll(z,(-dy,-dx),(0,1));ii=np.roll(ID,(-dy,-dx),(0,1));l=np.where((ii>=0)&(ii!=ID)&(zz-z>edge),l-w,l)
        out=np.zeros((H,W,4),np.uint8);low=np.full((H,W,3),1e4)
        for m in np.unique(mt[mt>=0]):
            R=np.array(s.ramps[m]);p=mt==m;N_=len(R)
            if N_==1: C=np.repeat(R,p.sum(),0)
            else: t=np.clip(l[p]*N_-.5,0,N_-1);t=np.floor(t*steps+.5)/steps;i=np.minimum(t.astype(int),N_-2);f=(t-i)[:,None];C=R[i]*(1-f)+R[i+1]*f
            out[p,:3]=C;out[p,3]=255;low[p]=R[0]
        dark=rgb('#17121f');P=np.pad(low,((1,1),(1,1),(0,0)),constant_values=1e4);nb=np.stack([P[1:-1,:-2],P[1:-1,2:],P[:-2,1:-1],P[2:,1:-1]]);i=nb.sum(-1).argmin(0);c=np.take_along_axis(nb,i[None,...,None],0)[0];r=(mt<0)&(c.sum(-1)<3e3);out[r,:3]=c[r]*.35+dark*.65;out[r,3]=255
        return Image.fromarray(out,'RGBA')
def twice(im):
    """手描きのドット絵を、輪郭を滑らかに保って2倍に拡大する（Scale2x）"""
    a=np.pad(np.array(im.convert('RGBA')),((1,1),(1,1),(0,0)),mode='edge').astype(int);k=a@np.array([1,256,65536,16777216]);E,A,B,C,D=k[1:-1,1:-1],k[:-2,1:-1],k[1:-1,2:],k[1:-1,:-2],k[2:,1:-1];e=a[1:-1,1:-1];p,q=a[1:-1,2:],a[1:-1,:-2];H,W=E.shape;o=np.zeros((H*2,W*2,4),np.uint8)
    for y,x,c,v in((0,0,(C==A)&(C!=D)&(A!=B),q),(0,1,(A==B)&(A!=C)&(B!=D),p),(1,0,(D==C)&(D!=B)&(C!=A),q),(1,1,(B==D)&(B!=A)&(D!=C),p)): o[y::2,x::2]=np.where(c[...,None],v,e)
    return Image.fromarray(o,'RGBA')
