// 'Abis: loads the packed character, blends motion-capture clips, plants the feet on the dunes and drives the cloth.
import {Cloth} from './cloth.js';
export async function loadPack(url,onp){const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);const t=await r.text();onp?.(t.length);const a=atob(JSON.parse(t).z),u=new Uint8Array(a.length);for(let i=0;i<a.length;i++)u[i]=a.charCodeAt(i);return unpack(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
export function unpack(b){const n=new Uint32Array(b,0,1)[0],h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),T={float32:Float32Array,uint32:Uint32Array,uint16:Uint16Array,int16:Int16Array,uint8:Uint8Array,int8:Int8Array},A={};for(const k in h.arrays){const[t,s,o]=h.arrays[k];A[k]=new T[t](b,4+n+o,s.reduce((x,y)=>x*y,1));A[k].shape=s;}return{A,meta:h.meta};}
const qmul=(a,b,o)=>{const ax=a[0],ay=a[1],az=a[2],aw=a[3],bx=b[0],by=b[1],bz=b[2],bw=b[3];o[0]=aw*bx+ax*bw+ay*bz-az*by;o[1]=aw*by-ax*bz+ay*bw+az*bx;o[2]=aw*bz+ax*by-ay*bx+az*bw;o[3]=aw*bw-ax*bx-ay*by-az*bz;return o};
const qrot=(q,v)=>{const x=q[0],y=q[1],z=q[2],w=q[3],tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]};
const qax=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),norm=a=>mul(a,1/(len(a)+1e-9)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const qbetween=(a,b)=>{a=norm(a);b=norm(b);const c=cross(a,b),w=1+dot(a,b),l=1/Math.hypot(c[0],c[1],c[2],w);return[c[0]*l,c[1]*l,c[2]*l,w*l]};
const qnlerp=(a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-t:t,u=1-t;const o=[a[0]*u+b[0]*s,a[1]*u+b[1]*s,a[2]*u+b[2]*s,a[3]*u+b[3]*s],l=1/Math.hypot(...o);return o.map(v=>v*l)};
const qmat=m=>{const[[a,b,c],[d,e,f],[g,h,i]]=m,t=a+e+i;let o;if(t>0){const s=Math.sqrt(t+1)*2;o=[(h-f)/s,(c-g)/s,(d-b)/s,s/4];}else if(a>e&&a>i){const s=Math.sqrt(1+a-e-i)*2;o=[s/4,(b+d)/s,(c+g)/s,(h-f)/s];}else if(e>i){const s=Math.sqrt(1+e-a-i)*2;o=[(b+d)/s,s/4,(f+h)/s,(c-g)/s];}else{const s=Math.sqrt(1+i-a-e)*2;o=[(c+g)/s,(f+h)/s,s/4,(d-b)/s];}const l=1/Math.hypot(...o);return o.map(v=>v*l);};
const wrap=a=>{a=(a+Math.PI)%6.283185307;return(a<0?a+6.283185307:a)-Math.PI;};const clamp=(x,a,b)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export{qrot,qmul,qax,qnlerp,clamp,sm,wrap};
export class Traveller{
  constructor(pk,env){const{A,meta:m}=pk;this.A=A;this.m=m;this.env=env;this.nb=m.bones.length;this.I=Object.fromEntries(m.bones.map((b,i)=>[b,i]));this.H=m.head;this.T=m.tail;
    this.q=m.bones.map(()=>[0,0,0,1]);this.P=m.bones.map(()=>[0,0,0]);this.tb=this.nb+5;this.bone=new Float32Array(this.tb*12);this.pose=null;this.aw=0;this.hold=null;
    this.pos=[0,0,0];this.yaw=0;this.speed=0;this.phase=0;this.idle=0;this.lean=0;this.shield=0;this.t=0;this.tilt=0;this.turn=0;this.feet={L:{w:0},R:{w:0}};this.steps=[];this.hipz=null;
    const c=m.cloth;this.cl={};const mk=(n,o)=>{const s=c[n],N=s.nu*s.nv;this.cl[n]=new Cloth({name:n,nu:s.nu,nv:s.nv,closed:s.closed,P:A[n+'_x']||A[n+'_p'],X:A[n+'_x'],pin:A[n+'_pin'],full:s.full||new Array(s.nv).fill(1),s:s.s||[...Array(s.nv).keys()].map(i=>i/(s.nv-1)),gh:env.ground,...o});this.cl[n].tgt=new Float32Array(N*3);};
    if(c.skirt)mk('skirt',{mask:2,margin:.030,air:.13,damp:1.8,bend:.012,shear:.18});if(c.linen){mk('linen',{mask:2,margin:.026,air:.10,damp:2.2,bend:.10,shear:.25,iters:2});if(c.rings)mk('rings',{mask:2,margin:.050,air:.03,damp:2.6,bend:.18,shear:.35,iters:2});}if(c.cloak&&A.cloak_x)mk('cloak',{ease:1,mask:1,margin:.020,iters:2,air:.15,damp:1.1,bend:.16,shear:.3});else if(c.cloak)mk('cloak',{ease:1,mask:1,margin:.022,iters:2,air:.19,damp:.8,bend:.05,shear:.3,width:s=>.52+1.72*s});
    this.caps=new Float32Array(26*9);this.capsP=new Float32Array(26*9);this.nc=0;this.lookYaw=0;}
  clip(n,ph,once){const k=this.m.clips[n],N=k.n,f=once?clamp(ph,0,.9999)*(N-1):((ph%1)+1)%1*N,i=Math.floor(f)%N,j=once?Math.min(i+1,N-1):(i+1)%N,u=f-Math.floor(f);return{n,N,i,j,u,Q:this.A['q_'+n],R:this.A['r_'+n],C:this.A['c_'+n]};}
  // ---- actions laid over the walk: play('atk1',{rate,fade,mask,hold}); mask 'up' leaves the legs alone
  play(n,o={}){if(!this.m.clips[n])return null;const L=this.layers||(this.layers=[]);const k=this.m.clips[n],l={n,t:o.from||0,w:o.now?1:0,tw:o.w??1,rate:o.rate??1,fade:o.fade??.10,out:o.out??.18,loop:o.loop??k.loop,hold:!!o.hold,mask:o.mask||'all',end:o.end??1,dur:k.dur,slot:o.slot||(o.mask==='up'?'up':'main')};for(const q of L)if(q.slot===l.slot&&!q.bye){q.bye=1;q.out=l.fade;}L.push(l);return l;}
  stop(l,out){const L=this.layers||[];for(const q of L)if(!l||q===l||q.slot===l||q.n===l){q.bye=1;if(out)q.out=out;}}
  playing(n){return(this.layers||[]).find(l=>l.n===n&&!l.bye);}
  update(dt,inp){const E=this.env,m=this.m,I=this.I;this.t+=dt;const t=this.t,st=0,gust=E.gust(t),MT=this.mount;
    // ---- steering -------------------------------------------------------------
    const mag=Math.min(1,Math.hypot(inp.x,inp.y)),top=inp.top??(inp.run?6.4:inp.slow?1.45:3.9);let want=mag>.05?top*(mag<.6?.55:1):0;want*=E.pace?.()??1;const g0=E.ground(this.pos[0],this.pos[1]),fw=[Math.sin(this.yaw),Math.cos(this.yaw)],g1=E.ground(this.pos[0]+fw[0]*.7,this.pos[1]+fw[1]*.7),slope=(g1-g0)/.7;want*=clamp(1-.55*Math.max(slope,0),.45,1.05);
    const A=this.pose;if(this.frozen||A||MT)want=0;this.aw+=((A?1:0)-this.aw)*(1-Math.exp(-dt*(A?14:9)));
    this.speed+=(want-this.speed)*(1-Math.exp(-dt*(want>this.speed?7.5:10)));if(this.speed<.03&&!want)this.speed=0;let mvx=0,mvy=0,sa=0;
    if(mag>.05&&!this.frozen&&!A&&!MT){const a=inp.yaw+Math.atan2(inp.x,inp.y);let f=inp.face===undefined?a:inp.face;let d=wrap(f-this.yaw);const r=clamp(d*(inp.face===undefined?11:14),-11,11);this.turn+=(r-this.turn)*(1-Math.exp(-dt*22));this.dir=a;}else{if(inp.face!==undefined&&!A&&!MT){const r=clamp(wrap(inp.face-this.yaw)*10,-9,9);this.turn+=(r-this.turn)*(1-Math.exp(-dt*18));}else this.turn*=Math.exp(-dt*14);}
    this.yaw+=this.turn*dt;const dr=inp.face===undefined||mag<=.05?this.yaw:this.dir;this.sa=(this.sa||0)+wrap((inp.face===undefined||mag<=.05?0:wrap(this.dir-this.yaw))-(this.sa||0))*(1-Math.exp(-dt*12));sa=this.sa;const back=Math.abs(sa)>1.75;
    // ---- clip weights -----------------------------------------------------------
    const v=this.speed,LC=this.loco||(this.loco={}),ws=LC.walk?0:sm(4.7,6.0,v),wr=LC.walk?0:sm(1.75,3.1,v)*(1-ws),wm=sm(.05,.75,v),W={};const pw=(n,w)=>{W[n]=(W[n]||0)+w;};pw(LC.idle||'idle',1-wm);pw(LC.walk||(this.stroll?'stroll':'walk'),wm*(1-wr-ws));pw('run',wm*wr);pw('sprint',wm*ws);let stride=0,sw=0;for(const n in W){const k=m.clips[n];if(k.stride&&W[n]>.001){stride+=W[n]*k.stride;sw+=W[n];}}stride=sw>0?stride/sw:1.4;
    this.phase+=dt*(wm>.02?v/stride:0)*(back?-1:1);this.idle+=dt/m.clips[LC.idle||'idle'].dur;
    const px=this.pos[0],py=this.pos[1];let mx=Math.sin(dr)*v*dt,my=Math.cos(dr)*v*dt;if(this.push){mx+=this.push[0]*dt;my+=this.push[1]*dt;}if(MT){mx=my=0;}else if(E.collide&&(mx||my)){const c=E.collide(px+mx,py+my,.34,this);mx=c[0]-px;my=c[1]-py;}this.pos[0]+=mx;this.pos[1]+=my;this.moved=Math.hypot(mx,my);
    const S=[];for(const n in W)if(W[n]>.002)S.push([W[n],this.clip(n,n===(LC.idle||'idle')?this.idle:this.phase)]);
    // ---- blended pose in his own frame (y forward, z up) ----------------------------
    const nb=this.nb,q=this.q,P=this.P,smp=(c,b)=>{const a=(b*c.N+c.i)*4,d=(b*c.N+c.j)*4,Q=c.Q,g=Q[a]*Q[d]+Q[a+1]*Q[d+1]+Q[a+2]*Q[d+2]+Q[a+3]*Q[d+3]<0?-c.u:c.u,u=1-c.u;return[(Q[a]*u+Q[d]*g)/32767,(Q[a+1]*u+Q[d+1]*g)/32767,(Q[a+2]*u+Q[d+2]*g)/32767,(Q[a+3]*u+Q[d+3]*g)/32767];};
    for(let b=0;b<nb;b++){let o=[0,0,0,0];for(const[w,c]of S){const r=smp(c,b),s=o[0]*r[0]+o[1]*r[1]+o[2]*r[2]+o[3]*r[3]<0?-1:1;for(let k=0;k<4;k++)o[k]+=r[k]*w*s;}const l=1/Math.hypot(...o);q[b]=o.map(x=>x*l);}
    let root=[0,0,0],con=[0,0];for(const[w,c]of S){for(let k=0;k<3;k++)root[k]+=w*(c.R[c.i*3+k]*(1-c.u)+c.R[c.j*3+k]*c.u);for(let k=0;k<2;k++)con[k]+=w*(c.C[c.i*2+k]*(1-c.u)+c.C[c.j*2+k]*c.u)/255;}
    if(Math.abs(sa)>.02&&wm>.02){const s2=back?wrap(sa-Math.PI):sa,a=clamp(s2,-1.25,1.25)*wm,LG=this.legs||(this.legs=m.bones.map((b,i)=>/leg|foot|toe/.test(b)?1:b==='hips'?.72:b==='spine'?.30:0));for(let b=0;b<nb;b++)if(LG[b])q[b]=qmul(qax(0,0,1,-a*LG[b]),q[b],[]);}
    if(this.layers){const UP=this.upm||(this.upm=m.bones.map(b=>/leg|foot|toe|hips/.test(b)?0:b==='spine'?.55:1));this.layers=this.layers.filter(l=>{l.t+=dt*l.rate/l.dur;let done=0;if(!l.loop&&l.t>=l.end){if(!l.hold)l.bye=1;done=1;}const tg=l.bye?0:l.tw;l.w+=clamp(tg-l.w,-dt/Math.max(l.out,.01),dt/Math.max(l.fade,.01));if(l.bye&&l.w<=.001)return false;const c=this.clip(l.n,l.t,!l.loop),up=l.mask==='up',w=l.w*l.w*(3-2*l.w);for(let b=0;b<nb;b++){const k=w*(up?UP[b]:1);if(k>.001)q[b]=qnlerp(q[b],smp(c,b),k);}if(!up){for(let k=0;k<3;k++)root[k]+=(c.R[c.i*3+k]*(1-c.u)+c.R[c.j*3+k]*c.u-root[k])*w;for(let k=0;k<2;k++)con[k]+=((c.C[c.i*2+k]*(1-c.u)+c.C[c.j*2+k]*c.u)/255-con[k])*w;}return true;});}
    if(this.fist)for(const s in this.fist){const c=this.fist[s];if(!c)continue;const ha=I['hand.'+s],f1=I['fing.'+s],f2=I['fin2.'+s],sg=s==='R'?1:-1,G=this.fx||(this.fx={}),ax=G[s]||(G[s]=(()=>{const rd=norm(sub(this.T[ha],this.H[ha])),rn=norm([-.86*sg,-.36,-.36]),y=norm(sub(rn,mul(rd,dot(rd,rn))));return cross(rd,y);})());q[f1]=qmul(q[ha],qax(ax[0],ax[1],ax[2],c*.75),[]);q[f2]=qmul(q[ha],qax(ax[0],ax[1],ax[2],c*1.55),[]);}
    // ---- wind: he leans into it, tucks his head, lifts an arm in front of his eyes ----------
    const cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),wl=[E.windDir[0]*cy-E.windDir[1]*sy,E.windDir[0]*sy+E.windDir[1]*cy];     // wind direction in his frame
    const push=clamp(.25+.75*gust,0,2)*(1+1.2*st);this.tilt+=(push-this.tilt)*(1-Math.exp(-dt*2.6));const la=(.030+.075*this.tilt)*(.12+.88*wm+.5*st*(1-wm))*(1+.25*st),lf=-wl[1]*la*.5+(slope>0?slope*.35:slope*.18)*wm,ls=-wl[0]*la*.4+clamp(this.turn*v*.016,-.20,.20);
    const LW={hips:.40,spine:.72,chest:1,neck:1,head:.70,'clav.L':1,'clav.R':1,'uarm.L':.6,'uarm.R':.6,'farm.L':.45,'farm.R':.45,'hand.L':.45,'hand.R':.45,pack:1};
    for(const n in LW){const w=LW[n],b=I[n],a=qmul(qax(0,1,0,ls*w),qax(1,0,0,-lf*w),[]);q[b]=qmul(a,q[b],[]);}
    const br=Math.sin(t*1.55),st0=1-wm;q[I.chest]=qmul(qax(1,0,0,.010*br*st0),q[I.chest],[]);
    // the head: measured where the clip points it, then turned the rest of the way, neck and shoulders sharing the work
    const LK=this.gaze,lw=this.lookW=(this.lookW||0)+((LK?1:0)-(this.lookW||0))*(1-Math.exp(-dt*5));if(LK)this.lg=LK;if(lw>.01&&this.lg){const hf=qrot(q[I.head],[0,1,0]),hY=Math.atan2(hf[0],hf[1]),hP=Math.asin(clamp(hf[2],-1,1)),G0=this.lg,dx=G0[0]-this.pos[0],dy=G0[1]-this.pos[1],D=Math.hypot(dx,dy)+1e-3,ey=this.P[I.head][2]+.10,ty=clamp(wrap(Math.atan2(dx,dy)-this.yaw),-1.25,1.25),tp=clamp(Math.atan2(G0[2]-ey,D),-.55,.45),k=1-Math.exp(-dt*7);this.gy=(this.gy||0)+(ty-hY-(this.gy||0))*k;this.gp=(this.gp||0)+(tp-hP-(this.gp||0))*k;const y=this.gy*lw,p=this.gp*lw;for(const[n,ky,kp]of[['chest',.14,.05],['neck',.45,.40],['head',1,1]])q[I[n]]=qmul(qmul(qax(0,0,1,-y*ky),qax(1,0,0,p*kp),[]),q[I[n]],[]);for(const s of['L','R'])for(const n of['clav.','uarm.','farm.','hand.','fing.','fin2.'])if(I[n+s]!==undefined)q[I[n+s]]=qmul(qax(0,0,1,-y*.12),q[I[n+s]],[]);}
    const sh=E.shield(t);this.shield+=(sh-this.shield)*(1-Math.exp(-dt*3.2));if(this.shield>.01){const w=this.shield,cq=q[I.chest],j=.03*Math.sin(t*7.3)+.02*Math.sin(t*11.9),aim=(n,d,k)=>{const b=I[n],r=sub(this.T[b],this.H[b]),e=qbetween(r,qrot(cq,d));q[b]=qnlerp(q[b],e,k);};
      aim('uarm.R',[.42,.60+j,.02+j],w);aim('farm.R',[-.74,.30,.60+j],w);const b=I['hand.R'],r=sub(this.T[I['farm.R']],this.H[I['farm.R']]);q[b]=qnlerp(q[b],qmul(qax(1,0,0,-.2),qbetween(r,qrot(cq,[-.74,.30,.60])),[]),w);}
    if(A){const lean=(L,a)=>{if(a)for(const b of L)q[b]=qmul(qax(1,0,0,-a),q[b],[]);},spin=(L,a)=>{if(a)for(const b of L)q[b]=qmul(qax(0,0,1,-a),q[b],[]);},U=this.up||(this.up=[4,3,2,1,0].map(n=>[...Array(nb).keys()].filter(b=>{for(let k=b;k>=0;k=m.parent[k])if(k===n)return n||!/leg|foot|toe/.test(m.bones[b]);return false;})));
      const h=A.hd||[0,0,0];lean(U[0],(h[0]||0)*.65);spin(U[0],(h[1]||0)*.6);lean(U[1],(h[0]||0)*.35);spin(U[1],(h[1]||0)*.4);if(h[2])for(const b of U[0])q[b]=qmul(qax(0,1,0,h[2]),q[b],[]);lean(U[2],A.ch||0);spin(U[2],A.tw||0);lean(U[3],A.sp||0);lean(U[4],A.pi||0);}
    // Wall-relative torso and alternating knee plants. No airborne clip or turn inertia.
    const climbing=this.climbing
    if(climbing){
      const {w,pull}=climbing
      root[0]*=1-w;root[1]*=1-w
      for(const n in LW){
        const b=I[n],pitch=n==='head'?-.17+.54*pull:(.26+.73*pull)*LW[n]
        q[b]=qnlerp(q[b],qax(1,0,0,-pitch),w)
      }
      con.fill(0)
    }
    // ---- to the world, hips over the ground -------------------------------------------------
    const yq=MT?.q||qax(0,0,1,-this.yaw);for(let b=0;b<nb;b++)q[b]=qmul(yq,q[b],[]);const rw=qrot(yq,root),X=this.pos[0]+rw[0],Y=this.pos[1]+rw[1];
    // Ease out of the last stride into a relaxed stance. Work in body space so
    // changing heading never leaves an ankle pinned on the wrong side of a hip.
    const standing=m.warrior&&!A&&!MT&&!climbing&&!this.air&&(!LC.walk||LC.walk==='walk')&&LC.idle!=='crouch'
    const idleWeight=standing?(1-wm)*(1-Math.max(0,...(this.layers||[]).filter(l=>l.mask!=='up').map(l=>l.w))):0
    const stance=this.stance=standing?(this.stance??idleWeight)+(idleWeight-(this.stance??idleWeight))*(1-Math.exp(-dt*18)):0
    const ankles=stance>.001?[-1,1].map(side=>this.toW([.008+side*.131,-.098-side*.028,0])):null
    const gc=E.ground(X,Y)*.5+E.ground(X+fw[0]*.22,Y+fw[1]*.22)*.25+E.ground(X-fw[0]*.22,Y-fw[1]*.22)*.25;let hz=gc+root[2]-.012-Math.abs(slope)*.10*wm;if(ankles){
      const low=Math.min(...ankles.map(p=>E.ground(p[0],p[1])))
      hz+=stance*(.012+clamp(low-gc,-.09,.025))
    }
    this.hipz=this.hipz===null?hz:this.hipz+(hz-this.hipz)*(1-Math.exp(-dt*22));this.pos[2]=gc;
    P[0]=[X,Y,this.hipz+(this.air||0)];if(MT){P[0]=[...MT.at];this.hipz=MT.at[2];}if(A){const o=qrot(yq,[A.dx||0,A.dy||0,0]);P[0]=[X+o[0],Y+o[1],this.hipz+(A.dz||0)];if(A.hz!==undefined)P[0][2]+=(E.ground(P[0][0],P[0][1])+A.hz-P[0][2])*A.hw;}const drop=P[0][2]-this.hipz;const par=m.parent,Hd=this.H;for(let b=1;b<nb;b++){const p=par[b];const boneOffset=sub(Hd[b],Hd[p])
      if(m.warrior&&(b===I['uarm.R']||b===I['uarm.L'])){boneOffset[0]*=.755;boneOffset[2]-=.032}
      P[b]=add(P[p],qrot(q[p],boneOffset));}
    // ---- feet: locked while they carry weight, bent knees by two-bone IK ------------------------
    for(const s of['L','R']){const F=this.feet[s],k=s==='L'?0:1,ul=I['uleg.'+s],ll=I['lleg.'+s],fo=I['foot.'+s],to=I['toe.'+s],an=P[fo],lift=an[2]-(this.hipz-root[2]+.012+Math.abs(slope)*.10*wm-0)-Hd[fo][2]+.0;
      const c=con[k];if(c>.5&&!F.on){F.on=true;F.x=an[0];F.y=an[1];F.age=0;const fd=qrot(q[fo],[0,1,0]);if(v>.15||F.first===undefined)this.steps.push({x:an[0],y:an[1],yaw:Math.atan2(fd[0],fd[1]),side:s,run:wr});F.first=1;}else if(c<.35)F.on=false;
      if(this.air>.04)F.on=false;if(F.on){F.age+=dt;if(v<.05&&Math.hypot(F.x-an[0],F.y-an[1])>.13){F.on=false;}}
      F.w+=((F.on?1:0)-F.w)*(1-Math.exp(-dt*(F.on?30:16)));const w=F.w*(1-.6*wr),tx0=an[0]+((F.x??an[0])-an[0])*w,ty0=an[1]+((F.y??an[1])-an[1])*w;let tx=tx0,ty=ty0;
      if(ankles){
        tx+=(ankles[k][0]-tx)*stance;ty+=(ankles[k][1]-ty)*stance
        if(stance>.98){F.x=tx;F.y=ty}
      }
      const gz=E.ground(tx,ty);let tz=gz+Hd[fo][2]+Math.max(lift-drop,0)*(1-.7*F.w)-.022*F.w;
      if(ankles)tz+=(gz+Hd[fo][2]-.012-tz)*stance
      if(climbing){
        const {c,w,wave,edge}=climbing,sg=k?1:-1
        const rise=sm(.12,.58,c)*(1-sm(.58,.88,c))
        const f=this.dW([sg*.145,clamp(edge-.16,.045,.30)+rise*(k?.17:.04),0])
        tx+=(this.pos[0]+f[0]-tx)*w;ty+=(this.pos[1]+f[1]-ty)*w
        tz+=(P[0][2]-.675-sg*.145*wave*(1-c)+rise*(k?.44:.17)-tz)*w
        const foot=qmul(yq,qax(1,0,0,-.51*(1-rise)),[])
        q[fo]=qnlerp(q[fo],foot,w);q[to]=qnlerp(q[to],foot,w)
      }
      const ft=MT?MT.feet[s]:this.hold&&this.aw>.002?(A&&A['f'+s])||this.hold[s]:null;if(ft){const w=MT?1:this.aw,z=ft.z??E.ground(ft.x,ft.y)+Hd[fo][2]-.022;tx+=(ft.x-tx)*w;ty+=(ft.y-ty)*w;tz+=(z-tz)*w;}const hp=P[ul],l1=len(sub(Hd[ll],Hd[ul])),l2=len(sub(Hd[fo],Hd[ll])),vv=sub([tx,ty,tz],hp);let d=len(vv);const mxl=(l1+l2)*(.988+.010*stance),soft=mxl*(.96+.033*stance);if(d>soft)d=mxl-(mxl-soft)*Math.exp(-(d-soft)/(mxl-soft));const dv=norm(vv),kn=P[ll];let pole=sub(kn,hp);pole=sub(pole,mul(dv,dot(pole,dv)));const ff=qrot(q[0],[0,1,0]);pole=add(norm(pole),mul(norm(sub(ff,mul(dv,dot(ff,dv)))),.7));if(ankles){
        // Use the foot heading as the bend direction when the leg is nearly straight.
        const axis=this.dW([k?.085:-.085,1,0])
        pole=add(mul(norm(pole),1-stance),mul(axis,stance))
      }
      if(climbing)pole=this.dW([k?.55:-.55,1,.1]);if(ft&&ft.k){const aw=MT?1:this.aw;pole=add(mul(norm(pole),1-ft.kw*aw),mul(norm(ft.k),ft.kw*aw*1.6));}pole=norm(sub(pole,mul(dv,dot(pole,dv))));
      const ca=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),sa=Math.sqrt(1-ca*ca),K=add(hp,add(mul(dv,l1*ca),mul(pole,l1*sa))),A2=add(hp,mul(dv,d));
      q[ul]=qmul(qbetween(sub(kn,hp),sub(K,hp)),q[ul],[]);q[ll]=qmul(qbetween(sub(an,kn),sub(A2,K)),q[ll],[]);P[ll]=K;P[fo]=A2;
      const e=.10,nx=-(E.ground(tx+e,ty)-E.ground(tx-e,ty))/(2*e),ny=-(E.ground(tx,ty+e)-E.ground(tx,ty-e))/(2*e),fd=qrot(q[fo],[0,1,0]),footYaw=ft&&ft.yaw!==undefined?ft.yaw:Math.atan2(fd[0],fd[1]),
        yw=footYaw+stance*wrap(this.yaw+(k?.085:-.085)-footYaw),flat=qmul(qbetween([0,0,1],[nx,ny,1]),qax(0,0,1,-yw),[]),fk=Math.max(sm(.55,1,c)*F.w*.92,ft?(MT?1:this.aw)*(ft.flat??1):0);q[fo]=qnlerp(q[fo],flat,fk);q[to]=qnlerp(q[to],flat,fk*.9);P[to]=add(A2,qrot(q[fo],sub(Hd[to],Hd[fo])));}
    if(A){this.arm('R',A.R);this.arm('L',A.L);}else if(this.over){if(this.over.L)this.arm('L',this.over.L);if(this.over.R)this.arm('R',this.over.R);}this.cloth(dt,st,gust);this.matrices();}
  // ---- actions: his own frame to the world and back; arms reach for a point, the hand closes around it --------
  toW(p){const c=Math.cos(this.yaw),s=Math.sin(this.yaw);return[this.pos[0]+p[0]*c+p[1]*s,this.pos[1]-p[0]*s+p[1]*c,this.pos[2]+p[2]];}
  toL(p){const c=Math.cos(this.yaw),s=Math.sin(this.yaw),x=p[0]-this.pos[0],y=p[1]-this.pos[1];return[x*c-y*s,x*s+y*c,p[2]-this.pos[2]];}
  dW(d){const c=Math.cos(this.yaw),s=Math.sin(this.yaw);return[d[0]*c+d[1]*s,-d[0]*s+d[1]*c,d[2]];}
  begin(){this.hold={};for(const s of['L','R']){const b=this.I['foot.'+s],F=this.feet[s],p=F.on?[F.x,F.y]:this.P[b],d=qrot(this.q[b],[0,1,0]);this.hold[s]={x:p[0],y:p[1],yaw:Math.atan2(d[0],d[1])};}}
  finish(){this.pose=null;for(const s of['L','R']){const F=this.feet[s],h=this.hold?.[s];if(h){F.on=true;F.x=h.x;F.y=h.y;F.w=1;}}}
  arm(s,g){if(!g||!(g.w>.002))return;const I=this.I,q=this.q,P=this.P,H=this.H,T=this.T,ua=I['uarm.'+s],fa=I['farm.'+s],ha=I['hand.'+s],f1=I['fing.'+s],f2=I['fin2.'+s],w=g.w,S=P[ua],l1=len(sub(H[fa],H[ua])),l2=len(sub(H[ha],H[fa])),A0=P[ha],K0=P[fa],t=g.world?g.p:this.toW(g.p);
    const W=add(A0,mul(sub(t,A0),w));let v=sub(W,S),d=len(v);const M=(l1+l2)*.992;if(d>M)d=M;if(d<.12)d=.12;const dv=norm(v);let pl=sub(K0,S);pl=norm(sub(pl,mul(dv,dot(pl,dv))));let e=this.dW(g.e);e=norm(sub(e,mul(dv,dot(e,dv))));pl=add(mul(pl,1-w),mul(e,w));pl=norm(sub(pl,mul(dv,dot(pl,dv))));
    const ca=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),sa=Math.sqrt(1-ca*ca),K=add(S,add(mul(dv,l1*ca),mul(pl,l1*sa))),A2=add(S,mul(dv,d));q[ua]=qmul(qbetween(sub(K0,S),sub(K,S)),q[ua],[]);q[fa]=qmul(qbetween(sub(A0,K0),sub(A2,K)),q[fa],[]);P[fa]=K;P[ha]=A2;
    const sg=s==='R'?1:-1,rd=norm(sub(T[ha],H[ha])),rn=norm([-.86*sg,-.36,-.36]),D=g.world?g.d:this.dW(g.d),N=g.world?g.n:this.dW(g.n),fr=(a,b)=>{const x=norm(a),y=norm(sub(b,mul(x,dot(x,b))));return[x,y,cross(x,y)];},a=fr(rd,rn),b=fr(D,N),m=[0,1,2].map(i=>[0,1,2].map(j=>b[0][i]*a[0][j]+b[1][i]*a[1][j]+b[2][i]*a[2][j]));
    q[ha]=qnlerp(q[ha],qmat(m),w);const ax=a[2],c=(g.c??.5)*w,q1=qmul(q[ha],qax(ax[0],ax[1],ax[2],c*1.0),[]),q2=qmul(q[ha],qax(ax[0],ax[1],ax[2],c*2.0),[]);P[f1]=add(A2,qrot(q[ha],sub(H[f1],H[ha])));q[f1]=qnlerp(q[ha],q1,1);P[f2]=add(P[f1],qrot(q[f1],sub(H[f2],H[f1])));q[f2]=q2;}
  // the spare slots: the waterskin hangs at his hip or lies in his hands; bucket and rope appear only at a well
  extras(){const o=this.nb*12,B=this.bone,A=this.pose,hp=this.q[0],n0=[.217,-.174,1.150];let qs=hp,p=this.at('hips',n0);if(A?.skin){const k=A.skin,b=norm(this.dW(k.b)),t=qmul(qmul(qbetween([0,0,-1],b),qax(0,0,1,-this.yaw+(k.roll||0)),[]),[0,0,0,1],[]);qs=qnlerp(hp,t,k.w);p=add(p,mul(sub(k.world?k.N:this.toW(k.N),p),k.w));}
    const put=(i,q,p,h,s=[1,1,1])=>{const[x,y,z,w]=q,m=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)];for(let r=0;r<3;r++){for(let c=0;c<3;c++)B[o+i*12+r*4+c]=m[r*3+c]*s[c];B[o+i*12+r*4+3]=p[r]-(m[r*3]*s[0]*h[0]+m[r*3+1]*s[1]*h[1]+m[r*3+2]*s[2]*h[2]);}};
    put(0,qs,p,n0);B.fill(0,o+12,o+60);if(A?.letter)put(4,qbetween([0,0,1],A.letter.up),A.letter.at,[0,0,1.30],[1.2,1.2,1.35]);const W=A?.well||this.bucket;if(W){put(1,qmul(qbetween([0,0,1],W.up||[0,0,1]),qax(0,0,1,W.spin||0),[]),W.at,[0,0,1.36]);[W.r1,W.r2].forEach((r,i)=>{if(!r||len(sub(r[1],r[0]))<.02)return;const d=sub(r[1],r[0]);put(2+i,qbetween([0,0,1],d),r[0],[0,0,1.0],[1,1,len(d)/.5]);});}}
  matrices(){const B=this.bone;for(let b=0;b<this.nb;b++){const[x,y,z,w]=this.q[b],H=this.H[b],P=this.P[b],m=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],o=b*12;for(let r=0;r<3;r++){B[o+r*4]=m[r*3];B[o+r*4+1]=m[r*3+1];B[o+r*4+2]=m[r*3+2];B[o+r*4+3]=P[r]-(m[r*3]*H[0]+m[r*3+1]*H[1]+m[r*3+2]*H[2]);}}this.extras();}
  at(b,p){b=this.I[b];return add(this.P[b],qrot(this.q[b],sub(p,this.H[b])));}
  skinCloth(n){const c=this.cl[n],bi=this.A[n+'_bi'],bw=this.A[n+'_bw'],P=this.A[n+'_p'],B=this.bone,o=c.tgt;for(let i=0;i<c.n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2];let X=0,Y=0,Z=0,S=0;for(let k=0;k<4;k++){const w=bw[i*4+k];if(w<.002)continue;S+=w;const m=bi[i*4+k]*12;X+=w*(B[m]*x+B[m+1]*y+B[m+2]*z+B[m+3]);Y+=w*(B[m+4]*x+B[m+5]*y+B[m+6]*z+B[m+7]);Z+=w*(B[m+8]*x+B[m+9]*y+B[m+10]*z+B[m+11]);}o[i*3]=X/S;o[i*3+1]=Y/S;o[i*3+2]=Z/S;}return o;}
  colliders(){const c=this.caps;let n=0;const A=(b,a,e,ra,rb,mask)=>{const p=this.at(b,a),q=this.at(b,e);c.set([p[0],p[1],p[2],q[0],q[1],q[2],ra,rb,mask],n*9);n++;},H=this.H,T=this.T,I=this.I;
    const Q=this.bulk||1,fit=this.m.warrior;for(const s of[-1,1]){A('hips',[s*.080,-.012,.90],[s*.072,-.005,1.08],fit?.103:.122,fit?.097:.108,3);A('chest',[s*.070,0,1.12],[s*.085*Q,-.012,1.36],.112*Q,.120*Q,1);A('chest',[s*.085,-.012,1.36],[s*.10*Q,-.02,1.455],.115*Q,.070*Q,1);}
    A('chest',[0,-.03,1.30],[0,-.01,1.50],.125*Q,.090*Q,5);
    for(const s of['L','R']){const u=I['uarm.'+s],f=I['farm.'+s],h=I['hand.'+s],a=I['uleg.'+s],l=I['lleg.'+s],o=I['foot.'+s];A('uarm.'+s,H[u],T[u],fit?.084:.066*Q,fit?.073:.060*Q,1);A('farm.'+s,H[f],T[f],.062,.058,1);A('hand.'+s,H[h],T[I['fin2.'+s]],.060,.052,1);A('uleg.'+s,H[a],T[a],fit?.095:.098+(Q>1?.008:0),fit?.084:.078+(Q>1?.018:0),3);A('lleg.'+s,H[l],T[l],fit?.073:.074+(Q>1?.020:0),fit?.067:.066+(Q>1?.008:0),3);}
    const m=this.m,mid=add(m.hilt,mul(sub(m.tip,m.hilt),.38));A('hips',mid,m.tip,.030,.026,1);A('head',[0,.02,1.62],[0,.045,1.78],.10,.15,4);A('hips',add(m.skin,[0,0,-.10]),add(m.skin,[0,0,.08]),.03,.03,1);this.nc=n;}
  skirtField(){const c=this.cl.skirt||this.cl.rings,nu=c.nu,nv=c.nv,x=c.x,K=36,F=this.sf||(this.sf={K,nv,cx:new Float32Array(nv),cy:new Float32Array(nv),z:new Float32Array(nv),r:new Float32Array(nv*K)});for(let i=0;i<nv;i++){let a=0,b=0,z=0;for(let j=0;j<nu;j++){const k=(i*nu+j)*3;a+=x[k];b+=x[k+1];z+=x[k+2];}a/=nu;b/=nu;z/=nu;F.cx[i]=a;F.cy[i]=b;F.z[i]=z;const R=F.r.subarray(i*K,i*K+K);R.fill(0);for(let j=0;j<nu;j++){const k=(i*nu+j)*3,dx=x[k]-a,dy=x[k+1]-b,r=Math.hypot(dx,dy),q=Math.floor((Math.atan2(dy,dx)/6.28319+.5)*K)%K;for(let e=-1;e<=1;e++){const m=(q+e+K)%K;if(r>R[m])R[m]=r;}}}return F;}
  cloth(dt,st,gust){this.matrices();dt+=this.cdt||0;if(this.still){this.cdt=0;for(const n in this.cl){const c=this.cl[n],g=this.skinCloth(n);c.x.set(g);c.p.set(g);c.tp.set(g);c.v.fill(0);c.placed=true;c.first=false;}this.nc=0;return;}if(dt<(this.lazy?.032:.0115)){this.cdt=dt;return;}this.cdt=0;this.capsP.set(this.caps);const had=this.nc;this.colliders();if(!had)this.capsP.set(this.caps);const E=this.env,t=this.t,D=E.windDir,gx=this.pos[0],gy=this.pos[1];let gm=this.pos[2];for(let i=0;i<8;i++){const a=i*.7854,r=i&1?.8:.45,z=E.ground(gx+Math.cos(a)*r,gy+Math.sin(a)*r);if(z>gm&&z<this.pos[2]+1.2)gm=z;}const V=E.windSpeed(t),up=.10+.22*st,wind=(x,y,z,o)=>{const a=Math.sin(x*2.1+y*1.3-t*6.1)+.6*Math.sin(x*4.3-y*3.7+z*2.9-t*9.7),b=Math.sin(y*2.6+z*3.1-t*7.3)+.6*Math.sin(x*5.1+z*4.4-t*11.3),k=V*.16;o[0]=D[0]*V+k*a;o[1]=D[1]*V+k*b;o[2]=V*up*(.6+.4*Math.sin(t*2.3))+k*.7*Math.sin(x*3.3+y*2.2+t*8.1);};
    for(const n in this.cl){const c=this.cl[n],g=this.skinCloth(n);if(c.first&&!c.placed){c.x.set(g);c.p.set(g);c.placed=true;}if(n==='cloak'&&(this.cl.skirt||this.cl.rings)){c.field=this.skirtField();const low=clamp((.92-(this.P[0][2]-this.pos[2]))/.3,0,1);c.margin=.022+.046*low;}c.step(Math.min(dt,.034),g,this.caps,this.capsP,this.nc,wind,gm,this.m.cloth.linen?(n==='rings'?(dt>.02?3:2):dt>.02?5:3):n==='cloak'?(dt>.02?6:4):(dt>.02?5:this.sub||4));}}
  teleport(x,y,yaw){this.pos=[x,y,this.env.ground(x,y)];this.yaw=yaw;this.speed=0;this.stance=undefined;this.hipz=null;this.nc=0;this.feet={L:{w:0},R:{w:0}};for(const n in this.cl){const c=this.cl[n];c.first=true;c.placed=false;c.v.fill(0);}}
}
