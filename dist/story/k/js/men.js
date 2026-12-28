// Everyone who moves through Kufa: footing, falls, climbing, sword work, guards who look and listen, townspeople with errands.
import{ground,V3}from'./core.js';import{clamp,sm,wrap}from'./char.js';
const PI=Math.PI,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),rnd=(a,b)=>a+(b-a)*Math.random(),pick=a=>a[Math.floor(Math.random()*a.length)];
export const world={K:null,S:null,men:[],foes:[],friends:[],snd:null,fx:null,hero:null,night:0,gust:.3,tok:0,jobs:[],alarm:null};const w=world;
export const mkEnv=()=>{const e={m:null,ground(x,y){const m=e.m,g=ground(x,y),z=m?m.z:0,f=w.K.floorAt(x,y,z+(m&&m.up?m.T.air||0:0));return m&&!m.up&&f<g+z-.55?g+z:f;},storm:()=>0,gust:()=>w.gust,windDir:[.86,-.51],windSpeed:()=>1.1+w.S.storm*6,shield:()=>0,pace:()=>1,collide(x,y,r){const m=e.m;return m&&m.ghost?[x,y]:w.K.collide(x,y,r,m?m.z+(m.T.air||0):0);}};return e;};
export class Man{
  constructor(P,env,o={}){this.P=P;this.T=P.T;env.m=this;this.env=env;this.o=o;this.z=0;this.vy=0;this.up=0;this.hp=this.max=o.hp||60;this.in={x:0,y:0,yaw:0};this.goal=null;this.face=null;this.look=null;this.t=Math.random()*9;this.act=null;this.skip=0;w.men.push(this);}
  get p(){return this.T.pos;}
  head(){return this.P.headPos?this.P.headPos():this.T.at('head',[0,.06,1.66]);}
  put(x,y,yaw,z=0){const T=this.T;this.z=z;this.up=0;T.air=0;T.teleport(x,y,yaw);T.pos[2]=this.env.ground(x,y);T.hipz=null;T.layers=[];this.goal=null;this.act=null;return this;}
  show(v){this.P.on=v;this.P.show?.(v);}
  go(x,y,o={}){return new Promise(r=>{const L=o.path===false?[[x,y]]:null;this.goal={x,y,top:o.top||1.45,near:o.near||.45,L,i:0,r,t:0};if(!L)w.jobs.push(()=>{const g=this.goal;if(!g||g.x!==x||g.y!==y)return;const q=w.K.path([this.p[0],this.p[1]],[x,y]);g.L=q&&q.length?q:[[x,y]];g.i=0;});});}
  halt(){const g=this.goal;this.goal=null;g?.r?.();}
  steer(dt){const g=this.goal,T=this.T;if(!g||!g.L)return null;g.t+=dt;let q=g.L[Math.min(g.i,g.L.length-1)];while(g.i<g.L.length-1&&dist(q,T.pos)<.75){g.i++;q=g.L[g.i];}const last=g.i>=g.L.length-1,d=dist(q,T.pos);if((last&&d<g.near)||g.t>90){this.goal=null;g.r?.();return null;}
    if(T.moved<.004&&T.speed>.3){g.st=(g.st||0)+dt;if(g.st>1.2){g.st=0;g.i=Math.min(g.i+1,g.L.length-1);}}else g.st=0;return{x:0,y:last?clamp(.35+d*.7,.3,1):1,yaw:Math.atan2(q[0]-T.pos[0],q[1]-T.pos[1]),top:g.top};}
  // one step for the body: walk, turn, look, then find out what is under the feet
  body(dt,inp){const T=this.T;T.fist=this.armed&&this.hp>0?{R:1}:null;const i=inp||this.steer(dt)||{x:0,y:0,yaw:0};if(this.face&&i.face===undefined&&!(Math.hypot(i.x,i.y)>.05)){const f=this.face.p||this.face;const a=typeof f==='number'?f:Math.atan2(f[0]-T.pos[0],f[1]-T.pos[1]);if(Math.abs(wrap(a-T.yaw))>.10)i.face=a;}
    const L=this.look;T.gaze=L?(L.head?L.head():L):null;if(this.P.look!==undefined||this.P.XF)this.P.look=T.gaze;const h0=T.hipz;this.P.update(dt,i);if(!this.ghost)this.footing(dt);}
  footing(dt){const T=this.T,K=w.K,x=T.pos[0],y=T.pos[1],h=K.h(x,y),air=T.air||0,lim=this.z+air+.62,nz=h<=lim?h:Math.min(this.z,h),d=nz-this.z;
    if(!this.ghost&&!this.mounted){let ax=0,ay=0;for(const m of w.men){if(m===this||!m.P.on||m.ghost||m.state==='out')continue;const dx=x-m.p[0],dy=y-m.p[1];if(Math.abs(dx)>.62||Math.abs(dy)>.62)continue;const q=Math.hypot(dx,dy);if(q<.62&&q>.001&&Math.abs(m.z-this.z)<1.2){const k=(.62-q)*(this===w.hero?.25:.55);ax+=dx/q*k;ay+=dy/q*k;}}if(ax||ay){const c=K.collide(x+ax,y+ay,.34,this.z+air);T.pos[0]=c[0];T.pos[1]=c[1];}}
    if(!this.up){if(d<-.55){this.up=1;this.vy=0;T.air=-d;T.hipz+=d;this.drop=-d;this.fallL=T.play('jump1',{fade:.18,out:.16,loop:true,slot:'main'});}this.z=nz;}
    else{if(d){T.air=Math.max(0,air-d);T.hipz+=d;this.z=nz;this.drop=Math.max(this.drop||0,T.air);}this.vy-=13.5*dt;T.air+=this.vy*dt;if(T.air<=0){T.air=0;this.up=0;if(this.fallL){this.fallL.bye=1;this.fallL=null;}this.land?.(this.vy);}}}
  jump(v=4.4){if(this.up||this.ghost)return;this.up=1;this.vy=v;this.drop=0;this.T.air=.01;this.fallL=this.T.play('jump1',{fade:.10,out:.16,loop:true,slot:'main'});}
  // a ledge in front of him: how high, how far
  ledge(rng=1.05){const T=this.T,fx=Math.sin(T.yaw),fy=Math.cos(T.yaw),K=w.K,z=this.z+(T.air||0);for(let d=.2;d<=rng;d+=.1){let h=K.h(T.pos[0]+fx*d,T.pos[1]+fy*d);if(h>z+.62){for(let q=d+.1,e=d+.85;q<=e;q+=.1){const h2=K.h(T.pos[0]+fx*q,T.pos[1]+fy*q);if(h2>h+.3&&h2-z<=4.4){h=h2;d=q;}}const e=K.h(T.pos[0]+fx*(d+.55),T.pos[1]+fy*(d+.55)),e2=K.h(T.pos[0]+fx*(d+.95),T.pos[1]+fy*(d+.95));if(h-z>4.4)return null;const thin=e<h-.5;return{d,h,H:h-z,over:thin,to:thin?Math.max(e,e2<h-.5?e2:e):h,far:thin?d+.95:d+.55};}}return null;}
  climb(g){const T=this.T,fx=Math.sin(T.yaw),fy=Math.cos(T.yaw),p0=[...T.pos],z0=this.z+(T.air||0),dur=g.H<1.35?.62:g.H<2.4?1.05:.75+g.H*.36,b=g.H<1.35?.25:.62,ex=p0[0]+fx*g.d,ey=p0[1]+fy*g.d,gr=ground(ex,ey);this.ghost=1;this.up=0;this.fallL&&(this.fallL.bye=1);T.frozen=1;const l=T.play(g.H<1.35?'jump0':'jump1',{fade:.12,out:.25,loop:g.H>=1.35,hold:true,slot:'main',rate:1.2});const zb=this.z;
    this.act={n:'climb',t:0,dur,f:(t)=>{const u=clamp(t/dur,0,1),a=clamp(u/b,0,1),c=clamp((u-b)/(1-b),0,1),ea=a*a*(3-2*a),ec=c*c*(3-2*c),zt=z0+Math.max(0,g.H-.95)*ea+Math.min(g.H,.95)*ec-(g.over?(g.h-g.to)*sm(.55,1,c):0),k=(g.d-.30)*ea+(g.far-(g.d-.30))*(g.over?c:sm(.25,1,c));T.pos[0]=p0[0]+fx*k;T.pos[1]=p0[1]+fy*k;T.air=zt-zb;const hw=sm(0,.12,u)*(1-sm(.72,.95,u)),pull=Math.sin(u*PI*(g.H>2.4?5:2))*.05;T.over={};for(const[s,q]of[['L',-1],['R',1]])T.over[s]={w:hw,p:[ex+fx*.06+fy*q*.23,ey+fy*.06-fx*q*.23,gr+(g.H>2.6&&a<.75?z0+1.95+(g.H-1.95)*a/.75+pull*q:g.h)+.015],world:1,d:[fx*.7,fy*.7,.55],n:[fx*.45,fy*.45,-.8],e:[q*.8,-.3,-.45],c:.35};T.gaze=null;
      if(u>=1){T.over=null;T.frozen=0;this.ghost=0;l&&(l.bye=1);const nz=g.over?g.to:g.h;this.z=nz;T.hipz+=nz-zb;T.air=0;if(g.over&&w.K.h(T.pos[0],T.pos[1])<nz-.6){}return true;}}};}
}
// ---------------------------------------------------------------- swordsmen
export class Fighter extends Man{
  constructor(P,env,o={}){super(P,env,o);this.team=o.team||2;this.kit=o.kit||'sword';this.armed=o.armed??(this.team===2);this.state=o.state||'post';this.home=null;this.see=0;this.cool=rnd(.4,1.6);this.side=Math.random()<.5?-1:1;this.stun=0;(this.team===2?w.foes:w.friends).push(this);}
  get alive(){return this.hp>0&&this.P.on;}
  yaw2(p){return Math.atan2(p[0]-this.p[0],p[1]-this.p[1]);}
  eyes(h,dt){const d=dist(this.p,h.p),dz=Math.abs(h.head()[2]-this.head()[2]);let k=0;if(d<24&&h.hp>0){const a=Math.abs(wrap(this.yaw2(h.p)-this.T.yaw-(this.scan||0))),rg=(w.night?13:18)*(h.low?.55:1)*(h.T.speed>3.6?1.25:1);if(a<1.0&&d<rg||d<1.4){const e=this.head(),t=h.head();if(w.K.ray(e,[t[0],t[1],t[2]-.25],.04)>=.98)k=clamp(1.7-d/rg,.35,1.7);}if(!h.low&&h.T.speed>3.2&&d<6&&dz<2.5)k=Math.max(k,.7);}
    this.see=clamp(this.see+(k>0?k*dt/.75:-dt*.28),0,1);if(k>0)this.last=[h.p[0],h.p[1]];return this.see;}
  alert(p){if(this.state==='fight'||!this.alive)return;this.state='fight';this.see=1;this.halt();this.last=p||this.last;this.seen=0;w.onAlert?.(this);}
  brain(dt){const T=this.T,h=w.hero;this.t+=dt;this.cool-=dt;if(this.torch&&w.night)T.over={L:{w:.96,p:[-.36,.30,1.24],d:[.05,.96,.22],n:[.98,-.05,-.1],e:[-.8,-.3,-.5],c:.95}};else if(T.over&&this.tOff!==1){T.over=null;this.tOff=1;}if(this.stun>0){this.stun-=dt;return this.body(dt,{x:0,y:0,yaw:0});}
    if(this.act){const A=this.act;A.t+=dt;const r=A.f(A.t,dt);if(r===true)this.act=null;return this.body(dt,A.inp?A.inp():{x:0,y:0,yaw:0});}
    if(this.state==='out'){return this.body(dt,{x:0,y:0,yaw:0});}
    if(this.state!=='fight'){if(this.team===2&&!w.calm){const s=this.eyes(h,dt);if(s>=1){this.alert([h.p[0],h.p[1]]);w.shout?.(this);}else if(s>.35){this.look=h;if(!this.sus){this.sus=1;this.halt();w.onSus?.(this);}this.face=[...this.last];if(s>.6&&!this.goal&&dist(this.p,this.last)>2)this.go(this.last[0],this.last[1],{top:1.3,near:1.6});return this.body(dt);}else if(this.sus&&s<.05){this.sus=0;this.look=null;this.face=null;}}
      if(!this.goal&&!this.sus){if(this.beat){this.rest=(this.rest??1)-dt;this.scan=.7*Math.sin(this.t*.8);if(this.rest<0){this.bi=((this.bi||0)+1)%this.beat.length;const b=this.beat[this.bi];this.go(b[0],b[1],{top:1.25}).then(()=>{this.rest=rnd(2,5);});}}else if(this.home&&dist(this.p,this.home)>1.2)this.go(this.home[0],this.home[1],{top:1.6}).then(()=>{this.face=this.home[2];});else if(this.home){this.face=this.home[2]+.5*Math.sin(this.t*.35);}}else this.scan=0;return this.body(dt);}
    // --- the fight itself
    let tg=null,bd=1e9;const L=this.team===2?[h,...w.friends]:w.foes;for(const m of L){if(m.hp<=0||!m.P.on||m.gone)continue;let d=dist(this.p,m.p)+(Math.abs(m.z-this.z)>1.4?9:0);if(m===this.tg)d-=1.2;if(this.team===2&&m===h)d-=2.6;if(d<bd){bd=d;tg=m;}}this.tg=tg;if(!tg||bd>38){this.look=null;if(this.team===2&&!tg)this.state='post';if(this.team===1&&this.follow){const f=this.follow,d=dist(this.p,h.p);if(d>f.d&&!this.goal)this.go(h.p[0]+f.o[0],h.p[1]+f.o[1],{top:clamp(d*.8,1.6,5.2),near:1.2});}return this.body(dt);}
    const d=dist(this.p,tg.p),yaw=this.yaw2(tg.p),high=Math.abs(tg.z-this.z)>1.2;this.look=tg;
    if(d>6.5||high){this.rep=(this.rep||0)-dt;if(!this.goal||this.rep<0){this.rep=1.1;const q=high?[tg.p[0],tg.p[1]]:tg.p;if(high&&d<5){this.halt();}else this.go(q[0],q[1],{top:4.6,near:1.8});}if(high&&d<5){if(this.team===2&&tg===h&&(this.lost=(this.lost||0)+dt)>14){this.state='post';this.see=0;this.lost=0;this.sus=0;}return this.body(dt,{x:0,y:0,yaw:0,face:yaw});}return this.body(dt);}
    this.goal=null;this.lost=0;const reach=this.kit==='spear'?2.35:1.75;let x=0,y=0;const wantIn=this.tok||this.team===1&&this.cool<0;
    if(this.team===2&&tg===h&&!this.tok&&this.cool<0&&w.tok<(w.maxTok||2)&&!h.safe){this.tok=1;w.tok++;}const ring=wantIn?reach-.25:this.kit==='spear'?3.4:2.9;const e=d-ring;y=clamp(e*1.1,-1,1);if(Math.abs(e)<.25)y=0;if(!wantIn){x=this.side*.55;if((this.sw=(this.sw||rnd(1,3))-dt)<0){this.sw=rnd(1.2,3.2);if(Math.random()<.45)this.side*=-1;}}
    // keep apart from the others
    let ax=0,ay=0;for(const m of w.men){if(m===this||!m.P.on||m.hp<=0||m===tg)continue;const q=dist(m.p,this.p);if(q<1.25&&q>.01){ax+=(this.p[0]-m.p[0])/q*(1.25-q);ay+=(this.p[1]-m.p[1])/q*(1.25-q);}}const c=Math.cos(yaw),s=Math.sin(yaw);x+=(ax*c-ay*s)*1.6;y+=(ax*s+ay*c)*1.6;
    if((this.tok||this.team===1||tg!==h)&&this.cool<0&&d<reach+.15&&Math.abs(wrap(yaw-T.yaw))<.5){this.strike(tg);return this.body(dt,{x:0,y:0,yaw,face:yaw});}
    this.body(dt,{x:clamp(x,-1,1),y:clamp(y,-1,1),yaw,face:yaw,top:wantIn?3.1:1.7});}
  strike(tg){const T=this.T,big=Math.random()<.35,l=T.play('heavy',{rate:big?.40:.55,fade:.12,out:.22,slot:'main'}),dur=1.57,ht=.40;let hit=0;this.wind=1;w.onWind?.(this,tg);w.snd?.grunt?.(this,.5);
    this.act={n:'strike',t:0,inp:()=>({x:0,y:0,yaw:0,face:hit?undefined:this.yaw2(tg.p)}),f:(t)=>{const q=l?l.t*dur:9;if(q>.27&&!hit){l.rate=1.15;if(!this.lunged){this.lunged=1;const d=dist(this.p,tg.p),a=T.yaw,k=clamp((d-1.35)/.16,0,5);T.push=[Math.sin(a)*k,Math.cos(a)*k];w.snd?.swish?.(1,this.p);}}if(q>ht&&!hit){hit=1;T.push=null;this.wind=0;const d=dist(this.p,tg.p),a=Math.abs(wrap(this.yaw2(tg.p)-T.yaw));if(d<(this.kit==='spear'?2.7:2.15)&&a<.75&&Math.abs(tg.z-this.z)<1.1)tg.hurt(this,big?26:16,big);}
      if(!l||l.bye||q>1.05||t>4){if(l)l.bye=1;T.push=null;this.lunged=0;this.wind=0;this.release(rnd(1.1,2.6));return true;}}};}
  release(c){if(this.tok){this.tok=0;w.tok=Math.max(0,w.tok-1);}this.cool=c;}
  reel(s,n='hit2'){const T=this.T;this.act=null;this.wind=0;this.lunged=0;T.push=null;T.stop('main',.08);T.play(n,{fade:.05,out:.25,slot:'main'});this.stun=s;this.release(s+rnd(.3,1));}
  hurt(by,dmg,heavy){if(this.hp<=0)return;if(by!==w.hero){dmg*=this.team===2?.30:.45;if(this.team===2&&this.hp-dmg<8&&by!==w.hero&&this.tg===w.hero)dmg=Math.max(0,this.hp-8);}if(this.state!=='fight'&&this.team===2){dmg*=2.2;this.alert([by.p[0],by.p[1]]);}
    const front=Math.abs(wrap(this.yaw2(by.p)-this.T.yaw))<1.1;if(front&&!heavy&&this.stun<=0&&!this.act&&Math.random()<(this.kit==='sword'?.42:.22)&&this.team===2){this.T.play('blockhit',{mask:'up',fade:.05,out:.2,slot:'up'});w.snd?.clang?.(this.p,.8);w.fx?.spark(this,by);this.shove(by,1.6,.14);by.onBlocked?.(this);return;}
    this.hp-=dmg;w.snd?.hit?.(this.p,heavy);w.fx?.dust(this,by);this.shove(by,heavy?4.2:2.4,.16);if(this.hp<=0)return this.end(by);if(heavy||this.stun>0||Math.random()<.75)this.reel(heavy?1.1:.55,heavy?'hit2':'hit1');}
  shove(by,v,t){const a=Math.atan2(this.p[0]-by.p[0],this.p[1]-by.p[1]),T=this.T;T.push=[Math.sin(a)*v,Math.cos(a)*v];w.after(t,()=>{T.push=null;});}
  end(by){const T=this.T;this.release(99);this.act=null;this.stun=0;this.state='out';this.look=null;if(this.torch){this.torch.on=0;this.torch=null;}T.gaze=null;this.wind=0;T.stop(null,.1);if(this.team===2&&Math.random()<.38){this.yielded=1;T.play('kneel',{fade:.2,hold:true,end:.42,rate:1.6,slot:'main'});this.armed=0;w.snd?.drop?.(this.p);w.onYield?.(this);}else{T.play('fall',{fade:.08,hold:true,end:.985,rate:1.35,slot:'main'});this.dropT=.7;}w.onDown?.(this,by);}
  quiet(){const T=this.T;this.hp=0;this.end({p:w.hero.p});}
}
// ---------------------------------------------------------------- the people of the town
export class Townsman extends Man{
  constructor(P,env,job,o={}){super(P,env,{hp:40,...o});this.job=job;this.wait=rnd(0,4);}
  brain(dt){const T=this.T,h=w.hero,d=h?dist(this.p,h.p):99;this.t+=dt;const J=this.job;
    if(w.panic&&J!=='still'){if(!this.fled){this.fled=1;this.halt();this.T.stop(null,.3);const q=J.home||[this.p[0]+rnd(-20,20),this.p[1]+rnd(-20,20)];this.go(q[0],q[1],{top:4.2,near:1}).then(()=>{this.show(false);});}return this.body(dt);}
    if(J.k==='walk'){if(!this.goal){this.wait-=dt;if(this.wait<0){this.wait=rnd(2,7);const q=pick(J.nodes);if(dist(q,this.p)>5)this.go(q[0]+rnd(-.8,.8),q[1]+rnd(-.8,.8),{top:rnd(1.0,1.45),near:.7}).then(()=>{if(Math.random()<.4){this.chat=T.play(pick(['talk','arms','lean','yes','no']),{fade:.5,out:.5,loop:true,slot:'main'});}});}}else if(this.chat){this.chat.bye=1;this.chat=null;}
      let i=this.steer(dt);if(i&&d<1.5&&h.T.speed<4){const a=wrap(Math.atan2(h.p[0]-this.p[0],h.p[1]-this.p[1])-i.yaw);if(Math.abs(a)<1.2){i.yaw+=a>0?-.9:.9;i.top*=.6;}}this.look=d<3.2&&d>.5?h:null;return this.body(dt,i||{x:0,y:0,yaw:0});}
    if(!this.pl){this.pl=1;T.play(J.clip||'talk',{fade:.3,loop:true,slot:'main',rate:rnd(.85,1.1),from:Math.random()});}
    this.look=d<4.5?h:J.look||null;return this.body(dt,{x:0,y:0,yaw:0});}
  hurt(){}
}
