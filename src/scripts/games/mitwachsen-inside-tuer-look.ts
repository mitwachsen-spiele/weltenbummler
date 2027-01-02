// Was jede wache Tür eines Geheimorts draußen im Bild mitbringt, für jeden Ort gleich (#255 X7b, aus dem runden Eingang
// des Biberbaus gezogen) – rein, ohne DOM und Three.js: der goldene Trittstein auf der Reihe davor (Gold ist Aktion:
// hier geht es hinein) und darüber der weiße Wach-Stern (mitwachsen-inside-stern.ts). Beide als eigene Körper: Hinge der
// Trittstein an der Tür, malte 2D die Reihe davor erst danach und deckte ihn zu. Wie hoch der Stern schwebt und wie groß
// der Stein ist, sagt jede Tür selbst (`WachLage`); ihr eigenes Bild (Kuppel, Klappe …) zeichnet ihr Paket.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Tür und Zone 1 (#255 X7b)“)

import type { Point } from '../../data/games/mitwachsen';
import { GOLD } from '../../data/games/mitwachsen-portals';
import type { Dir, Part } from '../../lib/games/front';
import { starStep, sternParts } from './mitwachsen-inside-stern';
import { STEP } from './mitwachsen-inside-turn';
import type { RideAt, RideBody } from './mitwachsen-ride-view';

/**
 * Lage von Trittstein und Wach-Stern einer Tür: der Stein so weit vor der Mitte der Tür (Felder), so breit quer, so tief,
 * so hoch; der Stern so weit vor der Mitte und so hoch über dem Boden der Tür
 */
export type WachLage = {
  readonly tritt: { readonly out: number; readonly wide: number; readonly deep: number; readonly high: number };
  readonly stern: { readonly out: number; readonly z: number };
};

/** Der goldene Trittstein: flach, quer zur Tür (im Modell vorn–hinten `deep`, quer `wide`) */
export function trittParts(t: WachLage['tritt']): Part[] {
  return [[-t.deep / 2, -t.wide / 2, 0, t.deep, t.wide, t.high, GOLD.side, GOLD.top, undefined, undefined]];
}

/**
 * Trittstein und Wach-Stern vor einer wachen Tür: `id` die Kennung des Körpers der Tür (die beiden heißen `<id>-tritt`
 * und `<id>-stern`), `mid` die Mitte der Tür auf der Karte, `face` der Blick hinaus, `z` der Boden der Tür, `front` der
 * Boden der Reihe davor (dort liegt der Stein). Der Stern steht bei reduzierter Bewegung und „Kamera bewegen: aus“ still
 */
export function wachBodies(
  id: string,
  mid: Point | readonly [number, number],
  face: Dir,
  z: number,
  front: number,
  lage: WachLage,
  at: RideAt,
): [RideBody, RideBody] {
  const [fx, fy] = STEP[face];
  const step = starStep(at.now, at.reduced || !!at.calm, 600);
  const tritt: RideBody = {
    id: `${id}-tritt`,
    key: `${id}-tritt`,
    x: mid[0] + fx * lage.tritt.out,
    y: mid[1] + fy * lage.tritt.out,
    z: front,
    dir: face,
    parts: trittParts(lage.tritt),
    foot: 0,
    fixed: true,
    landmark: true,
  };
  const star: RideBody = {
    id: `${id}-stern`,
    key: `${id}-stern:${step}`,
    x: mid[0] + fx * lage.stern.out,
    y: mid[1] + fy * lage.stern.out,
    z: z + lage.stern.z,
    dir: face,
    parts: sternParts(step),
    foot: 0,
    fixed: true,
    landmark: true,
  };
  return [tritt, star];
}

/**
 * Die Körper der Türen je Welt, gemerkt (#255 X2b Review, aus Hutklappe und Tauchsteg gezogen, wie `memo` in
 * mitwachsen-vorfeld.ts): Die Welt fragt ihre Tür in jedem Bild ab, die ändert sich aber nur mit der Welt und ihrer
 * Bild-Art (wach oder schlafend, 2D oder 3D). `key` nennt Tür und Bild-Art (am besten der `key` des Körpers, etwa
 * `wasser:tauchsteg:zu`); `make` baut den Körper beim ersten Mal
 */
const DOOR_BODIES = new WeakMap<object, Map<string, RideBody>>();

export function memoBody(world: object, key: string, make: () => RideBody): RideBody {
  let byKey = DOOR_BODIES.get(world);
  if (!byKey) DOOR_BODIES.set(world, (byKey = new Map<string, RideBody>()));
  const hit = byKey.get(key);
  if (hit) return hit;
  const body = make();
  byKey.set(key, body);
  return body;
}
