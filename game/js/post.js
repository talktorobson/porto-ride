// The picture after the picture: shade in corners, glow, shafts of light, film colours. Also keeps the last frame so that wet streets and the river can mirror it.
import * as THREE from 'three';
/** What mirrors read: last frame's colours, its depths, and where its camera stood. */
export const mirror={ssC:{value:null},ssZ:{value:null},ssVP:{value:new THREE.Matrix4},ssOn:{value:0}};
/** March along a reflected ray through the last frame. Returns colour, and how sure it is. */
export const MIRROR=`
uniform sampler2D ssC,ssZ;uniform mat4 ssVP;uniform float ssOn;
vec4 ssr(vec3 P,vec3 R,float jit){if(ssOn<.5)return vec4(0.);float t=.25,pt=0.;for(int i=0;i<15;i++){float s=t*(1.+.34*jit);vec4 c=ssVP*vec4(P+R*s,1.);if(c.w<.2)break;vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float z=texture2D(ssZ,u).g,d=c.w-z;
  if(d>0.&&d<(s-pt)*1.3+.25){float a=pt,b=s;for(int k=0;k<4;k++){float m=(a+b)*.5;vec4 e=ssVP*vec4(P+R*m,1.);if(e.w>texture2D(ssZ,e.xy/e.w*.5+.5).g)b=m;else a=m;}c=ssVP*vec4(P+R*b,1.);u=c.xy/c.w*.5+.5;vec2 f=smoothstep(vec2(0.),vec2(.12,.08),u)*smoothstep(vec2(0.),vec2(.12,.08),1.-u);return vec4(min(texture2D(ssC,u).rgb,vec3(6.)),f.x*f.y);}
  pt=s;t*=1.42;}return vec4(0.);}`;
