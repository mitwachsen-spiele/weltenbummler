// Die Sturmglocke um die Pyramide im Bild (#217 Aufgabe 11, Regeln in mitwachsen-sand-fackeln.ts; ersetzt die
// Bildraten-Probe aus Aufgabe 0), gleich für 2D und 3D – rein, ohne DOM und Three.js. Ein Objekt (`sturmBodies`):
// schräge Sandbänder in Ocker, Sand und Rost kreisen um die Pyramide, Körnchen fliegen gegenläufig, oben eine Haube aus
// Staubwolken mit einem Loch, durch das der Deckstein blinkt; mit jeder Flamme langsamer, die Haube heller. Auch über
// dem Nebel (`landmark`), durchscheinend, wenn sie im Bild vor der Figur steht; ohne echten Schatten (Bildrate).
// Der Abzug (etwa 10 s, einmal im Spiel): die Drehung wird langsamer, die Bänder sinken zu Sandhaufen, die Haube löst
// sich in helle Wölkchen auf, ein Glitzern zieht einmal um den Deckstein; die Haufen bleiben am Fuß liegen. Ab und zu
// blinkt der Deckstein auf, nie im Takt (auch über dem Nebel: schon von weitem zu sehen). Bei reduzierter Bewegung steht
// alles still, bleibt aber gestreift und gewölkt. Stumm. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Pyramide außen)

import type { Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import { PYRAMIDE_COLORS as C, STURM } from '../../../../data/games/worlds/sand/mitwachsen-sand-pyramide';
import { stillFire } from '../../mitwachsen-fire';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { leaving, litOf, pyramidOf, stormGone, type Pyramid } from './mitwachsen-sand-fackeln';
import { LUFT, PEAK, body, clamp, mp, twinkle } from './mitwachsen-sand-pyramide-look';

/** Die drei Töne der Bänder: Ocker, heller Sand, Rost */
const STURM_TONES = C.storm;

/* ---------- Sturmglocke ---------- */

/** Fortschritt der Drehung, Stufe für Stufe weiter (stetig, auch wenn sie langsamer wird; nur Bild) */
const spin = { phase: 0, last: undefined as number | undefined };

/** Farbe zwischen zwei Tönen `a` und `b` (#rrggbb) bei `t` (0 … 1), in acht Stufen */
function mix(a: string, b: string, t: number): string {
  const q = Math.round(clamp(t) * 8) / 8;
  const ch = (s: string, i: number) => parseInt(s.slice(1 + 2 * i, 3 + 2 * i), 16);
  const hex = (i: number) =>
    Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * q)
      .toString(16)
      .padStart(2, '0');
  return `#${hex(0)}${hex(1)}${hex(2)}`;
}

/**
 * Teil der Glocke: die hintere Hälfte (2D zeichnet sie vor der Pyramide, so verdeckt diese sie), die vordere und die
 * Haube (ein Schleier aus Staub über der Pyramide)
 */
export type Half = 'back' | 'front' | 'hood';

/**
 * Bänder einer Lage `l` der Glocke (Mitte bei 0, 0): je Band kurze Stücke am Kreis entlang, jedes ein wenig höher als
 * das vorige (schräg); nur die Stücke der eigenen Hälfte (`mine`)
 */
function layerParts(l: number, turn: number, sink: number, mine: (y: number) => boolean): Part[] {
  const out: Part[] = [];
  const r = STURM.r * (1 - l * 0.05);
  const z0 = (0.3 + l * ((STURM.tall - 3.4) / STURM.layers)) * (1 - sink);
  for (let i = 0; i < STURM.bands; i++) {
    const a0 = turn + (i / STURM.bands) * 2 * Math.PI + l * 0.55; // jede Lage weiter gedreht: schräge Bänder
    const tone = STURM_TONES[(i + l) % 3]!;
    for (let k = 0; k < STURM.pieces; k++) {
      const a = a0 + k * 0.07;
      const [cx, cy] = [Math.sin(a) * r, -Math.cos(a) * r];
      // das Band läuft am Kreis entlang (Richtung cos a, sin a): quer im Bild vorn und hinten, in die Tiefe an den Seiten
      const [w, d] = [0.3 + 0.95 * Math.abs(Math.cos(a)), 0.3 + 0.95 * Math.abs(Math.sin(a))];
      const z = z0 + k * 0.17 * (1 - sink);
      if (mine(cy)) out.push(mp(cx - w / 2, cy - d / 2, z, w, d, 0.42 * (1 - sink * 0.5), tone, tone, LUFT));
    }
  }
  return out;
}

