// Bild und Ton der Orte der Wüstenwelt, die antworten (#217 Aufgabe 5, Regeln in mitwachsen-sand-orte.ts), gleich für
// 2D und 3D – rein, ohne DOM und Three.js. Alles, was sich bewegt, ist ein Körper (`RideBody`):
// - Sandkörner, die aus einem Klangkrug hüpfen, den Kamm der singenden Düne entlang tanzen, am Sandsteinfelsen rieseln,
//   auf einer Düne stieben, aus einer leeren Feuerschale pusten, aus der Fuge der schlafenden Tür rieseln und um die
//   Sandburg stieben, wenn ein Turm dazukommt; Tropfen am Brunnen und am Wasserloch; Blätter und Blüten, die von einer
//   gepflückten Palme bzw. einem gepflückten Kaktus fallen; Datteln, die am Halt der Dattelbahn vom Schild neben die
//   Figur springen; Dattelkrümel im leeren Futtertrog und Tropfen, die im leeren Wasserbecken Ringe ziehen.
// - Die Köpfe der drei Erdmännchen, die nacheinander aus dem Bau ploppen und wieder abtauchen.
// - Die Türme der Sandburg (`packs.sand.burg`), der neue wächst aus dem Sand; voll wackelt das Fähnchen.
// - Knospe und Blüte der Kakteen im Kakteengarten: gegossen geht die Blüte auf und bleibt bis zum Abend.
// - Die Glitzerspur vom Gipfel der großen Düne zur Pyramide.
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht jedes Bild still (ein festes Bild je Ort), die Töne bleiben.
// Töne (Entwurf „Alle Töne der Wüste“, alle aus der C-Pentatonik, höchstens einer je Antwort, nur auf Hineinlaufen oder
// Antippen): Klangkrüge C4 D4 E4 G4 A4, singende Düne C3 mit G3, Blüte E5, Echo der letzten Note, Klopfen der Sandburg,
// Pfiff der Erdmännchen G4 nach C5, schlafende Tür C3, Plätschern am Brunnen; alles andere still. Teil des Welt-Pakets
// der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Orte)

import type { Part } from '../../../../lib/games/front';
import { SAND_COLORS as C } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import { cellsOf } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { DOOR_NOTE, DUNE_NOTE } from './mitwachsen-sand';
import { ECHO_DEFAULT, ECHO_DUNE, TOWERS, answering, bloomOf, towersOf, type Answer } from './mitwachsen-sand-orte';
import { BURROW_TOP, CASTLE_TOP, GARDEN_TOP, HOLES, TOWER_SPOTS, jugTop } from './mitwachsen-sand-orte-look';
import { WHEEL } from './mitwachsen-sand-oase-look';

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
/** Ein Bogen hinauf und zurück (0 … 1 … 0) */
const arc = (p: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, p)));
const clamp01 = (p: number) => Math.max(0, Math.min(1, p));
/** Kennung eines Körpers einer Antwort mit ihrem Feld */
const idOf = (name: string, a: { x: number; y: number }, i?: number) =>
  `sand:${name}:${a.x},${a.y}${i === undefined ? '' : `:${i}`}`;

/* ---------- Teile ---------- */

/** Ein Korn, Tropfen, Blatt oder eine Dattel: ein kleiner Quader in einer Farbe (je Farbe und Größe einmal gebaut) */
const BITS = new Map<string, readonly Part[]>();
function bit(color: string, s = 0.1, flat = false): readonly Part[] {
  const k = `${color}:${s}:${flat}`;
  let p = BITS.get(k);
  if (!p) BITS.set(k, (p = [[-s / 2, -s / 2, 0, s, s, flat ? 0.02 : s, color, color]]));
  return p;
}

/** Körper eines Korns (Tropfens, Blatts) einer Antwort: Feldmitte (x, y) plus Versatz, Höhe z */
const grain = (
  name: string,
  a: Answer,
  i: number,
  dx: number,
  dy: number,
  z: number,
  color: string,
  s = 0.1,
  flat = false,
): RideBody => ({
  id: idOf(name, a, i),
  key: `sand:korn:${color}:${s}:${flat}`,
  x: a.x + dx,
  y: a.y + dy,
  z,
  dir: 's',
  parts: bit(color, s, flat),
  foot: 0,
});

