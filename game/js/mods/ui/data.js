// What the interface knows about the city by heart. Positions in metres, see MODULES.md.
/** Neighbourhood centres: name, x, z, south bank of the Douro. */
export const HOODS=[['Ribeira',-170,535],['Sé',-30,310],['Baixa',0,-270],['Vitória',-385,60],['Miragaia',-800,235],['Massarelos',-1720,-200],['Boavista',-1560,-1380],['Cedofeita',-890,-990],['Santo Ildefonso',500,-210],['Batalha',320,60],['Fontainhas',790,290],['Bonfim',1350,-560],['Campanhã',2250,-420],['Antas',2100,-1850],['Contumil',2750,-2550],['Azevedo',3150,-850],['Marquês',562,-1704],['Lapa',-150,-1290],['Constituição',-250,-1900],['Paranhos',470,-2900],['Asprela',900,-3600],['Amial',-560,-3500],['Carvalhido',-1240,-2280],['Prelada',-1800,-2900],['Ramalde',-3050,-2550],['Viso',-2800,-3650],['Pinheiro Manso',-2770,-1650],['Campo Alegre',-2150,-700],['Lordelo do Ouro',-3180,-760],['Serralves',-3950,-1530],['Pasteleira',-4100,-700],['Foz do Douro',-5050,-480],['Nevogilde',-5650,-1900],['Aldoar',-4850,-2700],['Parque da Cidade',-5500,-2650],['Matosinhos',-6400,-4000],['Senhora da Hora',-3600,-4400],['São Mamede',-1100,-4750],['Areosa',2000,-3450],
  ['Cais de Gaia',-300,900,1],['Vila Nova de Gaia',150,1350,1],['Serra do Pilar',330,850,1],['Candal',-1650,1250,1],['Afurada',-2900,260,1],['Canidelo',-3700,1250,1],['Lavadores',-4600,1400,1],['Quebrantões',1450,1080,1],['Oliveira do Douro',2300,1450,1]];
/** Middle of the river, x then z, from the sea to Freixo. */
const RIVER=[[-5400,20],[-5000,60],[-4600,85],[-4200,110],[-3800,270],[-3400,115],[-3000,-90],[-2600,-150],[-2200,-155],[-1800,68],[-1400,220],[-1000,395],[-600,705],[-200,722],[200,610],[600,515],[1000,530],[1400,797],[1800,705],[2200,440],[2600,437],[3000,740],[3400,1700]];
export function southBank(x,z){let i=1;while(i<RIVER.length-1&&RIVER[i][0]<x)i++;const a=RIVER[i-1],b=RIVER[i],t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));return z>a[1]+(b[1]-a[1])*t}
export function hoodAt(x,z){const s=southBank(x,z);let best='',bd=1e12;for(const h of HOODS){if(!!h[3]!==s)continue;const d=(h[1]-x)**2+(h[2]-z)**2;if(d<bd){bd=d;best=h[0]}}return best}

/** Sights to search for and to print on the map: name, x, z, other words people type. */
export const SIGHTS=[['Praça da Ribeira',-162,577,'riverside cais'],['Ponte Luiz I',121,604,'dom luis bridge ponte d. luis'],['Sé do Porto',-37,299,'cathedral catedral'],['Estação de São Bento',60,12,'train station azulejos'],['Torre dos Clérigos',-278,-18,'tower igreja'],['Livraria Lello',-326,-143,'bookshop'],['Avenida dos Aliados',-12,-250,'city hall square'],['Mercado do Bolhão',315,-418,'market'],['Café Majestic',364,-172,'coffee'],['Capela das Almas',448,-469,'chapel blue tiles'],['Igreja do Carmo',-449,-208,'church'],['Jardim da Cordoaria',-505,-20,'garden joao chagas'],['Palácio da Bolsa',-413,472,'stock exchange'],['Igreja de São Francisco',-404,512,'church gold'],['Alfândega do Porto',-846,331,'customs museum transport'],['Passeio das Virtudes',-646,125,'sunset viewpoint miradouro'],['Palácio de Cristal',-1256,-136,'crystal palace gardens super peacocks'],['Museu Soares dos Reis',-886,-260,'museum'],['Casa da Música',-1671,-1402,'concert hall koolhaas'],['Rotunda da Boavista',-1526,-1367,'roundabout mouzinho'],['Ponte da Arrábida',-2489,-211,'bridge'],['Museu do Carro Elétrico',-1886,-235,'tram museum'],['Serralves',-4060,-1495,'museum contemporary art park'],['Estádio do Bessa',-2780,-1850,'stadium football boavista'],['Estádio do Dragão',2290,-1850,'stadium football'],['Jardim do Passeio Alegre',-5110,-300,'garden foz'],['Forte de São João Baptista',-5338,-367,'fort foz castle'],['Farolim de Felgueiras',-5600,-130,'lighthouse foz farol'],['Pérgola da Foz',-5800,-1000,'pergola beach'],['Castelo do Queijo',-6627,-2555,'cheese castle fort'],['Parque da Cidade',-5450,-2586,'city park'],['Mercado de Matosinhos',-6887,-4595,'fish market'],['Praia de Matosinhos',-6880,-3500,'beach surf'],['Mosteiro da Serra do Pilar',252,805,'monastery viewpoint gaia'],['Jardim do Morro',80,880,'garden sunset gaia'],['Cais de Gaia',-300,870,'port wine lodges caves'],['São Pedro da Afurada',-2845,87,'fishing village fish'],['Coliseu do Porto',471,-173,'theatre concert'],['Teatro Nacional São João',282,115,'theatre batalha'],['Estação de Campanhã',2135,-354,'train station'],['Palácio do Freixo',2962,209,'palace nasoni'],['Igreja da Lapa',-89,-1284,'church heart king'],['Praça do Marquês',562,-1704,'square'],['Jardim de São Lázaro',700,-30,'garden library'],['Hospital de São João',860,-3860,'hospital asprela'],['Miradouro da Vitória',-408,275,'viewpoint'],['Arca d’Água',-141,-2877,'garden']];

