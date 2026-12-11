// Aussehen der Dinge der Wald-Welt, gleich für 2D und 3D (Quader `Box`, Entwurf „Feine Grafik“, Blöcke 8 × 8). Aufgabe 1
// (Grundriss, #147): Stamm und Wurzeln des Riesenbaums und der Wurzelbogen (Rinde), die Rinde des hohlen Baumfußes am
// Waldbett, Trittsteine mit Moos und der Biberdamm aus Ästen. Seit Aufgabe 2 das Tannendickicht am Rand in
// mitwachsen-wald-rand-look.ts (es fragt die Welt nach seinen offenen Seiten), seit Aufgabe 3 der Stamm samt
// Spechtlöchern, Krone und Baumhaus in mitwachsen-wald-baum-look.ts, seit Aufgabe 4 die Biberburg im Teich und der
// hohle Weidenstumpf an den Trittsteinen (die Lieblingsorte von Biber und Waschbär). Jedes Ding bleibt in seinem Feld (die Spechtlöcher
// als Plättchen vor dem Stamm, Krone und Baumhaus über mehrere Reihen: `waldWide`); nichts ist rot. Rein (ohne DOM und Three.js), Teil des Welt-Pakets der Wald-Welt.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“)

import type { Fine } from '../../../../lib/games/front';
import { WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import type { Cell, Deco } from '../../mitwachsen-cell';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { trunkBoxes } from './mitwachsen-wald-baum-look';

const RINDE: Fine = { skin: 'rinde' };
/** Die vier Nachbarn eines Felds [dx, dy] und die vier Ecken */
const SIDES = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const CORNERS = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
] as const;
const HOLZ: Fine = { skin: 'holz' };
const STEIN: Fine = {};

/** Liegt an (x, y) ein Stück des Riesenbaums: Stamm, Wurzel oder Wurzelbogen? */
const ofTree = (world: World, x: number, y: number) => {
  const d = world.cell(x, y).deco;
  return d === 'riesenstamm' || d === 'wurzel' || d === 'wurzelbogen';
};

/**
 * Eine Wurzel (seit Aufgabe 5 begehbar, Rückmeldung des Vaters vom 11.12.2026): ein flacher, runder Strang aus Rinde
 * schräg oder gerade durch das Feld, in der Richtung zum nächsten Stück des Baums (Stamm, Wurzel, Bogen), am Stamm etwas
 * dicker; obenauf ein Fleck Moos. Höchstens `ROOT_TOP` hoch, so verschwinden nur die Sohlen der Figur darin, wenn sie
 * darüber läuft. Der Fuß des Wurzelbogens (fest) steigt dagegen bis an den Bogen
 */
export const ROOT_TOP = 0.3;
function rootBoxes(c: Cell, x: number, y: number, world: World): Box[] {
  const [side, top] = C.bark;
  if (c.solid) return kneeBoxes(c, x, y, world);
  const near = [...SIDES, ...CORNERS].some(([dx, dy]) => world.cell(x + dx, y + dy).deco === 'riesenstamm');
  // Richtung des Strangs: zum Stamm, sonst zum nächsten Stück des Baums, gerade vor schräg
  const toward = (d: string | null) => [...SIDES, ...CORNERS].find(([dx, dy]) => world.cell(x + dx, y + dy).deco === d);
  const [dx, dy] = toward('riesenstamm') ?? toward('wurzelbogen') ?? toward('wurzel') ?? [1, 0];
  const [lo, hi] = near ? [0.18, ROOT_TOP - 0.18] : [0.13, 0.11];
  const out: Box[] = [];
  for (const t of [-0.28, -0.093, 0.093, 0.28]) {
    const [mx, my] = [x + 0.5 + dx * t, y + 0.5 + dy * t];
    out.push([mx - 0.22, my - 0.22, c.h, 0.44, 0.44, lo, side, top, undefined, RINDE]);
    out.push([mx - 0.13, my - 0.13, c.h + lo, 0.26, 0.26, hi, side, top, undefined, RINDE]);
  }
  out.push([x + 0.44, y + 0.44, c.h + lo + hi, 0.14, 0.12, 0.02, C.moss, C.moss, undefined, STEIN]);
  return out;
}

/** Läuft der Wurzelbogen an (x, y) quer im Bild (seine Nachbarn links oder rechts gehören zum Baum)? */
const across = (world: World, x: number, y: number) => ofTree(world, x - 1, y) || ofTree(world, x + 1, y);

/** Unterkante und Dicke des Wurzelbogens über dem Durchgang (die Figur ist 1,5 Blöcke hoch) */
const ARCH = { z: 1.6, d: 0.35 } as const;

/**
 * Fuß des Wurzelbogens (fest): Die große Wurzel steigt neben dem Durchgang dick aus dem Boden bis an den Bogen, oben
 * schmaler (`see`: vor einem Körper dahinter durchsichtig)
 */
