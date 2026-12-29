// Die Tür zum Wolkenschloss in der Wolkenwelt (#255 X5b; Hub-Seite „Das Wolkenschloss“, Hinein: „Am Rand der
// Kuschelwolke, wenige Schritte vom Wolkenbett, wohnt ein dickes Aufzug-Wölkchen mit Gesicht. Schlafend schnarcht es
// ganz leise. Wach lächelt es, goldener Rand dort, wo man draufsteigt.“) – rein, ohne DOM. Die Welt meldet nur die Tür
// (`Kessel.doors.wolkenschloss`), das Schloss selbst liegt an der Stelle weit weg (`FAR_SLOTS.wolkenschloss`, Paket
// worlds/wolkenschloss/).
// Das Wölkchen wohnt im Wulst am Rand der Kuschelwolke, `AUFZUG.r` Felder vom Wolkenbett: zwei Felder Wulst
// nebeneinander (die Tür), dahinter offener Himmel (dort schwebt sein dicker Bauch), davor zwei Felder Wolkenboden (dort
// steht man nach dem Hinausgehen). Wo genau, sucht `aufzugAt` in fester Reihe (`AUFZUG.sides`: erst quer zum
// Regenbogendach nach Osten und Westen, dann nach Süden), denn die Wolkenwelt liegt je Seed anders gedreht hinter ihrem
// Gang, das Zuhause aber immer gleich um das Bett: Die erste Stelle, an der Wulst, Himmel und Boden stimmen und nichts
// vom Zuhause im Weg ist, nimmt es. Kein Feld ändert sich: Der Wulst bleibt Wulst (fest, er federt zurück, solange das
// Wölkchen schläft); das Wölkchen ist nur ein Bild darauf (mitwachsen-wolkenschloss-tuer-look.ts). Wer bei wachem
// Wölkchen dagegen läuft, steigt auf (das neutrale Tür-Ereignis, mitwachsen-inside-rules.ts).
// Seit #327 (Entscheidung des Vaters vom 28.12.2026: alle Tore von Anfang an sichtbar, noch verschlossen) meldet jede
// Wolkenwelt die Tür, auch ohne den Schalter `WOLKENSCHLOSS_LIVE`: Das Wölkchen schläft, davor liegt das Vorfeld
// (mitwachsen-vorfeld.ts). Das Schloss selbst, sein Paket, der Platz weit weg und das Andenken bleiben hinter dem
// Schalter (`aufzugOn`; Abdruck-Tests in mitwachsen-wolkenschloss-live.test.ts). Wach ist die Tür,
// wenn ihr Ort freigeschaltet ist, die Stufe reicht und sie über Schlaf aufgewacht ist (`doorAwake`, Tür-Kette #255 K2).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Tür und Zone 1 (#255 X5b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { insideOn, tuerShown } from '../../../../data/games/mitwachsen-live';
import { DIRS, type Dir } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { InsideDoor, Kessel } from '../../mitwachsen-pack-types';
import { doorAwake } from '../../mitwachsen-stage-door';

/**
 * Wo das Aufzug-Wölkchen wohnt: `r` Felder vom Wolkenbett (der Wulst der Kuschelwolke, Radius 9, liegt 8 bis 9 vom Bett),
 * in diesen Richtungen gesucht (zuerst quer zum Regenbogendach, das immer nördlich des Betts steht), je mit diesen
 * Versätzen quer zur Richtung (die Mitte zuerst)
 */
export const AUFZUG = { r: 8, sides: ['e', 'w', 's'] as readonly Dir[], shifts: [0, -1, 1, -2, 2] } as const;

/** Die Tür auf der Karte: Felder des Wölkchens (quer von links nach rechts, vom Boden aus gesehen), davor, Blick hinein */
export type Aufzug = { readonly gate: readonly Point[]; readonly porch: readonly Point[]; readonly inward: Dir };

const RIGHT_OF: Readonly<Record<Dir, Dir>> = { n: 'e', e: 's', s: 'w', w: 'n' };
const add = ([x, y]: Point, [dx, dy]: readonly [number, number], k = 1): Point => [x + dx * k, y + dy * k];
const at = (map: ReadonlyMap<string, Cell>, [x, y]: Point) => map.get(`${x},${y}`);

