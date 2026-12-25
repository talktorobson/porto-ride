// Portuguese number plates, drawn in millimetres. 64 of them in the atlas, sorted by age so that a car gets one that fits its model:
//  0 to 9   00-00-AA, 1999 to 2005, with the yellow strip (year over month)
// 10 to 35  00-AA-00, 2005 to 2019, with the yellow strip
// 36 to 55  AA 00 AA, since March 2020: no dashes, no strip
// 56 to 59  motorbikes: two lines, no blue band. The picture holds the upper line on its left half and the lower line on its right half
// 60 to 63  AA-00-00, before 1992: white on black, with letters of Porto
// Letters follow the year they were really given out (portalclassicos.com, seriedematriculas.pt). The numbers are invented.
export const COLS=4,PLW=256,PLH=56;
const AGES={leon:[13,45],c3:[18,55],mini:[12,55],a2:[0,9],bmw:[27,55],prius:[17,55],etron:[36,55],t2:[60,63],van:[12,55],cargo:[12,55],bus:[10,45],scooter:[56,59]};
/** Plate of a vehicle: its kind and a random number 0..1. */
export const plateFor=(n,r)=>{const[a,b]=AGES[n]||[10,55];return a+Math.floor(r*(b-a+1))};

const OLD='ABCDEFGHIJLMNOPQRSTUVXZ',NEW='ABCDEFGHIJKLMNOPQRSTUVWXYZ';   // K, W and Y came with the series of 2020
const S1=[[1999,'MN'],[2000,'OS'],[2001,'QX'],[2002,'SU'],[2003,'UM'],[2004,'VV'],[2005,'ZJ'],[2005.4,'ZZ']],
  S2=[[2005.4,'AA'],[2006,'BC'],[2007,'CR'],[2008,'EA'],[2009,'HB'],[2010,'IQ'],[2011,'LE'],[2012,'MO'],[2013,'NL'],[2014,'OG'],[2015,'PJ'],[2016,'QS'],[2017,'SI'],[2018,'UB'],[2019,'VX'],[2020,'ZX']],
  S3=[[2020.17,'AA'],[2021,'AF'],[2022,'AN'],[2023,'AV'],[2024,'BG'],[2025,'BQ'],[2026,'CB'],[2026.95,'CN']];
const KEPT=['AM','AP','MG','ME','MX','EP'];   // kept for the army, the navy, the air force and the state
/** The two letters given out at a time (year with fraction). */
function letters(S,L,t){let i=0;while(i<S.length-2&&t>=S[i+1][0])i++;const n=p=>L.indexOf(p[0])*L.length+L.indexOf(p[1]),[a,p]=S[i],[b,q]=S[i+1],k=Math.round(n(p)+(n(q)-n(p))*Math.min(1,(t-a)/(b-a))),s=L[Math.floor(k/L.length)]+L[k%L.length];return KEPT.includes(s)?s[0]+'N':s}

// letters of even stroke like those on the plates (DIN 1451), as lines in a box 34 wide and 65 high. Drawn here so that they look the same on every device
const O='M17 0Q34 0 34 16V49Q34 65 17 65Q0 65 0 49V16Q0 0 17 0Z',G={
  A:'M0 67L17 0L34 67M6 46H28',B:'M0 30H19Q32 30 32 15Q32 0 19 0H0V65H19Q34 65 34 47Q34 30 19 30',C:'M34 19V16Q34 0 17 0Q0 0 0 16V49Q0 65 17 65Q34 65 34 49V46',D:'M0 0H15Q34 0 34 19V46Q34 65 15 65H0Z',E:'M36 0H0V65H36M0 31H30',F:'M36 0H0V70M0 32H30',
  G:'M34 18V16Q34 0 17 0Q0 0 0 16V49Q0 65 17 65Q34 65 34 49V35H18',H:'M0 -5V70M34 -5V70M0 32H34',I:'M17 -5V70',J:'M30 -5V49Q30 65 15 65Q0 65 0 49V46',K:'M0 -5V70M34 -4L0 42M12 27L35 69',L:'M0 -5V65H35',M:'M0 70V0L17 40L34 0V70',N:'M0 70V0L34 65V-5',O,
  P:'M0 70V0H18Q34 0 34 18Q34 36 18 36H0',Q:O+'M19 46L37 69',R:'M0 70V0H18Q34 0 34 17Q34 34 18 34H0M17 34L35 69',S:'M33 17Q33 0 17 0Q1 0 1 16Q1 28 17 32Q34 36 34 49Q34 65 17 65Q0 65 0 48',T:'M-3 0H37M17 0V70',U:'M0 -5V48Q0 65 17 65Q34 65 34 48V-5',V:'M0 -4L17 63L34 -4',
  W:'M-3 -4L7 64L17 12L27 64L37 -4',X:'M0 -4L34 69M34 -4L0 69',Y:'M0 -4L17 34L34 -4M17 34V70',Z:'M-1 0H33L1 65H36',
  0:O,1:'M4 16L20 1V70',2:'M1 18Q1 0 17 0Q33 0 33 17Q33 27 24 38L2 65H36',3:'M1 0H32L15 26Q34 26 34 45Q34 65 16 65Q0 65 0 49',4:'M20 -4L1 50H37M27 30V70',5:'M32 0H4L2 31Q8 24 17 24Q34 24 34 44Q34 65 16 65Q0 65 0 50',6:'M27 -4L5 31M17 24Q34 24 34 44Q34 65 17 65Q0 65 0 44Q0 24 17 24Z',7:'M-1 0H33L12 70',
  8:'M17 0Q32 0 32 15Q32 30 17 30Q2 30 2 15Q2 0 17 0ZM17 30Q34 30 34 47Q34 65 17 65Q0 65 0 47Q0 30 17 30Z',9:'M7 69L29 34M17 41Q0 41 0 21Q0 0 17 0Q34 0 34 21Q34 41 17 41Z','-':'M8 32H26'};
