// Ein Feld der Welt von Mitwachsen: Boden, Höhe, Zierde und wozu es gehört. Nur Typen; gebaut wird in
// mitwachsen-world.ts (Lichtung, Landschaft), worlds/eis/mitwachsen-kessel.ts (Eis-Welt) und
// worlds/hoehle/mitwachsen-grotte.ts (Höhlenwelt); das Gleis der Höhlenbahn legt worlds/bahn/mitwachsen-line.ts hinein.
// Spezifikation: docs/specs/mitwachsen.md

import type { GateId, RegionId } from '../../data/games/mitwachsen';
import type { Dir } from '../../lib/games/front';
import type { Sheet } from '../../lib/games/ribbon';
import type { RideId } from '../../data/games/mitwachsen-rides';
import type { StoryId } from '../../data/games/mitwachsen-stories';
import type { PlatformSpot } from './mitwachsen-portal';

export type Ground =
  | 'grass'
  | 'stone'
  | 'water'
  | 'path'
  | 'sand'
  // Welten hinter den Toren
  | 'snow'
  | 'ice'
  | 'basalt'
  | 'lava'
  | 'cave'
  | 'cloud'
  | 'sky' // Leere zwischen den Wolken
  | 'moss'
  | 'ochre' // Ockergras der Lava-Welt (Dampftal und Wiese am Kachelofen-Bett); olivgrüne Moospolster tragen ihre Farbe in `color`
  | 'rainbow' // Regenbogenbrücke der Wolkenwelt: Pastellbänder (`RAINBOW_SOFT`), das Band in `color`
  | 'grotto'; // heller, zart lila getönter Stein der Kristallgrotte (Boden und Klippen)
