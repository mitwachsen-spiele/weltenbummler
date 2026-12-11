// Bild und Ton der Orte der Wald-Welt, die antworten (#147 Aufgabe 5, Regeln in mitwachsen-wald-orte.ts), gleich für
// 2D und 3D – rein, ohne DOM und Three.js (Quader `Box` der Dinge, Körper `RideBody` für alles, was sich bewegt):
// - Stapel Rindenschiffchen an der Quelle (drei Schiffchen aus Rinde mit Blatt als Segel auf einem Moosstein), der
//   Landeplatz am Biberteich (ein Brett aus Rinde am Ufer); die Schiffchen selbst und die Wellen im Wasser zeichnet
//   mitwachsen-wald-boot-look.ts, „plopp“ beim Anlanden kommt von hier.
// - Laubhaufen in Gold, Ocker und Braun; springt die Figur hinein, wirbeln zehn Blätter hoch und sinken langsam pendelnd,
//   kurzes Rascheln.
// - Wurzelbogen: goldene Blätter rieseln aus der Krone über dem Bogen, aus dem nächsten Spechtloch schaut kurz ein junger
//   Specht. Stumm.
// - Klanghölzer: zwei Pfosten aus Rinde, darüber ein Balken, an ihm fünf Holzscheite in Holztönen (Körper, sie
//   schwingen); unter einem durchgelaufen schwingt es aus und klingt (C4 D4 E4 G4 A4, Dreieck, leise).
// - Zahlenpfad: Baumscheiben mit Jahresringen und dunkler Ziffer, vorn so viele Eicheln wie die Zahl; betreten schwebt
//   die Ziffer groß über der Scheibe, die Eicheln leuchten nacheinander golden auf, ein Ton der Zahl (C5 D5 E5 G5 A5).
// Bei reduzierter Bewegung und „Kamera bewegen: aus“ steht das Bild still (ein festes Bild je Ort), die Töne bleiben.
// Nichts ist rot, nichts leuchtet außer den Eicheln des Zahlenpfads beim Betreten. Teil des Welt-Pakets der Wald-Welt.
// Baumscheibe, Blatt, Ziffer und der junge Specht im Loch dienen auch der Eichelgondel (Aufgabe 6,
// mitwachsen-gondel-look.ts: ihre Baumscheiben und die Bilder an ihren Höhepunkten).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wald-Welt“, Orte)

import { DIGITS } from '../../../../data/games/mitwachsen-digits';
import { WALD_COLORS as C } from '../../../../data/games/worlds/wald/mitwachsen-wald';
import { SPECHT_PEEK } from '../../../../data/games/worlds/wald/mitwachsen-wald-models';
import type { Fine, Part } from '../../../../lib/games/front';
import type { Cell } from '../../mitwachsen-cell';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { ANSWER_TICKS, answering, decoCells, type Answer } from './mitwachsen-wald-orte';
import { boatBodies, rippleBodies } from './mitwachsen-wald-boot-look';

const RINDE: Fine = { skin: 'rinde' };
const HOLZ: Fine = { skin: 'holz' };
const STEIN: Fine = {};
/** Farben der Orte: Laub in Gold, Ocker und Braun (nie Rot), Holz der Scheiben, Eicheln, leuchtende Eicheln */
export const ORTE_COLORS = {
  leaves: ['#c9962a', '#d9a441', '#b07a2e', '#8a6a45'] as const,
  slice: ['#b88d5a', '#d8b47e'] as const,
  ring: '#9a7448',
  ink: '#4a3220',
  nut: ['#8a6a45', '#a77d4f'] as const,
  cap: '#5a4026',
  lit: '#f0cc5a',
  wood: ['#9a7448', '#b88d5a', '#c99a62', '#8a6a45', '#b08a5a'] as const,
  sail: '#6f9a3a',
} as const;
const K = ORTE_COLORS;

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
/** Ein Bogen hinauf und zurück (0 … 1 … 0) */
const arc = (p: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, p)));
/** Kennung eines Körpers einer Antwort mit ihrem Feld (zwei Orte derselben Art antworten oft zugleich) */
const idOf = (name: string, a: { x: number; y: number }, i?: number) =>
  `wald:${name}:${a.x},${a.y}${i === undefined ? '' : `:${i}`}`;

/* ---------- Dinge ---------- */

