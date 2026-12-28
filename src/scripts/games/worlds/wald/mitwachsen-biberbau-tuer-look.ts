// Die Tür zum Biberbau im Bild (#255 X6b), gleich für 2D und 3D – rein, ohne DOM und Three.js: der runde Eingang aus
// Stöcken am Ufer vor der Biberburg, als Körper (`View2D.bodies`, wie die Ofenklappe der Glutküche und das
// Aufzug-Wölkchen). Eigene Form: eine runde, niedrige Kuppel aus Stöcken in drei Brauntönen, kreuz und quer gelegt, oben
// ein Büschel Moos, vorn zum Ufer hin ein runder Eingang.
// - Schlafend: Der Eingang ist mit einem Gitter aus Zweigen zu, dahinter dunkel, kein Gold.
// - Wach (über Schlaf, Tür-Kette #255 K2; Hub-Seite: „Wach liegt davor ein goldener Trittstein, darüber der weiße
//   Stern“): Das Gitter ist fort, im runden Eingang glimmt warmes Bernsteinlicht (nie Gold), davor auf den zwei Feldern
//   vor dem Eingang ein flacher goldener Trittstein (Gold ist Aktion: Hier geht es hinein), darüber der weiße Wach-Stern
//   wie an jeder wachen Tür (mitwachsen-inside-stern.ts).
// Nur mit dem Schalter `BIBERBAU_LIVE` (sonst gibt es keine Tür, `eingangOn`). Wo er sitzt, sagt die Tür, die die Welt
// gemeldet hat (`World.insides`, `eingangOf`), nicht ein zweites Rechnen. Stumm: Den Ton der wachen Tür spielt der Kern
// als Antwort, wenn Jonas hineingeht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Tür und Zone 1 (#255 X6b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import type { Dir, Fine, Part } from '../../../../lib/games/front';
import { starStep, sternParts } from '../../mitwachsen-inside-stern';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { eingangOn, eingangWach, type Eingang } from './mitwachsen-biberbau-tuer';

const STEP: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const BACK: Readonly<Record<Dir, Dir>> = { n: 's', s: 'n', e: 'w', w: 'e' };

/** Farben des Eingangs: Stöcke in drei Brauntönen, Moos, das Dunkel dahinter, Bernsteinlicht (kein Gold) */
export const EINGANG_COLORS = {
  stick: '#7a5030',
  stickTop: '#9a6a40',
  stickDark: '#5e3c22',
  stickLight: '#b0804e',
  moss: '#6f9446',
  mossTop: '#88ad58',
  hole: '#2e1e14',
  amber: '#e09a4a',
  amberCore: '#f6c27e',
  twig: '#8a6038',
} as const;
const C = EINGANG_COLORS;
const WOOD: Fine = { skin: 'holz' };
const GLOW: Fine = { halo: true, noShadow: true };

/** Maße der Kuppel (Felder): so breit quer, so tief, so hoch, die Mitte so weit hinter der Reihe des Eingangs */
export const KUPPEL = { wide: 2.1, deep: 1.5, high: 1.25, back: 0.15 } as const;
/** Der runde Eingang vorn: Halbmesser, Höhe seiner Mitte über dem Boden */
export const LOCH = { r: 0.42, z: 0.48 } as const;
/**
 * Der goldene Trittstein vor dem wachen Eingang: so weit vor der Reihe, so breit, so tief, so hoch. Ein eigener Körper auf
 * der Reihe davor: Hinge er an der Kuppel, malte 2D die Reihe davor erst danach und deckte ihn zu
 */
export const TRITTSTEIN = { out: 1.0, wide: 1.3, deep: 0.7, high: 0.07 } as const;
/** Wo der Wach-Stern schwebt: so hoch über dem Boden, ein Stück vor der Kuppel (über dem Eingang) */
export const STERN_AT = { out: 0.4, z: 2.0 } as const;

/** Ein Quader um die Mitte (vorn `f`, rechts `r`), unten `z`, Länge `lf` (vorn–hinten), Breite `wr`, Höhe `h` */
const bx = (
  f: number,
  r: number,
  z: number,
  lf: number,
  wr: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
): Part => [f - lf / 2, r - wr / 2, z, lf, wr, h, color, top ?? color, undefined, fine];

/**
 * Die Kuppel aus Stöcken (vorn heißt hinaus zum Ufer, zur Mitte der Kuppel `KUPPEL.back` dahinter): fünf Lagen, nach
 * oben schmaler, in jeder Lage Stöcke abwechselnd quer und längs (eine feste Reihe, kein Zufall), oben ein Büschel Moos
 */
export function kuppelParts(): Part[] {
  const out: Part[] = [];
  const { wide, deep, high, back } = KUPPEL;
  const layers = 5;
  for (let i = 0; i < layers; i++) {
    const k = 1 - (i / layers) ** 1.6; // rund: unten breit, oben schmal
    const [w, d] = [wide * k, deep * k];
    const z = (high / layers) * i;
    const h = high / layers;
    const tones = [C.stick, C.stickDark, C.stickLight] as const;
    const tone = tones[i % 3]!;
    // der Kern der Lage, dazu je Lage zwei Stöcke quer und einer längs, die ein wenig herausstehen
    out.push(bx(-back, 0, z, d, w, h, tone, C.stickTop, WOOD));
    const sway = i % 2 ? 0.12 : -0.12;
    out.push(bx(-back + d * 0.25, sway, z + h * 0.55, 0.08, w + 0.18, 0.07, C.stickDark, C.stickLight, WOOD));
    out.push(bx(-back - d * 0.25, -sway, z + h * 0.3, 0.08, w + 0.14, 0.07, C.stickLight, C.stickTop, WOOD));
    out.push(bx(-back, sway * 3, z + h * 0.7, d + 0.16, 0.08, 0.07, C.stick, C.stickTop, WOOD));
  }
  // das Büschel Moos obenauf
  out.push(bx(-back - 0.05, 0.15, high, 0.5, 0.6, 0.1, C.moss, C.mossTop));
  out.push(bx(-back + 0.1, -0.2, high - 0.05, 0.3, 0.35, 0.12, C.moss, C.mossTop));
  return out;
}

