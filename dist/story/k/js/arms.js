// Swords, spears, shields and torches: one draw call for each kind, set in the hand that holds it.
import{THREE,V3,BA,COMMON}from'./core.js';
const PI=Math.PI,TAU=PI*2;
class G{constructor(){this.p=[];this.n=[];this.c=[];this.f=[];}
  grid(R,id,cl=1){// R: rows of points
    const b=this.p.length/3,m=R[0].length;for(let i=0;i<R.length;i++)for(let j=0;j<m;j++){const a=R[Math.max(i-1,0)][j],d=R[Math.min(i+1,R.length-1)][j],e=R[i][cl?(j-1+m)%m:Math.max(j-1,0)],g=R[i][cl?(j+1)%m:Math.min(j+1,m-1)],u=[d[0]-a[0],d[1]-a[1],d[2]-a[2]],v=[g[0]-e[0],g[1]-e[1],g[2]-e[2]];let n=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]];const l=Math.hypot(...n)||1;this.p.push(...R[i][j]);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.c.push(id,i/(R.length-1),j/m);}
    for(let i=0;i<R.length-1;i++)for(let j=0;j<(cl?m:m-1);j++){const k=(j+1)%m;this.f.push(b+i*m+j,b+i*m+k,b+(i+1)*m+k,b+i*m+j,b+(i+1)*m+k,b+(i+1)*m+j);}return this;}
  lathe(pr,n,id,o=[0,0,0]){return this.grid(pr.map(([r,z])=>[...Array(n)].map((_,j)=>[o[0]+r*Math.cos(j/n*TAU),o[1]+r*Math.sin(j/n*TAU),o[2]+z])),id);}
  // hard-edged faces keep the blade crisp
  facet(P,F,id){for(const q of F){const a=P[q[0]],b=P[q[1]],c=P[q[2]],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,s=this.p.length/3;for(const k of q){this.p.push(...P[k]);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.c.push(id,P[k][2],0);}this.f.push(s,s+1,s+2);if(q.length>3)this.f.push(s,s+2,s+3);}return this;}
  geo(){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',BA(new Float32Array(this.p),3));g.setAttribute('nor',BA(new Float32Array(this.n),3));g.setAttribute('c',BA(new Float32Array(this.c),3));g.setIndex(this.f);return g;}}
function sword(){const g=new G(),Z=[.075,.10,.30,.55,.74,.80,.845],W=[.0235,.0228,.0212,.0190,.0170,.0105,.0006],T=[.0034,.0033,.0029,.0025,.0021,.0016,.0004],P=[],F=[];Z.forEach((z,i)=>{const w=W[i],t=T[i],f=i<4?t*.55:t;P.push([0,-w,z],[t,-w*.42,z],[f,0,z],[t,w*.42,z],[0,w,z],[-t,w*.42,z],[-f,0,z],[-t,-w*.42,z]);});for(let i=0;i<Z.length-1;i++)for(let j=0;j<8;j++)F.push([i*8+j,i*8+(j+1)%8,i*8+8+(j+1)%8,i*8+8+j]);g.facet(P,F,0);
  const R=[];for(let i=0;i<=14;i++){const y=(i/14-.5)*.118,e=Math.abs(y)/.059;R.push([...Array(10)].map((_,j)=>[Math.cos(j/10*TAU)*(.0062+.0030*e**4),y,.070+.010*e*e+Math.sin(j/10*TAU)*(.0060+.0028*e**4)]));}g.grid(R,1);
  g.grid([...Array(40)].map((_,i)=>{const t=i/39,r=.0122+.0018*Math.sin(PI*t)+.0007*Math.sin(t*TAU*17);return[...Array(12)].map((_,j)=>[r*.9*Math.cos(j/12*TAU),r*1.12*Math.sin(j/12*TAU),-.058+.122*t]);}),2);g.lathe([[.0001,-.104],[.009,-.102],[.0175,-.095],[.0208,-.084],[.0200,-.074],[.0140,-.064],[.0105,-.058]],18,1);return g.geo();}
function spear(){const g=new G();g.lathe([[.0001,-.95],[.013,-.94],[.0145,-.5],[.0150,.2],[.0135,1.05]],9,3);g.lathe([[.0165,.98],[.0150,1.06],[.0095,1.12]],9,0);const P=[],F=[];[1.10,1.16,1.24,1.36].forEach((z,i)=>{const w=[.009,.026,.020,.0005][i],t=[.007,.0055,.004,.0004][i];P.push([0,-w,z],[t,0,z],[0,w,z],[-t,0,z]);});for(let i=0;i<3;i++)for(let j=0;j<4;j++)F.push([i*4+j,i*4+(j+1)%4,i*4+4+(j+1)%4,i*4+4+j]);g.facet(P,F,0);return g.geo();}
function shield(){const g=new G(),n=36,pr=[[.0001,.075],[.05,.072],[.062,.045],[.07,.040],[.18,.030],[.27,.012],[.315,-.004],[.322,-.010],[.318,-.016],[.27,-.004],[.10,.022],[.0001,.03]];pr.forEach(()=>0);g.grid(pr.map(([r,h])=>[...Array(n)].map((_,j)=>[h,r*Math.cos(j/n*TAU),r*Math.sin(j/n*TAU)])),4);return g.geo();}
function torch(){const g=new G();g.lathe([[.0001,-.22],[.014,-.21],[.017,.18],[.026,.22]],8,3);g.lathe([[.024,.17],[.036,.20],[.040,.27],[.030,.33],[.0001,.35]],10,5);return g.geo();}
const FS=COMMON+`in vec3 vP,vN,vR,vC;out vec4 o;void main(){int k=int(vC.x+.5);vec3 N=sn(vN),V=uCam-vP;float D=length(V);if(!gl_FrontFacing)N=-N;vec3 c;float r=.6,me=0.,sh=0.,h=0.;float a=n3(vR*24.),b=n3(vR*90.);
 if(k==0){c=mix(vec3(.36,.35,.335),vec3(.24,.215,.19),smoothstep(.55,.85,a));h=n3(vec3(vR.xy*400.,vR.z*18.))*.0004;r=.30+.16*a;me=.92;}
 else if(k==1){c=mix(vec3(.50,.33,.14),vec3(.13,.07,.03),smoothstep(.5,.8,a*.6+b*.4));r=.34;me=.95;}
 else if(k==2){c=vec3(.085,.040,.020)*(.7+.6*b);h=b*.001;r=.55;}
 else if(k==3){float g=n3(vec3(vR.xy*70.,vR.z*7.));c=mix(vec3(.12,.070,.036),vec3(.22,.14,.075),g);h=g*.0012;r=.62;}
 else if(k==4){float q=length(vR.yz),g=n3(vec3(vR.yz*30.,1.));c=mix(vec3(.20,.105,.052),vec3(.11,.055,.030),g);float bs=smoothstep(.075,.070,q),rm=smoothstep(.300,.306,q);float an=atan(vR.z,vR.y);float sd=smoothstep(.013,.010,length(vec2(q-.235,(fract(an/6.28318*14.)-.5)*.105)));float m=max(max(bs,rm),sd);c=mix(c,mix(vec3(.42,.28,.12),vec3(.12,.07,.035),a),m);me=m*.9;r=mix(.62,.36,m);h=g*.0016*(1.-m)+sd*.003;}
 else{c=vec3(.035,.026,.020);r=.95;}
 N=bumpN(vP,N,h*smoothstep(9.,1.,D),1.);float s=sunShadow(vP,sn(vN),gl_FragCoord.xy);o=vec4(ok(fog(lit(vP,N,c,r,sh,0.,me,1.,s),vP)),1.);}`;
const n3=v=>{const l=1/(Math.hypot(...v)+1e-9);return v.map(q=>q*l);},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export class Arms{
  constructor(S,max=40){this.S=S;this.max=max;this.k={};for(const[n,f]of Object.entries({sword,spear,shield,torch})){const g=f(),I=['m0','m1','m2'].map(q=>{const b=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);b.setUsage(THREE.DynamicDrawUsage);g.setAttribute(q,b);return b;}),vs=`in vec3 position,nor,c;in vec4 m0,m1,m2;uniform mat4 uM;out vec3 vP,vN,vR,vC;void main(){vR=position;vC=c;mat3x4 B=mat3x4(m0,m1,m2);vP=vec4(position,1.)*B;vN=vec4(nor,0.)*B;gl_Position=uM*vec4(vP,1.);}`;g.instanceCount=0;const a=S.mesh(g,S.mat(vs,FS,{uM:S.U.uVP},{side:THREE.DoubleSide})),b=S.mesh(g,S.mat(vs.replace('out vec3 vP,vN,vR,vC;','vec3 vP,vN,vR,vC;'),`out vec4 o;void main(){o=vec4(1.);}`,{uM:S.U.uS0},{side:THREE.DoubleSide}),S.sh0);this.k[n]={g,I,n:0,a,b};}}
  begin(){for(const k in this.k)this.k[k].n=0;}
  put(kind,o,x,y,z){const K=this.k[kind];if(K.n>=this.max)return;const i=K.n++*4,[a,b,c]=K.I;a.array.set([x[0],y[0],z[0],o[0]],i);b.array.set([x[1],y[1],z[1],o[1]],i);c.array.set([x[2],y[2],z[2],o[2]],i);}
  end(){for(const k in this.k){const K=this.k[k];K.g.instanceCount=K.n;K.a.visible=K.b.visible=K.n>0;for(const b of K.I)b.needsUpdate=true;}}
  // the closed hand: where the grip lies and which way the blade goes
  grip(T,s){const c=T._gr||(T._gr={});let f=c[s];if(!f){const ha=T.I['hand.'+s],H=T.H[ha],E=T.T[ha],sg=s==='R'?1:-1,x=n3([E[0]-H[0],E[1]-H[1],E[2]-H[2]]),r=n3([-.86*sg,-.36,-.36]),k=x[0]*r[0]+x[1]*r[1]+x[2]*r[2],y=n3(r.map((v,i)=>v-x[i]*k)),z=cr(x,y);const g=T.m.grip?.[s];if(g){const z=n3(g.z),k=x[0]*z[0]+x[1]*z[1]+x[2]*z[2],u=n3(x.map((v,i)=>v-z[i]*k));f=c[s]={ha,x:u,y:cr(z,u),z,p:g.p};}else f=c[s]={ha,x,y,z:sg>0?z:z.map(v=>-v),p:[0,1,2].map(i=>H[i]+x[i]*.082+y[i]*.030)};}
    const B=T.bone,o=f.ha*12,rt=v=>[0,1,2].map(i=>B[o+i*4]*v[0]+B[o+i*4+1]*v[1]+B[o+i*4+2]*v[2]);return{p:rt(f.p).map((v,i)=>v+B[o+i*4+3]),x:rt(f.x),y:rt(f.y),z:rt(f.z)};}
  // held things: tilt leans the blade forward out of the fist
  sword(T,s='R',tilt=.30){const g=this.grip(T,s),c=Math.cos(tilt),q=Math.sin(tilt),z=g.z.map((v,i)=>v*c+g.x[i]*q),x=g.y,y=cr(z,x);this.put('sword',g.p,x,y,z);return{a:g.p,b:g.p.map((v,i)=>v+z[i]*.84)};}
  spear(T,s='R'){const g=this.grip(T,s);this.put('spear',g.p,g.y,cr(g.z,g.y),g.z);}
  torch(T,s='L'){const g=this.grip(T,s);this.put('torch',g.p,g.y,cr(g.z,g.y),g.z);return g.p.map((v,i)=>v+g.z[i]*.36);}
  shield(T,s='L'){const f=T.I['farm.'+s],h=T.I['hand.'+s],a=T.P[f],b=T.P[h],d=n3([b[0]-a[0],b[1]-a[1],b[2]-a[2]]),g=this.grip(T,s),o=g.y.map(v=>-v),k=o[0]*d[0]+o[1]*d[1]+o[2]*d[2],n=n3(o.map((v,i)=>v-d[i]*k)),y=cr(d,n);this.put('shield',a.map((v,i)=>v*.35+b[i]*.65+n[i]*.075),n,d,y);}
}
