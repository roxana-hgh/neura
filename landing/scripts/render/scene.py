"""Neura's titanium renders (Mitsuba 3): loose threads that gather into one folded N.
usage: scene.py <shot> <out> [scale] [spp] [lights]  -> <out>-<light>.png (RGBA)"""
import sys, math, time, os
import numpy as np, mitsuba as mi
from PIL import Image
mi.set_variant("scalar_rgb")
from mitsuba import ScalarTransform4f as T
shot,out=sys.argv[1],sys.argv[2]
os.makedirs(os.path.dirname(out) or ".",exist_ok=True)
scale=float(sys.argv[3]) if len(sys.argv)>3 else .3
spp=int(sys.argv[4]) if len(sys.argv)>4 else 32
want=sys.argv[5] if len(sys.argv)>5 else "ab"
W,R,A,B=3.15,.66,1.3,-1.3

def respace(p,step):
    p=np.array(p); seg=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
    s=np.arange(0,seg[-1],step); p=np.c_[np.interp(s,seg,p[:,0]),np.interp(s,seg,p[:,1])]
    k=np.hanning(27)[1:-1]; k/=k.sum()
    for a in range(2): p[:,a]=np.convolve(np.pad(p[:,a],12,mode="reflect",reflect_type="odd"),k,"valid")
    return s,p
def arc(c,r,a0,a1,st): return [(c[0]+r*math.cos(t),c[1]+r*math.sin(t)) for t in np.arange(a0,a1,math.copysign(st/r,a1-a0))]
def n_path(lead=9.,lr=1.15,tail=.55,step=.02,foot=.55):
    f=B-foot; pts=[]
    if lead:
        pts+=[(x,f-lr) for x in np.arange(-lead,-lr,step)]+arc((-lr,f),lr,-math.pi/2,0,step)
    pts+=[(0,y) for y in np.arange(f,A,step)]
    c1,c2=np.array([R,A]),np.array([W-R,B]); d=c2-c1
    th=math.atan2(d[1],d[0])+math.acos(2*R/np.hypot(*d))
    pts+=arc(c1,R,math.pi,th,step)
    v=R*np.array([math.cos(th),math.sin(th)]); p1,p2=c1+v,c2-v
    n=int(np.hypot(*(p2-p1))/step); pts+=[tuple(p1+(p2-p1)*k/n) for k in range(n)]
    pts+=arc(c2,R,th+math.pi,2*math.pi,step)
    pts+=[(W,y) for y in np.arange(B,A+tail,step)]
    return respace(pts,step)
def smooth(x,a,b):
    t=np.clip((x-a)/(b-a),0,1); return t*t*t*(t*(6*t-15)+10)

