// Die Hutrutsche im Bild und im Ton (#298 PZ8, mitwachsen-hutrutsche.ts), gleich für 2D und 3D – rein, ohne DOM und
// Three.js. Je Feld ihrer Bahn ein Ding (`hutrutscheDeco`, am Haken `decos`): auf dem Startplatz (einem Feld des Huts des
// Weltenpilzes, das sonst der Weltenpilz zeichnet) ein kleines Moospolster, auf dem das Blatt liegt (`startBoxes`); auf
// den Feldern danach die Rinne als feines Modell genau längs ihres Bogens (glatte Bänder wie die Rinne der Muschelrutsche,
// `bandSheets`, jede Ecke auf der Höhe, die auch die Fahrt liest): ein breiter Boden aus orangen Platten, im Wechsel
// heller, mit schmalen Fugen (keine Mittellinie, keine Sprossen), zwei dunklere Ränder. Über der Rampe ist sie eine Brücke
// (darunter Luft, die Figur geht durch), danach liegt sie auf einem Rücken aus dunklem Moos bis auf das Feld; Rinne und
// Rücken scheinen vor Figur und Tieren durch (`see`) wie Hüte und Stiele der Pilze. Das
// Moospolster unten (`moospolster`) ist weich und hell, ein flaches Kissen mit gewölbten Bäuschen (je Feld eins bis drei,
// verschieden groß und gestreut), zum Moos ringsum ein niedriger Rand. Jedes Feld zeichnet nur sein Stück. Das Blatt (Modell in
// src/data/games/worlds/pilze/mitwachsen-hutrutsche-model.ts) liegt oben (bis zur ersten Fahrt mit goldenem Rand) oder
// gleitet mit dem Kind und Glitzi vorn die Rinne hinab (`blattBodies`): Fortschritt nach der glatten Uhr (`ridePos`),
// Höhe aus derselben Kurve wie die Rinne, bei reduzierter Bewegung in festen Bildern (alle `JUMP` Felder). Ton: ein
// einziger, das weiche „pluff“ ins Moos am Ende jeder Fahrt (Konzept: „unten ein weiches pluff ins Moos“: ein kurzes,
// dumpfes Rauschen und ein tiefes G3, das sinkt, danach leise D4 und G4); dabei stieben einmal Moosflocken auf. Alles
// andere ist stumm (Einsteigen, Losrutschen, Aussteigen, Anstoßen mit Hüpfer und Herz, Gehen über das Moospolster).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Hutrutsche)

