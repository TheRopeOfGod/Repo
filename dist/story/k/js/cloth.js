// Position-based cloth on a grid (small-step solver). Used for the cloak, the skirt of the tunic and the loose end of the turban.
export class Cloth{
  constructor(o){Object.assign(this,o);const n=this.n=o.nu*o.nv;this.x=new Float32Array(o.P);this.p=new Float32Array(o.P);this.v=new Float32Array(n*3);this.nr=new Float32Array(n*3);this.tg=new Float32Array(n*3);this.tp=new Float32Array(n*3);this.first=true;
    const id=(i,j)=>i*o.nu+(o.closed?(j+o.nu)%o.nu:j),C=[],P=o.P,D=(a,b)=>Math.hypot(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2]);
    const ru=[],rv=[];
    for(let i=0;i<o.nv;i++){let L=0,m=o.closed?o.nu:o.nu-1;for(let j=0;j<m;j++)L+=D(id(i,j),id(i,j+1));L=L/m*o.full[i];if(o.width)L=Math.max(L,o.width(o.s[i])/(o.nu-1));ru.push(L);rv.push(i?o.s[i]-o.s[i-1]:0);}
    if(o.X){const X=o.X,d=(a,b)=>Math.hypot(X[a*3]-X[b*3],X[a*3+1]-X[b*3+1],X[a*3+2]-X[b*3+2]);this.exact=d;}
    const add=(a,b,r,k)=>{if(o.X)r=this.exact(a,b)*(k===2?.995:1.002);if(o.pin[a]>.98&&o.pin[b]>.98)return;C.push(a,b,r,k)};
    for(let i=0;i<o.nv;i++)for(let j=0;j<o.nu;j++){const e=o.closed||j<o.nu-1,e2=o.closed||j<o.nu-2,a=id(i,j);
      if(i<o.nv-1)add(a,id(i+1,j),rv[i+1],0);if(e)add(a,id(i,j+1),ru[i],0);
      if(e&&i<o.nv-1){const r=Math.hypot(rv[i+1],(ru[i]+ru[i+1])/2);add(a,id(i+1,j+1),r,1);add(id(i,j+1),id(i+1,j),r,1);}
      if(e2)add(a,id(i,j+2),ru[i]*2,2);if(i<o.nv-2)add(a,id(i+2,j),rv[i+1]+rv[i+2],2);}
    this.nc=C.length/4;this.ci=new Uint16Array(this.nc*2);this.cr=new Float32Array(this.nc);this.ck=new Float32Array(this.nc);
    const K=[1,o.shear??.35,o.bend??.045];for(let c=0;c<this.nc;c++){this.ci[c*2]=C[c*4];this.ci[c*2+1]=C[c*4+1];this.cr[c]=C[c*4+2];this.ck[c]=K[C[c*4+3]];}
    this.cell=ru.reduce((a,b)=>a+b)/ru.length*rv[1];this.id=id;}
  normals(){const{nu,nv,closed,x,nr}=this;for(let i=0;i<nv;i++)for(let j=0;j<nu;j++){const k=(i*nu+j)*3,jl=closed?(j+nu-1)%nu:Math.max(j-1,0),jr=closed?(j+1)%nu:Math.min(j+1,nu-1),a=(i*nu+jl)*3,b=(i*nu+jr)*3,c=(Math.max(i-1,0)*nu+j)*3,d=(Math.min(i+1,nv-1)*nu+j)*3;
      const ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],vx=x[d]-x[c],vy=x[d+1]-x[c+1],vz=x[d+2]-x[c+2];let X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx;const l=1/(Math.hypot(X,Y,Z)+1e-9);nr[k]=X*l;nr[k+1]=Y*l;nr[k+2]=Z*l;}}
  // targets: Float32Array of skinned positions; caps: flat [ax,ay,az,bx,by,bz,ra,rb,mask] previous and current
  step(dt,targets,caps,capsPrev,nCap,wind,groundH,sub=6){const{x,p,v,nr,pin,n,ci,cr,ck,nc}=this;if(this.first){this.tp.set(targets);this.first=false;}
    this.normals();const h=dt/sub,W=this.windA||(this.windA=new Float32Array(n*3)),w=[0,0,0],kw=this.air??.55,dmp=Math.exp(-(this.damp??1.1)*h);
    for(let i=0;i<n;i++){const k=i*3;wind(x[k],x[k+1],x[k+2],w);const rx=w[0]-v[k],ry=w[1]-v[k+1],rz=w[2]-v[k+2],d=rx*nr[k]+ry*nr[k+1]+rz*nr[k+2];let f=kw*d*Math.abs(d)*.36+kw*d*.5;f=Math.max(-95,Math.min(95,f));const t=.05*kw*Math.hypot(rx,ry,rz);
      W[k]=f*nr[k]+t*rx;W[k+1]=f*nr[k+1]+t*ry;W[k+2]=f*nr[k+2]+t*rz-9.81;}
    const cap=this._c||(this._c=new Float32Array(caps.length)),mask=this.mask;
    for(let s=1;s<=sub;s++){const a=s/sub;for(let i=0;i<nCap*9;i++)cap[i]=capsPrev[i]+(caps[i]-capsPrev[i])*a;
      for(let i=0;i<n;i++){const k=i*3;p[k]=x[k];p[k+1]=x[k+1];p[k+2]=x[k+2];const q=pin[i];
        if(q>.98){for(let c=0;c<3;c++)x[k+c]=this.tp[k+c]+(targets[k+c]-this.tp[k+c])*a;continue;}
        for(let c=0;c<3;c++){v[k+c]=(v[k+c]+W[k+c]*h)*dmp;x[k+c]+=v[k+c]*h;}
        if(q>0){const m=q*.55;for(let c=0;c<3;c++)x[k+c]+=(this.tp[k+c]+(targets[k+c]-this.tp[k+c])*a-x[k+c])*m;}}
      for(let it=0;it<(this.iters??2);it++)for(let c=0;c<nc;c++){const i=ci[c*2],j=ci[c*2+1],I=i*3,J=j*3,wi=pin[i]>.98?0:1,wj=pin[j]>.98?0:1,ws=wi+wj;if(!ws)continue;
        const dx=x[J]-x[I],dy=x[J+1]-x[I+1],dz=x[J+2]-x[I+2],l=Math.sqrt(dx*dx+dy*dy+dz*dz)+1e-9,g=(l-cr[c])/l*ck[c]/ws;x[I]+=dx*g*wi;x[I+1]+=dy*g*wi;x[I+2]+=dz*g*wi;x[J]-=dx*g*wj;x[J+1]-=dy*g*wj;x[J+2]-=dz*g*wj;}
      const mg=this.margin??.012;
      let bx0=1e9,bx1=-1e9,by0=1e9,by1=-1e9,bz0=1e9,bz1=-1e9;for(let i=0;i<n;i+=3){const k=i*3;if(x[k]<bx0)bx0=x[k];if(x[k]>bx1)bx1=x[k];if(x[k+1]<by0)by0=x[k+1];if(x[k+1]>by1)by1=x[k+1];if(x[k+2]<bz0)bz0=x[k+2];if(x[k+2]>bz1)bz1=x[k+2];}
      for(let c=0;c<nCap;c++){const o=c*9;if(!(cap[o+8]&mask))continue;{const q=.24;if(Math.max(cap[o],cap[o+3])<bx0-q||Math.min(cap[o],cap[o+3])>bx1+q||Math.max(cap[o+1],cap[o+4])<by0-q||Math.min(cap[o+1],cap[o+4])>by1+q||Math.max(cap[o+2],cap[o+5])<bz0-q||Math.min(cap[o+2],cap[o+5])>bz1+q)continue;}const ax=cap[o],ay=cap[o+1],az=cap[o+2],bx=cap[o+3]-ax,by=cap[o+4]-ay,bz=cap[o+5]-az,ra=cap[o+6]+mg,rb=cap[o+7]+mg,bb=1/(bx*bx+by*by+bz*bz+1e-9),R=Math.max(ra,rb);
        for(let i=0;i<n;i++){if(pin[i]>.98)continue;const k=i*3,px=x[k]-ax,py=x[k+1]-ay,pz=x[k+2]-az;let t=(px*bx+py*by+pz*bz)*bb;t=t<0?0:t>1?1:t;const dx=px-bx*t,dy=py-by*t,dz=pz-bz*t,d2=dx*dx+dy*dy+dz*dz;if(d2>=R*R)continue;const r=ra+(rb-ra)*t;if(d2>=r*r)continue;const d=Math.sqrt(d2)+1e-6,g=(r-d)/d*(this.ease?1-pin[i]:1);x[k]+=dx*g;x[k+1]+=dy*g;x[k+2]+=dz*g;
          const fr=.25;x[k]+=(p[k]-x[k])*fr*h*30;x[k+1]+=(p[k+1]-x[k+1])*fr*h*30;x[k+2]+=(p[k+2]-x[k+2])*fr*h*30;}}
      if(this.field){const F=this.field,K=F.K,nv=F.nv;for(let i=0;i<n;i++){if(pin[i]>.98)continue;const k=i*3,z=x[k+2];if(z>F.z[1]||z<F.z[nv-1]-.03)continue;let r=1;while(r<nv-1&&F.z[r]>z)r++;const dx=x[k]-F.cx[r],dy=x[k+1]-F.cy[r],d=Math.hypot(dx,dy)+1e-6,q=Math.floor((Math.atan2(dy,dx)/6.28319+.5)*K)%K,R=F.r[r*K+q]+.014;if(d<R&&d>R-.24){const g=Math.min((R-d),.03)/d;x[k]+=dx*g;x[k+1]+=dy*g;}}}
      const ih=1/h;for(let i=0;i<n;i++){const k=i*3;if(x[k+2]<groundH+.03){const gz=this.gh?this.gh(x[k],x[k+1])+.015:-1e9;if(x[k+2]<gz){x[k+2]=gz;x[k]+=(p[k]-x[k])*.5;x[k+1]+=(p[k+1]-x[k+1])*.5;}}
        for(let c=0;c<3;c++){let q=(x[k+c]-p[k+c])*ih;v[k+c]=q>14?14:q<-14?-14:q;}}}
    this.tp.set(targets);}
  shift(dx,dy,dz){for(let i=0;i<this.n;i++){const k=i*3;for(const A of[this.x,this.p,this.tp]){A[k]+=dx;A[k+1]+=dy;A[k+2]+=dz;}}}
}