/** Ein Rindenschiffchen in Lagen um (x, y) bei Höhe z, quer (`along` x) oder längs: Rumpf, dunkles Inneres */
function hull(x: number, y: number, z: number, alongX: boolean): Box[] {
  const [side, top] = C.bark;
  const [l, w] = alongX ? [0.56, 0.24] : [0.24, 0.56];
  return [
    [x - l / 2, y - w / 2, z, l, w, 0.08, side, top, undefined, RINDE],
    [x - l / 2 + 0.06, y - w / 2 + 0.05, z + 0.08, l - 0.12, w - 0.1, 0.01, C.seam, C.seam, undefined, STEIN],
  ];
}

/** Stapel Rindenschiffchen: drei Schiffchen kreuz und quer auf einem flachen Moosstein, oben ein Blatt als Segel */
function stackBoxes(c: Cell, x: number, y: number): Box[] {
  const [s, t] = C.stone;
  const z = c.h + 0.1;
  return [
    [x + 0.12, y + 0.12, c.h, 0.76, 0.76, 0.1, s, t, undefined, STEIN],
    [x + 0.2, y + 0.2, c.h + 0.1, 0.6, 0.6, 0.01, C.moss, C.moss, undefined, STEIN],
    ...hull(x + 0.5, y + 0.5, z, true),
    ...hull(x + 0.5, y + 0.5, z + 0.09, false),
    ...hull(x + 0.5, y + 0.5, z + 0.18, true),
    [x + 0.48, y + 0.48, z + 0.27, 0.04, 0.04, 0.2, C.seam, C.seam, undefined, HOLZ], // Mast
    [x + 0.52, y + 0.42, z + 0.33, 0.02, 0.16, 0.12, K.sail, K.sail, undefined, STEIN], // Blatt als Segel
  ];
}

/** Landeplatz am Biberteich: ein Brett aus Rinde am Ufer, zwei kleine Pflöcke */
function landingBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = C.log;
  return [
    [x + 0.1, y + 0.3, c.h, 0.8, 0.4, 0.06, side, top, undefined, HOLZ],
    [x + 0.12, y + 0.24, c.h, 0.08, 0.08, 0.2, C.seam, side, undefined, HOLZ],
    [x + 0.8, y + 0.24, c.h, 0.08, 0.08, 0.2, C.seam, side, undefined, HOLZ],
  ];
}

/** Laubhaufen: drei Lagen Laub, nach oben kleiner, obenauf ein paar Blätter in anderer Farbe */
function heapBoxes(c: Cell, x: number, y: number): Box[] {
  const [l0, l1, l2, l3] = K.leaves;
  return [
    [x + 0.08, y + 0.1, c.h, 0.84, 0.8, 0.16, l2, l1, undefined, STEIN],
    [x + 0.18, y + 0.18, c.h + 0.16, 0.64, 0.62, 0.14, l3, l0, undefined, STEIN],
    [x + 0.3, y + 0.28, c.h + 0.3, 0.4, 0.4, 0.1, l2, l1, undefined, STEIN],
    [x + 0.22, y + 0.3, c.h + 0.3, 0.1, 0.08, 0.01, l1, l1, undefined, STEIN],
    [x + 0.66, y + 0.56, c.h + 0.3, 0.1, 0.08, 0.01, l0, l0, undefined, STEIN],
    [x + 0.4, y + 0.5, c.h + 0.4, 0.12, 0.08, 0.01, l3, l3, undefined, STEIN],
  ];
}

/** Liegt das Ding auf (x, y) in einer Reihe quer im Bild (Nachbarn links oder rechts gehören zu den Klanghölzern)? */
const klangAcross = (world: World, x: number, y: number) =>
  [-1, 1].some((d) => {
    const n = world.cell(x + d, y).deco;
    return n === 'klangholz' || n === 'klangpfosten';
  });
/** Höhe des Balkens der Klanghölzer über dem Boden (die Figur ist 1,5 Blöcke hoch, die Hölzer hängen knapp darüber) */
export const KLANG_BAR = 2.1;

