// Wo die vier Wellensteine vor dem Muscheltor liegen (#235 W11, Konzept „Fahrt und Ritual am Tor“; Bild in
// mitwachsen-otter-look.ts, Regeln in mitwachsen-wasser-ritual.ts) – rein, ohne DOM. Wie das Ritual der Wüste
// (worlds/sand/mitwachsen-erdmaennchen-platz.ts) liegt alles gleich neben dem Halt des Muschelboots auf der Fahrt der
// Öffnung: Die Kamera folgt im Fahrzeug nur dem Kind, sie dreht nie, so muss es dort im Bild sein. Die vier Steine liegen
// im Halbkreis um eine Mitte gleich neben dem Halt, nach Norden gewölbt, nach Süden (zur Kamera) offen: von Westen
// nach Osten C5, E5, G5, A5, so liest man sie von links nach rechts. Von den möglichen Mitten (`CENTERS`: höchstens
// `REACH` Felder vom Halt, nicht auf ihm) nimmt es die dem Halt nächste (bei Gleichstand die dem Muscheltor nächste),
// deren vier Steine frei sind (`freeAt`: auf der Lichtung, begehbar, kein Ding, keine Torplatte, kein Tor, kein Wasser,
// nicht auf der Strecke des Boots) und auf der Höhe des Halts liegen, sonst höchstens eine Stufe daneben. Liegt das
// Muscheltor südlich (die Kamera schaut aus Süden: sein hohes Haus mit der Wasserwand verdeckt, was gleich nördlich
// davon liegt; so oft auf der Lichtung), meidet es diesen Schatten (`shaded`), solange es anders geht
// Die Steine sind nur Bild: Kein Feld ändert sich, nichts rückt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Öffnung)

import type { Point } from '../../../../data/games/mitwachsen';
import type { RideRoute } from '../../mitwachsen-rider';
import { standHeight, type GatePlace, type World } from '../../mitwachsen-world';
import { holdOf } from './mitwachsen-muschelboot-tor';
import { GATE } from './mitwachsen-muschelboot-weg';

/** So viele Wellensteine */
export const STONES = 4;
/** So weit (Felder) liegen die Steine um ihre Mitte */
export const ARC = 1.3;
/** So weit (Felder, in jeder Richtung) liegt die Mitte des Halbkreises höchstens vom Halt: Dann ist alles im Bild */
export const REACH = 5;
/**
 * Mögliche Mitten des Halbkreises vom Halt aus ([quer, nach Süden] in Feldern der Welt), die nächsten zuerst: höchstens
 * `REACH` Felder entfernt, mindestens zwei (das Boot steht auf dem Halt). Vor dem Muscheltor wachsen oft Blumen und
 * Büsche; so findet es fast immer einen freien Halbkreis
 */
export const CENTERS: readonly Point[] = (() => {
  const out: Point[] = [];
  for (let dy = -REACH; dy <= REACH; dy++)
    for (let dx = -REACH; dx <= REACH; dx++) if (Math.hypot(dx, dy) >= 2) out.push([dx, dy]);
  return out.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
})();
/** Lage der vier Steine um die Mitte ([quer, nach Süden]): ein Halbkreis nach Norden, von Westen nach Osten */
export const ARC_AT: readonly Point[] = [180, 120, 60, 0].map((deg): Point => {
  const a = (deg * Math.PI) / 180;
  return [ARC * Math.cos(a), -ARC * Math.sin(a)];
});

/** Die Wellensteine zur Fahrt der Öffnung: Mitte, die vier Steine (gebrochen, im Bild) und ihre Felder, der Halt */
export type Wellen = {
  center: Point;
  stones: readonly Point[];
  cells: readonly Point[];
  at: Point; // Feld des Halts
  hold: number; // Fortschritt des Halts auf der Strecke
};

/** So viele Reihen nördlich seiner Tür verdeckt das Haus eines Tors im Bild, was dort liegt (Wasserwand und Pfosten) */
export const SHADE = 6;