def ribbon(sp,n,half,thick,solve,chaos=1.,seed=4,cap=True,thin=.55,spread=1.3,groove=.0,bow=.17,cap0=False):
    """n strands gathering into one band over arc length `solve`; loose=1 is a tangle, 0 a solid band."""
    rng=np.random.default_rng(seed); s,p=sp
    t=np.gradient(p,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; N=np.c_[-t[:,1],t[:,0]]
    if solve is None: L=np.full(len(s),chaos); 
    else: L=(1-smooth(s,*solve))*chaos
    l1=np.clip(L,0,1); K=15; M=2*K
    g=np.linspace(-1,1,K); box=np.r_[np.c_[g,np.ones(K)],np.c_[g[::-1],-np.ones(K)]]
    ga=np.arccos(np.clip(g,-1,1)); circ=np.r_[np.c_[np.cos(ga*.94+.03*math.pi),np.sin(ga*.94+.03*math.pi)],np.c_[-np.cos(ga*.94+.03*math.pi),-np.sin(ga*.94+.03*math.pi)]]
    V,F,UV=[],[],[]; base=0
    for i in range(n):
        u=(i+.5)/n*2-1; ph=rng.uniform(0,2*math.pi,6); am=rng.uniform(.5,1,6)
        a1=am[0]*np.sin(s*.55+ph[0])+.5*am[1]*np.sin(s*1.05+ph[1]); a2=am[2]*np.sin(s*.48+ph[2])+.5*am[3]*np.sin(s*.9+ph[3])
        z=u*half*(1+spread*L)+a2*.8*L; h=a1*.62*L
        tw=L*am[4]*1.6*np.sin(s*.6+ph[4])
        w=half/n*((1-l1)*(1-groove)+l1*thin); th=thick*(1-.6*l1)
        e=np.ones(len(s),bool)
        m=int(e.sum()); endw=np.clip((s-(s[-1]-half*1.6))/(half*.5),0,1) if cap else 0*s
        if cap0: endw=np.maximum(endw,np.clip((half*1.4-s)/(half*.5),0,1))
        w=w*(1+.10*endw); ex=(.10+.90*l1-.07*endw)[:m,None]
        ca,sa=np.cos(tw[:m,None]),np.sin(tw[:m,None])
        a=(box[None,:,0]*(1-ex)+circ[None,:,0]*ex)*w[:m,None]; b=(box[None,:,1]*(1-ex)+circ[None,:,1]*ex)*th[:m,None]
        zz=z[:m,None]+a*ca-b*sa; nn=h[:m,None]+a*sa+b*ca+bow*(1-l1[:m,None])*((zz/half)**2-.33)
        X=p[:m,0,None]+N[:m,0,None]*nn; Y=p[:m,1,None]+N[:m,1,None]*nn
        if cap:
            top=p[-1,1]-half*.85*(1-np.sqrt(1-.993*np.clip(zz/half,-1,1)**2))
            y0=p[-1,1]-half*1.5; Y=np.where((Y>y0)&(s[:m,None]>s[-1]-half*2),y0+(Y-y0)*(top-y0)/(p[-1,1]-y0),Y)
        if cap0:
            bot=p[0,1]+half*.85*(1-np.sqrt(1-.993*np.clip(zz/half,-1,1)**2)); y0=p[0,1]+half*1.3
            Y=np.where((Y<y0)&(s[:m,None]<half*2),y0+(Y-y0)*(bot-y0)/(p[0,1]-y0),Y)
        V.append(np.stack([X,Y,-zz],-1).reshape(-1,3)); UV.append(np.stack([np.broadcast_to(s[:m,None],zz.shape),zz],-1).reshape(-1,2))
        k,j=np.meshgrid(np.arange(m-1),np.arange(M),indexing="ij"); j2=(j+1)%M
        q=base+np.stack([k*M+j,k*M+j2,k*M+M+j2,k*M+M+j],-1).reshape(-1,4)
        F+=[q[:,[0,1,2]],q[:,[0,2,3]]]
        # end caps get their own vertices, so their shading doesn't bleed into the sides
        ring=V[-1]; uvr=UV[-1]; c=np.arange(K-1)
        V+=[ring[:M],ring[-M:]]; UV+=[uvr[:M],uvr[-M:]]
        for st,fl in ((base+m*M,0),(base+m*M+M,1)):
            q=np.stack([c,c+1,M-2-c,M-1-c],-1)+st; f=np.r_[q[:,[0,1,2]],q[:,[0,2,3]]]; F.append(f if fl else f[:,::-1])
        base+=2*M
        base+=m*M
    return np.concatenate(V),np.concatenate(F),np.concatenate(UV)
def mesh(name,g,bsdf):
    V,F,UV=g
    pr=mi.Properties(); pr["bsdf"]=bsdf
    m=mi.Mesh(name,len(V),len(F),has_vertex_normals=True,has_vertex_texcoords=True,props=pr)
    P=mi.traverse(m); P["vertex_positions"]=V.astype(np.float32).ravel(); P["faces"]=F.astype(np.uint32).ravel(); P["vertex_texcoords"]=UV.astype(np.float32).ravel()
    # smooth normals within ~40 degrees would need splits; area-weighted is fine for these rounded profiles
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); vn=np.zeros_like(V)
    for c in range(3): np.add.at(vn,F[:,c],fn)
    vn/=np.linalg.norm(vn,axis=1)[:,None]+1e-12; P["vertex_normals"]=vn.astype(np.float32).ravel(); P.update(); return m
def brushed():
    rng=np.random.default_rng(1); a=rng.normal(size=(1024,1)).astype(np.float32)
    a=np.repeat(a,512,1)+.7*np.repeat(rng.normal(size=(1024,16)).astype(np.float32),32,1)
    return a/a.std()
def titanium(r=.12):
    # stretched noise in the across-strip roughness reads as brushing
    n=brushed(); tex=lambda m,s:{"type":"bitmap","bitmap":mi.Bitmap(np.clip(m+s*n,.05,.8)[...,None].astype(np.float32)),"raw":True,"to_uv":T().scale([.12,.45,1])}
    return mi.load_dict({"type":"twosided","b":{"type":"roughconductor","material":"none","distribution":"ggx","alpha_u":tex(r*.6,.004),"alpha_v":tex(r*1.2,.018),
        "specular_reflectance":{"type":"rgb","value":[.62,.62,.605]}}})
