// Inhalte von Mitwachsen (Stufe ab 3): Gegenden, Tore, Tiere (Modell und Ton) und Figur.
// Neue Gegenden und Tiere kommen hier dazu (ihr Zuhause in mitwachsen-homes.ts); Regeln und Generator bleiben gleich.
// Konzept: docs/games/mitwachsen.md · Spec: docs/specs/mitwachsen.md

import { eyes, type Part } from '../../lib/games/front';
import { ICE_SPECIES, type IceSpeciesId } from './mitwachsen-eis';
import { CAVE_BEINGS, CAVE_SPECIES, type CaveBeingId, type CaveSpeciesId } from './mitwachsen-hoehle';
import { CARRY_DRESS, dress, fineBook, fineFigure, fineSpecies } from './mitwachsen-fine';
import type { SpeciesOf } from './mitwachsen-species';
import { liveOn, wolkenOn, type InsideId, type LiveId } from './mitwachsen-live';
import type { GeheimortId } from './mitwachsen-geheimorte';
import { LAVA_BEINGS, LAVA_SPECIES, type LavaBeingId, type LavaSpeciesId } from './mitwachsen-punkt';
import { LAVA_SWIMMERS } from './mitwachsen-lava';
import { WOLKEN_BEINGS, WOLKEN_SPECIES, type WolkenBeingId, type WolkenSpeciesId } from './mitwachsen-wolken';
import { WALD_BEINGS, WALD_SPECIES, type WaldBeingId, type WaldSpeciesId } from './mitwachsen-wald';
import { SAND_BEINGS, SAND_REGION, type SandBeingId } from './mitwachsen-sand';
import { WASSER_BEINGS, WASSER_REGION, type WasserBeingId } from './mitwachsen-wasser';
import { PILZE_BEINGS, PILZE_REGION, type PilzeBeingId } from './mitwachsen-pilze';

/**
 * Die Gegenden, in fester Reihenfolge: zuerst die Lichtung, dann die Welten hinter ihren Toren (Eis-Welt, Wolkenwelt,
 * Lava-Welt, Wald-Welt, Wüstenwelt, Wasserwelt, Pilzwald, Höhlenwelt; die Welt, deren Gang biegen darf, zuletzt). Eine neue Gegend kommt hier dazu;
 * TypeScript verlangt dann ihren Eintrag überall, wo es je Gegend etwas gibt (Zuhause in mitwachsen-homes.ts, Wohnorte,
 * Verteilen). Die Pyramide von innen (#234 P3) ist eine Gegend in einer Gegend (`Region.within`): ohne Tor und ohne
 * eigenen Platz, sie belegt nur die freie Stelle im Raum der Wüste; hinter ihr, damit die Gegend mit `bend` die letzte
 * mit eigenem Platz bleibt. Ebenso der Garten oben (#255 X1b), der Geheimort der Grotte an der Stelle weit weg (`far`),
 * die Eisgrotte (#255 X3b), der Geheimort der Eis-Welt dort, die Glutküche (#255 X4b), der Geheimort der Lava-Welt
 * dort, das Wolkenschloss (#255 X5b), der Geheimort der Wolkenwelt dort, der Biberbau (#255 X6b), der Geheimort der
 * Wald-Welt dort, das Lichternetz (#255 X7b), der Geheimort des Pilzwalds dort, und das Riff (#255 X2b), der Geheimort der
 * Wasserwelt dort. Die Wasserwelt (#235 W0) steht hinter ihnen und vor der
 * Grotte: zwischen Wüste und Höhle, wie das Konzept es
 * will, und Pyramide und Garten bleiben ohne eigenen Platz davor. Der Pilzwald (#298 PZ0), die letzte Welt, steht
 * hinter der Wasserwelt und vor der Grotte.
 */
export const REGION_IDS = [
  'lichtung',
  'eis',
  'wolken',
  'lava',
  'wald',
  'sand',
  'pyramide',
  'garten',
  'eisgrotte',
  'glutkueche',
  'wolkenschloss',
  'biberbau',
  'lichternetz',
  'riff',
  'wasser',
  'pilze',
  'hoehle',
] as const;
export type RegionId = (typeof REGION_IDS)[number];
export type SpeciesId =
  | 'hase'
  | 'igel'
  | 'schaf'
  | 'kuh'
  | 'biene'
  | 'ente'
  | 'frosch'
  | 'schildkroete'
  | 'fuchs'
  | 'eichhoernchen'
  | 'baer'
  | 'ziege'
  | IceSpeciesId // die Tiere der Eis-Welt stehen in mitwachsen-eis.ts
  | WolkenBeingId // die Tiere der Wolkenwelt in mitwachsen-wolken.ts, dazu Glitzi, ihr Bote (`WOLKEN_BEINGS`)
  | LavaBeingId // die Tiere der Lava-Welt in mitwachsen-lava.ts, dazu Pünktchen, ihr Bote (`LAVA_BEINGS` in mitwachsen-punkt.ts)
  | WaldBeingId // die Tiere der Wald-Welt in mitwachsen-wald.ts (#147 Aufgabe 4), dazu der alte Specht, ihr Bote (Aufgabe 9, `WALD_BEINGS`)
  | SandBeingId // die Tiere der Wüstenwelt in mitwachsen-sand.ts (#217 Aufgabe 4), dazu die Erdmännchen, ihr Bote (Aufgabe 10, `SAND_BEINGS`)
  | WasserBeingId // die Tiere der Wasserwelt in mitwachsen-wasser.ts (#235 W5), dazu die Otter, ihr Bote (W11, `WASSER_BEINGS`)
  | PilzeBeingId // die Tiere des Pilzwalds in mitwachsen-pilze.ts (#298 PZ6), dazu Schnirkel, ihr Bote (PZ11, `PILZE_BEINGS`)
  | CaveBeingId; // die Tiere der Höhlenwelt in mitwachsen-hoehle.ts, dazu Tok, ihr Bote (kein Tier der Leiste, `TOK_SPECIES`)
export type GateTheme = 'eis' | 'sand' | 'wasser' | 'lava' | 'hoehle' | 'wald' | 'wolken' | 'pilze';
export type GateId = GateTheme; // je Welt genau ein Tor

export type Rect = { x0: number; y0: number; x1: number; y1: number }; // Grenzen eingeschlossen
export type Point = readonly [number, number];

