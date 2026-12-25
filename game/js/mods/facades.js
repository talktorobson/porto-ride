// The close-up dress of ordinary houses: granite surrounds, sashes, balconies, doors, eaves and the real shops of the street, on top of the painted windows.
import * as THREE from 'three';
import {rng,hash2,clamp} from '../lib.js';
import {houseStyle,wallGrid,splitWall,accentColour,TYPES} from '../style.js';
import {makeArt,makeRooms,Plaques,LAY} from './facades_art.js';
import {Signs,look,T as TR} from './facades_shops.js';
const CELL=60,PAINT=0,STONE=1,GLASS=2,TEX=3,CUT=4,CUTTEX=5,ROOF=6,PLAQ=7,IRON=8,DOOR=9,LAMP=10;
const FRONT=1,LEFT=2,RIGHT=4,TOP=8,BOTTOM=16,ALL=31,NB=15;   // sides of a box; the back is never drawn
const IRONS=[[26,26,28],[26,26,28],[26,26,28],[24,46,36],[24,46,36],[44,58,70],[196,194,186]],SASH=[[232,230,220],[232,230,220],[232,230,220],[236,234,228],[226,220,202],[38,70,54],[104,34,32],[82,54,36]];
const GRAN=[[236,232,224],[222,216,206],[246,243,236],[212,205,194]];

/** Collects quads given in wall coordinates: u along the wall, v up from the building's base, d out into the street. */
class Pen{
  constructor(){this.w=0;this.cap=1<<15;this.n=0;this.p=new Float32Array(this.cap*3);this.a=new Int8Array(this.cap*4);this.c=new Uint8Array(this.cap*4);this.t=new Uint16Array(this.cap*4)}
  start(x0,z0){this.n=0;this.x0=x0;this.z0=z0}
  grow(){this.cap*=2;for(const k of['p','a','c','t']){const o=this[k],q=new o.constructor(o.length*2);q.set(o);this[k]=q}}
  frame(ax,az,tx,tz,g,s){this.ax=ax-this.x0;this.az=az-this.z0;this.tx=tx;this.tz=tz;this.nx=tz;this.nz=-tx;this.g=g;this.s=s}
  vt(u,v,d,nu,nv,nd,k,c,m,s,t,l){if(this.n===this.cap)this.grow();const i=this.n*3,j=this.n*4;u*=this.s;this.p[i]=this.ax+this.tx*u+this.nx*d;this.p[i+1]=this.g+v;this.p[i+2]=this.az+this.tz*u+this.nz*d;
    this.a[j]=(this.tx*nu+this.nx*nd)*127;this.a[j+1]=nv*127;this.a[j+2]=(this.tz*nu+this.nz*nd)*127;this.a[j+3]=k;this.c[j]=c[0]*m;this.c[j+1]=c[1]*m;this.c[j+2]=c[2]*m;this.c[j+3]=255;this.t[j]=s*4096;this.t[j+1]=t*4096;this.t[j+2]=l;this.t[j+3]=this.w;this.n++}
  /** Facing the street, with a picture: s0,t0 at the upper left as seen from the street. */
  pic(u0,u1,v0,v1,d,k,c,l,s0,t0,s1,t1,lo=1){this.vt(u0,v0,d,0,0,1,k,c,lo,s1,t1,l);this.vt(u0,v1,d,0,0,1,k,c,1,s1,t0,l);this.vt(u1,v1,d,0,0,1,k,c,1,s0,t0,l);this.vt(u1,v0,d,0,0,1,k,c,lo,s0,t1,l)}
  /** Metres from the edges travel with each face (a quarter in fu.xy, the size in fu.zw), so the shader can round its corners. */
  size(a,b){const o=this.sa;this.sa=Math.min(63,a)*1024;this.w=Math.min(63,b)*1024;return Math.min(63,a)/4}
  flat(u0,u1,v0,v1,d,k,c,m=1){const a=this.size((u1-u0)*this.s,v1-v0),b=Math.min(63,v1-v0)/4,l=this.sa;this.vt(u0,v0,d,0,0,1,k,c,m,a,0,l);this.vt(u0,v1,d,0,0,1,k,c,m,a,b,l);this.vt(u1,v1,d,0,0,1,k,c,m,0,b,l);this.vt(u1,v0,d,0,0,1,k,c,m,0,0,l);this.w=0}
  /** A hole in the wall: reveals, sash and the room behind are drawn by the shader. ty 0 light over a door, 1 casement, 2 sash window, 3 modern, 5 shop, 6 supermarket, 7 shop in warm light; idx is the room (or for a door the pattern). */
  open(u0,u1,v0,v1,d,k,c,ty,seed,idx=0,arch=0){const q=x=>Math.max(1,Math.min(255,Math.round(x*32))),l=q((u1-u0)*this.s)+256*q(v1-v0);this.w=(seed&255)+256*(ty+8*arch+16*(idx&15));this.vt(u0,v0,d,0,0,1,k,c,1,1,0,l);this.vt(u0,v1,d,0,0,1,k,c,1,1,1,l);this.vt(u1,v1,d,0,0,1,k,c,1,0,1,l);this.vt(u1,v0,d,0,0,1,k,c,1,0,0,l);this.w=0}
  /** An upright pipe, half round. */
  pipe(u,q,v0,v1,d,k,c){const A=[-1.2,-.5,.5,1.2];for(let i=0;i<3;i++){const a=A[i]*1.25,b=A[i+1]*1.25,s0=Math.sin(a),c0=Math.cos(a),s1=Math.sin(b),c1=Math.cos(b);this.vt(u+s0*q,v0,d+c0*q,s0,0,c0,k,c,.9,0,0,0);this.vt(u+s0*q,v1,d+c0*q,s0,0,c0,k,c,.9,0,0,0);this.vt(u+s1*q,v1,d+c1*q,s1,0,c1,k,c,.9,0,0,0);this.vt(u+s1*q,v0,d+c1*q,s1,0,c1,k,c,.9,0,0,0)}}
  /** A cable from a to b (u,v), hanging down by sag in the middle. */
  cable(u0,v0,u1,v1,d,q,sag,c){const n=Math.max(1,Math.ceil((u1-u0)/1.1));let pu=u0,pv=v0;for(let i=1;i<=n;i++){const t=i/n,u=u0+(u1-u0)*t,v=v0+(v1-v0)*t-sag*4*t*(1-t);this.quad([pu,pv-q,d],[pu,pv+q,d+q],[u,v+q,d+q],[u,v-q,d],PAINT,c);pu=u;pv=v}}
  box(u0,u1,v0,v1,d0,d1,k,c,f=ALL){const i=d0<.03?.62:.9;
    if(f&FRONT)this.flat(u0,u1,v0,v1,d1,k,c);
    if(f&RIGHT){const a=this.size(d1-d0,v1-v0),b=Math.min(63,v1-v0)/4,l=this.sa;this.vt(u1,v0,d0,1,0,0,k,c,i,0,0,l);this.vt(u1,v0,d1,1,0,0,k,c,1,a,0,l);this.vt(u1,v1,d1,1,0,0,k,c,1,a,b,l);this.vt(u1,v1,d0,1,0,0,k,c,i,0,b,l);this.w=0}
    if(f&LEFT){const a=this.size(d1-d0,v1-v0),b=Math.min(63,v1-v0)/4,l=this.sa;this.vt(u0,v0,d0,-1,0,0,k,c,i,a,0,l);this.vt(u0,v1,d0,-1,0,0,k,c,i,a,b,l);this.vt(u0,v1,d1,-1,0,0,k,c,1,0,b,l);this.vt(u0,v0,d1,-1,0,0,k,c,1,0,0,l);this.w=0}
    if(f&TOP){this.vt(u0,v1,d0,0,1,0,k,c,i,0,0,0);this.vt(u1,v1,d0,0,1,0,k,c,i,0,0,0);this.vt(u1,v1,d1,0,1,0,k,c,1,0,0,0);this.vt(u0,v1,d1,0,1,0,k,c,1,0,0,0)}
    if(f&BOTTOM){this.vt(u0,v0,d0,0,-1,0,k,c,i*.8,0,0,0);this.vt(u0,v0,d1,0,-1,0,k,c,.85,0,0,0);this.vt(u1,v0,d1,0,-1,0,k,c,.85,0,0,0);this.vt(u1,v0,d0,0,-1,0,k,c,i*.8,0,0,0)}}
  /** A moulding: profile [d,v] from the bottom outwards and up, mitred by e0,e1 at the ends. cap: 1 close the start, 2 the end. */
  sweep(u0,u1,e0,e1,P,k,c,cap=3){const Nn=[];for(let i=0;i<P.length-1;i++){const a=P[i+1][1]-P[i][1],b=P[i][0]-P[i+1][0],l=Math.hypot(a,b)||1;Nn.push([a/l,b/l])}
    const J=(i,j)=>{const a=Nn[i],b=Nn[j];if(!b||a[0]*b[0]+a[1]*b[1]<-.2)return a;const x=a[0]+b[0]*.8,y=a[1]+b[1]*.8,l=Math.hypot(x,y)||1;return[x/l,y/l]};
    for(let i=0;i<P.length-1;i++){const [d0,v0]=P[i],[d1,v1]=P[i+1],nv=Nn[i][1],[a0,b0]=J(i,i-1),[a1,b1]=J(i,i+1);const m=nv<-.5?.72:1,m0=d0<.02&&nv<-.5?.5:m;
      this.vt(u0+e0*d0,v0,d0,0,b0,a0,k,c,m0,0,0,0);this.vt(u0+e0*d1,v1,d1,0,b1,a1,k,c,m,0,0,0);this.vt(u1+e1*d1,v1,d1,0,b1,a1,k,c,m,0,0,0);this.vt(u1+e1*d0,v0,d0,0,b0,a0,k,c,m0,0,0,0);
      if(Math.abs(v1-v0)<.004)continue;
      if(cap&2){this.vt(u1,v0,0,1,0,0,k,c,.75,0,0,0);this.vt(u1,v0,d0,1,0,0,k,c,1,0,0,0);this.vt(u1,v1,d1,1,0,0,k,c,1,0,0,0);this.vt(u1,v1,0,1,0,0,k,c,.75,0,0,0)}
      if(cap&1){this.vt(u0,v0,0,-1,0,0,k,c,.75,0,0,0);this.vt(u0,v1,0,-1,0,0,k,c,.75,0,0,0);this.vt(u0,v1,d1,-1,0,0,k,c,1,0,0,0);this.vt(u0,v0,d0,-1,0,0,k,c,1,0,0,0)}}}
  /** Pierced sheets (iron patterns). pat: 0..2 railings, 3 plain bars, 4 tile ends, 5 grille. */
  cut(u0,u1,v0,v1,d,pat,c,per=2.85){const l=pat<3?LAY.iron:LAY.iron2,r=(pat%3)/3;this.pic(u0,u1,v0,v1,d,CUT,c,l,0,r+.004,(u1-u0)*this.s/per,r+.3292)}
  cutSide(u,d0,d1,v0,v1,pat,c){const l=pat<3?LAY.iron:LAY.iron2,r=(pat%3)/3,s=(d1-d0)/2.85,a=r+.004,b=r+.3292;this.vt(u,v0,d0,1,0,0,CUT,c,1,0,b,l);this.vt(u,v0,d1,1,0,0,CUT,c,1,s,b,l);this.vt(u,v1,d1,1,0,0,CUT,c,1,s,a,l);this.vt(u,v1,d0,1,0,0,CUT,c,1,0,a,l)}
  /** Any quad, corners [u,v,d] counter-clockwise as seen from its lit side. */
  quad(a,b,c,d,k,col,l=0,uv=null){const x1=b[0]-a[0],y1=b[1]-a[1],z1=b[2]-a[2],x2=d[0]-a[0],y2=d[1]-a[1],z2=d[2]-a[2];let nx=-(y1*z2-z1*y2),ny=-(z1*x2-x1*z2),nz=-(x1*y2-y1*x2);const q=Math.hypot(nx,ny,nz)||1;nx/=q;ny/=q;nz/=q;let i=0;for(const p of[a,b,c,d]){this.vt(p[0],p[1],p[2],nx,ny,nz,k,col,1,uv?uv[i]:0,uv?uv[i+1]:0,l);i+=2}}
  geometry(){const n=this.n;if(!n)return null;const g=new THREE.BufferGeometry(),A=(a,k,s,nm)=>new THREE.BufferAttribute(a.slice(0,n*k),s,nm);g.setAttribute('position',A(this.p,3,3));g.setAttribute('fn',A(this.a,4,4,false));g.setAttribute('fc',A(this.c,4,4,true));g.setAttribute('fu',A(this.t,4,4,false));
    const q=n/4,I=n>65535?new Uint32Array(q*6):new Uint16Array(q*6);for(let i=0,j=0,v=0;i<q;i++,v+=4){I[j++]=v;I[j++]=v+1;I[j++]=v+2;I[j++]=v;I[j++]=v+2;I[j++]=v+3}g.setIndex(new THREE.BufferAttribute(I,1));
    const p=this.p;let a=1e9,b=1e9,c=1e9,d=-1e9,e=-1e9,f=-1e9;for(let i=0,m=n*3;i<m;i+=3){const x=p[i],y=p[i+1],z=p[i+2];if(x<a)a=x;if(x>d)d=x;if(y<b)b=y;if(y>e)e=y;if(z<c)c=z;if(z>f)f=z}g.boundingSphere=new THREE.Sphere(new THREE.Vector3((a+d)/2,(b+e)/2,(c+f)/2),Math.hypot(d-a,e-b,f-c)/2);return g}
}