export type Deco =
  | 'tree'
  | 'bush'
  | 'flower'
  | 'reed'
  | 'lily'
  | 'rock'
  | 'fence'
  | 'gate'
  | 'bridge'
  | 'bed'
  | 'sign'
  | 'hedge'
  | 'arch'
  | 'fern'
  | 'boulder'
  | 'mushroom'
  | 'biggate'
  | 'gatetower' // Turm eines großen Tors (fest; das Torhaus zeichnet die Ansicht)
  | 'portal' // Mittelfeld einer Portal-Plattform: Wer es betritt, reist (wenn die Plattform wach ist)
  | 'portalrim' // Rand einer Portal-Plattform (Seitenmitten und Ecken): begehbar, löst nichts aus
  | 'cactus'
  | 'crystal'
  | 'stalagmite'
  | 'bigshroom'
  | 'cloudpuff'
  | 'trough' // Futtertrog auf der Wiese
  | 'watertrough' // Wassertrog
  | 'shelterpilz' // Stiel des Riesenpilzes auf der Wiese (zeichnet auch den Hut)
  | 'igloo' // feste Rückwand des Iglus (die Mitte zeichnet die Kuppel)
  | 'icebowl' // Futterschale aus Eis auf der Schneewiese
  | 'wegweiser' // Wegweiser zu den Geheimorten auf der Wiese der Lichtung (#255 K3, fest; zeichnet der Körper aus mitwachsen-wegweiser-look.ts)
  | 'floe' // Eisscholle auf einem Eisloch im Gletscherkessel (nur Bild; zeichnet nur das Welt-Paket, solange es lädt: Wasser)
  | 'fishcrate' // Fischkiste im Gletscherkessel: Hineinlaufen fängt Fische ins Netz (fest wie ein Busch)
  | 'snowheap' // Schneehaufen im Gletscherkessel: Hineinlaufen lässt eine Kugel wachsen, bis ein Schneemann steht (fest)
  | 'icicle' // Eiszapfen des Glockenspiels am Klippenfuß im Gletschertal: Hinlaufen lässt ihn klingen (begehbar)
  // Spielorte der Kristallgrotte (Issue 56; zeichnet nur ihr Paket)
  | 'sleepshroom' // schlafender Leuchtpilz (fest): Hineinlaufen weckt ihn, er leuchtet und bleibt an
  | 'crystalheap' // Kristallhaufen (fest): Hineinlaufen lässt ihn Stufe um Stufe zu einem Türmchen wachsen
  | 'numstone' // Zahlen-Kristall am Hauptweg (flach, begehbar; `note`: seine Zahl 1 bis 9)
  | 'echostone' // Echo-Wand (fest): Hineinlaufen lässt einen Ton leiser zurückkommen
  | 'numflag' // Zahlen-Fähnchen am Hauptweg der Eis-Welt (flach, begehbar; `note`: seine Zahl 1 bis 9; zeichnet nur das Paket)
  | 'hillstep' // Stufe der Treppe am Rodelberg der Eis-Welt (flach, begehbar; zeichnet nur das Paket)
  | 'lapstone' // Zahlenstein an einer Rundfahrt (fest; `note`: seine Zahl): Hineinlaufen wählt so viele Runden (zeichnet nur das Paket)
  // Fülle im Schnee des Gletschertals (flach, begehbar, nur Bild; zeichnet nur das Welt-Paket, solange es lädt: nichts)
  | 'snowdrift' // Schneewehe im Lee einer Tanne, mit bläulichem Schattenrand
  | 'iceflower' // Eisblumen: kleine Sterne in Hellblau oder Türkis (`note`: Farbe, ab 2 die Mitte eines Felds)
  | 'iceglint' // Eisfleck: kleine blanke Stelle, die ab und zu glitzert (der Boden bleibt Schnee)
  | 'pebbles' // graue Kiesel im Schnee (`note` 1: drei statt einem)
  | 'tundra' // Tundra-Büschel nah an Tannen und Wiese (`note` 1: mit Beeren)
  // Kristallgrotte (zeichnet nur ihr Welt-Paket, solange es lädt: ein Block in Kartenfarbe)
  | 'shroombowl' // Pilzschale auf der Mooswiese am Höhlenbett (Futter, fest)
  | 'stonetrough' // Steintrog am Höhlenbett (Wasser, fest)
  | 'shed' // feste Rückwand des Unterstands am Höhlenbett, die Kristallwand (die Mitte zeichnet Dach und Pfosten)
  | 'cavelamp' // Kristall-Lampe im Lampengang hinter der Mündung (fest)
  | 'torch' // Kristallfackel an einem Weg der Grotte: schmaler Pfosten mit Kristallflamme, Farbe in `color` (fest, leuchtet immer)
  | 'column' // Kristallsäule des Säulen-Glockenspiels, `note` ist ihr Ton 0 = C5 … 4 = A5 (fest; Höhe aus `GROTTE.hall.columns`)
  | 'crystalarch' // Kristallbogen: `note` 0 und 4 die Pfeiler (fest), 1 bis 3 der Bogen darüber (begehbar)
  | 'glowshroom' // kleiner weiß-blauer Deko-Pilz, Farbe in `color` (nur Zierde, begehbar)
  | 'shroombed' // Pilzbeet im Pilzgarten oder nah am Bett: Hineinlaufen sammelt seine Leuchtpilze in den Korb (fest wie ein Busch)
  | 'dripspring' // Tropfquelle über dem Felsbecken: Hineinlaufen füllt die Kanne wie das Wasser (fest)
  | 'dripmoss' // Tropfmoos auf dem Rand des Felsbeckens: daran naschen die Tiere selbst (nur Zierde, begehbar)
  | 'jetty' // Planke des Holzstegs am stillen See (begehbar); `note` ungerade an seinem Ende: dort taucht der Grottenolm auf (`jettyEnd`), ab 2 läuft er von West nach Ost
  | 'crystalbush' // niedriger leuchtender Kristallbusch, Farbe in `color` (fest wie ein Busch)
  | 'mosstop' // Moos auf einer flachen Felsinsel, eine Stufe hoch (begehbar)
  | 'clay' // Lehm am Hang des Dachses neben dem Pilzgarten (begehbar)
  | 'puddle' // kleine türkise Pfütze auf dem Grottenboden (begehbar, nur Zierde)
  | 'crystalfield' // Kristallfeld: niedrige Splitter in der Farbe der Zone (`color`), `note` 1 in seiner Mitte (begehbar)
  | 'vein' // Ader im Grottenboden: flacher Streifen in Rosa oder Lila (`color`), `note` seine Richtung (begehbar)
  | 'shore' // helle Steine am Ufer des stillen Sees in der Grotte (begehbar, nur Zierde)
  | 'glowmoss' // Leuchtmoos am Fuß einer Felswand (`note` die Seite der Wand, 0 n … 3 w) oder unter einem Lichtschacht (begehbar)
  | 'waterfall' // kleiner Wasserfall am stillen See: Fels, das Wasser fällt nach Süden in den See (fest, nur Zierde)
  | 'web' // Netz der Tupfspinne zwischen zwei Felsnasen statt eines Stalagmiten: Hineinlaufen spielt seine Perlen wie eine Harfe (fest)
  // Wolkenwelt (zeichnet nur ihr Welt-Paket, solange es lädt: ein Block in Kartenfarbe)
  | 'cloudtrough' // Wolkentrog am Wolkenbett (Futter, fest)
  | 'cloudbowl' // Wolkenschale am Wolkenbett (Wasser, fest)
  | 'raincloud' // Gieß-Wölkchen über seiner Pfütze neben der Wiese: Hineinlaufen füllt den Eimer (fest)
  | 'rainbowroof' // feste Rückwand des Regenbogendachs am Wolkenbett (die Mitte zeichnet Bogen und Pfosten)
  | 'cloudclover' // Wolkenklee auf der Wiese der Kuschelwolke (begehbar, nur Zierde)
  | 'rainbowbush' // Regenbogenbusch auf der Blütenwolke: Hineinlaufen pflückt Regenbogenbeeren in den Korb (fest wie ein Busch)
  | 'rainbowswitch' // Brückenschalter am Brückenkopf einer Regenbogenbrücke (`note`: welche): Hineinlaufen schaltet sie an (fest)
  | 'cloudheap' // Wolkenhaufen auf der Hüpfwolke (`note`: seine Nummer): Hineinlaufen lässt ihn wachsen, bis ein Wolkenschaf steht (fest)
  | 'numstar' // Sternchen des Pfads auf der Sternwolke (flach, begehbar; `note`: seine Zahl 1 bis 9; zeichnet nur das Paket)
  | 'trampoline' // Wolken-Trampolin auf der Hüpfwolke (3 × 3, begehbar; `note`: Platz 0 … 8 zeilenweise): Betreten federt hoch
  | 'fountain' // Glitzerbrunnen auf der Sternwolke: Hineinlaufen spielt seine Melodie (fest)
  | 'starpond' // Sternenteich auf der Sternwolke (2 × 2; `note`: Ton 0 … 3): Hineinlaufen klingt (fest)
  | 'dandelion' // Pusteblume auf der Blütenwolke (begehbar): Betreten lässt die Schirmchen fliegen
  | 'cloudflower' // Wolkenblume der Füllung (begehbar, nur Zierde; `color` die Blüte, `note` ab 2: mehr Blüten)
  | 'stardust' // Sternstaub der Füllung auf Sternwolke und Regenbogenberg (flach, begehbar, nur Zierde)
  | 'starlantern' // Sternlaterne an Brückenköpfen, Portal und Blasenring (fest, nur Zierde)
  | 'bubblering' // Blasenring am Rand der Bettwolke: Halt der Glitzerblase (#27, begehbar; dort pustet er sie)
  | 'cloudstone' // Zahlenstein der Glitzerblase, ein Wolkenbällchen (#27, flach, begehbar; `note`: seine Zahl 1 bis 3)
  | 'kitepole' // Pfahl des Papierdrachen auf der Blütenwolke (#71; fest, nur Kulisse, den Drachen zeichnet das Paket als Körper)
  | 'cloudtower' // Wolkentürmchen auf Hüpfwolke, Blütenwolke und Regenbogenberg (U7 #51; fest, nur Zierde, `color` sein Fähnchen)
  // Lava-Welt (zeichnet nur ihr Welt-Paket)
  | 'dampfbank' // Dampfbank ganz außen am Rand der Lava-Welt (#125 Aufgabe 2): warmweiße Dampfwolken, fest; hier endet die Welt
  | 'wegzeichen' // hohes Wegzeichen einer Gegend der Lava-Welt (#125 Aufgabe 2; `note`: welches; fest)
  | 'geysir' // Geysirstein im Dampftal (`note`: seine Ziffer 1 bis 3; fest): pustet in der Dampfzeit, Hineinlaufen lässt ihn pusten
  | 'glutbaum' // Glutbaum mit Krone wie eine Laterne (`note`: seine Stelle von der Bucht zum Bett, der große auf dem Terrassenberg zuletzt; fest), geht abends an
  | 'lavamud' // Blubberschlamm im Säulenfeld (fest, nur Bild und Ton)
  | 'potstop' // Basaltsteg am Vorderufer des Glutsees: Halt des Topfboots (#125 Aufgabe 3; begehbar, davor schwimmt es)
  | 'potstone' // Zahlenstein des Topfboots, runder dunkler Basalt (flach, begehbar; `note`: seine Zahl 1 bis 3)
  | 'potisle' // kleine Tierinsel im Glutsee, ein flacher Basaltfels (#125 Aufgabe 3; fest, dort taucht seit #137 Aufgabe 5 der Lavawal neben dem Topfboot auf)
  | 'pumpkin' // Kürbis im Kürbisbeet am Lava-Bett: Hineinlaufen legt Kürbisse in den Korb (fest wie ein Busch)
  | 'basaltcrib' // Futterkrippe aus Basalt am Lava-Bett (Futter: Kürbisse aus dem Korb, fest)
  | 'warmspring' // Warmquelle neben dem Säulendach: Hineinlaufen füllt den Eimer mit lauwarmem Wasser (fest)
  | 'stonebowl' // runde Steinschale am Lava-Bett (Wasser, fest)
  | 'pillarroof' // feste Rückwand des Säulendachs am Lava-Bett, Basaltsäulen (die Mitte zeichnet das Steinvordach)
  | 'warmstone' // Pünktchens warmer Stein neben dem Lava-Bett (fest, nur Platz des Gasts; glüht nie offen)
  | 'cranemast' // Mast des Hebekrans am Fuß des Terrassenbergs (#125 Aufgabe 3; fest, den Arm mit dem Topf zeichnet das Paket als Körper)
  | 'cranestop' // Basaltkreis eines Halts des Hebekrans, unten am Rundweg und oben auf dem Gipfel (begehbar, dort steht sein Topf)
  | 'lavanum' // Zahlenstein des Zahlenpfads 1 bis 9 von der Bucht ins Dampftal (#96, Aufgabe 10; flach, begehbar; `note`: seine Zahl)
  | 'lavaorgan' // Basaltsäule der Säulenorgel (begehbar, je eine Stufe; `note`: ihr Ton 0 … 4)
  | 'lavapipe' // Orgelpfeife vor und hinter der Säulenorgel (fest, nur Zierde)
  | 'obsidian' // Bahn der Obsidianrutsche vom Terrassenberg ins Dampftal (flach, begehbar)
  // Orte der Lava-Welt statt Streu (#125 Aufgabe 4, vorher Fülle am Boden aus Aufgabe 18; nur Bild, zeichnet nur ihr Paket)
  | 'glutblume' // Glutblumen am Rundweg: zwei bis drei Kelche in Bernstein und Honig, weicher Schein (fest, #125 Aufgabe 4)
  | 'dampfloch' // Dampfloch im Dampfgarten: Steinring, pustet nach den anderen ein weißes Wölkchen (`note`: Stelle im Kreis; fest)
  | 'lavafarn' // Farn im Farnhain in Oliv (flach, begehbar, leuchtet nie)
  | 'saeule' // Basaltsäule im Säulenwald (`note` 0 … 3: so hoch; fest)
  | 'splitter' // Obsidiansplitter im Obsidianfeld, glitzert ab und zu (`note`: Form; fest)
  | 'glutstern' // Glutstern mitten auf dem Glutriss-Platz: dunkle Platte mit Rissen in Honig (fest, nur er glimmt)
  | 'brocken' // Basaltbrocken am Ufer eines Orts (#125, fest)
  | 'kullerglut' // Kullerglut im Säulenfeld: kleiner runder warmer Stein (begehbar; zeichnet das Paket als Körper, er kullert beiseite)
  | 'cairn' // Steinmännchen auf der obersten Terrasse (`note`: seine Nummer 0 … 2; fest): Hineinlaufen setzt einen Stein obendrauf
  // Wald-Welt (#147; zeichnet nur ihr Welt-Paket)
  | 'dickicht' // Tannendickicht am Rand der Wald-Welt (fest; hier endet die Welt; Aussehen in worlds/wald/mitwachsen-wald-rand-look.ts, Antwort `wald` in mitwachsen-edge.ts)
  | 'riesenstamm' // Stamm des Riesenbaums in der Mitte (fest; die Krone kommt mit Aufgabe 3)
  | 'wurzel' // Wurzel des Riesenbaums (fest)
  | 'wurzelbogen' // Wurzelbogen: die große Wurzel hebt sich vom Boden, darunter ein offener Durchgang (begehbar)
  | 'baumfuss' // Rinde des hohlen Baumfußes am Waldbett, Rückwand und Seiten seiner Höhlung (fest)
  | 'trittstein' // Trittstein über den Bach (flach, begehbar)
  | 'biberdamm' // Biberdamm über den Bach vor dem Biberteich, Äste und Zweige (flach, begehbar)
  | 'biberburg' // Biberburg im Biberteich, ein runder Haufen aus Ästen (fest; dort wohnt der erste Biber, #147 Aufgabe 4)
  | 'weidenstumpf' // hohler Weidenstumpf an den Trittsteinen des Bachs (fest; dort wohnt der erste Waschbär, #147 Aufgabe 4)
  // Orte der Wald-Welt, die antworten (#147 Aufgabe 5, worlds/wald/mitwachsen-wald-orte.ts)
  | 'rindenstapel' // Stapel Rindenschiffchen an der Quelle (fest): Hineinlaufen schickt ein Schiffchen den Bach hinunter
  | 'anleger' // Landeplatz am Biberteich, ein Brett aus Rinde (begehbar): Dort stupst der Biber das Schiffchen ans Ufer
  | 'laubhaufen' // Laubhaufen am Rand der Blätterlichtung (begehbar): Hineinspringen wirbelt Blätter hoch
  | 'klangpfosten' // Pfosten der Klanghölzer am Waldbett (fest)
  | 'klangholz' // unter einem hängenden Klangholz (begehbar; `note`: sein Ton 0 … 4)
  | 'waldzahl' // Baumscheibe des Zahlenpfads auf dem Ringweg (flach, begehbar; `note`: ihre Zahl 1 … 5)
  // Eichelgondel der Wald-Welt (#147 Aufgabe 6, worlds/wald/mitwachsen-gondel.ts)
  | 'gondelhalt' // Station der Eichelgondel am Südfuß des Riesenbaums, eine große Holzscheibe (flach, begehbar; darauf steht sie)
  | 'gondelzahl' // Baumscheibe vor der Station (flach, begehbar; `note`: so viele Runden, 1 bis 3)
  | 'gondelmast' // Mast des Seils der Eichelgondel neben ihrer Runde (fest wie ein Baumstamm; #168 Aufgabe C2)
  | 'baumrutsche' // Startbrett und Rinne der Baumrutsche vom Rand der Krone (fest; `note`: Stelle längs der Bahn ab 0 oben; #168 Aufgabe C4)
  | 'rutschkissen' // Laubkissen am Fuß der Baumrutsche (flach, begehbar; #168 Aufgabe C4)
  // Wüstenwelt (#217; zeichnet nur ihr Welt-Paket, seit Aufgabe 2 Platzhalter)
  | 'sandberg' // Sandberg am Rand der Wüste (fest; hier endet die Welt; Höhe im Bild in `note`, runde Dünen in worlds/sand/mitwachsen-sand-berg-look.ts, Antwort `duene` in mitwachsen-edge.ts)
  | 'pyramide' // Fußfeld der Pyramide (fest; das große Modell kommt mit Aufgabe 11)
  | 'feuerschale' // Platz einer Feuerschale am Pyramiden-Vorplatz (fest; Schale und Feuer kommen mit Aufgabe 11)
  | 'sandfels' // Sandsteinfelsen der Wüste (fest; Antippen: Echo der letzten Note, Aufgabe 5)
  | 'klangkrug' // Klangkrug der Wüste (fest; Ton `note` 0 … 4, C4 D4 E4 G4 A4; das Chamäleon nimmt seine Farbe an, Aufgabe 5)
  | 'sandburg' // Sandburg mit Förmchen auf dem Sandburg-Platz der Wüste (fest; Antippen: ein Turm mehr, höchstens drei, Aufgabe 5)
  | 'gartenkaktus' // runder Kaktus im Kakteengarten der Wüste (fest; mit voller Kanne gießen: eine Blüte geht auf bis zum Abend, Aufgabe 5)
  | 'erdbau' // Erdmännchenbau bei der Oase (fest; kommt die Figur nah, ploppen drei Köpfe hoch, Aufgabe 5)
  | 'dattelhalt' // Halt der Dattelbahn (begehbar, Platzhalter bis Aufgabe 8; `note` 0 Oase, 1 Rutsche, 2 Vorplatz)
  | 'duenenrutsche' // Startplatz (begehbar, Halt der Schale) und Rinne (fest) der Dünenrutsche auf der großen Düne (`note`: Stelle längs der Bahn ab 0 oben; Aufgabe 6)
  | 'duenenkissen' // Sandkissen am Fuß der Dünenrutsche (flach, begehbar; Aufgabe 6)
  | 'duenenstufe' // Platte der Treppe aus Sandstein auf der Rückseite der großen Düne hinauf zur Rutsche (flach, begehbar; Aufgabe 6)
  | 'buddelstelle' // Buddelstelle der Wüste: weicher, gewellter Sand (flach, begehbar; `note`: ihre Nummer 0 … 5, Aufgabe 11b)
  | 'akazie' // Schirmakazie der Wüste (#336 R2): Stamm fest, flache Krone ohne Schatten, über der Figur durchscheinend
  | 'sandsaeule' // umgefallene Sandsteinsäule der Wüste (#336 R2; fest, `note`: Stück 0 Fuß, 1 Mitte, 2 Kapitell mit Hieroglyphe)
  | 'saeulenkaktus' // schlanker Säulenkaktus mit runden Armen, ohne Stacheln (#336 R2; fest, `note`: welcher)
  | 'wuestengras' // Büschel Wüstengras in Ocker (#336 R2; begehbar, wiegt sich beim Hineinlaufen; zeichnet das Paket als Körper)
  | 'rundstein' // runder Stein neben dem Wüstengras (#336 R2; fest)
  | 'pyramidentreppe' // Stufe der Treppe vor der Türnische der Pyramide (flach, begehbar; `note`: 1 … 3 Stufe, 4 Absatz in der Nische; Aufgabe 11c)
  | 'pyramidenplatte' // goldene Platte auf dem Pyramiden-Vorplatz (flach, begehbar; darauf dreht die Kamera zum Eingang, Aufgabe 11c)
  | 'katzensockel' // Sockel einer Pharaonenkatze links oder rechts der Treppe (fest; Statue und Sockel zeichnet der Eingang, Aufgabe 11c)
  // Oase der Wüstenwelt (#217 Aufgabe 3, Zuhause; Regeln in mitwachsen-chores.ts, Bild in worlds/sand/mitwachsen-sand-oase-look.ts)
  | 'zelt' // Zeltstange mit Kissen hinten in der Mitte des Zelts am Zeltbett (fest, `shelterStem`; trägt das gestreifte Dach über dem Unterstand)
  | 'dattelpalme' // Dattelpalme an der Oase: Hineinlaufen legt Datteln in den Korb, sie wachsen langsam nach (fest wie ein Busch)
  | 'kaktusfeige' // runder Kaktus ohne Stacheln mit Kaktusfeigen: Hineinlaufen legt Feigen in den Korb (fest wie ein Busch)
  | 'brunnen' // Schöpfrad-Brunnen am Wasserloch: Hineinlaufen füllt die Kanne, das Rad dreht sich einmal (fest)
  | 'oasentrog' // Futtertrog aus Palmholz am Zeltbett (Futter: Datteln oder Feigen aus dem Korb, fest)
  | 'oasenbecken' // Wasserbecken aus Ton am Zeltbett (Wasser, fest)
  // Wasserwelt (#235; zeichnet nur ihr Welt-Paket, seit W1 Platzhalter, worlds/wasser/mitwachsen-wasser-look.ts)
  | 'riff' // Riff aus hellen Felsen am Rand der Wasserwelt (fest; hier endet die Welt; Platzhalter bis W2, dort Form, Schaum und Kontrast)
  | 'steg' // Planke eines Stegs der Wasserwelt über dem See (begehbar; `note` welcher: 0 lang, 1 Insel, 2 Bucht, 3 Tauchsteg)
  | 'planke' // Planke der Plankenbrücke vom Strand zur Insel (begehbar; Seilgeländer und Knarren kommen später)
  | 'leuchtturm' // Fußfeld des Leuchtturms auf der Insel (fest; Sockel; den Leuchtturm zeichnet sein Paket als Körper, #235 W6)
  | 'pfahlhaus' // Rückwand des Pfahlhauses am Bett der Wasserwelt (fest, `shelterStem`; trägt im Bild Pfähle und das Schilfdach, #235 W4)
  | 'diele' // Bodenbrett im Pfahlhaus (begehbar, wie die Wiese: Tiere wohnen dort, bei Regen stehen sie unter dem Dach)
  | 'kokospalme' // Kokospalme am Strand und auf der Insel: Hineinlaufen legt Kokosnüsse in den Korb, sie wachsen langsam nach (fest)
  | 'seegras' // Seegras im Wasser am Ufer: Hineinlaufen legt Seegras in den Korb, es wächst langsam nach; ohne Seegras nur Wasser
  | 'treibholztrog' // Futtertrog aus Treibholz am Pfahlhaus (Futter: Seegras oder Kokosnüsse aus dem Korb, fest)
  | 'treibholzwanne' // Wassertrog aus Treibholz am Pfahlhaus (Wasser aus dem Eimer, fest)
  | 'muschelrutsche' // Startplatz (begehbar, Halt der Schale) und Rinne (fest) der Muschelrutsche um den Rutschfelsen (`note`: Stelle längs der Bahn ab 0 oben; #235 W7)
  | 'rutschfels' // Rutschfelsen der Muschelrutsche (fest; Höhe im Bild in `note`, Zehntel eines Blocks; #235 W7)
  | 'felsstufe' // Felsstufe der Treppe auf den Rutschfelsen (begehbar; #235 W7)
  | 'planschbecken' // Planschbecken am Fuß der Muschelrutsche: flaches Wasser, begehbar (`bath`), füllt den Eimer nie (#235 W7)
  | 'flachwasser' // Gezeitenbecken und Lagune im Schilf der Wasserwelt: flaches Wasser, begehbar (`bath`, `note` 0 Becken, 1 Lagune), füllt den Eimer nie (#235 W6)
  | 'moewenfels' // Möwenfelsen im See östlich der Insel, um ihn fährt das Glasbodenboot (fest, im Wasser; Höhe im Bild in `note`, Zehntel eines Blocks; #235 W8)
  // Pilzwald (#298; zeichnet nur sein Welt-Paket, seit PZ1 Platzhalter, worlds/pilze/mitwachsen-pilze-look.ts)
  | 'pilzwall' // Pilzwall mit Moosbank am Rand des Pilzwalds (fest; hier endet die Welt; seit PZ2 Riesenpilze Stiel an Stiel mit Moosbank, Höhe in `note`, Hutfarbe in `color`)
  | 'schirmpilz' // Stiel des Schirmpilzes am Pilzbett (fest, `shelterStem`; trägt im Bild den cremeweißen Hut mit braunen Schuppen über dem Unterstand, #298 PZ3)
  | 'erdbeerbusch' // kleiner Busch mit Walderdbeeren im Pilzwald: Hineinlaufen legt Walderdbeeren in den Korb, sie wachsen langsam nach (fest, #298 PZ3)
  | 'huttrog' // Futtertrog aus einem hohlen Pilzhut am Pilzbett (Futter: Walderdbeeren aus dem Korb, fest, #298 PZ3)
  | 'hutschale' // Wasserschale aus einem hohlen Pilzhut am Pilzbett (Wasser aus dem Eimer, fest, #298 PZ3)
  | 'riesenpilz' // Stiel eines Riesenpilzes auf der Fläche des Pilzwalds (fest; trägt im Bild den Hut über den Feldern ringsum, Größe in `note`, Hutfarbe in `color`, #298 PZ4)
  | 'pilzchen' // kleine Pilze auf dem Moos des Pilzwalds (flach, begehbar, nur Zierde; Zahl in `note`, Hutfarbe in `color`, #298 PZ4)
  | 'weltenpilz' // Hut des Weltenpilzes in der Mitte des Pilzwalds (#298 PZ5: begehbar oben auf `h`, die Säule nur bis `swell`; Stiel und Hut zeichnet das Paket, ein Fleck in `note`)
  // Orte, die antworten (#298 PZ7, worlds/pilze/mitwachsen-pilze-orte.ts; zeichnet nur das Paket des Pilzwalds)
  | 'huepfhut' // Hüpfhut auf der Hüpfhutwiese: flacher, federnder Hut eine Stufe hoch (begehbar oben auf `h`, die Säule nur bis `swell`; Größe in `note` 0 … 2): Betreten lässt ihn federn, die Figur hüpft
  | 'pustepilz' // runder weißer Pustepilz im Pustepilzhain (fest; Größe in `note` 0 … 1): Hineinlaufen macht eine Sporenwolke, er wird kleiner und wächst nach
  | 'glockenpilz' // Glockenpilz im Tanzkreis (fest; `note`: sein Ton 0 … 7 in C-Pentatonik): Vorbeigehen lässt ihn nicken und klingen
  | 'kroetenstein' // Krötenstein am Tauteich (begehbar oben auf `h`, eine Stufe hoch, die Säule nur bis `swell`): Hinaufsteigen weckt die Kröte, die Seerosen-Pilze öffnen sich
  // Hutrutsche (#298 PZ8, worlds/pilze/mitwachsen-hutrutsche.ts; zeichnet nur das Paket des Pilzwalds)
  | 'hutrutsche' // Rinne der Hutrutsche vom Hut des Weltenpilzes ins Moospolster (`note`: Stelle längs der Bahn ab 1; über der Rampe eine Brücke, das Feld bleibt begehbare Rampe; sonst fest auf einem Moosrücken)
  | 'moospolster' // weiches Moospolster am Fuß der Hutrutsche (begehbar, Landeplatz und ringsum)
  | 'karussell' // Pilzkarussell im Tanzkreis (#298 PZ9, worlds/pilze/mitwachsen-karussell.ts; fest; `note` 0: der Stiel in der Mitte, 1: ein Feld des Rings unter dem Hut; zeichnet nur das Paket des Pilzwalds als Körper, die sich drehen)
  | 'schirmchenpilz' // großer Pustepilz am Pustepilzhain, von dem der Schirmchenflug abhebt (#352 F6, worlds/pilze/mitwachsen-schirmchen.ts; fest; obenauf Schirmchen wie bei einer Pusteblume, zeichnet nur das Paket des Pilzwalds)
  | 'lantern' // Sockel der Kristall-Laterne am Höhlenbett: Hineinlaufen nimmt die Laterne (fest; sie selbst zeichnet das Paket als Körper)
  | 'klangstein'; // Stein mit schwebender Note: Hineinlaufen spielt die Geschichte des Ortes
