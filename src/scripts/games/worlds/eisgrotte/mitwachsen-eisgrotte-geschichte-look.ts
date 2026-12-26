// Die Eisgrotte von innen – Bild und Ton der Geschichte (#255 X3d), gleich für 2D und 3D – rein, ohne DOM und Three.js.
// Alles als Körper (`RideBody`, wie die Geschichte des Gartens oben), nur in der Zone der Figur:
// - Fenster: Das beschlagene Glas malt das Aussehen (mitwachsen-eisgrotte-look.ts). Pustet Jonas eins frei, legt sich
//   klares Glas von der Mitte nach außen darüber (1,5 s), ein paar Reifkörnchen wirbeln zu ihm hin davon und vergehen;
//   dahinter steckt sein Stück Geschichte: Eisblumen (weiße, verzweigte Ranken, in jedem Fenster anders), der Schal des
//   Pinguins (türkis-weiß gestreift, an einem Haken aus Eis, mit Fransen), der alte Schlitten (Kufen und Latten aus Holz,
//   ein Seil). Der Silberfisch ist ein Wesen: Hinter dem freien Fenster sieht man ihn deutlich (-wesen-look.ts).
// - Die große Flocke im Flockensaal: auf einem runden Sockel aus Eis eine hohe, flache Schneeflocke mit sechs Armen und
//   Seitenzweigen, Gesicht zur Ankunft. Matt hellblau, solange nicht alle Fenster frei sind; am Sockel acht kleine
//   Eiskristalle, einer je Fenster, die leuchten, sobald ihr Fenster frei ist. Leuchtet die Flocke, wird sie in 3 s weiß
//   mit weichem Schein, und über dem Saal zieht ein Polarlicht: drei Vorhänge aus türkisen, hellgrünen und hellblauen
//   Bändern hinter der Flocke, die sich langsam wiegen (nach der Uhr; bei reduzierter Bewegung still).
// - Die Schmelzwand: eine Wand aus Milchglas in der Ostwand des Saals. Läuft Jonas hinein, schmilzt sie in 1,2 s von oben
//   nach unten, Tropfen fallen, eine Pfütze aus hellem Eis bleibt; dahinter schimmert ein türkiser Gang. Daneben
//   derselbe Wegweiser wie auf der Lichtung, mit dem Bett (#255 K3, hinter `WEGWEISER_LIVE`).
// Kein Gold (Gold nur für Aktionen), kein Rot, kein Lila. Töne nur als Antwort, leise, kurz, aus der Pentatonik (Liste
// „Alle Töne in der Eisgrotte“ in docs/games/eisgrotte.md).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Eisgrotte: Zone 4 und die Geschichte (#255 X3d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { DIRS, type Fine, type Part } from '../../../../lib/games/front';
import { SHOULDER } from '../../mitwachsen-inside-camera';
import { SLIDE, wayBackSign, type Geheim } from '../../mitwachsen-inside-geheim';
import { zoneOf } from '../../mitwachsen-inside-zonen';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import { wayBackBody } from '../../mitwachsen-wegweiser-look';
import type { World } from '../../mitwachsen-world';
import { RAUSCHEN, type Scored } from '../../sfx';
import { EISGROTTE_PLACE } from './mitwachsen-eisgrotte';
import { BILD_AB, FENSTER_COLORS, bildParts, glasParts, reifParts } from './mitwachsen-eisgrotte-fenster-look';
import {
  FENSTER_PLAN,
  LEUCHT,
  PUST,
  eisgrotteStory,
  geschichteOf,
  isFree,
  progressOf,
  schmelzOf,
  schmelzOpen,
  type Fenster,
} from './mitwachsen-eisgrotte-geschichte';

/** Farben: klares Glas, Reif, Eisblumen, der Schal, Holz, die Flocke matt und leuchtend, Polarlicht; kein Gold, Rot, Lila */
export const GESCHICHTE_COLORS = {
  ...FENSTER_COLORS,
  // #255 X3e: matt, aber hell genug, dass sie über der Schulter nicht schiefergrau wirkt (bis Schritt d #b8d0e4)
  flakeDim: '#d2e6f4',
  flakeDimTop: '#e8f3fa',
  flakeLit: '#f6fcff',
  flakeLitTop: '#ffffff',
  flakeCore: '#9ff0ec',
  base: '#9cc8e4',
  baseTop: '#dff1fb',
  gem: '#8fb4cc',
  gemLit: '#8ff0e8',
  auroraA: '#7ff0d8',
  auroraB: '#a8f0b8',
  auroraC: '#9fd8ff',
  auroraTop: '#e8fff6',
  pane: '#cfe4f0',
  paneTop: '#e9f4fa',
  passage: '#2f7f9c',
  passageGlow: '#8ff0e8',
  puddle: '#dff1fb',
  drop: '#e8f8ff',
} as const;
const C = GESCHICHTE_COLORS;
const GLOW: Fine = { halo: true, noShadow: true };