const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const Z='uniform sampler2D tD;uniform vec2 nf;float lin(float d){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}';
export function makePost(G){
  const {renderer:R,scene,camera}=G,gl=R.getContext();if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))return null;
  const half={type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
  const main=new THREE.WebGLRenderTarget(4,4,{...half,depthBuffer:true,samples:G.touch?Math.min(4,R.capabilities.maxSamples):4,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});main.texture.minFilter=THREE.LinearFilter;
  // two halves in turn: the one that is being filled and the one that mirrors read
  const small=new THREE.WebGLRenderTarget(4,4,half),nearest={...half,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter},raw=new THREE.WebGLRenderTarget(4,4,nearest),ao=new THREE.WebGLRenderTarget(4,4,half),down=Array.from({length:5},()=>new THREE.WebGLRenderTarget(4,4,half)),up=Array.from({length:4},()=>new THREE.WebGLRenderTarget(4,4,half)),rays=new THREE.WebGLRenderTarget(4,4,half);
  const U=v=>({value:v}),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),S2=new THREE.Scene,C2=new THREE.Camera;quad.frustumCulled=false;S2.add(quad);S2.matrixWorldAutoUpdate=false;
  const mk=(fs,un)=>new THREE.ShaderMaterial({vertexShader:V,fragmentShader:'varying vec2 u;'+fs,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false,fog:false});
  const nf=U(new THREE.Vector2),tan=U(new THREE.Vector2),px=U(new THREE.Vector2),hpx=U(new THREE.Vector2);
  const mDown=mk('uniform sampler2D t;uniform vec2 p;uniform float cut;void main(){vec3 c=texture2D(t,u+p*vec2(-.5,-.5)).rgb+texture2D(t,u+p*vec2(.5,-.5)).rgb+texture2D(t,u+p*vec2(-.5,.5)).rgb+texture2D(t,u+p*vec2(.5,.5)).rgb;c=min(c*.25,vec3(24.));if(cut>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-cut)/max(l,1e-4);}gl_FragColor=vec4(c,1.);}',{t:U(null),p:U(new THREE.Vector2),cut:U(0)});
  const mUp=mk('uniform sampler2D t,s;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*4.;for(int i=0;i<4;i++){vec2 d=i==0?vec2(1,1):i==1?vec2(-1,1):i==2?vec2(1,-1):vec2(-1,-1);c+=texture2D(t,u+d*p).rgb*2.+texture2D(t,u+vec2(d.x,0.)*p*(i<2?1.:0.)+vec2(0.,d.y)*p*(i<2?0.:1.)).rgb;}gl_FragColor=vec4(texture2D(s,u).rgb+c/16.,1.);}',{t:U(null),s:U(null),p:U(new THREE.Vector2)});
  // shade where surfaces meet: ten looks around each point, spread on a spiral
  const mAO=mk(`${Z}uniform vec2 tan,px;
vec3 at(vec2 q){float z=lin(texture2D(tD,q).r);return vec3((q*2.-1.)*tan*z,-z);}
void main(){vec3 P=at(u);float z=-P.z;if(z>260.){gl_FragColor=vec4(1.,z,0.,1.);return;}
  vec3 l=P-at(u-vec2(px.x,0.)),r=at(u+vec2(px.x,0.))-P,d=P-at(u-vec2(0.,px.y)),t=at(u+vec2(0.,px.y))-P;vec3 N=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(d.z)<abs(t.z)?d:t));
  float rad=mix(.55,1.6,smoothstep(3.,40.,z));vec2 k=rad/(tan*z)*.5;k*=min(1.,.16/k.y);vec2 g=floor(gl_FragCoord.xy);float a=6.2832*fract(52.9829*fract(dot(g,vec2(.06711,.00584)))),s=0.;
  for(int i=0;i<10;i++){float f=(float(i)+.5)/10.;vec2 o=vec2(cos(a),sin(a))*f*k;a+=2.399963;vec3 v=at(u+o)-P;float q=dot(v,v),n=dot(v,N)-.012*z*.12-.01;s+=max(0.,n)/(q+.012)*max(0.,1.-q/(rad*rad))*sqrt(rad);}
  gl_FragColor=vec4(clamp(1.-s*.17,0.,1.),z,0.,1.);}`,{tD:U(main.depthTexture),nf,tan,px:hpx});
  const mBlur=mk('uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,u).rg;float s=c.x,w=1.;for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){vec2 q=texture2D(t,u+(vec2(i,j)-.5)*px).rg;float k=max(0.,1.-abs(q.y-c.y)/(.04*c.y+.05));s+=q.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}',{t:U(raw.texture),px:hpx});
  // light that streams past roofs and trees when one looks towards the sun
  const mRays=mk('uniform sampler2D t,z;uniform vec3 sun;uniform float asp;void main(){vec3 s=vec3(0.);vec2 d=(sun.xy-u)/22.;vec2 q=u+d*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584))));float w=1.;for(int i=0;i<22;i++){float o=step(2500.,texture2D(z,q).g);vec2 e=(q-sun.xy)*vec2(asp,1.);s+=o*w*exp(-dot(e,e)*7.)*vec3(1.,.74,.44);w*=.955;q+=d;}gl_FragColor=vec4(s/22.*sun.z,1.);}',{t:U(null),z:U(ao.texture),sun:U(new THREE.Vector3),asp:U(1)});
  const mEnd=mk(`${Z}uniform sampler2D t,b,o,r;uniform vec2 px;uniform float rush,time,expo;
float mx(vec3 c){return max(c.r,max(c.g,c.b));}vec3 sq(vec3 c){return c/(1.+mx(c));}vec3 un(vec3 c){return c/max(1e-3,1.-mx(c));}
vec3 look(vec2 q){return sq(texture2D(t,q).rgb);}
// a film curve: soft toe, straight middle, long shoulder
vec3 film(vec3 x){const float P=1.,a=1.02,m=.24,l=.42,c=1.42;float l0=(P-m)*l/a,S0=m+l0,S1=m+a*l0,C2=a*P/(P-S1);vec3 w0=1.-smoothstep(0.,m,x),w2=step(m+l0,x),w1=1.-w0-w2;vec3 T=m*pow(x/m,vec3(c)),L=m+a*(x-m),S=P-(P-S1)*exp(-C2*(x-S0)/P);return T*w0+L*w1+S*w2;}
float gr(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 M=look(u);const vec3 W=vec3(.3,.59,.11);
  float nw=dot(look(u-px*.5),W),se=dot(look(u+px*.5),W),ne=dot(look(u+vec2(px.x,-px.y)*.5),W),sw=dot(look(u+vec2(-px.x,px.y)*.5),W),m=dot(M,W),lo=min(m,min(min(nw,ne),min(sw,se))),hi=max(m,max(max(nw,ne),max(sw,se)));
  if(hi-lo>max(.03,hi*.12)){vec2 d=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));d=clamp(d/(min(abs(d.x),abs(d.y))+max((nw+ne+sw+se)*.031,.0078)),-6.,6.)*px;vec3 A=.5*(look(u-d/6.)+look(u+d/6.)),B=A*.5+.25*(look(u-d*.5)+look(u+d*.5));float l=dot(B,W);M=l<lo||l>hi?A:B;}
  float z=lin(texture2D(tD,u).r);
  if(rush>.01&&z>2.2&&z<900.){vec2 d=(vec2(.5,.52)-u);float k=rush*dot(d,d)*.045*smoothstep(2.2,5.,z)*min(1.,14./z);float j=gr(gl_FragCoord.xy+time);vec3 s=M;for(int i=1;i<6;i++)s+=look(u+d*k*(float(i)-j));M=s/6.;}
  vec3 c=un(M);vec2 a=texture2D(o,u).rg;float ao=mix(a.x,1.,smoothstep(120.,250.,z));float lum=dot(c,W);ao=mix(ao,1.,smoothstep(.5,2.2,lum)*.75);c*=mix(vec3(ao),vec3(1.),vec3(.10,.05,.03)*(1.-ao));
  c+=texture2D(b,u).rgb*vec3(.042,.038,.034)+texture2D(r,u).rgb;
  vec2 v=(u-.5)*vec2(1.,.9);c*=1.-.62*dot(v,v);c*=expo;
  c=film(max(c,0.));float g=dot(c,W);
  c=mix(vec3(g),c,1.16);c=mix(c,c*vec3(.93,1.,1.07)+vec3(.0,.003,.008),(1.-smoothstep(0.,.42,g))*.75);c=mix(c,c*vec3(1.05,1.,.92),smoothstep(.45,.95,g));
  c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));c+=(gr(gl_FragCoord.xy+fract(time)*61.)-.5)*.022;gl_FragColor=vec4(c,1.);}`,
    {tD:U(main.depthTexture),nf,t:U(main.texture),b:U(up[0].texture),o:U(ao.texture),r:U(rays.texture),px,rush:U(0),time:U(0),expo:U(.96)});
  const pass=(m,to)=>{quad.material=m;R.setRenderTarget(to);R.render(S2,C2)};
  const D=new THREE.Vector2,v=new THREE.Vector3;let W=0,H=0,ok=true;
  const size=()=>{R.getDrawingBufferSize(D);if(D.x===W&&D.y===H)return;W=D.x;H=D.y;main.setSize(W,H);const w=Math.ceil(W/2),h=Math.ceil(H/2);small.setSize(w,h);raw.setSize(w,h);ao.setSize(w,h);let a=w,b=h;down.forEach((t,i)=>{a=Math.max(2,Math.ceil(a/2));b=Math.max(2,Math.ceil(b/2));t.setSize(a,b);if(i<4)up[i].setSize(a,b);if(i===0)rays.setSize(a,b)});px.value.set(1/W,1/H);hpx.value.set(1/w,1/h)};
  mirror.ssC.value=small.texture;mirror.ssZ.value=ao.texture;let tested=false;
  const P={on:true,main,exposure:mEnd.uniforms.expo,
    /** Free the big pictures when the plain view is chosen. */
    drop(){for(const t of[main,small,raw,ao,rays,...down,...up])t.setSize(4,4);W=H=0;mirror.ssOn.value=0},
    /** Fewer samples along edges, for a phone that cannot keep up. */
    lighten(){if(main.samples<=2)return false;main.samples=2;main.dispose();return true},
    render(){size();const tm=R.toneMapping,auto=R.shadowMap.autoUpdate,need=R.shadowMap.needsUpdate;R.toneMapping=THREE.NoToneMapping;
      R.setRenderTarget(main);R.render(scene,camera);R.shadowMap.autoUpdate=false;P.info={tris:R.info.render.triangles,calls:R.info.render.calls};
      if(!tested){tested=true;R.setRenderTarget(main);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){console.warn('plain picture: this device cannot keep a bright frame');P.on=false;R.setRenderTarget(null);R.toneMapping=tm;R.shadowMap.autoUpdate=auto;P.drop();R.render(scene,camera);return}}
      nf.value.set(camera.near,camera.far);const ty=Math.tan(camera.fov*Math.PI/360);tan.value.set(ty*camera.aspect,ty);
      mDown.uniforms.cut.value=0;mDown.uniforms.t.value=main.texture;mDown.uniforms.p.value.set(1/W,1/H);pass(mDown,small);
      pass(mAO,raw);pass(mBlur,ao);
      let t=small;down.forEach((d,i)=>{mDown.uniforms.t.value=t.texture;mDown.uniforms.p.value.set(1/t.width,1/t.height);mDown.uniforms.cut.value=i?0:.9;pass(mDown,d);t=d});
      for(let i=3;i>=0;i--){mUp.uniforms.t.value=(i===3?down[4]:up[i+1]).texture;mUp.uniforms.s.value=down[i].texture;mUp.uniforms.p.value.set(1/down[i+1].width,1/down[i+1].height);pass(mUp,up[i])}
      v.copy(G.sunDir).multiplyScalar(5000).add(camera.position).project(camera);const face=camera.getWorldDirection(tmp).dot(G.sunDir),E=mRays.uniforms;E.sun.value.set(v.x*.5+.5,v.y*.5+.5,face>.15?Math.min(1,(face-.15)*2.4)*.34*(G.rays??1):0);E.asp.value=camera.aspect;pass(mRays,rays);
      const e=mEnd.uniforms;e.rush.value=G.still&&!G.rush?0:Math.max(0,Math.min(1,((G.ride?.speed||0)-5)/7.5))*(G.mode==='ride'?1:0);e.time.value=G.time%97;pass(mEnd,null);
      R.toneMapping=tm;R.shadowMap.autoUpdate=auto;R.shadowMap.needsUpdate=false;
      mirror.ssVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);mirror.ssOn.value=1}};
  const tmp=new THREE.Vector3;return P}
