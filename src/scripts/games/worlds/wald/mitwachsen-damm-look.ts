// Die Damm-Aufgabe am Biberteich im Bild (#255 X6e), gleich für 2D und 3D – rein, ohne DOM und Three.js. Alles als
// Körper (`View2D.bodies`, wie der runde Eingang), nur mit dem Schalter `BIBERBAU_LIVE`; kein Feld ändert sich.
// - Der Stöckehaufen am Ufer gleich am Ende des Damms: frische Stöcke kreuz und quer, hell geschnitten, solange eine
//   Lücke offen ist.
// - Die Lücken: Offen fehlt ein Stück Damm, dort ist es dunkel und ein schmaler Strahl Wasser plätschert hindurch in den
//   Teich (bei reduzierter Bewegung still). Zu liegt dort ein frischer heller Stock quer auf dem Damm mit einem Klecks
//   Schlamm; er rutscht in 0,6 s hinein.
// - Das Wasser steigt sanft: Hinter dem Damm (bachaufwärts) steht das Wasser mit jeder Lücke höher, eine glatte Fläche
//   über den Feldern des Bachs gleich am Damm, durchscheinend; jede Stufe gleitet in 2 s hinauf.
// - Seerosen gehen auf: Auf dem Teich liegen acht Blätter mit geschlossenen Knospen; je geschlossene Lücke gehen zwei
//   auf (weiß-rosa, die Mitte hell, kein Gold).
// - Abends (der Damm zu): die Biberfamilie sitzt auf dem Damm und schaut auf den Teich, ein großer Biber in der Mitte,
//   zwei kleine an den Enden. Nur Bild, sie gehen nirgends hin; die Szene ist vorbei, wenn der Abend vorbei ist.
// Gold nirgends: Haufen und Lücken sind keine Knöpfe, Glitzi führt hin. Töne nur als Antwort, leise, aus der
// C-Pentatonik: „nehmen“ ein weiches Rascheln, je Lücke ein hölzernes „tock“ (je Lücke ein Ton höher), die letzte mit
// einem zweiten Ton.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Feinschliff und Damm-Aufgabe (#255 X6e)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { WALD_FINE_MODELS } from '../../../../data/games/worlds/wald/mitwachsen-wald-models';
import type { Dir, Fine, Part } from '../../../../lib/games/front';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { eingangOn } from './mitwachsen-biberbau-tuer';
import { EINGANG_COLORS as M } from './mitwachsen-biberbau-tuer-look';
import { LUECKEN, STOCK_COLORS as S, closedOf, dammOf, dammZu, shutAt, type Damm } from './mitwachsen-damm';

/** Farben: Wasser hinter dem Damm, der Strahl durch eine offene Lücke, Seerosen, Schlamm, das Dunkel einer Lücke */
export const DAMM_COLORS = {
  water: '#5f9ec0',
  waterTop: '#7fb6d2',
  spill: '#9fd0e6',
  foam: '#e8f4f8',
  gap: '#3a2a1c',
  mud: '#5a4430',
  pad: '#4f8a3c',
  padTop: '#6ea64e',
  bud: '#8fb86a',
  petal: '#fbeef2',
  petalPink: '#f2c4d2',
  heart: '#f7e7a8',
} as const;
const D = DAMM_COLORS;
const WOOD: Fine = { skin: 'holz' };

/** Wasserspiegel (wie `WATER_TOP` im Kern), Oberkante des Damms, so viel steigt das Wasser je Lücke */
export const WASSER = { z: 0.8, crest: 1.07, step: 0.045 } as const;
/** Takte (100 ms): ein Stock rutscht hinein, eine Stufe Wasser steigt */
export const RUTSCH = 6;
export const STEIGEN = 20;
/** Ab diesem Abend (0 … 1) sitzt die Biberfamilie auf dem Damm */
export const ABEND = 0.3;