/** Bike docks. The real rack nearest to each is used when the map knows one within 170 m. */
export const DOCKS=[['Praça da Ribeira',-162,577],['Sé',-60,270],['São Bento',40,20],['Clérigos',-300,-30],['Aliados',-12,-250],['Bolhão',315,-400],['Batalha',318,20],['São Lázaro',690,-60],['Virtudes',-630,150],['Alfândega',-846,370],['Cordoaria',-505,-20],['Carlos Alberto',-420,-310],['República',-190,-1030],['Marquês',562,-1700],['Palácio de Cristal',-1190,-320],['Massarelos',-1700,-70],['Arrábida',-2480,-320],['Casa da Música',-1640,-1370],['Bom Sucesso',-1540,-1130],['Bessa',-2800,-1800],['Serralves',-4060,-1420],['Ouro',-3180,-290],['Cantareira',-4470,-230],['Passeio Alegre',-5110,-240],['Foz, Avenida do Brasil',-5771,-1000],['Homem do Leme',-6190,-1700],['Castelo do Queijo',-6500,-2480],['Parque da Cidade',-6000,-2800],['Praia de Matosinhos',-6760,-3500],['Mercado de Matosinhos',-6860,-4560],['Senhora da Hora',-3600,-4450],['Asprela',900,-3500],['Covelo',334,-2330],['Antas',1978,-1977],['Dragão',2300,-1740],['Campanhã',2130,-440],['Bonfim',1453,-597],['Fontainhas',760,270],['Freixo',2900,150],['Jardim do Morro',110,860],['Cais de Gaia',-300,870],['Afurada',-2830,180]];

