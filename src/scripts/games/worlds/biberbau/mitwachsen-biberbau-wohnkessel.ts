// Der Biberbau von innen – Dinge im Wohnkessel (#255 X6d, Schritt d „Zone 4 mit der Geschichte“): das große Blätternest
// frei in der Mitte (darin die Biberkinder, mitwachsen-biberbau-tiere-look.ts), die Spielecke mit Tannenzapfen und die
// Lichterkette an der Wand rings um den Kessel, die bis zum Ende der Geschichte dunkel hängt (ihr Leuchten zeichnet
// mitwachsen-biberbau-geschichte-look.ts). Hub-Seite „Der Biberbau“: „der runde Wohnkessel mit dem großen Blätternest
// (9), der Schlussraum … Spielecke (E) mit Tannenzapfen … Beim letzten geht die Lichterkette im Wohnkessel an“. Für das
// Aussehen des Biberbaus (`biberbauThings` in mitwachsen-biberbau-look.ts), in 2D und 3D dieselben Teile; kein Gold.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Zone 4 und die Geschichte (#255 X6d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Dir, Part } from '../../../../lib/games/front';
import { STEP, cellHash, dirOf } from '../../mitwachsen-inside-look';
import { placeMap, planCells } from '../../mitwachsen-inside-zonen';
import type { World } from '../../mitwachsen-world';
import { BIBERBAU_PLACE, HINTER, LOCH, NEST, WALK } from './mitwachsen-biberbau';
import { WOHNKESSEL } from './mitwachsen-biberbau-zonen';
import { C, MOOS, WOOD, cellsOn, wallFace } from './mitwachsen-biberbau-teile';

/** Das Blätternest: Höhe des Rands aus Zweigen und des Laubs darin (über dem Boden) */
export const NEST_FORM = { rim: 0.42, leaves: 0.3 } as const;

/**
 * Das große Blätternest (`N`, 4 × 4, fest, frei im Raum): ein runder Rand aus Zweigen in zwei Lagen (die Ecken
 * abgeschrägt), darin dicht Herbstlaub in drei Tönen, an der Rückseite ein Polster aus Moos; ein paar Blätter liegen
 * obenauf. Die Biberkinder sitzen darin
 */
export function blaetternest(world: World): Part[] {
  const cells = cellsOn(world, NEST);
  if (!cells.length) return [];
  const x0 = Math.min(...cells.map((p) => p[0]));
  const y0 = Math.min(...cells.map((p) => p[1]));
  const x1 = Math.max(...cells.map((p) => p[0])) + 1;
  const y1 = Math.max(...cells.map((p) => p[1])) + 1;
  const h = world.cell(...cells[0]!).h;
  const { rim, leaves } = NEST_FORM;
  const [w, d] = [x1 - x0, y1 - y0];
  const out: Part[] = [
    // das Laub in der Mitte, rund aus zwei gekreuzten Flächen
    [x0 + 0.3, y0 + 0.6, h, w - 0.6, d - 1.2, leaves, C.leaf2, C.leaf1],
    [x0 + 0.6, y0 + 0.3, h, w - 1.2, d - 0.6, leaves, C.leaf2, C.leaf1],
  ];
  // der Rand: vier lange Seiten aus Zweigen und vier kurze schräg an den Ecken, unten dunkel, oben heller
  const sides: Part[] = [
    [x0 + 0.7, y0, h, w - 1.4, 0.3, rim, C.stick, C.stickTop, undefined, WOOD],
    [x0 + 0.7, y1 - 0.3, h, w - 1.4, 0.3, rim, C.stickDark, C.stickTop, undefined, WOOD],
    [x0, y0 + 0.7, h, 0.3, d - 1.4, rim, C.stickDark, C.stickLight, undefined, WOOD],
    [x1 - 0.3, y0 + 0.7, h, 0.3, d - 1.4, rim, C.stick, C.stickLight, undefined, WOOD],
    [x0 + 0.25, y0 + 0.25, h, 0.55, 0.55, rim - 0.04, C.stickDark, C.stickTop, undefined, WOOD],
    [x1 - 0.8, y0 + 0.25, h, 0.55, 0.55, rim - 0.04, C.stick, C.stickTop, undefined, WOOD],
    [x0 + 0.25, y1 - 0.8, h, 0.55, 0.55, rim - 0.04, C.stick, C.stickLight, undefined, WOOD],
    [x1 - 0.8, y1 - 0.8, h, 0.55, 0.55, rim - 0.04, C.stickDark, C.stickLight, undefined, WOOD],
  ];
  out.push(...sides);
  // obenauf auf dem Rand quer liegende Zweige, hell
  out.push([x0 + 0.9, y0 + 0.05, h + rim, w - 1.8, 0.08, 0.05, C.stickLight, C.stickTop, undefined, WOOD]);
  out.push([x0 + 0.05, y0 + 1.0, h + rim, 0.08, d - 2.0, 0.05, C.stickLight, C.stickTop, undefined, WOOD]);
  // ein Polster aus Moos an der Rückseite (Norden im Plan heißt im Bild hinten: der kleinste Rand in y)
  out.push([x0 + 0.9, y0 + 0.3, h + leaves - 0.04, w - 1.8, 0.4, 0.12, C.moss, C.mossTop, undefined, MOOS]);
  // ein paar Blätter obenauf (fest je Feld)
  for (const [x, y] of cells) {
    const k = cellHash(x, y, 91);
    const j = cellHash(x, y, 92);
    out.push([x + 0.15 + k * 0.4, y + 0.2, h + leaves, 0.24, 0.18, 0.014, k > 0.6 ? C.leaf3 : C.leafTop, C.leafTop]);
    out.push([
      x + 0.1 + j * 0.4,
      y + 0.6,
      h + leaves,
      0.2,
      0.16,
      0.014,
      j > 0.7 ? C.moss : C.leaf3,
      j > 0.7 ? C.mossTop : C.leaf3,
    ]);
  }
  return out;
}