def env(boxes,amb=.006):
    """Studio as an environment map: soft gaussian-edged strip boxes. box=(azimuth,elevation,half-width,half-height,power,tilt), degrees; azimuth 0 faces the camera side (+z), 90 is right."""
    H,Wd=512,1024; el=(90-(np.arange(H)+.5)/H*180)[:,None]; az=((np.arange(Wd)+.5)/Wd*360-180)[None]
    im=np.full((H,Wd),amb)
    for a0,e0,w,h,pw,tl in boxes:
        dx=(az-a0+180)%360-180; dx=dx*np.cos(np.radians(e0)); dy=el-e0; c,q=math.cos(math.radians(tl)),math.sin(math.radians(tl))
        x,y=dx*c+dy*q,-dx*q+dy*c
        im=im+pw*np.exp(-np.abs(x/w)**2.6)*np.exp(-np.abs(y/h)**2.6)
    # match Mitsuba's envmap orientation
    im=np.roll(im,Wd//2,1)[:,::-1]
    rgb=np.stack([im,im,im*.985],-1).astype(np.float32)
    return {"type":"envmap","bitmap":mi.Bitmap(rgb),"scale":1.0}
LIGHTS={"a":[(-74,30,8,38,13,16),(152,48,30,6,9,0),(82,8,3,50,14,-6),(-128,12,5,40,5,8),(-15,-62,45,6,2.2,0),(12,62,40,5,3,0)],
        "b":[(40,22,7,40,10,-14),(-165,52,34,6,8,0),(-92,5,3,50,12,8),(112,-4,6,40,6,0),(-38,48,6,26,5,22),(20,-62,50,6,2.5,0)]}
def cam(o,t,fov,size):
    return {"type":"perspective","fov":fov,"fov_axis":"x","to_world":T().look_at(origin=list(o),target=list(t),up=[0,1,0]),"near_clip":.1,"far_clip":100.,
     "sampler":{"type":"independent","sample_count":spp},"film":{"type":"hdrfilm","width":int(size[0]*scale),"height":int(size[1]*scale),"pixel_format":"rgba","rfilter":{"type":"gaussian"}}}
mat=titanium()
if shot=="hero":
    g=ribbon(n_path(lead=11),30,1.0,.05,(4.2,12.2)); c=cam((-4.3,2.7,13.4),(-1.55,-.38,0),41,(2560,1440))
elif shot=="hero-m":
    g=ribbon(n_path(lead=9),30,1.0,.05,(3,10.4)); c=cam((-4.4,2.8,13),(1.0,-.8,0),27,(1200,1300))
elif shot=="core":
    g=ribbon(n_path(lead=0,foot=.55),30,.95,.06,(-2,-1),cap0=True); c=cam((-3.9,2.2,9.2),(1.32,.02,0),27,(1100,1100))
elif shot=="cta":
    x=np.arange(-9,9,.02); sp=respace(np.c_[x,.55*np.sin(x*.42+.4)],.02)
    g=ribbon(sp,30,1.5,.06,(-2,-1),cap=False); c=cam((-1.5,2.9,8.8),(0,.35,0),56,(2560,1100))
m=mesh("m",g,mat)
def tone(x):
    x=np.maximum(x,0)*EXP; x=x**1.12; y=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14)  # ACES-like
    y=np.clip(y,0,1); return np.where(y<=.0031308,12.92*y,1.055*y**(1/2.4)-.055)
for key in want:
    EXP={'a':.95,'b':.5}[key]
    t=time.time(); d={"type":"scene","integrator":{"type":"path","max_depth":6,"hide_emitters":True},"sensor":c,"m":m,"env":env(LIGHTS[key])}
    im=np.array(mi.render(mi.load_dict(d))); np.save(f"{out}-{key}.npy",im.astype(np.float32))
    al=np.clip(im[...,3:],0,1); rgb=tone(im[...,:3]/np.maximum(al,1e-3))
    Image.fromarray((np.concatenate([rgb,al],-1)*255+.5).astype(np.uint8),"RGBA").save(f"{out}-{key}.png")
    print("RENDERED",shot,key,round(time.time()-t,1),flush=True)