/** Ein Quader im Körper (Blick nach vorn): vorn, rechts, unten, tief, breit, hoch (nicht um die Mitte) */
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

/** Steht das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: RideAt) => at.reduced || !!at.calm;
const ease = (p: number) => p * p * (3 - 2 * p);

const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const mid = (ps: readonly (readonly [number, number])[]): [number, number] => [
  ps.reduce((a, p) => a + p[0], 0) / ps.length,
  ps.reduce((a, p) => a + p[1], 0) / ps.length,
];

/** Ein Fenster im Bild: vor ihm (auf der Mitte seiner Felder davor), Blick ins Fenster; nur, wenn es frei ist */
function fensterBody(f: Fenster, i: number, world: World, state: State, at: RideAt): RideBody[] {
  const st = geschichteOf(state.packs);
  if (!isFree(st, f.id) || !f.front.length) return [];
  const quiet = still(at);
  const p = quiet ? 1 : ease(progressOf(st.frei[f.id], state.tick + at.frac, PUST));
  const step = Math.round(p * 10) / 10;
  const front = f.front[0]!;
  // das Stück Geschichte erst, wenn der Beschlag mehr als halb gewichen ist (vorher stünde es vor dem Beschlag)
  const bild = step >= BILD_AB ? bildParts(f.bild, i) : [];
  const parts = [...bild, ...glasParts(step), ...(step < 1 ? reifParts(step) : [])];
  return [
    {
      id: `innen:fenster:${f.id}`,
      key: `innen:fenster:${f.bild}:${i}:${step}`,
      x: mid(f.front.map((v) => v.at))[0],
      y: mid(f.front.map((v) => v.at))[1],
      z: world.cell(...front.at).h,
      dir: front.to,
      parts,
      landmark: true,
      fixed: true,
      foot: 0,
    },
  ];
}

/** Maße der großen Flocke (Felder): Mitte über dem Boden, Länge eines Arms, Dicke; Sockel hoch und breit */
export const FLOCKE_FORM = { z: 1.45, arm: 0.95, thick: 0.12, base: 0.3, baseW: 1.7 } as const;

/** So viele Eiskristalle sitzen am Sockel der Flocke: einer je Fenster */
export const GEMS = FENSTER_PLAN.length;

/**
 * Die große Flocke (`glow` 0 … 1: matt bis leuchtend) auf ihrem Sockel, flach und hoch, Gesicht nach vorn; am Sockel
 * acht kleine Kristalle, `lit` sagt je Fenster (Reihe wie `FENSTER_PLAN`), ob er leuchtet. Sechs Arme aus kleinen
 * Würfeln (in 60°-Schritten), an jedem zwei Paar Seitenzweige, in der Mitte ein türkiser Kern
 */