/** Brightness of rooms by day, of rooms with a lamp on, of the street seen in the glass. Also G.facadeLight: raise lamp and lower the others towards evening. */
export const LIGHT={room:{value:.3},lamp:{value:.62},street:{value:.34}};
const GLSL=`
uniform mediump sampler2DArray gC,wC,rooms;uniform sampler2D plaq;uniform float uRoom,uLamp,uStreet;
float fR,fM,gAo=1.,gGl=0.,gDet;vec3 gN,gE=vec3(0.),gS=vec3(0.,0.,1.);vec4 gH=vec4(0.);
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float bar(float p,float c,float h,float f){return clamp((h-abs(p-c))/f+.5,0.,1.);}
/** Granite: a photograph mirrored over a small part, broken up by soft stains and mica. */
vec3 granite(vec2 q,vec2 qx,vec2 qy){vec2 e=abs(fract(q*vec2(.62,.6)+.13)*2.-1.),g=vec2(.02)+e*vec2(.29,.45);vec3 s=textureGrad(gC,vec3(g,2.),qx*.36,qy*.36).rgb;float b=vn(q*1.3)*.6+vn(q*5.)*.4;
  s=mix(vec3(dot(s,vec3(.33))),vec3(.345),.35);s*=vec3(1.66,1.58,1.43)*(.72+.44*b);float f=gDet;if(f>0.){float m=h2(floor(q*170.)),n=vn(q*60.);s*=1.+f*((n-.5)*.24+(step(.95,m)-step(m,.08)*1.3)*.13);}return s;}
/** Sash and glazing bars at p (metres from the lower corner of an opening of size S). */
float sash(vec2 p,vec2 S,float ty,vec2 w){vec2 e=min(p,S-p);float m=ty<.5?.03:ty<2.5?.06:.045;float b=max(clamp((m-e.x)/w.x+.5,0.,1.),clamp((m-e.y)/w.y+.5,0.,1.));
  if(ty>.5&&ty<1.5){b=max(b,max(bar(p.x,S.x*.5,.05,w.x),bar(p.y,S.y*.76,.036,w.y)));b=max(b,max(bar(p.y,S.y*.28,.014,w.y),bar(p.y,S.y*.52,.014,w.y))*.95);}
  else if(ty>1.5&&ty<2.5){b=max(b,bar(p.y,S.y*.52,.034,w.y));b=max(b,max(max(bar(p.x,S.x*.333,.013,w.x),bar(p.x,S.x*.667,.013,w.x)),max(bar(p.y,S.y*.26,.013,w.y),bar(p.y,S.y*.77,.013,w.y)))*.95);}
  else if(ty>2.5&&ty<3.5)b=max(b,bar(p.x,S.x*.5,.034,w.x));
  return b;}
/** What hangs behind the glass: colour and how much it hides. */
vec4 drape(vec2 p,vec2 S,float ty,float seed,vec2 w){float a=fract(seed*61.7),b=fract(seed*23.9+.31),x=p.x/S.x,y=p.y/S.y,ed=min(x,1.-x)*S.x,f=.5+.5*sin(p.x*58.+sin(p.y*2.6+seed*40.)*1.3)*smoothstep(.09,.03,w.x);
  vec3 tint=b<.4?vec3(.62,.58,.49):b<.6?vec3(.55,.46,.33):b<.75?vec3(.42,.2,.17):b<.88?vec3(.25,.31,.36):vec3(.35,.38,.28);
  if(ty<2.5&&a<.2){float k=S.x*.5*(.18+.72*b);vec2 q=vec2(ed/k,fract(y*3.));float pn=smoothstep(.12,.16,q.x)*smoothstep(.88,.84,q.x)*smoothstep(.05,.08,q.y)*smoothstep(.95,.92,q.y);return vec4(vec3(.56,.54,.49)*(.72+.28*pn),clamp((k-ed)/w.x+.5,0.,1.));}
  if(a<.46){float top=b<.45?.99:.56,ln=vn(p*vec2(26.,30.))*smoothstep(.06,.02,w.x);float s=clamp((top-y)*S.y/w.y+.5,0.,1.);return vec4(vec3(.66,.64,.58)*(.62+.38*f),s*(.72+.2*f-.25*ln));}
  if(a<.66){float k=S.x*(.13+.24*smoothstep(.3,1.,y)+.07*b);return vec4(tint*(.45+.55*f),clamp((k-ed)/w.x+.5,0.,1.));}
  if(a<.76)return vec4(tint*1.1*(.93+.07*step(.5,fract(p.y*7.))),clamp((y-b*.9)*S.y/w.y+.5,0.,1.));
  return vec4(0.);}
`;
const BODY=`{ int k=int(fK.x+.5);vec3 c=fC*fC;float a=1.;fR=.5;fM=0.;vec3 N=normalize(fN);
  vec3 T=normalize(vec3(N.z,0.,-N.x)+vec3(1e-4,0.,0.));vec3 B=normalize(cross(N,T));if(B.y<0.)B=-B;gN=N;
  vec2 q=abs(N.y)>.8?fW.xz:vec2(dot(fW,T),dot(fW,B));vec2 qx=dFdx(q),qy=dFdy(q),ux=dFdx(fUv),uy=dFdy(fUv);float D=distance(fW,cameraPosition);gDet=1.-smoothstep(4.,16.,D);
  if(k==2||k==9){ // ---- an opening: the ray goes in through the wall
    vec2 S=vec2(mod(fK.y,256.),floor(fK.y/256.))/32.;float e=fK.z,seed=mod(e,256.)/255.;e=floor(e/256.);float ty=mod(e,8.);e=floor(e/8.);float arch=mod(e,2.),id=floor(e/2.);
    float r=k==9?.2:ty<.5?.09:ty<2.5?.2:ty<3.5?.13:.03;vec3 V=normalize(fW-cameraPosition),d=vec3(dot(V,T),dot(V,B),max(-dot(V,N),.03));vec2 p=fUv*S,sl=d.xy/d.z;
    vec2 H=p+sl*r,w=max(vec2(length(vec2(dFdx(H.x),dFdy(H.x))),length(vec2(dFdx(H.y),dFdy(H.y)))),vec2(.0008));
    float rise=arch*S.x*.17,X=H.x/S.x*2.-1.,Xp=p.x/S.x*2.-1.;
    vec2 in2=min(H,vec2(S.x-H.x,S.y-rise*X*X-H.y))/w+.5;float inside=clamp(min(in2.x,in2.y),0.,1.);
    float front=1.;if(arch>.5)front=clamp((S.y-rise*Xp*Xp-p.y)/w.y+.5,0.,1.);
    // sides of the hole
    vec3 stw=ty>2.5&&k==2?vec3(.62,.6,.56):vec3(1.);vec2 tt=vec2((d.x>0.?S.x-p.x:p.x)/max(abs(d.x),1e-4),(d.y>0.?S.y-p.y:p.y)/max(abs(d.y),1e-4));float td=min(tt.x,tt.y),dz=clamp(td*d.z,0.,r);
    bool side=tt.x<tt.y;vec3 rn=side?-sign(d.x)*T:-sign(d.y)*B;vec2 rq=side?vec2(dz+3.,q.y+td*d.y):vec2(q.x+td*d.x,dz+5.);
    vec3 rc=ty>2.5&&k==2?stw*(.9+.1*vn(rq*4.)):granite(rq,qx,qy)*vec3(.86,.84,.8);float ao=mix(1.,.5,dz/r)*(side?1.:d.y>0.?.62:1.);
    // paint of the sash
    vec2 sh=sl*.035;float zd=r;vec3 col,em=vec3(0.),nn=N;float gl=0.,ro=.5,aoP=.55+.45*smoothstep(0.,.35,min(min(H.x,S.x-H.x)*1.6,S.y-H.y));
    if(k==9){ vec2 cl=vec2(mod(ty,4.),floor(ty/4.)),n=clamp(H/S,.004,.996);vec2 duv=vec2(.25,-.5);vec2 gx=dFdx(H)/S*duv,gy=dFdy(H)/S*duv,uv=(cl+vec2(n.x,1.-n.y))*vec2(.25,.5);
      vec3 t=textureGrad(art,vec3(uv,float(${LAY.door})),gx,gy).rgb;float o=2.5/1024.,l0=dot(t,vec3(.33)),l1=dot(textureGrad(art,vec3(uv+vec2(o,0.),float(${LAY.door})),gx,gy).rgb,vec3(.33)),l2=dot(textureGrad(art,vec3(uv+vec2(0.,o),float(${LAY.door})),gx,gy).rgb,vec3(.33));
      col=c*t*(.84+.3*vn(q*vec2(7.,1.6)));col*=1.-.35*smoothstep(.35,.0,H.y)*vn(q*6.);nn=normalize(N+(T*(l0-l1)-B*(l0-l2))*2.2*(1.-smoothstep(8.,30.,D)));ro=.42;
      if(l0<.045&&t.b>=t.r)gl=.8,ro=.08;
      if(ty<4.||ty>5.){float hd=clamp((.034-length((H-vec2(S.x*(ty>5.5&&ty<6.5?.88:.5)+.055,1.02))*vec2(1.,.55)))/w.x+.5,0.,1.)*(1.-smoothstep(12.,30.,D));col=mix(col,vec3(.5,.36,.14),hd);ro=mix(ro,.25,hd);} }
    else { float b0=sash(H,S,ty,w),b1=sash(H+sh,S,ty,w),sb=max(b0,b1);if(ty>3.5)sb=0.;
      vec3 fr=c*(.9+.12*vn(q*9.))*mix(.5,1.,b0);nn=N;
      vec2 cell=ty<.5?vec2(0.):ty<1.5?vec2(step(.5,H.x/S.x),floor(H.y/S.y*3.9)):ty<2.5?floor(H/S*vec2(3.,3.9)):ty<3.5?vec2(step(.5,H.x/S.x),0.):floor(H/vec2(1.3,2.1));
      vec2 ti=vec2(h2(cell+seed*91.),h2(cell+seed*37.+9.))-.5;float old=ty<2.5?1.:.35;ti=ti*mix(.022,.034,old)+(vec2(vn(q*2.3+seed*50.),vn(q*2.9+7.))-.5)*.03*old;vec3 gn=normalize(N+T*ti.x+B*ti.y);
      // the room: a photograph all around, laid on the walls of a box
      bool shop=ty>3.5;vec3 o3=vec3(H,0.),RS=vec3(max(S.x+1.7,shop?5.5:3.7),shop?3.1:2.85,shop?6.5:4.3);float ox=(RS.x-S.x)*(shop?.5:fract(seed*17.3)),fl=shop?.05:ty>2.5?.85:S.y>2.05?.08:.4;o3.x+=ox;o3.y+=fl;
      vec3 t3=vec3((d.x>0.?RS.x-o3.x:o3.x)/max(abs(d.x),1e-4),(d.y>0.?RS.y-o3.y:o3.y)/max(abs(d.y),1e-4),RS.z/d.z);float t=max(0.,min(t3.x,min(t3.y,t3.z)));vec3 h3=o3+d*t,vd=h3-vec3(RS.x*.5,1.5,RS.z*.46);float ld=length(vd);vd/=ld;if(!shop&&fract(seed*5.7)>.5)vd.x=-vd.x;
      float px=sqrt(length(dFdx(fW))*length(dFdy(fW)))*(D+t)/D,lod=log2(max(px*163./ld,.25)*uRs);vec3 rm=textureLod(rooms,vec3(atan(vd.x,vd.z)*.1591549+.5,.5-asin(clamp(vd.y,-1.,1.))*.3183099,id),max(lod,0.)).rgb;
      float lit=shop?(ty>5.5?1.:.72):step(.84,fract(seed*113.7))*(.75+.25*fract(seed*7.9));rm*=mix(vec3(uRoom)*(.55+.75*exp(-h3.z*.45)),(ty>6.5?vec3(1.5,1.08,.62):ty>5.5?vec3(1.4,1.4,1.32):vec3(1.,.84,.62))*uLamp,lit);
      vec4 dr=shop?vec4(0.):drape(H+sl*.11,S,ty,seed,w);if(k==2&&ty<.5)dr*=0.;
      em=rm*(1.-dr.a)+dr.rgb*dr.a*rm*lit*.6;col=dr.rgb*dr.a*.8;ro=.05;gl=1.;zd=r+.1*dr.a;
      if(ty>2.5&&ty<3.5&&fract(seed*9.7)<.72){float dn=fract(seed*3.9);dn=dn<.2?1.:dn*.62;float sy=H.y-S.y*(1.-dn);float cv=clamp(sy/w.y+.5,0.,1.),sf=smoothstep(.03,.008,w.y),l=fract(H.y/.052);vec3 rb=(fract(seed*77.)<.75?vec3(.6,.59,.55):vec3(.36,.33,.29))*(1.-sf*.45*smoothstep(.75,.98,l))*(1.-.25*smoothstep(.09,.0,sy)*step(.03,dn));
        col=mix(col,rb,cv);em*=1.-cv;gl*=1.-cv;sb*=1.-cv;ro=mix(ro,.55,cv);nn=normalize(N+B*(l-.5)*.5*sf*cv);}
      if(gl>.5&&sb<.5)nn=gn;col=mix(col,fr,sb);em*=1.-sb;gl*=1.-sb;ro=mix(ro,.45,sb);zd=mix(zd,r-.02,sb);
      vec3 dirt=vec3(.3,.28,.24)*(.05+.10*vn(q*3.)*smoothstep(.5,.0,min(H.y,S.y-H.y)));col+=dirt*gl*(shop?.35:.8); }
    c=mix(rc*(ty>2.5&&k==2?1.:1.),col,inside);gE=em*inside;gGl=gl*inside;fR=mix(.86,ro,inside);gN=normalize(mix(rn,nn,step(.5,inside)));gAo=mix(ao,aoP,inside);
    gS=vec3(p,S.x);gH=vec4(mix(p+d.xy*td,H,inside),mix(dz,zd,inside)+.07,S.y);
    if(front<1.){vec3 sf=granite(q,qx,qy)*vec3(.9,.88,.83);c=mix(sf,c,front);gE*=front;gGl*=front;fR=mix(.86,fR,front);gAo=mix(1.,gAo,front);if(front<.5){gN=N;gH.z=0.;}}
  }
  else { // ---- solid things
    vec2 bs=fK.yz/1024.;if((k==0||k==1||k==8)&&bs.x>0.&&abs(N.y)<.8){ // worn edges and joints
      vec2 bp=fUv*4.;float px=max(length(qx),length(qy)),bw=min((k==1?.026:.012)*(k==1?.55+.9*vn(q*7.):1.),.32*min(bs.x,bs.y)),kf=1.-smoothstep(.5,1.6,px/bw);
      if(kf>0.){vec2 hi=smoothstep(vec2(bw),vec2(0.),bs-bp),lo=smoothstep(vec2(bw),vec2(0.),bp),ti=hi-lo;gN=normalize(N+(T*ti.x+B*ti.y)*.9*kf);if(k==1)c*=1.+.16*max(max(hi.x,lo.x),max(hi.y,lo.y))*kf;}
      if(k==1&&max(bs.x,bs.y)>.95&&min(bs.x,bs.y)<.75){bool up=bs.y>bs.x;float L=up?bs.y:bs.x,n=max(2.,floor(L/(up?.62:.95)+.5)),x=(up?bp.y:bp.x)/L*n,j=abs(fract(x+.5)-.5)*L/n,on=step(.5,x)*step(x,n-.5);float jl=(1.-smoothstep(.003,.003+max(px,.004),j))*on*min(1.,.012/px+.25);c*=1.-.55*jl;c*=.93+.14*h2(vec2(floor(x),floor(dot(fW,vec3(3.1,0.,2.3)))));
        gN=normalize(gN+(up?B:T)*(fract(x)<.5?-1.:1.)*(1.-smoothstep(.0,.02,j))*on*.7*kf);}}
    if(k==1){c*=granite(q,qx,qy);fR=.86;}
    else if(k==3){ c*=textureGrad(art,vec3(fUv,fK.y),ux,uy).rgb;fR=.5; }
    else if(k==4){ float t=textureGrad(art,vec3(fUv,fK.y),ux,uy).r;float w=max(length(ux),length(uy))*1024.;t=t<.0031308?t*12.92:1.055*pow(t,.41666)-.055;a=mix(clamp((t-.45)/max(fwidth(t),.02)+.5,0.,1.),min(1.,t*1.25),smoothstep(1.,2.5,w));fR=.45;fM=c.r+c.g>.25?0.:.35;
      if(gDet>0.){vec2 g=vec2(dFdx(t),dFdy(t));gN=normalize(N+clamp(dot(g,g)>0.?(T*-(g.x*qy.y-g.y*qx.y)+B*(g.x*qy.x-g.y*qx.x))/max(abs(qx.x*qy.y-qx.y*qy.x),1e-7)*.004*sign(qx.x*qy.y-qx.y*qy.x):vec3(0.),-.7,.7)*gDet);} }
    else if(k==5){ vec4 t=textureGrad(art,vec3(fUv,fK.y),ux,uy);c*=t.rgb;a=clamp((t.a-.5)/max(fwidth(t.a),.02)+.5,0.,1.);fR=.9; }
    else if(k==6){ c*=textureGrad(wC,vec3(q/2.6,2.),qx/2.6,qy/2.6).rgb*(.75+.5*vn(q*.6));fR=.9; }
    else if(k==7){ c*=textureGrad(plaq,fUv,ux,uy).rgb;fR=.22; }
    else if(k==8){ fR=.42;fM=c.r+c.g>.25?0.:.35;c*=.85+.3*vn(q*11.); }
    else if(k==10){ gE=c*uLamp*1.5;c*=.3;fR=.15; }
    else { c*=.86+.22*vn(q*3.);c*=1.-.14*smoothstep(.45,.8,vn(q*vec2(6.,.7)));fR=.62; } }
  if(a<.02)discard;diffuseColor=vec4(c,a); }`;
