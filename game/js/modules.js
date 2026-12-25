// What the city is dressed with. Each file exports init(G). "early" ones run before the world is loaded, "late" ones once the start button shows. "fixed" ones only place shapes that never change.
const m=(name,when)=>({name,src:`./mods/${name}.js`,early:when==='early',late:when==='late',fixed:when==='fixed'});
export const MODULES=[m('ui','early'),m('sound','early'),m('bridges','fixed'),m('centre','fixed'),m('outer','fixed'),m('names'),m('facades'),m('riverside'),m('green'),m('street'),m('bike'),m('clutter','late'),m('traffic','late'),m('people','late'),m('river','late')];