export type Region = {
  id: RegionId;
  name: string;
  /**
   * Ellipse um ihre Mitte, deren Rand leicht unregelmäßig ist; darum liegen Felsen. Die Lichtung liegt um (0, 0). Eine
   * Gegend hinter einem Tor hat keine: Form und Lage kennt nur ihr Welt-Paket (src/scripts/games/worlds/).
   */
  shape?: { rx: number; ry: number };
  /**
   * Tiere, in der Reihenfolge der Leiste, mit ungefährem Wohnort (`at`, relativ zum Bett); die Welt sucht das nächste
   * Feld, das vom Bett aus erreichbar ist. Hinter einem Tor kennt nur das Welt-Paket die Wohnorte. `herd`: so viele
   * Tiere dieser Art statt `Region.herd` (die Lavaschwimmer der Lava-Welt, #137 Aufgabe 5: keins, ihr Paket zeichnet sie)
   */
  animals: readonly { species: SpeciesId; at?: Point; herd?: number }[];
  /** So viele Tiere je Art leben hier: das erste am Wohnort oben, die anderen verteilt die Welt aus dem Seed */
  herd: number;
  /** Tor, hinter dem die Gegend liegt: Solange es zu ist, kommt man nicht hin (die Lichtung liegt hinter keinem) */
  behind?: GateId;
  /**
   * Platz der Welt hinter dem Tor, wenn sie eine Welt aus einem Paket hat: Halbachsen samt Klippen (quer zum Gang und vom
   * Tor weg) und so viele Felder Abstand ringsum (`gap`). Damit weiß der Kern ohne das Paket, wo sie liegt: Jede spätere
   * Gegend in `REGIONS` hält diese Hülle frei (mitwachsen-behind.ts, `hullOf`), und fehlt das Paket, steht hinter dem
   * Gang eine Klippe
   */
  room?: Room; // `bend`: Ihr Gang darf um eine Ecke führen (die Grotte), dann kommt nach ihr keine Welt mehr (Test)
  /** So dunkel wird die Nacht hier höchstens (0 … 1; 0,8 heißt Tageslicht 0,4, die Dämmerung der Lichtung) */
  night?: number;
  /**
   * Hinter einem Schalter (`'wolken'`: `WOLKEN_LIVE`, `'lava'`: `LAVA_LIVE`, `'wald'`: `WALD_LIVE`, `'sand'`: `SAND_LIVE`,
   * `'wasser'`: `WASSER_LIVE`, `'pilze'`: `PILZ_LIVE` in mitwachsen-live.ts): Solange er aus ist, hat die Gegend keinen Platz (`roomOf`), hinter ihrem Tor steht wie bisher nichts
   */
  live?: LiveId;
  /**
   * Darf ihre Welt neben ihren Gang rücken, wenn ihr Steg gerade dahinter länger als `LONG_STEG` wäre (Umbau U4 #48: die
   * Wolkenwelt, seit Aufgabe 15 von #96 auch die Lava-Welt; `asideOf` in mitwachsen-behind.ts)? Die Zahl: so viele Reihen
   * hinter dem Rand ihres Platzes beginnt ihr Boden (`WOLKEN.margin` + 1 bzw. `LAVA.margin` + 1, Test). Spätere Welten
   * halten die Hülle gerade hinter dem Gang frei und dazu ihr Land neben dem Gang (`roomOf` in mitwachsen-world.ts)
   */
  aside?: number;
  /**
   * Rückt sie schon ab so vielen Feldern Steg statt ab `LONG_STEG` (nur mit `aside`)? Die Lava-Welt (Aufgabe 15 von
   * #96): Ihr Bett liegt gleich an der Mündung, jeder Schritt Steg ist ein Schritt mehr vom Tor zum Bett
   */
  asideFrom?: number;
  /**
   * Weicht sie selbst aus (nur mit `aside`)? Dann meiden frühere Welten, die neben ihren Gang rücken, ihr Land nicht
   * (`takenAfter` in mitwachsen-world.ts): Sie liegen, wie sie ohne sie lägen, und sie meidet deren Land und rückt
   * selbst neben ihren Gang. Die Wald-Welt (#147 Aufgabe 1): Sonst rückten Wolken- und Lava-Welt in 17 von 900 Seeds weit
   * weg, bis 187 Schritte vom Gang zum Bett (Messung in Aufgabe 0). Die Wüstenwelt (#217 Aufgabe 0) ebenso; sie weicht
   * auch der Wald-Welt aus, die vor ihr steht (`roomOf` in mitwachsen-world.ts). Die Wasserwelt (#235 W0) ebenso; sie
   * weicht Wald und Wüste aus. Der Pilzwald (#298 PZ0) ebenso; er weicht Wald, Wüste und Wasserwelt aus
   */
  yields?: true;
  /**
   * Bleibt ihr Land samt Steg und Abstand fern der früheren Welten (nur mit `aside`, `asideOf` in mitwachsen-behind.ts)?
   * Sonst prüft die Lage gerade hinter dem Gang nur den Rand ihrer Hülle. Die Wüstenwelt (#217 Aufgabe 2, Seeds 140, 320, 628), die Wasserwelt (#235 W0), der Pilzwald (#298 PZ0)
   */
  wayClear?: true;
  /**
   * Rückt sie auch, wenn sie fern der späteren Welten keine Lage findet (nur mit `yields` und `wayClear`; `rescueOf` in
   * mitwachsen-behind.ts)? Dann, wenn sie gerade dahinter eine frühere Welt berührte oder der Grotte keinen Platz ließe:
   * fern nur der früheren Welten, und die Grotte meidet ihr Land und rückt. Die Wasserwelt (#235 W1, Seeds 209, 745, 851
   * und 660 der Messung in W0); der Pilzwald (#298 PZ0) von Anfang an
   */
  rescues?: true;
  /**
   * Bleibt ihr Tor in einer Welt zu, in der sie auch mit der Rettung keinen Platz findet (`Aside.touches`: ihr Land
   * berührte gerade hinter dem Gang eine frühere Welt)? Dann gilt ihr Schalter dort als aus (`shutLive` in
   * mitwachsen-live.ts, `shutIn` in mitwachsen-world.ts), und keine frühere Welt ändert sich. Der Pilzwald (#298 PZ15,
   * Möglichkeit 1 aus PZ1: Seeds 592, 672, 700 und 706 von 900)
   */
  staysShut?: true;
  /**
   * Gegend in einer Gegend (#234 P3, Bau-Notiz in docs/games/pyramide-innen.md): Sie liegt in der freien Stelle im Raum
   * der Gegend `within` (die Pyramide von innen in der Wüste), hat kein eigenes Tor (`behind`), keinen eigenen Platz
   * (`room`) und rückt nie; so verschiebt sie keine Welt. Gebaut wird sie nur, wenn ihr Schalter an ist (`inside`,
   * `insideOn` in mitwachsen-live.ts), ihr Paket da ist und die Gegend `within` gebaut ist und ihre freie Stelle meldet
   * (`Kessel.inside`, mitwachsen-world.ts). Hinein und hinaus geht es später nur durch eine Tür (P5), nie zu Fuß
   */
  within?: RegionId;
  /** Schalter der Gegend in einer Gegend (`within`): ohne ihn baut die Welt sie nicht, die freie Stelle bleibt, wie sie ist */
  inside?: InsideId;
  /**
   * Geheimort an der Stelle weit weg (#255 K0, docs/games/geheimorte.md; nur mit `within` und `inside`): Die Gegend liegt
   * nicht in einer freien Stelle ihrer Welt `within`, sondern in ihrem Platz `FAR_SLOTS[far]` (mitwachsen-geheimorte.ts),
   * fern aller Welten. Ihre Welt meldet nur die Tür (`Kessel.doors`); ohne Tür baut die Welt sie nicht
   */
  far?: GeheimortId;
  /**
   * Hat sie Kanten, an denen es mehr als eine Stufe hinabgeht, und niemand geht dort hinab (`kante` in
   * mitwachsen-world.ts)? Der Pilzwald (#298 PZ5): Hut und Rampe des Weltenpilzes. Tiere gehen dort nur, wo sie auch
   * zurückkönnen (`canWalk`: Schritte der Tiere, ihr Weg heim); die Figur hält die Regel ihres Pakets an (`rules.bump`)
   */
  ledges?: true;
};

/** Platz einer Welt hinter ihrem Tor: Halbachsen samt Klippen und Abstand ringsum (`Region.room`) */
export type Room = { rx: number; ry: number; gap: number; bend?: true };

/**
 * Platz der Welt einer Gegend, wie das Spiel ihn gerade sieht: `Region.room`, aber nichts, solange ihr Schalter aus ist
 * (`Region.live`: die Wolkenwelt hinter `WOLKEN_LIVE`, die Lava-Welt hinter `LAVA_LIVE`, die Wald-Welt hinter
 * `WALD_LIVE`, die Wüstenwelt hinter `SAND_LIVE`, die Wasserwelt hinter `WASSER_LIVE`, der Pilzwald hinter `PILZ_LIVE`): Dann fehlt sie in der Hüllenrechnung, und hinter ihrem Tor steht, was ohne Welt dort steht
 */
export const roomOf = (r: Region | undefined): Room | undefined => (r?.live && !liveOn(r.live) ? undefined : r?.room);

export type Gate = {
  id: GateId;
  kind: 'grosstor'; // mächtiges Torhaus im Felsring: fünf Felder Tor, links und rechts je zwei Felder Turm
  region: RegionId; // Gegend, in der das Tor steht
  leadsTo: string; // was dahinter liegt (kommt später)
  theme: GateTheme; // Blöcke oben auf dem Tor verraten, worum es dahinter geht
  /**
   * Wann das Tor aufgeht: nie, oder wenn sein Bote es aufschließt (`key`, der Schlüssel; je Tor einer, `keyOf`): das
   * Eistor der Pinguin, das Höhlentor Tok mit dem Hau-ruck. `after`: Der Bote kommt erst, wenn dieses Tor offen ist
   * (Tok nach der Eis-Welt, `keyInPlay`)
   */
  opens: 'never' | { key: SpeciesId; after?: GateId };
  sign?: Point; // Tafel mit den Tieren der Gegend (noch keine)
};

/** Tiere einer Gegend haben die Kennung `<gegend>:<art>`, weitere Tiere derselben Art `<gegend>:<art>:<nummer>` (ab 2) */
export const animalId = (region: RegionId, species: SpeciesId, n = 1) =>
  n <= 1 ? `${region}:${species}` : `${region}:${species}:${n}`;

/** Art eines Tiers der Gegenden aus seiner Kennung (Tiere der Landschaft: null) */
export function speciesOf(id: string): SpeciesId | null {
  const [region, species = ''] = id.split(':');
  return REGIONS.some((r) => r.id === region) && Object.hasOwn(SPECIES, species) ? (species as SpeciesId) : null;
}

/** Gegend, zu der ein Tier gehört: die aus seiner Kennung; Tiere der Landschaft gehören zur Lichtung */
export function realmOfAnimal(id: string): RegionId {
  const region = id.split(':')[0];
  return REGIONS.find((r) => r.id === region)?.id ?? REGIONS[0].id;
}

/** Alle Tiere einer Gegend: je Art `herd` Stück (oder so viele, wie bei der Art steht), in fester Reihenfolge */
export function regionAnimalList(region: Region): { id: string; species: SpeciesId; n: number }[] {
  const out: { id: string; species: SpeciesId; n: number }[] = [];
  for (let n = 1; n <= region.herd; n++)
    for (const { species, herd } of region.animals)
      if (n <= (herd ?? region.herd)) out.push({ id: animalId(region.id, species, n), species, n });
  return out;
}

/**
 * Am Anfang gibt es nur die Lichtung mit dem Bett. Ringsum Felsen mit acht großen Toren, die vorerst zu sind.
 * Dahinter liegen die Welten der Tore als endlose Landschaft. Hinter dem Eistor liegt die Eis-Welt, ein Gletscherkessel
 * mit eigenem Zuhause und zehn eigenen Tierarten (noch unerreichbar, solange das Tor zu ist). Hinter dem Höhlentor
 * liegt die Höhlenwelt, eine Kristallgrotte mit acht eigenen Tierarten (vorerst nur per Entwickler-Schalter zu sehen).
 */