/** Pfosten der Klanghölzer: ein runder Stamm aus Rinde mit Moos obenauf, daran der halbe Balken zur Reihe hin */
function postBoxes(c: Cell, x: number, y: number, world: World): Box[] {
  const [side, top] = C.bark;
  const across = klangAcross(world, x, y);
  const inward = across
    ? world.cell(x + 1, y).deco === 'klangholz'
      ? 1
      : -1
    : world.cell(x, y + 1).deco === 'klangholz'
      ? 1
      : -1;
  const bar: Box = across
    ? [inward > 0 ? x + 0.5 : x, y + 0.42, c.h + KLANG_BAR, 0.5, 0.16, 0.14, C.log[0], C.log[1], undefined, HOLZ]
    : [x + 0.42, inward > 0 ? y + 0.5 : y, c.h + KLANG_BAR, 0.16, 0.5, 0.14, C.log[0], C.log[1], undefined, HOLZ];
  return [
    [x + 0.32, y + 0.32, c.h, 0.36, 0.36, KLANG_BAR + 0.3, side, top, undefined, RINDE],
    [x + 0.34, y + 0.34, c.h + KLANG_BAR + 0.3, 0.32, 0.32, 0.05, C.moss, C.moss, undefined, STEIN],
    bar,
  ];
}

/** Über einem Klangholz: das Stück Balken über dem Feld (die Hölzer selbst sind Körper, sie schwingen) */
function barBoxes(c: Cell, x: number, y: number, world: World): Box[] {
  const [side, top] = C.log;
  return klangAcross(world, x, y)
    ? [[x, y + 0.42, c.h + KLANG_BAR, 1, 0.16, 0.14, side, top, 'see', HOLZ]]
    : [[x + 0.42, y, c.h + KLANG_BAR, 0.16, 1, 0.14, side, top, 'see', HOLZ]];
}

const PX = 0.07; // ein Pixel der Ziffer auf der Baumscheibe
/** Baumscheibe des Zahlenpfads: runde Holzscheibe mit Ring, darauf die Ziffer `note` dunkel, vorn ihre Eicheln */
export function sliceBoxes(c: Cell, x: number, y: number): Box[] {
  const [side, top] = K.slice;
  const n = c.note ?? 1;
  const z = c.h + 0.06;
  const out: Box[] = [
    [x + 0.14, y + 0.08, c.h, 0.72, 0.6, 0.06, side, top, undefined, HOLZ],
    [x + 0.22, y + 0.02, c.h, 0.56, 0.72, 0.06, side, top, undefined, HOLZ],
    [x + 0.24, y + 0.14, z, 0.52, 0.04, 0.005, K.ring, K.ring],
    [x + 0.24, y + 0.6, z, 0.52, 0.04, 0.005, K.ring, K.ring],
  ];
  (DIGITS[n] ?? []).forEach((line, row) =>
    [...line].forEach((ch, col) => {
      if (ch === '#') out.push([x + 0.395 + col * PX, y + 0.2 + row * PX, z, PX, PX, 0.01, K.ink, K.ink]);
    }),
  );
  for (let i = 0; i < n; i++) out.push(...nutBoxes(x, y, c.h, n, i));
  return out;
}

/** Die `i`-te von `n` Eicheln vorn an der Baumscheibe (x, y): klein, braun mit dunklem Hut */
function nutBoxes(x: number, y: number, h: number, n: number, i: number, lit?: string): Box[] {
  const ex = x + 0.5 - (n * 0.16) / 2 + i * 0.16 + 0.03;
  const [s, t] = lit ? [lit, lit] : K.nut;
  return [
    [ex, y + 0.8, h, 0.1, 0.1, 0.09, s, t, undefined, HOLZ],
    [ex + 0.01, y + 0.81, h + 0.09, 0.08, 0.08, 0.03, K.cap, K.cap, undefined, HOLZ],
  ];
}

/** Dinge der Orte je Deko-Art, sonst null */
export const orteDeco: DrawDeco = (world, c, x, y) => {
  switch (c.deco) {
    case 'rindenstapel':
      return stackBoxes(c, x, y);
    case 'anleger':
      return landingBoxes(c, x, y);
    case 'laubhaufen':
      return heapBoxes(c, x, y);
    case 'klangpfosten':
      return postBoxes(c, x, y, world);
    case 'klangholz':
      return barBoxes(c, x, y, world);
    case 'waldzahl':
      return sliceBoxes(c, x, y);
    default:
      return null;
  }
};

/** Deko-Arten der Orte (alle zeichnet `orteDeco`) */
export const ORTE_DECOS = ['rindenstapel', 'anleger', 'laubhaufen', 'klangpfosten', 'klangholz', 'waldzahl'] as const;

/* ---------- Körper ---------- */

/** Ein Blatt: flach, zwei Töne */
const LEAF = new Map<string, readonly Part[]>();
export function leafParts(color: string): readonly Part[] {
  let p = LEAF.get(color);
  if (!p) LEAF.set(color, (p = [[-0.11, -0.08, 0, 0.22, 0.16, 0.03, color, color]]));
  return p;
}

