// The stage: light, sky, haze, shadows, depth of field, glow and film finish.
import * as THREE from '../lib/three.module.min.js';
export {THREE};
export const V3=(...a)=>new THREE.Vector3(...a),BA=(a,n,norm=false)=>new THREE.BufferAttribute(a,n,norm),IA=(a,n)=>{const t=new THREE.BufferAttribute(a,n);t.gpuType=THREE.IntType;return t;};
const HEAD='precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;\n';
export const QUAD=`in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
// ground height of the farm; the same formula runs in ground() below
export const LAND=`
float G(vec2 p){float w=1.-smoothstep(130.,420.,length(p-vec2(0.,30.)));float b=1.55*smoothstep(69.,76.,p.y)*(1.-smoothstep(84.,100.,p.y));return w*(.42*sin(p.x*.031+.7)*cos(p.y*.027-.4)+.15*sin(p.x*.083+p.y*.047)+.045*sin(p.x*.23-p.y*.19))+b*(.75+.25*sin(p.x*.06));}
vec3 GN(vec2 p){const float e=.35;float h=G(p);return normalize(vec3(h-G(p+vec2(e,0.)),h-G(p+vec2(0.,e)),e));}`;
const sst=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
export const ground=(x,y)=>{const w=1-sst(130,420,Math.hypot(x,y-30)),b=1.55*sst(69,76,y)*(1-sst(84,100,y));return w*(.42*Math.sin(x*.031+.7)*Math.cos(y*.027-.4)+.15*Math.sin(x*.083+y*.047)+.045*Math.sin(x*.23-y*.19))+b*(.75+.25*Math.sin(x*.06));};
export const COMMON=`
uniform vec3 uSun,uSunE,uSH[9],uCam;uniform float uTime,uGust;uniform vec2 uWind;uniform sampler3D tN3;
uniform sampler2D tS0,tS1;uniform mat4 uS0,uS1;uniform vec4 uSP;
const mat3 RT=mat3(.536,-.620,.573,.804,.176,-.568,.258,.765,.590);
float n3(vec3 p){return textureLod(tN3,RT*p*.25,0.).r;}
vec3 ok(vec3 c){return min(max(c,vec3(0.)),vec3(60.));}
vec3 sn(vec3 v){float l=dot(v,v);return l>1e-12?v*inversesqrt(l):vec3(0.,0.,1.);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 skyLight(vec3 n){return max(.282095*uSH[0]+.488603*(n.y*uSH[1]+n.z*uSH[2]+n.x*uSH[3])+1.092548*(n.x*n.y*uSH[4]+n.y*n.z*uSH[5]+n.x*n.z*uSH[7])+.315392*(3.*n.z*n.z-1.)*uSH[6]+.546274*(n.x*n.x-n.y*n.y)*uSH[8],vec3(0.));}
vec3 skyBase(vec3 d){float z=max(d.z,0.),mu=max(dot(d,uSun),0.);vec3 c=mix(vec3(.40,.53,.68),vec3(.085,.205,.47),pow(z,.52));c=mix(c,vec3(1.02,.74,.46)*mix(.62,1.25,pow(dot(d,uSun)*.5+.5,3.)),exp(-z*6.5));c+=vec3(1.,.64,.32)*(pow(mu,5.)*.20+pow(mu,36.)*.55+pow(mu,300.)*1.6);return c;}
vec3 fog(vec3 c,vec3 P){vec3 d=P-uCam;float D=length(d);d/=D;float hz=exp(-max(P.z,0.)*.012);float t=1.-exp(-max(D-4.,0.)*(.00045+.00065*hz));float mu=max(dot(d,uSun),0.);vec3 f=skyBase(normalize(vec3(d.xy,max(d.z,.035))))*.92+vec3(1.,.66,.36)*pow(mu,9.)*.18;return mix(c,f,t);}
float smp(sampler2D t,mat4 m,vec3 P){vec3 c=(m*vec4(P,1.)).xyz*.5+.5;if(any(lessThan(c.xy,vec2(.003)))||any(greaterThan(c.xy,vec2(.997)))||c.z>1.)return 1.;return step(c.z-.0006,textureLod(t,c.xy,0.).r);}
float vShadow(vec3 P){return smp(tS0,uS0,P)*smp(tS1,uS1,P);}
vec2 vog(int i,int n,float r){float a=float(i)*2.39996+r;return vec2(cos(a),sin(a))*sqrt((float(i)+.5)/float(n));}
float pcss(sampler2D t,mat4 m,vec3 P,vec3 N,float bias,float size,float range,float rot,float minR,float soft){
 vec3 c=(m*vec4(P+N*bias,1.)).xyz*.5+.5;if(any(lessThan(c.xy,vec2(.003)))||any(greaterThan(c.xy,vec2(.997)))||c.z>1.)return 1.;
 float b=0.,n=0.;for(int i=0;i<8;i++){float d=textureLod(t,c.xy+vog(i,8,rot)*soft/size,0.).r;if(d<c.z-.0004){b+=d;n++;}}if(n<.5)return 1.;
 float r=clamp(max(c.z-b/n,0.)*range*.020,minR,soft*1.6)/size,s=0.;for(int i=0;i<12;i++)s+=step(c.z-.0003,textureLod(t,c.xy+vog(i,12,rot+1.7)*r,0.).r);return s/12.;}
float sunShadow(vec3 P,vec3 N,vec2 fc){float r=ign(fc)*6.2832;return pcss(tS0,uS0,P,N,.006,uSP.x,uSP.y,r,.004,.045)*pcss(tS1,uS1,P,N,.06,uSP.z,uSP.w,r,.05,.35);}
float orenNayar(vec3 N,vec3 L,vec3 V,float s2){float nl=max(dot(N,L),0.),nv=max(dot(N,V),.001);float s=dot(L,V)-nl*nv;float t=s>0.?max(nl,nv):1.;return nl*(1.-.5*s2/(s2+.33)+.45*s2/(s2+.09)*s/max(t,.05)*.9);}
vec3 bumpN(vec3 P,vec3 N,float h,float k){vec3 a=dFdx(P),b=dFdy(P);vec3 r1=cross(b,N),r2=cross(N,a);float d=dot(a,r1);vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);vec3 r=abs(d)*N-g*k;float l=dot(r,r);return l>1e-26?r/sqrt(l):N;}
float ggx(float nh,float r){float a=r*r;a*=a;float d=nh*nh*(a-1.)+1.;return a/(3.14159*d*d);}
vec3 lit(vec3 P,vec3 N,vec3 c,float rough,float sheen,float thin,float metal,float ao,float sun){vec3 V=normalize(uCam-P);float nl=dot(N,uSun),nv=clamp(dot(N,V),.02,1.);vec3 E=uSunE*sun;
 vec3 o=c*(1.-metal)/3.14159*(E*orenNayar(N,uSun,V,.35)+skyLight(N)*ao);if(thin>0.)o+=c*thin/3.14159*(E*max(-nl,0.)*.9+skyLight(-N)*ao*.35);
 float fr=pow(1.-nv,4.);o+=vec3(1.,.90,.76)*sheen*(fr*.16+.015)*(E*max(nl+.25,0.)*.55+skyLight(N)*ao)*.5;
 vec3 H=normalize(uSun+V);float a=rough*rough,vh=clamp(dot(V,H),0.,1.);vec3 F0=mix(vec3(.035),c,metal),F=F0+(1.-F0)*pow(1.-vh,5.);float Gv=1./(4.*max(mix(max(nl,0.),1.,a*.5)*mix(nv,1.,a*.5),.05));
 o+=E*max(nl,0.)*ggx(clamp(dot(N,H),0.,1.),rough)*Gv*F;vec3 R=reflect(-V,N);vec3 en=mix(skyLight(normalize(mix(R,N,rough))),skyBase(R)*3.14159*smoothstep(-.12,.08,R.z)+skyLight(vec3(0.,0.,-1.))*smoothstep(.08,-.12,R.z),metal*(1.-rough));o+=(F0+(max(vec3(1.-rough),F0)-F0)*pow(1.-nv,5.))*en*.32*ao*(1.-.55*rough);return o;}