/**
 * Teile einer Hälfte der Sturmglocke (Lagen relativ zu ihrer Mitte, `hole`: die Mitte der Pyramide relativ zur Mitte der
 * Glocke, darüber das Loch der Haube): Stufe der Drehung `s`, `lit` brennende Schalen (Haube heller), `sink` wie weit
 * die Bänder schon zu Sand gesunken sind (0 … 1), `cloud` wie weit die Haube sich aufgelöst hat (0 … 1, 1: fort). Die
 * Bänder sind schräge Streifen aus kurzen Stücken, jedes ein wenig höher als das vorige; die Haube ein Ring aus runden
 * Wolken mit einem Loch über dem Deckstein
 */
export function bellParts(
  s: number,
  lit: number,
  hole: readonly [number, number],
  half: Half,
  sink = 0,
  cloud = 0,
): Part[] {
  const out: Part[] = [];
  const turn = (s / STURM.stages) * ((2 * Math.PI) / STURM.bands);
  const R = STURM.r;
  const mine = (y: number) => (half === 'back' ? y < 0 : half === 'front' && y >= 0);
  if (sink < 1) for (let l = 0; l < STURM.layers; l++) out.push(...layerParts(l, turn, sink, mine));
  if (sink < 1)
    for (let i = 0; i < STURM.grains; i++) {
      const a = -2 * turn + (i / STURM.grains) * 2 * Math.PI;
      const rr = R * (0.8 + (i % 4) * 0.05);
      const [x, y] = [Math.sin(a) * rr, -Math.cos(a) * rr];
      const g = 0.18 + (i % 3) * 0.06; // Körnchen und kleine Kringel
      if (mine(y)) out.push(mp(x, y, (0.6 + (i % 5) * 2.1) * (1 - sink), g, g, g, C.grain, C.grain, LUFT));
    }
  if (half === 'hood' && cloud < 1) {
    const hood = mix(C.hood[0], C.hood[1], lit / 6 + cloud);
    const [hx, hy] = hole;
    for (let i = 0; i < STURM.caps; i++) {
      const a = (i / STURM.caps) * 2 * Math.PI + turn * 0.5;
      const r = 8.6 + cloud * 5;
      const size = 4.6 * (1 - cloud) + (cloud > 0 ? 0.5 : 0);
      const [cx, cy] = [hx + Math.sin(a) * r, hy - Math.cos(a) * r];
      const z = STURM.tall - 1 + (i % 3) * 0.3 + cloud * 2.5;
      const h = 0.8 * (1 - cloud * 0.6);
      out.push(
        mp(cx - size / 2, cy - size * 0.35, z, size, size * 0.7, h, hood, hood, LUFT),
        mp(cx - size * 0.35, cy - size / 2, z + 0.15, size * 0.7, size, h, hood, hood, LUFT),
      );
    }
  }
  return out;
}

/** Die Haufen aus Sand am Fuß der Pyramide (je Welt fest): auf Feldern ihres äußersten Rings, nicht vor der Tür */
const heapCells = new WeakMap<World, readonly [number, number][]>();
function heapsOf(world: World, pyr: Pyramid): readonly [number, number][] {
  let out = heapCells.get(world);
  if (out) return out;
  const ring = [...pyr.cells]
    .filter(([, d]) => d === 0)
    .map(([k]) => k.split(',').map(Number) as [number, number])
    .filter(([x, y]) => !pyr.niche.some((p) => Math.abs(p[0] - x) + Math.abs(p[1] - y) <= 3))
    .sort((a, b) => hash(217, a[0], a[1]) - hash(217, b[0], b[1]));
  heapCells.set(world, (out = ring.slice(0, STURM.heaps)));
  return out;
}

