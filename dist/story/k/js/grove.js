import {installWells} from './well.js'
import {THREE as T,COMMON,ground} from './core.js'
import {W,Wi} from './city.js'
// Imported branches, lanterns and clay pots from Blender. Leaf pivots share the world wind field.
export async function grove(S,K){
 const [models,leaves,well]=await Promise.all([fetch('grove.json').then(r=>r.json()),S.tex('leaves.webp'),fetch('well.json').then(r=>r.json())])
 installWells(S,K,well)
 const {sin,cos,PI}=Math
 let seed=812
 const R=()=>((seed=seed*16807%2147483647)/2147483647)
 const tiles=new Map()
 function tile(x,y){
  let k=Math.floor(x/28)*1024+Math.floor(y/28)
  if(!tiles.has(k))tiles.set(k,{P:[],N:[],U:[],I:[],L:[],J:[],C:[],E:[]})
  return tiles.get(k)
 }
 function model(key,x,y,z,s=1,a=0,len=s){
  const {P,N,U,I}=tile(x,y),q=models[key],l=P.length/3,cs=cos(a),sn=sin(a)
  for(let i=0;i<q.p.length;i+=3){
   let X=q.p[i],Y=q.p[i+1],Z=q.p[i+2]
   P.push(x+s*(X*cs-Y*sn),y+s*(Y*cs+X*sn),z+len*Z)
   N.push(q.n[i]*cs-q.n[i+1]*sn,q.n[i]*sn+q.n[i+1]*cs,q.n[i+2])
   U.push(q.kind[i/3],Z)
  }
  for(let i of q.i)I.push(i+l)
 }
 function card(x,y,z,w,h,ang,k,tilt=0,light=1){
  const {L,J,C,E}=tile(x,y),l=L.length/3,cs=cos(ang),sn=sin(ang),tx=cos(tilt),ty=sin(tilt),flip=R()>.5
  for(let [i,j] of [[0,0],[1,0],[1,1],[0,1]]){
   let a=(i-.5)*w,b=(j-.5)*h
   L.push(x+a*cs-b*ty*sn,y+a*sn+b*ty*cs,z+b*tx)
   C.push((k%2+(flip?1-i:i)*.986+.007)*.5,(1-Math.floor((k%4)/2)+.007+j*.986)*.5,k===1?1-j:j,light+(k>=4?3:0))
   E.push(sn*tx,-cs*tx,ty+.45)
  }
  J.push(l,l+1,l+2,l,l+2,l+3)
 }
 function tuft(x,y,z,s,k=2){
  if(K.spot.well.some(([a,b])=>(a-x)**2+(b-y)**2<1.38**2)){for(let i=0;i<12;i++)R();return}
  for(let j=0;j<3;j++)card(x,y,z+s*.36,s*1.13,s,j*1.04+R()*.48,k,(R()-.5)*.8,.63+R()*.37)
 }
 function tree(x,y,s){
  let z=ground(x,y),key=R()<.5?'tree0':'tree1',a=R()*6.28
  model(key,x,y,z,s,a)
  let [u,v]=Wi(x,y);K.put(u,v,.28*s,3.8*s)
  for(let [i,j,h] of models[key].tips){
   const f=.77+R()*.49
   let X=x+s*(cos(a)*i-sin(a)*j),Y=y+s*(sin(a)*i+cos(a)*j),Z=z+s*h
   let tone=.55+.4*Math.min(1,h/6)+.25*R()
   card(X,Y,Z,1.76*s*f,1.5*s*f,R()*6.28,0,R()*1.8-.9,tone)
   if(S.q.pom||R()<.42)card(X,Y,Z+.15,1.65*s*f,1.65*s*f,R()*6.28,0,1.15,tone)
  }
  for(let i=0;i<16;i++)tuft(x+R()*2-1,y+R()*2-1,z,.23+R()*.6,i%5?2:3)
 }
 for(let [x,y,s] of [[64.9,10.6,1.24],[54.8,12.1,1.31],[65.4,28.6,1.13],[54.6,34,1.25],[64.1,51,1.2],[54.3,55,1.18],[67,66,1.12],[54,79,1.3],[65.5,92,1.25],[89,13,1.2],[80,40,1.3],[107,45,1.22],[94.8,62,1.35],[87,55,1.04],[104,61,1.2],[104,49,1.18],[48,-14,1.26],[74,-24,1.5],[39,-36,1.42],[84,-39,1.19],[101,73,1.1],[78,80,1.28],[42,60,1.2]])if(K.h(x,y)<.2)tree(x,y,s)
 for(let [x,y,d] of K.spot.shop){
  let z=ground(x,y)
  for(let j=0;j<9;j++){
   let u=x+d*(.02+R()*.32),v=y+R()*3-1.5
   tuft(u,v,z, .22+R()*.46,j%5?2:3)
   let h=.72+R()*.91
   card(x+.05*d,v,2.52-h*.44+z,1.02,h,PI*.5+R()*.5-.25,1,-d*.13)
  }
  if(R()<.66){model('urn',x+.27*d,y+1.6,z,.86);tuft(x+.27*d,y+1.6,z+.57,1,3)}
 }
 // Living edges along the wells and market lane, clear of the playable center.
 for(let [x,y] of [[63.7,13.8],[69.8,14.1],[52,13.7],[70,32],[79,4],[97,50],[104.2,51.4],[45,-14],[76,-24]]){
   for(let j=0;j<45;j++){
    const u=x+R()*5.6-.4,v=y+R()*1.34-1.09
    if(K.h(u,v)>.65)continue
    tuft(u,v,ground(u,v)-.04,.21+R()*.65,R()>.62?3:2)
   }
   if(x===63.7)for(let j=0;j<4;j++)card(x+j*.74,y-.18,ground(x+j*.74,y)+1.98,1.45,1.58+R()*.5,R()*.26,1,.11)
 }
 for(let j=0;j<8;j++){
  const y=13.1+j*11.7,mid=58+sin(j*3),z=ground(mid,y)
  for(let i=0;i<=36;i++){
   let x=mid-6.75+i*.375,ht=z+3.68+.72*((i-18)/18)**2
   if(i!==36){
    const q=tile(x,y),l=q.P.length/3
    for(let b of [0,1])for(let s of [-1,1]){q.P.push(x+b*.375,y,ht+s*.018+.72*((i+b-18)**2-(i-18)**2)/324);q.N.push(0,1,0);q.U.push(0,0)}
    q.I.push(l,l+1,l+2,l+2,l+1,l+3)
   }
   if(i%9===0&&i!==0&&i!==36){
    model('wire',x,y,ht-.42,1,0,.42);model('lamp',x,y,ht-.78,.97)
    let l=K.addLight([x,y,ht-.85],5,2,1);l.grove=true
   }
   if(i%3===0)card(x,y,ht-.56,1.5,1.36+R()*.21,R()*.23,1,.08)
  }
  for(let side of [-1,1]){
    let x=mid+6.75*side;model('wire',x,y,z,4,0,4.54)
    let [u,v]=Wi(x,y);K.put(u,v,.047,4.54)
   }
 }
 // Place draping vegetation along actual exposed roof edges.
 for(let i=0;i<33000;i++){
  const x=R()*275-137,y=R()*139-7,h=K.hs(x,y)
  if(h<2.6||h>8)continue
  let a=Math.floor(R()*4)*PI/2,c=cos(a),s=sin(a)
  if(K.hs(x+c*.69,y+s*.69)>.2)continue
  let [X,Y]=W(x+c*.43,y+s*.43),z=ground(X,Y),f=R()
  for(let j=-1;j<=1;j++){
   let ht=.89+R()*1.75
   card(X-j*s*.57,Y+j*c*.57,z+h-ht*.39,1.37,ht,a+PI*.5,1,.23)
   tuft(X+c*.23-j*s*.54,Y+s*.23+j*c*.54,z,.22+R()*.65,f<.16?3:2)
  }
 }
 for(let i=0;i<1000;i++){let x=R()*36+80,y=R()*30+36;if(K.h(x,y)>.4)continue;let z=ground(x,y)
 if(K.h(x+1.2,y)>.8||K.h(x-1.2,y)>.8||K.h(x,y+1.2)>.8||K.h(x,y-1.2)>.8)tuft(x,y,z,.2+R()*.72,R()>.23?2:3)}
  // A ribbon of shade and thick reed beds above the river. Plant in world
 // space so individual tufts follow the uneven shoreline.
 for(let i=0;i<42;i++){
  const y=-146+i*7.8+R()*3,x=191+12*sin(y*.012)+4*sin(y*.041)+R()*11
  if(K.h(x,y)<.1&&Math.hypot(x-193,y-28)>4)tree(x,y,.75+R()*.7)
 }
 for(let i=0;i<(S.q.parts>1000?3200:1550);i++){
  let y=R()*324-148,x=215+12*sin(y*.012)+4*sin(y*.041)-R()**2*24+R()*1.7
  let z=ground(x,y)
  if(z< -2.04||K.h(x,y)>.4)continue
  let size=.36+R()*.79+(z<-.5?.46:0),a=R()*Math.PI
  for(let j=0;j<2;j++)card(x,y,z+size*.39,size*1.1,size,a+j*1.58,4+(z>-.5&&i%3===0?2:1),R()*.35-.17,.78+R()*.27)
 }
 for(let [x,y] of [...K.spot.well,[64.8,10.6],[54.8,12.1],[65,28.6],[54.6,34],[54.3,55],[64,51],[97,55]]){
  for(let i=0;i<85;i++){
   let a=R()*6.28,d=.96+R()**2*3.4,u=x+sin(a)*d,v=y+cos(a)*d
   if(K.h(u,v)>.18||u>57&&u<62&&v<60&&v>0)continue
   let size=.16+R()**2*.65
   for(let j=0;j<2;j++)card(u,v,ground(u,v)+size*.4,size*1.18,size,a+j*1.49,5+i%2,R()*.23,.76+R()*.39)
  }
 }
 const bankTex=await S.tex("bank.webp")
 const skin=COMMON+`in vec3 p,n;in vec2 uv0;out vec4 o;
 void main(){vec3 N=sn(n);float h=uv0.y;float a=n3(p*15.),b=n3(vec3(p.xy*7.,p.z*.77));float metal=step(.5,uv0.x)*step(uv0.x,1.5);
 vec3 c=mix(vec3(.045,.018,.009),vec3(.26,.139,.058),a*b*1.52);
 if(uv0.x>2.5)c=mix(vec3(.32,.08,.028),vec3(.03,.17,.18),step(.52,h))*(.65+.65*a);
 c=mix(c,vec3(.65,.326,.072),metal);
 if(uv0.x>1.5&&uv0.x<2.5){o=vec4(fog(vec3(6.,1.98,.31)*(.67+.33*sin(h*22.+1.8))*(1.+.06*sin(uTime*5.+p.x)),p),1.);return;}
 N=bumpN(p,N,.009*b+.002*a,1.);o=vec4(ok(fog(lit(p,N,c,.82-.5*metal,.03,0.,metal,.88,sunShadow(p,N,gl_FragCoord.xy)),p)),1.);}`
 const fs=COMMON+`uniform float uStar;uniform sampler2D tLeaves,tBank;in vec3 p,n;in vec4 uv0;out vec4 o;
 void main(){vec4 tex=uv0.w>2.?texture(tBank,uv0.xy):texture(tLeaves,uv0.xy);
 vec2 f=fract(uv0.xy*2.);
 float cut=1.;
 if(uv0.w>2.)cut=1.;else if(uv0.y<.5){
    float arch=1.-pow(abs(f.x-.5)*2.,2.);
    cut=smoothstep(.018,.19,min(f.x,1.-f.x))*smoothstep(-.04,.17,arch-f.y+.22*sin(f.x*62.+f.y*7.)+.12*sin(119.*f.x+f.y*9.1)-.13);
 }else if(uv0.x>.5){
    cut=smoothstep(.0,.10,min(f.x,1.-f.x))*smoothstep(.0,.06,1.-f.y);
 }
 float alpha=smoothstep(.27,.75,tex.a*cut*smoothstep(.0,.13,f.y+step(.5,uv0.y)));if(alpha<.24||distance(uCam,p)<.95)discard;
 vec3 N=normalize(vec3(n.xy*.4,.65+.34*uv0.z));vec3 c=pow(tex.rgb,vec3(2.12))*vec3(.72,.94,.62)*(uv0.w>2.?uv0.w-3.:uv0.w);
 float sh=sunShadow(p,N,gl_FragCoord.xy),trans=pow(max(0.,dot(normalize(p-uCam),uSun)),3.);
 c=mix(c,vec3(dot(c,vec3(.26,.64,.10))),.17+.38*uStar);vec3 E=skyLight(N)*(.36+.51*uv0.z)+uSunE*(.55+.52*trans)*sh+lampE(p,N);
 o=vec4(ok(fog(c*(E*.33+.005),p)),alpha);}`
 for(let leaf of [0,1]){
  const vs=`in vec3 position,normal;in vec${leaf?4:2} uv;out vec3 p,n;out vec${leaf?4:2} uv0;uniform mat4 uM;uniform float uTime,uGust;
  void main(){p=position;n=normal;uv0=uv;${leaf?'p.x+=sin(uTime*2.35+p.y*.89+p.z)*(.026+uGust*.12)*uv.z; p.y+=cos(p.x*3.+uTime*2.)*.026*uv.z;':''}gl_Position=uM*vec4(p,1.);}`
  let uniforms={uM:S.U.uVP,tLeaves:{value:leaves},tBank:{value:bankTex}},opts={side:T.DoubleSide,alphaToCoverage:!!leaf}
  const sun=S.mat(vs,leaf?fs:skin,uniforms,opts),shadow=S.mat(vs,(leaf?'in vec4 uv0;uniform sampler2D tLeaves,tBank;':'')+'out vec4 o;void main(){'+(leaf?'if((uv0.w>2.?texture(tBank,uv0.xy).a:texture(tLeaves,uv0.xy).a)<.45)discard;':'')+'o=vec4(1.);}',{...uniforms,uM:K.bm},{side:T.DoubleSide})
  for(let q of tiles.values()){
   const p=leaf?q.L:q.P;if(!p.length)continue
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(leaf?q.E:q.N,3));g.setAttribute('uv',new T.Float32BufferAttribute(leaf?q.C:q.U,leaf?4:2));g.setIndex(leaf?q.J:q.I);g.computeBoundingBox()
   const a=S.mesh(g,sun),b=S.mesh(g,shadow,S.sh1);a.renderOrder=leaf?21:3
   K.ch.push({box:g.boundingBox.expandByScalar(.24),M:[[a,b]]})
  }
 }
}