export const REGIONS: readonly [Region & { shape: { rx: number; ry: number } }, ...Region[]] = [
  {
    id: 'lichtung',
    name: 'Lichtung',
    shape: { rx: 80, ry: 68 }, // groß und frei: Hier soll man erkunden, die Tore liegen weit weg
    animals: [
      { species: 'hase', at: [-10, 8] },
      { species: 'igel', at: [13, 11] },
      { species: 'schaf', at: [-32, -18] },
      { species: 'eichhoernchen', at: [35, -23] },
      { species: 'ente', at: [-9, -35] },
      { species: 'kuh', at: [44, 26] },
      { species: 'fuchs', at: [-49, 29] },
      { species: 'frosch', at: [20, 46] },
      { species: 'biene', at: [-26, 49] },
      { species: 'schildkroete', at: [55, -9] },
      { species: 'baer', at: [-62, -8] }, // Wunsch meines Sohnes: Bären und kleine Ziegen mit Hörnern
      { species: 'ziege', at: [14, -55] },
    ],
    herd: 4, // erster Spieltest: zu wenige Tiere auf der großen Lichtung
  },
  {
    id: 'eis',
    name: 'Eis-Welt',
    // Gletscherkessel fest hinter dem Eistor; Form und Wohnorte kennt nur das Welt-Paket (mitwachsen-kessel.ts)
    animals: (Object.keys(ICE_SPECIES) as IceSpeciesId[]).map((species) => ({ species })),
    herd: 5, // zehn Arten, je fünf Tiere: das lange Tal ist fast so groß wie die Lichtung (gleiche Dichte)
    behind: 'eis',
    room: { rx: 49, ry: 85, gap: 2 }, // `KESSEL`: Tal 44 × 80, Klippen 5, Abstand 2 (gleich gehalten durch den Test)
  },
  {
    id: 'wolken',
    name: 'Wolkenwelt',
    // Wolkeninseln hinter dem Wolkentor (Plan docs/games/wolkenwelt.md): Form, Gelände und Zuhause kommen mit ihrem
    // Welt-Paket (worlds/wolken/). Hinter dem Schalter `WOLKEN_LIVE`: bis dahin ohne Platz (`roomOf`), das Tor geht nie
    // auf; zu sehen nur über den Entwickler-Schalter. Ihre Tiere wohnen nur dort (ohne ihre Welt keine Wohnorte)
    animals: (Object.keys(WOLKEN_SPECIES) as WolkenSpeciesId[]).map((species) => ({ species })),
    herd: 4, // acht Arten zu je vier (Plan, Teil C): die ersten vier seit Lieferung 2, alle acht seit Lieferung 5
    behind: 'wolken',
    room: { rx: 30, ry: 37, gap: 2 }, // `WOLKEN_ROOM`: Fläche 25 × 32 (Halbachsen), Rand 5, Abstand 2 (Test hält es gleich)
    live: 'wolken',
    aside: 6, // rückt neben den Gang, wenn der Steg sonst lang wird (U4 #48); Mündung 6 Reihen hinter dem Rand
  },
  {
    id: 'lava',
    name: 'Lava-Welt',
    // Lava-Welt hinter dem Lavator (Plan docs/games/lavawelt.md, #96): Grundriss, Gelände und Zuhause kommen mit ihrem
    // Welt-Paket (worlds/lava/). Hinter dem Schalter `LAVA_LIVE`, seit Aufgabe 12 an (bis dahin ohne Platz, `roomOf`, das
    // Tor ging nie auf). Vor der Höhlenwelt, weil die Gegend mit `bend` die letzte bleibt
    // die Lavaschwimmer laufen nie an Land: kein Tier, das umherläuft, ihr Paket zeichnet sie (#137 Aufgabe 5)
    animals: (Object.keys(LAVA_SPECIES) as LavaSpeciesId[]).map((species) =>
      (LAVA_SWIMMERS as readonly string[]).includes(species) ? { species, herd: 0 } : { species },
    ),
    herd: 4, // acht Arten, je vier von den sechs an Land, alle mit der Öffnung (Aufgabe 3, Entscheidung 1)
    behind: 'lava',
    room: { rx: 33, ry: 40, gap: 2 }, // `LAVA_ROOM`: Fläche 29 × 36 (Halbachsen, Krater seit #125), Rand 4 (Lava und Dampfbank), Abstand 2 (Test hält es gleich)
    live: 'lava',
    aside: 5, // rückt neben den Gang, wenn der Damm sonst lang wird (wie die Wolkenwelt, Aufgabe 15); Mündung 5 Reihen hinter dem Rand (#125)
    asideFrom: 4, // schon ab 4 Feldern Steg (Damm über 8 Reihen), wenn es neben dem Gang kürzer wird (Bett am Tor, Aufgabe 15; #125 Aufgabe 2: Damm höchstens 5 bis 8)
    night: 0.75, // die Lava ist nachts ein warmes Nachtlicht: nie dunkler als die Lichtung in der Dämmerung (Aufgabe 9)
  },
  {
    id: 'wald',
    name: 'Wald-Welt',
    // Wald-Welt „Der Baumwald“ hinter dem Tor im Spechtbaum (Plan docs/games/waldwelt.md, #147): Grundriss, Gelände und
    // Zuhause kommen mit ihrem Welt-Paket (worlds/wald/). Hinter dem Schalter `WALD_LIVE`, seit Aufgabe 12 an (bis dahin
    // ohne Platz, `roomOf`, das Tor ging nie auf). Vor der Höhlenwelt, weil die Gegend mit `bend` die letzte bleibt
    animals: (Object.keys(WALD_SPECIES) as WaldSpeciesId[]).map((species) => ({ species })),
    herd: 4, // acht Arten zu je vier, alle ab dem ersten Besuch (Aufgabe 4, Entwurf Abschnitt A)
    behind: 'wald',
    room: { rx: 38, ry: 39, gap: 2 }, // `WALD_ROOM`: Fläche 35 × 36 (Halbachsen), Tannendickicht 3, Abstand 2 (Test hält es gleich)
    live: 'wald',
    aside: 4, // rückt neben den Gang, wenn der Weg sonst lang wird (wie Wolken- und Lava-Welt); Boden 4 Reihen hinter dem Rand
    asideFrom: 4, // schon ab 4 Feldern Weg: Das Bett liegt höchstens 20 Schritte hinter dem Gang (Entwurf D)
    yields: true, // frühere Welten rücken ihretwegen nicht (Aufgabe 1: sonst bis 187 Schritte zum Wolken- oder Lava-Bett)
  },
  SAND_REGION, // Wüstenwelt hinter dem Sandtor (#217, mitwachsen-sand.ts), `SAND_LIVE` seit Aufgabe 14 an
  {
    id: 'pyramide',
    name: 'Pyramide',
    // Die Pyramide von innen (#234 P3): eine Gegend in der Wüste (`within`), in deren freier Stelle 72 × 55 hinter
    // Pyramide und Sandbergen (`SAND.inner`). Grundriss, Gelände und Bettkammer kommen mit ihrem Paket (worlds/pyramide/),
    // nur mit dem Schalter `PYRAMIDE_LIVE` (aus bis P11). Keine Tiere der Leiste: Wesen kommen mit P9, keine Art
    animals: [],
    herd: 0,
    within: 'sand',
    inside: 'pyramide',
  },
  {
    id: 'garten',
    name: 'Garten oben',
    // Der Garten oben (#255 X1, Plan docs/games/garten-oben.md): der Geheimort der Grotte, eine Gegend in einer Gegend
    // (`within`) an der Stelle weit weg (`far`, sein Platz `FAR_SLOTS.garten`), ohne Tor, ohne Platz, ohne Bett drinnen
    // (das Höhlenbett unten an der Wurzeltreppe ist das Bett, `homeIn`). Die Grotte meldet seine Tür (`Kessel.doors`),
    // gebaut wird er nur mit dem Schalter `GARTEN_LIVE` (aus) und seinem Paket (worlds/garten/). Keine Tiere der Leiste:
    // Seine Wesen (Tropfis, Knospis, die Sonnenblume) bringt das Paket
    animals: [],
    herd: 0,
    within: 'hoehle',
    inside: 'garten',
    far: 'garten',
  },
  {
    id: 'eisgrotte',
    name: 'Eisgrotte',
    // Die Eisgrotte (#255 X3, Plan docs/games/eisgrotte.md): der Geheimort der Eis-Welt, eine Gegend in einer Gegend
    // (`within`) an der Stelle weit weg (`far`, ihr Platz `FAR_SLOTS.eisgrotte`), ohne Tor, ohne Platz; ihr Bett steht
    // drinnen (die Iglu-Bettkammer gleich hinter dem Spalt). Das Tal meldet ihre Tür (`Kessel.doors`, der Spalt im
    // Eisfall), gebaut wird sie nur mit dem Schalter `EISGROTTE_LIVE` (aus) und ihrem Paket (worlds/eisgrotte/). Keine
    // Tiere der Leiste: Ihre Wesen (die Eiskrümel, später Silberfisch und Fische) bringt das Paket
    animals: [],
    herd: 0,
    within: 'eis',
    inside: 'eisgrotte',
    far: 'eisgrotte',
  },
  {
    id: 'glutkueche',
    name: 'Glutküche',
    // Die Glutküche (#255 X4, Plan docs/games/glutkueche.md): der Geheimort der Lava-Welt im Kochtopfberg, eine Gegend in
    // einer Gegend (`within`) an der Stelle weit weg (`far`, ihr Platz `FAR_SLOTS.glutkueche`), ohne Tor, ohne Platz; ihr
    // Bett steht drinnen (die Gästestube mit Oma Glimms Ofenbett gleich hinter der Ofenklappe). Die Lava-Welt meldet ihre
    // Tür (`Kessel.doors`, die Ofenklappe am Fuß des Kochtopfbergs), gebaut wird sie nur mit dem Schalter
    // `GLUTKUECHE_LIVE` (aus) und ihrem Paket (worlds/glutkueche/). Keine Tiere der Leiste: Ihre Wesen (die Fünkchen,
    // später Oma Glimm) bringt das Paket
    animals: [],
    herd: 0,
    within: 'lava',
    inside: 'glutkueche',
    far: 'glutkueche',
  },
  {
    id: 'wolkenschloss',
    name: 'Wolkenschloss',
    // Das Wolkenschloss (#255 X5, Plan docs/games/wolkenschloss.md): der Geheimort der Wolkenwelt hoch über den Wolken,
    // eine Gegend in einer Gegend (`within`) an der Stelle weit weg (`far`, ihr Platz `FAR_SLOTS.wolkenschloss`), ohne
    // Tor, ohne Platz. Die Wolkenwelt meldet ihre Tür (`Kessel.doors`, das Aufzug-Wölkchen am Rand der Kuschelwolke),
    // gebaut wird es nur mit dem Schalter `WOLKENSCHLOSS_LIVE` (aus) und seinem Paket (worlds/wolkenschloss/). Das
    // Himmelbett steht seit Schritt c im Gästezimmer des Schlosshofs (Zuhause drinnen). Keine Tiere der Leiste: Seine
    // Wesen bringt das Paket
    animals: [],
    herd: 0,
    within: 'wolken',
    inside: 'wolkenschloss',
    far: 'wolkenschloss',
  },
  {
    id: 'biberbau',
    name: 'Biberbau',
    // Der Biberbau (#255 X6, Plan docs/games/biberbau.md): der Geheimort der Wald-Welt unter Damm und Burg am Biberteich,
    // eine Gegend in einer Gegend (`within`) an der Stelle weit weg (`far`, sein Platz `FAR_SLOTS.biberbau`), ohne Tor,
    // ohne Platz; sein Bett steht drinnen (das Blätterbett in der warmen Nische gleich hinter dem Eingang). Die Wald-Welt
    // meldet seine Tür (`Kessel.doors`, der runde Eingang aus Stöcken am Ufer vor der Biberburg), gebaut wird er nur mit
    // dem Schalter `BIBERBAU_LIVE` (aus) und seinem Paket (worlds/biberbau/). Keine Tiere der Leiste: Seine Wesen (die
    // Moospuschel, später die Biberfamilie und die Teichfische) bringt das Paket
    animals: [],
    herd: 0,
    within: 'wald',
    inside: 'biberbau',
    far: 'biberbau',
  },
  {
    id: 'lichternetz',
    name: 'Lichternetz',
    // Das Lichternetz (#255 X7, Plan docs/games/lichternetz.md): der Geheimort des Pilzwalds, ein Netz aus feinen Fäden
    // unter dem Wald, eine Gegend in einer Gegend (`within`) an der Stelle weit weg (`far`, sein Platz
    // `FAR_SLOTS.lichternetz`), ohne Tor, ohne Platz; sein Bett steht drinnen (das Moosnest gleich hinter der Hutklappe).
    // Der Pilzwald meldet seine Tür (`Kessel.doors`, die Hutklappe am Fuß des Weltenpilzes, seit X7b immer, verschlossen
    // wie jede Tür seit #327), gebaut wird es nur mit dem Schalter `LICHTERNETZ_LIVE` (aus) und seinem Paket
    // (worlds/lichternetz/). Keine Tiere der Leiste: Seine Wesen (Glimmer, später die Knollos und die Schleierdame)
    // bringt das Paket
    animals: [],
    herd: 0,
    within: 'pilze',
    inside: 'lichternetz',
    far: 'lichternetz',
  },
  {
    id: 'riff',
    name: 'Riff',
    // Das Riff (#255 X2, Plan docs/games/riff.md): der Geheimort der Wasserwelt, ein helles Riff unter dem See, eine
    // Gegend in einer Gegend (`within`) an der Stelle weit weg (`far`, sein Platz `FAR_SLOTS.riff`), ohne Tor, ohne
    // Platz, ohne Bett drinnen (Entscheidung vom 24.12.2026: „Im Riff kein Bett, Glitzi fliegt Jonas ins Pfahlhaus“,
    // `homeIn`). Die Wasserwelt meldet seine Tür (`Kessel.doors`, der Tauchsteg am Pfahlhaus, seit X2b immer,
    // verschlossen wie jede Tür seit #327), gebaut wird es nur mit dem Schalter `RIFF_LIVE` (aus) und seinem Paket
    // (worlds/riff/). Keine Tiere der Leiste: Seine Wesen (die Lichterfische, später Guckpuschel, Blubberkrake und
    // Sternenrochen) bringt das Paket
    animals: [],
    herd: 0,
    within: 'wasser',
    inside: 'riff',
    far: 'riff',
  },
  WASSER_REGION, // Wasserwelt hinter dem Muscheltor (#235, mitwachsen-wasser.ts), `WASSER_LIVE` seit W12 an
  PILZE_REGION, // Pilzwald hinter dem Pilztor (#298, mitwachsen-pilze.ts), `PILZ_LIVE` seit PZ15 an
  {
    id: 'hoehle',
    name: 'Höhlenwelt',
    // Kristallgrotte hinter dem Höhlentor: Form, Gelände und Wohnorte der Tiere kommen mit ihrem Welt-Paket
    // (worlds/hoehle/). Das Höhlentor geht vorerst nie auf; die Grotte sieht nur, wer den Entwickler-Schalter nutzt
    animals: (Object.keys(CAVE_SPECIES) as CaveSpeciesId[]).map((species) => ({ species })),
    herd: 4, // acht Arten, je vier Tiere: 32 in der Grotte
    behind: 'hoehle',
    room: { rx: 51, ry: 77, gap: 2, bend: true }, // `GROTTE`: Grotte 46 × 72, Klippen 5, Abstand 2 (Test hält es gleich)
    night: 0.8, // hell, ohne Decke: nie dunkler als die Lichtung in der Dämmerung
  },
];

