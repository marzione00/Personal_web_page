"""Rebuild the parametric Möbius poster and its projected, depth-tested boundary."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
width, height, samples, strips, supersample = 900, 520, 96, 12, 2
u, v = np.meshgrid(np.linspace(0, 2*np.pi, samples+1), np.linspace(-.75, .75, strips+1), indexing='ij')
half = u / 2 + 1.56
radius = 1.79 + v*np.cos(half)
xyz = np.stack((radius*np.cos(u), radius*np.sin(u), v*np.sin(half)), axis=2)
azimuth, elevation, tilt = np.deg2rad([-65, 25, -14])
camera = 8*np.array([np.cos(elevation)*np.cos(azimuth), np.cos(elevation)*np.sin(azimuth), np.sin(elevation)])
forward = -camera/np.linalg.norm(camera)
right = np.cross(forward,[0,0,1.]); right /= np.linalg.norm(right)
down = np.cross(forward,right)
depth = (xyz-camera)@forward
x, y = (xyz-camera)@right/depth, (xyz-camera)@down/depth
screen = np.stack([x*np.cos(tilt)-y*np.sin(tilt),x*np.sin(tilt)+y*np.cos(tilt)],axis=2)
lo, hi = screen.min(axis=(0,1)), screen.max(axis=(0,1))
screen = (screen-(hi+lo)/2)*min((width-18)/(hi-lo)[0],(height-18)/(hi-lo)[1])+[width/2,height/2]
normal = np.cross(np.gradient(xyz,axis=0), np.gradient(xyz,axis=1))
normal /= np.linalg.norm(normal,axis=2)[:,:,None]
lamp=np.array([-.31,.23,.92]); lamp/=np.linalg.norm(lamp)
brightness=.24+.39*(depth.max()-depth)/np.ptp(depth)+.24*np.abs(normal@lamp)
canvas=Image.new('RGBA',(width*supersample,height*supersample),(0,0,0,0))
ink=ImageDraw.Draw(canvas)
# A separate visibility buffer tracks which boundary segments survive polygon occlusion.
buffer=Image.new('I',canvas.size,0)
ids=ImageDraw.Draw(buffer)
ring=np.concatenate([screen[:-1,0],screen[:,strips]],axis=0)
indices=sorted(np.ndindex(samples,strips),key=lambda q:depth[q[0]:q[0]+2,q[1]:q[1]+2].mean(),reverse=True)
for i,j in indices:
    verts=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]
    poly=[tuple(np.rint(screen[q]*supersample).astype(int)) for q in verts]
    b=brightness[i,j]
    ink.polygon(poly,fill=(8,21,15,254))
    ids.polygon(poly,fill=0)
    for k in range(4):
        pts=[poly[k],poly[(k+1)%4]]
        edge=k==0 and j==0 or k==2 and j==strips-1
        strength=b*(1.22 if edge else .98 if k%2==0 else .83)
        colour=tuple(int(a+strength*c) for a,c in zip((5,16,13),(156,202,165)))+(255,)
        ink.line(pts,fill=colour,width=round((1.85 if edge else 1.07)*supersample))
        if edge:ids.line(pts,fill=1+i+(samples if j else 0),width=4*supersample)
canvas.resize((width,height),Image.Resampling.LANCZOS).save(root/'public/media/images/mobius-home.webp',lossless=True,method=6)
# Each sample's physical index runs continuously along the first then the opposite edge.
# u=2π reverses v, so the two passes form one closed boundary.
ring=np.rint(ring).astype(int)
lengths=np.linalg.norm(np.diff(ring,axis=0),axis=1)
pixels=np.asarray(buffer)
seen=[]
for idx,(a,b) in enumerate(zip(ring,ring[1:])):
    mid=np.rint((a+b)*supersample/2).astype(int)
    tile=pixels[max(mid[1]-3,0):mid[1]+4,max(mid[0]-3,0):mid[0]+4]
    seen.append(bool(np.any(tile==idx+1)))
# Rotate the start into a visible run so the SVG dash sequence begins with paint.
start=next(i for i,s in enumerate(seen) if s and not seen[i-1])
points=np.roll(ring[:-1],-start,axis=0)
runs=[]
for on,dist in zip(np.roll(seen,-start),np.roll(lengths,-start)):
    if not runs or runs[-1][0]!=on:runs.append([on,0.])
    runs[-1][1]+=dist
path='M'+' '.join(f'{x},{y}' for x,y in points)+'Z'
visible=' '.join(f'{100*d/lengths.sum():.4f}' for _,d in runs)
rules=f'/* Generated with the poster by scripts/render-home-ribbon.py. */\n#mobius-edge{{d:path("{path}")}}\n.mobius-visible{{stroke-dasharray:{visible}}}\n'
(root/'src/home-ribbon.css').write_text(rules)