/** Ein Quader: vorn `f`, rechts `r`, unten `z`, Länge `lf` (vorn–hinten), Breite `wr`, Höhe `h` */
const q = (f: number, r: number, z: number, lf: number, wr: number, h: number, c: string, t = c, fine?: Fine): Part =>
  fine ? [f, r, z, lf, wr, h, c, t, undefined, fine] : [f, r, z, lf, wr, h, c, t];

const RIGHT: Readonly<Record<Dir, readonly [number, number]>> = { n: [1, 0], e: [0, 1], s: [-1, 0], w: [0, -1] };

/**
 * Der Stöckehaufen: ein flacher, runder Stapel, von allen Seiten gleich ein Haufen (kein Zaun, kein Wegweiser, keine
 * Beine): drei Lagen dicht an dicht, jede kürzer als die darunter, die Richtung wechselt (unten längs, darüber quer,
 * oben zwei kurze Stücke quer), daneben ein Büschel Moos; am Rand liegen kurze Stücke im Gras. Kein Stock längs liegt
 * hoch (längs nur unten, z 0 … 0,08), der höchste endet bei 0,24. Die geschnittenen Enden hell an beiden Seiten, eine
 * feste Lage, kein Zufall
 */
export function haufenParts(): Part[] {
  const out: Part[] = [];
  const tone = (i: number) => (i % 2 ? S.dark : S.stick);
  // unten längs (vorn–hinten), dicht an dicht, außen kürzer: rund von oben
  [0.34, 0.5, 0.6, 0.6, 0.5, 0.34].forEach((lf, i) => {
    const r = -0.3 + i * 0.1;
    out.push(
      q(-lf / 2, r, 0, lf, 0.09, 0.08, tone(i), S.top, WOOD),
      q(-lf / 2 - 0.02, r, 0, 0.02, 0.09, 0.08, S.cut),
      q(lf / 2, r, 0, 0.02, 0.09, 0.08, S.cut),
    );
  });
  // darüber quer (links–rechts), dicht an dicht, kürzer
  [0.3, 0.44, 0.48, 0.44].forEach((wr, i) => {
    const f = -0.2 + i * 0.1;
    const r = -0.05 - wr / 2;
    out.push(
      q(f, r, 0.08, 0.09, wr, 0.08, tone(i + 1), S.top, WOOD),
      q(f, r - 0.02, 0.08, 0.09, 0.02, 0.08, S.cut),
      q(f, r + wr, 0.08, 0.09, 0.02, 0.08, S.cut),
    );
  });
  // oben zwei kurze Stücke quer, daneben Moos: die Kuppe
  out.push(
    q(-0.1, -0.2, 0.16, 0.09, 0.26, 0.08, S.stick, S.top, WOOD),
    q(-0.1, 0.06, 0.16, 0.09, 0.02, 0.08, S.cut),
    q(0.0, -0.17, 0.16, 0.09, 0.22, 0.08, S.dark, S.top, WOOD),
    q(0.0, 0.05, 0.16, 0.09, 0.02, 0.08, S.cut),
    q(0.1, -0.04, 0.16, 0.12, 0.14, 0.05, M.moss, M.mossTop),
  );
  // am Rand im Gras kurze Stücke, schräg versetzt (vorn rechts, hinten links)
  out.push(
    q(0.32, 0.12, 0, 0.12, 0.06, 0.05, S.dark, S.top, WOOD),
    q(0.38, 0.19, 0, 0.08, 0.06, 0.05, S.stick, S.top, WOOD),
    q(-0.4, -0.34, 0, 0.06, 0.14, 0.05, S.stick, S.top, WOOD),
    q(-0.4, -0.2, 0, 0.06, 0.02, 0.05, S.cut),
  );
  return out;
}

/**
 * Eine Lücke (Blick zum Teich, vorn 0,5 ist die Kante zum Teich; `r` wo quer): offen ein dunkles Stück mit einem
 * schmalen Strahl Wasser über die Kante (`w` 0 … 1 wie weit er gerade fällt, für die Bewegung), zu ein frischer Stock
 * quer mit Schlamm (`p` 0 … 1: so weit hineingerutscht)
 */