/**
 * Die großen Tore: eines je Welt. Wo sie im Felsring stehen und in welcher Reihenfolge, würfelt der Seed jeder Welt.
 * Hinter jedem Tor liegt in seiner Richtung die passende Landschaft. Das Eistor öffnet der verlaufene Pinguin
 * (`{ key: 'pinguin' }`, worlds/eis/mitwachsen-ritual.ts), das Höhlentor Tok mit dem Hau-ruck (`{ key: 'tok', after: 'eis' }`,
 * worlds/hoehle/mitwachsen-heave.ts; Tok kommt erst nach der Eis-Welt und der ersten Heimfahrt mit dem Schlitten, das
 * Hau-ruck erst nach Bau 1 und der ersten Fahrt); die anderen gehen vorerst nie auf (`opens: 'never'`).
 */
export const GATES: readonly Gate[] = [
  { id: 'eis', theme: 'eis', kind: 'grosstor', region: 'lichtung', leadsTo: 'Eiswelt', opens: { key: 'pinguin' } },
  {
    id: 'sand',
    theme: 'sand',
    kind: 'grosstor',
    region: 'lichtung',
    leadsTo: 'Sandwelt',
    // Die Wüstenwelt (Plan docs/games/wuestenwelt.md, #217, Aufgabe 10): Die Erdmännchen bringen nach der Wald-Welt den
    // Sandsegler, am Sandsteinbogen gießt das Kind Wasser in die Mulde (worlds/sand/mitwachsen-erdmaennchen.ts,
    // mitwachsen-sand-ritual.ts), mit dem Schalter (`liveOn('sand')`, seit Aufgabe 14 an); aus blieb es zu
    get opens() {
      return liveOn('sand') ? { key: 'erdmaennchen' as const, after: 'wald' as const } : ('never' as const);
    },
  },
  {
    id: 'wasser',
    theme: 'wasser',
    kind: 'grosstor',
    region: 'lichtung',
    leadsTo: 'Wasserwelt',
    // Die Wasserwelt (Plan docs/games/wasserwelt.md, #235 W11): Die Otter bringen nach der Wüste das Muschelboot, am
    // Muscheltor tritt das Kind auf vier Wellensteine (worlds/wasser/mitwachsen-otter.ts, mitwachsen-wasser-ritual.ts),
    // mit dem Schalter (`liveOn('wasser')`, seit W12 an); aus blieb es zu
    get opens() {
      return liveOn('wasser') ? { key: 'otter' as const, after: 'sand' as const } : ('never' as const);
    },
  },
  {
    id: 'lava',
    theme: 'lava',
    kind: 'grosstor',
    region: 'lichtung',
    leadsTo: 'Lavaberge',
    // Pünktchen öffnet es nach der Wolkenwelt mit der Plattenreihe und der Glutkaskade (worlds/lava/, Plan
    // docs/games/lavawelt.md, Aufgabe 5), nur mit dem Schalter (`liveOn('lava')`); aus bleibt es zu
    get opens() {
      return liveOn('lava') ? { key: 'salamander' as const, after: 'wolken' as const } : ('never' as const);
    },
  },
  {
    id: 'hoehle',
    theme: 'hoehle',
    kind: 'grosstor',
    region: 'lichtung',
    leadsTo: 'Höhlenwelt',
    opens: { key: 'tok', after: 'eis' },
  },
  {
    id: 'wald',
    theme: 'wald',
    kind: 'grosstor',
    region: 'lichtung',
    leadsTo: 'Wald',
    // Die Wald-Welt „Der Baumwald“ (Plan docs/games/waldwelt.md, #147, Aufgabe 9): Der alte Specht klopft das Tor im
    // Spechtbaum nach der Lava-Welt auf (worlds/wald/mitwachsen-specht.ts, mitwachsen-ritual.ts), mit dem Schalter
    // (`liveOn('wald')`, seit Aufgabe 12 an); aus blieb es zu
    get opens() {
      return liveOn('wald') ? { key: 'specht' as const, after: 'lava' as const } : ('never' as const);
    },
  },
  {
    id: 'wolken',
    theme: 'wolken',
    kind: 'grosstor',
    region: 'lichtung',
    leadsTo: 'Wolkenwelt',
    // Glitzi öffnet es nach der Höhlenwelt mit dem Glitzerfeuer (worlds/wolken/), nur mit dem Schalter (`wolkenOn`)
    get opens() {
      return wolkenOn() ? { key: 'drache' as const, after: 'hoehle' as const } : ('never' as const);
    },
  },
  {
    id: 'pilze',
    theme: 'pilze',
    kind: 'grosstor',
    region: 'lichtung',
    leadsTo: 'Pilzwald',
    // Der Pilzwald (Plan docs/games/pilzwelt.md, #298 PZ11): Schnirkel kommt nach der Wasserwelt mit dem Blattwägelchen
    // ans Bett, am Pilztor tritt das Kind auf den blauen Pilzhut, und sie rollt mit den Fühlern die Ranken auf
    // (worlds/pilze/mitwachsen-schnirkel-bote.ts, mitwachsen-pilz-ritual.ts), nur mit dem Schalter (`liveOn('pilze')`,
    // seit PZ15 an); aus oder in einer Welt ohne Platz für ihn (`shutLive`) bleibt es zu
    get opens() {
      return liveOn('pilze') ? { key: 'schnirkel' as const, after: 'wasser' as const } : ('never' as const);
    },
  },
];

/** Schlüssel eines Tors: die Art seines Boten, der es aufschließt; undefined, wenn es nie aufgeht */
export function keyOf(gate: GateId): SpeciesId | undefined {
  const opens = GATES.find((g) => g.id === gate)?.opens;
  return opens && opens !== 'never' ? opens.key : undefined;
}

/**
 * Kann der Bote des Tors schon kommen? Ja, wenn das Tor einen Schlüssel hat (`keyOf`) und das Tor, nach dem er erst
 * kommt (`after`), unter `open` ist: beim Eistor immer, beim Höhlentor erst mit offenem Eistor
 */
