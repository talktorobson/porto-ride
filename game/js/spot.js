// A place somebody wants to show: where the bike stands, where the rider looks and the light, short enough for a link. ?spot=x,z,y,yaw,look sideways,look up&sky=. Metres and degrees.
const RAD=Math.PI/180,DEG=a=>+(Math.atan2(Math.sin(a),Math.cos(a))/RAD).toFixed(1);
/** The end of a link that opens the ride just as it looks now. look: [sideways, up], if not where the rider looks now. */
export const spotLink=(G,look=[G.ride.lookX,G.ride.lookY])=>{const r=G.ride,p=r.pos;return`?spot=${[+p.x.toFixed(1),+p.z.toFixed(1),+p.y.toFixed(1),DEG(r.yaw),DEG(look[0]),DEG(look[1])].join(',')}&sky=${G.sky||'evening'}`};
/** What such a link says, or null if there is none or it is broken. */
export function readSpot(params){const v=(params.get('spot')||'').split(',').map(s=>s.trim()?+s:NaN);if(v.length!==6||!v.every(Number.isFinite))return null;const[x,z,y,yaw,lx,ly]=v;return{x,z,y,yaw:yaw*RAD,lookX:lx*RAD,lookY:Math.max(-.9,Math.min(1.2,ly*RAD))}}
/** Put the rider there. A place in the river or off the map becomes the nearest street. */
export function goTo(G,s){const {ride,world:W}=G,out=s.x<W.x0+20||s.z<W.z0+20||s.x>W.x0+W.w-20||s.z>W.z0+W.h-20,g=out?null:W.surfaceAt(s.x,s.z,s.y+.8);
  if(!g||!g.deck&&g.y<W.level+.35){const c=(v,a,l)=>Math.max(a+20,Math.min(a+l-20,v));ride.dock(c(s.x,W.x0,W.w),c(s.z,W.z0,W.h),s.y);return false}
  ride.place(s.x,s.z,s.yaw,s.y+.8);ride.input.ease=1;for(let i=0;i<40;i++)ride.update(.05);ride.input.ease=0;   // the bike settles on the slope, as it stood for the one who sent it
  ride.pitch=Math.atan(ride.grade)*.75-.13;ride.lookX=s.lookX;ride.lookY=s.lookY;return true}
