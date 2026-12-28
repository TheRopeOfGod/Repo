// What the men do with their bodies. Every function takes seconds and returns a pose; lengths are metres in his own frame: x right, y ahead, z up.
import{clamp,sm}from'./char.js';
const lerp=(a,b,u)=>Array.isArray(a)?a.map((v,i)=>v+(b[i]-v)*u):a+(b-a)*u;
export const K=(t,...k)=>{if(t<=k[0])return k[1];for(let i=2;i<k.length;i+=2)if(t<k[i]){const u=(t-k[i-2])/(k[i]-k[i-2]);return lerp(k[i-1],k[i+1],u*u*(3-2*u));}return k[k.length-1];};
const nz=a=>{const l=1/(Math.hypot(...a)+1e-9);return a.map(v=>v*l);};
export const grip=(g,d,n,o={})=>{d=nz(d);const k=n[0]*d[0]+n[1]*d[1]+n[2]*d[2];n=nz([n[0]-d[0]*k,n[1]-d[1]*k,n[2]-d[2]*k]);const a=o.a??.085,b=o.b??.032;return{w:o.w??1,p:[g[0]-d[0]*a-n[0]*b,g[1]-d[1]*a-n[1]*b,g[2]-d[2]*a-n[2]*b],d,n,e:o.e||[0,0,-1],c:o.c??.5,world:o.world};};
export const env=(t,a,b,e=.3)=>sm(a,a+e,t)*(1-sm(b-e,b,t));
// one cut with the sickle: reach, gather, sweep, lay it down. u runs 0..1, k = how deep he bends
export const swing=(u,o={})=>{const b=o.bend??1,G=K(u,0,[.58,.34,.62],.22,[.70,.50,.42],.46,[.10,.86,.34],.60,[-.10,.62,.42],1,[.58,.34,.62]),yaw=K(u,0,.5,.22,.75,.46,-.35,.60,-.85,1,.5),d=[Math.sin(yaw)*.25,Math.cos(yaw)*.12,-1],n=[-Math.cos(yaw),Math.sin(yaw),-.10],L=K(u,0,[-.24,.56,.74],.22,[-.12,.80,.60],.46,[-.16,.74,.62],.60,[-.34,.62,.70],1,[-.24,.56,.74]);
  return{sp:.36*b,ch:.24*b,pi:.30*b+.05*Math.sin(u*6.28),tw:K(u,0,.12,.22,.34,.46,-.10,.60,-.34,1,.12),dz:-.13*b-.03*Math.sin(u*6.28),dy:-.08*b,hd:[-.30*b,0,0],R:grip(G,d,n,{c:.95,e:[.7,-.3,-.4]}),L:grip(L,[.62,.72,-.25],[.35,-.25,-.9],{c:.7+.25*sm(.15,.4,u),e:[-.8,-.2,-.4]})};};
// drawing and holding a bow. k = how far it is drawn, p = pitch, y = yaw of the aim
export const bow=(k,p,y,w=1)=>{const D=[Math.sin(y)*Math.cos(p),Math.cos(y)*Math.cos(p),Math.sin(p)],S=[-.12,.02,1.47],G=[S[0]+D[0]*.68,S[1]+D[1]*.68,S[2]+D[2]*.68],H=[S[0]+D[0]*(.50-.40*k)+.10*k+.03,S[1]+D[1]*(.50-.40*k),S[2]+D[2]*(.50-.40*k)+.03*k];
  return{tw:.62*w+y*.5,ch:-.05-p*.35,sp:.03-p*.2,hd:[-.02-p*.45,-.50*w+y*.5,.06],dz:-.03,L:grip(G,D,[Math.cos(y),-Math.sin(y),0],{w,c:.80,e:[-.55,-.1,-.8],a:.075,b:.03}),R:grip(H,[-.22*k+D[0]*.8,.95,.05],[-.95,-.15,-.1],{w,c:.62,e:[.90,.42,-.16],a:.10,b:.01}),aim:{G,H,D}};};
// thrown off his feet, and up again
export const knocked=(t,o={})=>{const k=K(t,0,0,.34,1),u=o.up?sm(o.up,o.up+1.5,t):0,q=k*(1-u),b=t<.5?0:.03*Math.exp(-(t-.5)*5)*Math.abs(Math.sin((t-.5)*14));return{done:o.up&&t>o.up+1.6,pi:-1.28*q+.55*Math.sin(Math.PI*u),sp:.10*q,ch:.16*q,dy:-.62*q-.10,dz:-.80*q+.16*Math.sin(Math.PI*clamp(t/.34,0,1))*(1-u)+b-.12*Math.sin(Math.PI*u),hd:[.42*q,.25*q,0],R:grip([.62,-.55*q,.12+.75*(1-q)],[.4,-.5,-.6],[0,-.2,-1],{w:q,c:.25,e:[.6,.3,.2]}),L:grip([-.58,-.45*q,.12+.75*(1-q)],[-.4,-.5,-.6],[0,-.2,-1],{w:q,c:.25,e:[-.6,.3,.2]})};};
export const kneel=(w,look=0)=>({dz:-.50*w,dy:-.10*w,pi:.34*w,sp:.28*w,ch:.16*w,hd:[.36*w,look,0],R:grip([.16,.62,.36],[-.2,.8,-.5],[-.35,-.1,-.9],{w:w*.95,c:.22,e:[.7,-.3,-.3]}),L:grip([-.30,.34,.56],[.3,.85,-.4],[.1,-.1,-1],{w:w*.9,c:.3,e:[-.8,-.2,-.2]})});
// small gestures while he talks
export const GEST={none:()=>({}),
  open:(w,t)=>({R:grip([.36,.42+.02*Math.sin(t*2),1.10+.02*Math.sin(t*2.7)],[.25,.92,.25],[-.25,-.20,.95],{w,c:.18,e:[.5,-.5,-.7]})}),
  belt:(w)=>({L:grip([-.17,.17,1.06],[.72,.30,-.62],[.45,-.85,.0],{w,c:.55,e:[-.85,-.25,-.25]})}),
  belts:(w)=>({L:grip([-.17,.17,1.06],[.72,.30,-.62],[.45,-.85,.0],{w,c:.55,e:[-.85,-.25,-.25]}),R:grip([.17,.17,1.06],[-.72,.30,-.62],[-.45,-.85,.0],{w,c:.55,e:[.85,-.25,-.25]})}),
  point:(w,t)=>({R:grip([.42,.58,1.24],[.45,.88,.02],[-.55,.0,-.75],{w,c:.12,e:[.5,-.4,-.7]})}),
  chest:(w)=>({R:grip([.02,.205,1.33],[-.85,.12,.32],[0,-1,.1],{w,c:.12,e:[.75,.1,-.65]})}),
  stop:(w)=>({R:grip([.30,.60,1.38],[.05,.25,.95],[-.05,1,-.1],{w,c:.05,e:[.6,-.2,-.7]})}),
  rub:(w,t)=>({R:grip([.05,.40,1.12+.02*Math.sin(t*9)],[-.6,.7,.2],[-.6,-.3,-.7],{w,c:.3,e:[.7,-.3,-.6]}),L:grip([-.05,.40,1.09-.02*Math.sin(t*9)],[.6,.7,.2],[.6,-.1,.8],{w,c:.3,e:[-.7,-.3,-.6]})})};
