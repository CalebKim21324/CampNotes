"""Draws the homepage map, the background wall outlines and the clear routes from Riot's minimap.

Only needed if Riot changes the map. Download the minimap from Data Dragon first
(cdn/<version>/img/map/map11.png), then:
    python scripts/make-rift-map.py map11.png public data/rift-routes.json preview.png
"""
import sys, json, heapq, numpy as np, cv2
from scipy import ndimage as ndi
src,pub,lib,prev=sys.argv[1:5]
im=cv2.imread(src,cv2.IMREAD_UNCHANGED); print(im.shape)
bgr=im[:,:,:3].astype(np.float32); a=(im[:,:,3] if im.shape[2]==4 else np.full(im.shape[:2],255)).astype(np.float32)/255
N=1024
up=lambda x:cv2.resize(x,(N,N),interpolation=cv2.INTER_CUBIC)
flat=bgr*a[...,None]
luma=up(flat.sum(2)/3)
g=up(flat[:,:,1]); b=up(flat[:,:,0]); r=up(flat[:,:,2])
floor=cv2.GaussianBlur((luma>45).astype(np.float32),(0,0),1.4)           # 1 walkable, 0 wall
solid=floor>0.5
blue=np.clip((b-r)/110,0,1)*floor                                         # river + bases
yy,xx=np.mgrid[0:N,0:N]
d1=np.hypot(xx-40,yy-(N-40)); d2=np.hypot(xx-(N-40),yy-40)
base=((d1<372)|(d2<372))
river=np.where(base,0,blue); river=cv2.GaussianBlur(river.astype(np.float32),(0,0),2)
# ---- lighting: walls are raised canopy with leafy texture ----
rng=np.random.default_rng(7)
def noise(s): return cv2.GaussianBlur(rng.standard_normal((N,N)).astype(np.float32),(0,0),s)*s*3.2
leaf=noise(2.2)*.55+noise(5)*.7+noise(11)*.5
din=ndi.distance_transform_edt(~solid); height=np.clip(din/16,0,1)**.6*26+leaf*3.4*np.clip(din/7,0,1)
height=cv2.GaussianBlur(height.astype(np.float32),(0,0),1.0)
gy,gx=np.gradient(height); light=np.clip(.5+(-gx*-.55-gy*-.75)*.30,0,1.25)   # lit from top-left
sh=cv2.GaussianBlur(np.roll(np.roll((~solid).astype(np.float32),9,0),7,1),(0,0),6)*floor   # soft shadow on ground
ao=np.exp(-ndi.distance_transform_edt(solid)/7)*floor
def mix(c1,c2,t): return c1+(c2-c1)*t[...,None]
C=lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)],np.float32)
wall=mix(np.broadcast_to(C('#0e2414'),(N,N,3)),np.broadcast_to(C('#4f8a45'),(N,N,3)),np.clip(light*.85,0,1))
ground=mix(np.broadcast_to(C('#5d7c43'),(N,N,3)),np.broadcast_to(C('#7c9a58'),(N,N,3)),np.clip(.5+noise(18)*.35+noise(3)*.10,0,1))
ground=mix(ground,np.broadcast_to(C('#2c7c86'),(N,N,3)),np.clip(river*1.15,0,1))
detail=np.clip((luma-95)/60,0,1)                                          # Riot's own lines inside the bases
stone=mix(np.broadcast_to(C('#3f5f5c'),(N,N,3)),np.broadcast_to(C('#86a69c'),(N,N,3)),detail)
paved=cv2.GaussianBlur((base&(blue>.18)).astype(np.float32),(0,0),1.2)
ground=mix(ground,stone,paved)
for d,tint in ((np.hypot(xx-39,yy-987),'#4f86c6'),(np.hypot(xx-986,yy-40),'#c65a5a')):   # fountains
    ground=mix(ground,stone*.55+C(tint)*.15,np.clip(54-d,0,1)*floor); ground=mix(ground,np.broadcast_to(C(tint),(N,N,3)),np.clip(41-d,0,1)*floor)