export function flockeParts(glow: number, lit: readonly boolean[]): Part[] {
  const { z, arm, thick, base, baseW } = FLOCKE_FORM;
  const on = glow >= 0.5;
  const [col, top] = on ? [C.flakeLit, C.flakeLitTop] : [C.flakeDim, C.flakeDimTop];
  const fine = glow > 0 ? GLOW : undefined;
  const out: Part[] = [
    // der runde Sockel aus Eis: zwei Lagen über Kreuz
    q(-baseW / 2, -baseW / 2 + 0.2, 0, baseW, baseW - 0.4, base, C.base, C.baseTop),
    q(-baseW / 2 + 0.2, -baseW / 2, 0, baseW - 0.4, baseW, base, C.base, C.baseTop),
  ];
  const cube = (r: number, h: number, s: number, c = col, t = top) =>
    out.push(q(-thick / 2, r - s / 2, z + h - s / 2, thick, s, s, c, t, fine));
  for (let a = 0; a < 6; a++) {
    const ang = (a * Math.PI) / 3 + Math.PI / 2;
    const [cr, ch] = [Math.cos(ang), Math.sin(ang)];
    for (let k = 1; k <= 8; k++) cube(cr * (k / 8) * arm, ch * (k / 8) * arm, 0.13);
    // zwei Paar Seitenzweige, schräg nach außen
    for (const [at, len] of [
      [0.45, 0.28],
      [0.72, 0.18],
    ] as const)
      for (const s of [-1, 1]) {
        const b = ang + s * (Math.PI / 3);
        for (let k = 1; k <= 3; k++)
          cube(cr * at * arm + Math.cos(b) * (k / 3) * len, ch * at * arm + Math.sin(b) * (k / 3) * len, 0.09);
      }
    cube(cr * arm * 1.04, ch * arm * 1.04, 0.1); // Spitze
  }
  out.push(q(-thick / 2 - 0.01, -0.16, z - 0.16, thick + 0.02, 0.32, 0.32, C.flakeCore, C.flakeCore, fine)); // Kern
  // die acht Kristalle rings am Sockel, vorn beginnend
  for (let i = 0; i < GEMS; i++) {
    const ang = (i / GEMS) * Math.PI * 2;
    const [f, r] = [Math.cos(ang) * (baseW / 2 - 0.15), Math.sin(ang) * (baseW / 2 - 0.15)];
    const g = lit[i] ?? false;
    out.push(
      q(
        f - 0.06,
        r - 0.06,
        base,
        0.12,
        0.12,
        0.2,
        g ? C.gemLit : C.gem,
        g ? C.flakeLitTop : C.base,
        g ? GLOW : undefined,
      ),
    );
  }
  return out;
}

/**
 * Steht die Flocke zwischen Auge und Figur? Über der Schulter steht das Auge `SHOULDER.back` hinter ihr (gegen ihren
 * Blick), von oben (2D) schaut die Ansicht von Süden: Liegt eines der Felder der Flocke auf der Linie dorthin oder bis zwei
 * Felder südlich der Figur in ihrer Spalte, wird sie durchscheinend (die hohen Dinge des Aussehens fallen in 3D an
 * dieser Stelle ganz weg; ein Körper kann das nicht, darum durchscheinend). So verdeckt sie Jonas nie, wenn er hinter ihr
 * zu den Fenstern geht
 */
export function flockeInWay(
  flocke: readonly Point[],
  player: { x: number; y: number; dir: keyof typeof DIRS },
): boolean {
  const [dx, dy] = DIRS[player.dir];
  const on = new Set(flocke.map((p) => `${p[0]},${p[1]}`));
  for (let k = 0; k <= SHOULDER.back; k += 0.25) {
    if (on.has(`${Math.round(player.x - dx * k)},${Math.round(player.y - dy * k)}`)) return true;
  }
  return [1, 2].some((k) => [-1, 0, 1].some((o) => on.has(`${player.x + o},${player.y + k}`)));
}

/** Die große Flocke im Bild */
function flockeBody(world: World, state: State, at: RideAt): RideBody[] {
  const story = eisgrotteStory(world);
  if (!story.mitte || !story.flocke[0]) return [];
  const veil = flockeInWay(story.flocke, state.player);
  const st = geschichteOf(state.packs);
  const lit = FENSTER_PLAN.map((f) => isFree(st, f.id));
  const glow = st.flocke === undefined ? 0 : still(at) ? 1 : progressOf(st.flocke, state.tick + at.frac, LEUCHT);
  const g = Math.round(glow * 6) / 6;
  return [
    {
      id: 'innen:flocke',
      key: `innen:flocke:${g.toFixed(2)}:${lit.map((b) => (b ? 1 : 0)).join('')}`,
      x: story.mitte[0],
      y: story.mitte[1],
      z: world.cell(...story.flocke[0]).h,
      dir: story.blick,
      parts: flockeParts(g, lit),
      landmark: true,
      fixed: true,
      foot: 0,
      ...(g > 0 && { shine: true as const }),
      ...(veil && { sheer: true as const }),
    },
  ];
}

/**
 * Das Polarlicht über dem Saal (hinter der Flocke, um ihre Mitte; vorn ist zur Ankunft): drei Vorhänge, jeder so weit
 * hinter der Flocke (`back`), so breit (`half` je Seite) und aus so vielen Bändern; Unterkante und größte Höhe über dem
 * Boden; eine langsame Welle (`period` ms), in `steps` Bildern
 */
export const POLARLICHT = {
  back: [1.5, 2.6, 3.7],
  half: [6, 8, 10],
  bands: 30,
  z: 2.35,
  tall: 1.8,
  period: 12000,
  steps: 16,
} as const;

