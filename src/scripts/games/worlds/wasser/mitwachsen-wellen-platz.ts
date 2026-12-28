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
// davon liegt; so oft auf der Lichtung), meidet es diesen Schatten (`shaded`, mitwachsen-muscheltor-schatten.ts),
// solange es anders geht; auch das Boot hält dort nicht (`TorSpec.avoid`). Am liebsten (Review W11) liegt die Mitte
// zudem gut im Bild (`FRAME`) und kein Stein hinter einer höheren Stufe gleich südlich (`stepped`)
// Die Steine sind nur Bild: Kein Feld ändert sich, nichts rückt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Öffnung)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Cell } from '../../mitwachsen-cell';
import type { RideRoute } from '../../mitwachsen-rider';
import { standHeight, type World } from '../../mitwachsen-world';
import { holdOf } from './mitwachsen-muschelboot-tor';
import { GATE } from './mitwachsen-muschelboot-weg';
import { shaded } from './mitwachsen-muscheltor-schatten';

export { SHADE, shaded } from './mitwachsen-muscheltor-schatten';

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
/**
 * Wo die Mitte vom Halt aus ([quer, nach Süden]) gut im Bild liegt, solange die Kamera dem Kind im Boot folgt: nicht zu
 * weit nach Norden (oben rechts liegt die Karte) und quer nicht zu weit (Review W11, Seed 7)
 */
export const FRAME = { across: 4, north: 2, south: 3 } as const;
const inFrame = (dx: number, dy: number) => Math.abs(dx) <= FRAME.across && dy >= -FRAME.north && dy <= FRAME.south;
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

const key = ([x, y]: Point) => `${x},${y}`;
const memo = new WeakMap<RideRoute, Wellen | null>();

/**
 * Flache Zierde, auf der ein Wellenstein liegen darf: Blumen und Farn (Review W11, Seed 7: vor dem Muscheltor blüht
 * fast jedes Feld, sonst lagen die Steine weit weg oder hinter einer Stufe). Pilze nicht: Die sammelt das Kind
 */
export const FLAT: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>(['flower', 'fern']);

/**
 * Ein Feld für einen Wellenstein: auf der Lichtung, begehbar, ohne Ding darauf (keine Zierde außer flacher, `FLAT`;
 * kein Klangstein, Wegstein, Halt), keine Torplatte, kein Tor, keine Wiese, kein Wasser, kein Gleis, keine fremde
 * Strecke, keine Plattform, nicht auf der Strecke des Boots
 */
export function freeAt(world: World, r: Pick<RideRoute, 'on'>, [x, y]: Point): boolean {
  const c = world.cell(x, y);
  if (world.realm(x, y) !== 'lichtung' || r.on.has(`${x},${y}`)) return false;
  if (
    (c.deco && !FLAT.has(c.deco)) ||
    c.solid ||
    c.plate ||
    c.gate ||
    c.sign ||
    c.garden ||
    c.portal ||
    c.ground === 'water'
  )
    return false;
  if (c.rail || c.ride || c.lane || c.stop || c.waystone || c.stone || c.story) return false;
  return standHeight(world, [], x, y) !== null;
}

/**
 * Verdeckt eine höhere Stufe gleich südlich (zur Kamera hin) das Feld `p`? Dann sähe man den Stein dort nicht (Review W11,
 * Seed 7: der östliche Stein eine Stufe tiefer hinter der Kante, in 2D gar nicht zu sehen)
 */
export const stepped = (world: World, [x, y]: Point): boolean => world.cell(x, y + 1).h > world.cell(x, y).h;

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
    // wie gut man sie sieht: 2 nicht im Schatten, nicht hinter einer Stufe und gleich um den Halt im Bild (`FRAME`), 1 nur
    // nicht im Schatten, 0 egal
    const seenAt = (c: Point, cells: readonly Point[], seen: number) =>
      seen === 0 ||
      (!cells.some((p) => shaded(g, p)) &&
        (seen === 1 || (inFrame(c[0] - at[0], c[1] - at[1]) && !cells.some((p) => stepped(world, p)))));
    const pick = (step: number, seen: number): Wellen | null => {
      for (const { c } of order) {
        const stones = ARC_AT.map(([dx, dy]): Point => [c[0] + dx, c[1] + dy]);
        const cells = stones.map(([x, y]): Point => [Math.round(x), Math.round(y)]);
        if (new Set(cells.map(key)).size < STONES || level === null) continue;
        if (!cells.every((p) => freeAt(world, r, p))) continue;
        if (!seenAt(c, cells, seen)) continue;
        if (!cells.every((p) => Math.abs((h(p) ?? Infinity) - level) <= step)) continue;
        return { center: c, stones, cells, at, hold };
      }
      return null;
    };
    found = pick(0, 2) ?? pick(1, 2) ?? pick(0, 1) ?? pick(1, 1) ?? pick(0, 0) ?? pick(1, 0);
  }
  memo.set(r, found);
  return found ?? undefined;
}