export function lueckeParts(r: number, offen: boolean, w = 0.5, p = 1): Part[] {
  if (offen) {
    const z = WASSER.crest - 1 - 0.01; // knapp unter der Oberkante (Teile vom Boden des Felds aus)
    return [
      q(-0.45, r - 0.16, z - 0.02, 0.9, 0.32, 0.04, D.gap),
      q(-0.45, r - 0.1, z - 0.04, 0.9, 0.2, 0.03, D.spill, D.spill),
      // der Strahl über die Kante zum Teich, mit ein wenig Schaum unten
      q(0.45, r - 0.08, WASSER.z - 1 + 0.02, 0.06, 0.16, z - (WASSER.z - 1) - 0.04, D.spill, D.spill),
      q(0.5 + 0.08 * w, r - 0.1, WASSER.z - 1 + 0.01, 0.08, 0.2, 0.025, D.foam, D.foam),
    ];
  }
  const z = WASSER.crest - 1 + 0.25 * (1 - p);
  // zwei frische Stöcke längs im Damm (sie füllen die Lücke), die geschnittenen Enden hell, dazwischen Schlamm
  return [
    q(-0.24, r - 0.19, z - 0.05, 0.13, 0.38, 0.1, S.stick, S.top, WOOD),
    q(0.06, r - 0.19, z - 0.05, 0.13, 0.38, 0.1, S.dark, S.top, WOOD),
    q(-0.24, r + 0.19, z - 0.05, 0.13, 0.03, 0.1, S.cut),
    q(0.06, r - 0.22, z - 0.05, 0.13, 0.03, 0.1, S.cut),
    q(-0.11, r - 0.15, WASSER.crest - 1 - 0.02, 0.17, 0.3, 0.035, D.mud),
  ];
}

/** Ein Seerosenblatt, offen mit Blüte, sonst mit geschlossener Knospe (Mitte des Felds, auf dem Wasser) */
export function seeroseParts(offen: boolean, k = 0): Part[] {
  const z = WASSER.z + 0.03; // knapp über dem Wasser, sonst läge das Blatt in 3D unter dem Spiegel
  const [f, r] = [((k * 37) % 5) * 0.06 - 0.12, ((k * 23) % 5) * 0.06 - 0.12];
  const pad = [
    q(f - 0.22, r - 0.18, z, 0.44, 0.36, 0.02, D.pad, D.padTop),
    q(f - 0.16, r - 0.24, z, 0.32, 0.06, 0.02, D.pad, D.padTop),
    q(f - 0.16, r + 0.18, z, 0.2, 0.06, 0.02, D.pad, D.padTop),
  ];
  if (!offen) return [...pad, q(f - 0.04, r - 0.04, z + 0.02, 0.08, 0.08, 0.1, D.bud, D.bud)];
  return [
    ...pad,
    // vier Blütenblätter weiß, vier rosa dazwischen, die Mitte hell
    q(f - 0.14, r - 0.04, z + 0.02, 0.28, 0.08, 0.06, D.petal, D.petal),
    q(f - 0.04, r - 0.14, z + 0.02, 0.08, 0.28, 0.06, D.petal, D.petal),
    q(f - 0.09, r - 0.09, z + 0.04, 0.18, 0.18, 0.06, D.petalPink, D.petalPink),
    q(f - 0.035, r - 0.035, z + 0.08, 0.07, 0.07, 0.04, D.heart, D.heart),
  ];
}

/** Das gestiegene Wasser hinter dem Damm auf einem Feld des Bachs: eine glatte Fläche in der Höhe `z` (vom Boden 0) */
export const wasserParts = (z: number): Part[] => [q(-0.5, -0.5, WASSER.z, 1, 1, z - WASSER.z, D.water, D.waterTop)];

/** Ein Modell um den Faktor `k` größer oder kleiner (alle Maße) */
const scaled = (parts: readonly Part[], k: number): Part[] =>
  parts.map((p): Part => {
    const [f, r, z, lf, wr, h, ...rest] = p;
    return [f * k, r * k, z * k, lf * k, wr * k, h * k, ...rest];
  });