function makeMaterial(G,art,plaq,rooms){
  const uni={gC:{value:G.tex.gC},wC:{value:G.tex.wC},art:{value:art},plaq:{value:plaq},rooms:{value:rooms},uRoom:LIGHT.room,uLamp:LIGHT.lamp,uStreet:LIGHT.street};
  const vert=s=>{Object.assign(s.uniforms,uni);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 fn;attribute vec4 fc;attribute vec4 fu;varying vec3 fC;varying vec2 fUv;flat varying vec3 fK;varying vec3 fW;varying vec3 fN;')
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(fn.xyz);').replace('#include <begin_vertex>','vec3 transformed=position;fC=fc.rgb;fUv=fu.xy/4096.;fK=vec3(fn.w,fu.zw);fN=normalize(fn.xyz);fW=(modelMatrix*vec4(position,1.)).xyz;')};
  const head='uniform mediump sampler2DArray art;varying vec3 fC;varying vec2 fUv;flat varying vec3 fK;varying vec3 fW;varying vec3 fN;';
  const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.8,alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor});
  m.onBeforeCompile=s=>{vert(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n#define uRs '+(rooms.image.width/1024).toFixed(3)+'\n'+head+GLSL)
    .replace('#include <map_fragment>',BODY)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=fR;').replace('#include <metalnessmap_fragment>','float metalnessFactor=fM;')
    .replace('#include <normal_fragment_maps>','if(abs(fN.y)<.8)normal=normalize((viewMatrix*vec4(gl_FrontFacing?gN:-gN,0.)).xyz);')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=gE*(1.-.9*pow(1.-clamp(dot(normalize(cameraPosition-fW),gN),0.,1.),5.));')
    .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nif(gGl>0.){material.specularColor=mix(material.specularColor,vec3(.1),gGl);material.specularColorBlended=mix(material.specularColorBlended,vec3(.1),gGl);}')
    .replace('#include <aomap_fragment>',`
#if NUM_DIR_LIGHTS > 0
  if(gH.w>0.){vec3 sn=normalize(fN),st=normalize(vec3(sn.z,0.,-sn.x)),L=inverseTransformDirection(directionalLights[0].direction,viewMatrix),l=vec3(dot(L,st),L.y,max(dot(L,sn),.04));vec2 sp=gH.xy+l.xy/l.z*gH.z,se=min(sp,vec2(gS.z,gH.w)-sp);float su=smoothstep(-.02,.02,min(se.x,se.y));if(gH.z<.001)su=1.;reflectedLight.directDiffuse*=su;reflectedLight.directSpecular*=su;}
#endif
  reflectedLight.indirectDiffuse*=gAo;reflectedLight.indirectSpecular*=mix(gAo,1.,gGl);
  if(gGl>0.){vec3 v=normalize(cameraPosition-fW),R=reflect(-v,gN);vec2 az=R.xz/max(length(R.xz),.05);vec2 far=fW.xz+az*9.;float sky=.24+.3*vn(floor(far/5.5)*3.7)+.12*vn(far*.9);float up=smoothstep(-.03,.03,R.y-sky);
    float al=dot(far,vec2(-az.y,az.x))+far.x*.3,hh=fW.y+R.y*9.;vec3 st=mix(vec3(.62,.52,.4),vec3(.42,.42,.44),vn(floor(far/5.5)))*(.55+.5*vn(vec2(al*1.1,hh*.8)));st*=.35+.65*step(.3,fract(al*.42))*1.;if(R.y<-.03)st=vec3(.3,.28,.25);
    float F=.1+.9*pow(1.-clamp(dot(gN,v),0.,1.),5.);reflectedLight.indirectSpecular=mix(reflectedLight.indirectSpecular,mix(st*uStreet*F,reflectedLight.indirectSpecular,up),gGl);}`)
    .replace('#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);')};
  m.customProgramCacheKey=()=>'facades2';
  const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  d.onBeforeCompile=s=>{vert(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+head).replace('#include <map_fragment>','{vec4 t=texture(art,vec3(fUv,fK.y));if(fK.x>3.5&&fK.x<4.5&&t.r<.3||fK.x>4.5&&fK.x<5.5&&t.a<.5)discard;}')};
  d.customProgramCacheKey=()=>'facadesDepth';
  return{m,d}}

