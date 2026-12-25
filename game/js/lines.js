// Everything people say, in Portuguese from Portugal. The recordings in assets/voices are made from this list: after a change run `python3 pipeline/13_voices.py`.
export const LINES={
  pass:['Boa tarde!','Boa tarde! Bom passeio!','Olha a bicicleta!','Que rico dia!','Vai com calma!','Bela bicicleta, sim senhor!','Então, sempre a pedalar?'],
  up:['Força, que é a subir!','Força nessas pernas!','Está quase, está quase!'],
  down:['Trava, que é a descer!','Devagar, que isto escorrega!'],
  watch:['Cuidado, ó amigo!','Olha por onde vais!','Eh, devagarinho!'],
  hurt:['Ai!','Ui!','Ai, a minha perna!','Socorro!'],
  cross:['Está cego ou quê?!','Veja lá por onde anda!','Que é isto?! Mais devagar!','Ó amigo, isto é um passeio, não é uma pista!','Tenha juízo!'],
  brush:['Eh lá!','Cuidado!','Olhe que eu estou aqui!'],
  shock:['Ai, Jesus!','Meu Deus!','Credo!','Ó pá, viram aquilo?!'],
  help:['Está bem? Magoou-se?','Calma, eu ajudo.','Dê cá a mão.'],
  helped:['Pronto, já passou.','Vá com calma, sim?'],
  bell:['Ui! Que susto!','Ai, desculpe!','Passe, passe!','Já saio, já saio!'],
  bell_cross:['Já ouvi, já ouvi!','Tem pressa, é?!','Calma aí, ó campeão!','Isto é um passeio, pá!'],
  // the rider, getting up again: a stumble, a real fall, a terrible crash. Recorded in the rider's own voice only
  rider_light:['Foi de propósito.','Nada partido. Só o orgulho.','Vim só ver se o chão era duro. É.'],
  rider_hard:['Morri, mas passo bem.','O chão do Porto é rijo, confirma-se.','Cinco estrelas. Não recomendo.'],
  rider_awful:['Estou a ver a luz... ah, é um semáforo.','Já vi a minha vida toda. Que seca.','Se a minha mãe perguntar, foi a bicicleta.'],
  driver:['O meu carro!','Está maluco?!','Olhe para isto! E agora, quem é que paga?','Não vê por onde anda?!']};
const last={};
/** One line of a kind, never the same twice in a row. */
export function line(kind,rnd=Math.random){const l=LINES[kind];let i=Math.floor(rnd()*l.length);if(i===last[kind])i=(i+1)%l.length;last[kind]=i;return l[i]}