`;
// sky light worked out from the same sky the page draws
const skyJS=(d,S)=>{const z=Math.max(d[2],0),m=d[0]*S.x+d[1]*S.y+d[2]*S.z,mu=Math.max(m,0),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);let c=mix([.40,.53,.68],[.085,.205,.47],Math.pow(z,.52));const k=.62+(1.25-.62)*Math.pow(m*.5+.5,3);c=mix(c,[1.02*k,.74*k,.46*k],Math.exp(-z*6.5));const g=Math.pow(mu,5)*.2+Math.pow(mu,36)*.55+Math.pow(mu,300)*1.6;return[c[0]+g,c[1]+g*.64,c[2]+g*.32];};
export class Stage{
  constructor(canvas,q){this.q=q;const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!q.keep});r.autoClear=false;r.outputColorSpace=THREE.LinearSRGBColorSpace;r.info.autoReset=false;if(!r.extensions.get('EXT_color_buffer_float'))throw new Error('This device cannot draw in floating point.');r.extensions.get('OES_texture_float_linear');
    this.scene=new THREE.Scene();this.fx=new THREE.Scene();this.sh0=new THREE.Scene();this.sh1=new THREE.Scene();for(const s of[this.scene,this.fx,this.sh0,this.sh1])s.matrixWorldAutoUpdate=false;this.cam=new THREE.PerspectiveCamera(36,16/9,.08,6000);this.cam.up.set(0,0,1);this.qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.qm.frustumCulled=false;this.qs=new THREE.Scene();this.qs.add(this.qm);
    const u=v=>({value:v}),S=V3(.40,.88,.168).normalize();this.U={uSun:u(S),uSunE:u(V3(8.9,5.65,2.77)),uSH:u([...Array(9)].map(()=>V3())),uCam:u(V3()),uTime:u(0),uGust:u(.6),uWind:u(new THREE.Vector2(.86,-.51)),tN3:u(null),tS0:u(null),tS1:u(null),uS0:u(new THREE.Matrix4()),uS1:u(new THREE.Matrix4()),uSP:u(new THREE.Vector4(11,40,150,320)),uVP:u(new THREE.Matrix4()),uIVP:u(new THREE.Matrix4()),uRes:u(new THREE.Vector2()),uPush:u([...Array(8)].map(()=>new THREE.Vector4(0,0,0,0))),tCut:u(null)};
    this.dof={on:0,z:3,k:1};this.fade=1;this.warm=0;this.red=0;this.focus=V3(0,0,1);this.shR=5.5;this.scale=q.px;this.lights();}
  mat(vs,fs,extra={},opt={}){return new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:HEAD+'#define dFdx(q) (q)\n#define dFdy(q) (q)\n#define fwidth(q) (q)\n'+vs,fragmentShader:HEAD+fs,uniforms:{...this.U,...extra},...opt});}
  mesh(g,m,sc=this.scene){const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.matrixAutoUpdate=false;sc.add(o);return o;}
  rt(w,h,o={}){return new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false,...o});}
  full(m,t){this.r.setRenderTarget(t);this.qm.material=m;this.r.render(this.qs,this.qc);}
  lights(){const S=this.U.uSun.value,n=4096,C=[...Array(9)].map(()=>[0,0,0]);for(let i=0;i<n;i++){const z=1-2*(i+.5)/n,a=i*2.399963,r=Math.sqrt(1-z*z),x=r*Math.cos(a),y=r*Math.sin(a),c=z>-.02?skyJS([x,y,z],S):[.36,.25,.13],Y=[.282095,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)];Y.forEach((w,k)=>{for(let j=0;j<3;j++)C[k][j]+=w*c[j]*4*Math.PI/n;});}const A=[Math.PI,...Array(3).fill(2*Math.PI/3),...Array(5).fill(Math.PI/4)];C.forEach((c,k)=>this.U.uSH.value[k].set(...c.map(v=>v*A[k])));}
  async tex(url,srgb,rep){const b=await(await fetch(url)).blob(),im=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none',imageOrientation:'flipY'}),t=new THREE.Texture(im);t.flipY=false;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=this.q.aniso;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;return t;}
  async load(base){this.U.tClouds={value:await this.tex("dusk.webp")};const im=await createImageBitmap(await(await fetch(base+'lut.png')).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,im.width,im.height).data,n=im.height,L=new Uint8Array(n*n*n*4);for(let b=0;b<n;b++)for(let g=0;g<n;g++)for(let r=0;r<n;r++){const s=((n-1-g)*n*n+b*n+r)*4,o=(b*n*n+g*n+r)*4;L[o]=d[s];L[o+1]=d[s+1];L[o+2]=d[s+2];L[o+3]=255;}
    const lt=new THREE.Data3DTexture(L,n,n,n);lt.format=THREE.RGBAFormat;lt.minFilter=lt.magFilter=THREE.LinearFilter;lt.needsUpdate=true;this.lut=lt;
    const S=64,N=new Uint8Array(S*S*S*4),rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77),lat=k=>Float32Array.from({length:k*k*k},rnd),smp=(A,k,x,y,z)=>{const X=x*k/S,Y=y*k/S,Z=z*k/S,i=Math.floor(X),j=Math.floor(Y),m=Math.floor(Z);let u=X-i,v=Y-j,w=Z-m;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const g=(a,b,c)=>A[((c%k)*k+(b%k))*k+(a%k)],a=g(i,j,m)*(1-u)+g(i+1,j,m)*u,b=g(i,j+1,m)*(1-u)+g(i+1,j+1,m)*u,c=g(i,j,m+1)*(1-u)+g(i+1,j,m+1)*u,d2=g(i,j+1,m+1)*(1-u)+g(i+1,j+1,m+1)*u;return(a*(1-v)+b*v)*(1-w)+(c*(1-v)+d2*v)*w;};
    const F=[[4,.5],[8,.28],[16,.15],[32,.07]].map(([k,a])=>[lat(k),k,a]),H=[[8,.4],[16,.3],[32,.3]].map(([k,a])=>[lat(k),k,a]);for(let z=0,o=0;z<S;z++)for(let y=0;y<S;y++)for(let x=0;x<S;x++,o+=4){let a=0,b=0;for(const[A,k,am]of F)a+=am*smp(A,k,x,y,z);for(const[A,k,am]of H)b+=am*smp(A,k,x,y,z);N[o]=Math.max(0,Math.min(255,(.5+(a-.5)*1.75)*255));N[o+1]=Math.max(0,Math.min(255,(.5+(b-.5)*1.9)*255));N[o+2]=255*rnd();N[o+3]=255;}
    this.noise=N;const nt=new THREE.Data3DTexture(N,S,S,S);nt.format=THREE.RGBAFormat;nt.minFilter=THREE.LinearMipmapLinearFilter;nt.magFilter=THREE.LinearFilter;nt.wrapS=nt.wrapT=nt.wrapR=THREE.RepeatWrapping;nt.generateMipmaps=true;nt.needsUpdate=true;this.U.tN3.value=nt;
    const D=s=>{const t=this.rt(s,s,{type:THREE.UnsignedByteType,depthBuffer:true,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});t.depthTexture=new THREE.DepthTexture(s,s,THREE.UnsignedIntType);t.depthTexture.minFilter=t.depthTexture.magFilter=THREE.NearestFilter;return t;};this.s0=D(this.q.shadow);this.s1=D(this.q.shadow1);this.U.tS0.value=this.s0.depthTexture;this.U.tS1.value=this.s1.depthTexture;this.sc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.sc.up.set(0,0,1);this.post();}
  sunCam(c,h,range,m,texel){const S=this.U.uSun.value,k=this.sc;k.left=k.bottom=-h;k.right=k.top=h;k.near=0;k.far=range;const p=c.clone();k.position.copy(p).addScaledVector(S,range*.5);k.lookAt(p);k.updateMatrixWorld();const v=p.clone().applyMatrix4(k.matrixWorldInverse),t=2*h/texel,dx=v.x-Math.round(v.x/t)*t;k.updateProjectionMatrix();m.multiplyMatrices(k.projectionMatrix,k.matrixWorldInverse);return k;}
  bakeWorld(){this.sunCam(V3(0,24,2),75,320,this.U.uS1.value,this.q.shadow1);this.r.setRenderTarget(this.s1);this.r.clear();this.r.render(this.sh1,this.sc);}
  post(){const PQ=`uniform sampler2D t;in vec2 v;out vec4 o;`,u=v=>({value:v}),v2=()=>new THREE.Vector2();
    this.skyM=this.mesh(new THREE.PlaneGeometry(2,2),this.mat(`in vec3 position;out vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,COMMON+`uniform sampler2D tClouds;uniform mat4 uIVP;in vec2 v;out vec4 o;
      float cl(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*textureLod(tN3,vec3(p,.13+float(i)*.21+uTime*.0006),0.).r;p=mat2(1.62,1.18,-1.18,1.62)*p+.37;a*=.52;}return s;}
      float cl3(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*textureLod(tN3,p,0.).r;p=RT*p*2.03+.37;a*=.52;}return s;}
      void main(){vec4 q=uIVP*vec4(v,1.,1.);vec3 d=normalize(q.xyz/q.w-uCam);vec3 c=skyBase(d);float mu=max(dot(d,uSun),0.);if(d.z>.0){vec2 p=d.xy/(d.z+.10);
       float n=cl(p*vec2(.030,.075)+vec2(uTime*.0009,.3)),m=cl(p*.11+vec2(uTime*.0015,.7));float ci=smoothstep(.47,.80,n+.10*(m-.5));vec3 lc=mix(vec3(.80,.80,.82),vec3(1.25,1.0,.74),pow(mu,3.))+vec3(1.,.7,.4)*pow(mu,20.)*.9;c=mix(c,lc,ci*.62*smoothstep(.02,.22,d.z));
       vec3 b=vec3(normalize(d.xy)*1.21,d.z*5.+uTime*.0005);float cu=cl3(b),bh=smoothstep(.0,.05,d.z)*smoothstep(.30,.10,d.z),e=smoothstep(.50,.62,cu),up=smoothstep(.5,.75,cl3(b+vec3(.015,.01,.035)));c=mix(c,mix(vec3(.98,.84,.68),vec3(.58,.56,.60),up)*(.72+.6*pow(mu,4.)),e*bh*.72);}
       
       vec2 bearing=normalize(d.xy+vec2(.0001));
       float dir=atan(bearing.x,bearing.y)/3.14159265;
       float az=.5+.5*sin(2.4*sin(dir*3.14159265)+.18+uTime*.0008);
       float elev=clamp(.015+max(0.,d.z)*1.22,0.,.99);
       vec3 skyTex=textureLod(tClouds,vec2(az,elev),0.).rgb;
       float visibleSky=smoothstep(-.01,.066,d.z)*(1.-smoothstep(.59,.98,d.z));
       c=mix(c,pow(skyTex,vec3(2.34))*vec3(2.1,1.83,1.65),visibleSky*.96);
       c+=vec3(1.,.46,.17)*pow(mu,180.)*.54;
       c+=vec3(1.,.86,.62)*smoothstep(.99985,.99993,mu)*34.;o=vec4(ok(c),1.);}`,{},{depthWrite:false,depthFunc:THREE.LessEqualDepth}));this.skyM.renderOrder=60;
    this.mDof=this.mat(QUAD,PQ+`uniform sampler2D tD;uniform vec2 uPx;uniform vec3 uF;float lz(float d){return .08*6000./(6000.-d*(6000.-.08));}float coc(float z){float c=uF.y*(z-uF.x)/z;return clamp(sign(c)*max(abs(c)-.05,0.),-1.,1.);}
      void main(){float c0=coc(lz(textureLod(tD,v,0.).r));vec3 s=textureLod(t,v,0.).rgb;s=min(s,vec3(9.));float w=1.,a0=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.28,m=abs(c0);for(int i=0;i<28;i++){float r=sqrt((float(i)+.5)/28.),a=float(i)*2.39996+a0;vec2 q=v+vec2(cos(a),sin(a))*r*uF.z*uPx;float c=coc(lz(textureLod(tD,q,0.).r));float k=c<c0-.02?abs(c):min(abs(c),max(abs(c0),0.));k=smoothstep(r-.12,r+.04,k+.001);vec3 x=min(textureLod(t,q,0.).rgb,vec3(9.));s+=x*k;w+=k;if(c<0.)m=max(m,k*abs(c));}o=vec4(s/w,m);}`,{t:u(null),tD:u(null),uPx:u(v2()),uF:u(V3())});
    this.mDown=this.mat(QUAD,PQ+`uniform vec2 px;uniform float thr;void main(){vec3 a=textureLod(t,v+px*vec2(-1.,-1.),0.).rgb,b=textureLod(t,v+px*vec2(1.,-1.),0.).rgb,c=textureLod(t,v+px*vec2(-1.,1.),0.).rgb,d=textureLod(t,v+px*vec2(1.,1.),0.).rgb,e=textureLod(t,v,0.).rgb;vec3 s=e*.36+(a+b+c+d)*.16;if(thr>0.){s=min(s,vec3(9.));float l=max(s.r,max(s.g,s.b));s*=smoothstep(thr*.5,thr*1.8,l);}o=vec4(s,1.);}`,{t:u(null),px:u(v2()),thr:u(0)});
    this.mUp=this.mat(QUAD,PQ+`uniform sampler2D tb;uniform vec2 px;void main(){vec3 s=vec3(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)s+=textureLod(t,v+px*vec2(float(i),float(j)),0.).rgb*(i==0?2.:1.)*(j==0?2.:1.);o=vec4(textureLod(tb,v,0.).rgb+s/16.*.9,1.);}`,{t:u(null),tb:u(null),px:u(v2())});
    this.mRay=this.mat(QUAD,PQ+`uniform sampler2D tD;uniform vec3 uSP2;void main(){vec2 d=(uSP2.xy-v)/26.;vec2 p=v+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float s=0.,w=1.;for(int i=0;i<26;i++){float k=step(.99999,textureLod(tD,p,0.).r)*step(0.,p.y)*step(p.y,1.)*step(0.,p.x)*step(p.x,1.);vec2 q=(p-uSP2.xy)*vec2(uSP2.z,1.);s+=k*w*exp(-dot(q,q)*9.);w*=.965;p+=d;}o=vec4(vec3(s/26.),1.);}`,{t:u(null),tD:u(null),uSP2:u(V3())});
    this.mFilm=this.mat(QUAD,`uniform sampler2D t,tb,td,tr;uniform sampler3D tLut;uniform float uTime,uFade,uRay,uDof,uWarm,uRed;uniform vec2 uRes;in vec2 v;out vec4 o;
      float ig(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){vec2 p=1./uRes;vec3 c=textureLod(t,v,0.).rgb;vec3 m=(textureLod(t,v+vec2(p.x,0.),0.).rgb+textureLod(t,v-vec2(p.x,0.),0.).rgb+textureLod(t,v+vec2(0.,p.y),0.).rgb+textureLod(t,v-vec2(0.,p.y),0.).rgb)*.25;vec3 sh=clamp((c-m)*.30,-.12*(c+.02),.12*(c+.02));
       if(uDof>.5){vec4 d=textureLod(td,v,0.);float k=smoothstep(.06,.30,d.a);c=mix(c+sh,d.rgb,k);}else c+=sh;
       c=mix(c,textureLod(tb,v,0.).rgb*.20,.17);c+=vec3(1.,.74,.42)*textureLod(tr,v,0.).r*uRay;
       vec2 q=v-.5;float vg=1.-.42*smoothstep(.18,.80,dot(q,q)*1.7);c*=vg;c*=mix(vec3(1.),vec3(1.10,.98,.84),uWarm);float l=dot(c,vec3(.25,.6,.15));c*=.80;l*=.80;c=mix(vec3(l),c,1.18);l=max(l,1e-4);c=max(c,0.)*pow(l/.22,.10);c=mix(c,vec3(l*1.4,l*.35,l*.25),uRed);c*=uFade;
       vec3 g=clamp((log2(max(c,vec3(1e-6)))+11.)/17.,0.,1.)*(47./48.)+.5/48.;c=textureLod(tLut,g,0.).rgb;
       float intensity=dot(c,vec3(.24,.62,.14));
       vec3 split=mix(vec3(.82,.975,1.10),vec3(1.047,1.008,.946),smoothstep(.18,.76,intensity));
       c*=split;c=mix(vec3(dot(c,vec3(.24,.62,.14))),c,1.16);
       c=clamp((c-.39)*1.085+.39+.013,0.,1.);float n=ig(gl_FragCoord.xy+fract(uTime*7.13)*vec2(97.,61.));c+=(n-.5)*(.020*(1.-.6*c.g)+.004);o=vec4(c,1.);}`,{t:u(null),tb:u(null),td:u(null),tr:u(null),tLut:u(this.lut),uFade:u(1),uRay:u(0),uDof:u(0),uWarm:u(0),uRed:u(0)});}
  resize(w,h){const px=this.scale;this.w=Math.max(320,Math.round(w*px));this.h=Math.max(180,Math.round(h*px));this.r.setPixelRatio(1);this.r.setSize(this.w,this.h,false);for(const k of['main','rtD','rtR'])if(this[k]){this[k].dispose();this[k].depthTexture?.dispose();}(this.mips||[]).forEach(m=>{m.a.dispose();m.b.dispose()});
    this.main=this.rt(this.w,this.h,{depthBuffer:true,samples:this.q.msaa});this.main.depthTexture=new THREE.DepthTexture(this.w,this.h,THREE.FloatType);this.main.depthTexture.minFilter=this.main.depthTexture.magFilter=THREE.NearestFilter;const H=[this.w>>1,this.h>>1];this.rtD=this.rt(...H);this.rtR=this.rt(this.w>>2,this.h>>2);this.mips=[];let a=H[0],b=H[1];for(let i=0;i<6&&b>8;i++){this.mips.push({a:this.rt(a,b),b:this.rt(a,b),w:a,h:b});a=Math.max(a>>1,2);b=Math.max(b>>1,2);}this.cam.aspect=w/h;this.U.uRes.value.set(this.w,this.h);}
  frame(){const r=this.r,U=this.U,c=this.cam;r.info.reset();c.updateProjectionMatrix();c.updateMatrixWorld();U.uVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);U.uIVP.value.copy(U.uVP.value).invert();U.uCam.value.setFromMatrixPosition(c.matrixWorld);
    U.uSP.value.x=this.shR*2;this.sunCam(this.focus,this.shR,40,U.uS0.value,this.q.shadow);r.setRenderTarget(this.s0);r.clear();r.render(this.sh0,this.sc);
    r.setRenderTarget(this.main);r.clear();r.render(this.scene,c);r.render(this.fx,c);
    const D=this.main.depthTexture,T=this.main.texture;let on=this.dof.on>.02;if(on){const u=this.mDof.uniforms;u.t.value=T;u.tD.value=D;u.uPx.value.set(1/this.w,1/this.h);u.uF.value.set(this.dof.z,this.dof.k*this.dof.on,this.h/1080*30);this.full(this.mDof,this.rtD);}
    const M=this.mips,d=this.mDown.uniforms;M.forEach((m,i)=>{d.t.value=i?M[i-1].a.texture:T;d.px.value.set(i?1/M[i-1].w:1/this.w,i?1/M[i-1].h:1/this.h);d.thr.value=i?0:1.1;this.full(this.mDown,m.a);});for(let i=M.length-2;i>=0;i--){const u=this.mUp.uniforms,s=i===M.length-2?M[i+1].a:M[i+1].b;u.t.value=s.texture;u.tb.value=M[i].a.texture;u.px.value.set(1/M[i+1].w,1/M[i+1].h);this.full(this.mUp,M[i].b);}
    const p=U.uSun.value.clone().multiplyScalar(4000).add(U.uCam.value).applyMatrix4(U.uVP.value),fw=c.getWorldDirection(V3()).dot(U.uSun.value),ry=Math.max(0,Math.min(1,(fw-.45)*3));const f=this.mFilm.uniforms;f.uRay.value=0;if(ry>0){const u=this.mRay.uniforms;u.tD.value=D;u.uSP2.value.set(p.x*.5+.5,p.y*.5+.5,this.w/this.h);this.full(this.mRay,this.rtR);f.uRay.value=ry*.21;}
    f.t.value=T;f.tb.value=M[0].b.texture;f.td.value=this.rtD.texture;f.tr.value=this.rtR.texture;f.uDof.value=on?1:0;f.uFade.value=this.fade;f.uWarm.value=this.warm;f.uRed.value=this.red;this.full(this.mFilm,null);}
}