import { PILZE, PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { BLATT_SPARE, blattParts } from '../../../../data/games/worlds/pilze/mitwachsen-hutrutsche-model';
import type { Fine } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { RideEvent } from '../../mitwachsen-pack-types';
import { padBoxes, slideBoat, slideTrough } from '../../mitwachsen-ride-slide-look';
import type { RideAt, RideBody, RideFx } from '../../mitwachsen-ride-view';
import { sortBoxes } from '../../mitwachsen-row';
import type { State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { BED } from './mitwachsen-hutrutsche-place';
import { HUTRUTSCHE, HUT_RUN, HUT_SPEC } from './mitwachsen-hutrutsche';

const C = PILZE_COLORS.rutsche;
/** Kennung des Körpers mit dem Blatt (`ride:` trifft das Antippen) */
export const BLATT_ID = `ride:${HUTRUTSCHE}`;
/** Bei reduzierter Bewegung springt das Blatt alle so viele Felder weiter */
export const JUMP = 2;
/** Maße der Rinne quer zu ihrem Bogen: halbe Breite des Bodens (breit, Konzept), Breite und Höhe der Ränder */
export const TROUGH = { half: 0.36, lip: 0.08, lipH: 0.1 } as const;
/** Platten längs des Bogens: so lang, dazwischen eine so breite Fuge */
export const PLATE = { length: 0.9, gap: 0.04 } as const;

/** Glatte Flächen ohne Muster */
const PLAIN: Fine = {};
/** Moos des Rückens und des Polsters */
const MOSS: Fine = { plain: true };
/**
 * Rücken aus Moos unter der Rinne: so weit tritt er je Seite hinter den Boden der Rinne in seinem Feld zurück, bis zu so
 * viel mehr, wo sie schräg läuft (45°), und so schmal (halbe Breite) wird er höchstens
 */
export const RIDGE = { inset: 0.04, slant: 0.24, min: 0.16 } as const;

/**
 * Die Rinne je Feld der Bahn zwischen Startplatz und Moospolster (als "x,y"), auf dem gemeinsamen Bild der Rutschen
 * (`slideTrough`, wie die Muschelrutsche): glatte Bänder genau längs des Bogens, jede Ecke auf der Höhe der Kurve an
 * ihrer Stelle (`HUT_RUN.zAt`): orange Platten im Wechsel heller, `BED` dick, mit Fugen; die Ränder etwas höher; auf den
 * festen Feldern darunter der Rücken aus Moos vom Feld bis knapp unter den tiefsten Punkt des Bodens über dem Feld, über
 * der Rampe nichts (eine Brücke, das Feld ist nicht fest). Rinne und Rücken scheinen überall vor Figur und Tieren durch
 * wie Hüte und Stiele der Pilze (`see`): So sieht man die Figur unter der Brücke auch in 3D, wo die Rinne des nächsten
 * Felds (fest, schon auf dem Rücken) vor ihr liegt. Je Welt einmal; leer ohne Rutsche
 */
export const troughOf = slideTrough(HUT_RUN, {
  trough: TROUGH,
  plate: PLATE,
  bed: BED,
  ledge: RIDGE,
  colors: { plate: C.rinne, plateLight: C.rinneHell, lip: C.rand, ledge: C.ruecken },
  fine: { trough: PLAIN, ledge: MOSS },
  see: () => true,
});

/**
 * Das kleine Moospolster des Startplatzes oben auf dem Hut (`PILZE.rutsche.seat` hoch, darauf liegt das Blatt): ein
 * weiches Kissen über fast das ganze Feld, oben ein hellerer Bausch. Nur auf dem Startplatz (dem ersten Feld der Bahn)
 */
export function startBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const start = HUT_RUN.cells(world)[0];
  if (!start || start[0] !== x || start[1] !== y || HUT_RUN.cells(world).length < 3) return [];
  const { seat } = PILZE.rutsche;
  return [
    [x + 0.06, y + 0.06, c.h, 0.88, 0.88, seat - 0.06, C.polster[0], C.polster[1], undefined, MOSS],
    [x + 0.16, y + 0.16, c.h + seat - 0.06, 0.68, 0.68, 0.06, C.bausch[0], C.bausch[1], undefined, MOSS],
  ];
}

/** Saum des Moospolsters zu Nachbarn, die kein Moospolster sind; Höhe eines Bauschs, Breite (Anteil) und Höhe der Kuppe */
const POLSTER_RIM = 0.14;
const BAUSCH_H = 0.04;
const KUPPE = 0.55;
const KUPPE_H = 0.05;
/** Nachbarn in der Reihenfolge Norden, Osten, Süden, Westen */
const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

/**
 * Das Moospolster unten: ein flaches, helles Kissen (`PILZE.rutsche.cushion` hoch), das zu jedem Nachbarn, der kein
 * Moospolster ist, einen niedrigeren Saum hat (es endet weich, ohne Kante; der gemeinsame Landeplatz der Rutschen wie das
 * Planschbecken, `padBoxes`), darauf je Feld eins bis drei gewölbte Bäusche (`baeuscheOf`)
 */
export function polsterBoxes(world: World, c: Cell, x: number, y: number): Box[] {
  const { cushion } = PILZE.rutsche;
  const out = padBoxes(world, c, x, y, {
    h: cushion,
    rim: POLSTER_RIM,
    rimH: cushion * 0.5,
    top: C.polster,
    edge: C.polster,
    fine: MOSS,
  });
  const [ks, kt] = C.kissen;
  const [us, ut] = C.kuppe;
  // zu jedem Nachbarn, der auch Moospolster ist, dürfen die Bäusche bis an den Rand des Felds (dort gehen sie in die des
  // Nachbarn über, das Raster der Felder verschwindet); sonst bleiben sie hinter dem Saum
  const [n, e, s, w] = SIDES.map(([dx, dy]) => (world.cell(x + dx, y + dy).deco === c.deco ? 0 : POLSTER_RIM)) as [
    number,
    number,
    number,
    number,
  ];
  const clip = (u: number, v: number, d: number) => {
    const x0 = Math.max(w, u - d / 2);
    const y0 = Math.max(n, v - d / 2);
    return [x + x0, y + y0, Math.min(1 - e, u + d / 2) - x0, Math.min(1 - s, v + d / 2) - y0] as const;
  };
  for (const [u, v, d] of baeuscheOf(x, y)) {
    // ein Bausch (Review PZ14): unten breit, kaum heller als das Polster, obenauf eine hellere, höhere Kuppe; die Seiten
    // etwas heller als die Oberseiten, so zeichnet sich kein dunkler Saum ab und er wölbt sich wie ein Kissen
    const [bx, by, bw, bd] = clip(u, v, d);
    out.push([bx, by, c.h + cushion, bw, bd, BAUSCH_H, ks, kt, undefined, MOSS]);
    const [kx, ky, kw, kd] = clip(u, v, d * KUPPE);
    out.push([kx, ky, c.h + cushion + BAUSCH_H, kw, kd, KUPPE_H, us, ut, undefined, MOSS]);
  }
  return out;
}

/**
 * Bäusche je Feld des Polsters: Mitte (u, v) im Feld und Breite, beschnitten am Feld (zum Rand hin am Saum); die Lage
 * je Feld aus dem Feld gestreut. Groß und gegen das Raster versetzt, viele reichen über den Rand des Felds hinaus und
 * gehen dort in die Bäusche des Nachbarn über
 */
const BAUSCH_LAGEN = [
  [
    [0.3, 0.35, 0.62],
    [0.8, 0.78, 0.5],
  ],
  [
    [0.7, 0.3, 0.6],
    [0.2, 0.8, 0.46],
  ],
  [[0.5, 0.58, 0.84]],
  [
    [0.15, 0.2, 0.4],
    [0.62, 0.5, 0.58],
    [0.3, 0.9, 0.36],
  ],
] as const;

/**
 * Bäusche auf einem Feld des Moospolsters (Review PZ14): Vorher lagen auf jedem Feld zwei gleiche flache Quadrate fast an
 * derselben Stelle, das Polster las sich im Bild wie ein gepflasterter Platz. Jetzt je Feld eine von vier Lagen (eins
 * bis drei große Bäusche verschiedener Größe, quer über die Ränder der Felder), gewählt aus dem Feld
 */
export function baeuscheOf(x: number, y: number): readonly (readonly [number, number, number])[] {
  const h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) >>> 0;
  return BAUSCH_LAGEN[h % BAUSCH_LAGEN.length]!;
}

