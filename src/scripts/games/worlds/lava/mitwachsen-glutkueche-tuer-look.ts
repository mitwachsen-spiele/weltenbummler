// Die Tür zur Glutküche im Bild (#255 X4b), gleich für 2D und 3D – rein, ohne DOM und Three.js: die runde Ofenklappe am
// Westfuß des Kochtopfbergs, als Körper (`View2D.bodies`, wie der Spalt zur Eisgrotte). Eigene Formen; Gold nur am
// Griff der wachen Klappe (dort geht man hinein, Gold ist Aktion), kein Rot.
// - Schlafend: ein kleines Ofenhaus aus Terrakotta mit einem Bogen aus Cremekacheln (hell vor dem dunklen Berg), darin die runde Klappe aus Kupfer, zu, der Griff aus
//   dunklem Kupfer; kein Licht.
// - Wach (über Schlaf, Tür-Kette #255 K2; Hub-Seite: „halb offen mit warmem Licht, der Griff golden“): Die Klappe steht
//   halb offen (an der linken Angel schräg nach vorn geschwenkt), dahinter warmes Licht in Honig und Creme (weicher
//   Schein), davor ein warmer Schimmer auf den Platten; der Griff golden. Über der Klappe der weiße Wach-Stern wie an jeder
//   wachen Tür (mitwachsen-inside-stern.ts).
// Die Platten über die Lava (`PLATTE_CELL`) liegen auf der Höhe der Lava; in 2D zeichnet die Welt dort keinen Block
// (Boden auf Höhe 0 ist sonst Himmel), darum legt `platteBox` eine flache, helle Basaltplatte hin wie die des Rundwegs; in
// 3D zeichnet die Welt sie selbst.
// - Das Andenken (#255 X4d, Hub-Seite: „draußen der bunte Ring“; Entscheidung vom 24.12.2026: „je Geheimort genau ein
//   kleines bleibendes Zeichen in der Welt (… bunter Ring …), aber kein neues Tier“): Hat Jonas drinnen die
//   Geburtstagssuppe gekocht (`keepsakes`), schwebt für immer ein bunter Ring aus Wölkchen in Honig, Rosa, Lila,
//   Himmelblau, Mint und Pfirsich um den Hals des Kochtopfbergs, wie eine Kette, die der Berg sich umgelegt hat: über
//   dem Ofenhaus und dem Wach-Stern, frei um die dritte Stufe. Review X4d: Knapp über dem Krater (7,6 hoch) lag er in 3D
//   immer über dem Bild (die Kamera draußen zeigt den Berg nur bis etwa 3 hoch, von der Klappe wie vom Ufer); so tief
//   sieht man ihn in 3D und in 2D. Er wiegt sich langsam auf und ab (nach der Uhr, drei Stufen; bei reduzierter Bewegung
//   still). Nur Bild, kein Feld ändert sich, kein Tier, kein Ton.
// - Pünktchen wartet (#255 X4e, Hub-Seite „Hinein“: „liegt morgens Pünktchen mit einem Kochlöffel … Pünktchen bringt
//   Jonas bis an die Ofenklappe und wartet draußen“): Solange die Klappe wach ist und Jonas noch nie drin war
//   (`punktAnDerKlappe`), sitzt Pünktchen auf der rechten Reihe der Platten, eine Platte vor der Klappe (`punktSitz`,
//   frei von Klappe und Ofenhaus; die linke Reihe bleibt frei bis hinein), so groß wie am Bett, schaut zu Jonas, ein
//   hölzerner Kochlöffel steht aufrecht neben ihm. Läuft Jonas in ihn, antwortet er wie am warmen Stein
//   (`punktKlappeMeet`). Danach sitzt er wieder auf seinem warmen Stein am Bett (nie zweimal zu sehen).
// Nur mit dem Schalter `GLUTKUECHE_LIVE` (sonst gibt es die Klappe nicht, `ofenklappeOn`). Wo sie sitzt, sagt die Tür, die
// die Welt gelegt hat (`World.insides`, `ofenklappeOf`), nicht ein zweites Rechnen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Glutküche: Tür und Zone 1 (#255 X4b)“ und „Glutküche: Zone 4
// und die Geschichte (#255 X4d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { GLUTKUECHE_RING } from '../../../../data/games/mitwachsen-geheimorte';
import { GOLD } from '../../../../data/games/mitwachsen-portals';
import type { Dir, Fine, Part } from '../../../../lib/games/front';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Cell } from '../../mitwachsen-cell';
import { dirTo } from '../../mitwachsen-free';
import { trailOf } from '../../mitwachsen-ground-2d';
import type { Box } from '../../mitwachsen-view';
import { starStep, sternParts } from '../../mitwachsen-inside-stern';
import { keepsakes } from '../../mitwachsen-stage-door';
import { BERG_AT } from './mitwachsen-lava-berg-look';
import { lavaField } from './mitwachsen-lava-wetter';
import {
  ofenklappeOn,
  ofenklappeWach,
  punktAnDerKlappe,
  punktSitz,
  type Ofenklappe,
} from './mitwachsen-glutkueche-tuer';
import { KEEPER_PARTS } from './mitwachsen-puenktchen-look';