/** Ein Haufen aus Sand, so hoch wie `g` (0 … 1, er wächst beim Abzug), am Feld (relativ zum Anker in seiner Mitte) */
const heapParts = (g: number): Part[] => [
  mp(-0.55, -0.45, 0, 1.1, 0.9, 0.28 * g, C.heap[0], C.heap[1], LUFT),
  mp(-0.32, -0.28, 0.28 * g, 0.64, 0.56, 0.2 * g, C.heap[0], C.heap[1], LUFT),
];

/** Wann der Deckstein aufblinkt (0 … 1 über 0,5 s), null dazwischen: alle 4,5 bis 7,5 s, nie im Takt */
function glintAt(now: number): number | null {
  const every = 6000;
  const k = Math.floor(now / every);
  for (const r of [k, k - 1]) {
    const start = r * every + (hash(217, r, 7) % 3000) - 1500;
    const t = now - start;
    if (t >= 0 && t < 500) return t / 500;
  }
  return null;
}

/** Der Glanz des Decksteins (auch über dem Nebel: Hier ist etwas, schon von der Oase aus), still keiner */
function glintBodies(pyr: Pyramid, h: number, at: RideAt): RideBody[] {
  const glint = stillFire(at) ? null : glintAt(at.now);
  const s = glint === null ? 0 : Math.round(Math.sin(glint * Math.PI) * 3) / 3;
  if (s <= 0) return [];
  const [cx, cy] = pyr.centre;
  const parts = twinkle(C.cap[1], 0.3 * s);
  return [body('sand:glanz', `sand:glanz:${s}`, cx + 0.5, cy + 0.5, h + PEAK + 0.15, parts, { landmark: true })];
}

/** Haufen am Fuß, so hoch wie `g` (0 … 1): Sie wachsen, während der Sturm abzieht, und bleiben für immer */
function heapBodies(world: World, pyr: Pyramid, g: number): RideBody[] {
  if (g <= 0) return [];
  const q = Math.round(g * 4) / 4;
  return heapsOf(world, pyr).map(([x, y], i) =>
    body(`sand:haufen:${i}`, `sand:haufen:${q}`, x + 0.5, y + 0.5, world.cell(x, y).h, heapParts(q)),
  );
}

/** Ein Glitzern zieht einmal um den Deckstein (Glitzi fliegt um ihn), am Ende des Abzugs (`q` 0 … 1) */
function circleBodies(pyr: Pyramid, h: number, q: number): RideBody[] {
  const [cx, cy] = pyr.centre;
  const out: RideBody[] = [];
  for (let i = 0; i < 8; i++) {
    const a = q * 2 * Math.PI - i * 0.22;
    if (a < 0) continue;
    const color = C.puff[i % C.puff.length]!;
    const [x, y] = [cx + 0.5 + Math.sin(a) * 1.8, cy + 0.5 - Math.cos(a) * 1.8];
    const parts = twinkle(color, i ? 0.08 : 0.12);
    out.push(body(`sand:kreis:${i}`, `sand:puste:${color}`, x, y, h + PEAK + 0.3, parts, { landmark: true }));
  }
  return out;
}

/**
 * Stufe der Drehung jetzt: stetig weiter, mit jeder Flamme langsamer (`lit`), beim Abzug (`p`) bis zum Stillstand; still
 * immer die erste
 */
function spinAt(at: RideAt, lit: number, p: number | undefined): number {
  const slow = STURM.slow[Math.min(lit, STURM.slow.length - 1)]!;
  const brake = p === undefined ? 1 : 1 - clamp(p / 0.5);
  const dt = spin.last === undefined ? 0 : at.now - spin.last;
  spin.last = at.now;
  if (stillFire(at)) return 0;
  if (dt > 0 && dt < 500) spin.phase = (spin.phase + (dt / (STURM.stepMs * slow)) * brake) % STURM.stages;
  return Math.floor(spin.phase);
}

/**
 * Die Glocke selbst in zwei Hälften, während des Abzugs sinkend und sich auflösend. 2D zeichnet einen Körper in der Reihe
 * seines Ankers: die hintere Hälfte mit Anker an ihrem hinteren Rand (vor der Pyramide gezeichnet, die sie verdeckt),
 * die vordere mit Anker an ihrem vorderen Rand (über der Pyramide, hinter allem davor), durchscheinend, wenn die Figur im
 * Bild hinter ihr steht
 */
