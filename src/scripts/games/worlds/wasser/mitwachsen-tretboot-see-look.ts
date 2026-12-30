// Was es vom Tretboot aus zu sehen gibt, im Bild (#336 R3b, Regeln in mitwachsen-tretboot-see.ts), gleich für 2D und 3D
// (Körper am Haken `View2D.bodies`) – rein, ohne DOM und Three.js. Alles still (kein Ton):
// - Seerosen: Blätter mit Knospe flach auf dem Wasser; geht eine auf, öffnet sich die Blüte in gut einer halben Sekunde
//   (halb offen, dann offen) und bleibt so bis zum Abend. Je Seerose ein fester Dreh (nach ihrer Nummer), keine Bewegung
//   im Takt; ohne Schatten (flach auf dem Wasser, `shadowless`).
// - An der Klippe, einmal je Ankunft: drei Tropfen fallen nacheinander vom Fels ins Wasser (unregelmäßig versetzt) und
//   neben dem Boot und machen kleine Ringe; drei kleine Fische springen nacheinander in einem Bogen quer über den Bug und platschen mit
//   ein paar Tropfen zurück. Nach `CLIFF_MS` ist alles vorbei.
// - Seekuh und Delfin grüßen über das Bild der Schwimmer (mitwachsen-wasser-schwimmer-look.ts, `greetOf`).
// Bei reduzierter Bewegung und „Kamera bewegen: aus“: Seerosen gleich in ihrer Stufe, an der Klippe ein stilles Bild
// (je ein Fisch mitten im Sprung, die Tropfen auf halbem Weg), solange die Ankunft dauert.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt (#336 R3a: Tretboot)“, R3b)

import { WASSER_COLORS as C } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { leafParts, seeroseParts, type Bloom } from '../../../../data/games/worlds/wasser/mitwachsen-tretboot-model';
import { hash } from '../../../../lib/games/rng';
import { dirTo } from '../../mitwachsen-free';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { WATER_TOP, type World } from '../../mitwachsen-world';
import type { Klippe } from './mitwachsen-tretboot-stand';
import { bloomOf, openness, rosesIn } from './mitwachsen-tretboot-see';
import { fishParts } from './mitwachsen-wasser-orte-fall';
import { arc, cube, model, still } from './mitwachsen-wasser-orte-kit';

/** So weit (Felder) von der Figur zeichnet das Paket die Seerosen noch */
export const ROSE_VIEW = 26;
/** So lange (ms) dauert die Antwort der Klippe nach der Ankunft */
export const CLIFF_MS = 3600;
/**
 * Die Tropfen: Beginn (ms nach der Ankunft), quer zum Boot versetzt (Felder; neben dem Boot, Halbmesser 0,46, damit
 * man sie sieht und nichts ins Boot fällt), Fallzeit (ms), Höhe über dem Wasser
 */
const DRIPS: readonly (readonly [start: number, side: number])[] = [
  [150, -0.72],
  [1250, 0.66],
  [2300, -0.8],
];
const DRIP_MS = 520;
const DRIP_TOP = 1.5;
/** Die Fische am Bug: Beginn (ms), Dauer eines Sprungs (ms), Höhe des Bogens, Abstand des Bugs von der Mitte */
const FISH_AT: readonly number[] = [500, 1150, 1900];
const JUMP_MS = 760;
const JUMP_UP = 0.55;
const BOW = 0.9;

/** Seerosen und Blätter nah der Figur, in ihrer Stufe; leer ohne Wasserwelt */
export function roseBodies(state: State, world: World, at: RideAt): RideBody[] {
  const { x: px, y: py } = state.player;
  const open = bloomOf(state.packs);
  const out: RideBody[] = [];
  for (const r of rosesIn(world)) {
    if (Math.hypot(r.x - px, r.y - py) > ROSE_VIEW) continue;
    const k = openness(open.get(r.i), state.tick, at.frac);
    const b: Bloom = still(at) ? (k > 0 ? 2 : 0) : k >= 0.5 ? 2 : k > 0 ? 1 : 0;
    const yaw = (hash(336, r.i, 7) / 4294967296) * 2 * Math.PI;
    const id = r.leaf ? 'blatt' : `seerose${b}`;
    out.push({
      id: `wasser:seerose:${r.i}`,
      key: `wasser:${id}`,
      x: r.x,
      y: r.y,
      z: WATER_TOP + 0.022, // knapp über dem Wasser in 3D (0,02 über `WATER_TOP`), sonst färbt es das Blatt blau
      dir: dirTo(Math.cos(yaw), Math.sin(yaw)),
      yaw,
      parts: model(id, () => (r.leaf ? leafParts() : seeroseParts(b))),
      foot: 0,
      shadowless: true,
    });
  }
  return out;
}