/**
 * Farben der Tür: Basalt des Ofenhauses, Kupfer der Klappe (schlafend dunkler), Licht drinnen, Schimmer, der Griff
 * (schlafend dunkles Kupfer, wach Gold); kein Rot
 */
export const KLAPPE_COLORS = {
  stone: '#b8643a',
  stoneTop: '#d98a5a',
  arch: '#f3dcc0',
  copper: ['#a8642e', '#d0843e'],
  copperTop: ['#c47a3a', '#e8a060'],
  rim: '#6e4a32',
  inside: '#2a1c16',
  light: '#ffd9a0',
  lightCore: '#fff3d8',
  shimmer: '#ffcf8a',
  handle: ['#5e3e2a', GOLD.side],
  handleTop: ['#6e4a32', GOLD.top],
} as const;
const C = KLAPPE_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };
const STONE: Fine = { skin: 'sandstein' };
const PLATE: Fine = { skin: 'metall' };

/** Ein Quader im Körper (Blick nach vorn, zu den Platten): vorn, rechts, unten, tief, breit, hoch */
const q = (
  f: number,
  r: number,
  z: number,
  d: number,
  w: number,
  h: number,
  color: string,
  top?: string,
  fine?: Fine,
): Part => [f, r, z, d, w, h, color, top ?? color, undefined, fine];

/**
 * Maße (Felder, um die Mitte der zwei Felder der Klappe, vorn zu den Platten): das Ofenhaus `depth` tief, 2 breit, `h`
 * hoch, mit Bogen; die runde Öffnung mit Halbmesser `r`, Mitte auf `z` über dem Fuß
 */
export const KLAPPE = { depth: 0.7, h: 1.9, r: 0.62, z: 0.85 } as const;

/** Halbe Breite einer runden Scheibe (Halbmesser `r`) in der Höhe `dz` über oder unter ihrer Mitte */
const chord = (r: number, dz: number) => Math.sqrt(Math.max(0, r * r - dz * dz));

/** Reihen einer runden Scheibe von unten nach oben: Mitte der Reihe über der Mitte der Scheibe, halbe Breite, Höhe */
function rows(r: number, n = 6): { dz: number; half: number; h: number }[] {
  const h = (2 * r) / n;
  return Array.from({ length: n }, (_, i) => {
    const dz = -r + h * (i + 0.5);
    return { dz, half: chord(r, dz), h };
  });
}

/**
 * Das Ofenhaus mit der runden Klappe (zwei Felder breit). Schlafend ist die Klappe zu (eine runde Scheibe aus Kupfer
 * vor der Öffnung, der Griff dunkel); wach steht sie halb offen, an der linken Angel schräg nach vorn geschwenkt, innen
 * leuchtet warmes Licht, davor ein Schimmer, der Griff golden
 */
