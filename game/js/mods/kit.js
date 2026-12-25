// Small modelling kit shared by traffic, people and river: gathers triangles with a finish each, smooths them, and one material that draws them all, instanced.
import * as THREE from 'three';
/** A finish. c: sRGB hex, k: what it is (KIND), r rough, m metal, e glow. */
export const KIND={plain:0,paint:1,brake:2,text:3,plate:4,roof:5,sign:6,cloth:7,lamp:8};
export const fin=(c,r=.6,m=0,k=0,e=0)=>({c:[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255],r,m,k,e});
const V=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]};
/** Smooth curve through points [x,y] that never overshoots. */
export function curve(p){const n=p.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]));m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2/(1/d[i-1]+1/d[i]);
  return x=>{if(x<=p[0][0])return p[0][1];if(x>=p[n-1][0])return p[n-1][1];let i=0;while(x>p[i+1][0])i++;const h=p[i+1][0]-p[i][0],t=(x-p[i][0])/h,a=t*t,b=a*t;return p[i][1]*(2*b-3*a+1)+m[i]*h*(b-2*a+t)+p[i+1][1]*(3*a-2*b)+m[i+1]*h*(b-a)}}
export class Kit{
  constructor(){this.P=[];this.M=[];this.W=[];this.U=[];this.w=null;this.X=[]}
  /** wheel or bone data given to every triangle until changed: [a,b,c,d] or function(point)→[4] */
  tag(w){this.w=w;return this}
  tri(a,b,c,m,ua=[0,0],ub=ua,uc=ua){const n=cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]);if(Math.hypot(...n)<1e-8)return;this.P.push(a,b,c);this.M.push(m);this.U.push(ua,ub,uc);const f=this.w;if(typeof f==='function')this.W.push(f(a),f(b),f(c));else this.W.push(f,f,f)}
  quad(a,b,c,d,m,uv){if(uv){this.tri(a,b,c,m,uv[0],uv[1],uv[2]);this.tri(a,c,d,m,uv[0],uv[2],uv[3])}else{this.tri(a,b,c,m);this.tri(a,c,d,m)}return this}
  box(x,y,z,hx,hy,hz,m,o={}){const {yaw=0,pitch=0,roll=0,top=1,topz=top}=o,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    const f=(a,b,c)=>{let X=a*hx*(b>0?top:1),Y=b*hy,Z=c*hz*(b>0?topz:1),q;q=X*cr-Y*sr;Y=X*sr+Y*cr;X=q;q=Y*cp-Z*sp;Z=Y*sp+Z*cp;Y=q;q=X*cy+Z*sy;Z=-X*sy+Z*cy;return[x+q,y+Y,z+Z]};
    const c=[f(-1,-1,-1),f(1,-1,-1),f(1,1,-1),f(-1,1,-1),f(-1,-1,1),f(1,-1,1),f(1,1,1),f(-1,1,1)];
    for(const[i,j,k,l]of[[1,0,3,2],[4,5,6,7],[5,1,2,6],[0,4,7,3],[3,7,6,2],[0,1,5,4]])this.quad(c[i],c[j],c[k],c[l],m);return this}
  /** Skin over rings of points. mat: finish or (i,j)→finish|null. closed: ring closes on itself. caps: 1 first, 2 last. */
  skin(R,mat,{closed=true,caps=3}={}){const f=typeof mat==='function'?mat:()=>mat;for(let i=0;i<R.length-1;i++){const A=R[i],B=R[i+1],n=A.length;for(let j=0;j<(closed?n:n-1);j++){const k=(j+1)%n,m=f(i,j);if(m)this.quad(A[j],A[k],B[k],B[j],m)}}
    if(closed)for(const[e,i]of[[1,0],[2,R.length-1]])if(caps&e){const r=R[i],c=[0,0,0];for(const p of r)for(let q=0;q<3;q++)c[q]+=p[q]/r.length;const m=f(Math.min(i,R.length-2),0)||f(0,1);for(let j=0;j<r.length;j++){const k=(j+1)%r.length;i?this.tri(r[j],r[k],c,m):this.tri(r[k],r[j],c,m)}}return this}
  /** Round bar between two points, or along a path. r may be a list. */
  tube(p,r,n,m,caps=3){const R=[];let u=null;for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],d=unit([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);if(!u)u=unit(cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0]));else{const k=u[0]*d[0]+u[1]*d[1]+u[2]*d[2];u=unit([u[0]-d[0]*k,u[1]-d[1]*k,u[2]-d[2]*k])}const v=cross(d,u),q=Array.isArray(r)?r[i]:r,g=[];
      for(let j=0;j<n;j++){const t=j/n*6.2832,c=Math.cos(t)*q,s=Math.sin(t)*q;g.push([p[i][0]+u[0]*c+v[0]*s,p[i][1]+u[1]*c+v[1]*s,p[i][2]+u[2]*c+v[2]*s])}R.push(g)}return this.skin(R,m,{caps})}
  ball(x,y,z,rx,ry,rz,nu,nv,m,v0=0,v1=1){const R=[];for(let i=0;i<=nv;i++){const t=(v0+(v1-v0)*i/nv)*Math.PI,s=Math.max(Math.sin(t),1e-3),g=[];for(let j=0;j<nu;j++){const a=j/nu*6.2832;g.push([x+Math.cos(a)*s*rx,y+Math.cos(t)*ry,z+Math.sin(a)*s*rz])}R.push(g)}return this.skin(R,m,{caps:0})}
  /** Nearest hit of a straight look at what is modelled so far: dir 'f' from the front (−z), 'r' from behind, 's' from the right (+x), 't' from above. u,v: x,y | x,y | z,y | x,z */
  see(dir,u,v,n=this.M.length){const ax=dir==='s'?0:dir==='t'?1:2,p=ax===0?2:0,q=ax===1?2:1,sg=dir==='f'?-1:1;let best=null,P=this.P;for(let t=0;t<n;t++){const a=P[t*3],b=P[t*3+1],c=P[t*3+2],d=(b[p]-a[p])*(c[q]-a[q])-(c[p]-a[p])*(b[q]-a[q]);if(Math.abs(d)<1e-9)continue;const s=((u-a[p])*(c[q]-a[q])-(c[p]-a[p])*(v-a[q]))/d,r=((b[p]-a[p])*(v-a[q])-(u-a[p])*(b[q]-a[q]))/d;if(s<-1e-4||r<-1e-4||s+r>1.0002)continue;const h=a[ax]+(b[ax]-a[ax])*s+(c[ax]-a[ax])*r;if(best===null||h*sg>best*sg)best=h}return best}
  /** A patch lying on the model: four corners in the view plane, off metres proud of it. both: mirrored in x too. */
  patch(dir,c,nu,nv,m,{off=.006,both=false,uv=null,solid=this.solid}={}){const sg=dir==='f'?-1:1,G=[];for(let i=0;i<=nv;i++){const l=[];for(let j=0;j<=nu;j++){const s=j/nu,t=i/nv,a=[c[0][0]+(c[1][0]-c[0][0])*s,c[0][1]+(c[1][1]-c[0][1])*s],b=[c[3][0]+(c[2][0]-c[3][0])*s,c[3][1]+(c[2][1]-c[3][1])*s],u=a[0]+(b[0]-a[0])*t,v=a[1]+(b[1]-a[1])*t,h=this.see(dir,u,v,solid);l.push(h===null?null:dir==='s'?[h+off,v,u]:dir==='t'?[u,h+off,v]:[u,v,h+sg*off])}G.push(l)}
    for(const k of both?[1,-1]:[1])for(let i=0;i<nv;i++)for(let j=0;j<nu;j++){const q=[G[i][j],G[i][j+1],G[i+1][j+1],G[i+1][j]];if(q.some(p=>!p))continue;const f=p=>[p[0]*k,p[1],p[2]];const T=(s,t)=>[uv[0]+(uv[2]-uv[0])*s,uv[1]+(uv[3]-uv[1])*t];this.quad(...q.map(f),m,uv?[T(j/nu,i/nv),T((j+1)/nu,i/nv),T((j+1)/nu,(i+1)/nv),T(j/nu,(i+1)/nv)]:null)}return this}
  /** Finished geometry. crease in degrees; tags become the attribute aW. */
  done(crease=38){const n=this.M.length,F=[],near=new Map(),key=p=>Math.round(p[0]*2000)+','+Math.round(p[1]*2000)+','+Math.round(p[2]*2000),K=[];
    for(let t=0;t<n;t++){const a=this.P[t*3],b=this.P[t*3+1],c=this.P[t*3+2];F.push(cross([b[0]-a[0],b[1]-a[1],b[2]-a[2]],[c[0]-a[0],c[1]-a[1],c[2]-a[2]]));for(let q=0;q<3;q++){const k=key(this.P[t*3+q]);K.push(k);let l=near.get(k);if(!l)near.set(k,l=[]);l.push(t)}}
    const U=F.map(unit),cs=Math.cos(crease*Math.PI/180),pos=new Float32Array(n*9),nor=new Int8Array(n*9),col=new Uint8Array(n*12),mat=new Uint8Array(n*12),uv=new Float32Array(n*6),wh=new Float32Array(n*12);
    for(let t=0;t<n;t++){const m=this.M[t],f=U[t];for(let q=0;q<3;q++){const i=t*3+q,s=[0,0,0];for(const o of near.get(K[i])){const g=U[o];if(g[0]*f[0]+g[1]*f[1]+g[2]*f[2]>cs){s[0]+=F[o][0];s[1]+=F[o][1];s[2]+=F[o][2]}}const v=unit(s),p=this.P[i];
        for(let k=0;k<3;k++){pos[i*3+k]=p[k];nor[i*3+k]=Math.round(v[k]*127);col[i*4+k]=m.c[k]*255}col[i*4+3]=m.k;mat.set([m.r*255,m.m*255,Math.min(1,m.e)*255,0],i*4);uv.set(this.U[i],i*2);if(this.W[i])wh.set(this.W[i],i*4)}}
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3,true));g.setAttribute('aC',new THREE.BufferAttribute(col,4));g.setAttribute('aM',new THREE.BufferAttribute(mat,4));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setAttribute('aW',new THREE.BufferAttribute(wh,4));
    g=index(g);g.computeBoundingSphere();g.userData.keep=true;return g}
}
// join equal corners (raw values, so packed numbers stay packed)
function index(g){const A=Object.values(g.attributes),n=g.attributes.position.count,m=new Map(),I=new Uint32Array(n),keep=[];for(let i=0;i<n;i++){let k='';for(const a of A)for(let c=0;c<a.itemSize;c++)k+=(a.array instanceof Float32Array?Math.round(a.array[i*a.itemSize+c]*4000):a.array[i*a.itemSize+c])+'|';let v=m.get(k);if(v===undefined){v=keep.length;m.set(k,v);keep.push(i)}I[i]=v}
  const o=new THREE.BufferGeometry();for(const[k,a]of Object.entries(g.attributes)){const s=a.itemSize,b=new a.array.constructor(keep.length*s);for(let i=0;i<keep.length;i++)for(let c=0;c<s;c++)b[i*s+c]=a.array[keep[i]*s+c];o.setAttribute(k,new THREE.BufferAttribute(b,s,a.normalized))}o.setIndex(new THREE.BufferAttribute(keep.length>65535?I:new Uint16Array(I),1));return o}