/** Ein Tropfen (hell, klein) und ein Ring kleiner Tropfen, wo etwas ins Wasser fällt */
const drop = () => model('tretboot:tropfen', () => [cube(-0.04, -0.04, 0, 0.08, 0.08, 0.12, C.gischt)]);
const fleck = () => model('tretboot:fleck', () => [cube(-0.025, -0.025, 0, 0.05, 0.05, 0.03, C.gischt)]);
function ring(id: string, x: number, y: number, q: number): RideBody[] {
  return Array.from({ length: 4 }, (_, k) => {
    const ang = (k / 4) * Math.PI * 2 + 0.6;
    const r = 0.12 + 0.22 * q;
    return {
      id: `${id}:${k}`,
      key: 'tretboot:fleck',
      x: x + Math.cos(ang) * r,
      y: y + Math.sin(ang) * r * 0.8,
      z: WATER_TOP + 0.02,
      dir: 's' as const,
      parts: fleck(),
      foot: 0,
      shadowless: true as const,
    };
  });
}

/**
 * An der Klippe, nach der Ankunft `k` (im Stand des Boots): Tropfen vom Fels und Fische am Bug, `CLIFF_MS` lang; danach
 * nichts. `tick` und `frac`: jetzt. `water`: ob an dieser Stelle Wasser ist (ein Tropfen fällt neben dem Boot auf der
 * Seite, wo Wasser ist, sonst auf der anderen, sonst etwas näher am Boot; ist nirgends Wasser, fällt er nicht)
 */
export function cliffBodies(
  k: Klippe | undefined,
  tick: number,
  at: RideAt,
  water: (x: number, y: number) => boolean = () => true,
): RideBody[] {
  if (!k || k.at > tick) return [];
  const ms = (tick - k.at + at.frac) * 100;
  if (ms < 0 || ms > CLIFF_MS) return [];
  const calm = still(at);
  const out: RideBody[] = [];
  // Tropfen: zwischen dem Fels und dem Boot, gleich vor der Felswand
  const [rx, ry] = k.rock;
  const [dx, dy] = [k.x - rx, k.y - ry];
  const n = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / n, dy / n];
  const spot = (side: number) => [rx + ux * 0.62 - uy * side, ry + uy * 0.62 + ux * side] as const;
  DRIPS.forEach(([start, want], i) => {
    const q = calm ? 0.5 : (ms - start) / DRIP_MS;
    if (q < 0 || q > 1.6) return;
    const side = [want, -want, 0.55 * Math.sign(want), -0.55 * Math.sign(want)].find((sd) => water(...spot(sd)));
    if (side === undefined) return;
    const [x, y] = spot(side);
    if (q <= 1)
      out.push({
        id: `tretboot:tropfen:${i}`,
        key: 'tretboot:tropfen',
        x,
        y,
        z: WATER_TOP + DRIP_TOP * (1 - q * q),
        dir: 's',
        parts: drop(),
        foot: 0,
        aloft: true,
        shadowless: true,
      });
    else out.push(...ring(`tretboot:ring:${i}`, x, y, (q - 1) / 0.6));
  });
  // Fische: vor dem Bug, abwechselnd von links und rechts, quer zur Felswand; zeigt der Bug zum Fels, auf der Seite zum
  // offenen Wasser (sonst sprängen sie in den Fels)
  const [hx, hy] = [Math.cos(k.yaw), Math.sin(k.yaw)];
  const [fx, fy] = hx * ux + hy * uy > 0.2 ? [hx, hy] : [ux, uy];
  const [cx, cy] = [ux, uy];
  const [bx, by] = [k.x + fx * BOW, k.y + fy * BOW];
  FISH_AT.forEach((start, i) => {
    const q = calm ? (i === 1 ? 0.5 : -1) : (ms - start) / JUMP_MS;
    if (q < 0 || q > 1.4) return;
    const s = (i % 2 ? 1 : -1) * (0.55 + 0.1 * i);
    const [ax, ay] = [bx - cy * s, by + cx * s];
    const [ex, ey] = [bx + cy * s + cx * 0.2 * i, by - cx * s + cy * 0.2 * i];
    if (q > 1) {
      out.push(...ring(`tretboot:platsch:${i}`, ex, ey, (q - 1) / 0.4));
      return;
    }
    const yaw = Math.atan2(ey - ay, ex - ax);
    out.push({
      id: `tretboot:fisch:${i}`,
      key: 'wasser:fisch',
      x: ax + (ex - ax) * q,
      y: ay + (ey - ay) * q,
      z: WATER_TOP - 0.05 + JUMP_UP * arc(q),
      dir: dirTo(Math.cos(yaw), Math.sin(yaw)),
      yaw,
      parts: model('fisch', fishParts),
      foot: 0,
      aloft: true,
    });
    if (q < 0.14) out.push(...ring(`tretboot:spritz:${i}`, ax, ay, q / 0.14));
  });
  return out;
}