export function klappeParts(wach: boolean): Part[] {
  const i = wach ? 1 : 0;
  const { depth, h, r, z } = KLAPPE;
  const front = -0.5 + depth; // Vorderseite des Ofenhauses
  const out: Part[] = [
    // das Ofenhaus: unten breit, oben ein runder Bogen aus zwei schmaleren Lagen; hinten an den Berg gelehnt
    q(-0.5, -1, 0, depth, 2, h * 0.62, C.stone, C.stoneTop, STONE),
    q(-0.5, -0.86, h * 0.62, depth - 0.05, 1.72, h * 0.22, C.stone, C.stoneTop, STONE),
    q(-0.5, -0.6, h * 0.84, depth - 0.1, 1.2, h * 0.16, C.stone, C.stoneTop, STONE),
  ];
  // der helle Bogen aus Steinen um die Öffnung (ein Rand, eine Reihe größer als die Öffnung)
  for (const row of rows(r + 0.1, 8)) {
    const zz = z + row.dz - row.h / 2;
    out.push(q(front - 0.02, -row.half, zz, 0.04, 0.1, row.h, C.arch));
    out.push(q(front - 0.02, row.half - 0.1, zz, 0.04, 0.1, row.h, C.arch));
  }
  // die Öffnung: innen dunkel (schlafend) oder warmes Licht (wach)
  for (const row of rows(r)) {
    const zz = z + row.dz - row.h / 2;
    out.push(
      q(
        front - 0.04,
        -row.half,
        zz,
        0.05,
        2 * row.half,
        row.h,
        wach ? C.light : C.inside,
        undefined,
        wach ? GLOW : undefined,
      ),
    );
  }
  if (!wach) {
    // die Klappe zu: eine runde Scheibe aus Kupfer vor der Öffnung, ein Rand, Nieten, der Griff dunkel
    for (const row of rows(r - 0.04)) {
      const zz = z + row.dz - row.h / 2;
      out.push(q(front, -row.half, zz, 0.08, 2 * row.half, row.h, C.copper[i], C.copperTop[i], PLATE));
    }
    out.push(q(front + 0.08, -r * 0.55, z - 0.02, 0.02, r * 1.1, 0.04, C.rim));
    out.push(q(front + 0.08, 0.2, z - 0.1, 0.1, 0.14, 0.2, C.handle[i], C.handleTop[i]));
    return out;
  }
  // wach: der Kern des Lichts, davor ein warmer Schimmer auf den Platten
  out.push(q(front - 0.03, -r * 0.4, z - r * 0.4, 0.05, r * 0.8, r * 0.8, C.lightCore, C.lightCore, GLOW));
  out.push(q(front, -0.6, 0, 0.5, 1.2, 0.012, C.shimmer, C.shimmer, GLOW));
  // die Klappe halb offen: an der linken Angel (links an der Öffnung) etwa 45° nach vorn geschwenkt, als vier schräge
  // Stücke der runden Scheibe (jedes so hoch wie die Scheibe an seiner Stelle)
  const seg = (2 * (r - 0.04)) / 4;
  for (let k = 0; k < 4; k++) {
    const s = seg * (k + 0.5); // Abstand von der Angel entlang der Klappe
    const across = -(r - 0.04) + s; // wo das Stück zu ist (quer über der Öffnung)
    const half = chord(r - 0.04, across);
    const f = front + s * 0.7;
    const rr = -r + s * 0.7;
    out.push(
      q(f - seg * 0.4, rr - seg * 0.4, z - half, seg * 0.8, seg * 0.8, 2 * half, C.copper[i], C.copperTop[i], PLATE),
    );
  }
  // der goldene Griff am freien Ende der Klappe
  out.push(
    q(
      front + 2 * (r - 0.04) * 0.7,
      -r + 2 * (r - 0.04) * 0.7 - 0.07,
      z - 0.1,
      0.12,
      0.14,
      0.2,
      C.handle[i],
      C.handleTop[i],
    ),
  );
  return out;
}