/** Ein Feld Wulst der Wolkenwelt (fest, federt zurück) auf der Höhe `h` */
const isPuff = (c: Cell | undefined, h: number) =>
  !!c && c.deco === 'cloudpuff' && c.solid && c.region === 'border' && c.biome === 'wolken' && c.h === h;
/** Ein Feld Wolkenboden der Wolkenwelt, frei (kein Ding, kein Portal, keine Platte), auf der Höhe `h` */
const isFloor = (c: Cell | undefined, h: number) =>
  !!c &&
  c.ground === 'cloud' &&
  !c.solid &&
  c.region === 'wolken' &&
  c.h === h &&
  !c.portal &&
  !c.plate &&
  !c.stop &&
  !c.lane &&
  !c.ride &&
  !c.story;
/** Offener Himmel */
const isSky = (c: Cell | undefined) => !!c && c.ground === 'sky' && c.region === 'wolken';

/**
 * Wo das Aufzug-Wölkchen in dieser Welt wohnt (aus der gebauten Karte `map` und dem Wolkenbett `bed`, Boden auf der Höhe
 * `h` der Kuschelwolke): die erste Stelle in `AUFZUG.sides` und `AUFZUG.shifts`, an der zwei Felder Wulst nebeneinander
 * liegen, dahinter Himmel und davor freier Wolkenboden; die Felder davor auch nicht in den Plätzen `keep` (Aufwachen,
 * Trog, Schale). undefined, wenn es keine gibt (in keinem geprüften Seed)
 */
export function aufzugAt(
  map: ReadonlyMap<string, Cell>,
  bed: Point,
  h: number,
  keep: ReadonlySet<string> = new Set(),
): Aufzug | undefined {
  for (const side of AUFZUG.sides) {
    const out = DIRS[side];
    const right = DIRS[RIGHT_OF[side]];
    for (const shift of AUFZUG.shifts) {
      const g0 = add(add(bed, out, AUFZUG.r), right, shift);
      const g1 = add(g0, right);
      const gate = [g0, g1];
      const porch = gate.map((g) => add(g, out, -1));
      const ok =
        gate.every((g) => isPuff(at(map, g), h) && isSky(at(map, add(g, out)))) &&
        porch.every((p) => isFloor(at(map, p), h) && !keep.has(`${p[0]},${p[1]}`));
      if (!ok) continue;
      const inward = side;
      // quer von links nach rechts, vom Boden aus zum Wölkchen geschaut (rechts ist `RIGHT_OF[inward]`)
      return { gate, porch, inward };
    }
  }
  return undefined;
}

/** Ist das Wolkenschloss in dieser Welt freigeschaltet (Schalter oder Blick hinein)? Das Wölkchen gibt es seit #327 immer */
export const aufzugOn = (): boolean => insideOn('wolkenschloss');

/**
 * Für den Bau der Wolkenwelt (mitwachsen-wolken.ts): ganz zuletzt die Stelle des Aufzug-Wölkchens suchen und die Tür
 * melden; kein Feld ändert sich. Seit #327 auch ohne Schalter; ohne Stelle nichts
 */
export function aufzugDoors(
  map: ReadonlyMap<string, Cell>,
  bed: Point,
  h: number,
  keep: ReadonlySet<string>,
): Pick<Kessel, 'doors'> {
  if (!tuerShown('wolkenschloss')) return {};
  const a = aufzugAt(map, bed, h, keep);
  if (!a) return {};
  const wolkenschloss: InsideDoor = {
    door: a.gate[0]!,
    gate: a.gate,
    porch: a.porch,
    open: (packs, age) => doorAwake(packs, 'wolkenschloss', age),
  };
  return { doors: { wolkenschloss } };
}

/** Ist das Aufzug-Wölkchen wach (für das Bild)? */
export const aufzugWach = (packs: Readonly<Record<string, unknown>>, age: 3 | 4 | undefined): boolean =>
  doorAwake(packs, 'wolkenschloss', age ?? 3);