export function keyInPlay(gate: GateId, open: readonly GateId[]): boolean {
  const opens = GATES.find((g) => g.id === gate)?.opens;
  return !!opens && opens !== 'never' && (!opens.after || open.includes(opens.after));
}

/** Das Tor, das der Bote dieser Art aufschließt (undefined: keines) */
export const gateOfKey = (key: SpeciesId): GateId | undefined => GATES.find((g) => keyOf(g.id) === key)?.id;

/**
 * Tor der Welt, zu der die Gegend `id` gehört: ihr eigenes (`behind`), bei einer Gegend in einer Gegend (`within`, die
 * Pyramide von innen) das ihrer äußeren Gegend; die Lichtung hat keins
 */
export function gateOfRegion(id: RegionId, regions: readonly Region[] = REGIONS): GateId | undefined {
  const r = regions.find((g) => g.id === id);
  return r?.behind ?? (r?.within ? regions.find((g) => g.id === r.within)?.behind : undefined);
}

/** Die Gegenden, durch die man aus dem Bett der Gegend `id` hinausgeht: sie selbst und die, in der sie liegt (`within`) */
export const realmsOfBed = (id: RegionId): RegionId[] => {
  const within = REGIONS.find((g) => g.id === id)?.within;
  return within ? [id, within] : [id];
};

/** Gegend hinter einem Tor (undefined: dahinter liegt keine, nur die Landschaft seiner Welt) */
export const regionBehind = (gate: GateId): Region | undefined => REGIONS.find((r) => r.behind === gate);

// ---------- Tiere ----------

export type { Gait, Tone } from './mitwachsen-species';
export type Species = SpeciesOf<SpeciesId>;

const DARK = '#3a3a44';
const legs = (front: number, back: number, half: number, size: number, h: number, color = DARK): Part[] => [
  [front, -half, 0, size, size, h, color],
  [front, half - size, 0, size, size, h, color],
  [back, -half, 0, size, size, h, color],
  [back, half - size, 0, size, size, h, color],
];