/**
 * Körner springen von Höhe `z0` in Bögen ringsum hinaus und fallen auf den Boden (`ground`): `n` Körner, Weite `r`,
 * Höhe des Bogens `up`
 */
function hop(name: string, a: Answer, p: number, n: number, z0: number, ground: number, r: number, up: number) {
  return Array.from({ length: n }, (_, i) => {
    const ang = (i / n) * 2 * Math.PI + a.x * 0.7;
    const q = clamp01(p * 1.3 - (i % 3) * 0.08);
    const z = z0 + (ground - z0) * q + up * arc(q);
    return grain(name, a, i, Math.cos(ang) * r * q, Math.sin(ang) * r * q * 0.8, Math.max(ground, z), C.korn[i % 3]!);
  });
}

/** Körner rieseln von Höhe `top` gerade hinunter bis `ground`, je eines etwas später, nebeneinander in der Breite `w` */
function trickle(name: string, a: Answer, p: number, n: number, top: number, ground: number, w: number, dy = 0) {
  return Array.from({ length: n }, (_, i): RideBody | null => {
    const q = (p - i * 0.08) / 0.6;
    if (q <= 0 || q >= 1) return null;
    return grain(name, a, i, (i / Math.max(1, n - 1) - 0.5) * w, dy, top + (ground - top) * q * q, C.korn[i % 3]!);
  }).filter((b): b is RideBody => b !== null);
}

/* ---------- Antworten ---------- */

/** Singende Düne: Körner tanzen in einer Welle den Kamm entlang, von der Figur aus nach beiden Seiten */
function duneBodies(world: World, a: Answer, p: number): RideBody[] {
  const ridge = cellsOf(world, 'sand', 'sand:kamm', (c) => !c.deco && c.note === DUNE_NOTE.kamm)
    .map((c) => ({ c, d: Math.hypot(c[0] - a.x, c[1] - a.y) }))
    .filter((r) => r.d <= 6)
    .sort((r, s) => r.d - s.d)
    .slice(0, 14);
  return ridge.flatMap(({ c: [x, y], d }, i) => {
    const q = arc(p * 1.8 - d * 0.1);
    if (q <= 0) return [];
    const h = world.cell(x, y).h;
    const at = { ...a, x, y };
    return [
      grain('kamm', at, 2 * i, -0.2, 0.1, h + 0.1 + 0.55 * q, C.korn[i % 3]!),
      grain('kamm', at, 2 * i + 1, 0.22, -0.15, h + 0.1 + 0.4 * q, C.korn[(i + 1) % 3]!),
    ];
  });
}

/** Glitzerspur vom Gipfel zur Pyramide: zehn Funken ziehen in Richtung der Tür, steigen leicht und verblassen */
function sparkBodies(world: World, a: Answer, p: number): RideBody[] {
  const door = cellsOf(world, 'sand', 'sand:tuer', (c) => c.deco === 'pyramide' && c.note === DOOR_NOTE)[0];
  if (!door) return [];
  const [dx, dy] = [door[0] - a.x, door[1] - a.y];
  const len = Math.hypot(dx, dy) || 1;
  const h = world.cell(a.x, a.y).h;
  return Array.from({ length: 14 }, (_, i): RideBody | null => {
    const q = p - i * 0.04;
    if (q <= 0 || q >= 0.9) return null;
    const s = q * 9;
    const side = Math.sin(q * 12 + i) * 0.2;
    return grain(
      'glitzer',
      a,
      i,
      (dx / len) * s - (dy / len) * side,
      (dy / len) * s + (dx / len) * side,
      h + 0.8 + q * 1.4,
      C.glitzer[i % 3]!,
      0.13,
    );
  }).filter((b): b is RideBody => b !== null);
}

/**
 * Erdmännchen, das aus dem Loch schaut: schmaler Körper, darauf ein runder Kopf mit dunklen Augenflecken und schwarzer
 * Nase, kleine Ohren, nach Süden schauend
 */
