"""Every shot at full size, saved as WebP in two widths. usage: final.py <output folder>"""
import subprocess,sys
from PIL import Image
OUT=sys.argv[1]
jobs=[("hero",2560,1440,"ab",112),("hero-m",1200,800,"ab",128),("core",1100,640,"a",144),("cta",2560,1280,"a",96)]
for shot,w,sm,ls,spp in jobs:
    subprocess.run([sys.executable,"scene.py",shot,"out/"+shot,"1",str(spp),ls])
    for l in ls:
        im=Image.open(f"out/{shot}-{l}.png")
        name=shot+("-"+l if len(ls)>1 else "")
        for x in (w,sm): im.resize((x,round(im.height*x/im.width)),Image.LANCZOS).save(f"{OUT}/{name}-{x}.webp",quality=80 if x==w else 82,alpha_quality=90,method=6)
        print("SAVED",name,flush=True)