/** Die Biberfamilie am Abend: der große Biber (wie draußen, `Species.scale` 1,25) und zwei kleine */
export const FAMILIE = { gross: 1.25, klein: 0.75 } as const;

/** Die Seerosen dieser Welt: acht Felder Wasser im Teich rings um die Biberburg (fest gewählt), je Welt einmal */
const LILIES = new WeakMap<World, readonly Point[]>();
export function seerosenOf(world: World, d: Damm): readonly Point[] {
  const known = LILIES.get(world);
  if (known) return known;
  const [cx, cy] = d.cells[Math.floor(d.cells.length / 2)]!;
  const [px, py] = d.pond;
  const out: Point[] = [];
  // Felder Wasser im Teich (jenseits des Damms), nicht am Damm selbst und nicht an der Burg; nach festem Muster verteilt
  const cand: Point[] = [];
  for (let a = 2; a <= 9; a++)
    for (let b = -5; b <= 5; b++) {
      const p: Point = px ? [cx + px * a, cy + b] : [cx + b, cy + py * a];
      const c = world.cell(...p);
      if (c.ground !== 'water' || c.solid || c.deco || world.realm(...p) !== 'wald') continue;
      cand.push(p);
    }
  for (const p of cand) {
    if (out.length >= LUECKEN * 2) break;
    if (out.every((o) => Math.max(Math.abs(o[0] - p[0]), Math.abs(o[1] - p[1])) >= 2)) out.push(p);
  }
  LILIES.set(world, out);
  return out;
}

/** Felder des Bachs gleich hinter dem Damm (bachaufwärts, jedes Feld des Damms eins): dort steigt das Wasser */
export function hinterOf(world: World, d: Damm): Point[] {
  return d.cells
    .map(([x, y]): Point => [x - d.pond[0], y - d.pond[1]])
    .filter(([x, y]) => world.cell(x, y).ground === 'water');
}

const body = (id: string, key: string, [x, y]: Point, z: number, dir: Dir, parts: Part[]): RideBody => ({
  id,
  key,
  x,
  y,
  z,
  dir,
  parts,
  foot: 0,
  fixed: true,
});

/** Wie weit etwas ist, das im Takt `from` begann und `len` Takte dauert (0 … 1); ohne Beginn fertig */
const progress = (from: number | undefined, tick: number, len: number) =>
  from === undefined ? 1 : Math.max(0, Math.min(1, (tick - from) / len));