const HEAD: readonly Part[] = [
  [-0.08, -0.08, 0, 0.16, 0.16, 0.3, C.erdmaennchen[0], C.erdmaennchen[1]],
  [-0.1, -0.09, 0.3, 0.2, 0.18, 0.22, C.erdmaennchen[0], C.erdmaennchen[1]],
  [0.1, -0.075, 0.42, 0.005, 0.05, 0.06, C.augenfleck, C.augenfleck, 'f'],
  [0.1, 0.025, 0.42, 0.005, 0.05, 0.06, C.augenfleck, C.augenfleck, 'f'],
  [0.1, -0.02, 0.35, 0.03, 0.04, 0.03, C.loch, C.loch, 'f'],
  [-0.04, -0.11, 0.48, 0.05, 0.03, 0.05, C.erdmaennchen[0], C.erdmaennchen[1]],
  [-0.04, 0.08, 0.48, 0.05, 0.03, 0.05, C.erdmaennchen[0], C.erdmaennchen[1]],
];
/** Drei Köpfe ploppen nacheinander aus den Löchern des Baus, schauen und tauchen wieder ab */
function headBodies(world: World, a: Answer, p: number): RideBody[] {
  const h = world.cell(a.x, a.y).h + BURROW_TOP;
  return HOLES.map(([hx, hy], i): RideBody | null => {
    const q = (p - i * 0.14) / 0.6;
    if (q <= 0 || q >= 1) return null;
    const up = Math.min(1, q * 5) * Math.min(1, (1 - q) * 5);
    return {
      id: idOf('kopf', a, i),
      key: 'sand:erdmaennchen:kopf',
      x: a.x + hx - 0.5,
      y: a.y + hy - 0.5,
      z: h - 0.52 + 0.5 * up, // ganz unten im Loch verborgen, oben schaut der Oberkörper heraus
      dir: 's',
      parts: HEAD,
      foot: 0,
    };
  }).filter((b): b is RideBody => b !== null);
}

/** Bild einer Antwort, die gerade läuft */
function answerBodies(world: World, a: Answer, at: RideAt): RideBody[] {
  const p = still(at) ? 0.4 : a.p;
  const c = world.cell(a.x, a.y);
  const h = c.h;
  switch (a.what) {
    case 'krug':
      return hop('krug', a, p, 6, h + jugTop(c.note ?? 0), h, 0.5, 0.4);
    case 'duene':
      return duneBodies(world, a, p);
    case 'echo':
      return trickle('echo', a, p, 6, h + 1.4, h, 0.6, 0.45);
    case 'burg':
      return a.n > 0 ? hop('burg', a, p, 6, h + 0.1, h, 0.6, 0.3) : [];
    case 'bau':
      return headBodies(world, a, still(at) ? 0.3 : a.p);
    case 'puff':
      return hop('puff', a, p, 5, h, h, 0.45, 0.25);
    case 'gipfel':
      return sparkBodies(world, a, p);
    case 'schale':
      return hop('schale', a, p, 6, h + 0.35, h, 0.4, 0.5);
    case 'tuer':
      return doorTrickle(world, a, p);
    case 'halt':
      return haltDates(a, p, h);
    default:
      return oasisBodies(a, p, h); // die Oase; Blüte und Knospe zeichnen sich selbst (`gardenBodies`)
  }
}

/** Bild einer Antwort der Oase: Brunnen, Wasserloch, gepflückte Palme und gepflückter Kaktus, Trog und Becken */
function oasisBodies(a: Answer, p: number, h: number): RideBody[] {
  switch (a.what) {
    case 'rad':
      return trickle('rad', a, p, 5, h + WHEEL.z + WHEEL.r, h + 0.3, 0.3).map((b) => ({
        ...b,
        key: 'sand:tropfen',
        parts: bit(C.tropfen, 0.06),
      }));
    case 'wasser':
      return hop('wasser', a, p, 8, h + 0.8, h + 0.8, 0.45, 0.3).map((b) => ({
        ...b,
        key: 'sand:tropfen:8',
        parts: bit(C.tropfen, 0.08),
      }));
    case 'palme':
      return leafFall(a, p, 3, h + 2.1, h, C.wedel[1]);
    case 'kaktus':
      return leafFall(a, p, 2, h + 0.9, h, C.vanille);
    case 'trog': // ein paar Dattelkrümel hüpfen im leeren Trog
      return hop('trog', a, p, 4, h + 0.36, h + 0.36, 0.25, 0.3).map((b) => ({
        ...b,
        key: 'sand:kruemel',
        parts: bit(C.dattel, 0.08),
      }));
    case 'becken': // Ringe im Becken: Tropfen springen ringsum auf und fallen zurück
      return hop('becken', a, p, 8, h + 0.3, h + 0.3, 0.3, 0.12).map((b) => ({
        ...b,
        key: 'sand:tropfen:8',
        parts: bit(C.tropfen, 0.08),
      }));
    default:
      return []; // Blüte und Knospe zeichnen sich selbst (`gardenBodies`)
  }
}

