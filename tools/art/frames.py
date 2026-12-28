# 窓枠と札の生成。CSS の border-image で、四隅を保ったまま引き伸ばして使用する
from PIL import Image
from icons import Ic,leaf
def col(h): return tuple(int(h[i:i+2],16) for i in(1,3,5))+(255,)
def ring(im,k,c,cut=0):
    """外側から k 番目の画素に枠線を引く。cut は四隅の切り落とし"""
    n=im.width-1-k
    for i in range(k+cut,n-cut+1):
        for p in((i,k),(k,i)): im.putpixel(p,col(c[0]))
        for p in((i,n),(n,i)): im.putpixel(p,col(c[1]))
    for i in range(1,cut):
        for p,q in(((k+i,k+cut-i),0),((n-i,k+cut-i),0),((k+i,n-cut+i),1),((n-i,n-cut+i),1)): im.putpixel(p,col(c[q]))
def window():
    im=Image.new('RGBA',(48,48))
    for k,c in enumerate((('#10181a','#10181a'),('#fff0b0','#b87a34'),('#e2a848','#8a5226'),('#8a5226','#e2a848'),('#10181a','#10181a'))): ring(im,k+5,c)
    s=Ic(18) # 隅の飾り。葉と宝玉
    leaf(s,(7,8),(17,4.4),2.6);leaf(s,(8,7),(4.4,17),2.6);leaf(s,(8,8),(13,1.4),1.8,'green');leaf(s,(8,8),(1.4,13),1.8,'green')
    s.b([(7,1.6),(12.4,7),(7,12.4),(1.6,7)],'gold',1.7);s.b([(7,4),(10,7),(7,10),(4,7)],'teal',1.4);s.dot((6,6,'#ffffff'))
    c=s.out()
    for x,y,t in((0,0,None),(30,0,Image.Transpose.FLIP_LEFT_RIGHT),(0,30,Image.Transpose.FLIP_TOP_BOTTOM),(30,30,Image.Transpose.ROTATE_180)): q=c.transpose(t) if t is not None else c;im.paste(q,(x,y),q)
    return im
def plate(on):
    im=Image.new('RGBA',(24,24))
    for k,(c,cut) in enumerate(((('#fff6c8','#f2b640'),3),(('#f2c65c','#b86a28'),2),(('#5a2f1e','#5a2f1e'),2)) if on else ((('#0b1a18','#0b1a18'),3),(('#6a9484','#2c5648'),2),(('#0f2d27','#0f2d27'),2))): ring(im,k,c,cut)
    for a,b in((3,3),(20,3),(3,20),(20,20)): im.putpixel((a,b),col('#ffe9a0' if on else '#8fb8a6'))
    return im
if __name__=='__main__':
    window().save('../../assets/ui_win.png');plate(0).save('../../assets/ui_plate.png');plate(1).save('../../assets/ui_plate_on.png')
