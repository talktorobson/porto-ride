// Landmarks outside the old centre: Gaia, Boavista, the palace gardens, the stadium and the ocean front.
import {kitMaterial,Marks} from './outer/kit.js';
import * as gaia from './outer/gaia.js';
import * as town from './outer/town.js';
import * as coast from './outer/coast.js';
export async function init(G){
  const M=G.landmarks=new Marks(G,G.mat.landmark=kitMaterial(G));
  const all=[...Object.values({pilar:gaia.pilar,lodges:gaia.lodges,cable:gaia.cable}),town.rosaMota,town.musica,town.column,town.alfandega,town.stadium,town.serralves,coast.forts,coast.lights,coast.pergola,coast.net,coast.shore];
  for(const f of all)try{f(G,M)}catch(e){console.error('outer',f.name,e)}
  G.tick.push(()=>M.update(G.still?1e9:3));
}
