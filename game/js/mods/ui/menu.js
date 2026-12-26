// What the pause menu shows. What its buttons do stands in ../ui.js.
import {SKIES} from '../weather.js';
import {BIKES} from '../bikes.js';
import {ASSIST} from '../../ride.js';
import {esc,icon,QUALITY} from './shell.js';
import {hoodAt} from './data.js';
const deed=(k,sign,text,cls='')=>`<button class="deed ${cls}" data-do="${k}">${icon[sign]}<span>${text}</span></button>`;
const pick=(k,text,on,pic='')=>`<button data-do="${k}" aria-pressed="${!!on}">${pic}<span>${text}</span></button>`;
/** One setting: its name, and a few answers of which one is on. kind: seg (words in a track), skies, or rides (pictures). */
const set=(name,kind,all)=>`<div class="set ${kind}" role="group" aria-label="${name}"><h3>${name}</h3><div class="opts">${all.join('')}</div></div>`;
const each=(o,f)=>Object.entries(o).map(([k,v])=>f(k,v));
export function menuHtml(G,U){
  const street=U.hud.street,hood=hoodAt(G.ride.pos.x,G.ride.pos.z),race=G.race,sky=G.sky||'evening';
  const deeds=[U.hud.harmed&&deed('fix','wrench','Fix bike','warn'),G.plane&&deed('fly','plane','Paper airplane'),race&&deed('race','flag',race.on?'Start the race again':'Downhill race'),race?.on&&deed('norace','stop','Stop the race'),deed('card','camera','Postcard'),deed('map','map','Map'),deed('start','pin','Start somewhere else'),deed('dock','bike','Bike docks')].filter(Boolean).join('');
  return `<button class="x" data-do="resume" aria-label="Close the menu and ride on">${icon.close}</button><div class="sheet" role="dialog" aria-label="Paused"><div class="head"><div><h2>${esc(street||hood)}</h2><p>${street&&street!==hood?`Paused in ${esc(hood)}`:'Paused'}</p></div><button class="go" data-do="resume">Back to the ride</button></div>
<div class="deeds">${deeds}</div>
<div class="sets">${set('Sky','skies',each(SKIES,(k,v)=>pick('s-'+k,v.name,sky===k,`<i class="${k}"></i>`)))}${set('Bike','rides',each(BIKES,(k,v)=>pick('b-'+k,v.name,U.bike===k,`<i><img src="assets/bike/pick_${k}.webp" width="236" height="320" alt=""></i>`)))}${set('E-bike','seg',each(ASSIST,(k,v)=>pick('a-'+k,v.name,G.ride.assist===k)))}${set('Picture','seg',each(QUALITY,(k,v)=>pick('q-'+k,v.name,G.quality===k)))}${set('Sound','seg',[pick('on','On',!U.muted),pick('off','Off',U.muted)])}</div>
<p class="foot"><span>${U.finds.got.size} of ${U.finds.total} small stories found</span><a href="credits.html">Credits</a></p></div>`}