/** Ein Tannenzapfen, aufrecht: vier Lagen Schuppen, nach oben schmaler, braun mit hellen Spitzen */
export function zapfenParts(x: number, y: number, h: number, size = 1): Part[] {
  const out: Part[] = [];
  const s = 0.2 * size;
  for (let i = 0; i < 4; i++) {
    const k = 1 - i * 0.18;
    const w = s * k;
    out.push([x - w / 2, y - w / 2, h + i * 0.07 * size, w, w, 0.07 * size, i % 2 ? C.bark : C.stick, C.stickLight]);
  }
  out.push([x - 0.02, y - 0.02, h + 0.28 * size, 0.04, 0.04, 0.04, C.stickDark, C.stickDark]); // der Stiel
  return out;
}

/**
 * Der Fund am Ende der Spielecke `E`: Tannenzapfen, ein kleiner Haufen auf dem Feld und ein paar verstreut auf den Feldern
 * daneben (fest je Feld), einer liegt umgekippt
 */
export function spielecke(world: World): Part[] {
  const out: Part[] = [];
  for (const [x, y] of cellsOn(world, 'E')) {
    const h = world.cell(x, y).h;
    out.push(...zapfenParts(x + 0.35, y + 0.4, h, 1.1));
    out.push(...zapfenParts(x + 0.68, y + 0.62, h, 0.9));
    out.push(...zapfenParts(x + 0.52, y + 0.5, h + 0.2, 0.8)); // obenauf
    out.push([x + 0.1, y + 0.72, h, 0.28, 0.14, 0.12, C.bark, C.stickLight]); // einer liegt umgekippt
    for (const d of ['n', 'e', 's', 'w'] as const) {
      const [nx, ny] = [x + STEP[d][0], y + STEP[d][1]];
      const c = world.cell(nx, ny);
      if (c.solid || world.realm(nx, ny) !== 'biberbau') continue;
      const k = cellHash(nx, ny, 93);
      if (k > 0.45) out.push(...zapfenParts(nx + 0.3 + k * 0.4, ny + 0.6 - k * 0.3, c.h, 0.8));
    }
  }
  return out;
}

/** Die Lichterkette: Höhe an der Wand (über dem Boden), Größe der Lichter, jedes wievielte Feld an der Wand ein Licht */
export const KETTE = { z: 1.62, bulb: 0.32, every: 2, ring: 11 } as const;

/** Ein Platz an der Lichterkette: Boden-Feld vor der Wand, Richtung in die Wand, Nummer in der Reihe ringsum */
export type KettenPlatz = { readonly x: number; readonly y: number; readonly to: Dir; readonly i: number };

/** Vor diesen Stücken in der Wand hängt keine Kette (Loch, Hintertür) */
const KEEP_FREE = new Set<string>([LOCH, HINTER.wall]);

const KETTEN = new WeakMap<World, { cord: KettenPlatz[]; lights: KettenPlatz[] }>();

/**
 * Wo die Lichterkette hängt (je Welt einmal): an der Außenwand des runden Kessels, auf jedem Boden-Feld des Plans, das
 * an Wand grenzt und weiter als `KETTE.ring` Felder von der Mitte des Kessels liegt (nicht an dem Block um den Gang (8)),
 * nicht in der Spielecke (ab Spalte 37) und nicht vor einem Loch oder der Hintertür; der Reihe nach rings um die Mitte.
 * Jedes `KETTE.every`-te Feld trägt ein Licht (`lights`), über alle hängt die Schnur (`cord`)
 */
