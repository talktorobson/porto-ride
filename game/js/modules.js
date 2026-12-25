// What the city is dressed with. Each file exports init(G). "early" ones run before the world is loaded.
const m=(name,early)=>({name,src:`./mods/${name}.js`,early});
export const MODULES=[m('ui',true),m('sound',true),m('weather'),m('bridges'),m('centre'),m('outer'),m('foz'),m('ribeira'),m('names'),m('facades'),m('riverside'),m('green'),m('street'),m('clutter'),m('traffic'),m('people'),m('river'),m('bike')];