/**
 * Wo die Datteln am Halt landen (Versatz zur Feldmitte): links und rechts neben der Figur, die auf der Bohle steht, nicht
 * hinter ihr; sie springen vom Schild (hinten links) in hohen Bögen über sie hinweg
 */
const DATES: readonly (readonly [number, number])[] = [
  [-0.8, 0.15],
  [-0.7, -0.3],
  [0.75, 0.1],
  [0.7, -0.35],
];
/** Halt der Dattelbahn: vier Datteln springen vom Schild in hohen Bögen und landen neben der Figur */
function haltDates(a: Answer, p: number, h: number): RideBody[] {
  const [sx, sy, sz] = [-0.25, -0.28, h + 0.84]; // die Dattel auf dem Schild
  return DATES.map(([ex, ey], i) => {
    const q = clamp01(p * 1.4 - i * 0.1);
    const body = grain(
      'halt',
      a,
      i,
      sx + (ex - sx) * q,
      sy + (ey - sy) * q,
      sz + (h - sz) * q + 0.9 * arc(q),
      C.dattel,
      0.15,
    );
    return { ...body, key: 'sand:dattel' };
  });
}

/** Fugen der schlafenden Tür, an denen Sand rieselt (quer zur Front, -0,5 … 0,5): an beiden Seiten, in der Mitte */
const SEAMS = [-0.46, 0.46, -0.3, 0.3, -0.42, 0.42, 0, -0.16, 0.16, -0.36, 0.36];
/**
 * Schlafende Tür: Sand rieselt an ihrer ganzen Front zur Türnische hin (dem begehbaren Nachbarn) aus der Fuge über dem
 * Kopf der Figur, in größeren dunklen Körnern, die meisten an den Seiten neben der Figur
 */
function doorTrickle(world: World, a: Answer, p: number): RideBody[] {
  const h = world.cell(a.x, a.y).h;
  const [dx, dy] = (
    [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ] as const
  ).find(([ox, oy]) => !world.cell(a.x + ox, a.y + oy).solid) ?? [0, 1];
  return SEAMS.flatMap((w, i): RideBody[] => {
    const q = (p - i * 0.05) / 0.5;
    if (q <= 0 || q >= 1) return [];
    const z = h + 1.9 + (h - (h + 1.9)) * q * q;
    const along = w + 0.03 * Math.sin(q * 7 + i);
    const g = grain('tuer', a, i, dx * 0.5 + (dy ? along : 0), dy * 0.5 + (dx ? along : 0), z, C.korn[i % 2]!, 0.13);
    return [g];
  });
}

/** Blätter (Blüten) fallen pendelnd von Höhe `top` bis auf den Boden */
function leafFall(a: Answer, p: number, n: number, top: number, ground: number, color: string): RideBody[] {
  return Array.from({ length: n }, (_, i) => {
    const q = clamp01(p * 1.1 - i * 0.12);
    return grain(
      'blatt',
      a,
      i,
      (i - (n - 1) / 2) * 0.35 + 0.2 * Math.sin(q * 9 + i),
      0.1 * i,
      top + (ground - top) * q,
      color,
      0.14,
      true,
    );
  });
}

/* ---------- Was bleibt: Türme, Knospen, Blüten ---------- */

