// The evening air, shared by every material: haze that glows towards the sun and thins with height, and the long shadows beyond the near shadow picture.
import * as THREE from 'three';
/** How high the shade of houses and hills reaches above the ground (pipeline/08_evening.py), and where the near shadow picture lies. */
export const sunMap={shT:{value:null},shR:{value:new THREE.Vector4(0,0,1,1)},shC:{value:new THREE.Vector3(0,0,95)},uWet:{value:0},uNight:{value:0}};
/** The sky of the moment (js/mods/weather.js): how clouded, and the colour of the haze. */
export const mood={cloud:{value:0},haze:{value:new THREE.Color(0xc3d2dc)}};
/** farSun(xz, metres above the ground): 1 in the sun, 0 in the shade; only outside the near shadow picture. */
export const FARSUN=`uniform sampler2D shT;uniform vec4 shR;uniform vec3 shC;uniform float uWet,uNight;float gSunV=1.;
float farSun(vec2 p,float h){float s=texture2D(shT,(p-shR.xy)/shR.zw).r*51.;return mix(1.,smoothstep(-.9,.9,h-s+.55),smoothstep(shC.z*.72,shC.z*.94,length(p-shC.xy)));}`;
export function air(sun){const C=THREE.ShaderChunk,n=sun.toArray().map(v=>v.toFixed(5)).join(',');
  C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif';C.fog_vertex='#ifdef USE_FOG\nvFogV=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
  C.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;varying vec3 vFogV;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear,fogFar;\n#endif\n#endif';
  C.fog_fragment=`#ifdef USE_FOG
{float l=length(vFogV);vec3 v=vFogV/max(l,1e-3);float k=max(dot(v,vec3(${n})),0.),y=vFogV.y/140.;float h=exp(-max(cameraPosition.y,0.)/140.)*(abs(y)<.01?1.:(1.-exp(-y))/y);
#ifdef FOG_EXP2
float f=1.-exp(-fogDensity*l*clamp(h,0.,3.)*(1.+.8*k*k*k*k));
#else
float f=smoothstep(fogNear,fogFar,l);
#endif
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor*.92+vec3(.95,.48,.15)*pow(k,6.)*smoothstep(.09,.15,fogColor.b-fogColor.r),f);}
#endif`;
  const a='directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap';if(!C.lights_fragment_begin.includes(a))console.error('air: light chunk changed');
  C.lights_fragment_begin=C.lights_fragment_begin.replace(a,'\n#ifdef FARSUN\ndirectLight.color*=gSunV;\n#endif\n'+a)}