const cache = new WeakMap<World, Map<string, readonly Box[] | null>>();
/**
 * Die feste Rutsche an einem Feld, schon in Zeichenreihenfolge (`sortBoxes`), je Welt und Feld gemerkt: Rinne (mit Rücken
 * oder als Brücke) oder Moospolster; sonst null. Den Startplatz zeichnet der Haken des Weltenpilzes mit (`startBoxes`)
 */
export function hutrutscheBoxes(world: World, c: Cell, x: number, y: number): readonly Box[] | null {
  if (c.deco !== 'hutrutsche' && c.deco !== 'moospolster') return null;
  let seen = cache.get(world);
  if (!seen) cache.set(world, (seen = new Map<string, readonly Box[] | null>()));
  const k = `${x},${y}`;
  if (seen.has(k)) return seen.get(k)!;
  let out: readonly Box[] | null = null;
  if (c.deco === 'moospolster') out = polsterBoxes(world, c, x, y);
  else if (HUT_RUN.cells(world).length > 2) out = sortBoxes(troughOf(world).get(k) ?? []);
  seen.set(k, out);
  return out;
}

/** Dinge der Rutsche: Rinne und Moospolster */
export const HUTRUTSCHE_DECOS = ['hutrutsche', 'moospolster'] as const;

// ---------- Blatt ----------

/**
 * Das Blatt im Bild, solange die Figur im Pilzwald ist oder rutscht (gemeinsames Bild der Rutschen, `slideBoat`): oben
 * auf dem Moospolster des Startplatzes (bis zur ersten Fahrt mit goldenem Rand) oder unterwegs mit dem Kind darin und
 * Glitzi vorn. Leer ohne Rutsche
 */
export const blattBodies = slideBoat({
  id: HUTRUTSCHE,
  spec: HUT_SPEC,
  realm: 'pilze',
  run: HUT_RUN,
  parts: blattParts,
  spare: BLATT_SPARE,
  jump: JUMP,
}).bodies;

/** Die Hutrutsche im Bild (`View2D.bodies`): das Blatt */
export const hutrutscheBodies = (state: State, world: World, at: RideAt): readonly RideBody[] =>
  blattBodies(state, world, at);

// ---------- Ton ----------

const [G3, D4, G4] = HUT_SPEC.signal as readonly [number, number, number];
/**
 * Der einzige Ton der Rutsche, einmal am Ende jeder Fahrt: das weiche „pluff“ ins Moos (ein kurzes, dumpfes Rauschen,
 * ein tiefes G3, das sinkt, danach leise D4 und G4; Konzept „unten ein weiches pluff ins Moos“)
 */
export const PLUFF: readonly Scored[] = [
  [420, 0.3, RAUSCHEN, 0.05, 1, 0],
  [G3, 0.22, 'sine', 0.04, 0.6, 0.02],
  [D4, 0.08, 'sine', 0.018, 1, 0.3],
  [G4, 0.08, 'sine', 0.014, 1, 0.42],
];
/** Moosflocken, die beim „pluff“ einmal aufstieben */
const FLOCKEN = [C.flocke[0], C.flocke[1], C.bausch[1]] as const;

/** Bild und Ton zu einem Ereignis der Hutrutsche (ein anderes Fahrzeug: undefined); nur das „pluff“ klingt */
export function hutrutscheFx(e: RideEvent): RideFx | undefined {
  if (e.id !== HUTRUTSCHE) return undefined;
  switch (e.what) {
    case 'board': // ins Blatt gesetzt: ein Hüpfer und ein Herz, still
      return { score: [], who: 'player', heart: true };
    case 'arrive': // im Moospolster: das „pluff“, einmal stieben Moosflocken auf
      return { score: PLUFF, burst: FLOCKEN };
    case 'alight':
    case 'nudge': // angestoßen (oben ein gehaltener Pfeil, unten gegen den Moosrücken): ein Hüpfer, ein Herz, still
      return { score: [], who: 'player', heart: true };
    case 'wave':
      return { score: [], who: 'player' };
    default:
      return { score: [] };
  }
}
