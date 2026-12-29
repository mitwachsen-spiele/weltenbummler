// Zeichenteile der Wüstenwelt für die 2D-Ansicht und die Ebene über 3D, im Welt-Paket der Wüste. Aufgabe 2 (Grundriss,
// #217): Platzhalter für Pyramide, Feuerschalen und Sandsteinfelsen (Quader aus mitwachsen-sand-look.ts, am Haken
// `drawDeco` des Kerns); Sand, Wege, Pflaster und Wasser zeichnet der Kern wie überall. Aufgabe 2b (Rand Sandberge): die
// runden Dünen am Rand (mitwachsen-sand-berg-look.ts), durchscheinend, wo sie die Figur oder ein Tier verdecken
// (`crowns`, wie das Laub der Wald-Welt), und die Sandfahnen auf einigen Gipfeln als Körper (`bodies`, beide Ansichten).
// Aufgabe 3 (Zuhause): die Oase ums Zeltbett (mitwachsen-sand-oase-look.ts): Zelt mit gestreiftem Dach, Dattelpalmen,
// Kakteen mit Kaktusfeigen, Schöpfrad-Brunnen, Futtertrog und Wasserbecken (`decos`, mit weichem Fleck `foot`), das Rad
// des Brunnens als Körper (`bodies`) und das niedrige Zeltbett (`bedFrame`). Aufgabe 4 (Tiere): der leise Ruf einer Art,
// die noch niemand getroffen hat (`score`, Ereignis `meet`); die Tiere selbst zeichnet der Kern mit den Modellen aus dem
// Paket. Aufgabe 5 (Orte, die antworten): Klangkrüge, Sandburg, Kakteen des Kakteengartens, Erdmännchenbau und Halte der
// Dattelbahn (`decos`, mitwachsen-sand-orte-look.ts), die Antworten, Türme, Knospen und Blüten als Körper und ihre Töne
// (`bodies`, `score`, mitwachsen-sand-orte-bild.ts) und die Fußspuren im Sand, die langsam verwehen (`trail`,
// mitwachsen-sand-spuren.ts). Aufgabe 6 (Dünenrutsche): Startplatz, Rinne und Sandkissen je Feld (`decos`), die
// Palmblatt-Schale mit Kind und Glitzi und der rieselnde Sand (`bodies`, gleich in 2D und 3D) und ihr einziger Ton
// (`rideFx`, mitwachsen-sand-rutsche-look.ts). Aufgabe 8 (Dattelbahn): Lok und zwei Bankwagen mit Kind und Glitzi
// (`bodies`), das Bohlengleis je Feld der Runde (`rails`) und ihre Töne samt der Glocke am Halt (`rideFx`,
// mitwachsen-dattelbahn-look.ts). Aufgabe 9 (Sandsegler): Wagen mit Segel, Kind und Glitzi im Ausguck-Korb und die
// Halteplätze (`bodies`, gleich in 2D und 3D), seine Töne (`rideFx`) und sein „Gute Nacht“ (`goodNight`,
// mitwachsen-segler-look.ts). Aufgabe 11 (Pyramide außen, mitwachsen-sand-pyramide-look.ts): die große Pyramide je
// Reihe als großes Ding (`wide`, durchscheinend, wo sie einen Körper verdeckt; als Ganzes aus dem Nebel, `landmarks`),
// die Feuerschalen mit echtem Feuer und Glitzis Funken, die Sturmglocke samt Abzug und Haufen, die schlafende Tür mit
// atmendem Skarabäus (`bodies`) und ihre Töne (`score`); sie ersetzt die Bildraten-Probe aus Aufgabe 0.
// Aufgabe 11b (Buddelstellen, mitwachsen-sand-buddel-look.ts): weicher, gewellter Sand, Loch, fliegender Sand, der Fund
// und das Zuwehen (`bodies`), die kniende Figur beim Buddeln (`digging`), die Funde in der Leiste (`finds`) und ein
// sanfter Ton je Fund (`score`).
// Aufgabe 11c (Pyramidenplatte und Eingang, mitwachsen-sand-eingang-look.ts): Treppe, Vorhalle, Fassade mit
// Bildstreifen, Tür mit goldenem Rahmen und die Leiber der drei Pharaonenkatzen zeichnet die Pyramide je Reihe mit
// (`wide`), die Köpfe der Katzen kommen als Körper (`bodies`, mitwachsen-sand-katzen-look.ts); die goldene Platte meldet
// das Paket als Blickplatte (`fronts`), ihre Postkarte in 2D zeichnet `frontCard` (mitwachsen-sand-eingang-karte.ts).
// Aufgabe 12 (Wetter, Abend, Sternenhimmel, Gute Nacht, mitwachsen-sand-wetter-look.ts): Körner und flache Schleier im
// sanften Sandwind und das Licht im Zelt (`bodies`), das Abendrot in Orange und Rosa (`dusk`, `duskLow`), der klare
// Sternenhimmel mit der Sternschnuppe (`stars`, gezeichnet vom Kern) und die gute Nacht im Zeltbett (`goodNight`: ein
// Windhauch in den Palmwedeln; am Lichtungsbett weiter das Glöckchen des Seglers).
// Review B (#217, Hub-Seite „Wüste im Review“, Vorschlag 3): die weichen Dünen im Inneren als glatter Hang in der Bauart
// des Rands (`swell`, mitwachsen-sand-duene-look.ts), der helle Pfad mit Kamel-Hufen (`ground`, mitwachsen-sand-pfad.ts)
// und der Sandsteinfelsen rund und geschichtet (mitwachsen-sand-look.ts).
// Review D (#217, Vorschlag 8 „Kleine Dinge zwischen den Orten“): Echsen im freien Sand, die sich eingraben, wenn die
// Figur nah kommt, und später wieder auftauchen (`bodies`, mitwachsen-sand-echse-look.ts), stumm.
// #336 R2 (Rückmeldung vom 28.12.2026): Windrippeln, Tonpfanne und Kies als flache Zeichen auf dem Sand (`floor`,
// mitwachsen-sand-boden.ts), die festen Gruppen (Schirmakazien, umgefallene Säule, Säulenkakteen, runde Steine; `decos`)
// und das Wüstengras, das sich wiegt (`bodies`, mitwachsen-sand-gruppen-look.ts), Steppenläufer und Sandrose (`bodies`,
// mitwachsen-sand-kleines-look.ts); alles stumm.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“)