export type TreeKind =
  'oak' | 'birch' | 'autumn' | 'red' | 'blossom' | 'winter' | 'pine' | 'snowpine' | 'palm' | 'dead';

export type Cell = {
  h: number; // Oberkante in Ebenen: Wasser 0, Boden 1, Hügel bis 3
  ground: Ground;
  deco: Deco | null;
  color?: string; // Blumenfarbe; Pilzwald: Seite des Huts eines Riesenpilzes im Pilzwall (#298 PZ2, worlds/pilze/mitwachsen-pilzwall.ts), auf der Fläche und der kleinen Pilze (PZ4)
  region: RegionId | 'wild' | 'border'; // border: Fels, Zaun oder Wasser zwischen Gegenden
  solid: boolean; // Deko versperrt das Feld (Baum, Busch, Fischkiste, Pilzbeet, Schneehaufen, Fels, Zaun, Bett, Tafel)
  gate?: GateId; // Tor oder Brücke: begehbar, sobald offen
  sign?: GateId; // Tafel zu diesem Tor
  rim?: true; // innerste Reihe des Rands der Lichtung: dichte Hecke, zwei Stufen über dem Boden davor (fest wie der Fels dahinter; mitwachsen-rim.ts);
  // in der Eis-Welt Tiefeis (worlds/eis/mitwachsen-ice-rim.ts), in der Grotte Tiefstein (worlds/hoehle/mitwachsen-cave-rim.ts)
  garden?: true; // Wiese ums Bett: Hier sind gefundene Tiere zu Hause
  roof?: true; // unter dem Unterstand auf der Wiese
  tree?: TreeKind; // Baumart bei deco 'tree'
  tufts?: number; // Grasbüschel auf dem Feld (nur Zierde, begehbar)
  portal?: PlatformSpot; // Feld einer Portal-Plattform (am Tor oder am Bett)
  biome?: GateId; // Welt hinter einem Tor
  part?: { id: GateId }; // Turm eines Tors: gehört zu dieser Welt
  shade?: number; // Farbfleck im Boden: −1 dunkler … +1 heller (große, weiche Flecken)
  tint?: string; // Farbe, mit der Gras und Blätter auf der Lichtung getönt sind (Stimmung der Richtung)
  story?: StoryId; // Klangstein dieser Geschichte
  note?: number; // Tonhöhe eines Eiszapfens im Glockenspiel: 0 tief (lang) … 6 hoch (kurz); Kristallgrotte: Ton einer Säule, Teil, Höhe oder Ende des Stegs, Mitte eines Kristallfelds, Richtung einer Ader, Seite der Wand am Leuchtmoos; Wolkenwelt: welche Regenbogenbrücke (0 = A … 4 = E) auf ihrem Boden und an ihrem Schalter, Nummer eines Wolkenhaufens (0 … 2), Zahl eines Sternchens (1 … 9), Platz auf dem Trampolin (0 … 8), Ton im Sternenteich (0 … 3); Lava-Welt: Ziffer eines Geysirsteins, Stelle eines Glutbaums, Art eines Wegzeichens; Wüstenwelt: Höhe eines Sandbergs über seinem Boden in Zehnteln eines Blocks (#217 Aufgabe 2b, worlds/sand/mitwachsen-sand-berg.ts); Ton eines Klangkrugs (0 … 4), welcher Halt der Dattelbahn, auf Dünen 1 der Kamm der singenden Düne und 2 der Gipfel der großen Düne, auf der Pyramide 1 die Tür hinter der Türnische (#217 Aufgabe 5, worlds/sand/mitwachsen-sand-orte.ts); Wasserwelt: Höhe eines Felsens des Riffs (#235 W2); Pilzwald: Höhe eines Riesenpilzes im Pilzwall bis zur Oberkante seines Huts in Zehnteln eines Blocks (#298 PZ2), Größe eines Riesenpilzes auf der Fläche (0 … 2) und Zahl der kleinen Pilze eines Felds (1 … 3, PZ4), Fleck auf dem Hut des Weltenpilzes (Stelle in `FLECKEN`, PZ5)
  floor?: 'ripple' | 'clay' | 'gravel'; // Wüstenwelt (#336 R2): Boden aus Sand mit Windrippeln, Tonpfanne oder Kies; flach, begehbar, bleibt Sand (`ground`), flache Zeichen obenauf aus dem Paket (`View2D.floor`, `Ground.marks`)
  swell?: number; // Wüstenwelt: weiche Düne (#217 Review B): Die Ansichten zeichnen die Säule des Felds nur bis zu dieser Höhe (Blöcke), darüber legt das Paket der Welt einen glatten Hang (`View2D.swell`, `View3D.swell`; worlds/sand/mitwachsen-sand-duene.ts); Pilzwald: Hut des Weltenpilzes, die Säule bis zum Moos, Stiel und Hut zeichnet das Paket als Ding (#298 PZ5); Gehen, Stehen und Höhe der Wesen zählen weiter nach `h`
  crust?: true; // Lava-Welt: Krustensaum an der Lava (begehbar, dunkle Kruste mit Glutfugen in 2D, 3D und auf der Karte, `CRUST` in mitwachsen-ground-2d.ts)
  trail?: true; // Rundweg: Lava-Welt Platte des Rundwegs um den Glutsee (#125 Aufgabe 2; helle Basaltplatten, `TRAIL`), Wald-Welt Ringweg um den Riesenbaum (#147 Aufgabe 2; Laub und Sand, `WALD_RING`), Wüstenwelt Sandspur und Ringweg (#217 Review B; heller Pfad, `SAND_TRAIL`); begehbar, in 2D, 3D und auf der Karte gleich (mitwachsen-ground-2d.ts)
  way?: GateId; // Weltpfad der Lichtung zu diesem Tor (Boden im Material der Welt, mitwachsen-worldpath.ts)
  waystone?: GateId; // Wegstein neben dem Weltpfad zu diesem Tor (flach, begehbar, nur Bild; mitwachsen-waystone.ts)
  lamp?: true; // Laternen-Tanne der Eis-Welt: Die Tanne trägt eine Kristall-Laterne zum Anzünden (zeichnet nur das Paket)
  light?: number; // so viel heller (0 … 0,5) ist das Feld in der Grotte: Lichtschacht, Kristall oder Leuchtpilz daneben
  shaft?: number; // Lichtfleck dieses Lichtschachts der Grotte liegt hier (0 über dem Bett, 1 Kristallhalle, 2 am See): abends golden-orange, Fledermaus-Runden
  dim?: number; // so viel dunkler (0 … 0,3) ist das Feld in der Grotte: Felswand oder Boden nah an ihr (nie auf Wegen, am Bett, im Licht)
  perch?: number; // Sitzplatz so hoch über dem Feld: zum Hängen unter dem Kristallbogen der Grotte (über 0), in der Lava-Welt der Glutstern (fest, Oberkante der Platte; dort liegt der Feuersalamander eingerollt, #137 Aufgabe 5); Tiere mit Ruhehaltung hängen bzw. liegen dort (`Species.roost`)
  perchDir?: Dir; // Wald-Welt: Wohin ein Tier an diesem Sitzplatz schaut (der junge Specht aus seinem Loch im Riesenbaum, #147 Aufgabe 4); nur die Ansichten, sonst schaut es, wohin es will
  bath?: true; // Feld mit Badewasser, begehbar (kein Wasser zum Schöpfen): Lava-Welt das warme Becken (bis #137 Aufgabe 5 ein Sitzplatz `perch` 0 für badende Tiere), Wasserwelt das Planschbecken am Fuß der Muschelrutsche (#235 W7)
  slide?: true; // Rutschspur vom Eistor zum Schneebett (begehbar; glänzt, sobald das Tor offen ist)
  plate?: GateId; // Torplatte vor diesem Tor (mitten in der Bucht, eben und frei; Bild und Ton, öffnet das Eistor, mitwachsen-plate.ts)
  ride?: RideId; // Strecke dieses Fahrzeugs (begehbar wie die Rutschspur; Welt-Paket): Schneespur in der Eis-Welt, Gleis der Höhlenbahn auf Lichtung und Grotte
  rail?: Rail; // Stück des Gleises auf dem Feld (nur mit `ride`; Paket der Bahn, worlds/bahn/)
  stop?: RideId; // Platz eines Halts dieses Fahrzeugs (Bahnsteig; den Platz in der Grotte hält ihr Paket frei, den Bahnsteig baut das Paket des Fahrzeugs)
  shed?: RideId; // Platz des Schuppens dieses Fahrzeugs (Lokschuppen neben Bahnhof Fledermaus; den Platz hält die Grotte frei, den Schuppen baut das Paket der Bahn mit Bau 2)
  stone?: StoryId; // Platz eines Klangsteins, den ein Paket ohne eigene Welt später setzt (neben dem Lokschuppen: die Grotte hält ihn frei, das Paket der Bahn setzt den Stein `lokschuppen` mit Bau 2)
  chimeGate?: 'in' | 'out'; // Klingeltor der Grubenbahn am Eingang (`in`) oder Ausgang (`out`) des Glitzergangs: fest für Füße, frei für die Fahrt (Hineinlaufen lässt es klingen)
  lane?: Lane; // Feld der künftigen Schleife eines Fahrzeugs in seiner Welt (Grubenbahn in der Grotte: die Grotte legt sie fest und hält sie frei, ihr Paket baut sie)
};