/** Small discoveries: title, line, x, z. */
export const FINDS=[
['Twenty thousand tiles','Jorge Colaço covered the station hall in azulejos. Delays are easier to bear here.',60,12],
['A tall order','Nicolau Nasoni gave Porto this 75 metre tower, then asked to be buried in the church. He was.',-278,-18],
['The bookshop with a queue','Lello has been here since 1906. The staircase is famous, and the books are still for sale.',-326,-143],
['Elite, briefly','The Majestic opened in 1921 as the Elite. The name lasted about a year, the mirrors are still going.',364,-172],
['Back to market','Bolhão closed for works in 2018 and came back in 2022. The flower sellers had notes.',315,-418],
['Younger than it looks','The chapel is from the 18th century. Its famous blue coat went on in 1929.',448,-469],
['The thinnest neighbour','Two churches with a very narrow house squeezed between them. People really lived in it.',-449,-208],
['Not quite Eiffel','Théophile Seyrig, once Eiffel’s business partner, drew this bridge. It opened in 1886.',124,636],
['This one is Eiffel','The Maria Pia bridge carried trains from 1877 and retired in 1991. It has earned the rest.',1151,651],
['The record breaker','When Arrábida opened in 1963 it was the longest concrete arch in the world.',-2470,-240],
['A very flat arch','The Infante bridge leaps 280 metres on an arch about a metre and a half thick.',770,505],
['Pillars of a ghost','These held up a suspension bridge from 1843, until the iron one took its job.',84,557],
['The bridge of boats','In March 1809 a crowd fleeing the French crossed here and the bridge gave way. People still leave candles.',-4,560],
['The Duke of Ribeira','Deocleciano Monteiro, boatman, pulled many people out of this river. The neighbours made him a duke.',59,528],
['Black Ribeira','Júlio Resende’s long ceramic mural shows the riverside he knew, everyone at once.',30,480],
['The Cube','José Rodrigues balanced it on a fountain. The pigeons approved at once.',-176,537],
['Born at customs','Tradition says Prince Henry the Navigator was born in this customs house in 1394.',-283,540],
['Small talk, big room','The Arab Room in the stock exchange took 18 years. Merchants like a visitor to be impressed.',-413,472],
['Granite out, gold in','A plain gothic church with gilded wood almost everywhere inside. Never judge one by its porch.',-404,512],
['A cathedral with muscles','Begun in the 12th century. King João I married Philippa of Lancaster here in 1387.',-37,299],
['The man on the horse','Vímara Peres took Portucale in 868. His statue came in 1968, exactly eleven hundred years late.',-21,272],
['Not as old as it looks','The twisted pillory by the cathedral seems ancient. It was put up in the 1940s.',-88,340],
['Street of flowers','Opened in the 1520s, they say across the bishop’s gardens. That would explain the name.',-104,100],
['The cat on the wall','A very large painted cat keeps an eye on this corner. It has never once moved for traffic.',-117,119],
['Nasoni again','He gave the Misericórdia its curls around 1750. If stone looks like whipped cream, ask Nasoni.',-319,225],
['A novel way to do time','Camilo Castelo Branco wrote Doomed Love in this prison. Now it is a centre for photography.',-417,111],
['Thirteen men laughing','Juan Muñoz left them in the garden in 2001. Nobody has explained the joke.',-551,-83],
['Virtue at sunset','Everyone sits on the wall and watches the river turn orange. It is called Virtudes, after all.',-646,125],
['Garrett was here','Almeida Garrett was born on this street in 1799 and went on to reinvent Portuguese theatre.',-597,179],
['Built on the beach','The customs house stands where Miragaia had its sand. The arcades behind once met the river.',-846,331],
['No crystal, still a palace','The glass hall of 1865 came down in the 1950s. The gardens and the peacocks kept the name.',-1256,-136],
['A king’s last view','Carlo Alberto of Sardinia lost a battle, gave up his crown and spent his last weeks here in 1849.',-1473,-224],
['The fearless general','Humberto Delgado drew an enormous crowd to Porto in 1958, standing against the dictatorship.',-387,-352],
['The box that sings','Rem Koolhaas designed Casa da Música for 2001. It opened in 2005, and in tune.',-1671,-1402],
['The lion and the eagle','Up there a lion is flattening an eagle, for the end of the French invasions. It took over forty years to build.',-1526,-1367],
['A light on the hill','The Kadoorie synagogue opened in 1938 and is the largest on the Iberian peninsula.',-2178,-1146],
['Homework by Siza','Álvaro Siza studied architecture in Porto. Later he designed the school.',-2148,-499],
['Trams at rest','An old power station full of old trams. Some still go out along the river.',-1886,-235],
['Pink on purpose','The Serralves villa was built in the 1930s, in a pink that nobody has ever regretted.',-3811,-1556],
['The gardener lost this','A giant trowel by Claes Oldenburg and Coosje van Bruggen. Somewhere a giant tulip waits.',-4025,-1614],
['Suggia','Guilhermina Suggia of Porto made the whole of London listen to the cello.',-2366,-1809],
['A lighthouse with an altar','São Miguel o Anjo was built in the 1520s. It is among the oldest lighthouses in Europe.',-4685,-165],
['The fort and the church','The church was here first. In the 16th century the fort simply grew around it.',-5338,-367],
['The little lighthouse','In winter the waves climb right over Felgueiras. Admire it from well back.',-5600,-130],
['Love on the seafront','They say a mayor’s wife fell for a pergola in Nice, so in the 1930s Foz got one too.',-5800,-1000],
['The helmsman','He has held this wheel since the 1930s. Still no sign of land.',-6211,-1681],
['The Cheese Castle','A proper sea fort, built on a round boulder that somebody hungry once named.',-6627,-2555],
['The Anemone','Janet Echelman’s net has danced over this roundabout since 2005. Every wind is a new design.',-6528,-3085],
['Facing the sea','For the fishermen of Matosinhos lost in the storm of December 1947. 152 men did not come home.',-6964,-3792],
['Fresh from the arches','The market roof is all concrete curves. The fish was swimming last night.',-6887,-4595],
['A park with a beach','Sidónio Pardal drew this park so that it ends where the Atlantic begins.',-6050,-2790],
['The round one','A round church with a round cloister. From this hill Wellington sent his men over the river in 1809.',252,805],
['Half a rabbit','Bordalo II builds animals out of rubbish. One side is painted, the other is proudly junk.',-347,967],
['Port is not from Porto','The grapes grow far up the Douro. The wine grows old here in Gaia, where it stays cool.',-606,972],
['The short way up','The first funicular of Guindais ran for two years, until 1893. The next took over a century to arrive.',183,394],
['Colaço strikes again','Eleven thousand more tiles, in 1932. The man did not believe in blank walls.',363,-68],
['The women of the ramp','The carquejeiras carried firewood for the bakers up this hill on their backs. Think of them when your legs complain.',759,308],
['The king left his heart','Pedro IV gave Porto his heart. Literally. It is kept in the Lapa church.',-89,-1284],
['Dragon country','Euro 2004 began in this stadium. Portugal lost to Greece, and then did it again in the final.',2171,-1909],
['A sandwich with ambition','The story goes that a cook came home from France and invented the francesinha on this street in the 1950s.',150,-170]];
