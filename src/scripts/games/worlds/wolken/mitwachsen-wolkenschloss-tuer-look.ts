// Die Tür zum Wolkenschloss im Bild (#255 X5b), gleich für 2D und 3D – rein, ohne DOM und Three.js: das dicke
// Aufzug-Wölkchen am Rand der Kuschelwolke, als Körper (`View2D.bodies`, wie die Ofenklappe der Glutküche). Das Modell
// teilt es mit dem Wolkenschloss (`aufzugParts`, src/data/games/mitwachsen-aufzug-model.ts).
// - Schlafend (Hub-Seite: „Schlafend schnarcht es ganz leise“): Augen zu, der Bauch hebt sich langsam (nur Bild, kein
//   Ton: nichts schnarcht im Takt), kein Gold.
// - Wach (über Schlaf, Tür-Kette #255 K2; „Wach lächelt es, goldener Rand dort, wo man draufsteigt“): Augen auf, ein
//   Lächeln, vorn obenauf ein schmaler goldener Rand (Gold ist Aktion: hier steigt man auf), darüber der weiße Wach-Stern
//   wie an jeder wachen Tür (mitwachsen-inside-stern.ts).
// Das Wölkchen sitzt auf den zwei Feldern Wulst der Tür, sein Bauch ragt über den Himmel hinaus, das Gesicht schaut
// zum Boden der Kuschelwolke. Nur mit dem Schalter `WOLKENSCHLOSS_LIVE` (sonst gibt es keine Tür, `aufzugOn`). Wo es
// sitzt, sagt die Tür, die die Welt gemeldet hat (`World.insides`, `aufzugOf`), nicht ein zweites Rechnen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Tür und Zone 1 (#255 X5b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { AUFZUG_COLORS, aufzugBreath, aufzugParts } from '../../../../data/games/mitwachsen-aufzug-model';
import type { Dir } from '../../../../lib/games/front';
import { starStep, sternParts } from '../../mitwachsen-inside-stern';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { aufzugOn, aufzugWach, type Aufzug } from './mitwachsen-wolkenschloss-tuer';

const STEP: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const BACK: Readonly<Record<Dir, Dir>> = { n: 's', s: 'n', e: 'w', w: 'e' };

/** Das Aufzug-Wölkchen draußen ist dick: etwas größer als das Modell (so sieht man es von weitem am Rand) */
export const AUFZUG_SIZE = 1.3;
/** So weit hinter der Reihe der Tür liegt die Mitte des Wölkchens (Felder, über den Himmel hinaus) */
export const AUFZUG_OUT = 0.35;
/**
 * Wo der Wach-Stern schwebt: so hoch über dem Fuß (gut über den Bauschen, nicht auf dem Weiß der Wolke), ein Stück vor
 * dem Gesicht zur Kuschelwolke hin. Vor dem weißen Grund der Wolkenwelt mit Umriss (`edge`, das Blau der Augen des
 * Wölkchens): Weiß auf Weiß sah man sonst nur seinen Schatten (#255 X5b Review)
 */
export const STERN_AT = { out: 0.9, z: 2.4, edge: AUFZUG_COLORS.eye } as const;

/**
 * Das Aufzug-Wölkchen einer Welt, wie sie es gemeldet hat: die Tür des Wolkenschlosses (`World.insides`), Blick hinein
 * gegen `outward`; ohne Tür (Schalter aus, Paket noch nicht da) undefined. Eine Quelle für Bau, Regeln und Bild
 */
export function aufzugOf(world: Pick<World, 'insides'>): Aufzug | undefined {
  const way = world.insides?.get('wolkenschloss');
  return way && { gate: way.gate, porch: way.porch, inward: BACK[way.outward] };
}

/** Das Aufzug-Wölkchen je Bild: schlafend oder wach, wach dazu der Wach-Stern (nur mit `WOLKENSCHLOSS_LIVE`) */
export function aufzugBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!aufzugOn()) return [];
  const a = aufzugOf(world);
  if (!a) return [];
  const wach = aufzugWach(state.packs, state.age);
  const face = BACK[a.inward]; // das Gesicht schaut zum Boden der Kuschelwolke
  const [g0, g1] = a.gate as [Point, Point];
  const [ix, iy] = STEP[a.inward];
  const mid: [number, number] = [(g0[0] + g1[0]) / 2 + ix * AUFZUG_OUT, (g0[1] + g1[1]) / 2 + iy * AUFZUG_OUT];
  const z = world.cell(...g0).h;
  const still = at.reduced || !!at.calm;
  const breath = wach ? 0 : aufzugBreath(at.now, still);
  const cloud: RideBody = {
    id: 'wolken:aufzug',
    key: `wolken:aufzug:${wach}:${breath}`,
    x: mid[0],
    y: mid[1],
    z,
    dir: face,
    parts: aufzugParts(AUFZUG_SIZE, wach ? 'wach' : 'schlaf', breath, wach),
    foot: 0,
    fixed: true,
    landmark: true,
  };
  if (!wach) return [cloud];
  const step = starStep(at.now, still, 300);
  const star: RideBody = {
    id: 'wolken:stern',
    key: `wolken:stern:${step}`,
    x: mid[0] - ix * STERN_AT.out,
    y: mid[1] - iy * STERN_AT.out,
    z: z + STERN_AT.z,
    dir: face,
    parts: sternParts(step, 0, STERN_AT.edge),
    foot: 0,
    fixed: true,
    landmark: true,
  };
  return [cloud, star];
}
