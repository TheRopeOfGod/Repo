"""Rebuild the four Kufa wells' shared mesh. Run from the project root with Blender 4.3."""
import bpy, bmesh, math, random, json, os, sys
from math import sin, cos, pi
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(446)
rng=random.uniform
data=dict(p=[],n=[],a=[],i=[])
mats=[]
for name,rgb in [('Limestone',(.53,.38,.21)),('Mortar',(.15,.096,.06)),('Date wood',(.16,.065,.022)),('Forged iron',(.09,.07,.045)),('Hemp',(.46,.29,.12)),('Water',(.04,.19,.23)),('Lamp',(.96,.41,.035)),('Bronze',(.51,.28,.05))]:
 mat=bpy.data.materials.new(name);mat.diffuse_color=(*rgb,1);mats.append(mat)
def part(name,p,f,mat,bevel=0,shade=1):
 me=bpy.data.meshes.new(name)
 me.from_pydata(p,[],f)
 bm=bmesh.new();bm.from_mesh(me)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 if bevel:
  bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.4],offset=bevel,segments=1,clamp_overlap=True,affect='EDGES')
 assert all(e.is_manifold for e in bm.edges),name
 if bm.calc_volume(signed=True)<0:bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
 bm.to_mesh(me);bm.free();me.update();me.calc_loop_triangles()
 obj=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(obj)
 me.materials.append(mats[mat]);index={}
 for t in me.loop_triangles:
  norm=tuple(round(x,4) for x in t.normal)
  for v in t.vertices:
   if (v,norm) not in index:
    index[v,norm]=len(data['p'])//3
    data['p'].extend(round(x,5) for x in me.vertices[v].co)
    data['n'].extend(norm);data['a'].extend((mat,round(shade,3)))
   data['i'].append(index[v,norm])
def wedge(r,R,start,end,z,h,mat,shade,bevel=0,steps=3):
 p=[];f=[]
 for j in range(steps+1):
  a=start+j*(end-start)/steps
  for s,b in ((r,z),(R,z),(R,h),(r,h)):p.append((cos(a)*s,sin(a)*s,b))
  if j:
   for q in range(4):
    v=(j-1)*4;w=(q+1)%4;f.append((v+q,v+w,v+w+4,v+q+4))
 f.extend([(0,3,2,1),tuple(range(steps*4,steps*4+4))])
 part('Coping' if z>.55 else 'Masonry',p,f,mat,bevel,shade)
def tube(name,start,end,r,kind,sides=12,r2=None,bevel=0,shade=1):
 a=Vector(start);b=Vector(end);d=(b-a).normalized();u=d.orthogonal().normalized();v=d.cross(u)
 p=[o+t*(cos(i*2*pi/sides)*u+sin(i*2*pi/sides)*v) for t,o in [(r,a),(r if r2 is None else r2,b)] for i in range(sides)]
 f=[(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)]
 f.extend([tuple(reversed(range(sides))),tuple(range(sides,2*sides))])
 part(name,p,f,kind,bevel,shade)
def up(x,y,z,h,r,mat,n=12,r2=None,b=0):tube('Upright',(x,y,z),(x,y,h),r,mat,n,r2,b)
# Staggered courses of individual blocks. A continuous mortar core seals the joints.
for i in range(4):wedge(.646,.916,i*pi/2,(i+1)*pi/2,-.12,.748,1,.95,0,10)
for j,(z,h,count,R,r) in enumerate([(-.10,.172,14,1.005,.602),(.174,.392,16,.985,.613),(.395,.607,15,.97,.611),(.61,.79,16,1.039,.572)]):
 for k in range(count):
  a=(k+.5*(j%2)+.18*j)*2*pi/count
  wedge(r+rng(-.009,.008),R+rng(-.01,.012),a+.002,a+2*pi/count-.002,z,h+rng(-.003,.003),0,rng(.69,1.12),.016 if j==3 else .011)
up(0,0,.065,.118,.661,5,64)
for s in [-1,1]:
 x=.843*s
 up(x,0,.715,2.227,.112,2,9,.096,.009)
 for h in [.806,1.02,1.89,2.105]:up(x,0,h,h+.044,.118 if h<1.6 else .109,3,12,None,.003)
 for i in range(5):up(x,0,.87+i*.026,.894+i*.026,.116,4,12,None,.004)
 tube('Bearing',(x-.13,0,2.025),(x+.13,0,2.025),.092,3,16,None,.006)
tube('Axle',(-1.123,0,2.025),(1.107,0,2.025),.064,2,14,None,.006)
tube('Winch',(-.32,0,2.025),(.32,0,2.025),.121,2,18)
for s in [-1,1]:
 x=.30*s
 tube('Flange',(x-.026,0,2.025),(x+.026,0,2.025),.17,3,18,None,.008)
for j in range(18):
 x=-.267+j*.029
 tube('Winding',(x,0,2.025),(x+.028,0,2.025),.145+rng(-.002,.003),4,18,None,.005,rng(.75,1.09))
tube('Hemp',(.099,-.139,2.029),(.1,-.13,.934),.015,4,8)
tube('Crank',(1.061,0,2.025),(1.061,.119,1.745),.037,3,8)
tube('Handle',(1.042,.119,1.745),(1.267,.119,1.745),.044,2,10,None,.007)
# Hook and pierced lantern beside the spindle
x,y=-.84,-.362
tube('Hook',(x,0,1.88),(x,y,1.88),.026,3,8)
up(x,y,1.687,1.90,.011,7,6)
up(x,y,1.314,1.39,.057,7,10,.137)
up(x,y,1.39,1.593,.121,6,10,.111)
up(x,y,1.587,1.71,.15,7,10,.034)
for h in [1.38,1.57]:up(x,y,h,h+.026,.137,3,10)
for i in range(10):up(x+.12*cos(i*pi/5),y+.12*sin(i*pi/5),1.38,1.62,.009,3,5)
with open('dist/story/well.json','w') as f:json.dump(data,f,separators=(',',':'))
print('Well mesh',len(data['p'])//3,len(data['i'])//3)
if '--' in sys.argv:bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(sys.argv[sys.argv.index('--')+1]),compress=True)