function bellBodies(state: State, pyr: Pyramid, h: number, s: number, lit: number, p: number | undefined): RideBody[] {
  const sink = p === undefined ? 0 : Math.round(clamp((p - 0.15) / 0.5) * 20) / 20;
  const cloud = p === undefined ? 0 : Math.round(clamp((p - 0.35) / 0.35) * 20) / 20;
  if (sink >= 1 && cloud >= 1) return [];
  const [[bx, by], [cx, cy]] = [pyr.bell, pyr.centre];
  const hole: [number, number] = [cx - bx, cy - by];
  const { x: px, y: py } = state.player;
  const [ax, front, back] = [bx + 0.5, by + 0.5 + STURM.r, by + 0.5 - STURM.r];
  const across = Math.abs(px + 0.5 - ax) <= STURM.r + STURM.sheer;
  const sheer = py + 0.5 < front && across;
  // die hintere Hälfte verdeckt die Figur nur, wenn die Pyramide zur Kamera liegt und die Figur vor ihrem Rand steht
  const backSheer = py + 0.5 < back && across;
  const k = p === undefined ? `${s}:${lit}` : `fort:${s}:${sink}:${cloud}`;
  const shift = (parts: Part[], dy: number): Part[] => parts.map((q) => [q[0] - dy, ...q.slice(1)] as unknown as Part);
  return [
    body(
      'sand:sturm:hinten',
      `sand:sturm:hinten:${k}`,
      ax,
      back,
      h,
      shift(bellParts(s, lit, hole, 'back', sink, cloud), STURM.r),
      {
        landmark: true,
        ...(backSheer ? { sheer: true as const } : {}),
      },
    ),
    body(
      'sand:sturm',
      `sand:sturm:${k}`,
      ax,
      front,
      h,
      shift(bellParts(s, lit, hole, 'front', sink, cloud), -STURM.r),
      {
        landmark: true,
        ...(sheer ? { sheer: true as const } : {}), // ganz durchscheinend (ohne `veil`): Die Figur dahinter bleibt zu sehen
      },
    ),
    // die Haube: ein Schleier aus Staub (durchscheinend wie die Sandfahnen), über der Pyramide; steht die Figur im Bild
    // hinter der Glocke (die Pyramide liegt zur Kamera), fehlt sie, sonst läge sie als Schleier über dem halben Bild
    ...(sheer
      ? []
      : [
          body(
            'sand:sturm:haube',
            `sand:sturm:haube:${k}`,
            ax,
            front,
            h,
            shift(bellParts(s, lit, hole, 'hood', sink, cloud), -STURM.r),
            {
              landmark: true as const,
              sheer: true as const,
              veil: true as const,
            },
          ),
        ]),
  ];
}

/**
 * Sturmglocke, Abzug, Haufen und Glanz des Decksteins je Bild. Solange der Sturm da ist, kreist die Glocke (langsamer mit
 * jeder Flamme); zieht er ab, sinken die Bänder, die Haube löst sich auf, ein Glitzern zieht um den Deckstein; danach
 * bleiben nur die Haufen am Fuß
 */
export function sturmBodies(state: State, world: World, at: RideAt): RideBody[] {
  const pyr = pyramidOf(world);
  if (!pyr) return [];
  const lit = litOf(state.packs).size;
  const p = leaving(state.tick, at.frac);
  const gone = stormGone(state.packs);
  const h = world.cell(...pyr.niche[0]!).h;
  const heaps = p !== undefined ? clamp((p - 0.3) / 0.4) : gone ? 1 : 0;
  const out = [...glintBodies(pyr, h, at), ...heapBodies(world, pyr, heaps)];
  if (gone && p === undefined) {
    spin.last = undefined;
    return out;
  }
  out.push(...bellBodies(state, pyr, h, spinAt(at, lit, p), lit, p));
  if (p !== undefined && p >= 0.75) out.push(...circleBodies(pyr, h, (p - 0.75) / 0.25));
  return out;
}