function kneeBoxes(c: Cell, x: number, y: number, world: World): Box[] {
  const [side, top] = C.bark;
  const along = across(world, x, y);
  const [w, d] = along ? [1, 0.6] : [0.6, 1];
  const [ox, oy] = along ? [0, 0.2] : [0.2, 0];
  return [
    [x + 0.05, y + 0.05, c.h, 0.9, 0.9, 0.8, side, top, undefined, RINDE],
    [x + ox, y + oy, c.h + 0.8, w, d, ARCH.z + ARCH.d - 0.8, side, top, 'see', RINDE],
  ];
}

/**
 * Wurzelbogen: Die Wurzel hebt sich vom Boden, ein Bogen aus Rinde hoch über dem Durchgang (begehbar darunter), entlang
 * der Wurzel von Fuß zu Fuß; oben ein Streifen Moos
 */
function archBoxes(c: Cell, x: number, y: number, world: World): Box[] {
  const [side, top] = C.bark;
  const z = c.h + ARCH.z;
  return across(world, x, y)
    ? [
        [x, y + 0.3, z, 1, 0.4, ARCH.d, side, top, 'see', RINDE],
        [x + 0.1, y + 0.4, z + ARCH.d, 0.8, 0.2, 0.04, C.moss, C.moss, 'see', STEIN],
      ]
    : [
        [x + 0.3, y, z, 0.4, 1, ARCH.d, side, top, 'see', RINDE],
        [x + 0.4, y + 0.1, z + ARCH.d, 0.2, 0.8, 0.04, C.moss, C.moss, 'see', STEIN],
      ];
}

/** Rinde des hohlen Baumfußes: eine hohe Wand aus Rinde, oben mit Moos */
function footBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.bark;
  return [
    [x, y, c.h, 1, 1, 2.2, side, top, undefined, RINDE],
    [x + 0.1, y + 0.1, c.h + 2.2, 0.8, 0.8, 0.15, C.moss, C.moss, undefined, STEIN],
  ];
}

/** Trittstein: ein flacher grauer Stein mit Moos, knapp über dem Wasser */
function stoneBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.stone;
  return [
    [x + 0.1, y + 0.1, c.h - 0.1, 0.8, 0.8, 0.12, side, top, undefined, STEIN],
    [x + 0.3, y + 0.2, c.h + 0.02, 0.3, 0.25, 0.04, C.moss, C.moss, undefined, STEIN],
  ];
}

/** Biberdamm: drei Äste quer, dazwischen Zweige */
function damBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.log;
  return [0, 1, 2].map((i): Box => [x, y + 0.1 + i * 0.3, c.h - 0.05, 1, 0.22, 0.12, side, top, undefined, HOLZ]);
}

/**
 * Biberburg: ein runder Haufen aus Ästen über ihren 2 × 2 Feldern, mitten im Wasser. Jedes Feld zeichnet sein Viertel:
 * Die Mitte des Haufens liegt an der Ecke, an der die anderen Felder der Burg anstoßen (allein: in der Mitte des Felds).
 * Lagen aus Ästen, nach oben schmaler, dazu quer liegende Zweige am Rand; Holz in den Farben des Biberdamms, nichts rot
 */
function burgBoxes(c: Cell, x: number, y: number, world: World): Box[] {
  const burg = (dx: number, dy: number) => world.cell(x + dx, y + dy).deco === 'biberburg';
  const sx = burg(1, 0) ? 1 : burg(-1, 0) ? -1 : 0;
  const sy = burg(0, 1) ? 1 : burg(0, -1) ? -1 : 0;
  const [cx, cy] = [x + 0.5 + sx * 0.5, y + 0.5 + sy * 0.5]; // Mitte des Haufens
  const [side, top] = C.log;
  const z0 = c.h - 0.1; // steht im Wasser, die Spitze gut eine halbe Stufe über dem Ufer
  /** ein Quadrat um die Mitte mit halber Breite `r`, auf das eigene Feld beschnitten */
  const layer = (r: number, z: number, d: number, s: string, t: string): Box | null => {
    const [x0, x1] = [Math.max(x, cx - r), Math.min(x + 1, cx + r)];
    const [y0, y1] = [Math.max(y, cy - r), Math.min(y + 1, cy + r)];
    return x1 - x0 > 0.01 && y1 - y0 > 0.01 ? [x0, y0, z, x1 - x0, y1 - y0, d, s, t, undefined, HOLZ] : null;
  };
  const one = sx === 0 && sy === 0;
  const k = one ? 0.5 : 1; // allein halb so groß, damit alles im Feld bleibt
  const heap = [
    layer(0.95 * k, z0, 0.5, side, top),
    layer(0.8 * k, z0 + 0.5, 0.45, top, side),
    layer(0.6 * k, z0 + 0.95, 0.4, side, top),
    layer(0.35 * k, z0 + 1.35, 0.35, top, side),
  ].filter((b): b is Box => b !== null);
  // zwei Zweige auf dem untersten Absatz, außen am Haufen (längs der Kante, die von der Mitte weg zeigt)
  const lx = sx > 0 ? x + 0.04 : x + 0.84;
  const ly = sy > 0 ? y + 0.04 : y + 0.84;
  const twigs: Box[] = [
    [lx, y + 0.1, z0 + 0.5, 0.12, 0.8, 0.08, top, top, undefined, HOLZ],
    [x + 0.1, ly, z0 + 0.5, 0.8, 0.12, 0.08, side, top, undefined, HOLZ],
  ];
  return [...heap, ...twigs];
}

