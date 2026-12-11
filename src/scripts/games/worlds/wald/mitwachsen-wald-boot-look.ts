// Die Rindenschiffchen der Wald-Welt im Bild (#147 Aufgabe 5, Regeln in mitwachsen-wald-orte.ts), gleich für 2D und 3D
// – rein, ohne DOM und Three.js: Das Schiffchen schwimmt als Körper den Bach hinunter (gleichmäßig nach Bogenlänge, über
// Trittsteine und Damm hüpfend), wartet vor dem Landeplatz und wiegt sich; beim Anlanden gleitet es ans Ufer, hinter ihm
// taucht der Biber kurz auf und stupst es an. Wellen im Wasser neben dem Stapel und vor dem Landeplatz. Bei reduzierter
// Bewegung kein Wiegen, kein Biber, die Wellen stehen still; schwimmen tut es trotzdem (wie ein Fahrzeug). Teil des
// Welt-Pakets der Wald-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Orte)

import { WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { WALD_FINE_MODELS } from '../../../../data/games/worlds/wald/mitwachsen-wald-models';
import type { Dir, Part } from '../../../../lib/games/front';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { BOAT_SPEED, LAND_TICKS, along, boatsAt, travelOf, type Answer } from './mitwachsen-wald-orte';

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
/** Ein Bogen hinauf und zurück (0 … 1 … 0) */
const arc = (p: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, p)));

/** Ein Rindenschiffchen als Körper (vorn ist +x): Rumpf, dunkles Inneres, Mast mit einem Blatt als Segel */
const BOAT: readonly Part[] = [
  [-0.28, -0.12, 0, 0.56, 0.24, 0.08, C.bark[0], C.bark[1]],
  [-0.22, -0.07, 0.08, 0.44, 0.14, 0.01, C.seam, C.seam],
  [-0.02, -0.02, 0.09, 0.04, 0.04, 0.24, C.seam, C.seam],
  [0.02, -0.01, 0.15, 0.14, 0.02, 0.14, C.moss, C.moss], // ein Blatt in Moosgrün als Segel,
];
/** Richtung eines Körpers aus einer Bewegung (dx, dy) */
const dirOf = (dx: number, dy: number): Dir =>
  Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : dy > 0 ? 's' : 'n';

/**
 * Die Rindenschiffchen: unterwegs auf ihrer Strecke (gleichmäßig, `BOAT_SPEED`), vor dem Landeplatz wartend und sacht
 * wiegend, beim Anlanden gleitet es ans Ufer, hinter ihm taucht der Biber kurz auf; danach liegt es am Ufer
 */
export function boatBodies(state: State, world: World, at: RideAt): RideBody[] {
  const t = state.tick + at.frac;
  return boatsAt(state.tick).flatMap((b, i): RideBody[] => {
    const id = `wald:schiffchen:${b.at[0]},${b.at[1]}:${b.from}`;
    const end = along(b, b.len);
    if (b.landed === undefined) {
      const s = Math.min(b.len, (t - b.from) * BOAT_SPEED);
      const { at: p, dx, dy } = along(b, s);
      const wait = t - b.from >= travelOf(b);
      const bob = wait && !still(at) ? 0.03 * Math.sin(at.now / 400 + i) : 0;
      return [
        {
          id,
          key: 'wald:schiffchen',
          x: p[0] - 0.5,
          y: p[1] - 0.5,
          z: p[2] + bob,
          dir: dirOf(dx, dy),
          parts: BOAT,
          foot: 0,
        },
      ];
    }
    const q = still(at) ? 1 : Math.min(1, (t - b.landed) / LAND_TICKS);
    const [lx, ly] = [b.landing[0] + 0.5, b.landing[1] + 0.5];
    const lz = world.cell(...b.landing).h + 0.06;
    const pos = [end.at[0] + (lx - end.at[0]) * q, end.at[1] + (ly - end.at[1]) * q] as const;
    const out: RideBody[] = [
      {
        id,
        key: 'wald:schiffchen',
        x: pos[0] - 0.5,
        y: pos[1] - 0.5,
        z: end.at[2] + (lz - end.at[2]) * q + 0.12 * arc(q),
        dir: dirOf(lx - end.at[0], ly - end.at[1]),
        parts: BOAT,
        foot: 0,
      },
    ];
    // der Biber taucht hinter dem Schiffchen auf und wieder ab (beim Anlanden, gut eine Sekunde)
    const r = (t - b.landed) / (LAND_TICKS + 6);
    if (r < 1 && !still(at)) {
      const [bx, by] = [end.at[0] - (lx - end.at[0]) * 0.6, end.at[1] - (ly - end.at[1]) * 0.6];
      out.push({
        id: `${id}:biber`,
        key: 'wald:biber:stupst',
        x: bx - 0.5,
        y: by - 0.5,
        z: end.at[2] - 0.45 + 0.35 * arc(r),
        dir: dirOf(lx - end.at[0], ly - end.at[1]),
        parts: WALD_FINE_MODELS.biber,
        foot: 0,
      });
    }
    return out;
  });
}

/**
 * Welle im Wasser neben dem Stapel, wenn ein Schiffchen losschwimmt oder der Stapel nur wackelt, und vor dem Landeplatz,
 * wenn die Figur darauf tritt
 */
export function rippleBodies(world: World, a: Answer, at: RideAt): RideBody[] {
  const p = still(at) ? 0.5 : a.p;
  const water = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].find(([dx, dy]) => world.cell(a.x + dx!, a.y + dy!).ground === 'water');
  if (!water) return [];
  const r = 0.12 + 0.3 * p;
  const t = 0.04;
  const [s, top] = C.stone;
  return [
    {
      id: `wald:welle:${a.x},${a.y}`,
      key: `wald:welle:${Math.round(r * 20)}`,
      x: a.x + water[0]!,
      y: a.y + water[1]!,
      z: 0.81,
      dir: 's',
      parts: [
        [-r, -r, 0, 2 * r, t, 0.01, s, top],
        [-r, r - t, 0, 2 * r, t, 0.01, s, top],
        [-r, -r, 0, t, 2 * r, 0.01, s, top],
        [r - t, -r, 0, t, 2 * r, 0.01, s, top],
      ],
      foot: 0,
    },
  ];
}
