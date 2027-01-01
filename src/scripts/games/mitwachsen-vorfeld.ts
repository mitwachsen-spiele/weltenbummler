// Vorfeld vor jeder verschlossenen Tür eines Geheimorts (#327, Teil von #255) – rein, ohne DOM. Entscheidung des Vaters
// vom 28.12.2026: „Ich würde gerne alle Tore sehen. Die sollten für jeden von Anfang an sichtbar sein. Aber die sind
// halt noch verschlossen. Also mit Feld davor und die Kamera schwenkt entsprechend um.“ Jede Welt meldet ihre Tür zu
// einem Geheimort (`Kessel.doors`) seit #327 auch ohne den Schalter des Orts; die Welt sammelt sie in `World.doors`.
// Solange eine Tür zu ist (Schalter aus, Stufe zu klein oder noch nicht über Schlaf aufgewacht: `InsideDoor.open`),
// liegt auf den Feldern davor (`vorfeldOf`: `porch` oder `InsideDoor.vorfeld`) ein flacher, ovaler Stein wie die
// Torplatte (`PLATE_STONE`, kein Gold: es ist keine Aktion), und die Felder sind eine Blickplatte (`Front`,
// mitwachsen-front.ts): Steht die Figur darauf, dreht die Kamera in 3D genau wie an den Torplatten und der
// Pyramidenplatte zur Tür (Drehung zur Torfront, mitwachsen-turn-3d.ts, mit dem Ziel `DOOR_REACH`, seit #355 so weit wie an der Pyramide); bei
// reduzierter Bewegung und „Kamera bewegen: aus“ kommt in 3D die Postkarte der Tür. In 2D keine Postkarte
// (mitwachsen-card.ts, `shownOf`; offen für den Vater, siehe PR). Sonst geschieht nichts: kein Text, kein Ton, nichts geht
// auf. Ist die Tür wach, fallen Stein und Drehung weg (ihr eigenes Bild mit Wach-Stern zeigt dann, dass es hineingeht).
// Neutral: kein bestimmter Ort, so bekommen spätere Orte (Riff, Lichternetz) das Vorfeld von selbst, sobald ihre Welt
// die Tür meldet.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Tore von Anfang an sichtbar (#327)“)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { Age } from '../../data/games/mitwachsen-stage';
import type { CardView, Front, Reach } from './mitwachsen-front';
import type { InsideDoor } from './mitwachsen-pack-types';
import { PLATE_STONE } from './mitwachsen-plate';
import type { RideBody } from './mitwachsen-ride-view';

/** Kennung der Blickplatte vor der Tür eines Orts: `tuer:<Gegend des Orts>` */
export const VORFELD_ID = 'tuer:';

/**
 * Am Ziel der Drehung vor einer Tür: Seit #355 ist jeder Eingang ein großes Tor in der Größenordnung der Pyramide (neun
 * bis elf Blöcke hoch, sieben bis zehn Felder breit, mitwachsen-inside-tor.ts). Die Kamera steht darum etwa so weit
 * zurück wie vor der Pyramide (`PYRAMID_REACH`: 20,5 Felder), schaut aber höher, über die halbe Höhe eines Tors (die
 * Pyramide ist breit, ein Tor hoch; das Wolkenschloss steht weit hinter seiner Tür), flacher und ohne zum Tor zu rücken.
 * So zeigt sie im Querformat das ganze Tor samt Figur davor, im Hochformat das Tor von unten bis oben (geprüft in
 * mitwachsen-tore-gross.test.ts für jede Tür und jeden Seed); der Weg dorthin ist derselbe. Vorher (#330, kleine
 * Türen): 12 Felder, Blickhöhe 1,3, 42°
 */
export const DOOR_REACH: Reach = { shift: 0, lookY: 7.5, tilt: 26, dist: 21 };
/** Kamera der Postkarte in 3D vor einer Tür: weiter weg und höher, sie schaut auf die Mitte des großen Tors (vorher 7, 3,2, 1) */
export const DOOR_CARD: CardView = { dist: 17, eye: 6.5, look: 4 };

/** Der Stein des Vorfelds: so dick (Blöcke), so weit vom Rand der Felder entfernt (quer, außen; tief) */
export const VORFELD = { h: 0.05, end: 0.1, depth: 0.12, round: 0.1 } as const;

type Doors = { readonly doors?: ReadonlyMap<RegionId, InsideDoor> };
type Packs = Readonly<Record<string, unknown>>;

/** Zuletzt gebaut je Welt: mit denselben Paketen (`State.packs`, dasselbe Objekt) und derselben Stufe dasselbe Ergebnis */
type Memo<T> = WeakMap<object, { packs: Packs; age: Age; v: T }>;

/**
 * Je Welt gemerkt (#327, Durchsicht): Die Kern-Schleife fragt Blickplatten und Stein in jedem Bild ab, sie ändern sich
 * aber nur, wenn die Pakete (eine Tür wacht auf) oder die Stufe sich ändern; so entsteht je Bild nichts Neues
 */