/** So dick ist eine Platte über der Lava in 2D (Felder, unter der Höhe 0), wie ein flacher Stein im Glutsee */
export const PLATTE_DICKE = 0.3;

/**
 * Eine Platte des Wegs zur Ofenklappe in 2D (`View2D.ground` der Lava-Welt): ein flacher Quader aus hellem Basalt bis
 * zur Höhe der Lava; sonst nichts (null)
 */
export function platteBox(c: Cell, x: number, y: number): Box | null {
  if (!c.trail || c.h !== 0 || c.biome !== 'lava' || c.ground !== 'basalt') return null;
  const t = trailOf(c);
  return [x, y, -PLATTE_DICKE, 1, 1, PLATTE_DICKE, t.side, t.top];
}

/** Holz des Kochlöffels: hell, damit er sich vom schokobraunen Pünktchen und den dunklen Platten abhebt; kein Gold */
export const LOEFFEL_HOLZ = { side: '#d8a870', top: '#ecc894' } as const;

/**
 * Der Kochlöffel neben Pünktchen (vorn ist +x, Pünktchen schaut so): Er steht aufrecht rechts neben ihm, frei vom Körper,
 * die Kelle oben, als hielte er ihn (Review X4e: flach am Boden unter ihm sah man ihn weder über der Schulter noch in 2D)
 */
export const LOEFFEL_PARTS: readonly Part[] = [
  [0.02, 0.4, 0, 0.08, 0.08, 0.6, LOEFFEL_HOLZ.side, LOEFFEL_HOLZ.top], // Stiel
  [-0.05, 0.34, 0.56, 0.22, 0.2, 0.26, LOEFFEL_HOLZ.side, LOEFFEL_HOLZ.top], // Kelle
];

/** Pünktchen mit dem Kochlöffel (Blick nach vorn) */
export const PUNKT_KLAPPE_PARTS: readonly Part[] = [...KEEPER_PARTS, ...LOEFFEL_PARTS];

/** Wo der Wach-Stern schwebt: über der Klappe, ein Stück davor (Felder) und so hoch über dem Fuß */
export const STERN_AT = { out: 0.5, z: 2.4 } as const;

const STEP: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const BACK: Readonly<Record<Dir, Dir>> = { n: 's', s: 'n', e: 'w', w: 'e' };

/**
 * Die Ofenklappe einer Welt, wie sie sie gelegt hat: die Tür der Glutküche (`World.insides`, gemeldet von
 * `ofenklappeDoors` beim Bau der Lava-Welt), Blick hinein gegen `outward`; ohne Tür (Schalter aus, Paket noch nicht da)
 * undefined. Eine Quelle für Bau, Regeln und Bild
 */
export function ofenklappeOf(world: Pick<World, 'insides'>): Ofenklappe | undefined {
  const way = world.insides?.get('glutkueche');
  return way && { gate: way.gate, porch: way.porch, inward: BACK[way.outward] };
}

const body = (
  id: string,
  key: string,
  [x, y]: readonly [number, number],
  z: number,
  dir: Dir,
  parts: readonly Part[],
) => ({ id, key, x, y, z, dir, parts, foot: 0, fixed: true, landmark: true }) satisfies RideBody;

/** Farben des bunten Rings: dieselben wie der große Ring drinnen (eine Liste für beide, `GLUTKUECHE_RING`) */
export const ANDENKEN_FARBEN = GLUTKUECHE_RING;
/**
 * Der bunte Ring: so viele Wölkchen, Halbmesser, Höhe der Unterkante (über dem Ofenhaus samt Wach-Stern), so weit wiegt
 * er sich, so lang dauert es (ms)
 */
export const ANDENKEN_RING = { n: 18, r: 2.05, z: 2.9, bob: 0.12, period: 7000 } as const;