/** Ein Turm der Sandburg (Höhe `h` als Anteil) und das Fähnchen auf dem dritten (Ausschlag `wave`) */
const TOWER = new Map<string, readonly Part[]>();
function towerParts(grow: number, flag: boolean, wave: number): readonly Part[] {
  const k = `${grow.toFixed(1)}:${flag}:${wave.toFixed(1)}`;
  let p = TOWER.get(k);
  if (p) return p;
  const [side, top] = C.burg;
  const hh = (flag ? 0.5 : 0.38) * grow;
  const out: Part[] = [[-0.12, -0.12, 0, 0.24, 0.24, hh, side, top]];
  if (grow >= 1)
    for (const [f, r] of [
      [-0.14, -0.14],
      [-0.14, 0.06],
      [0.06, -0.14],
      [0.06, 0.06],
    ] as const)
      out.push([f, r, hh, 0.08, 0.08, 0.07, side, top]); // Zinnen an den Ecken
  if (flag && grow >= 1) {
    out.push([-0.015, -0.015, hh, 0.03, 0.03, 0.32, C.palmholz[0], C.palmholz[1]]);
    out.push([-0.01 + wave * 0.05, 0.015, hh + 0.2, 0.02, 0.18, 0.11, C.wedel[1], C.wedel[1]]);
  }
  TOWER.set(k, (p = out));
  return p;
}

/** Die Türme der Sandburg (`packs.sand.burg`): der eben gebaute wächst aus dem Sand; voll wackelt das Fähnchen */
function towerBodies(
  world: World,
  packs: Readonly<Record<string, unknown>>,
  now: readonly Answer[],
  at: RideAt,
): RideBody[] {
  const towers = towersOf(packs);
  if (!towers) return [];
  return cellsOf(world, 'sand', 'sand:burg', (c) => c.deco === 'sandburg').flatMap(([x, y]) => {
    const a = now.find((q) => q.what === 'burg' && q.x === x && q.y === y);
    const h = world.cell(x, y).h + CASTLE_TOP;
    return TOWER_SPOTS.slice(0, towers).map(([tx, ty], i): RideBody => {
      const fresh = a && a.n === i + 1 && !still(at);
      const grow = fresh ? Math.round(clamp01(a.p * 2) * 10) / 10 || 0.1 : 1;
      const wave = a && a.n === 0 && !still(at) ? Math.round(Math.sin(a.p * Math.PI * 4) * 2) / 2 : 0;
      return {
        id: `sand:turm:${x},${y}:${i}`,
        key: `sand:turm:${grow}:${i === TOWERS - 1}:${wave}`,
        x: x + tx - 0.5,
        y: y + ty - 0.5,
        z: h,
        dir: 's',
        parts: towerParts(grow, i === TOWERS - 1, wave),
        foot: 0,
      };
    });
  });
}

/** Knospe (nickt still, wenn man ohne Wasser kommt) oder offene Blüte (rosa Blätter um eine Mitte in Vanille) */
const BUD: readonly Part[] = [[-0.06, -0.06, 0, 0.12, 0.12, 0.12, C.knospe, C.knospe]];
const BLOOM = new Map<number, readonly Part[]>();
function bloomParts(open: number): readonly Part[] {
  let p = BLOOM.get(open);
  if (p) return p;
  const r = 0.06 + 0.1 * open;
  const out: Part[] = [[-0.05, -0.05, 0, 0.1, 0.1, 0.08, C.knospe, C.knospe]];
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * 2 * Math.PI;
    out.push([Math.cos(ang) * r - 0.06, Math.sin(ang) * r - 0.06, 0.06, 0.12, 0.12, 0.03, C.bluete[0], C.bluete[1]]);
  }
  out.push([-0.04, -0.04, 0.08, 0.08, 0.08, 0.03, C.vanille, C.vanille]);
  BLOOM.set(open, (p = out));
  return p;
}

/**
 * Knospen und Blüten im Kakteengarten: Gegossen geht die Blüte auf (in der Antwort `bluete`) und bleibt offen, bis der
 * Abend kommt (`late`) oder ein neuer Tag beginnt (`dayStart`); sonst die Knospe, die beim Antippen ohne Wasser nickt
 */
function gardenBodies(
  state: { tick: number; dayStart: number; late: boolean },
  world: World,
  now: readonly Answer[],
  at: RideAt,
): RideBody[] {
  const blooms = bloomOf(state.tick);
  return cellsOf(world, 'sand', 'sand:garten', (c) => c.deco === 'gartenkaktus').map(([x, y]): RideBody => {
    const k = `${x},${y}`;
    const since = blooms.get(k);
    const open = since !== undefined && since >= state.dayStart && since <= state.tick && !state.late;
    const a = now.find((q) => q.x === x && q.y === y);
    const z = world.cell(x, y).h + GARDEN_TOP;
    if (open) {
      const o = a?.what === 'bluete' && !still(at) ? Math.round(clamp01(a.p * 1.5) * 4) / 4 : 1;
      return { id: `sand:bluete:${k}`, key: `sand:bluete:${o}`, x, y, z, dir: 's', parts: bloomParts(o), foot: 0 };
    }
    const nod = a?.what === 'garten' && !still(at) ? 0.1 * Math.sin(a.p * Math.PI * 3) : 0;
    return { id: `sand:knospe:${k}`, key: 'sand:knospe', x: x + nod, y, z, dir: 's', parts: BUD, foot: 0 };
  });
}

