import bpy as b, math,random,json
from mathutils import Vector
from math import sin,cos,pi
b.ops.wm.read_factory_settings(use_empty=True)
random.seed(77)
assets={}
def new(name):
 global obj
 obj=assets[name]={'p':[],'n':[],'i':[],'tips':[],'kind':[]}
def mesh(v,f,kind=0):
 d=b.data.meshes.new('sculpt')
 d.from_pydata(v,[],f)
 d.update();d.calc_loop_triangles()
 o=b.data.objects.new('part',d);b.context.collection.objects.link(o)
 for t in d.loop_triangles:obj['i'].extend([len(obj['kind'])+k for k in t.vertices])
 for pt in d.vertices:
  obj['p'].extend(round(x,4) for x in pt.co)
  obj['n'].extend(round(x,3) for x in pt.normal)
  obj['kind'].append(kind)
def tube(p,q,r,t,k=8,kind=0):
 d=(q-p).normalized();a=d.orthogonal().normalized();c=d.cross(a)
 v=[h+(a*cos(i*2*pi/k)+c*sin(i*2*pi/k))*w*(1+.09*sin(i*4)) for h,w in [(p,r),(q,t)] for i in range(k)]
 mesh(v,[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)],kind)
def grow(o,d,r,L,count):
 p=Vector(o);prev=r
 for i in range(4):
  d=(d+Vector([random.uniform(-.17,.17),random.uniform(-.17,.17),.025])).normalized()
  q=p+d*L*.25;cur=prev*(.84 if count else .72)
  tube(p-d*.05,q,prev,cur,9 if count>=2 else 4)
  if i>=1 and count:
   a=random.random()*6.28+i*2.39
   off=Vector((cos(a),sin(a),random.uniform(-.25,.78)))
   grow(q,(d*.68+off).normalized(),cur*.77,L*random.uniform(.57,.82),count-1)
  elif count==0 and i in [1,3]:obj['tips'].append([round(x,3) for x in q])
  p=q;prev=cur
for i in range(2):
 new('tree'+str(i));grow((0,0,-.22),Vector((0,0,1)),.335,3.8,4)
new('lamp')
def vessel(rings,n,kind):
 mesh([(r*cos(i*pi*2/n),r*sin(i*pi*2/n),h) for h,r in rings for i in range(n)],[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(rings)-1) for i in range(n)],kind)
vessel([(-.35,.002),(-.28,.051),(-.26,.036),(-.21,.153),(-.18,.16),(-.17,.13)],12,1)
vessel([(-.18,.13),(.02,.17),(.14,.125)],12,2)
vessel([(.13,.135),(.15,.16),(.18,.167),(.2,.14),(.31,.041),(.34,.056),(.4,.01)],12,1)
for i in range(12):
 a=i*pi/6
 def pt(r,h):return Vector((r*cos(a),r*sin(a),h))
 tube(pt(.14,-.19),pt(.177,.02),.01,.012,4,1);tube(pt(.177,.02),pt(.13,.15),.012,.01,4,1)
vessel([(.0,.176),(.024,.176)],12,1)
new('urn')
vessel([(-.05,.14),(.04,.23),(.26,.39),(.49,.43),(.63,.37),(.68,.27),(.72,.285),(.76,.268),(.76,.223),(.69,.219),(.58,.28),(.54,.002)],16,3)
vessel([(.44,.436),(.48,.436),(.51,.428)],16,1)
new('wire');tube(Vector((0,0,0)),Vector((0,0,1)),.012,.012,5)
json.dump(assets,open('dist/story/grove.json','w'),separators=(',',':'))
# Optional studio file. Run from the project root using blender -b -P design/grove.py -- Grove.blend
import sys,os
if '--' in sys.argv:
 out=sys.argv[sys.argv.index('--')+1]
 b.ops.wm.read_factory_settings(use_empty=True)
 mats=[]
 for name,c in [('Bark',(.18,.085,.044)),('Hammered brass',(.62,.27,.055)),('Lantern glass',(1,.64,.19)),('Fired clay',(.58,.16,.07))]:
  m=b.data.materials.new(name);m.diffuse_color=(*c,1)
  if len(mats)==1:m.metallic=.8
  mats.append(m)
 for j,(name,model) in enumerate(assets.items()):
  d=b.data.meshes.new(name)
  p=model['p'];ix=model['i']
  d.from_pydata(list(zip(*[iter(p)]*3)),[],list(zip(*[iter(ix)]*3)))
  for m in mats:d.materials.append(m)
  for f in d.polygons:
   f.material_index=model['kind'][f.vertices[0]]
   f.use_smooth=True
  d.update();o=b.data.objects.new(name,d);b.context.collection.objects.link(o)
  o.location=[(-4,0,0),(4,0,0),(0,-3,2),(0,-3,0),(0,-3,2.38)][j]
  if model['tips']:
   o['leaf_anchors']=json.dumps(model['tips'])
 for area in b.context.screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.region_3d.view_distance=16
   area.spaces.active.region_3d.view_location=(0,0,3)
   area.spaces.active.shading.color_type='MATERIAL'
 b.ops.wm.save_as_mainfile(filepath=os.path.abspath(out),compress=True)