// Fein (Muster, Zusatzteile): mitwachsen-fine.ts
export const SPECIES: Record<SpeciesId, Species> = fineSpecies({
  hase: {
    id: 'hase',
    name: 'Hase',
    scale: 1.4,
    tone: { notes: [1046.5, 1318.5], wave: 'triangle', len: 0.1, gap: 0.1, gain: 0.16 },
    parts: [
      [-0.22, -0.14, 0, 0.36, 0.28, 0.26, '#cbbfae'],
      [-0.3, -0.06, 0.12, 0.08, 0.12, 0.12, '#f6f3ec'],
      [0.08, -0.12, 0.18, 0.24, 0.24, 0.22, '#cbbfae'],
      [0.31, -0.03, 0.22, 0.02, 0.06, 0.04, '#e7a3b0'],
      [0.1, -0.1, 0.4, 0.07, 0.07, 0.26, '#cbbfae', '#e7a3b0'],
      [0.1, 0.03, 0.4, 0.07, 0.07, 0.26, '#cbbfae', '#e7a3b0'],
      [0.165, -0.09, 0.44, 0.01, 0.05, 0.19, '#e7a3b0'], // Ohren innen
      [0.165, 0.04, 0.44, 0.01, 0.05, 0.19, '#e7a3b0'],
      [0.13, -0.08, 0.04, 0.02, 0.16, 0.14, '#efe6d8'], // helle Brust
      [0.1, -0.1, 0, 0.09, 0.06, 0.07, '#efe6d8'], // Vorderpfoten
      [0.1, 0.04, 0, 0.09, 0.06, 0.07, '#efe6d8'],
      [-0.2, -0.17, 0, 0.18, 0.07, 0.07, '#bdb09e'], // Hinterläufe
      [-0.2, 0.1, 0, 0.18, 0.07, 0.07, '#bdb09e'],
      [0.31, -0.11, 0.23, 0.01, 0.04, 0.03, '#f0b8c2'], // Bäckchen
      [0.31, 0.07, 0.23, 0.01, 0.04, 0.03, '#f0b8c2'],
      ...eyes(0.32, 0.12, 0.3, 0.05, 0.06, 0.03),
    ],
  },
  igel: {
    id: 'igel',
    name: 'Igel',
    scale: 1.4,
    tone: { notes: [261.63], wave: 'sine', len: 0.34, gap: 0, slide: 0.92, gain: 0.22 },
    parts: [
      [-0.2, -0.16, 0, 0.34, 0.32, 0.22, '#6a5038', '#8a6a4a'],
      // Stacheln in versetzten Reihen, außen etwas heller
      ...[-0.17, -0.07, 0.03].flatMap((f, i) =>
        [-0.14, -0.04, 0.06].map((r, j): Part => [
          f + (j % 2) * 0.04,
          r + (i % 2) * 0.03,
          0.22,
          0.06,
          0.06,
          0.05 + ((i + j) % 2) * 0.03,
          (i + j) % 2 ? '#4a3828' : '#5d4632',
        ]),
      ),
      [-0.22, -0.12, 0.05, 0.03, 0.24, 0.14, '#4a3828'], // Stacheln hinten
      [0.14, -0.1, 0.02, 0.12, 0.2, 0.14, '#e8c9a0'],
      [0.26, -0.02, 0.06, 0.03, 0.04, 0.04, '#2a2018'],
      [0.12, -0.13, 0.15, 0.04, 0.04, 0.04, '#6a5038'], // Öhrchen
      [0.12, 0.09, 0.15, 0.04, 0.04, 0.04, '#6a5038'],
      [0.08, -0.15, 0, 0.07, 0.05, 0.03, DARK], // Füße
      [0.08, 0.1, 0, 0.07, 0.05, 0.03, DARK],
      ...eyes(0.26, 0.1, 0.1, 0.04, 0.04, 0.03),
    ],
  },
  schaf: {
    id: 'schaf',
    name: 'Schaf',
    scale: 1.4,
    tone: { notes: [392, 392], wave: 'triangle', len: 0.16, gap: 0.04, slide: 0.94, gain: 0.15 },
    parts: [
      ...legs(0.12, -0.2, 0.12, 0.08, 0.16),
      [-0.28, -0.18, 0.16, 0.5, 0.36, 0.3, '#f3efe6', '#ffffff'],
      // Wolllocken oben und an den Seiten
      ...[-0.24, -0.08, 0.08].flatMap((f) =>
        [-0.15, 0.03].map((r): Part => [f, r, 0.46, 0.13, 0.12, 0.05, '#f7f4ee', '#ffffff']),
      ),
      [-0.2, -0.2, 0.22, 0.14, 0.02, 0.16, '#ece7dc'],
      [0.0, 0.18, 0.24, 0.14, 0.02, 0.14, '#ece7dc'],
      [-0.33, -0.04, 0.3, 0.06, 0.08, 0.08, '#f3efe6'], // Schwänzchen
      [0.2, -0.11, 0.3, 0.2, 0.22, 0.22, DARK],
      [0.22, -0.09, 0.52, 0.13, 0.18, 0.05, '#f7f4ee'], // Wollmütze
      [0.24, -0.18, 0.42, 0.08, 0.07, 0.04, DARK], // Ohren
      [0.24, 0.11, 0.42, 0.08, 0.07, 0.04, DARK],
      ...eyes(0.4, 0.11, 0.4, 0.05, 0.05, 0.03, '#f6f3ec'),
    ],
  },
  kuh: {
    id: 'kuh',
    name: 'Kuh',
    scale: 1.5,
    tone: { notes: [196], wave: 'sawtooth', len: 0.45, gap: 0, slide: 0.85, gain: 0.07 },
    parts: [
      ...legs(0.16, -0.26, 0.15, 0.09, 0.2, '#f3efe6'),
      ...legs(0.155, -0.265, 0.155, 0.1, 0.05), // dunkle Hufe
      [-0.06, -0.08, 0.14, 0.12, 0.16, 0.06, '#e7a3b0'], // Euter
      [-0.36, -0.02, 0.24, 0.04, 0.04, 0.24, '#f3efe6'], // Schwanz mit Quaste
      [-0.37, -0.03, 0.2, 0.06, 0.06, 0.06, '#2a2a30'],
      [-0.32, -0.18, 0.2, 0.6, 0.36, 0.3, '#f3efe6'],
      [-0.2, -0.19, 0.3, 0.16, 0.02, 0.14, '#2a2a30'],
      [0.06, 0.17, 0.26, 0.14, 0.02, 0.16, '#2a2a30'],
      [-0.1, -0.08, 0.5, 0.2, 0.18, 0.01, '#2a2a30'],
      [0.24, -0.13, 0.34, 0.2, 0.26, 0.24, '#f3efe6'],
      [0.44, -0.1, 0.34, 0.06, 0.2, 0.1, '#e7a3b0'],
      [0.5, -0.07, 0.38, 0.01, 0.03, 0.03, '#8a4a4a'], // Nasenlöcher
      [0.5, 0.04, 0.38, 0.01, 0.03, 0.03, '#8a4a4a'],
      [0.3, -0.2, 0.5, 0.06, 0.07, 0.05, '#f3efe6'], // Ohren
      [0.3, 0.13, 0.5, 0.06, 0.07, 0.05, '#f3efe6'],
      [0.28, -0.15, 0.58, 0.05, 0.05, 0.07, '#e8e2c8'],
      [0.28, 0.1, 0.58, 0.05, 0.05, 0.07, '#e8e2c8'],
      ...eyes(0.44, 0.13, 0.48, 0.05, 0.05, 0.05),
    ],
  },
  biene: {
    id: 'biene',
    name: 'Biene',
    scale: 1.4,
    tone: { notes: [880, 783.99, 880], wave: 'square', len: 0.06, gap: 0.02, gain: 0.04 },
    parts: [
      [-0.12, -0.07, 0.34, 0.24, 0.14, 0.14, '#f2c94c'],
      [-0.04, -0.075, 0.34, 0.05, 0.15, 0.15, '#2a2018'],
      [0.05, -0.075, 0.34, 0.05, 0.15, 0.15, '#2a2018'],
      [-0.06, -0.16, 0.48, 0.12, 0.1, 0.02, 'rgba(255,255,255,.85)'],
      [-0.06, 0.06, 0.48, 0.12, 0.1, 0.02, 'rgba(255,255,255,.85)'],
      [0.1, -0.05, 0.48, 0.02, 0.02, 0.1, '#2a2018'], // Fühler
      [0.1, 0.03, 0.48, 0.02, 0.02, 0.1, '#2a2018'],
      [0.1, -0.06, 0.58, 0.04, 0.04, 0.03, '#2a2018'],
      [0.1, 0.02, 0.58, 0.04, 0.04, 0.03, '#2a2018'],
      [-0.15, -0.015, 0.395, 0.03, 0.03, 0.03, '#2a2018'], // Stachel
      ...eyes(0.12, 0.07, 0.42, 0.03, 0.04, 0.02),
    ],
  },
  ente: {
    id: 'ente',
    name: 'Ente',
    scale: 1.4,
    tone: { notes: [440, 440], wave: 'square', len: 0.1, gap: 0.05, slide: 0.7, gain: 0.06 },
    parts: [
      [-0.16, -0.12, 0, 0.3, 0.24, 0.2, '#f2d14b'],
      [-0.22, -0.06, 0.1, 0.06, 0.12, 0.08, '#f2d14b'],
      [0.04, -0.09, 0.18, 0.16, 0.18, 0.18, '#f2d14b'],
      [0.2, -0.05, 0.22, 0.08, 0.1, 0.04, '#f08a3c'],
      [0.2, -0.045, 0.2, 0.07, 0.09, 0.02, '#d9702a'], // Unterschnabel
      [-0.12, -0.13, 0.06, 0.2, 0.02, 0.1, '#e3bd35'], // Flügel
      [-0.12, 0.11, 0.06, 0.2, 0.02, 0.1, '#e3bd35'],
      [-0.25, -0.04, 0.18, 0.04, 0.08, 0.06, '#e3bd35'], // Schwanzfeder
      [0.1, -0.1, 0, 0.09, 0.07, 0.02, '#f08a3c'], // Füße
      [0.1, 0.03, 0, 0.09, 0.07, 0.02, '#f08a3c'],
      ...eyes(0.2, 0.09, 0.28, 0.04, 0.05, 0.02),
    ],
  },
  frosch: {
    id: 'frosch',
    name: 'Frosch',
    scale: 1.4,
    tone: { notes: [293.66, 220], wave: 'triangle', len: 0.12, gap: 0.03, gain: 0.18 },
    parts: [
      [-0.2, -0.18, 0, 0.4, 0.36, 0.2, '#5fa64a', '#6dbd57'],
      [0.08, -0.16, 0.2, 0.1, 0.1, 0.1, '#f2d14b'],
      [0.08, 0.06, 0.2, 0.1, 0.1, 0.1, '#f2d14b'],
      [0.12, -0.13, 0.24, 0.07, 0.04, 0.04, '#1d2233', null, 'f'],
      [0.12, 0.09, 0.24, 0.07, 0.04, 0.04, '#1d2233', null, 'f'],
      [0.185, -0.12, 0.27, 0.015, 0.02, 0.015, '#ffffff', null, 'f'], // Glanz
      [0.185, 0.1, 0.27, 0.015, 0.02, 0.015, '#ffffff', null, 'f'],
      [-0.26, -0.22, 0, 0.16, 0.08, 0.08, '#4f8f3c'], // Hinterbeine
      [-0.26, 0.14, 0, 0.16, 0.08, 0.08, '#4f8f3c'],
      [0.12, -0.21, 0, 0.07, 0.05, 0.06, '#4f8f3c'], // Vorderbeine
      [0.12, 0.16, 0, 0.07, 0.05, 0.06, '#4f8f3c'],
      [0.2, -0.12, 0.02, 0.01, 0.24, 0.08, '#cfe6a8'], // heller Bauch
      [0.205, -0.1, 0.11, 0.005, 0.2, 0.012, '#2f5a28'], // Mund
      [-0.1, -0.1, 0.2, 0.07, 0.07, 0.006, '#4f8f3c'], // Flecken
      [-0.02, 0.05, 0.2, 0.06, 0.06, 0.006, '#4f8f3c'],
    ],
  },
  schildkroete: {
    id: 'schildkroete',
    name: 'Schildkröte',
    scale: 1.4,
    tone: { notes: [329.63], wave: 'sine', len: 0.4, gap: 0, slide: 1.12, gain: 0.2 },
    parts: [
      ...legs(0.08, -0.16, 0.16, 0.08, 0.08, '#8fbf6a'),
      [-0.2, -0.17, 0.06, 0.38, 0.34, 0.16, '#4f8a3a', '#6aa64f'],
      [-0.21, -0.18, 0.06, 0.4, 0.36, 0.03, '#8a7a45'], // Panzerrand
      [-0.1, -0.1, 0.22, 0.2, 0.2, 0.04, '#3f7a2e'],
      ...[-0.17, 0.07].flatMap((f) =>
        [-0.15, 0.07].map((r): Part => [f, r, 0.2, 0.08, 0.08, 0.035, '#3f7a2e', '#4f8a3a']),
      ), // Panzerplatten
      [-0.25, -0.02, 0.08, 0.06, 0.04, 0.04, '#8fbf6a'], // Schwänzchen
      [0.18, -0.07, 0.08, 0.14, 0.14, 0.12, '#8fbf6a'],
      ...eyes(0.32, 0.07, 0.14, 0.03, 0.04, 0.02),
    ],
  },
  fuchs: {
    id: 'fuchs',
    name: 'Fuchs',
    scale: 1.3,
    tone: { notes: [392], wave: 'triangle', len: 0.32, gap: 0, slide: 1.33, gain: 0.18 },
    parts: [
      ...legs(0.1, -0.18, 0.1, 0.06, 0.12),
      [-0.22, -0.12, 0.12, 0.42, 0.24, 0.2, '#e0782e'],
      [-0.42, -0.06, 0.16, 0.2, 0.12, 0.12, '#e0782e'],
      [-0.48, -0.06, 0.16, 0.06, 0.12, 0.12, '#f6f3ec'],
      [0.14, -0.12, 0.22, 0.2, 0.24, 0.2, '#e0782e'],
      [0.34, -0.06, 0.22, 0.1, 0.12, 0.08, '#f6f3ec'],
      [0.2, -0.08, 0.13, 0.02, 0.16, 0.12, '#f6f3ec'], // weiße Brust
      [-0.46, -0.08, 0.14, 0.12, 0.16, 0.16, '#e0782e'], // buschiger Schwanz
      [0.44, -0.02, 0.26, 0.02, 0.04, 0.04, '#3a2a22'],
      [0.18, -0.11, 0.42, 0.06, 0.07, 0.09, '#e0782e', '#3a2a22'],
      [0.18, 0.04, 0.42, 0.06, 0.07, 0.09, '#e0782e', '#3a2a22'],
      ...eyes(0.34, 0.12, 0.33, 0.05, 0.05, 0.04),
    ],
  },
  baer: {
    id: 'baer',
    name: 'Bär',
    scale: 1.35,
    // tiefes, freundliches Brummen
    tone: { notes: [130.81, 146.83], wave: 'triangle', len: 0.32, gap: 0.04, slide: 0.92, gain: 0.22 },
    parts: [
      ...legs(0.13, -0.27, 0.17, 0.13, 0.18, '#6e4527'), // dicke Tatzen
      [-0.31, -0.2, 0.16, 0.56, 0.4, 0.34, '#8a5a34', '#9a6a40'], // runder Körper
      [-0.16, -0.14, 0.14, 0.3, 0.28, 0.04, '#a77a4c'], // heller Bauch
      [-0.35, -0.04, 0.36, 0.05, 0.08, 0.07, '#8a5a34'], // Stummelschwanz
      [0.2, -0.15, 0.3, 0.24, 0.3, 0.26, '#8a5a34', '#9a6a40'], // Kopf
      [0.44, -0.08, 0.32, 0.08, 0.16, 0.11, '#c49a6c'], // helle Schnauze
      [0.52, -0.04, 0.39, 0.02, 0.08, 0.05, '#2a2020'], // Nase
      [0.26, -0.19, 0.56, 0.08, 0.1, 0.08, '#8a5a34'], // runde Ohren
      [0.26, 0.09, 0.56, 0.08, 0.1, 0.08, '#8a5a34'],
      [0.33, -0.17, 0.58, 0.01, 0.06, 0.05, '#c49a6c'], // innen hell
      [0.33, 0.11, 0.58, 0.01, 0.06, 0.05, '#c49a6c'],
      ...eyes(0.44, 0.15, 0.47, 0.05, 0.05, 0.06),
    ],
  },
  ziege: {
    id: 'ziege',
    name: 'Zicklein',
    scale: 1.15,
    // helles, wackliges Mäh (anders als das tiefe Mäh des Schafs)
    tone: { notes: [659.25, 587.33, 659.25], wave: 'triangle', len: 0.09, gap: 0.01, slide: 0.97, gain: 0.13 },
    parts: [
      ...legs(0.12, -0.19, 0.1, 0.06, 0.22, '#eadfcd'),
      ...legs(0.115, -0.195, 0.105, 0.07, 0.04), // dunkle Hufe
      [-0.25, -0.11, 0.22, 0.45, 0.22, 0.2, '#eadfcd', '#f4ecdf'], // Körper
      [-0.12, -0.115, 0.28, 0.16, 0.01, 0.1, '#a8743f'], // braune Flecken
      [0.04, 0.105, 0.26, 0.12, 0.01, 0.12, '#a8743f'],
      [-0.29, -0.03, 0.38, 0.05, 0.06, 0.09, '#eadfcd'], // Schwänzchen nach oben
      [0.12, -0.07, 0.34, 0.1, 0.14, 0.12, '#eadfcd'], // Hals
      [0.16, -0.085, 0.42, 0.18, 0.17, 0.16, '#eadfcd', '#f4ecdf'], // Kopf
      [0.34, -0.06, 0.42, 0.07, 0.12, 0.09, '#d9cbb4'], // Schnauze
      [0.4, -0.02, 0.47, 0.01, 0.04, 0.03, '#5a4636'], // Nase
      [0.32, -0.02, 0.33, 0.03, 0.04, 0.09, '#d9cbb4'], // Ziegenbart
      [0.22, -0.15, 0.5, 0.07, 0.06, 0.04, '#eadfcd'], // Ohren zur Seite
      [0.22, 0.085, 0.5, 0.07, 0.06, 0.04, '#eadfcd'],
      // Hörner: gut zu sehen, erst nach oben, dann nach hinten gebogen
      [0.21, -0.08, 0.57, 0.06, 0.05, 0.12, '#5e4e3e', '#7a6a58'],
      [0.15, -0.08, 0.67, 0.08, 0.05, 0.06, '#5e4e3e', '#7a6a58'],
      [0.1, -0.08, 0.63, 0.05, 0.05, 0.05, '#5e4e3e', '#7a6a58'],
      [0.21, 0.03, 0.57, 0.06, 0.05, 0.12, '#5e4e3e', '#7a6a58'],
      [0.15, 0.03, 0.67, 0.08, 0.05, 0.06, '#5e4e3e', '#7a6a58'],
      [0.1, 0.03, 0.63, 0.05, 0.05, 0.05, '#5e4e3e', '#7a6a58'],
      ...eyes(0.34, 0.085, 0.49, 0.04, 0.04, 0.03),
    ],
  },
  eichhoernchen: {
    id: 'eichhoernchen',
    name: 'Eichhörnchen',
    scale: 1.4,
    tone: { notes: [783.99, 880, 783.99, 880], wave: 'sine', len: 0.06, gap: 0.01, gain: 0.13 },
    parts: [
      [-0.3, -0.1, 0, 0.14, 0.2, 0.3, '#b4551f'],
      [-0.36, -0.11, 0.28, 0.2, 0.22, 0.26, '#c45f28'],
      [-0.12, -0.1, 0, 0.28, 0.2, 0.26, '#c45f28'],
      [0.15, -0.07, 0.02, 0.02, 0.14, 0.18, '#f0d9b5'],
      [0.08, -0.1, 0.2, 0.2, 0.2, 0.2, '#c45f28'],
      [0.1, -0.09, 0.4, 0.05, 0.05, 0.09, '#b4551f'],
      [0.1, 0.04, 0.4, 0.05, 0.05, 0.09, '#b4551f'],
      [0.11, -0.085, 0.49, 0.03, 0.03, 0.04, '#7a3412'], // Pinselohren
      [0.11, 0.055, 0.49, 0.03, 0.03, 0.04, '#7a3412'],
      [-0.4, -0.12, 0.5, 0.16, 0.24, 0.1, '#b4551f'], // Schwanz rollt sich ein
      [-0.32, -0.11, 0.06, 0.06, 0.22, 0.2, '#d9824a'],
      [0.2, -0.04, 0.08, 0.07, 0.08, 0.07, '#8a5a30'], // Nuss in den Pfoten
      [0.21, -0.03, 0.15, 0.05, 0.06, 0.02, '#5d3e21'],
      ...eyes(0.28, 0.1, 0.3, 0.05, 0.05, 0.02),
    ],
  },
  ...ICE_SPECIES,
  ...WOLKEN_BEINGS,
  ...CAVE_BEINGS,
  ...LAVA_BEINGS,
  ...WALD_BEINGS,
  ...SAND_BEINGS,
  ...WASSER_BEINGS,
  ...PILZE_BEINGS,
});