/** Die Bänder des Polarlichts zum Bild `k` (0 … steps − 1); bei stillem Bild das erste */
export function polarlichtParts(k: number): Part[] {
  const { back, half, bands, z, tall, steps } = POLARLICHT;
  const colors = [C.auroraA, C.auroraB, C.auroraC];
  const out: Part[] = [];
  back.forEach((b, v) => {
    const w = (half[v]! * 2) / bands;
    for (let i = 0; i < bands; i++) {
      // eine Welle läuft langsam durch den Vorhang: Höhe und Unterkante je Streifen, sanft von Streifen zu Streifen
      const phase = (k / steps) * Math.PI * 2 + i * 0.32 + v * 1.3;
      const h = tall * (0.5 + 0.3 * Math.sin(phase) + 0.2 * Math.sin(phase * 0.5 + v * 2));
      const r = -half[v]! + i * w;
      const lift = 0.25 * Math.sin(phase * 0.7 + 1);
      // schmale Streifen mit Lücken: ein Vorhang aus Licht, keine Kacheln; oben heller
      const c = colors[(Math.floor(i / 5) + v) % 3]!;
      out.push(q(-b, r, z + lift, 0.03, w * 0.5, Math.max(0.3, h), c, C.auroraTop, GLOW));
    }
  });
  return out;
}

/** Das Polarlicht im Bild, sobald die Flocke leuchtet: es zieht langsam (nach der Uhr), bei stillem Bild steht es */
function polarlichtBody(world: World, state: State, at: RideAt): RideBody[] {
  const story = eisgrotteStory(world);
  const st = geschichteOf(state.packs);
  if (!story.mitte || !story.flocke[0] || st.flocke === undefined) return [];
  if (progressOf(st.flocke, state.tick + at.frac, LEUCHT) < 0.5) return [];
  const k = still(at) ? 0 : Math.floor((at.now / POLARLICHT.period) * POLARLICHT.steps) % POLARLICHT.steps;
  return [
    {
      id: 'innen:polarlicht',
      key: `innen:polarlicht:${k}`,
      x: story.mitte[0],
      y: story.mitte[1],
      z: world.cell(...story.flocke[0]).h,
      dir: story.blick,
      parts: polarlichtParts(k),
      landmark: true,
      fixed: true,
      sheer: true,
      shine: true,
      aloft: true,
      foot: 0,
    },
  ];
}

/**
 * Die Schmelzwand (`p` 0 … 1: so weit geschmolzen): Milchglas in der Wand (vorn bei 0,5, 2 Felder breit), das von oben
 * nach unten schmilzt; dabei fallen Tropfen, am Fuß bleibt eine flache Pfütze aus hellem Eis. Ganz geschmolzen: dahinter
 * ein türkiser Gang mit hellem Schein
 */
export function schmelzwandParts(p: number): Part[] {
  const h = 1.85 * (1 - p);
  const out: Part[] = [];
  if (p > 0) {
    out.push(q(0.44, -0.86, 0, 0.06, 1.72, 1.75, C.passage, C.passage)); // der Gang dahinter
    out.push(q(0.43, -0.4, 0.3, 0.02, 0.8, 1.2, C.passageGlow, C.passageGlow, GLOW)); // sein Schein
    out.push(q(0.1, -0.8, 0, 0.32, 1.6, 0.012, C.puddle, C.puddle)); // die Pfütze
  }
  if (h > 0.02) {
    out.push(q(0.42, -0.95, 0, 0.08, 1.9, h, C.pane, C.paneTop));
    if (p > 0 && p < 1)
      for (let i = 0; i < 5; i++) {
        const fall = (p * 3 + i * 0.37) % 1;
        out.push(q(0.36, -0.8 + i * 0.38, h * (1 - fall), 0.04, 0.04, 0.06, C.drop, C.drop));
      }
  }
  return out;
}

/** Wie weit die Schmelzwand geschmolzen ist (0 … 1); ein Takt aus einem früheren Laden heißt ganz, bei stillem Bild auch */
function melted(at: number | undefined, state: State, ride: RideAt): number {
  if (at === undefined) return 0;
  if (at > state.tick || still(ride)) return 1;
  return ease(Math.max(0, Math.min(1, (state.tick - at + ride.frac) / SLIDE)));
}

