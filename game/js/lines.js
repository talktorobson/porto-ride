// Everything people say, in Portuguese from Portugal. The recordings in assets/voices were acted from pipeline/voice_script.json, where the same words stand with directions: change both, then see pipeline/14_voices_acted.py.
export const LINES={
  pass:['Boa tarde! Bom passeio!','Então, sempre a pedalar?','Que rica bicicleta, sim senhor!','Ai, que rico dia...'],
  up:['FORÇA! Força nessas pernas!','Está quase! Está quase! Bora!'],
  down:['Trava! TRAVA, que isso é a pique!'],
  watch:['CUIDADO, ó amigo!','Eh, eh, EH! Devagar!','Olha por onde VAIS, pá!'],
  hurt:['AAAI! Ai, a minha perna!','AAAH! Ai... ai, ai, ai...','Uff! Ai, que dor!','SOCORRO! Ai, acudam-me!','Ai, o meu braço! Ai, meu Deus...'],
  cross:['Tu és CEGO ou quê?! Olha para a frente, pá!','Isto é um PASSEIO! Não é uma pista de corridas!','Mas tu estás PARVO?! Podias ter-me matado!','Ó morcão! Tira os olhos do telemóvel!','Que é isto?! Já não se pode andar na rua, é?!'],
  brush:['EH LÁ! Cuidado, pá!','Ui! Ia-me levando à frente!','Ó, ó, ó! Eu estou aqui!'],
  shock:['Ai, Jesus! Ai, Nossa Senhora!','Eh pá! Vocês viram aquilo?!','Meu Deus! Chamem alguém!'],
  help:['Está bem? Magoou-se? Não se mexa.','Calma, calma. Eu ajudo. Dê cá a mão.'],
  helped:['Pronto... já passou. Foi só o susto.','Ai, que susto! Vá com calma, sim?'],
  bell:['Ui! Que susto!','Ai, desculpe, desculpe! Passe, passe!','Eh lá! Já saio, já saio!'],
  bell_cross:['Já ouvi, já OUVI! Não sou surdo!','Tem pressa, é?! Calma aí, ó campeão!','Isto é um PASSEIO, pá! Vai tocar isso para a estrada!'],
  driver:['O meu CARRO! Olha-me para isto, carago!','Tu estás MALUCO?! E agora quem é que paga isto?','Não me digas que não me viste, pá! Ia mesmo à tua frente!','Ainda ontem o tirei da oficina! ONTEM!']};
// The rider, in a voice of their own: muttered after a stumble, then getting up from a light, a real and a terrible fall, drier the worse it was.
export const RIDER={
  knock:['Foi de propósito.','Quase. Quase.'],
  light:['Nada partido. Só o orgulho.','Vim só ver se o chão era duro. É.'],
  mid:['Morri... mas passo bem.','O chão do Porto é rijo... confirma-se.','Cinco estrelas. Não recomendo.'],
  bad:['Estou a ver a luz... ah. É um semáforo.','Já vi a minha vida toda... Que seca.','Se a minha mãe perguntar... foi a bicicleta.']};
// These call the rider he. They stay unsaid while the rider is a woman (set by mods/voices.js from the bike).
export const to={woman:false},HE=/CEGO|PARVO|MALUCO|morcão|amigo|campeão/;
const last={};
/** One line of a kind, never the same twice in a row. line('mid',rnd,RIDER) for the rider. */
export function line(kind,rnd=Math.random,from=LINES){const l=to.woman?from[kind].filter(t=>!HE.test(t)):from[kind];let i=Math.floor(rnd()*l.length);if(l[i]===last[kind])i=(i+1)%l.length;return last[kind]=l[i]}