const key = ([x, y]: Point) => `${x},${y}`;

/**
 * Liegt `p` im Schatten des Tors `g` (vom Süden aus gesehen hinter seinem Haus)? Nur, wenn seine Welt nicht nach Norden
 * liegt (sonst steht das Haus hinter allem auf der Lichtung): quer über die Tür und zwei Felder daneben, von der Tür bis
 * `SHADE` Reihen nördlich davon
 */
export function shaded(g: Pick<GatePlace, 'cells' | 'out'>, [x, y]: Point): boolean {
  if (g.out[1] < 0) return false;
  const xs = g.cells.map((c) => c[0]);
  const ys = g.cells.map((c) => c[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return x >= x0 - 2 && x <= x1 + 2 && y <= y1 && y >= y0 - SHADE;
}
const memo = new WeakMap<RideRoute, Wellen | null>();

/**
 * Ein Feld für einen Wellenstein: auf der Lichtung, begehbar, ohne Ding darauf (keine Zierde, kein Klangstein,
 * Wegstein, Halt), keine Torplatte, kein Tor, keine Wiese, kein Wasser, kein Gleis, keine fremde Strecke, keine
 * Plattform, nicht auf der Strecke des Boots
 */
export function freeAt(world: World, r: Pick<RideRoute, 'on'>, [x, y]: Point): boolean {
  const c = world.cell(x, y);
  if (world.realm(x, y) !== 'lichtung' || r.on.has(`${x},${y}`)) return false;
  if (c.deco || c.solid || c.plate || c.gate || c.sign || c.garden || c.portal || c.ground === 'water') return false;
  if (c.rail || c.ride || c.lane || c.stop || c.waystone || c.stone || c.story) return false;
  return standHeight(world, [], x, y) !== null;
}

/**
 * Die Wellensteine zur Fahrt der Öffnung `r` (je Strecke einmal): der Halbkreis um die dem Muscheltor nächste Mitte aus
 * `CENTERS`, deren vier Steine frei sind und auf der Höhe des Halts liegen (sonst höchstens eine Stufe daneben).
 * Undefined ohne Muscheltor, Halt oder freien Platz
 */
export function wellenOf(world: World, r: RideRoute): Wellen | undefined {
  const known = memo.get(r);
  if (known !== undefined) return known ?? undefined;
  const g = world.gates.get(GATE);
  const hold = holdOf(r);
  const at = hold === undefined ? undefined : r.path[Math.round(hold)];
  let found: Wellen | null = null;
  if (g && at && hold !== undefined) {
    const h = ([x, y]: Point) => standHeight(world, [], x, y);
    const level = h(at);
    const near = ([cx, cy]: Point) => Math.hypot(cx - at[0], cy - at[1]);
    const far = ([cx, cy]: Point) => Math.hypot(cx - g.mid[0], cy - g.mid[1]);
    const order = CENTERS.map(([dx, dy]): Point => [at[0] + dx, at[1] + dy])
      .map((c, i) => ({ c, i }))
      .sort((a, b) => near(a.c) - near(b.c) || far(a.c) - far(b.c) || a.i - b.i);
    const pick = (step: number, seen: boolean): Wellen | null => {
      for (const { c } of order) {
        const stones = ARC_AT.map(([dx, dy]): Point => [c[0] + dx, c[1] + dy]);
        const cells = stones.map(([x, y]): Point => [Math.round(x), Math.round(y)]);
        if (new Set(cells.map(key)).size < STONES || level === null) continue;
        if (!cells.every((p) => freeAt(world, r, p))) continue;
        if (seen && cells.some((p) => shaded(g, p))) continue;
        if (!cells.every((p) => Math.abs((h(p) ?? Infinity) - level) <= step)) continue;
        return { center: c, stones, cells, at, hold };
      }
      return null;
    };
    found = pick(0, true) ?? pick(1, true) ?? pick(0, false) ?? pick(1, false);
  }
  memo.set(r, found);
  return found ?? undefined;
}