/**
 * Der runde Eingang vorn an der Kuppel, in sechs Reihen (rund wie die Ofenklappe der Glutküche): schlafend dunkel mit
 * einem Gitter aus Zweigen davor, wach warmes Bernsteinlicht mit einem helleren Kern
 */
export function lochParts(wach: boolean): Part[] {
  const out: Part[] = [];
  const front = -KUPPEL.back + (KUPPEL.deep * (1 - (1 / 5) ** 1.6)) / 2; // die Vorderseite der untersten Lagen
  const rows = 6;
  for (let i = 0; i < rows; i++) {
    const dz = -LOCH.r + ((2 * LOCH.r) / rows) * (i + 0.5);
    const half = Math.sqrt(LOCH.r * LOCH.r - dz * dz);
    const z = LOCH.z + dz - LOCH.r / rows;
    out.push(
      wach
        ? bx(front + 0.02, 0, z, 0.06, 2 * half, (2 * LOCH.r) / rows, C.amber, C.amberCore, GLOW)
        : bx(front + 0.02, 0, z, 0.06, 2 * half, (2 * LOCH.r) / rows, C.hole, C.hole),
    );
  }
  if (wach) out.push(bx(front + 0.05, 0, LOCH.z - 0.15, 0.04, 0.3, 0.3, C.amberCore, C.amberCore, GLOW));
  else {
    // das Gitter aus Zweigen: zwei quer, zwei hoch
    for (const dz of [-0.15, 0.15])
      out.push(bx(front + 0.07, 0, LOCH.z + dz, 0.05, 2 * LOCH.r, 0.05, C.twig, C.stickLight));
    for (const dr of [-0.17, 0.17])
      out.push(bx(front + 0.07, dr, LOCH.z - LOCH.r + 0.04, 0.05, 0.05, 2 * LOCH.r - 0.08, C.twig, C.stickLight));
  }
  return out;
}

/** Der goldene Trittstein vor dem wachen Eingang: flach auf den zwei Feldern davor (Gold ist Aktion: hier hinein) */
export function trittsteinParts(): Part[] {
  const T = TRITTSTEIN;
  return [bx(0, 0, 0, T.deep, T.wide, T.high, GOLD.side, GOLD.top)];
}

/**
 * Der Eingang einer Welt, wie sie ihn gemeldet hat: die Tür des Biberbaus (`World.insides`), Blick hinein gegen
 * `outward`; ohne Tür (Schalter aus, Paket noch nicht da) undefined. Eine Quelle für Bau, Regeln und Bild
 */
export function eingangOf(world: Pick<World, 'insides'>): Eingang | undefined {
  const way = world.insides?.get('biberbau');
  return way && { gate: way.gate, porch: way.porch, inward: BACK[way.outward] };
}

/** Der Eingang je Bild: schlafend oder wach, wach dazu Trittstein und Wach-Stern (alles nur mit `BIBERBAU_LIVE`) */
export function eingangBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!eingangOn()) return [];
  const e = eingangOf(world);
  if (!e) return [];
  const wach = eingangWach(state.packs, state.age);
  const face = BACK[e.inward]; // der Eingang schaut hinaus zum Ufer
  const [g0, g1] = e.gate as [Point, Point];
  const mid: [number, number] = [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2];
  const z = world.cell(...g0).h;
  const kuppel: RideBody = {
    id: 'wald:biberbau',
    key: `wald:biberbau:${wach}`,
    x: mid[0],
    y: mid[1],
    z,
    dir: face,
    parts: [...kuppelParts(), ...lochParts(wach)],
    foot: 0,
    fixed: true,
    landmark: true,
  };
  if (!wach) return [kuppel];
  const [fx, fy] = STEP[face];
  const still = at.reduced || !!at.calm;
  const step = starStep(at.now, still, 600);
  const star: RideBody = {
    id: 'wald:biberbau-stern',
    key: `wald:biberbau-stern:${step}`,
    x: mid[0] + fx * STERN_AT.out,
    y: mid[1] + fy * STERN_AT.out,
    z: z + STERN_AT.z,
    dir: face,
    parts: sternParts(step),
    foot: 0,
    fixed: true,
    landmark: true,
  };
  const tritt: RideBody = {
    id: 'wald:biberbau-tritt',
    key: 'wald:biberbau-tritt',
    x: mid[0] + fx * TRITTSTEIN.out,
    y: mid[1] + fy * TRITTSTEIN.out,
    z: world.cell(g0[0] + fx, g0[1] + fy).h,
    dir: face,
    parts: trittsteinParts(),
    foot: 0,
    fixed: true,
    landmark: true,
  };
  return [kuppel, tritt, star];
}