/** The one material. Per instance: iC colour, iA (turn of the wheels, steering, picture number, brake light). opts.vertex: extra GLSL working on p (place) and q (normal). */
export function kitMaterial({map=null,cell=[1,1,1],vertex='',head='',side=THREE.DoubleSide}={}){
  const m=new THREE.MeshStandardMaterial({side});const uni=m.userData.uni={atlas:{value:map},cell:{value:new THREE.Vector3(...cell)},time:{value:0}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
attribute vec4 aC;attribute vec4 aM;attribute vec4 aW;attribute vec3 iC;attribute vec4 iA;uniform float time;uniform vec3 cell;varying vec4 kC;varying vec4 kM;varying vec2 kU;varying vec3 kP;flat varying float kK;
${head}`).replace('#include <beginnormal_vertex>',`vec3 p=position,q=normal;float kind=aC.w;kK=kind;kM=aM/255.;kU=uv;kP=position;kC=vec4(aC.rgb*aC.rgb/65025.,1.);float taxi=step(999.,iA.z),pic=iA.z-taxi*1000.;
if(kind==1.||kind==5.&&taxi<.5)kC.rgb*=iC;else if(kind==5.)kC.rgb=vec3(.02,.27,.2);else if(kind==2.)kM.z=.12+iA.w*.9;else if(kind==4.)kU+=vec2(mod(pic,cell.x)*cell.y,-floor(pic/cell.x)*cell.z);else if(kind==6.&&taxi<.5)p=vec3(0.,.4,0.);
${vertex||`if(aW.w>.5){float a=iA.x,c=cos(a),s=sin(a);vec2 r=p.yz-aW.xy;p.yz=aW.xy+vec2(r.x*c-r.y*s,r.x*s+r.y*c);q.yz=vec2(q.y*c-q.z*s,q.y*s+q.z*c);if(aW.w>1.5){a=iA.y;c=cos(a);s=sin(a);r=p.xz-vec2(aW.z,aW.y);p.xz=vec2(aW.z,aW.y)+vec2(r.x*c+r.y*s,-r.x*s+r.y*c);q.xz=vec2(q.x*c+q.z*s,-q.x*s+q.z*c);}}`}
vec3 objectNormal=q;`).replace('#include <begin_vertex>','vec3 transformed=p;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 kC;varying vec4 kM;varying vec2 kU;varying vec3 kP;flat varying float kK;uniform sampler2D atlas;vec3 glow;')
    .replace('#include <map_fragment>',`vec3 kc=kC.rgb;if(kK==3.||kK==4.){vec4 t=texture2D(atlas,kU);kc=t.rgb*(kK==3.?kC.rgb:vec3(1.));if(t.a<.4)discard;}
diffuseColor.rgb=kc;glow=kc*kM.z*3.;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.04,kM.x);').replace('#include <metalnessmap_fragment>','float metalnessFactor=kM.y;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=glow;')};
  m.customProgramCacheKey=()=>'kit'+vertex.length+'_'+head.length;return m}