/** A line of text: its middle, the height of the letters, the room for each letter and for a gap. */
function line(x,t,mx,my,h,step,gap,col){const s=h/75,w=[...t].map(c=>c===' '?gap:c==='-'?step*.72:step);let p=mx-w.reduce((a,b)=>a+b)/2;x.strokeStyle=col;x.lineWidth=10.5;x.lineJoin='miter';x.miterLimit=3;
  [...t].forEach((c,i)=>{if(c!==' '){x.save();x.translate(p+w[i]/2-17*s,my-32.5*s);x.scale(s,s);x.stroke(new Path2D(G[c]));x.restore()}p+=w[i]})}
function frame(x,w,h,col){x.strokeStyle=col;x.lineWidth=4;x.beginPath();x.rect(3,3,w-6,h-6);x.stroke()}

/** Draws all of them at the top left of the atlas. r: random numbers. */
export function drawPlates(x,r){const dd=()=>String(1+Math.floor(r()*99)).padStart(2,'0'),any=L=>L[Math.floor(r()*L.length)],WHITE='#f1f1ec',INK='#131313';
  for(let i=0;i<64;i++){const X=i%COLS*PLW,Y=Math.floor(i/COLS)*PLH;x.save();x.beginPath();x.rect(X,Y,PLW,PLH);x.clip();x.translate(X,Y);
    if(i>55&&i<60){const t=2008+(i-56)*3.4,two=t<2020?[dd()+'-'+letters(S2,OLD,t),dd()]:[letters(S3,NEW,Math.min(t,2026))+' '+dd(),any(NEW)+any(NEW)];   // 170 by 135 mm
      two.forEach((s,k)=>{x.save();x.translate(k*PLW/2,0);x.beginPath();x.rect(0,0,PLW/2,PLH);x.clip();x.scale(PLW/2/170,PLH/67.5);x.fillStyle=WHITE;x.fillRect(0,0,170,68);x.save();x.translate(0,-k*67.5);frame(x,170,135,INK);x.restore();line(x,s,85,k?30:38,48,34,14,INK);x.restore()});x.restore();continue}
    x.scale(PLW/520,PLH/110);const black=i>59,strip=i<36;x.fillStyle=black?'#17181a':WHITE;x.fillRect(0,0,520,110);
    if(black){frame(x,520,110,'#d9d9d4');line(x,['OP','TU','MT','OP'][i-60]+'-'+dd()+'-'+dd(),260,55,76,56,0,'#eeeeea');x.restore();continue}
    let t,s;if(i<10){t=1999.6+i*.57;s=dd()+'-'+dd()+'-'+letters(S1,OLD,t)}else if(strip){t=2005.5+(i-10)*.57;s=dd()+'-'+letters(S2,OLD,t)+'-'+dd()}else{t=2020.3+(i-36)*.345;s=letters(S3,NEW,t)+' '+dd()+' '+any(NEW)+any(NEW)}
    line(x,s,strip?260:282,55,76,strip?53:57,34,INK);
    // blue band: twelve stars over the P
    x.fillStyle='#1b3f9c';x.fillRect(0,0,43,110);x.fillStyle='#ffd21f';for(let k=0;k<12;k++){const a=k*Math.PI/6;x.beginPath();x.arc(23+13*Math.sin(a),32-13*Math.cos(a),2.5,0,7);x.fill()}line(x,'P',23,80,32,20,0,'#fff');
    if(strip){x.fillStyle='#f4c51c';x.fillRect(478,0,42,110);line(x,String(Math.floor(t)%100).padStart(2,'0'),498,35,27,16.5,0,INK);line(x,String(1+Math.floor(t%1*12)).padStart(2,'0'),498,75,27,16.5,0,INK)}
    frame(x,520,110,INK);x.restore()}}