/** Arten, die frei in der endlosen Landschaft unterwegs sind */
export const WILD_SPECIES: readonly SpeciesId[] = ['hase', 'igel', 'schaf', 'fuchs', 'eichhoernchen', 'ente'];

// ---------- Figur ----------

export type Look = { skin: string; hair: string; shirt: string; sleeve: string; pants: string };
export const LOOK: Look = { skin: '#e9b48e', hair: '#c9a35b', shirt: '#3f7fd0', sleeve: '#3570b8', pants: '#2d3448' };

/** Die Figur, fein (`fineFigure`: Sohlen, Nase, Strähnen, Bündchen, Muster); die ersten `FIGURE_LEGS` Teile sind Beine */
export const figureParts = (l: Look): Part[] =>
  fineFigure(l, [
    [-0.06, -0.2, 0.06, 0.12, 0.17, 0.28, l.pants],
    [-0.06, 0.03, 0.06, 0.12, 0.17, 0.28, l.pants],
    [-0.07, -0.21, 0, 0.17, 0.19, 0.07, '#6b4a36', '#7d5a44'], // Schuhe
    [-0.07, 0.02, 0, 0.17, 0.19, 0.07, '#6b4a36', '#7d5a44'],
    [-0.12, -0.22, 0.34, 0.24, 0.44, 0.4, l.shirt],
    [-0.125, -0.225, 0.34, 0.25, 0.45, 0.05, '#2a2f3d'], // Gürtel
    [0.115, -0.08, 0.66, 0.012, 0.16, 0.06, '#f6f3ec'], // Kragen
    [-0.06, -0.3, 0.42, 0.12, 0.08, 0.3, l.sleeve],
    [-0.06, 0.22, 0.42, 0.12, 0.08, 0.3, l.sleeve],
    [-0.05, -0.305, 0.34, 0.1, 0.09, 0.08, l.skin], // Hände
    [-0.05, 0.215, 0.34, 0.1, 0.09, 0.08, l.skin],
    [-0.22, -0.23, 0.74, 0.46, 0.46, 0.4, l.skin],
    [-0.05, -0.255, 0.84, 0.07, 0.03, 0.09, l.skin], // Ohren
    [-0.05, 0.225, 0.84, 0.07, 0.03, 0.09, l.skin],
    [-0.23, -0.24, 1.04, 0.48, 0.48, 0.14, l.hair],
    [-0.25, -0.24, 0.84, 0.08, 0.48, 0.3, l.hair],
    [0.2, -0.24, 0.99, 0.05, 0.48, 0.07, l.hair], // Stirnfransen
    [-0.2, -0.245, 0.92, 0.18, 0.02, 0.14, l.hair], // Haare an den Seiten
    [-0.2, 0.225, 0.92, 0.18, 0.02, 0.14, l.hair],
    [0.24, -0.04, 0.79, 0.012, 0.08, 0.02, '#a0524a'], // Mund
    [0.24, -0.19, 0.82, 0.012, 0.05, 0.03, '#f0a090'], // Bäckchen
    [0.24, 0.14, 0.82, 0.012, 0.05, 0.03, '#f0a090'],
    ...eyes(0.24, 0.23, 0.88, 0.07, 0.1, 0.06),
  ]);

/** Korb mit Beeren auf dem Rücken der Figur (nach dem Pflücken, bis zum Futtertrog) */
export const BASKET_PARTS: Part[] = dress(
  [
    [-0.33, -0.17, 0.38, 0.21, 0.34, 0.3, '#b0803c', '#c9984e'], // Korb aus Weide
    [-0.335, -0.175, 0.47, 0.22, 0.35, 0.03, '#8a5f2a'], // Flechtband
    [-0.335, -0.175, 0.6, 0.22, 0.35, 0.03, '#8a5f2a'],
    [-0.12, -0.15, 0.7, 0.25, 0.04, 0.03, '#8a5f2a'], // Riemen über den Schultern
    [-0.12, 0.11, 0.7, 0.25, 0.04, 0.03, '#8a5f2a'],
    [-0.3, -0.13, 0.68, 0.16, 0.26, 0.06, '#c8323a', '#ef5b5b'], // Beeren obenauf
    [-0.27, -0.1, 0.74, 0.07, 0.07, 0.05, '#c8323a', '#ef5b5b'],
    [-0.23, 0.02, 0.74, 0.07, 0.07, 0.05, '#c8323a', '#ef5b5b'],
    [-0.2, -0.05, 0.74, 0.05, 0.06, 0.04, '#3f9a3c', '#5ab651'], // Blatt
  ],
  CARRY_DRESS,
);

/**
 * Korb mit Kürbissen auf dem Rücken der Figur in der Lava-Welt (#96, Aufgabe 2: aus dem Kürbisbeet bis zur Futterkrippe;
 * derselbe Korb wie bei den Beeren, kein neues Tragen): zwei runde orange Kürbisse mit grünem Stiel, nie Rot
 */
export const PUMPKIN_BASKET_PARTS: Part[] = dress(
  [
    [-0.33, -0.17, 0.38, 0.21, 0.34, 0.3, '#b0803c', '#c9984e'], // Korb aus Weide
    [-0.335, -0.175, 0.47, 0.22, 0.35, 0.03, '#8a5f2a'], // Flechtband
    [-0.335, -0.175, 0.6, 0.22, 0.35, 0.03, '#8a5f2a'],
    [-0.12, -0.15, 0.7, 0.25, 0.04, 0.03, '#8a5f2a'], // Riemen über den Schultern
    [-0.12, 0.11, 0.7, 0.25, 0.04, 0.03, '#8a5f2a'],
    [-0.31, -0.15, 0.68, 0.15, 0.14, 0.11, '#e9822a', '#f7a144'], // zwei Kürbisse
    [-0.29, 0.0, 0.68, 0.13, 0.12, 0.09, '#e9822a', '#f7a144'],
    [-0.25, -0.09, 0.79, 0.03, 0.03, 0.04, '#4f7a2e'], // Stiele
    [-0.24, 0.05, 0.77, 0.03, 0.03, 0.04, '#4f7a2e'],
  ],
  CARRY_DRESS,
);

/**
 * Funken beim Pflücken eines Kürbisses und beim Füllen der Futterkrippe aus Basalt in der Lava-Welt (statt der roten
 * Beeren): Kürbis-Orange und Stiel-Grün wie `PUMPKIN_BASKET_PARTS`, nie Rot
 */
export const PUMPKIN_SPARKS = ['#e9822a', '#f7a144', '#4f7a2e'] as const;