/** Der bunte Ring um den Hals des Bergs (`bob` −1, 0 oder 1: wiegt sich so weit hinab oder hinauf), um seine Mitte */
export function andenkenParts(bob: number): Part[] {
  const A = ANDENKEN_RING;
  const z = A.z + bob * A.bob;
  const t = 0.24;
  return Array.from({ length: A.n }, (_, i): Part => {
    const a = (Math.PI * 2 * i) / A.n;
    const color = ANDENKEN_FARBEN[i % ANDENKEN_FARBEN.length]!;
    return [A.r * Math.cos(a) - t, A.r * Math.sin(a) - t, z, 2 * t, 2 * t, t * 1.1, color, color, undefined, GLOW];
  });
}

/** Wie weit sich der Ring gerade wiegt: drei Stufen langsam nach der Uhr; still in der Mitte */
export const andenkenBob = (now: number, still: boolean): number =>
  still ? 0 : Math.round(Math.sin((now / ANDENKEN_RING.period) * Math.PI * 2));

/** Das Andenken der Glutküche je Bild: der bunte Ring um den Kochtopfberg, sobald die Suppe gekocht ist */
export function andenkenBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!keepsakes(state.packs).includes('glutkueche')) return [];
  const field = lavaField(world);
  if (!field) return [];
  const [x, y] = field(...BERG_AT);
  const bob = andenkenBob(at.now, at.reduced || !!at.calm);
  // nicht durchscheinend wie der Berg in der Nähe (`bergSheer`): Der Ring liegt frei um den Hals und verdeckt die Figur
  // nicht; durchscheinend wäre er gerade an der Klappe, wo Jonas ihn sieht, nur ein Hauch (Review X4d)
  return [
    {
      ...body('lava:andenken', `lava:andenken:${bob}`, [x, y], world.cell(x, y).h, 's', andenkenParts(bob)),
      shine: true,
    },
  ];
}

/**
 * Die Tür zur Glutküche je Bild: das Ofenhaus mit der Klappe, wach dazu der Wach-Stern, nach der Geschichte das
 * Andenken über dem Berg (alles nur mit `GLUTKUECHE_LIVE`)
 */
export function ofenklappeBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!ofenklappeOn()) return [];
  const klappe = ofenklappeOf(world);
  if (!klappe) return [];
  const wach = ofenklappeWach(state.packs, state.age);
  const out = BACK[klappe.inward]; // die Klappe schaut zu den Platten
  const [g0, g1] = klappe.gate as [Point, Point];
  const mid: [number, number] = [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2];
  const z = world.cell(...g0).h;
  const [fx, fy] = STEP[out];
  const bodies: RideBody[] = [
    body('lava:ofenklappe', `lava:ofenklappe:${wach}`, mid, z, out, klappeParts(wach)),
    ...andenkenBodies(state, world, at),
  ];
  if (!wach) return bodies;
  const still = at.reduced || !!at.calm;
  const step = starStep(at.now, still, 600);
  const starAt: [number, number] = [mid[0] + fx * STERN_AT.out, mid[1] + fy * STERN_AT.out];
  const star = body('lava:stern', `lava:stern:${step}`, starAt, z + STERN_AT.z, out, sternParts(step));
  if (state.sleeping || !punktAnDerKlappe(state.packs, state.age)) return [...bodies, star];
  const seat = punktSitz(world.insides?.get('glutkueche'));
  if (!seat) return [...bodies, star];
  const [px, py] = seat;
  const pz = world.cell(px, py).h;
  const dir = dirTo(state.player.x - px, state.player.y - py);
  const punkt = {
    id: 'lava:punkt:klappe',
    key: 'lava:punkt:klappe',
    x: px,
    y: py,
    z: pz,
    dir,
    parts: PUNKT_KLAPPE_PARTS,
    foot: 0,
  };
  return [...bodies, star, punkt];
}