/**
 * Feld der künftigen Schleife eines Fahrzeugs in seiner Welt (`RideRoute.loop`, die Grubenbahn in der Grotte): `part`
 * offenes Gleis (`open`, begehbar), Gleis im Glitzergang (`gang`), Nachbarn des Gangs (`side`; beide bis zum Graben fester
 * Fels), Zaunkristalle zur Höhle hin (`fence`, bis dahin freier Boden), Platz gleich neben dem offenen Gleis (`room`,
 * eben und frei, kein Wohnplatz: Dort darf das gebaute Gleis im Bogen liegen); `at` Platz des Gleises in der Runde, wie die
 * Grotte sie plant (rechtwinklig, 0 am Anfang des Halts, dann in Fahrtrichtung). Seit #175 Aufgabe D3 liegt das gebaute
 * Gleis auf einem Bogen (gemeinsames Bogen-Modul, worlds/grube/mitwachsen-grube-bend.ts), das Paket der Grubenbahn setzt
 * es, sobald es baut, auf die Felder unter dem Bogen (auch neben der geplanten Runde, dann mit `part` `open`): `bent`
 * Platz in der gebauten Runde (0 am Sitz, dann in Fahrtrichtung), `spots` die Punkte der Mittellinie des Bogens über dem
 * Feld (Feld-Koordinaten, Mitte eines Felds bei ganzen Zahlen, je ein Achtel Feld; daraus setzt Funkel seinen Bogen
 * zusammen), `fine` die glatten Stücke von Schienen und Schwellen, die das Feld zeichnet (wie `Rail.fine`)
 */