ground=ground*(1-.50*sh-.26*ao)[...,None]
out=mix(wall,ground,floor)
out=np.clip(out,0,255).astype(np.uint8)
cv2.imwrite(pub+'/rift.webp',out[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,84])
# ---- wall outlines for the page background ----
inner=np.zeros((N,N),np.uint8); inner[(~solid)]=255
inside=np.zeros((N,N),np.uint8); cv2.rectangle(inside,(60,60),(N-60,N-60),255,-1); inside[base]=0
m=cv2.bitwise_and(inner,inside); m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
cs,_=cv2.findContours(m,cv2.RETR_LIST,cv2.CHAIN_APPROX_NONE); paths=[]
for c in cs:
    if cv2.contourArea(c)<260: continue
    p=c[:,0,:].astype(np.float32); 
    p=np.stack([ndi.gaussian_filter1d(p[:,i],5.5,mode='wrap') for i in (0,1)],1)
    q=p[::5]
    paths.append('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in q)+'Z')
d=''.join(paths); print('outlines',len(paths),len(d))
open(pub+'/rift-lines.svg','w',newline='\n').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}"><path d="{d}" fill="none" stroke="#000" stroke-width="1.15" stroke-linejoin="round"/></svg>\n')
# ---- walking routes: cheapest path that keeps off the walls ----
S=4; n=N//S
clear=cv2.resize(ndi.distance_transform_edt(solid).astype(np.float32),(n,n),interpolation=cv2.INTER_AREA)/S
cost=np.where(clear>.9,1+7/np.maximum(clear,.5),400.)
def P(gx_,gy_): return (gx_/14870*N,(1-gy_/14980)*N)
pts=dict(red=P(7770,4020),krugs=P(8390,2640),raptors=P(6950,5420),wolves=P(3800,6480),blue=P(3850,7980),gromp=P(2130,8430),top=P(4400,9600),bot=P(10500,5170))
def astar(s,t):
    s=(int(s[1]/S),int(s[0]/S));t=(int(t[1]/S),int(t[0]/S)); D={s:0};prev_={};pq=[(0,s)];done=set()
    while pq:
        _,u=heapq.heappop(pq)
        if u in done: continue
        done.add(u)
        if u==t: break
        for dy in(-1,0,1):
            for dx in(-1,0,1):
                v=(u[0]+dy,u[1]+dx)
                if v==u or not(0<=v[0]<n and 0<=v[1]<n): continue
                nd=D[u]+cost[v]*np.hypot(dy,dx)
                if nd<D.get(v,1e18): D[v]=nd;prev_[v]=u;heapq.heappush(pq,(nd+np.hypot(v[0]-t[0],v[1]-t[1])*1.0,v))
    path=[t]
    while path[-1]!=s: path.append(prev_[path[-1]])
    p=np.array([(x*S+S/2,y*S+S/2) for y,x in path[::-1]],np.float32)
    return p
R=dict(red=['red','krugs','raptors','wolves','gromp','blue','top'],blue=['blue','gromp','wolves','raptors','red','krugs','bot'])
legs={}; vis=out[:,:,::-1].copy()
for k,o in R.items():
    L=[]
    for u,v in zip(o,o[1:]):
        p=astar(pts[u],pts[v]); e0,e1=p[0].copy(),p[-1].copy()
        p=np.stack([ndi.gaussian_filter1d(p[:,i],3.2,mode='nearest') for i in(0,1)],1); p[0]=pts[u];p[-1]=pts[v]
        hit=sum(not solid[int(y),int(x)] for x,y in p[3:-3])
        q=cv2.approxPolyDP(p.reshape(-1,1,2).astype(np.float32),.8,False)[:,0,:]
        L.append([[round(float(x)),round(float(y))] for x,y in q]); print(k,u,'->',v,len(q),'pts, in wall:',hit)
        cv2.polylines(vis,[q.astype(np.int32)],False,(190,250,225) if k=='red' else (255,190,90),4,cv2.LINE_AA)
    legs[k]=L
for nme,(x,y) in pts.items(): cv2.circle(vis,(int(x),int(y)),9,(255,255,255),2,cv2.LINE_AA)
cv2.imwrite(prev,vis)
json.dump({'camps':{k:[round(v[0]),round(v[1])] for k,v in pts.items()},'legs':legs},open(lib,'w'),separators=(',',':'))
