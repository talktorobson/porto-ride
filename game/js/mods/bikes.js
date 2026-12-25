// The bikes to choose from: what they are called and what sets them apart. js/mods/bike.js builds the chosen one, and only that one.
// Materials are colour, roughness, metalness, finish, as in bike.js. After a change of shape: node pipeline/bike_ao.mjs, after any change of looks: node pipeline/bike_pictures.mjs
// wear: what the rider of this bike has on, as seen from the saddle. Sleeve and trousers are colour and roughness, pin the light of a stripe, cuff a white shirt, slim narrower sleeves and shoes.
// The same person from outside, for the scene after a fall, comes from pipeline/riders.py.
export const BIKES={
  classic:{name:'Classic',shade:'ao.json',wear:{sleeve:[0x1f2536,.86],trousers:[0x1d2232,.9],glove:[.17,.27,.5],shoe:[0x141314,.34],sole:0x0e0d0d,cuff:true}},
  flower:{name:'Flower',woman:true,wear:{sleeve:[0x23251f,.88],trousers:[0x20221d,.9],pin:.10,glove:[.17,.27,.5],shoe:[0x151313,.3],sole:0x0e0d0d,slim:.92},shade:'ao_flower.json',goods:'flowers',
    paint:[0xe79aa6,.34,.05,1],guard:[0xf6efe0,.38,0,1],grip:[0x9a5f34,.6,0,6],bell:[0xe5352b,.2,.05,1],wicker:[0xe9e0cd,0xdfd4bd,0xf1eadb,0xd6cab1],stake:0xcdbfa4},
  offroad:{name:'Off road',wear:{sleeve:[0x4a2f1e,.5],trousers:[0x3d4d62,.9],glove:[1,1,1],shoe:[0x6e4527,.6],sole:0x2a1c12},shade:'ao_offroad.json',goods:null,rough:true,
    paint:[0xd4521a,.38,.1,1],bar:[0x1b1c1f,.42,.5,8],grip:[0x1a1a1b,.88,0,3],bell:[0x202124,.35,.6,2],wheel:.372,axle:-.97}};
/** A kind there is, whatever was stored. */
export const kindOf=k=>Object.hasOwn(BIKES,k)?k:'classic';