/**
 * Hohler Weidenstumpf: ein dicker Stumpf aus Rinde, oben offen mit dunklem Inneren und Moos am Rand, vorn zum Bach die
 * dunkle Öffnung (dort schaut der Waschbär heraus). Der Bach ist das nächste Wasser in einer der vier Richtungen
 * (höchstens drei Felder weit), sonst zeigt die Öffnung nach vorn (+y)
 */
function stumpBoxes(c: Cell, x: number, y: number, world: World): Box[] {
  const [side, top] = C.bark;
  const wet = (dx: number, dy: number) =>
    [1, 2, 3].findIndex((n) => world.cell(x + dx * n, y + dy * n).ground === 'water');
  const near = SIDES.map(([dx, dy]) => ({ dx, dy, n: wet(dx, dy) }))
    .filter((s) => s.n >= 0)
    .sort((a, b) => a.n - b.n)[0];
  const [dx, dy] = near ? [near.dx, near.dy] : [0, 1];
  const H = 1.1;
  // die Öffnung als dunkles Plättchen außen an der Seite zum Bach, mit hellerem Rand darüber
  const [ow, oh] = [0.36, 0.55];
  const open: Box[] =
    dx !== 0
      ? [
          [dx > 0 ? x + 0.9 : x + 0.05, y + 0.5 - ow / 2, c.h, 0.05, ow, oh, C.hole, C.hole, undefined, STEIN],
          [
            dx > 0 ? x + 0.9 : x + 0.05,
            y + 0.5 - ow / 2 - 0.04,
            c.h + oh,
            0.05,
            ow + 0.08,
            0.06,
            C.holeRim,
            C.holeRim,
            undefined,
            STEIN,
          ],
        ]
      : [
          [x + 0.5 - ow / 2, dy > 0 ? y + 0.9 : y + 0.05, c.h, ow, 0.05, oh, C.hole, C.hole, undefined, STEIN],
          [
            x + 0.5 - ow / 2 - 0.04,
            dy > 0 ? y + 0.9 : y + 0.05,
            c.h + oh,
            ow + 0.08,
            0.05,
            0.06,
            C.holeRim,
            C.holeRim,
            undefined,
            STEIN,
          ],
        ];
  return [
    [x + 0.1, y + 0.1, c.h, 0.8, 0.8, H, side, top, undefined, RINDE],
    // oben hohl: dunkles Inneres, ringsum ein Rand aus Moos
    [x + 0.25, y + 0.25, c.h + H, 0.5, 0.5, 0.02, C.hole, C.hole, undefined, STEIN],
    [x + 0.1, y + 0.1, c.h + H, 0.8, 0.15, 0.08, C.moss, C.moss, undefined, STEIN],
    [x + 0.1, y + 0.75, c.h + H, 0.8, 0.15, 0.08, C.moss, C.moss, undefined, STEIN],
    [x + 0.1, y + 0.25, c.h + H, 0.15, 0.5, 0.08, C.moss, C.moss, undefined, STEIN],
    [x + 0.75, y + 0.25, c.h + H, 0.15, 0.5, 0.08, C.moss, C.moss, undefined, STEIN],
    ...open,
  ];
}

const LOOKS: Partial<Record<Deco, (c: Cell, x: number, y: number, world: World) => Box[]>> = {
  riesenstamm: (c, x, y, world) => trunkBoxes(world, c, x, y),
  wurzel: rootBoxes,
  wurzelbogen: archBoxes,
  baumfuss: footBoxes,
  trittstein: stoneBoxes,
  biberdamm: damBoxes,
  biberburg: burgBoxes,
  weidenstumpf: stumpBoxes,
};

/** Die Deko-Arten, die nur die Wald-Welt zeichnet */
export const WALD_DECOS = Object.keys(LOOKS) as Deco[];

/**
 * Dinge der Wald-Welt je Deko-Art, sonst null (der Stamm des Riesenbaums fragt `world` nach seinen Spechtlöchern, die
 * Biberburg nach ihren anderen Feldern, der Weidenstumpf nach dem Bach)
 */
export function waldBoxes(world: World, c: Cell, x: number, y: number): readonly Box[] | null {
  return (c.deco && LOOKS[c.deco]?.(c, x, y, world)) || null;
}