/** Laubhaufen: zehn Blätter wirbeln im Kreis hoch (bis 0,3 der Zeit) und sinken langsam pendelnd zurück */
function whirlBodies(world: World, a: Answer, at: RideAt): RideBody[] {
  const h = world.cell(a.x, a.y).h;
  const p = still(at) ? 0.3 : a.p;
  return Array.from({ length: 10 }, (_, i): RideBody => {
    const up = Math.min(1, p / 0.3);
    const down = Math.max(0, (p - 0.3) / 0.7);
    const z = h + 0.3 + (1.2 + (i % 3) * 0.25) * (up - down * up);
    const ang = (i / 10) * 2 * Math.PI + p * 5;
    const r = 0.15 + 0.35 * up + 0.1 * Math.sin(p * 9 + i);
    return {
      id: idOf('laub', a, i),
      key: `wald:blatt:${i % 4}`,
      x: a.x + Math.cos(ang) * r,
      y: a.y + Math.sin(ang) * r * 0.8,
      z,
      dir: 's',
      parts: leafParts(K.leaves[i % 4]!),
      foot: 0,
    };
  });
}

/** So nah (Felder, Schachbrett) muss ein Frischling am Laubhaufen sein, damit er mitwühlt */
export const ROOT_NEAR = 3;

/**
 * Laubhaufen (Entwurf E: „ein Frischling wühlt manchmal mit“): Steht ein Frischling höchstens `ROOT_NEAR` Felder vom
 * Haufen, wirbelt bei jedem zweiten Sprung (nach dem Takt, an dem er anfing) auch um ihn Laub hoch, als wühlte er mit.
 * Nur Bild, stumm; bei reduzierter Bewegung ein festes Bild wie der Haufen
 */
function rootleBodies(state: State, world: World, a: Answer, at: RideAt): RideBody[] {
  const start = Math.round(state.tick - a.p * ANSWER_TICKS.laub);
  if (start % 2 !== 0) return [];
  const pig = state.animals.find(
    (b) => b.species === 'frischling' && Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) <= ROOT_NEAR,
  );
  if (!pig) return [];
  const h = world.cell(pig.x, pig.y).h;
  const p = still(at) ? 0.3 : a.p;
  const up = Math.min(1, p / 0.3) * (1 - Math.max(0, (p - 0.3) / 0.7));
  return Array.from({ length: 5 }, (_, i): RideBody => {
    const ang = (i / 5) * 2 * Math.PI + p * 4;
    return {
      id: idOf('wuehlt', a, i),
      key: `wald:frischling:wuehlt:${i % 4}`,
      x: pig.x + Math.cos(ang) * 0.45,
      y: pig.y + Math.sin(ang) * 0.35,
      z: h + 0.2 + (0.5 + (i % 2) * 0.2) * up,
      dir: 's',
      parts: leafParts(K.leaves[(i + 1) % 4]!),
      foot: 0,
    };
  });
}

/** Wurzelbogen: acht goldene Blätter rieseln aus der Krone über dem Bogen und sinken pendelnd bis auf den Boden */
function trickleBodies(world: World, a: Answer, at: RideAt): RideBody[] {
  const h = world.cell(a.x, a.y).h;
  const p = still(at) ? 0.5 : a.p;
  const gold = C.gold;
  return Array.from({ length: 8 }, (_, i): RideBody | null => {
    const q = (p - i * 0.06) / 0.7; // je Blatt etwas später
    if (q <= 0 || q >= 1) return null;
    const dx = ((i * 37) % 7) / 3 - 1;
    const dy = ((i * 53) % 5) / 2.5 - 1;
    return {
      id: idOf('bogen', a, i),
      key: `wald:goldblatt:${i % 4}`,
      x: a.x + dx + 0.25 * Math.sin(q * 7 + i),
      y: a.y + dy * 0.8,
      z: h + 2.6 * (1 - q),
      dir: 's',
      parts: leafParts(gold[i % 4]!),
      foot: 0,
    };
  }).filter((b): b is RideBody => b !== null);
}

/** Die Spechtlöcher (Sitzplätze davor) im Umkreis von 12 Feldern um (x, y), das nächste zuerst */
function holesNear(world: World, x: number, y: number): (readonly [number, number])[] {
  const out: [number, number, number][] = [];
  for (let dy = -12; dy <= 12; dy++)
    for (let dx = -12; dx <= 12; dx++) {
      const c = world.cell(x + dx, y + dy);
      if (c.perch !== undefined && c.region === 'wald') out.push([x + dx, y + dy, Math.hypot(dx, dy)]);
    }
  return out.sort((p, q) => p[2] - q[2]).map(([hx, hy]) => [hx, hy] as const);
}