import type { DrawDeco, View2D } from '../../mitwachsen-view';
import { SAND_BED } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { OASE_DECOS, oaseBoxes, oaseFoot, wheelBodies } from './mitwachsen-sand-oase-look';
import { plumeBodies, trickleTop } from './mitwachsen-sand-berg-look';
import { SAND_DECOS, sandBoxes } from './mitwachsen-sand-look';
import { meetScore } from './mitwachsen-sand-tiere';
import { ORTE_DECOS, orteDeco, orteFoot } from './mitwachsen-sand-orte-look';
import { orteBodies, orteScore } from './mitwachsen-sand-orte-bild';
import { sandPrints } from './mitwachsen-sand-spuren';
import { DUENEN_DECOS, duenenBodies, duenenDeco, duenenFx } from './mitwachsen-sand-rutsche-look';
import { bahnBodies, bahnFx, bahnRails } from './mitwachsen-dattelbahn-look';
import { seglerBodies, seglerFx, seglerGoodNight, seglerTip } from './mitwachsen-segler-look';
import { erdBodies, erdFx, lacks } from './mitwachsen-erdmaennchen-look';
import { sandAjar } from './mitwachsen-sand-ritual';
import { PYRAMID_WIDE, doorBodies, pyramidLandmarks } from './mitwachsen-sand-pyramide-look';
import { fackelBodies, fackelScore } from './mitwachsen-sand-feuer-look';
import { sturmBodies } from './mitwachsen-sand-sturm-look';
import { entranceOf, sandFronts } from './mitwachsen-sand-eingang-look';
import { katzenBodies } from './mitwachsen-sand-katzen-look';
import { eingangCard } from './mitwachsen-sand-eingang-karte';
import { DUSK, DUSK_LOW, SAND_STARS, sandNight, wetterBodies } from './mitwachsen-sand-wetter-look';
import { swellBoxes } from './mitwachsen-sand-duene-look';
import { hufBox } from './mitwachsen-sand-pfad';
import { echseBodies } from './mitwachsen-sand-echse-look';
import { floorBoxes } from './mitwachsen-sand-boden';
import { GRUPPEN_DECOS, grasBodies, gruppenDeco } from './mitwachsen-sand-gruppen-look';
import { kleinesBodies } from './mitwachsen-sand-kleines-look';
import {
  BUDDEL_DECOS,
  buddelBodies,
  buddelDeco,
  buddelFinds,
  buddelPose,
  buddelScore,
} from './mitwachsen-sand-buddel-look';

