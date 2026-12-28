import {THREE as T,COMMON,ground,V3} from './core.js'
const vs=`in vec3 position,normal;in vec2 uv;
uniform vec3 origin;uniform mat4 uM;
out vec3 localP,p,n;out vec2 tag;
void main(){
 localP=position;p=position+origin;n=normal;tag=uv;
 gl_Position=uM*vec4(p,1.);
}`
const fs=COMMON+`uniform highp sampler2DArray tMC;
in vec3 localP,p,n;in vec2 tag;
out vec4 o;
void main(){
 vec3 N=normalize(n),V=normalize(uCam-p);
 float h=localP.z,r=length(localP.xy),rough=.82,metal=0.,ao=.88;
 float s=sunShadow(p,N,gl_FragCoord.xy);
 int k=int(tag.x+.5);
 vec3 c;
 if(k==5){
  vec2 q=localP.xy-vec2(.1,-.13);
  float a=length(q),rip=sin(43.*a-uTime*3.)*exp(-2.2*a);
  vec2 w=vec2(n3(vec3(p.xy*8.,uTime*.22)),n3(vec3(p.yx*12.,uTime*.32)))-.5;
  N=normalize(vec3(w*.31+q*vec2(.23*rip),1.));
  vec3 R=reflect(-V,N);
  vec3 sky=skyBase(vec3(R.xy,abs(R.z)));
  vec3 water=vec3(.012,.062,.059)*(.13+.29*skyLight(N))+.067*sky+.006*lampE(p,N)*vec3(.35,.68,.88);
  for(int i=0;i<8;i++){
   vec3 d=uLp[i].xyz-p;
   if(uLp[i].w>0.)water+=uLc[i]*.047*pow(max(0.,dot(normalize(d),R)),155.)/(1.+dot(d,d));
  }
  o=vec4(ok(fog(water*(1.-.84*smoothstep(.35,.635,r)),p)),1.);return;
 }
 if(k==6){
  o=vec4(fog(vec3(6.,1.83,.26)*(.76+.08*sin(4.*uTime)+.18*n3(p*35.)),p),1.);return;
 }
 float fine=n3(p*97.),grain=n3(p*24.),stain=n3(p*4.2);
 if(k<2){
  vec3 w=pow(abs(N),vec3(5.));w/=max(.001,w.x+w.y+w.z);
  vec3 tx=w.x*texture(tMC,vec3(p.yz*.82,3.)).rgb+w.y*texture(tMC,vec3(p.xz*.82,3.)).rgb+w.z*texture(tMC,vec3(p.xy*.82,3.)).rgb;
  c=mix(vec3(.44,.306,.179),tx,.55)*tag.y*(.50+.33*grain+.52*stain+.24*fine);
  if(k==1)c*=.34;
  ao*=mix(.32,1.,smoothstep(.06,.68,h))*mix(.56,1.,smoothstep(.60,.82,r)+max(N.z,0.)*(1.-smoothstep(.60,.82,r)));
  c*=mix(.45,1.,smoothstep(.11,.35,h+.10*stain));
  N=bumpN(p,N,.0028*fine+.005*grain+.007*stain,1.);
 }else if(k==2){
  vec2 u=(h>1.91&&abs(localP.x)<.72)?vec2(p.y+p.z,p.x):vec2(p.x+p.y,p.z);
  c=texture(tMC,vec3(u*vec2(2.4,.74),10.)).rgb*vec3(1.02,.83,.66)+vec3(.028,.012,.006);
  N=bumpN(p,N,.002*grain+.001*fine,1.);
 }else if(k==4){
  float twist=sin(h*235.+atan(localP.y+.13,localP.x-.1)*3.);
  c=vec3(.43,.268,.122)*tag.y*(.58+.58*fine+.14*twist);
 }else{
  c=(k==7?vec3(.58,.29,.066):vec3(.096,.079,.062))*(.48+grain+.2*fine);
  rough=.33+.18*stain;metal=.79;
 }
 o=vec4(ok(fog(lit(p,N,c,rough,.04,0.,metal,ao,s),p)),1.);
}`
export function installWells(S,K,m){
 const g=new T.BufferGeometry()
 for(const [name,arr,size] of [['position',m.p,3],['normal',m.n,3],['uv',m.a,2]]){
  g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 }
 g.setIndex(m.i)
 for(const [x,y] of K.spot.well){
  const z=ground(x,y),origin={value:V3(x,y,z)}
  const body=S.mesh(g,S.mat(vs,fs,{origin,uM:S.U.uVP,tMC:K.X.tMC}))
  const shadow=S.mesh(g,S.mat(vs,'out vec4 o;void main(){o=vec4(1.);}',{origin,uM:K.bm},{side:T.DoubleSide}),S.sh1)
  K.ch.push({box:new T.Box3(V3(x-1.3,y-1.1,z-.15),V3(x+1.3,y+1.1,z+2.3)),M:[[body,shadow]]})
  K.addLight([x-.84,y-.39,z+1.5],5.9,2,1).well=true
 }
}