/** Alle Körper der Damm-Aufgabe je Bild (nur mit dem Schalter und in einer Welt mit Damm) */
export function dammBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!eingangOn()) return [];
  const d = dammOf(world);
  if (!d) return [];
  const closed = closedOf(state.packs);
  const tick = state.tick + at.frac;
  const still = at.reduced || !!at.calm;
  const pondDir = pondDirOf(d);
  const right = RIGHT[pondDir];
  const out: RideBody[] = [];
  const zu = dammZu(state.packs);
  // der Haufen, solange eine Lücke offen ist
  if (!zu) out.push(body('wald:damm-haufen', 'wald:damm-haufen', d.heap, world.cell(...d.heap).h, 'n', haufenParts()));
  // die Lücken, je Feld des Damms ein Körper
  for (const cell of d.cells) {
    const h = world.cell(...cell).h;
    const gaps = d.gaps.filter((g) => g.at[0] === cell[0] && g.at[1] === cell[1]);
    if (!gaps.length) continue;
    const w = still ? 0.5 : (at.now / 900) % 1;
    const step = still ? 2 : Math.floor(w * 3);
    const states = gaps.map((g) => {
      const p = closed.has(g.n) ? progress(shutAt(g.n, state.tick), tick, RUTSCH) : -1;
      return { g, p };
    });
    const parts = states.flatMap(({ g, p }) => {
      // quer auf dem Damm: `t` entlang des Damms (0 … 1), im Rahmen mit Blick zum Teich
      const along = d.along[0] * right[0] + d.along[1] * right[1];
      const r = (g.t - 0.5) * along;
      return p < 0 ? lueckeParts(r, true, step / 3) : lueckeParts(r, false, 0, p);
    });
    const key = `wald:damm-luecke:${states.map(({ p }) => (p < 0 ? 'o' : p.toFixed(1))).join(',')}:${step}`;
    out.push(body(`wald:damm-luecke:${cell[0]},${cell[1]}`, key, cell, h, pondDir, parts));
  }
  // das Wasser hinter dem Damm steigt mit jeder Lücke, jede Stufe sanft
  const n = closed.size;
  if (n > 0) {
    const last = Math.max(...[...closed].map((g) => shutAt(g, state.tick) ?? -Infinity));
    const p = still ? 1 : progress(Number.isFinite(last) ? last : undefined, tick, STEIGEN);
    const z = WASSER.z + WASSER.step * (n - 1 + p);
    const level = z.toFixed(3);
    for (const c of hinterOf(world, d))
      out.push({
        ...body(`wald:damm-wasser:${c[0]},${c[1]}`, `wald:damm-wasser:${level}`, c, 0, 'n', wasserParts(z)),
        sheer: true,
        flat: true,
      });
  }
  // die Seerosen: je geschlossene Lücke gehen zwei auf
  seerosenOf(world, d).forEach((c, i) => {
    const offen = i < 2 * n;
    out.push(body(`wald:damm-seerose:${i}`, `wald:damm-seerose:${i}:${offen}`, c, 0, 'n', seeroseParts(offen, i)));
  });
  // abends sitzt die Biberfamilie auf dem Damm und schaut auf den Teich
  if (zu && (at.evening ?? 0) >= ABEND && !state.sleeping) {
    const mid = Math.floor(d.cells.length / 2);
    const biber = WALD_FINE_MODELS.biber;
    d.cells.forEach((c, i) => {
      if (i !== mid && i !== 0 && i !== d.cells.length - 1) return;
      const k = i === mid ? FAMILIE.gross : FAMILIE.klein;
      const parts = scaled(biber, k).map((p): Part => {
        const [f, r, z, ...rest] = p;
        return [f + 0.05, r, z + WASSER.crest - 1, ...rest];
      });
      out.push(body(`wald:damm-biber:${i}`, `wald:damm-biber:${k}`, c, world.cell(...c).h, pondDir, parts));
    });
  }
  return out;
}

/** Noten (C-Pentatonik): je Lücke ein Ton höher, die letzte dazu die Oktave */
const TOCK = [261.63, 293.66, 329.63, 392.0] as const;

/**
 * Töne der Damm-Aufgabe (nur als Antwort): `nehmen` ein weiches, ganz leises Rascheln aus drei Tönen abwärts, „tock“
 * ein kurzer hölzerner Ton je Lücke (C4 D4 E4 G4), die letzte dazu weich die Oktave darüber (C5). Sonst undefined
 */
export function dammScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'waldamm') return undefined;
  if (e.was === 'nehmen')
    return [
      // jeder Ton rutscht ein Stück abwärts zum nächsten (E5 zur D5, D5 zur C5), wie Stöcke, die sich setzen
      [659.25, 0.05, 'triangle', 0.012, 0.891, 0],
      [587.33, 0.05, 'triangle', 0.011, 0.891, 0.05],
      [523.25, 0.07, 'sine', 0.01, 1, 0.1],
    ];
  const f = TOCK[Math.max(0, Math.min(TOCK.length - 1, (e.n ?? 1) - 1))]!;
  const tock: Scored[] = [
    [f, 0.09, 'triangle', 0.04, 1, 0],
    [f * 2, 0.05, 'sine', 0.01, 1, 0.005],
  ];
  return e.was === 'zu' ? [...tock, [523.25, 0.35, 'sine', 0.02, 1, 0.22]] : tock;
}

/** Für Tests: die Seiten der Lücken (Blick zum Teich), aus dem Damm */
export const pondDirOf = (d: Damm): Dir => (d.pond[0] > 0 ? 'e' : d.pond[0] < 0 ? 'w' : d.pond[1] < 0 ? 'n' : 's');