/** So nah (Felder) an der Figur zeichnen sich Türme, Knospen und Blüten (weiter weg sieht man sie nicht) */
const NEAR = 18;

/** Körper der Orte: Antworten, solange sie dauern; Türme, Knospen und Blüten in der Nähe; im Schlaf nur, was bleibt */
export function orteBodies(
  state: {
    tick: number;
    dayStart: number;
    late: boolean;
    sleeping: boolean;
    packs: Readonly<Record<string, unknown>>;
    player: { x: number; y: number };
  },
  world: World,
  at: RideAt,
): readonly RideBody[] {
  if (!world.homes.sand) return [];
  const now = state.sleeping ? [] : answering(state.tick, at.frac);
  const near = (b: RideBody) => Math.hypot(b.x - state.player.x, b.y - state.player.y) <= NEAR;
  return [
    ...towerBodies(world, state.packs, now, at).filter(near),
    ...gardenBodies(state, world, now, at).filter(near),
    ...now.flatMap((a) => answerBodies(world, a, at)),
  ];
}

/* ---------- Töne ---------- */

/** Klangkrüge: C4 D4 E4 G4 A4, rund und hohl (Sinus, leise die Oktave darüber); dazu die Düne G3 und G4 fürs Echo */
export const KRUG = [261.63, 293.66, 329.63, 392, 440] as const;
const ECHO = [...KRUG, 196, 392] as const;
const pick = (list: readonly number[], i: number) => list[Math.max(0, Math.min(list.length - 1, i))]!;

/**
 * Töne der Orte (Entwurf „Alle Töne der Wüste“), höchstens einer je Antwort: Krug sein Ton, Düne C3 und G3 (nur, wenn
 * sie summen darf, `n` 1), Blüte E5, Echo der letzten Note leise und etwas später, Sandburg ein Klopfen (voll leiser),
 * Erdmännchen ein Pfiff G4 nach C5 (nur `n` 1), Tür C3 (nur `n` 1), Brunnen Plätschern; alles andere still
 */
export function orteScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'sandort') return undefined;
  const n = e.n ?? 0;
  switch (e.ort) {
    case 'krug': {
      const f = pick(KRUG, n);
      return [
        [f, 0.32, 'sine', 0.05, 1, 0],
        [f * 2, 0.18, 'sine', 0.01, 1, 0.01],
      ];
    }
    case 'duene':
      return n
        ? [
            [130.81, 0.9, 'sine', 0.06, 1, 0],
            [196, 0.8, 'sine', 0.035, 1, 0.05],
          ]
        : [];
    case 'bluete':
      return [[659.25, 0.18, 'sine', 0.04, 1, 0]];
    case 'echo':
      return [[pick(ECHO, n === ECHO_DUNE ? 5 : n === ECHO_DEFAULT ? 6 : n), 0.28, 'sine', 0.025, 1, 0.2]];
    case 'burg':
      return [[196, 0.07, 'triangle', n ? 0.05 : 0.03, 0.85, 0]];
    case 'bau':
      return n ? [[392, 0.22, 'sine', 0.04, 523.25 / 392, 0]] : [];
    case 'tuer':
      return n ? [[130.81, 0.8, 'sine', 0.05, 1, 0]] : [];
    case 'rad': // Plätschern: zwei Tropfen, je gleitend einen Ton hinab (C6 nach A5, A5 nach G5)
      return [
        [1046.5, 0.06, 'sine', 0.025, 880 / 1046.5, 0],
        [880, 0.07, 'sine', 0.02, 783.99 / 880, 0.09],
      ];
    default:
      return []; // still: Garten ohne Wasser, Düne betreten, Gipfel, Schale, Halt, Wasserloch, Palme, Kaktus, Trog, Becken, Gefundenes
  }
}