/** Eimer mit Wasser in der rechten Hand (nach dem Schöpfen am Wasser, bis zum Wassertrog) */
export const BUCKET_PARTS: Part[] = dress(
  [
    [-0.11, 0.27, 0.06, 0.22, 0.2, 0.22, '#98a3ae', '#3f8fd8'], // Eimer aus Blech, oben Wasser
    [-0.115, 0.265, 0.25, 0.015, 0.21, 0.04, '#76818c'], // Rand ringsum, das Wasser bleibt zu sehen
    [0.1, 0.265, 0.25, 0.015, 0.21, 0.04, '#76818c'],
    [-0.1, 0.265, 0.25, 0.2, 0.015, 0.04, '#76818c'],
    [-0.1, 0.46, 0.25, 0.2, 0.015, 0.04, '#76818c'],
    [-0.01, 0.36, 0.29, 0.02, 0.02, 0.08, '#5d6873'], // Henkel bis zur Hand
  ],
  CARRY_DRESS,
);

/**
 * Großes, aufgeschlagenes Buch auf dem Schoß, wenn niemand spielt: Die weißen Seiten mit Zeilen zeigen nach oben,
 * so erkennt man es auch von schräg oben. `turning`: Eine Seite steht gerade hoch (umblättern).
 */
export const BOOK_PARTS = (l: Look, turning = false): Part[] =>
  fineBook(l, [
    [-0.02, -0.31, 0.4, 0.16, 0.08, 0.08, l.sleeve], // Unterarme nach vorn
    [-0.02, 0.23, 0.4, 0.16, 0.08, 0.08, l.sleeve],
    [0.12, -0.33, 0.4, 0.09, 0.07, 0.07, l.skin], // Hände halten das Buch
    [0.12, 0.26, 0.4, 0.09, 0.07, 0.07, l.skin],
    [0.1, -0.29, 0.38, 0.34, 0.58, 0.04, '#c0453a', '#c0453a'], // roter Einband, ragt am Rand hervor
    [0.12, -0.27, 0.42, 0.3, 0.255, 0.04, '#e9e4d8', '#ffffff'], // linke Seite
    [0.12, 0.015, 0.42, 0.3, 0.255, 0.04, '#e9e4d8', '#ffffff'], // rechte Seite
    [0.12, -0.015, 0.42, 0.3, 0.03, 0.03, '#8a3a30'], // Buchrücken in der Mitte
    // Zeilen auf beiden Seiten, rechts ein kleines Bild
    ...[0.16, 0.22, 0.28, 0.34].flatMap((f): Part[] => [
      [f, -0.24, 0.461, 0.025, 0.2, 0.004, '#9aa0aa'],
      ...(f < 0.27 ? [[f, 0.045, 0.461, 0.025, 0.2, 0.004, '#9aa0aa'] as Part] : []),
    ]),
    [0.27, 0.06, 0.461, 0.1, 0.16, 0.004, '#6dbd47'],
    ...(turning ? [[0.14, -0.01, 0.46, 0.26, 0.02, 0.22, '#f6f3ec', '#ffffff'] as Part] : []), // Seite beim Umblättern
  ]);

/**
 * Hände wärmen am Rand der Lava (Lava-Welt, #96): Unterarme nach vorn, die offenen Hände hin zur Glut wie an einen
 * warmen Ofen
 */
export const WARM_PARTS = (l: Look): Part[] => [
  [0.04, -0.3, 0.5, 0.22, 0.08, 0.08, l.sleeve], // Unterarme nach vorn
  [0.04, 0.22, 0.5, 0.22, 0.08, 0.08, l.sleeve],
  [0.26, -0.31, 0.47, 0.05, 0.1, 0.13, l.skin], // offene Hände
  [0.26, 0.21, 0.47, 0.05, 0.1, 0.13, l.skin],
];

/**
 * Hängt der Teil an der Seite der Figur (`figureParts`): Ärmel, Bündchen oder Hand eines Arms, der herunterhängt; ohne
 * Beine, Rumpf und Kopf
 */
export const hangingArm = (p: Part): boolean =>
  p[0] < 0 && p[0] >= -0.07 && p[2] >= 0.34 && p[2] <= 0.42 && Math.abs(p[1]) > 0.2 && p[4] <= 0.09;
/**
 * Die Figur beim Hände-Wärmen: Die hängenden Arme fallen weg, oben bleiben kurze Oberarme an der Schulter, daran die
 * Unterarme nach vorn mit den offenen Händen (`WARM_PARTS`); so hat sie zwei Hände, nicht vier
 */
export const warmFigure = (l: Look): Part[] => [
  ...figureParts(l).flatMap((p): Part[] => {
    if (!hangingArm(p)) return [p];
    if (p[6] !== l.sleeve) return []; // Hand und Bündchen unten weg
    const [f, r, , w, d, , ...rest] = p;
    return [[f, r, 0.52, w, d, 0.2, ...rest] as Part]; // Oberarm bis zur Schulter
  }),
  ...WARM_PARTS(l),
];

/** Geschlossene Augen beim Einnicken: Haut über den Augen, darauf ein dunkler Strich */
export const SLEEPY_EYES = (l: Look): Part[] => [
  [0.222, -0.135, 0.875, 0.045, 0.08, 0.11, l.skin, null, 'f'],
  [0.222, 0.055, 0.875, 0.045, 0.08, 0.11, l.skin, null, 'f'],
  [0.267, -0.13, 0.9, 0.005, 0.07, 0.016, '#1d2233', null, 'f'],
  [0.267, 0.06, 0.9, 0.005, 0.07, 0.016, '#1d2233', null, 'f'],
];

// ---------- Farben der Spielwelt (Spielgrafik wie die Texturen, nicht Oberfläche) ----------

/** Farben je Welt: Seite und Oberseite der Themen-Blöcke, Leuchten (Lava), Farbe des Portals */
export const THEME_COLORS: Record<GateTheme, { side: string; top: string; glow?: string; portal: string }> = {
  eis: { side: '#9fd6ef', top: '#e6f7ff', portal: '#9fe3ff' },
  sand: { side: '#d9bf7f', top: '#ecd9a2', portal: '#ffd98a' },
  wasser: { side: '#3f8fd8', top: '#8cc6f0', portal: '#4fb3ff' },
  // Lava: Türme und Bogen in 2D in Bernstein (Nachtrag zu #96); die Lava der Torhäuser leuchtet seit #137 Aufgabe 3 in
  // Orangerot wie die Block-Lava in Feuerfarben, das Portal bleibt Orange
  lava: { side: '#cf8a34', top: '#ffb347', glow: '#ff7a34', portal: '#ff7a1a' },
  hoehle: { side: '#3c3f47', top: '#55596a', portal: '#a07cff' },
  wald: { side: '#5d3e21', top: '#3f9a3c', portal: '#7fdc6a' },
  wolken: { side: '#e9f1fb', top: '#ffffff', portal: '#ffe27a' },
  pilze: { side: '#c8323a', top: '#f3efe6', portal: '#e08cff' },
};

/** Licht auf dem Weg zu einem Tor: Farbe der Sonne und Helligkeit (1 = wie immer) */
export const MOOD_LIGHT: Partial<Record<GateTheme, { color: string; bright: number }>> = {
  eis: { color: '#dcecff', bright: 1.05 },
  sand: { color: '#fff1c4', bright: 1.12 },
  lava: { color: '#ffcf9e', bright: 1.0 },
  hoehle: { color: '#d6dbe6', bright: 0.78 },
  wald: { color: '#ffe0b2', bright: 0.95 },
  pilze: { color: '#eadbff', bright: 0.92 },
};
/** Licht der Wolkenwelt: hell und pastell (abends färbt der goldene Abend es rosa-gold); nur mit `WOLKEN_LIVE` */
const WOLKEN_LIGHT = { color: '#fff1f6', bright: 1.08 };
/**
 * Licht auf dem Weg zu einem Tor (`MOOD_LIGHT`); Richtung Wolkentor erst mit ihrem Schalter (`wolkenOn`), sonst
 * bleibt die Lichtung, wie sie war
 */
export const moodLight = (id: GateTheme) =>
  id === 'wolken' ? (wolkenOn() ? WOLKEN_LIGHT : undefined) : MOOD_LIGHT[id];

/**
 * Aktionsgold (wie `--gold` der Seite): die einzige Farbe für „hier kannst du etwas tun“ (Sattel von Glitzi, Glutstein
 * der Lava-Welt); eine Quelle, damit es überall gleich bleibt
 */
export const ACTION_GOLD = '#ffd45a';

export const GAME_COLORS = {
  heart: '#e0577a',
  note: '#ffffff',
  water: '#5aa6e8',
  waterLight: '#8cc6f0',
  night: 'rgba(14, 18, 44, 0.62)',
  evening: [255, 140, 60] as const, // goldener Abend, wenn die Figur müde wird (RGB)
  star: '#fff7d6',
  fence: '#a0703f',
  fenceDark: '#7a5432',
  board: '#c0915b',
  ink: '#1d2838',
  flowers: ['#e77fb3', '#f2d14b', '#f39a3d', '#ffffff', '#b48cf0', '#5aa6e8'],
  bed: { frame: '#a0703f', pillow: '#e8e2d6', blanket: '#5aa6e8' },
  arrow: '#ffffff',
  slotHome: '#e3ecd2', // zu Hause im Garten (Fläche „Gras“)
  slotMet: '#f3ead6', // getroffen (Fläche „Holz“)
  slotEmpty: 'rgba(255, 255, 255, 0.45)', // noch nicht getroffen
  silhouette: '#4b5563',
  lost: '#1d2838', // Fragezeichen über verlorenen Tieren
  ledge: 'rgba(29, 40, 56, 0.45)', // Kante, wo es eine Stufe hinuntergeht
  shade: 'rgba(0, 0, 0, 0.16)', // Schatten am Fuß einer höheren Stufe
  highlight: 'rgba(255, 255, 255, 0.35)', // Licht auf der Vorderkante
} as const;

/** Was die Figur sagt, wenn sie müde wird (Eltern lesen vor; die Bilder in der Sprechblase versteht das Kind selbst) */
export const TIRED_TALK = {
  yawn: 'Uaah … ich werde langsam müde.',
  bed: 'Ich bin müde. Bringst du mich ins Bett?',
} as const;