/**
 * Wurzelbogen: Aus dem nächsten freien Spechtloch schaut kurz ein junger Specht heraus. Sitzen in allen Löchern Spechte
 * (so ist es beim ersten Besuch: Jeder wartet in seinem Loch, bis man ihn trifft), reckt sich der im nächsten Loch ein
 * Stück weiter heraus und sinkt zurück
 */
export function peekBodies(state: State, world: World, a: Answer, at: RideAt): RideBody[] {
  const holes = holesNear(world, a.x, a.y);
  const taken = (h: readonly [number, number]) => state.animals.some((b) => b.x === h[0] && b.y === h[1]);
  const free = holes.find((h) => !taken(h));
  const hole = free ?? holes[0];
  if (!hole) return [];
  const c = world.cell(...hole);
  const p = still(at) ? 0.5 : a.p;
  const rise = arc(p * 1.2);
  return [
    {
      id: idOf('specht', a),
      key: 'wald:specht:guckt',
      x: hole[0],
      y: hole[1],
      // frei: aus dem Loch herauf; besetzt: der Specht dort reckt sich über seinen Platz hinaus
      z: c.h + (c.perch ?? 0) + (free ? -0.3 + 0.3 * rise : 0.25 * rise),
      dir: c.perchDir ?? 's',
      parts: SPECHT_PEEK,
      foot: 0,
    },
  ];
}

/** Die Ziffer `n` groß und hell (wie die Marken der Halte, nur größer), aufrecht, zum Betrachter */
const BADGE = new Map<number, readonly Part[]>();
export function badgeParts(n: number): readonly Part[] {
  let parts = BADGE.get(n);
  if (parts) return parts;
  const px = 0.1;
  const out: Part[] = [[-0.01, -0.3, 0, 0.02, 0.6, 0.8, '#fff8e0', '#fff8e0']];
  (DIGITS[n] ?? []).forEach((line, row) =>
    [...line].forEach((ch, col) => {
      if (ch === '#') out.push([0.01, (1 - col) * px - px / 2, 0.65 - row * px - px, 0.02, px, px, K.ink, K.ink]);
    }),
  );
  BADGE.set(n, (parts = out));
  return parts;
}

/** Zahlenpfad: Die Ziffer schwebt groß über der Scheibe, die Eicheln leuchten nacheinander auf */
function numberBodies(world: World, a: Answer, at: RideAt): RideBody[] {
  const c = world.cell(a.x, a.y);
  const n = c.note ?? 1;
  const p = still(at) ? 1 : a.p;
  const lit = Math.min(n, Math.floor(p * n * 1.6) + 1);
  return [
    {
      id: idOf('zahl', a),
      key: `wald:ziffer:${n}`,
      x: a.x,
      y: a.y,
      z: c.h + 1.9,
      dir: 's',
      parts: badgeParts(n),
      foot: 0,
    },
    ...Array.from({ length: lit }, (_, i): RideBody => ({
      id: idOf('eichel', a, i),
      key: 'wald:eichel:hell',
      x: a.x - 0.5 + (0.5 - (n * 0.16) / 2 + i * 0.16 + 0.08),
      y: a.y + 0.35,
      z: c.h + 0.005,
      dir: 's',
      parts: LIT_NUT,
      foot: 0,
    })),
  ];
}
const LIT_NUT: readonly Part[] = [
  [-0.06, -0.06, 0, 0.12, 0.12, 0.11, K.lit, K.lit],
  [-0.05, -0.05, 0.11, 0.1, 0.1, 0.03, K.cap, K.cap],
];

/** Ausschlag eines Klangholzes (Felder) zur Zeit `p` (0 … 1) seiner Antwort: schwingt aus und kommt zur Ruhe */
export const swingOf = (p: number) => 0.22 * Math.sin(p * Math.PI * 4) * (1 - p);

/** Ein Holzscheit, das am Balken hängt: Schnur und Scheit in seinem Holzton */
const LOG = new Map<number, readonly Part[]>();
function logParts(n: number): readonly Part[] {
  let p = LOG.get(n);
  if (!p) {
    const wood = K.wood[n % K.wood.length]!;
    LOG.set(
      n,
      (p = [
        [-0.02, -0.02, 0.45, 0.04, 0.04, KLANG_BAR - 1.55 - 0.45, C.seam, C.seam],
        [-0.09, -0.09, 0, 0.18, 0.18, 0.45, wood, C.log[1]],
      ]),
    );
  }
  return p;
}

