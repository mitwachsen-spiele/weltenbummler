// Geheimwände drinnen im Bild – rein, ohne DOM und Three.js, nur für Welt-Pakete (#255, Review X4d; Architektur-Regel
// `inside-is-for-packs`). Die Regeln stehen in mitwachsen-inside-geheim.ts; hier, was jedes Bild einer Geheimwand
// gleich hat (vorher je eine Kopie in Eisgrotte und Glutküche):
// - Wie weit sie offen ist (`slidOpen`): in `SLIDE` Takten sanft von zu bis offen; ein Takt aus einem früheren Laden heißt
//   ganz offen, bei stillem Bild (reduzierte Bewegung, „Kamera bewegen: aus“) auch.
// - Die Wand als Körper vor ihrer Reihe (`geheimBodies`, Teile je Ort nach dem Stand in Zehnteln) und daneben derselbe
//   Wegweiser wie auf der Lichtung (`wayBackSign`, #255 K3, hinter `WEGWEISER_LIVE`).
// Was je Ort bleibt: wie die Wand aussieht (Schmelzwand, Durchreiche …).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Baukasten für alle (#255 K1)“ und „Glutküche: Zone 4 und die
// Geschichte (#255 X4d)“)

import type { Part } from '../../lib/games/front';
import { SLIDE, wayBackSign, type Geheim } from './mitwachsen-inside-geheim';
import type { RideAt, RideBody } from './mitwachsen-ride-view';
import { wayBackBody } from './mitwachsen-wegweiser-look';
import type { World } from './mitwachsen-world';

/**
 * Wie weit eine Geheimwand offen ist (0 … 1, sanft), die zum Takt `at` aufging (ohne Takt zu); ein Takt aus einem früheren
 * Laden heißt ganz offen, bei stillem Bild auch
 */
export function slidOpen(at: number | undefined, tick: number, ride: RideAt): number {
  if (at === undefined) return 0;
  if (at > tick || ride.reduced || ride.calm) return 1;
  const p = Math.max(0, Math.min(1, (tick - at + ride.frac) / SLIDE));
  return p * p * (3 - 2 * p);
}

/**
 * Die Geheimwand `g` als Körper (`name` im Schlüssel, `parts` nach dem Stand `p` in Zehnteln, 0 zu … 1 offen) mitten vor
 * ihrer Reihe, Blick in die Wand, und der Wegweiser daneben
 */
export function geheimBodies(
  world: Pick<World, 'cell' | 'realm'>,
  g: Geheim,
  at: number | undefined,
  tick: number,
  ride: RideAt,
  name: string,
  parts: (p: number) => Part[],
): RideBody[] {
  const p = Math.round(slidOpen(at, tick, ride) * 10) / 10;
  const [a, b] = [g.from[0]!, g.from.at(-1)!];
  const sign = wayBackSign(world, g);
  return [
    {
      id: `innen:${g.id}`,
      key: `innen:${name}:${p}`,
      x: (a[0] + b[0]) / 2,
      y: (a[1] + b[1]) / 2,
      z: world.cell(...a).h,
      dir: g.into,
      parts: parts(p),
      landmark: true,
      fixed: true,
      foot: 0,
    } satisfies RideBody,
    ...(sign
      ? [wayBackBody(g.id, sign.at, world.cell(Math.floor(sign.at[0]), Math.floor(sign.at[1])).h, sign.to, sign.facing)]
      : []),
  ];
}