/** Dinge der Wüste: Quader wie in 3D */
export const look: DrawDeco = (world, c, x, y) => sandBoxes(world, c, x, y);
/** Dinge der Oase (Aufgabe 3): voll oder gepflückt, gefüllt oder leer, wie in 3D */
export const oaseDeco: DrawDeco = (world, c, x, y, at) => oaseBoxes(world, c, x, y, at);

/** Zeichenteile der Wüste: Dinge, Dünen und Pyramide durchscheinend über Körpern, Sandfahnen um die Figur */
export const view: View2D = {
  decos: {
    ...Object.fromEntries(SAND_DECOS.map((d) => [d, look])),
    ...Object.fromEntries(OASE_DECOS.map((d) => [d, oaseDeco])),
    ...Object.fromEntries(ORTE_DECOS.map((d) => [d, orteDeco])), // Orte, die antworten (Aufgabe 5)
    ...Object.fromEntries(DUENEN_DECOS.map((d) => [d, duenenDeco])), // Dünenrutsche (Aufgabe 6)
    ...Object.fromEntries(BUDDEL_DECOS.map((d) => [d, buddelDeco])), // Buddelstellen (Aufgabe 11b): als Körper
    ...Object.fromEntries(GRUPPEN_DECOS.map((d) => [d, gruppenDeco])), // feste Gruppen (#336 R2)
  },
  ground: (c, x, y) => hufBox(c, x, y), // ein Kamel-Huf auf dem hellen Pfad (#217 Review B)
  floor: (c, x, y) => floorBoxes(c, x, y), // Windrippeln, Tonpfanne, Kies (#336 R2)
  swell: (world, c, x, y) => swellBoxes(world, c, x, y), // die weichen Dünen im Inneren (#217 Review B)
  foot: (_world, c, x, y) => oaseFoot(c, x, y) ?? orteFoot(c, x, y),
  bedFrame: (c) => (c.biome === 'sand' ? SAND_BED : null), // niedriges Zeltbett (Aufgabe 3)
  crowns: true,
  dusk: DUSK, // Abendrot: oben Orange, unten Rosa (Aufgabe 12)
  duskLow: DUSK_LOW,
  stars: SAND_STARS, // klarer Himmel mit viel mehr Sternen und einer Sternschnuppe je Nacht (Aufgabe 12)
  wide: PYRAMID_WIDE, // die große Pyramide je Reihe (Aufgabe 11), auch wenn sie von unter dem Bild hineinragt
  landmarks: pyramidLandmarks, // die Pyramide kommt als Ganzes aus dem Nebel (2D wie 3D)
  edgeTop: trickleTop,
  rails: bahnRails, // das Bohlengleis der Dattelbahn (Aufgabe 8)
  bodies: (state, world, at) => [
    ...plumeBodies(world, state.player.x, state.player.y, at),
    ...wheelBodies(state, world, at), // das Rad des Schöpfrad-Brunnens (Aufgabe 3)
    ...orteBodies(state, world, at), // Antworten der Orte, Türme der Sandburg, Knospen und Blüten (Aufgabe 5)
    ...duenenBodies(state, world, at), // die Palmblatt-Schale der Dünenrutsche (Aufgabe 6)
    ...bahnBodies(state, world, at), // die Dattelbahn (Aufgabe 8)
    ...seglerBodies(state, world, at), // der Sandsegler (Aufgabe 9)
    ...erdBodies(state, world, at), // Sandrose, Erdmännchen, Kamel und Kanne der Öffnung (Aufgabe 10)
    ...seglerTip(state, world, at), // die Mastspitze über dem Sandhügel am Morgen der Öffnung (Review nach Aufgabe 10)
    ...fackelBodies(state, world, at), // Feuerschalen: goldener Rand, Feuer, Glitzis Funke (Aufgabe 11)
    ...sturmBodies(state, world, at), // Sturmglocke, ihr Abzug, die Haufen danach, der Glanz des Decksteins (Aufgabe 11)
    ...doorBodies(state, world, at), // Sonne und atmender Skarabäus auf der schlafenden Tür (Aufgabe 11)
    ...buddelBodies(state, world, at), // Buddelstellen: Sand, Loch, Fund, Zuwehen (Aufgabe 11b)
    ...katzenBodies(state, world, at, entranceOf(world)?.plate ?? NONE), // Köpfe der Pharaonenkatzen (Aufgabe 11c)
    ...wetterBodies(state, world, at), // Sandwind, Licht im Zelt (Aufgabe 12)
    ...echseBodies(state, world, at), // Echsen im freien Sand, die sich eingraben (#217 Review D)
    ...grasBodies(state, world, at), // Wüstengras der festen Gruppen, wiegt sich beim Hineinlaufen (#336 R2)
    ...kleinesBodies(state, world, at), // Steppenläufer im Sandwind, Sandrose zum Finden (#336 R2)
  ],
  // Fußspuren im Sand, die langsam verwehen (Aufgabe 5: so antwortet das Spurenfeld, mitwachsen-sand-spuren.ts)
  trail: sandPrints,
  // eine Art, die noch niemand getroffen hat, ruft leise mit ihrer Stimme (Aufgabe 4); die Orte (Aufgabe 5)
  score: (e) => (e.type === 'meet' ? meetScore(e.voice) : (fackelScore(e) ?? buddelScore(e) ?? orteScore(e))),
  // die Dünenrutsche (Aufgabe 6): ein Ton beim Losrutschen, sonst still; die Dattelbahn (Aufgabe 8), der Sandsegler
  // (Aufgabe 9)
  rideFx: (e, state) => duenenFx(e) ?? bahnFx(e, state) ?? seglerFx(e),
  // im Zeltbett ein Windhauch in den Palmwedeln (Aufgabe 12); am Lichtungsbett das Glöckchen des Sandseglers ganz leise,
  // wenn er in Sichtweite steht (Aufgabe 9)
  goodNight: (state, world) => sandNight(state, world) ?? seglerGoodNight(state, world),
  heraldFx: (e) => erdFx(e), // die Erdmännchen und das Kamel (Aufgabe 10)
  ajar: (state, reduced) => sandAjar(state, reduced), // das Sandtor im Ritual (Aufgabe 10)
  lacks, // „Noch nicht“ am Sandtor: eine Art, sonst ein Erdmännchen (Aufgabe 10)
  digging: buddelPose, // die Figur kniet und buddelt an einer Buddelstelle (Aufgabe 11b)
  finds: buddelFinds, // die Funde der Buddelstellen in der Leiste unten (Aufgabe 11b)
  fronts: sandFronts, // die goldene Pyramidenplatte: Drehung zum Eingang, Postkarte (Aufgabe 11c)
  frontCard: eingangCard, // die Postkarte des Eingangs in 2D (Aufgabe 11c)
};

const NONE: ReadonlySet<string> = new Set();