/** Die fünf Klanghölzer: hängen still oder schwingen quer zur Reihe aus, wenn die Figur darunter hindurchlief */
function logBodies(world: World, playing: readonly Answer[], at: RideAt): RideBody[] {
  return decoCells(world, 'klangholz').map(([x, y]): RideBody => {
    const c = world.cell(x, y);
    const a = playing.find((q) => q.x === x && q.y === y);
    const s = a && !still(at) ? swingOf(a.p) : 0;
    const across = klangAcross(world, x, y);
    return {
      id: `wald:klangholz:${x},${y}`,
      key: `wald:klangholz:${c.note ?? 0}`,
      x: x + (across ? 0 : s),
      y: y + (across ? s : 0),
      z: c.h + 1.55,
      dir: 's',
      parts: logParts(c.note ?? 0),
      foot: 0,
    };
  });
}

/** Körper der Orte: Klanghölzer immer, Schiffchen, solange welche schwimmen, Antworten, solange sie dauern; im Schlaf still */
export function orteBodies(state: State, world: World, at: RideAt): readonly RideBody[] {
  if (!world.homes.wald) return [];
  const now = state.sleeping ? [] : answering(state.tick, at.frac);
  return [
    ...logBodies(
      world,
      now.filter((a) => a.what === 'klang'),
      at,
    ),
    ...boatBodies(state, world, at),
    ...now.flatMap((a): RideBody[] => {
      switch (a.what) {
        case 'laub':
          return [...whirlBodies(world, a, at), ...rootleBodies(state, world, a, at)];
        case 'bogen':
          return [...trickleBodies(world, a, at), ...peekBodies(state, world, a, at)];
        case 'zahl':
          return numberBodies(world, a, at);
        case 'stapel':
        case 'anleger':
          return rippleBodies(world, a, at);
        default:
          return [];
      }
    }),
  ];
}

/* ---------- Töne ---------- */

/** Klanghölzer: C4 D4 E4 G4 A4, warm wie Holz (Dreieck, kurz), leise die Oktave darüber */
const KLANG = [261.63, 293.66, 329.63, 392, 440];
/** Zahlenpfad: C5 D5 E5 G5 A5, rund (Sinus) */
const ZAHL = [523.25, 587.33, 659.25, 783.99, 880];
const pick = (list: readonly number[], i: number) => list[Math.max(0, Math.min(list.length - 1, i))]!;

/** Töne der Orte (Entwurf H): Wurzelbogen stumm, Rascheln je Sprung, „plopp“ beim Anlanden, Holzton, Zahl-Ton */
export function orteScore(e: PackEvent): Scored[] | undefined {
  switch (e.type) {
    case 'wurzelbogen':
      return []; // stumm (Entwurf H: „Immer stumm: … Blätterregen, Wurzelbogen“)
    case 'laubhaufen': // kurzes Rascheln: vier ganz leise, kurze Töne abwärts
      return [
        [783.99, 0.05, 'triangle', 0.014, 0.85, 0],
        [659.25, 0.05, 'triangle', 0.014, 0.85, 0.05],
        [587.33, 0.05, 'triangle', 0.012, 0.85, 0.1],
        [523.25, 0.07, 'sine', 0.012, 0.9, 0.15],
      ];
    case 'schiffchen': // „plopp“ nur beim Anlanden, einmal je Schiffchen; losschwimmen und wackeln stumm
      return e.boat === 'an'
        ? [
            [392, 0.09, 'sine', 0.06, 1.6, 0],
            [783.99, 0.12, 'sine', 0.025, 1, 0.06],
          ]
        : [];
    case 'klangholz': {
      const f = pick(KLANG, e.n);
      return [
        [f, 0.35, 'triangle', 0.05, 1, 0],
        [f * 2, 0.2, 'sine', 0.012, 1, 0.01],
      ];
    }
    case 'waldzahl':
      return [[pick(ZAHL, e.n - 1), 0.28, 'sine', 0.045, 1, 0]];
    case 'waldbeeren': // den Ton spielt der Handgriff des Kerns (pflücken, schöpfen)
    case 'waldteich':
      return [];
    default:
      return undefined;
  }
}