export type Lane = {
  ride: RideId;
  part: 'open' | 'gang' | 'side' | 'fence' | 'room';
  at?: number;
  bent?: number;
  spots?: readonly (readonly [number, number])[];
  fine?: readonly Sheet[];
};

/**
 * Ein Stück Gleis (Paket der Bahn): `to` die Richtungen, in die es weiterführt (`n` oben, `e` rechts, `s` unten, `w`
 * links; zwei, an den Enden eine), `stage` ab welchem Ausbau es liegt (1: Lichtung bis zum Prellbock in der Bucht, 2:
 * durch Tor und Gang in die Grotte), `part` was dort steht: Prellbock am Ende einer Linie (`end`), Prellbock in der Bucht,
 * solange der Ausbau 1 ist (`buffer`), Tunnelportal (`portal`), oben offener Einschnitt (`cut`); `along` wie weit es in
 * seinem Ausbau liegt (0 am Anfang, bei Ausbau 1 an Bahnhof Bär, … 1 am Ende): Beim Bau läuft die Gleiswelle so entlang.
 * Seit #175 Aufgabe D2 liegt das Gleis auf einem Bogen (gemeinsames Bogen-Modul): `spots` die Punkte der Mittellinie des
 * Bogens über diesem Feld (Feld-Koordinaten, Mitte eines Felds bei ganzen Zahlen, je ein Achtel Feld, in Reihe der Linie
 * von Bahnhof Bär an; daraus setzt der Zug seinen Bogen zusammen), `fine` die glatten Stücke von Schienen und Schwellen,
 * die dieses Feld zeichnet (seit #188 Aufgabe F2 ohne Raster, `Sheet` in src/lib/games/ribbon.ts: Schicht 0 Schwelle,
 * 1 Schiene, Ecken relativ zur linken oberen Ecke des Felds und zu seinem Boden, in der Grotte über einem Nachbarn anderer
 * Höhe so viel höher; auch über den Rand des Felds, wo die Schwellen hinausragen)
 */
export type Rail = {
  to: string;
  stage: 1 | 2;
  along?: number;
  part?: 'end' | 'buffer' | 'portal' | 'cut';
  spots?: readonly (readonly [number, number])[];
  fine?: readonly Sheet[];
};