/** Instances written afresh each frame: begin(), add(...), end(). */
export class Flock{
  constructor(scene,geo,mat,max,{shadow=true,receive=true,depth=null,dents=false}={}){const m=this.mesh=new THREE.InstancedMesh(geo.clone(),mat,max);m.geometry.userData.keep=true;this.iC=new THREE.InstancedBufferAttribute(new Uint8Array(max*3),3,true);this.iA=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);m.geometry.setAttribute('iC',this.iC);m.geometry.setAttribute('iA',this.iA);
    if(dents){this.D=[0,1].map(i=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);a.setUsage(THREE.DynamicDrawUsage);m.geometry.setAttribute('iD'+i,a);return a});this.dirty=new Uint8Array(max)}
    for(const a of[m.instanceMatrix,this.iC,this.iA])a.setUsage(THREE.DynamicDrawUsage);m.castShadow=shadow;m.receiveShadow=receive;m.frustumCulled=false;m.count=0;m.visible=false;if(depth)m.customDepthMaterial=depth;scene.add(m);this.max=max;this.n=0;this.tris=geo.index.count/3}
  begin(){this.n=0}
  /** Place by heading, pitch (nose up) and roll. c: [r,g,b] 0..255 */
  add(x,y,z,yaw,pitch,roll,c,a0,a1,a2,a3,s=1){const i=this.n;if(i>=this.max)return false;this.n++;const e=this.mesh.instanceMatrix.array,o=i*16,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cr=Math.cos(roll),sr=Math.sin(roll);
    // Ry·Rx·Rz
    e[o]=(cy*cr+sy*sp*sr)*s;e[o+1]=cp*sr*s;e[o+2]=(-sy*cr+cy*sp*sr)*s;e[o+3]=0;e[o+4]=(-cy*sr+sy*sp*cr)*s;e[o+5]=cp*cr*s;e[o+6]=(sy*sr+cy*sp*cr)*s;e[o+7]=0;e[o+8]=sy*cp*s;e[o+9]=-sp*s;e[o+10]=cy*cp*s;e[o+11]=0;e[o+12]=x;e[o+13]=y;e[o+14]=z;e[o+15]=1;
    const k=this.iC.array;k[i*3]=c[0];k[i*3+1]=c[1];k[i*3+2]=c[2];const A=this.iA.array;A[i*4]=a0;A[i*4+1]=a1;A[i*4+2]=a2;A[i*4+3]=a3;return true}
  /** Dents of the one just added: two places on the body with their depth, or nothing. */
  dent(d){const i=this.n-1,A=this.D;if(!A||!d&&!this.dirty[i])return;for(let k=0;k<8;k++)A[k>>2].array[i*4+(k&3)]=d?d[k]:0;this.dirty[i]=d?1:0;A[0].needsUpdate=A[1].needsUpdate=true}
  end(){const m=this.mesh;m.count=this.n;m.visible=this.n>0;if(this.n)for(const a of[m.instanceMatrix,this.iC,this.iA]){a.clearUpdateRanges();a.addUpdateRange(0,this.n*a.itemSize);a.needsUpdate=true}}
}
/** Canvas picture as a texture. */
export function drawn(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
/** Quick test whether a ball may be seen. */
const fr=new THREE.Frustum,mx=new THREE.Matrix4,sp=new THREE.Sphere;let stamp=-1;
export function sees(G,x,y,z,r){if(stamp!==G.time){stamp=G.time;fr.setFromProjectionMatrix(mx.multiplyMatrices(G.camera.projectionMatrix,G.camera.matrixWorldInverse))}sp.center.set(x,y,z);sp.radius=r;return fr.intersectsSphere(sp)}