export function kettenPlaetze(world: World): { cord: KettenPlatz[]; lights: KettenPlatz[] } {
  const memo = KETTEN.get(world);
  if (memo) return memo;
  const map = placeMap(world, 'biberbau', BIBERBAU_PLACE);
  const none = { cord: [], lights: [] };
  if (!map || !planCells(BIBERBAU_PLACE, 'wohnkessel', NEST).length) return none;
  const nest = planCells(BIBERBAU_PLACE, 'wohnkessel', NEST)[0]!;
  if (world.realm(...map('wohnkessel', nest[0], nest[1] + 4)) !== 'biberbau') return none;
  const rows = WOHNKESSEL.rows;
  const ch = (c: number, r: number) => rows[r]?.[c] ?? '#';
  const [mc, mr] = [(rows[0]!.length - 1) / 2, (rows.length - 1) / 2];
  const spots: { p: Point; to: Dir; a: number }[] = [];
  rows.forEach((row, r) =>
    [...row].forEach((x, c) => {
      if (!WALK.has(x) || c >= 37 || Math.hypot(c - mc, r - mr) <= KETTE.ring) return;
      const SIDES = [
        [0, -1],
        [1, 0],
        [0, 1],
        [-1, 0],
      ] as const;
      if (SIDES.some(([dc, dr]) => KEEP_FREE.has(ch(c + dc, r + dr)))) return;
      for (const [dc, dr] of SIDES) {
        // nur an der Außenwand: der Block um den Gang (8) mitten im Kessel liegt innerhalb des Rings
        if (ch(c + dc, r + dr) !== '#' || Math.hypot(c + dc - mc, r + dr - mr) <= KETTE.ring) continue;
        const p = map('wohnkessel', c, r);
        const to = dirOf(p, map('wohnkessel', c + dc, r + dr));
        if (!to) continue;
        spots.push({ p, to, a: Math.atan2(r - mr, c - mc) });
        break;
      }
    }),
  );
  spots.sort((a, b) => a.a - b.a);
  const cord = spots.map((s, i): KettenPlatz => ({ x: s.p[0], y: s.p[1], to: s.to, i }));
  const out = { cord, lights: cord.filter((s) => s.i % KETTE.every === 0) };
  KETTEN.set(world, out);
  return out;
}

/** Farben der Kette, solange sie dunkel ist: die Schnur und die Lichter aus (matt) */
export const KETTE_COLORS = { cord: '#4a3426', off: '#9a8466', offTop: '#b09a7a' } as const;

/**
 * Die Lichterkette, dunkel: über jedes Feld an der Wand eine dünne Schnur (in der Mitte des Felds ein wenig tiefer
 * durchhängend), an jedem Licht eine matte Kugel. Leuchten tut sie erst am Ende (Körper in der Geschichte)
 */
export function lichterkette(world: World): Part[] {
  const out: Part[] = [];
  const { cord, lights } = kettenPlaetze(world);
  for (const s of cord) {
    const h = world.cell(s.x, s.y).h;
    const face = wallFace([[s.x, s.y]], s.to);
    const flat = !STEP[s.to][0];
    const a = flat ? s.x : s.y;
    out.push(face(a, a + 0.35, h + KETTE.z + 0.06, 0.03, 0.05, KETTE_COLORS.cord, KETTE_COLORS.cord));
    out.push(face(a + 0.35, a + 0.65, h + KETTE.z + 0.03, 0.03, 0.05, KETTE_COLORS.cord, KETTE_COLORS.cord));
    out.push(face(a + 0.65, a + 1, h + KETTE.z + 0.06, 0.03, 0.05, KETTE_COLORS.cord, KETTE_COLORS.cord));
  }
  for (const s of lights) {
    const h = world.cell(s.x, s.y).h;
    const face = wallFace([[s.x, s.y]], s.to);
    const m = (STEP[s.to][0] ? s.y : s.x) + 0.5;
    const b = KETTE.bulb;
    out.push(face(m - b / 2, m + b / 2, h + KETTE.z - b, b, 0.12, KETTE_COLORS.off, KETTE_COLORS.offTop));
  }
  return out;
}

/** Alle Dinge des Wohnkessels (nur, was gebaut ist: ohne die Zone keine) */
export const zoneFourThings = (world: World): Part[] => [
  ...blaetternest(world),
  ...spielecke(world),
  ...lichterkette(world),
];