/** Die Schmelzwand und der Wegweiser daneben */
function schmelzBodies(world: World, state: State, at: RideAt): RideBody[] {
  const open = schmelzOpen(state.packs);
  return schmelzOf(world).flatMap((g: Geheim) => {
    const p = Math.round(melted(open[g.id], state, at) * 10) / 10;
    const [x, y] = mid(g.from);
    const sign = wayBackSign(world, g);
    return [
      {
        id: `innen:${g.id}`,
        key: `innen:schmelzwand:${p}`,
        x,
        y,
        z: world.cell(...g.from[0]!).h,
        dir: g.into,
        parts: schmelzwandParts(p),
        landmark: true,
        fixed: true,
        foot: 0,
      } satisfies RideBody,
      ...(sign
        ? [
            wayBackBody(
              g.id,
              sign.at,
              world.cell(Math.floor(sign.at[0]), Math.floor(sign.at[1])).h,
              sign.to,
              sign.facing,
            ),
          ]
        : []),
    ];
  });
}

/** Alles der Geschichte im Bild, nur in der Zone der Figur (die anderen Zonen sind eigene Karten, nicht zu sehen) */
export function geschichteBodies(state: State, world: World, at: RideAt): RideBody[] {
  if (!world.insides?.has('eisgrotte') || world.realm(state.player.x, state.player.y) !== 'eisgrotte') return [];
  const me: Point = [state.player.x, state.player.y];
  const zone = zoneOf(world, 'eisgrotte', EISGROTTE_PLACE, me);
  const story = eisgrotteStory(world);
  const out: RideBody[] = story.fenster.flatMap((f, i) =>
    f.floor === zone ? fensterBody(f, i, world, state, at) : [],
  );
  if (zone === 'flockensaal')
    out.push(...flockeBody(world, state, at), ...polarlichtBody(world, state, at), ...schmelzBodies(world, state, at));
  return out;
}

/** Für Tests: die Felder eines Fensters als Schlüssel */
export const fensterKeys = (f: Fenster): string[] => f.cells.map(key);

/* ---------- Töne ---------- */

/**
 * Die Töne der Geschichte, nur als Antwort, leise (höchstens 0,026), kurz (unter 1,3 s), C-Pentatonik:
 * - 'pusten': ein Fenster wird frei, ein weiches Hauchen (Rauschen um 1,2 kHz), dann ein gläsernes E6
 * - 'fensterglanz': ein freies Fenster glänzt, G6 sehr leise
 * - 'flockenglanz': die Flocke glitzert, E6 und A6 sehr leise
 * - 'schmelzwand': die Wand schmilzt, ein leises Rieseln (Rauschen um 0,7 kHz), zwei Tropfen A5 und E5
 * - 'flocke': die große Flocke leuchtet auf, C5 E5 G5 C6 E6 nacheinander, weich
 */
export const GESCHICHTE_TOENE = {
  pusten: [
    [1200, 0.5, RAUSCHEN, 0.012, 1, 0],
    [1318.51, 0.35, 'sine', 0.014, 1, 0.35],
  ],
  fensterglanz: [[1567.98, 0.2, 'sine', 0.01, 1, 0]],
  flockenglanz: [
    [1318.51, 0.18, 'sine', 0.01, 1, 0],
    [1760, 0.2, 'sine', 0.008, 1, 0.12],
  ],
  schmelzwand: [
    [700, 0.9, RAUSCHEN, 0.014, 1, 0],
    [880, 0.12, 'sine', 0.012, 1.3, 0.3],
    [659.25, 0.12, 'sine', 0.01, 1.3, 0.7],
  ],
  flocke: [
    [523.25, 0.3, 'sine', 0.026, 1, 0],
    [659.25, 0.3, 'sine', 0.024, 1, 0.18],
    [783.99, 0.3, 'sine', 0.022, 1, 0.36],
    [1046.5, 0.35, 'sine', 0.02, 1, 0.54],
    [1318.51, 0.4, 'sine', 0.016, 1, 0.72],
  ],
} satisfies Readonly<Record<string, readonly Scored[]>>;

/** Was der Geschichte gehört (Art im Ereignis `innenwesen`) */
export type GeschichteArt = keyof typeof GESCHICHTE_TOENE;

/** Ton zu einem Ereignis der Geschichte; ein anderes: undefined */
export function geschichteScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'innenwesen' || !(e.who in GESCHICHTE_TOENE)) return undefined;
  return GESCHICHTE_TOENE[e.who as GeschichteArt].map((t): Scored => [...t]);
}
