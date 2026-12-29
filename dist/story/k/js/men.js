// Everyone who moves through Kufa: footing, falls, climbing, sword work, guards who look and listen, townspeople with errands.
import{ground,V3}from'./core.js';import{clamp,sm,wrap}from'./char.js';
const PI=Math.PI,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),rnd=(a,b)=>a+(b-a)*Math.random(),pick=a=>a[Math.floor(Math.random()*a.length)];
export const world={K:null,S:null,men:[],foes:[],friends:[],snd:null,fx:null,hero:null,night:0,gust:.3,tok:0,jobs:[],alarm:null};const w=world;
export const mkEnv=()=>{const e={m:null,ground(x,y){const m=e.m,g=ground(x,y),z=m?m.z:0,f=w.K.floorAt(x,y,z+(m&&m.up?m.T.air||0:0));return m&&!m.up&&f<g+z-.55?g+z:f;},storm:()=>0,gust:()=>w.gust,windDir:[.86,-.51],windSpeed:()=>1.1+w.S.storm*6,shield:()=>0,pace:()=>1,collide(x,y,r){const m=e.m;return m&&m.ghost?[x,y]:w.K.collide(x,y,r,m?m.z+(m.T.air||0):0);}};return e;};
export class Man{
  constructor(P,env,o={}){this.P=P;this.T=P.T;env.m=this;this.env=env;this.o=o;this.z=0;this.vy=0;this.up=0;this.hp=this.max=o.hp||60;this.in={x:0,y:0,yaw:0};this.goal=null;this.face=null;this.look=null;this.t=Math.random()*9;this.act=null;this.skip=0;w.men.push(this);}
  get p(){return this.T.pos;}
  head(){return this.P.headPos?this.P.headPos():this.T.at('head',[0,.06,1.66]);}
  put(x,y,yaw,z=0){const T=this.T;if(T.climbing||this.act?.n==="climb"){T.over=T.climbing=null;T.frozen=this.ghost=0}this.z=z;this.up=0;T.air=0;T.teleport(x,y,yaw);T.pos[2]=this.env.ground(x,y);T.hipz=null;T.layers=[];this.goal=null;this.act=null;return this;}
  show(v){this.P.on=v;this.P.show?.(v);}
  go(x,y,o={}){return new Promise(r=>{const L=o.path===false?[[x,y]]:null;this.goal={x,y,top:o.top||1.45,near:o.near||.45,L,i:0,r,t:0};if(!L)w.jobs.push(()=>{const g=this.goal;if(!g||g.x!==x||g.y!==y)return;const q=w.K.path([this.p[0],this.p[1]],[x,y]);g.L=q&&q.length?q:[[x,y]];g.i=0;});});}
  halt(){const g=this.goal;this.goal=null;g?.r?.();}
  steer(dt){const g=this.goal,T=this.T;if(!g||!g.L)return null;g.t+=dt;let q=g.L[Math.min(g.i,g.L.length-1)];while(g.i<g.L.length-1&&dist(q,T.pos)<.75){g.i++;q=g.L[g.i];}const last=g.i>=g.L.length-1,d=dist(q,T.pos);if((last&&d<g.near)||g.t>90){this.goal=null;g.r?.();return null;}
    if(T.moved<.004&&T.speed>.3){g.st=(g.st||0)+dt;if(g.st>1.2){g.st=0;g.i=Math.min(g.i+1,g.L.length-1);}}else g.st=0;return{x:0,y:last?clamp(.35+d*.7,.3,1):1,yaw:Math.atan2(q[0]-T.pos[0],q[1]-T.pos[1]),top:g.top};}
  // one step for the body: walk, turn, look, then find out what is under the feet
  body(dt,inp){const T=this.T;T.fist=!T.climbing&&this.armed&&this.hp>0?{R:1}:null;const i=inp||this.steer(dt)||{x:0,y:0,yaw:0};if(this.face&&i.face===undefined&&!(Math.hypot(i.x,i.y)>.05)){const f=this.face.p||this.face;const a=typeof f==='number'?f:Math.atan2(f[0]-T.pos[0],f[1]-T.pos[1]);if(Math.abs(wrap(a-T.yaw))>.10)i.face=a;}
    const L=T.climbing?null:this.look;T.gaze=L?(L.head?L.head():L):null;if(this.P.look!==undefined||this.P.XF)this.P.look=T.gaze;const h0=T.hipz;this.P.update(dt,i);if(!this.ghost)this.footing(dt);}
  footing(dt){const T=this.T,K=w.K,x=T.pos[0],y=T.pos[1],h=K.h(x,y),air=T.air||0,lim=this.z+air+.62,nz=h<=lim?h:Math.min(this.z,h),d=nz-this.z;
    if(!this.ghost&&!this.mounted){let ax=0,ay=0;for(const m of w.men){if(m===this||!m.P.on||m.ghost||m.state==='out')continue;const dx=x-m.p[0],dy=y-m.p[1];if(Math.abs(dx)>.62||Math.abs(dy)>.62)continue;const q=Math.hypot(dx,dy);if(q<.62&&q>.001&&Math.abs(m.z-this.z)<1.2){const k=(.62-q)*(this===w.hero?.25:.55);ax+=dx/q*k;ay+=dy/q*k;}}if(ax||ay){const c=K.collide(x+ax,y+ay,.34,this.z+air);T.pos[0]=c[0];T.pos[1]=c[1];}}
    if(!this.up){if(d<-.55){this.up=1;this.vy=0;T.air=-d;T.hipz+=d;this.drop=-d;this.fallL=T.play('jump1',{fade:.18,out:.16,loop:true,slot:'main'});}this.z=nz;}
    else{if(d){T.air=Math.max(0,air-d);T.hipz+=d;this.z=nz;this.drop=Math.max(this.drop||0,T.air);}this.vy-=13.5*dt;T.air+=this.vy*dt;if(T.air<=0){T.air=0;this.up=0;if(this.fallL){this.fallL.bye=1;this.fallL=null;}this.land?.(this.vy);}}}
  jump(v=4.4){if(this.up||this.ghost)return;this.up=1;this.vy=v;this.drop=0;this.T.air=.01;this.fallL=this.T.play('jump1',{fade:.10,out:.16,loop:true,slot:'main'});}
  // Preserve the entry face even where a parapet rises behind the wall.
  ledge(rng=1.12,yaw=this.T.yaw){
    const [x,y]=this.p,K=w.K,z=this.z+(this.T.air||0)
    const ladder=K.ladd.find(l=>{
      const dx=l.w[0]-x,dy=l.w[1]-y
      return z<.6&&Math.abs(wrap(yaw-l.yaw))<.86&&Math.hypot(dx,dy)<1.02&&
        Math.abs(dx*Math.cos(l.yaw)-dy*Math.sin(l.yaw))<.42
    })
    if(ladder)yaw=ladder.yaw
    const limit=ladder?Math.max(4.4,ladder.h+1):4.4
    const probe=a=>{
      const fx=Math.sin(a),fy=Math.cos(a),at=d=>K.h(x+fx*d,y+fy*d)
      let d=.08
      while(d<=rng&&at(d)<=z+.62)d+=.04
      if(d>rng)return null
      let h=at(d)
      if(h-z>limit+.001)return null
      // Step past a shallow lip only if the landing is clear on the other side.
      for(let t=d+.08;t<=d+.72;t+=.08){
        const top=at(t)
        if(top<z+.4)break
        if(top-z>limit+.001)break
        h=Math.max(h,top)
      }
      for(const inset of [.65,.85,1.05,1.25,.45]){
        const far=d+inset,to=at(far),X=x+fx*far,Y=y+fy*far
        if(to>h+.12||to<z-.55||to<h-1.25&&h-z>2.3)continue
        if(K.collide(X,Y,.34,to)[2])continue
        if([-.18,.18].some(s=>K.h(X+fy*s,Y-fx*s)<to-.52))continue
        let blocked=false
        for(let t=d;t<far;t+=.06)if(at(t)>h+.12)blocked=true
        if(!blocked)return{d,h,H:h-z,to,far,yaw:a,over:to<h-.1}
      }
      return null
    }
    // Estimate the wall normal from the local height field. Do not swivel to a side wall.
    let g=probe(yaw)
    if(!g||ladder)return g
    const ex=x+Math.sin(yaw)*g.d,ey=y+Math.cos(yaw)*g.d
    let nx=0,ny=0
    for(let i=0;i<32;i++){
      const a=i*PI/16,dx=Math.sin(a),dy=Math.cos(a)
      if(K.h(ex+.31*dx,ey+.31*dy)>z+.62){nx+=dx;ny+=dy}
    }
    if(Math.hypot(nx,ny)>4){
      const a=Math.atan2(nx,ny)
      if(Math.abs(wrap(a-yaw))<.91){
        const straight=probe(a)
        if(straight&&Math.abs(straight.h-g.h)<.6)g=straight
      }
    }
    return g
  }
  climb(g){
    const T=this.T,yaw=g.yaw,fx=Math.sin(yaw),fy=Math.cos(yaw),[x,y]=T.pos
    const ex=x+fx*g.d,ey=y+fy*g.d,base=this.z,edge=ground(ex,ey),H=g.H
    const dur=.54+.41*H,reach=Math.min(1.43,H*.82),rise=H-reach
    const approach=Math.max(0,g.d-.43),grip=Math.min(.29,.34/dur),crest=1-Math.min(.67,.87/dur)
    this.ghost=1;this.up=0;this.look=null;this.ov=0;this.drawT=0
    T.layers=[];T.push=null;T.sa=T.turn=T.speed=T.lookW=0;T.frozen=1;T.yaw=yaw
    T.feet={L:{w:0},R:{w:0}}
    this.act={n:'climb',t:0,dur,f:t=>{
      const u=clamp(t/dur,0,1),a=sm(0,crest,u),c=clamp((u-crest)/(1-crest),0,1)
      // Stay outside the wall until the hips clear the rim, then travel forward.
      const k=approach*sm(0,grip,u)+(g.far-approach)*sm(.37,.99,c)
      T.yaw=yaw;T.turn=0;T.pos[0]=x+fx*k;T.pos[1]=y+fy*k
      const lift=rise*a+reach*sm(0,.78,c)+(g.to-g.h)*sm(.78,1,c)
      T.air=lift
      const w=sm(0,grip,u)*(1-sm(.72,1,c)),wave=Math.sin(rise*a*PI/.45),pull=sm(.02,.48,c)*(1-sm(.52,.98,c))
      T.climbing={w,wave,pull,c,edge:g.d-k,yaw}
      T.over={}
      for(const [side,q] of [['L',-1],['R',1]]){
        const gripZ=Math.min(H,lift+1.66+q*.17*wave)
        const onTop=sm(H-.14,H,gripZ)
        const depth=.11*onTop-.04
        T.over[side]={w:sm(0,grip,u)*(1-sm(.38,.74,c)),
          p:[ex+fx*depth+fy*q*.24,ey+fy*depth-fx*q*.24,edge+base+gripZ+.035],
          world:1,d:[fx*(.15+.8*onTop),fy*(.15+.8*onTop),1-onTop],
          n:[fx*(1-onTop),fy*(1-onTop),-onTop],e:[q*.65,-.65,-.75],c:.35}
      }
      if(u>=1){
        T.over=T.climbing=null;T.frozen=0;this.ghost=0;this.z=g.to
        T.hipz+=g.to-base;T.air=0;this.vy=0
        return true
      }
    }}
  }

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