const TITLE={name:'',kind:'cut',fg:[44,40,36],font:'Cinzel',caps:true,bold:true,below:''};
export async function init(G){
  const {world:W,streams,renderer}=G,an=Math.min(8,renderer.capabilities.getMaxAnisotropy()),[tex,rooms,data]=await Promise.all([makeArt(an),makeRooms(an,G.touch),fetch('world/places.json').then(r=>r.json()).catch(e=>{console.warn('places',e);return{list:[]}})]),plaques=new Plaques(renderer,an),signs=new Signs(G,an),{m:mat,d:depth}=makeMaterial(G,tex,plaques.tex,rooms);
  G.signs=signs;if(G.nameboards)signs.add(G.nameboards);renderer.initTexture(tex);renderer.initTexture(rooms);G.facadeLight=LIGHT;
  // ---- the real businesses, by 40 m squares
  const PS=40,places=new Map(),sq=(a,b)=>a*4096+b;
  for(const [x,z,nx,nz,w,t,name,size] of data.list){const k=sq(Math.floor(x/PS),Math.floor(z/PS));let l=places.get(k);if(!l)places.set(k,l=[]);l.push({x,z,nx,nz,w,t,name,size,look:null,s:0,k:-1,i0:0,i1:0,m:0})}
  /** The business whose front stands nearest to a point: {x,z,nx,nz,w,t (trade number),name,size}. */
  G.placeAt=(x,z,r=12)=>{let b=null,bd=r*r;for(let a=Math.floor((x-r)/PS);a<=Math.floor((x+r)/PS);a++)for(let c=Math.floor((z-r)/PS);c<=Math.floor((z+r)/PS);c++)for(const p of places.get(sq(a,c))||[]){const d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;b=p}}return b};
  /** Which business owns which window bay of wall i. Answers for each face a list by bay, or null. Worked out once. */
  function tenants(B,i,faces,ax,az,tx,tz,L){const c=(B.shops??=[])[i];if(c!==undefined)return c;const b=B.b,near=[],x1=ax+tx*L,z1=az+tz*L;
    for(let a=Math.floor((Math.min(ax,x1)-1)/PS);a<=Math.floor((Math.max(ax,x1)+1)/PS);a++)for(let e=Math.floor((Math.min(az,z1)-1)/PS);e<=Math.floor((Math.max(az,z1)+1)/PS);e++)for(const p of places.get(sq(a,e))||[]){if(p.nx*tz-p.nz*tx<.97||Math.abs((p.x-ax)*tz-(p.z-az)*tx)>.6)continue;const u=(p.x-ax)*tx+(p.z-az)*tz;if(u<0||u>L)continue;near.push({...p,s:u})}
    if(!near.length)return B.shops[i]=null;
    const bays=[],grids=faces.map((f,k)=>{const g=wallGrid(f.style,f.u1-f.u0,b.H-b.mh,b.floors);for(let q=0;q<g.n;q++)bays.push({k,i:q,c:f.u0+(q+.5)*g.cw,w:g.cw,o:null});return g});if(!bays.length)return B.shops[i]=null;
    for(const y of bays){let d=1e9;for(const p of near){const e=Math.abs(y.c-p.s);if(e<=p.w/2+.02&&e<d){d=e;y.o=p}}}
    const count=p=>{let n=0;for(const y of bays)if(y.o===p)n++;return n};
    for(const p of near)if(!count(p)){let y=null;for(const q of bays)if((!q.o||count(q.o)>1)&&(!y||Math.abs(q.c-p.s)<Math.abs(y.c-p.s)))y=q;if(y&&Math.abs(y.c-p.s)<p.w/2+y.w)y.o=p}
    const out=faces.map(()=>null);
    for(const p of near){const n=faces.map(()=>0);for(const y of bays)if(y.o===p)n[y.k]++;const k=n.indexOf(Math.max(...n));if(!n[k])continue;let a=1e9,z=-1;for(const y of bays)if(y.o===p&&y.k===k){a=Math.min(a,y.i);z=Math.max(z,y.i)}
      p.k=k;p.i0=a;p.i1=z+1;const g=grids[k],ch=g.n>10?Math.ceil(g.n/7):1;let best=0;for(let m=0;m<ch;m++){const o=Math.min(p.i1,Math.round(g.n*(m+1)/ch))-Math.max(p.i0,Math.round(g.n*m/ch));if(o>best){best=o;p.m=m}}
      out[k]??=Array(g.n).fill(null);for(const y of bays)if(y.o===p&&y.k===k)out[k][y.i]=p}
    return B.shops[i]=out}
  // ---- walls by square, found once for each tile of footprints
  const have=new Set(W.index.tiles.map(t=>t.join('_'))),index=new Map(),done=new Set();
  const at=new Map(); // how far each tile has got
  function indexTile(k){const [tx,tz]=k.split('_').map(Number),ox=W.x0+tx*1000+500,oz=W.z0+tz*1000+500;
    const list=G.houses.get(k).list,t0=performance.now();let q0=at.get(k)||0;for(;q0<list.length;q0++){if(performance.now()-t0>(G.still?100:2)){at.set(k,q0);return}const b=list[q0];if(b.kind===2||b.kind===3||b.kind===4||b.kind===9||b.area<14||b.H-b.mh<2.4)continue;const R=b.ring,n=R.length;let cx=0,cz=0,ar=0;const q=R.map(p=>[p[0]-ox,p[1]-oz]);for(const p of q){cx+=p[0];cz+=p[1]}cx/=n;cz/=n;for(let i=0,j=n-1;i<n;j=i++)ar+=q[j][0]*q[i][1]-q[i][0]*q[j][1];
      if(G.names)G.names.claim(b,W);
      const B={kind:b.kind,floors:b.floors,hh:b.H,area:Math.abs(ar)/2,fcol:b.fcol,rcol:b.rcol,x:cx+ox,z:cz+oz,b,q,ox,oz,style:null,seed:0};   // same sums as the mesh worker, to the last bit
      for(let i=0;i<n;i++){if(!b.ef[i])continue;const p=R[i],s=R[(i+1)%n],L=Math.hypot(s[0]-p[0],s[1]-p[1]);if(L<.35)continue;const m=Math.max(1,Math.ceil(L/25));let last=null;for(let t=0;t<=m;t++){const c=Math.floor((p[0]+(s[0]-p[0])*t/m)/CELL)+','+Math.floor((p[1]+(s[1]-p[1])*t/m)/CELL);if(c===last)continue;last=c;let l=index.get(c);if(!l)index.set(c,l=[]);if(l[l.length-1]!==i||l[l.length-2]!==B)l.push(B,i)}}}
    done.add(k);at.delete(k)}
  const ready=(x,z,w=CELL)=>{for(const a of[-40,w/2,w+40])for(const c of[-40,w/2,w+40]){const k=Math.floor((x+a-W.x0)/1000)+'_'+Math.floor((z+c-W.z0)/1000);if(!have.has(k)||done.has(k))continue;if(!G.houses.has(k))return false;indexTile(k);return false}return true};
  // ---- a square is dressed wall by wall within a few milliseconds a frame
  const jobs=[],pen=new Pen;let cur=null;
  function step(ms){const t0=performance.now();while(performance.now()-t0<ms){
      if(!cur){const i=jobs.findIndex(j=>ready(j.x,j.z,j.size));if(i<0)return;cur=jobs.splice(i,1)[0];cur.i=0;pen.start(cur.x,cur.z);cur.signs=[];cur.sub=0;cur.list=index.get(cur.a+','+cur.b)||[]}
      if(cur.i<cur.list.length){const B=cur.list[cur.i],e=cur.list[cur.i+1];cur.i+=2;try{wall(pen,B,e,cur)}catch(err){console.error('facades',err)}continue}
      if(cur.block&&++cur.sub<4){cur.a=cur.a0+cur.sub%2;cur.b=cur.b0+(cur.sub>>1);cur.i=0;cur.list=index.get(cur.a+','+cur.b)||[];continue}
      const g=pen.geometry(),j=cur;cur=null;if(!g){j.done(null);continue}
      const o=new THREE.Mesh(g,mat);o.position.set(j.x,0,j.z);o.matrixAutoUpdate=false;o.updateMatrix();o.receiveShadow=true;if(!j.near){o.castShadow=true;o.customDepthMaterial=depth}if(j.signs.length){o.userData.signs=j.signs;signs.add(j.signs)}j.done(o);return}}
  G.tick.push(()=>{step(G.still?150:G.mode==='ride'?3:7);plaques.flush();signs.update(G.still?200:1.5)});
  const add=(near,radius)=>streams.add({name:near?'facades near':'facades',lean:true,size:CELL,radius,drop:radius*1.15,dispose(o){if(o.userData.signs)signs.remove(o.userData.signs)},build(a,b,x,z){return new Promise(done=>jobs.push({a,b,x,z,near,done}))}});
  add(false,G.touch?75:105);add(true,G.touch?24:38);
  streams.add({name:'facades blocks',lean:true,size:CELL*2,radius:G.touch?150:190,build(a,b,x,z,size){return new Promise(done=>jobs.push({a:a*2,b:b*2,a0:a*2,b0:b*2,x,z,size,block:true,near:false,done}))}});

  const inCell=(x,z,J)=>Math.floor(x/CELL)===J.a&&Math.floor(z/CELL)===J.b;
  function wall(M,B,i,J){
    const {q,b,ox,oz}=B,n=q.length,p=q[i],s=q[(i+1)%n],L=Math.hypot(s[0]-p[0],s[1]-p[1]),tx=(s[0]-p[0])/L,tz=(s[1]-p[1])/L,part=b.ef[i]===2?0:1;
    if(!B.style){B.style=houseStyle(B);B.seed=hash2(Math.round(B.x*3),Math.round(B.z*3))}
    const S=B.style,sp=part===0?splitWall(B,S,L,b.hid>0):null;
    // corners: how mouldings meet those of the next wall
    const nb=(j,sg)=>{j=(j+n)%n;const a=q[j],c=q[(j+1)%n],l=Math.hypot(c[0]-a[0],c[1]-a[1])||1,x=(c[0]-a[0])/l,z=(c[1]-a[1])/l,dt=x*tx+z*tz;return{e:b.ef[j]&&l>.3&&dt>-.6?clamp((z*tx-x*tz)/(1+dt),-1.2,1.2):0,open:b.ef[j]===0||dt<=-.6,dt,front:b.ef[j]===2,cv:(x*tz*-1+z*tx)*sg}};
    const P=nb(i-1,-1),N=nb(i+1,1);
    const c0={e:P.e*.999*sgn(P,-1),cap:P.open},c1={e:N.e*sgn(N,1),cap:N.open};
    function sgn(k,s){return 1}
    // the map sometimes holds the same house twice: only the one in front is dressed. ov: [u0,u1,from,to] hidden behind another wall
    let ov=null;{const l=J.list;for(let e=0;e<l.length;e+=2){const C=l[e];if(C===B||C.ox!==ox||C.oz!==oz)continue;const c=C.q[l[e+1]];if(!C.b.ef[l[e+1]])continue;const rq=v=>Math.round(v*20)/20,o=(rq(c[0])-rq(p[0]))*tz-(rq(c[1])-rq(p[1]))*tx;if(o>.3||o<-.012)continue;const d=C.q[(l[e+1]+1)%C.q.length],o2=(d[0]-p[0])*tz-(d[1]-p[1])*tx;if(Math.abs(o2-o)>.15)continue;const s0=(c[0]-p[0])*tx+(c[1]-p[1])*tz,s1=(d[0]-p[0])*tx+(d[1]-p[1])*tz;if(s1-s0<.5||s1<.3||s0>L-.3||o<.012&&C.b.i<b.i)continue;const g=C.b.ground-b.ground;(ov??=[]).push([s0,s1,g+C.b.mh-.5,g+C.b.H])}}
    const faces=sp||[{u0:0,u1:L,style:S}];
    const own=part===0&&b.mh===0&&!J.block?tenants(B,i,faces,p[0]+ox,p[1]+oz,tx,tz,L):null;
    for(let k=0;k<faces.length;k++){const f=faces[k],l=f.u1-f.u0,a=[p[0]+tx*f.u0,p[1]+tz*f.u0],c=[p[0]+tx*f.u1,p[1]+tz*f.u1];
      // the mesh is stored in 5 cm steps; follow it exactly
      const X=v=>Math.round(v*20)/20,ax=X(a[0]),az=X(a[1]),bx=X(c[0]),bz=X(c[1]),l2=Math.hypot(bx-ax,bz-az);if(l2<.3)continue;const ux=(bx-ax)/l2,uz=(bz-az)/l2;
      const gr=wallGrid(f.style,l,b.H-b.mh,b.floors),ch=gr.n>10?Math.ceil(gr.n/7):1;
      for(let m=0;m<ch;m++){const i0=Math.round(gr.n*m/ch),i1=Math.round(gr.n*(m+1)/ch),u0=ch>1?i0*gr.cw:0,u1=ch>1?i1*gr.cw:l,um=(u0+u1)/2*l2/l;if(!inCell(ax+ux*um+ox,az+uz*um+oz,J))continue;const hid=(u,v)=>{if(ov)for(const w of ov)if(f.u0+u>w[0]&&f.u0+u<w[1]&&v>w[2]&&v<w[3])return true;return false};if(ov&&hid((u0+u1)/2,b.H-.4)&&hid(u0+.4,b.H-.4)&&hid(u1-.4,b.H-.4))continue;
        M.frame(ax+ox,az+oz,ux,uz,Math.round(b.ground*50)/50,l2/l);
        dress(M,{pl:own&&own[k],m,hid,B,b,S:f.style,main:S,part,k0:k*40,L:l,sc:l2/l,ax:ax+ox,az:az+oz,tx:ux,tz:uz,nx:uz,nz:-ux,gr,i0,i1,u0,u1,H:b.H,g:b.ground,
          e0:k===0&&m===0?c0.e:0,e1:k===faces.length-1&&m===ch-1?c1.e:0,cap:(k===0&&m===0&&c0.cap?1:0)|(k===faces.length-1&&m===ch-1&&c1.cap?2:0),title:b.title&&b.titleWall===i&&um+f.u0<=L/2+l&&L/2>=f.u0+u0-.01&&L/2<f.u0+u1&&!J.block?b.title:null,first:m===0,last:m===ch-1,corner0:k===0&&m===0&&P.front&&P.dt<.75&&P.e<0,corner1:k===faces.length-1&&m===ch-1&&N.front&&N.dt<.75&&N.e>0,
          r:rng(hash2(B.seed+k*131+m*17,i*977+5)),house:sp?hash2(B.seed+k,i+3):B.seed},J)}}
  }
  // =============================================================== one house front
  function dress(M,F,J){
    const {S,b,gr,part,H,L,r,u0,u1}=F,{n,cw,w,h,sill}=gr,fh=H/b.floors,mod=S.modern,old=S.old,near=J.near,hr=rng(F.house),church=b.kind===1;
    const st=GRAN[Math.floor(hr()*GRAN.length)],iron=IRONS[Math.floor(hr()*IRONS.length)],Y=TYPES[S.type],thin=!mod&&Y.frame==='thin'&&!church,sash=mod?(hr()<.6?[64,66,68]:[222,222,218]):(Y.sash||SASH)[Math.floor(hr()*(Y.sash||SASH).length)],shut=!!Y.shut&&(F.house%97)/97<Y.shut,acc=accentColour(S.accent),bal=hr(),pat=Math.floor(hr()*3),guil=hr()<.45,cap=hr()<.4,cur=Math.floor(hr()*8),lined=hr()<.35,wet=hr(),arch=!mod&&hr()<.24?1:0;
    const at=(u,d)=>[F.ax+F.tx*u*F.sc+F.nx*d,F.az+F.tz*u*F.sc+F.nz*d],foot=u=>{const [x,z]=at(u,.35);return W.heightAt(x,z)-F.g+.14};
    const fa=foot(u0+.1),fb=foot(u1-.1),fm=foot((u0+u1)/2),low=Math.min(fa,fb,fm),yb=b.mh>0?b.mh:low-.5;
    if(part!==0){const [x,z]=at((u0+u1)/2,7),k=W.maskAt(x,z);if(!k||k.road<-3&&k.paved<0&&k.green<0||!W.nearestStreet(x,z,26)){const [x2,z2]=at((u0+u1)/2,1.2);if(!W.nearestStreet(x2,z2,15))return}}
    if(J.block){if(mod&&b.floors>=3&&!church&&n&&H>8)block(M,F,{fh,hr,bal,low,acc});return}
    // ---- eaves and cornice
    const sl=.46+F.main.seed/255*.12,tiled=!(b.roof===1||b.roof===6||b.area<14||b.kind===1&&b.roof>3);
    if(!near&&!F.hid((u0+u1)/2,H-.3)){
      if(tiled&&b.mh===0||tiled&&H>4){const D=mod?.34:.46,ro=F.main.roof;
        if(!mod)M.sweep(u0,u1,F.e0,F.e1,[[0,H-.36],[.05,H-.36],[.07,H-.27],[.13,H-.24],[.15,H-.17],[.26,H-.12],[.27,H-.05]],STONE,st,F.cap);
        else M.sweep(u0,u1,F.e0,F.e1,[[0,H-.2],[.2,H-.2],[.2,H-.04]],PAINT,[214,210,202],F.cap);
        const y=d=>H+.045-d*sl;M.sweep(u0,u1,F.e0,F.e1,[[0,y(D)-.03],[D-.02,y(D)-.03]],PAINT,[120,88,66],0);M.sweep(u0,u1,F.e0,F.e1,[[D,y(D)-.02],[D,y(D)],[0,y(0)]],ROOF,ro,F.cap);
        M.cut(u0+F.e0*D,u1+F.e1*D,y(D)-.1,y(D)+.015,D+.012,4,[206*ro[0]/255,112*ro[1]/255,72*ro[2]/255],3.2);
        if(part===0&&(F.house&3)<2)M.sweep(u0,u1,F.e0,F.e1,[[D-.02,y(D)-.1],[D+.03,y(D)-.15],[D+.1,y(D)-.13],[D+.135,y(D)-.06],[D+.13,y(D)-.03]],IRON,F.house&1?[150,150,146]:[96,104,100],F.cap)}
      else if(!church)M.sweep(u0,u1,F.e0,F.e1,mod?[[0,H-.16],[.07,H-.16],[.07,H+.03],[-.02,H+.03]]:[[0,H-.36],[.06,H-.36],[.1,H-.22],[.22,H-.14],[.22,H+.02],[0,H+.02]],mod?PAINT:STONE,mod?[206,202,194]:st,F.cap)}
    if(church)return;
    // where the street climbs past the house, a shop takes the lower half of the next floor as well
    F.up=null;if(part===0&&F.pl&&b.floors>1&&b.mh===0){const T=.05+Math.min(fh-.45,2.7);for(let i=F.i0;i<F.i1;i++)if(F.pl[i]){const a=T-foot((i+.5)*cw);if(a<2.05&&a>-.7)(F.up??=[])[i]=true}if(F.up)for(let i=F.i0+1;i<F.i1;i++)if(F.pl[i]&&F.pl[i]===F.pl[i-1]&&F.up[i-1])F.up[i]=true;if(F.up)for(let i=F.i1-2;i>=F.i0;i--)if(F.pl[i]&&F.pl[i]===F.pl[i+1]&&F.up[i+1])F.up[i]=true}
    // ---- corner stones, plinth, drain pipe
    if(!mod&&!thin&&part===0&&!near&&b.mh===0&&!F.hid((u0+u1)/2,1)){const top=H-.36;
      if(F.first)M.box(u0+F.e0*.045,u0+.24,yb,top,0,.045,STONE,st,FRONT|RIGHT|(F.e0?0:LEFT));if(F.last)M.box(u1-.24,u1+F.e1*.045,yb,top,0,.045,STONE,st,FRONT|LEFT|(F.e1?0:RIGHT))}
    if(part===0&&F.first&&!near&&!F.hid(.36,1)&&L>3.2&&wet<.72&&b.mh===0){const u=.36,c=mod?[196,194,188]:hr()<.5?[92,104,100]:[150,146,136],v0=Math.max(yb,low-.1);M.pipe(u,.042,v0+1.6,H-.42,.07,PAINT,c);M.pipe(u,.052,v0,v0+1.7,.07,IRON,[84,88,86]);M.quad([u-.042,H-.42,.1],[u-.042,H-.12,.4],[u+.042,H-.12,.4],[u+.042,H-.42,.1],PAINT,c);if(H>5)for(let v=v0+1.7;v<H;v+=2.4)M.box(u-.075,u+.075,v,v+.05,0,.12,IRON,[70,72,72],NB)}
    if(near&&part===0&&!mod&&old>.3&&b.mh===0&&!F.up&&fh>2.7){const v=fh+.03+(F.house%7)*.012,K=[34,33,32],G=[62,58,54];M.cable(u0,v,u1,v,.055,.009,0,K);const m=Math.max(2,Math.round((u1-u0)/2.1));for(let i=0;i<m;i++){const a=u0+(u1-u0)*i/m,z=u0+(u1-u0)*(i+1)/m;M.cable(a,v+.075,z,v+.075,.06,.007,.02+.045*r(),i%2?K:G);M.cable(a,v-.05,z,v-.05,.07,.005,.03+.06*r(),K);M.box(a-.012,a+.012,v-.07,v+.1,.0,.075,IRON,[90,88,84],NB|BOTTOM)}
      const u=u0+.55+(F.house%9)*.02;if(u<u1-.3){M.box(u-.11,u+.11,v+.18,v+.46,0,.09,PAINT,[158,156,148],NB|BOTTOM);M.pipe(u+.05,.009,v,v+.2,.05,PAINT,K);if(H>v+2.6)M.pipe(u-.05,.009,v+.4,H-.4,.05,PAINT,K)}}
    if(!n){return}
    // ---- upper floors
    const j0=part===0?1:0;
    let kind=0; // 0 sills, 1 long balcony then small ones, 2 long ones everywhere, 3 small ones, 4 low railings, 5 long one then railings
    if(part===0&&b.floors>1&&b.mh===0){if(mod)kind=bal<.3?6:bal<.42?3:0;else{let a=bal;for(kind=0;kind<5&&(a-=Y.bal[kind])>0;kind++);}}
    const narrow=part===0&&n&&clearOf(F,at)<.6;
    for(let j=j0;j<b.floors;j++){const vb=j*fh,top=j===b.floors-1&&b.floors>2;if(vb+sill<b.mh-.01||vb+fh<low+.6)continue;
      let t=0;if(kind===1)t=j===1?2:top&&hr()<.4?0:1;else if(kind===2)t=top&&bal*37%1<.4?1:2;else if(kind===3)t=top?0:1;else if(kind===4)t=3;else if(kind===5)t=j===1?2:3;else if(kind===6)t=2;if(mod&&t&&b.floors>=3)t=-1;
      if(narrow&&j===1&&t>0&&t<3)t=3;if(vb+sill>H-.6)continue;if(j===1&&F.up)t=mod?-1:0;const slab=vb+(mod?.02:sill-.02),D=t===2?(mod?.85:.62):.42;
      if(t===2&&!near&&!F.hid((u0+u1)/2,vb+1)){const a=F.first?(F.e0<0?.02:.3):0,z=F.last?(F.e1>0?.02:.3):0,x0=u0+a,x1=u1-z;balcony(M,x0,x1,slab,D,mod?3:pat,mod?[150,152,152]:iron,st,F.first,F.last,mod);
        if(!mod)for(let i=F.i0;i<=F.i1;i++){if(j===1&&F.pl&&(F.pl[i]||F.pl[i-1]))continue;const u=clamp(i*cw,x0+.12,x1-.12);bracket(M,u,slab,D,st)}}
      for(let i=F.i0;i<F.i1;i++){const u=(i+.5)*cw,x=[S.modern?2:0][0],v0=vb+sill;if(v0+h>H-.3+.31||F.hid(u,v0+h*.5)||j===1&&F.up&&F.up[i])continue;
        if(!near){if(t>=0||!mod)frameStone(M,u,v0,w,h,mod,st,t===2||t===1?0:1,cap&&!top,thin);if(shut&&cw>w*2+.35&&t!==3)shutters(M,u,v0,w,h,acc);pane(M,F,u,v0,w,h,mod?3:guil&&t!==2&&t!==1?2:1,j,sash,arch);
          if(t===1){const q=w/2+(mod?.2:.3);balcony(M,u-q,u+q,slab,D,mod?3:pat,mod?[150,152,152]:iron,st,true,true,mod);if(!mod&&!(j===1&&F.pl&&F.pl[i]))for(const s of[-1,1])bracket(M,u+s*(q-.16),slab,D,st)}
          else if(t===3)M.cut(u-w/2-.03,u+w/2+.03,v0+.02,v0+.92,.1,pat,iron);
          // washing and flowers
          const life=r();
          if(part===0&&!mod){const e=t===2?D:t===1?D:.12;
            if(life<.06*old*old&&j<b.floors){const c=[[1,1,1],[1,.86,.8],[.8,.92,1],[1,.95,.75]],y=t&&t<3?v0+.9:v0-.12,d=e+(t&&t<3?.04:.3);const nn=2+Math.floor(r()*3);if(!(t&&t<3)){for(const s of[-1,1])M.box(u+s*w*.55-.012,u+s*w*.55+.012,y,y+.02,.02,d+.02,IRON,[70,70,72],ALL)}M.box(u-w*.62,u+w*.62,y+.005,y+.013,d-.004,d+.004,PAINT,[210,210,200],FRONT|TOP|BOTTOM);
              let a=u-w*.6;for(let k=0;k<nn;k++){const g=Math.floor(r()*4),q=[.5,.42,.4,.7][g],hh=[.62,.85,.5,.75][g],m=c[Math.floor(r()*4)];if(a+q>u+w*.66)break;const col=[255*m[0],255*m[1],255*m[2]],sw=(r()-.4)*.09;M.quad([a,y-hh,d+sw],[a,y+.01,d],[a+q,y+.01,d],[a+q,y-hh,d+sw*.6],CUTTEX,col,LAY.misc,[g/4+.25,.998,g/4+.25,.752,g/4,.752,g/4,.998]);a+=q+.05}}
            else if(life<.3&&(t!==3||life<.22)){const y=t&&t<3?slab+.01:v0+.01,d=t&&t<3?D-.24:.02,wd=t===2?Math.min(cw*.8,1.2):w*.8,s=r()*.5;const hi=t&&t<3?.2:.14;M.box(u-wd/2,u+wd/2,y,y+hi,d+.02,d+.17,PAINT,[168,88,56],NB);M.pic(u-wd/2-.05,u+wd/2+.05,y+hi-.06,y+hi+.32,d+.13,CUTTEX,[255,255,255],LAY.misc,s,.5,s+wd*.4,.748)}
            }
          if(mod&&life<.2&&part===0&&t===0){const q=u+w/2+.42;if(q+.36<u1)airCon(M,q,v0-.1)}}
        else{ // finer things, only near the rider
          if(!mod&&!thin){M.box(u-w/2,u+w/2,v0+h-.07,v0+h,.03,.085,STONE,st,FRONT|BOTTOM);const f=t===2||t===1?0:.0;M.box(u-w/2-.24,u+w/2+.24,v0+h+.1,v0+h+.135,.085,.12,STONE,st,ALL);if(t!==1&&t!==2){M.box(u-w/2-.16,u-w/2-.02,v0-.34,v0-.15,0,.1,STONE,st,NB|BOTTOM);M.box(u+w/2+.02,u+w/2+.16,v0-.34,v0-.15,0,.1,STONE,st,NB|BOTTOM)}}
          }}}
    if(part!==0){return}
    if(b.mh>0)return;
    ground(M,F,{st,iron,sash,acc,pat,at,foot,near,hr,fh,mod,old,w:Math.min(w*1.18,cw*.72),h:Math.min(fh-.45,2.7),low,kind,cap},J);
  }
  /** The big plain blocks: floor bands, balconies, blinds boxes, cooling units, seen from far off. */
  function block(M,F,{fh,hr,bal,low,acc}){const {b,gr,part,H,L,u0,u1}=F,{cw,w,h,sill}=gr,r=rng(F.house+F.i0*7),q=hr(),q2=hr(),q3=hr();
    const con=[[196,192,182],[214,211,203],[176,172,164],[222,216,200]][Math.floor(q*4)],par=q2<.3?con:q2<.5?[232,229,221]:q2<.66?acc.map(v=>v*.6+70):null,D=.95+.35*q3,kind=part===0?(bal<.42?6:bal<.8?3:0):(bal<.5?3:0);
    const a0=F.first?.02:0,a1=F.last?.02:0,bh=1.02;
    for(let j=1;j<b.floors;j++){const v=j*fh;if(v<Math.max(b.mh,low+2.4)||F.hid((u0+u1)/2,v+1))continue;M.box(u0+a0,u1-a1,v-.13,v+.09,0,.035,PAINT,con,FRONT|TOP|BOTTOM);
      const run=[];if(kind===6)run.push([u0+a0+.12,u1-a1-.12]);else if(kind===3){const g=Math.floor(q*7)%3;for(let i=F.i0;i<F.i1;i++){const m=(i+(q3>.8?j:0))%3;if(g===0){if(m===0&&i+1<F.i1){run.push([i*cw+.12,(i+2)*cw-.12]);i++}}else if(g===1?m!==1:i%2===0)run.push([(i+.5)*cw-w/2-.45,(i+.5)*cw+w/2+.45])}}
      for(const [a,z] of run){if(z-a<1)continue;M.box(a,z,v-.12,v+.04,.03,D,PAINT,con,ALL);
        if(par)M.box(a,z,v+.04,v+bh,D-.09,D,PAINT,par,FRONT|TOP|LEFT|RIGHT|BOTTOM);else if(q2<.84){M.flat(a,z,v+.1,v+bh-.06,D-.03,IRON,q2<.75?[52,66,70]:[74,84,80]);M.box(a,z,v+bh-.05,v+bh,D-.06,D,IRON,[150,152,152],FRONT|TOP|BOTTOM)}else{M.cut(a,z,v+.04,v+bh,D-.03,3,[92,94,96]);M.box(a,z,v+bh-.04,v+bh,D-.06,D,IRON,[92,94,96],FRONT|TOP)}
        for(const x of[a,z-.08])M.box(x,x+.08,v+.04,v+bh,.03,D-.03,PAINT,par||con,LEFT|RIGHT|TOP);
        const e=r();if(e<.16&&z-a>2.2)M.box(a+.3,a+1.02,v+.05,v+.62,.06,.36,PAINT,[218,217,210],NB);else if(e<.24)M.box(z-.75,z-.1,v+.1,v+fh-.2,.04,.5,PAINT,[206,204,196],NB)}
      if(kind!==6)for(let i=F.i0;i<F.i1;i++)if(r()<.07){const u=(i+.5)*cw+w/2+.42;if(u+.4<u1&&!run.some(x=>u>x[0]-.5&&u<x[1]+.5))airCon(M,u,v+sill-.15)}}
    if(L>6&&F.first&&part===0)M.pipe(.3,.06,Math.max(b.mh,low),H-.2,.08,PAINT,con)}
  /** Metres of footway in front of the wall. */
  function clearOf(F,at){for(const d of[.6,1,1.5,2.2]){const [x,z]=at((F.u0+F.u1)/2,d),k=W.maskAt(x,z);if(k&&k.road>0)return d-.4}return 2.2}
  function frameStone(M,u,v,w,h,mod,st,sill,cap,thin){const a=u-w/2,b=u+w/2;
    if(thin){const c=[212,207,194],f=.11;M.box(a-f,a,v,v+h,0,.04,PAINT,c,FRONT|LEFT|RIGHT);M.box(b,b+f,v,v+h,0,.04,PAINT,c,FRONT|LEFT|RIGHT);M.box(a-f,b+f,v+h,v+h+f,0,.04,PAINT,c,ALL);M.box(a-f-.05,b+f+.05,v-.09,v,0,.13,STONE,st,ALL);return}
    if(mod){const c=[206,202,192];M.box(a-.05,a,v,v+h,0,.045,PAINT,c,FRONT|LEFT|RIGHT);M.box(b,b+.05,v,v+h,0,.045,PAINT,c,FRONT|LEFT|RIGHT);M.box(a-.05,b+.05,v+h,v+h+.05,0,.045,PAINT,c,FRONT|TOP|BOTTOM);M.box(a-.1,b+.1,v-.06,v,0,.12,STONE,st,ALL);return}
    const f=.2,d=.085;M.box(a-f,a,v,v+h,0,d,STONE,st,FRONT|LEFT|RIGHT);M.box(b,b+f,v,v+h,0,d,STONE,st,FRONT|LEFT|RIGHT);M.box(a-f,b+f,v+h,v+h+f,0,d,STONE,st,ALL);
    if(sill)M.box(a-f-.05,b+f+.05,v-.15,v,0,.15,STONE,st,ALL);else M.box(a-f,b+f,v-.18,v,0,.05,STONE,st,FRONT|LEFT|RIGHT);
    if(cap)M.box(a-f-.04,b+f+.04,v+h+f,v+h+f+.09,0,.17,STONE,st,ALL)}
  /** Open wooden shutters, flat on the wall. */
  function shutters(M,u,v,w,h,c){const k=Math.max(...c)>200?[70,96,78]:c.map(v=>v+16),l=w/2-.02;for(const s of[-1,1]){const a=u+s*(w/2+.13)+(s<0?-l:0);M.box(a,a+l,v+.01,v+h-.01,.03,.075,PAINT,k,NB|BOTTOM);for(let i=0;i<3;i++)M.box(a+.05,a+l-.05,v+h*(.05+i*.32),v+h*(.32+i*.32),.075,.082,PAINT,k.map(v=>v*.8),FRONT)}}
  /** A window: ty as in Pen.open. Houses keep one room to a floor. */
  function pane(M,F,u,v,w,h,ty,j,sash,arch=0){M.open(u-w/2,u+w/2,v,v+h,.012,GLASS,sash,ty,hash2(F.house+j*31,Math.round((F.k0+u)*50)),hash2(F.house,j*7+3)%7,arch)}
  function balcony(M,a,b,y,D,pat,iron,st,c0,c1,mod){
    if(mod)M.box(a,b,y-.16,y,0,D,PAINT,[208,204,196],ALL);else M.sweep(a,b,0,0,[[0,y-.17],[D-.08,y-.16],[D,y-.07],[D,y],[0,y]],STONE,st,(c0?1:0)|(c1?2:0));
    const d=D-.05,h=mod?1.02:.96,A=a+(c0?.05:0),B=b-(c1?.05:0);M.cut(A,B,y+.02,y+h,d,pat,iron);if(c0)M.cutSide(A,.01,d,y+.02,y+h,pat,iron);if(c1)M.cutSide(B,.01,d,y+.02,y+h,pat,iron);
    M.box(A-.02,B+.02,y+h,y+h+.03,d-.028,d+.028,IRON,iron,FRONT|TOP|BOTTOM|(c0?LEFT:0)|(c1?RIGHT:0));if(c0){M.box(A-.02,A+.02,y+h,y+h+.03,0,d,IRON,iron,TOP|LEFT|RIGHT|BOTTOM);M.box(A-.017,A+.017,y,y+h,d-.017,d+.017,IRON,iron,FRONT|LEFT|RIGHT)}if(c1){M.box(B-.02,B+.02,y+h,y+h+.03,0,d,IRON,iron,TOP|LEFT|RIGHT|BOTTOM);M.box(B-.017,B+.017,y,y+h,d-.017,d+.017,IRON,iron,FRONT|LEFT|RIGHT)}}
  const bracket=(M,u,y,D,st)=>M.sweep(u-.075,u+.075,0,0,[[0,y-.5],[.1,y-.4],[D*.72,y-.25],[D*.72,y-.16]],STONE,st,3);
  const airCon=(M,u,v)=>{M.box(u-.36,u+.36,v,v+.52,.06,.36,PAINT,[222,221,215],ALL);M.box(u-.3,u+.12,v+.07,v+.45,.36,.365,PAINT,[70,72,74],FRONT);M.box(u-.3,u-.26,v-.08,v,0,.34,IRON,[120,120,118],ALL);M.box(u+.26,u+.3,v-.08,v,0,.34,IRON,[120,120,118],ALL)};

  // =============================================================== the street floor
  function ground(M,F,o,J){
    const {S,gr,L,r,u0,u1,H}=F,{n,cw}=gr,{st,iron,sash,acc,at,foot,near,hr,fh,mod,old,w,h}=o,T=.05+h,[mx,mz]=at((u0+u1)/2,0),clear=clearOf(F,at),kd=F.b.kind;
    const pl=F.pl,free=[];for(let i=F.i0;i<F.i1;i++)if(!pl||!pl[i])free.push(i);
    // a house let to one shop from end to end keeps a door of its own for the flats above
    let own=-1;if(pl&&!free.length&&F.i1-F.i0===n&&n>=3&&H>5&&pl[0]===pl[n-1]&&pl[0].size<2&&!look(pl[0]).chain){own=hr()<.5?0:n-1}
    const wood=hr()<.6&&!mod,door=own>=0?own:free.length?free[Math.floor(hr()*free.length)]:-1,dp=[0,1,2,7,3,0][Math.floor(hr()*6)],lc=Math.max(...acc)<60?acc.map(v=>v+14):acc,garage=hr()<(mod?.3:.12),closed=!pl&&L>3&&hr()<.03+.07*old;
    let i9=1;const B=(x0,x1,y0,y1,d0,d1,c,f=NB|BOTTOM)=>M.box(x0,x1,y0,y1,d0,d1,PAINT,c,f);
    const doorway=(u,v0,v1,wd,cell,c)=>{ // leaf, fanlight above
      const a=u-wd/2,b=u+wd/2,H2=v1-v0,leaf=H2>2.45?Math.min(2.3,H2-.4):H2,vl=v0+leaf;
      M.open(a,b,v0,vl,.014,DOOR,c,cell,F.house,0);
      if(leaf<H2-.1){B(a,b,vl,vl+.08,.01,.07,c);M.open(a,b,vl+.08,v1,.012,GLASS,sash,0,F.house+i9++,F.house%7,0);if(!mod)M.cut(a,b,vl+.08,v1,.04,5,iron,2.2);}};
    const jambs=(u,v0,v1,wd,skip)=>{if(mod){const c=[196,192,184];if(!skip){M.box(u-wd/2-.05,u-wd/2,v0,v1,0,.05,PAINT,c,FRONT|LEFT|RIGHT);M.box(u+wd/2,u+wd/2+.05,v0,v1,0,.05,PAINT,c,FRONT|LEFT|RIGHT)}M.box(u-wd/2-.05,u+wd/2+.05,v1,v1+.05,0,.05,PAINT,c,ALL);return}
      const f=Math.min(.2,cw/2-wd/2),d=.1;if(!skip){M.box(u-wd/2-f,u-wd/2,v0,v1,0,d,STONE,st,FRONT|LEFT|RIGHT);M.box(u+wd/2,u+wd/2+f,v0,v1,0,d,STONE,st,FRONT|LEFT|RIGHT)}M.box(u-wd/2-f,u+wd/2+f,v1,v1+.2,0,d,STONE,st,ALL)};
    const steps=(u,v,vf,wd)=>{const k=Math.max(1,Math.round((v-vf)/.17));for(let q=0;q<k;q++){const y=v-(v-vf)*q/k,d=.13+(q)*.27;M.box(u-wd/2-.2,u+wd/2+.2,vf-.45,y,0,d+(k>1?.12:0),STONE,st,NB)}};
    const low=(u,v0,v1,wd)=>{ // a window with an iron grille over a stone apron
      r();pane(M,F,u,v0,wd,v1-v0,mod?3:v1-v0<1.1?0:2,0,sash);if(!mod&&r()<.6)M.cut(u-wd/2-.02,u+wd/2+.02,v0,v1,.09,r()<.5?5:3,iron)};
    if(pl)for(let i=F.i0;i<F.i1;){const p=pl[i];let e=i+1;while(e<F.i1&&pl[e]===p)e++;if(p){let a=i,z=e;if(own===a)a++;else if(own===z-1)z--;if(z>a)shop(M,F,o,p,a,z,J,{T,clear,jambs,steps,low})}i=e}
    for(let i=F.i0;i<F.i1;i++){if(pl&&pl[i]&&i!==own)continue;const u=(i+.5)*cw,vf=foot(u),drop=.05-vf,avail=T-vf;if(F.hid(u,1.4))continue;
      if(near){ if(!mod&&avail>1.9&&drop<.75){const k=vf+1.62;if(i===door){M.box(u+w/2+.06,u+w/2+.18,k,k+.1,.1,.108,PAINT,[36,62,128],FRONT);M.box(u+w/2+.09,u+w/2+.105,k+.025,k+.075,.108,.11,PAINT,[236,236,230],FRONT);M.box(u+w/2+.125,u+w/2+.15,k+.025,k+.075,.108,.11,PAINT,[236,236,230],FRONT);}}continue}
      if(avail<.7){if(avail>-.2)M.box(u-w/2-.2,u+w/2+.2,vf-.3,T+.2,0,.06,STONE,st,FRONT|TOP|LEFT|RIGHT);continue}
      const isDoor=i===door;
      if(drop>1.6){ // the street lies far below: a cellar door there, a window here
        const v0=.72;jambs(u,v0,T,w);M.box(u-w/2-.25,u+w/2+.25,v0-.16,v0,0,.15,STONE,st,ALL);low(u,v0,T,w);
        const wall=(a,b)=>{if(b>a+.02)M.box(u-w/2-.2,u+w/2+.2,a,b,0,.04,STONE,st,FRONT)},win=(a,b)=>{jambs(u,a,b,w);M.box(u-w/2-.24,u+w/2+.24,a-.13,a,0,.13,STONE,st,ALL);low(u,a,b,w)};
        let y=v0-.16;if(drop>5.2){const a=vf+3;if(a+1.3<y-.3){wall(a+1.5,y);win(a,a+1.3);y=a-.13}}
        const top=vf+Math.min(2.15,drop+.32);if(isDoor||r()<.45){wall(top+.2,y);jambs(u,vf,top,w);doorway(u,vf,top,w,isDoor?dp:r()<.5?3:5,lc);steps(u,vf+.02,vf,w)}else if(r()<.7&&top-vf>1.8){wall(top+.2,y);win(top-.75,top);wall(vf-.4,top-.88)}else wall(vf-.4,y);
        continue}
      if(avail<1.9){const v0=vf+Math.max(.12,avail*.2);jambs(u,vf-.3,T,w);M.box(u-w/2,u+w/2,vf-.4,v0,0,.07,STONE,st,FRONT|TOP);low(u,v0,T,w);continue}
      const tall=drop>.75,s=tall||clear<.5&&drop>.2?vf:Math.max(vf,.05),v0=s;
      jambs(u,vf-.4,T,w);
      if(isDoor||(r()<.3&&!mod)){const c=isDoor?lc:r()<.6?lc:[150,146,136];doorway(u,v0,T,w,isDoor?(mod?6:dp):dp,isDoor&&mod?[120,122,124]:c);steps(u,v0,vf,w)}
      else if(closed){M.open(u-w/2,u+w/2,vf-.05,T-.3,.014,DOOR,mod?[150,152,150]:[128,132,126],4,F.house,0);B(u-w/2,u+w/2,T-.3,T,.01,.1,lc);steps(u,vf+.03,vf,w)}
      else if(garage){M.open(u-w/2,u+w/2,vf-.05,T,.014,DOOR,mod?[176,176,172]:lc,mod?4:5,F.house,0);steps(u,vf+.03,vf,w)}
      else{const q=s+(mod?.85:.72);M.box(u-w/2,u+w/2,vf-.4,q-.13,0,.03,STONE,st,FRONT|TOP);M.box(u-w/2-.05,u+w/2+.05,q-.13,q,0,.14,STONE,st,ALL);low(u,q,T,w)}}
    if(!near&&!mod){ // plinth between the openings
      for(let i=F.i0;i<F.i1;i++){const x0=i*cw+(i===F.i0&&F.first?.24:0),x1=(i+.5)*cw-w/2-.2,y0=(i+.5)*cw+w/2+.2,y1=(i+1)*cw-(i===F.i1-1&&F.last?.24:0),t=Math.max(.55,o.low+.35);for(const [a,b] of[[x0,x1],[y0,y1]])if(b-a>.06&&!F.hid((a+b)/2,.4)&&foot((a+b)/2)<t-.08)M.box(a,b,o.low-.5,t,0,.035,STONE,st,FRONT|TOP)}}
    // ---- a lantern on the wall here and there
    if(near===false&&!mod&&old>.62&&L>4&&F.house%5===0&&fh>2.8){const u=u1-.32,v=Math.max(fh*.96,o.foot(u)+2.9),c=[24,30,28];M.box(u-.015,u+.015,v+.36,v+.39,0,.5,IRON,c,ALL);M.box(u-.04,u+.04,v+.2,v+.5,0,.02,IRON,c,NB|BOTTOM);const x=.45;M.box(u-.02,u+.02,v+.3,v+.37,x-.02,x+.02,IRON,c,ALL);M.sweep(u-.13,u+.13,0,0,[[x-.13,v+.22],[x+.13,v+.22]],IRON,c,0);
      M.box(u-.1,u+.1,v-.12,v+.2,x-.1,x+.1,LAMP,[255,206,132],NB);for(const a of[-.1,.085])for(const d of[x-.1,x+.087])M.box(u+a,u+a+.016,v-.12,v+.2,d-.002,d+.016,IRON,c,ALL);M.box(u-.13,u+.13,v+.2,v+.24,x-.13,x+.13,IRON,c,ALL);M.box(u-.07,u+.07,v+.24,v+.3,x-.07,x+.07,IRON,c,ALL);M.box(u-.08,u+.08,v-.17,v-.12,x-.08,x+.08,IRON,c,ALL)}
    // ---- the name of the house, on a stone board over the ground floor
    if(!near&&F.title&&F.part===0){const wd=clamp(F.title.length*.15,1.1,Math.min(3.6,u1-u0-.5)),uc=(u0+u1)/2,T=.05+Math.min(fh-.45,2.7),busy=F.pl&&F.pl.some(Boolean),hh=.36,put=(u,v,w,h,d,c)=>{M.box(u-w/2,u+w/2,v-h/2,v+h/2,0,d,STONE,c,ALL);letter(F,J,TITLE,u,v,d+.012,w-.1,h-.06,0,{name:F.title,tag:'t',lines:h>.5?3:2})};
      if(!busy&&!mod&&wd>=1){const v=clamp((T+fh)/2,T+hh/2+.02,fh+.1);if(!F.hid(uc,v)&&v+hh<H-.3)put(uc,v,wd,hh,.12,[226,220,206])}
      // a plate at eye height by the corner where a shop or a canopy leaves no room above
      else for(const [k,u] of[[F.i0,u0+.46],[F.i1-1,u1-.46]]){const v=foot(u)+2;if(F.pl&&F.pl[k]||F.hid(u,v)||v+.4>H)continue;put(u,v,.84,.56,.1,[214,206,190]);break}}
    // ---- the name of the street at the corner
    if(!near)for(const [on,u] of[[F.corner0,u0+.72],[F.corner1,u1-.72]])if(on&&L>2.4){const [x,z]=at(u,2.5),k=W.nearestStreet(x,z,22,{named:true});if(!k||!k.name||Math.abs(k.dx*F.tx+k.dz*F.tz)<.6)continue;const v=Math.min(fh+.13,clamp(fh,foot(u)+2.5,foot(u)+3.7)),p=plaques.get(k.name),s=p%4/4,t=(p>>2)/8;M.box(u-.44,u+.44,v-.22,v+.22,.0,.115,PAINT,[222,224,218],LEFT|RIGHT|TOP|BOTTOM);M.pic(u-.44,u+.44,v-.22,v+.22,.115,PLAQ,[255,255,255],0,s+.001,t+.001,s+.249,t+.124)}
  }
  // =============================================================== the front of one business, bays a to z of a house
  const ROOM=[7,7,10,10,14,12,11,8,12,13,13,8,14],WARM=[1,1,1,1,0,0,0,0,1,1,0,0,0],ICON=[0,1,-1,-1,4,-1,6,-1,7,-1,-1,-1,-1];
  const shade=(c,k,q=0)=>c.map(v=>Math.max(0,Math.min(245,v*k+q)));
  const FLATS=/apart|studio|loft|flat|house|hous|room|stay|suite|alojamento|casa |home|living|bnb|guest|residen|\bap\b/i;
  /** Register letters: u middle, v middle, d in front of the wall, w by h metres. side ±1: a board standing out from the wall, read from either side. */
  function letter(F,J,X,u,v,d,w,h,side=0,o=null){const q=u*F.sc,x=F.ax+F.tx*q+F.nx*d,z=F.az+F.tz*q+F.nz*d,sp=o?{...X,...o}:X,rx=side?F.nx*side:-F.tx,rz=side?F.nz*side:-F.tz;w=Math.round(w*10)/10;h=Math.round(h*50)/50;
    J.signs.push({x,y:Math.round(F.b.ground*50)/50+v,z,rx,rz,w,h,key:sp.name+'|'+sp.kind+sp.fg.join()+'|'+w+'x'+h+(o?.tag||''),spec:sp,glow:sp.kind==='neon'?1.6:sp.kind==='box'?.22:sp.kind==='gild'?-.14:0,d:0,want:0,cell:null})}
  function shop(M,F,o,P,a,z,J,{T,clear,jambs,steps,low}){
    const {S,gr,H}=F,{n,cw}=gr,{st,sash,foot,near,fh,mod,old,w}=o,X=look(P),r=rng(X.h),t=P.t,sup=t===TR.super,food=t<=TR.bar,main=F.m===P.m,mid=(a+z)/2*cw;if(F.hid(mid,1.4))return;
    const B=(x0,x1,y0,y1,d0,d1,c,f=NB|BOTTOM)=>M.box(x0,x1,y0,y1,d0,d1,PAINT,c,f),TB=r(),q0=a===F.i0&&F.first&&!mod&&n>0&&a===0?.26:.05,q1=z===n&&F.last&&!mod?.26:.05,xa=a*cw+q0,xb=z*cw-q1,W0=xb-xa;
    const ff=[foot(xa+.1),foot(mid),foot(xb-.1)],fl=Math.min(...ff),fu=Math.max(...ff),avail=T-fu;
    // flats to let: an ordinary door with a small brass plate
    const plate=!(F.up&&F.up[a])&&t===TR.hotel&&!X.chain&&(FLATS.test(P.name)&&!/hotel|hostel/i.test(P.name)||z-a<2&&H<9);
    // ---- where the front stands: at the usual height, or lower when the street lies below the house
    let top=T,room=fh*1.12-.26;if(T-fu>3.45){top=fu+2.75;const g=T-top-.8;if(g<1)top+=Math.min(.45,Math.max(0,g))}const deep=top<T,up=!!(F.up&&F.up[a]),half=!up&&avail<1.9,roof=fh+gr.sill+gr.h+.14;
    const chainy=X.chain||sup||mod&&!X.old||t===TR.bank||t===TR.pharmacy&&TB<.6,mode=half?0:up||chainy?2:TB<.42+.6*(X.old?1:0)+.1*(t===TR.clothes||t===TR.books)&&!deep||deep&&TB<.5?1:0;   // 0 granite openings, 1 painted wooden front, 2 modern glass front
    if(up)top=Math.max(fu+1.95,Math.min(fu+3.3,roof-.58));
    const sv=top+(mode?.02:.23),sh=up&&!plate?Math.max(.3,Math.min(X.chain?.62:.52,roof-top-.04)):plate||half?0:Math.max(.3,Math.min(sup?.85:X.chain?.62:.52,(deep&&top+1<T?1e9:Math.max(room,sv+.42))-sv));
    const fc=mode===2?(X.chain||sup?(Math.min(...X.bg)>170?[214,214,208]:shade(X.bg,.92)):[[58,60,62],[206,204,198],[46,40,36],[120,118,112]][Math.floor(r()*4)]):mode===1?(X.kind==='gild'||X.kind==='paint'&&Math.min(...X.bg)<150?shade(X.bg,1.05,6):o.lc??accentColour(S.accent)):sash,fr=mode===2?(Math.max(...fc)>170?[70,72,74]:shade(fc,.6,18)):fc;
    const dq=X.h>>>3,di=sup?Math.floor((P.i0+P.i1)/2):P.i0+dq%(P.i1-P.i0),dw=Math.max(a,Math.min(z-1,di)),hasDoor=di>=a&&di<z||n<3,ty=sup?6:WARM[t]?7:t===TR.pharmacy||t===TR.market?6:5,rm=t===TR.market&&r()<.4?9:ROOM[t],ow=mode===2?cw-.1:mode===1?Math.min(cw-.32,2.7):w,seed=X.h&255;
    if(half||plate){ // its door, or the grille of a cellar, and the name on a plate
      if(!near)for(let i=a;i<z;i++){const u=(i+.5)*cw,vf=foot(u);if(T-vf<.7)continue;if(T-vf<1.9){const v0=vf+Math.max(.12,(T-vf)*.2);jambs(u,vf-.3,T,w);M.box(u-w/2,u+w/2,vf-.4,v0,0,.07,STONE,st,FRONT|TOP);low(u,v0,T,w);continue}
        const v0=T-vf>3.3?vf:Math.max(vf,.05),v1=Math.min(T,v0+2.9);jambs(u,vf-.4,v1,w);if(i===dw){M.open(u-w/2,u+w/2,v0,v0+2.25,.014,DOOR,sash,1,seed,0);M.open(u-w/2,u+w/2,v0+2.25,v1,.012,GLASS,sash,0,seed,3)}else{M.box(u-w/2,u+w/2,vf-.4,v0+.75,0,.05,STONE,st,FRONT|TOP);low(u,v0+.75,v1,w)}steps(u,v0,vf,w);
        if(v1<T-.05)M.box(u-w/2-.2,u+w/2+.2,v1+.2,T+.2,0,.04,STONE,st,FRONT|TOP)}
      else if(!main)return;
      const u=(dw+.5)*cw+(dw===z-1?-1:1)*(w/2+Math.min(.34,cw/2-w/2)),v=Math.max(foot(u)+1.62,half?T+.1:0),pw=half?.9:.5,ph=half?.42:.34;if(near||!main)return;M.box(u-pw/2-.02,u+pw/2+.02,v-ph/2-.02,v+ph/2+.02,.05,.115,PAINT,[36,34,32],ALL);letter(F,J,X,u,v,.122,pw,ph,0,{kind:'gild',fg:[228,190,96],below:'',tag:'p'});return}
    if(near){ // small things: menu, handles, opening hours, papers
      for(let i=a;i<z;i++){const u=(i+.5)*cw,vf=foot(u),v0=Math.max(vf,deep?vf:.05),isD=i===dw&&hasDoor,dd=mode?.075:.03;
        if(isD)for(const q of sup?[-.06,.06]:[.06])M.box(u+q-.013,u+q+.013,v0+.85,v0+(mode===2?1.55:1.2),dd,dd+.06,IRON,mode===2?[190,190,186]:[176,146,84],ALL);
        else if(t===TR.clothes||t===TR.shop){if((X.h>>i&3)===0)M.pic(u-.3,u+.3,v0+.75,v0+1.65,mode?.071:.02,TEX,[255,255,255],LAY.paper,.5,.375,.75,.75)}}
      const u=(dw+.5)*cw,s=u+ow/2+.36<xb||mode===2?1:-1,v=foot(u)+1.5;
      if(mode===2)M.pic(u+.2,u+ow/2-.12>u+.42?u+.42:u+ow/2-.1,v-.1,v+.18,.074,TEX,[255,255,255],LAY.paper,.75,.375,1,.75);
      if(food&&t!==TR.bakery){const m=mode===2?u-ow/2+.35:u+s*(ow/2+Math.max(.2,(cw-ow)/2)),e=mode===2?.07:mode?.12:.1,q=X.h&1?0:.25,hh=.3,ww=.2;M.box(m-ww-.025,m+ww+.025,v-hh-.025,v+hh+.025,e-.03,e+.035,PAINT,[40,28,20],ALL);M.pic(m-ww,m+ww,v-hh,v+hh,e+.038,TEX,[255,255,255],LAY.paper,q+.002,.001,q+.248,.374)}
      return}
    // ---- backing, plinth and pillars
    const full=mode===2||mode===1;
    if(full){const bd=.05;B(xa,xb,fl-.4,up?roof+.03:top+.02,0,bd,fc,FRONT|LEFT|RIGHT|TOP);if(mode===1){for(let i=a;i<=z;i++){const u=Math.max(xa+.09,Math.min(xb-.09,i*cw)),vf=foot(u);B(u-.09,u+.09,vf-.35,top,bd,.13,fc,FRONT|LEFT|RIGHT);B(u-.045,u+.045,vf+.35,top-.2,.13,.145,shade(fc,1.25,6),NB|BOTTOM);M.box(u-.105,u+.105,vf-.35,vf+.18,0,.155,STONE,st,NB)}}else M.box(xa,xb,fl-.4,fl+.12,.02,.07,STONE,shade(st,.55),FRONT|TOP|LEFT|RIGHT)}
    // ---- glass, joined across bays in a modern front
    for(let i=a;i<z;){const isD=i===dw&&hasDoor;let e=i+1;if(mode===2&&!isD&&fu-fl<.5)while(e<z&&!(e===dw&&hasDoor)&&(e-i+1)*cw<6.8)e++;
      const u=(i+e)/2*cw,wd=mode===2?(e-i)*cw-.1:ow,vf=foot((i+.5)*cw),lo=Math.max(!isD&&mode===2&&fu-fl<.5?fu:vf,deep?-99:.05),base=isD?(mode===2?.02:.26):sup?.18:mode===2?(food?.1:.35):t===TR.clothes?.3:.45,x0=Math.max(u-wd/2,xa+.02),x1=Math.min(u+wd/2,xb-.02),gd=full?.062:.012;
      if(!full){jambs(u,vf-.4,top,w)}
      M.open(x0,x1,lo+(full?base:0),top-(full?.04:0),gd,GLASS,fr,ty,seed,rm);if(!full)B(x0,x1,lo,lo+base,.012,.06,isD?fr:fr,FRONT|TOP);else if(mode===1&&base>.2)M.pic(x0+.03,x1-.03,lo+.04,lo+base-.05,.055,TEX,shade(fc,1.2,5),LAY.door,.02,.34,.23,.49);
      const f=mode===2?.04:.06,D0=gd,D1=gd+.05;B(x0,x0+f,lo,top,D0,D1,fr,FRONT|RIGHT);B(x1-f,x1,lo,top,D0,D1,fr,FRONT|LEFT);B(x0,x1,top-.06,top,D0,D1,fr,FRONT|BOTTOM);const tr=Math.min(top-.35,lo+2.12);
      if(isD){B(x0,x1,tr-.035,tr+.035,D0,D1,fr,FRONT|TOP|BOTTOM);if(sup){for(const q of[-.42,.42])B(u+(x1-x0)*q*.62-.03,u+(x1-x0)*q*.62+.03,lo,tr,D0,D1,fr,FRONT|LEFT|RIGHT);B(u-.045,u+.045,lo,tr,D0,D1+.01,fr,FRONT|LEFT|RIGHT);B(u-.9,u+.9,tr+.04,tr+.17,D0,D1+.09,[60,62,64],ALL);B(x0+.1,x1-.1,lo+1.05,lo+1.12,D0,D0+.006,[214,40,40],FRONT)}else{B(u-.05,u+.05,lo,tr,D0,D1,fr,FRONT|LEFT|RIGHT);if(mode===2&&x1-x0>2.2)for(const q of[-1,1])B(u+q*.95-.025,u+q*.95+.025,lo,tr,D0,D1,fr,FRONT|LEFT|RIGHT)}steps(u,lo,vf,Math.min(wd,w+.3))}
      else{const m=Math.max(1,Math.round((x1-x0)/(sup?1.9:1.5)));for(let k=1;k<m;k++){const x=x0+(x1-x0)*k/m;B(x-.022,x+.022,lo+base,top,D0,D1,fr,FRONT|LEFT|RIGHT)}if(!full)M.box(u-w/2,u+w/2,vf-.4,lo,0,.13,STONE,st,FRONT|TOP);else if(mode===1)B(x0,x1,tr-.03,tr+.03,D0,D1,fr,FRONT|TOP|BOTTOM);
        if(sup)for(let k=0;k<m;k++)if((X.h>>k*2+i&3)!==3){const x=x0+(x1-x0)*(k+.5)/m,q=2+(k+i+(X.h>>>5))%4,s0=q%4*.25,t0=(q>>2)*.375,y=lo+base+.28;M.pic(x-.42,x+.42,y,y+1.26,gd+.006,TEX,[255,255,255],LAY.paper,s0+.001,t0+.001,s0+.249,t0+.374)}}
      i=e}
    // ---- when the front stands low: the wall above it up to the next floor
    const bt=sv+sh+.1;if(deep){const y=Math.max(bt+.16,.3),win=T-y>.95,g=[];
      for(let i=a;i<z;i++){const u=(i+.5)*cw;if(win){if(y-.13>Math.max(bt,0))M.box(u-w/2-.2,u+w/2+.2,Math.max(bt-.1,0),y-.1,0,.04,STONE,st,FRONT);jambs(u,y,T,w);M.box(u-w/2-.24,u+w/2+.24,y-.13,y,0,.13,STONE,st,ALL);low(u,y,T,w)}g.push(u-w/2-.19,u+w/2+.19)}
      if(!win){const c=Math.max(T+.24,bt+.05);M.box(xa,xb,mode?top:top+.19,c,0,.045,STONE,st,FRONT|LEFT|RIGHT);M.box(xa-.03,xb+.03,c,c+.13,0,.1,STONE,st,ALL);   // the street floor all in granite, closed by a band
        if(!mode){g.unshift(xa);g.push(xb);for(let k=0;k<g.length;k+=2)if(g[k+1]-g[k]>.05)M.box(g[k],g[k+1],fl-.4,top+.19,0,.045,STONE,st,FRONT|LEFT|RIGHT)}}}
    // ---- the board over the front
    const by0=sv+.01,by1=sv+sh,bd=mode?.19:.15,ta=mode?xa:Math.max(xa,a*cw+(cw-w)/2-.2),tb=mode?xb:Math.min(xb,z*cw-(cw-w)/2+.2);
    if(!mode||mode===2)B(ta,tb,by0,by1,.02,bd,X.kind==='tile'?[214,216,210]:X.bg,ALL);else M.sweep(ta,tb,0,0,[[0,by0],[.15,by0],[.15,by1-.02],[.22,by1+.01],[.22,by1+.05],[0,by1+.08]],PAINT,X.kind==='tile'?fc:X.bg,3);
    const bf=mode===1?.15:bd;if(X.kind==='tile')M.pic(ta+.02,tb-.02,by0+.02,by1-.02,bf+.004,TEX,[255,255,255],LAY.paper,0,.8755,(tb-ta)/sh/8,.9995);
    else if(X.chain||X.kind==='box'){if(mode!==1)B(ta,tb,by0,by0+.05,bd,bd+.012,X.line,FRONT|TOP)}else if(X.kind!=='neon'&&X.kind!=='metal'){const c=X.kind==='gild'?[190,146,62]:X.fg;for(const y of[by0+.035,by1-.055])B(ta+.05,tb-.05,y,y+.014,bf,bf+.006,c,FRONT);for(const x of[ta+.05,tb-.064])B(x,x+.014,by0+.035,by1-.042,bf,bf+.006,c,FRONT)}
    if(main)letter(F,J,X,(ta+tb)/2,(by0+by1)/2,bf+.018,Math.min(tb-ta-.16,(sh-.08)*(sup?7:9)),sh-(X.kind==='box'?.12:.13),0,Math.min(...X.bg)>150?{dark:1}:null);
    // ---- awning, its name on the hanging edge
    const aw=r(),sun=[.62,.55,.68,.3,.6,.12,.15,.25,.25,.3,0,.3,0][t];let awn=false;
    if(aw<sun&&!up&&!X.chain&&clear>1.1&&sv-.45-fl>2.02){awn=true;const D=Math.min(1.35,clear-.1),y1=sv-.02,y0=Math.max(y1-.42,fu+2.2),plain=r()<.6,dk=X.kind==='tile'?[36,66,130]:Math.min(...X.bg)>150?shade(X.fg,.95,8):shade(X.bg,1.35,12),li=[232,226,210],m=plain?Math.max(2,Math.round(W0/1.6)):Math.max(4,Math.round(W0/.34)),e=.23;
      for(let k=0;k<m;k++){const x=ta+(tb-ta)*k/m,y=ta+(tb-ta)*(k+1)/m,c=plain||k%2?dk:li;for(let q=0;q<3;q++){const f=t=>[y1+(y0-y1)*t-.07*Math.sin(t*Math.PI),bf+.01+(D-bf)*t],[v0,d0]=f(q/3),[v1,d1]=f((q+1)/3);M.quad([x,v1,d1],[x,v0,d0],[y,v0,d0],[y,v1,d1],PAINT,c)}M.flat(x,y,y0-e,y0,D+.002,PAINT,c)}
      for(const x of[ta,tb])M.quad([x,y0,bf],[x,y0,D],[x,y1,bf],[x,y1,bf],PAINT,shade(dk,.85));M.box(ta,tb,y0-.015,y0+.015,D-.03,D,IRON,[90,92,94],ALL);
      if(plain){B(ta,tb,y0-e-.012,y0-e,D-.004,D+.006,li,FRONT|TOP|BOTTOM);if(main)letter(F,J,X,(ta+tb)/2,y0-e/2,D+.02,Math.min(tb-ta-.2,e*11),e-.05,0,{kind:'box',fg:li,below:'',lines:1,tag:'a'})}}
    // ---- a sign on an iron arm, a green cross for a pharmacy
    const hang=r(),u=X.h&8?ta+.06:tb-.06,ko=o.kind===1||o.kind===2||o.kind===3||o.kind===5||o.kind===6,hy=Math.min(fu+2.86,(ko&&!deep&&!up?fh*1.12-.42:H-.5)-.24),IR=[30,30,32];
    if(main&&!awn&&!sup&&hy-.24>fu+2.05&&clear>.5){
      if(t===TR.pharmacy){const c=[40,232,96],x=.62,g=[236,240,234];for(const [p,q] of[[.36,.12],[.12,.36]])M.box(u-.05,u+.05,hy-q,hy+q,x-p,x+p,LAMP,c,LEFT|RIGHT);for(const [p,q] of[[.38,.14],[.14,.38]])M.box(u-.045,u+.045,hy-q,hy+q,x-p,x+p,PAINT,g,ALL);M.box(u-.02,u+.02,hy-.02,hy+.02,0,x-.3,IRON,IR,ALL)}
      else if(hang<(t===TR.bar?.85:t===TR.restaurant?.6:t===TR.bank?.5:X.chain?.6:.4)){const ic=ICON[t],x0=bf+.06,wd=Math.min(.78,clear+.1),hh=.44,iron=IR;M.box(u-.014,u+.014,hy+hh/2+.05,hy+hh/2+.08,0,x0+wd+.04,IRON,iron,ALL);for(const q of[x0+.08,x0+wd-.1])M.box(u-.006,u+.006,hy+hh/2,hy+hh/2+.05,q,q+.014,IRON,iron,FRONT|LEFT|RIGHT);
        if(ic>=0&&hang<.14&&!X.chain){const q=.27,x=x0+q+.05,v=hy,s0=ic%4/4,t0=(ic>>2)/4,uv=[s0+.002,t0+.248,s0+.248,t0+.248,s0+.248,t0+.002,s0+.002,t0+.002],uw=[uv[2],uv[3],uv[0],uv[1],uv[6],uv[7],uv[4],uv[5]];M.quad([u+.022,v-q,x-q],[u+.022,v-q,x+q],[u+.022,v+q,x+q],[u+.022,v+q,x-q],CUTTEX,[255,255,255],LAY.misc,uv);M.quad([u-.022,v-q,x+q],[u-.022,v-q,x-q],[u-.022,v+q,x-q],[u-.022,v+q,x+q],CUTTEX,[255,255,255],LAY.misc,uw)}
        else{M.box(u-.025,u+.025,hy-hh/2,hy+hh/2,x0,x0+wd,PAINT,X.kind==='tile'?[238,240,236]:X.bg,ALL);for(const s of[-1,1])letter(F,J,X,u+s*.034/F.sc,hy,x0+wd/2,wd-.08,hh-.07,s,{below:'',tag:'h',...(Math.min(...X.bg)>150?{dark:1}:{})})}}}
    // ---- warm lamps beside the door in the evening trades
    if((t===TR.restaurant||t===TR.bar)&&!mod&&!awn&&mode!==2&&sv-fu>2.3)for(const x of[ta+.12,tb-.12]){const v=top-.42;M.box(x-.05,x+.05,v,v+.17,.12,.22,LAMP,[255,206,132],NB|BOTTOM);M.box(x-.06,x+.06,v+.17,v+.2,.1,.23,IRON,IR,ALL);M.box(x-.02,x+.02,v+.05,v+.1,.02,.12,IRON,IR,LEFT|RIGHT|TOP|BOTTOM)}
  }

}