function memo<T>(cache: Memo<T>, world: object, packs: Packs, age: Age, make: () => T): T {
  const hit = cache.get(world);
  if (hit && hit.packs === packs && hit.age === age) return hit.v;
  const v = make();
  cache.set(world, { packs, age, v });
  return v;
}
const FRONTS: Memo<readonly Front[]> = new WeakMap();
const BODIES: Memo<readonly RideBody[]> = new WeakMap();

/** Mitte einer Reihe von Feldern */
const centre = (cells: readonly Point[]): Point => {
  const [sx, sy] = cells.reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  return [sx / cells.length, sy / cells.length];
};

/**
 * Blick vom Vorfeld zur Tür, nur entlang einer Achse: von der Mitte der Felder davor zur Mitte der Tür (die Reihen
 * davor und die der Tür laufen nicht immer in derselben Reihenfolge, das erste Feld allein kann schräg liegen)
 */
export function lookAt(plate: readonly Point[], gate: readonly Point[]): Point {
  const [px, py] = centre(plate);
  const [gx, gy] = centre(gate);
  return Math.abs(gx - px) >= Math.abs(gy - py) ? [Math.sign(gx - px), 0] : [0, Math.sign(gy - py)];
}

/** Die verschlossenen Türen der Welt (Gegend des Orts, Tür): gemeldet, mit Feldern davor, nicht offen */
export function shutDoors(world: Doors, packs: Packs, age: Age): [RegionId, InsideDoor][] {
  return [...(world.doors ?? [])].filter(([, d]) => d.gate.length && vorfeldOf(d).length && !d.open(packs, age));
}

/** Die Felder vor der verschlossenen Tür: `InsideDoor.vorfeld`, sonst die Felder, auf denen man nach dem Hinausgehen steht */
export const vorfeldOf = (d: InsideDoor): readonly Point[] => d.vorfeld ?? d.porch;

/**
 * Die Blickplatten vor den verschlossenen Türen (`View2D.fronts` des Kerns): Platte die Felder davor, Blick von dort zur
 * Tür (`out`), Mitte der Tür in Bruchteilen (`at`), Feld am Boden davor (`mid`)
 */
export function doorFronts(world: Doors, packs: Packs, age: Age): readonly Front[] {
  return memo(FRONTS, world, packs, age, () => buildFronts(world, packs, age));
}

function buildFronts(world: Doors, packs: Packs, age: Age): Front[] {
  return shutDoors(world, packs, age).map(([region, d]) => {
    const plate = vorfeldOf(d);
    const [cx, cy] = centre(d.gate);
    return {
      id: `${VORFELD_ID}${region}`,
      mid: plate[0]!,
      at: [cx + 0.5, cy + 0.5] as const,
      out: lookAt(plate, d.gate),
      plate,
      reach: DOOR_REACH,
      card: DOOR_CARD,
    };
  });
}

/**
 * Der Stein auf den Feldern vor jeder verschlossenen Tür, gleich in 2D und 3D: je Feld ein Körper (so liegt er in 2D in
 * seiner Reihe unter der Figur), zusammen ein flacher, ovaler Stein über alle Felder davor, die Ecken außen gerundet
 * (zwei Lagen, die untere etwas schmaler und tiefer), in den Farben der Torplatte; kein Gold, kein Leuchten
 */
export function vorfeldBodies(world: Ground, packs: Packs, age: Age): readonly RideBody[] {
  return memo(BODIES, world, packs, age, () => buildBodies(world, packs, age));
}

type Ground = Doors & { cell(x: number, y: number): { h: number } };

function buildBodies(world: Ground, packs: Packs, age: Age): RideBody[] {
  const out: RideBody[] = [];
  const [side, top] = PLATE_STONE;
  const { h, end, depth, round } = VORFELD;
  for (const [region, d] of shutDoors(world, packs, age)) {
    const plate = vorfeldOf(d);
    const [ix, iy] = lookAt(plate, d.gate); // Blick hinein
    const [ax, ay] = [Math.abs(iy), Math.abs(ix)]; // quer zur Tür
    const along = (p: Point) => p[0] * ax + p[1] * ay;
    const cells = [...plate].sort((a, b) => along(a) - along(b));
    cells.forEach(([x, y], i) => {
      // quer: innen bis an den Rand des Felds (der Nachbar schließt an), außen `end` davor
      const a0 = i === 0 ? -0.5 + end : -0.5;
      const a1 = i === cells.length - 1 ? 0.5 - end : 0.5;
      const d0 = -0.5 + depth;
      // in Feldern der Karte: Blick 'e' (vorn Osten, rechts Süden), quer ist x oder y
      const box = (q0: number, q1: number, e0: number, e1: number) =>
        ax
          ? ([q0, e0, 0, q1 - q0, e1 - e0, h, side, top] as const)
          : ([e0, q0, 0, e1 - e0, q1 - q0, h, side, top] as const);
      const inner0 = i === 0 ? a0 + round : a0;
      const inner1 = i === cells.length - 1 ? a1 - round : a1;
      out.push({
        id: `vorfeld:${region}:${i}`,
        key: `vorfeld:${region}:${i}`,
        x,
        y,
        z: world.cell(x, y).h,
        dir: 'e',
        parts: [box(inner0, inner1, d0, -d0), box(a0, a1, d0 + round, -d0 - round)],
        foot: 0,
        fixed: true,
      });
    });
  }
  return out;
}
