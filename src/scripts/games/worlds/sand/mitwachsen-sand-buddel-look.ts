// Buddelstellen der Wüstenwelt im Bild (#217 Aufgabe 11b, Regeln in mitwachsen-sand-buddel.ts), gleich für 2D und 3D –
// rein, ohne DOM und Three.js. Alles als Körper (`buddelBodies`), weil es sich mit dem Spielstand ändert: die Stelle als
// Fleck aus weichem, hellem Sand mit Wellen (heute noch nicht gebuddelt), glatt (heute schon gebuddelt und zugeweht);
// das Loch, das beim Buddeln wächst, mit einem Rand aus Aushub, und das der Wind danach langsam zuweht (Körner wehen
// hinein); Sand, der beim Buddeln fliegt; der Fund, der aus dem Loch steigt, mit einem Glitzern schwebt und neben dem
// Loch versinkt (der Skarabäus krabbelt davon, aus der Quelle sprudeln Tropfen, das Loch steht voll Wasser). Die Figur
// kniet dabei und schaufelt (`buddelPose`, `View2D.digging`). Ein sanfter Ton je Fund, zwei Töne aus der C-Pentatonik
// (`buddelScore`); Buddeln und Zuwehen sind still. Die Funde in der Leiste unten (`buddelFinds`, `View2D.finds`). Bei
// reduzierter Bewegung und „Kamera bewegen: aus“ fliegt nichts, der Fund steht still über dem Loch. Kein Rot, kein
// Gold. Teil des Welt-Pakets der Wüste.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Buddelstellen)

import type { Dir, Fine, Part } from '../../../../lib/games/front';
import type { RegionId } from '../../../../data/games/mitwachsen';
import {
  BUDDEL,
  BUDDEL_COLORS as C,
  BUDDEL_LOOK,
  FUNDE,
} from '../../../../data/games/worlds/sand/mitwachsen-sand-buddel';
import { DROP, puffParts, scaled } from '../../../../data/games/worlds/sand/mitwachsen-erdmaennchen-model';
import { PYRAMIDE_COLORS } from '../../../../data/games/worlds/sand/mitwachsen-sand-pyramide';
import { hash } from '../../../../lib/games/rng';
import type { PackEvent } from '../../mitwachsen-pack-types';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { AlbumFind, DrawDeco } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import type { Scored } from '../../sfx';
import { ZU_TICKS, diggingAt, dugOn, fundeOf, holesAt, spotsOf, zuAt, type Hole } from './mitwachsen-sand-buddel';
import { body, mp, twinkle } from './mitwachsen-sand-pyramide-look';

/** Deko-Arten, die dieses Bild zeichnet: Die Stelle selbst ist ein Körper (sie ändert sich mit dem Spielstand) */
export const BUDDEL_DECOS = ['buddelstelle'] as const;
/** Die Stelle hat keine festen Quader; was man sieht, kommt aus `buddelBodies` */
export const buddelDeco: DrawDeco = () => [];

/** Glatt, ohne Muster und ohne Schatten (flach am Boden) */
const FLAT: Fine = { noShadow: true };
const clamp = (v: number) => Math.max(0, Math.min(1, v));
/** So weit (Felder) um die Figur zeichnet das Bild die Stellen */
const NEAR = 18;

/**
 * Eine runde Scheibe um die Mitte (Halbmesser `r`, Höhe `h` ab `z`): `n` Quader über Kreuz, deren Ecken gleichmäßig auf
 * dem Kreis liegen (drei: ein Zwölfeck für Kleines, fünf: rund genug für den großen Fleck; #217 Aufgabe 11d: vorher las
 * man Fleck und Loch als Kästchen)
 */
const round = (r: number, z: number, h: number, side: string, top: string, n = 3): Part[] =>
  Array.from({ length: n }, (_, i) => ((i + 0.5) * 90) / n).map((deg) => {
    const [a, b] = [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
    return mp(-a, -b, z, 2 * a, 2 * b, h, side, top, FLAT);
  });

/** Der runde Fleck aus weichem Sand, auf dem die Stelle liegt (heller als der Boden, größer als ein Feld) */
const PATCH: Part[] = [
  ...round(BUDDEL_LOOK.patch + 0.08, 0, 0.008, C.saum, C.saum, 5), // ein weicher Saum zum Boden hin
  ...round(BUDDEL_LOOK.patch, 0, 0.014, C.soft[0], C.soft[1], 5),
];

/**
 * Weicher, gewellter Sand: auf dem runden Fleck vier Wellen quer, jede aus drei Stücken, die auf und ab schwingen (am
 * Rand des Flecks kürzer), oben ein heller Kamm, davor ein schmaler Schatten. So erkennt man die Stelle von weitem
 */
const WELLE: Part[] = [
  ...PATCH,
  ...[-0.36, -0.12, 0.12, 0.36].flatMap((y, i) => {
    const half = Math.sqrt(BUDDEL_LOOK.patch ** 2 - y * y) - 0.1;
    const w = (2 * half) / 3;
    return [0, -0.045, 0].flatMap((dy, j): Part[] => {
      const [x, yy] = [-half + j * w, y + dy + (i % 2 ? 0.02 : 0)];
      return [
        mp(x, yy + 0.05, 0.014, w - 0.02, 0.045, 0.016, C.welle[0], C.welle[0], FLAT), // Schatten
        mp(x, yy, 0.014, w - 0.02, 0.055, 0.036, C.welle[1], C.welle[1], FLAT), // Kamm
      ];
    });
  }),
];

/** Heute schon gebuddelt und zugeweht: nur der glatte Fleck, ohne Wellen */
const GLATT: Part[] = PATCH;

/**
 * Das Loch, `q` 0 … 1 so weit gebuddelt (beim Zuwehen flacher und kleiner): eine runde Mulde, innen dunkler Sand, ganz
 * innen noch dunkler, auf einem flachen Hügel aus Aushub; rundum liegen Häufchen aus geworfenem Sand (die Mitte bleibt
 * offen, so sieht man in 2D wie in 3D hinein); `wet`: Wasser steht darin (die Quelle)
 */
function holeParts(q: number, wet: boolean): Part[] {
  if (q <= 0) return [];
  const r = 0.1 + (BUDDEL_LOOK.hole - 0.1) * q;
  const mound = 0.008 + 0.022 * q;
  const deep = wet ? C.wasser : C.loch;
  const [a, b] = C.rand;
  const out: Part[] = [
    ...round(r + 0.16 * q + 0.04, 0.014, mound, a, b, 4), // der flache Hügel aus Aushub
    ...round(r, 0.014 + mound, 0.004, deep[0], deep[0]),
    ...round(r * 0.55, 0.018 + mound, 0.004, deep[1], deep[1]),
  ];
  // Häufchen aus geworfenem Sand rundum, verschieden hoch (fest je Platz, nie Kästchen in einer Reihe)
  for (let i = 0; i < 8; i++) {
    const ang = ((i + 0.5) * Math.PI) / 4 + (i % 2 ? 0.12 : -0.08);
    const d = r + 0.05 + 0.04 * (i % 3) * q;
    const s = (0.07 + 0.025 * ((i * 5) % 3)) * (0.5 + 0.5 * q);
    const h = (0.025 + 0.012 * ((i * 7) % 4)) * q;
    if (h < 0.006) continue;
    out.push(mp(Math.cos(ang) * d - s / 2, Math.sin(ang) * d - s / 2, 0.014 + mound, s, s, h, C.haufen, b, FLAT));
  }
  return out;
}

/** Stufen, in denen das Loch wächst und zuweht (für den Bild-Cache der 3D-Ansicht) */
const STEPS = 8;
const step = (q: number) => Math.round(clamp(q) * STEPS) / STEPS;

/** Ist das Bild still (reduzierte Bewegung, „Kamera bewegen: aus“)? */
const still = (at: Pick<RideAt, 'reduced' | 'calm'>) => at.reduced || !!at.calm;

/**
 * Die Buddelstellen je Bild: jede als Fleck (gewellt oder glatt), ein offenes Loch mit Aushub, beim Buddeln fliegender
 * Sand, danach der Fund und beim Zuwehen Körner, die hineinwehen. Nur in der Nähe der Figur
 */
export function buddelBodies(
  state: Pick<State, 'tick' | 'day' | 'packs' | 'player' | 'sleeping'>,
  world: World,
  at: RideAt,
): RideBody[] {
  const spots = spotsOf(world);
  if (!spots.length) return [];
  const dug = dugOn(state.packs, state.day);
  const holes = new Map(holesAt(state.tick).map((h) => [h.n, h]));
  const out: RideBody[] = [];
  for (const [x, y] of spots) {
    if (Math.hypot(x - state.player.x, y - state.player.y) > NEAR) continue;
    const n = world.cell(x, y).note ?? 0;
    const z = world.cell(x, y).h;
    const h = holes.get(n);
    const flat = dug.has(n) ? GLATT : WELLE;
    out.push(
      body(`sand:buddel:${n}`, dug.has(n) ? 'sand:buddel:glatt' : 'sand:buddel:welle', x + 0.5, y + 0.5, z, flat),
    );
    if (h) out.push(...holeBodies(h, z, state.tick, at));
    else if (dug.has(n)) out.push(...puffed(n, x, y, z, state.tick, at));
  }
  return out;
}

/** Heute schon gebuddelt: Läuft die Figur wieder darauf, stiebt still ein wenig Sand (zwei Wölkchen, `ZU_TICKS`) */
function puffed(n: number, x: number, y: number, z: number, tick: number, at: RideAt): RideBody[] {
  const t0 = zuAt(n, tick);
  if (t0 === undefined) return [];
  const p = (tick - t0 + at.frac) / ZU_TICKS;
  if (p < 0 || p >= 1) return [];
  const k = Math.round((still(at) ? 0.6 : 0.4 + 0.6 * Math.sin(p * Math.PI)) * 4) / 4;
  return [-1, 1].map((side) =>
    body(`sand:buddel:zu:${n}:${side}`, `sand:buddel:zu:${k}`, x + 0.5 + side * 0.25, y + 0.62, z + 0.02, puffParts(k)),
  );
}

/** Wo das Loch liegt: vor der Figur (aus der Richtung, aus der sie kam), noch im Feld der Stelle */
const holeAt = (h: Hole): [number, number] => [h.x + 0.5 + h.dx * 0.3, h.y + 0.5 + h.dy * 0.3];

/** Ein offenes Loch zur Zeit `tick`: Buddeln (wachsend, Sand fliegt), Fund, Zuwehen (Körner wehen hinein) */
function holeBodies(h: Hole, z: number, tick: number, at: RideAt): RideBody[] {
  const p = tick - h.tick + at.frac; // Takte seit Beginn
  const [hx, hy] = holeAt(h);
  const fund = FUNDE[h.n];
  const wet = fund?.way === 'quelle' && p >= BUDDEL.dig;
  const quiet = still(at);
  const out: RideBody[] = [];
  const fill = clamp((p - BUDDEL.dig - BUDDEL.show) / BUDDEL.fill);
  const q = p < BUDDEL.dig ? step(quiet ? 1 : p / BUDDEL.dig) : step(1 - fill);
  if (q > 0) out.push(body(`sand:loch:${h.n}`, `sand:loch:${q}:${wet}`, hx, hy, z, holeParts(q, wet)));
  if (p < BUDDEL.dig) {
    if (!quiet) out.push(...flying(h, hx, hy, z, at.now));
  } else if (p < BUDDEL.dig + BUDDEL.show && fund) {
    const r = (p - BUDDEL.dig) / BUDDEL.show;
    if (fund.way === 'quelle') out.push(...spring(h, hx, hy, z, r, quiet));
    else out.push(...shown(h, hx, hy, z, r, quiet, fund.way === 'krabbelt'));
  } else if (fill < 1 && !quiet) out.push(...windIn(h, hx, hy, z, at.now));
  return out;
}

/** Sand fliegt beim Buddeln: vier Körner in Bögen aus dem Loch, abwechselnd nach links und rechts der Figur */
function flying(h: Hole, hx: number, hy: number, z: number, now: number): RideBody[] {
  const [sx, sy] = h.dx || h.dy ? [-h.dy, h.dx] : [1, 0]; // quer zur Figur
  const out: RideBody[] = [];
  for (let i = 0; i < 4; i++) {
    const t = (now / (BUDDEL.hand * 2) + i / 4) % 1;
    const side = i % 2 ? 1 : -1;
    const d = 0.12 + 0.55 * t;
    const color = C.korn[i % C.korn.length]!;
    out.push(
      body(
        `sand:buddel:korn:${h.n}:${i}`,
        `sand:buddel:korn:${color}`,
        hx + sx * side * d + h.dx * 0.15 * t,
        hy + sy * side * d + h.dy * 0.15 * t,
        z + 0.08 + Math.sin(t * Math.PI) * 0.5,
        [mp(-0.035, -0.035, 0, 0.07, 0.07, 0.07, color, color, FLAT)],
      ),
    );
  }
  return out;
}

/** Glitzern um einen Fund (Vanille, Rosa, Himmelblau wie Glitzis Funken; kein Gold) */
const GLITZER = PYRAMIDE_COLORS.puff;

/**
 * Der Fund zeigt sich (`r` 0 … 1 der Zeit): Er steigt aus dem Loch, schwebt sanft mit einem Glitzern über ihm und sinkt
 * zuletzt kleiner werdend zurück (er ist jetzt im Album). Der Skarabäus hüpft heraus und krabbelt davon, bis er sich
 * eingräbt. Still: der Fund steht ruhig über dem Loch
 */
function shown(h: Hole, hx: number, hy: number, z: number, r: number, quiet: boolean, crawls: boolean): RideBody[] {
  const fund = FUNDE[h.n]!;
  if (crawls && !quiet) return crawling(h, hx, hy, z, r);
  const rise = quiet ? 1 : clamp(r / 0.3);
  const sink = quiet ? 1 : 1 - clamp((r - 0.82) / 0.18);
  const bob = quiet ? 0 : Math.sin(r * Math.PI * 3) * 0.05;
  const k = Math.round(sink * 4) / 4;
  if (k <= 0) return [];
  // er schwebt zur Kamera hin vor das Loch und zur Seite, weg von der Figur (in 2D sonst hinter ihrem Kopf), dabei
  // größer als im Album; darunter liegt ein weicher Schatten auf dem Sand, so hebt er sich vom hellen Fleck ab
  const lift = 0.05 + rise * 0.75 + bob;
  const side = h.dx || 1; // seitlich: nach Osten, oder weiter in Blickrichtung, wenn die Figur nach Osten/Westen schaut
  const [fx, fy] = [hx + side * rise * 0.4, hy + rise * 0.55];
  const parts = scaled(fund.show ?? fund.parts, fund.scale * SHOW * k);
  const out = [
    body(
      `sand:fund:schatten:${h.n}`,
      `sand:fund:schatten:${k}`,
      fx,
      fy,
      z,
      round(0.2 * k, 0.016, 0.004, C.schatten, C.schatten),
    ),
    body(`sand:fund:${h.n}`, `sand:fund:${h.n}:${k}`, fx, fy, z + lift, parts),
  ];
  if (!quiet && rise >= 1)
    for (let i = 0; i < 3; i++) {
      const a = r * Math.PI * 4 + (i * Math.PI * 2) / 3;
      const color = GLITZER[i % GLITZER.length]!;
      out.push(
        body(
          `sand:fund:glitzer:${h.n}:${i}`,
          `sand:fund:glitzer:${color}`,
          fx + Math.cos(a) * 0.4,
          fy + Math.sin(a) * 0.4,
          z + lift + 0.15,
          twinkle(color, 0.09),
        ),
      );
    }
  return out;
}

/** So viel größer zeigt sich ein Fund über dem Loch als sein Modell */
const SHOW = 1.5;

/** Wohin der Skarabäus krabbelt: weg von der Figur, geradeaus über das Loch hinaus */
const AWAY: Readonly<Record<string, Dir>> = { '1,0': 'e', '-1,0': 'w', '0,1': 's', '0,-1': 'n' };

/** Der Skarabäus hüpft aus dem Loch, landet daneben und krabbelt davon, bis er sich in den Sand gräbt */
function crawling(h: Hole, hx: number, hy: number, z: number, r: number): RideBody[] {
  const fund = FUNDE[h.n]!;
  const [ax, ay] = h.dx || h.dy ? [h.dx, h.dy] : [0, 1];
  const dir = AWAY[`${ax},${ay}`] ?? 's';
  const hop = clamp(r / 0.25);
  const walk = clamp((r - 0.3) / 0.6);
  const dig = 1 - clamp((r - 0.9) / 0.1);
  const k = Math.round(dig * 4) / 4;
  if (k <= 0) return [];
  const d = 0.25 * hop + 1.3 * walk;
  const lift = Math.sin(hop * Math.PI) * 0.4 + (walk > 0 ? Math.abs(Math.sin(walk * Math.PI * 8)) * 0.015 : 0);
  const parts = scaled(fund.parts, fund.scale * k);
  return [body(`sand:fund:${h.n}`, `sand:fund:${h.n}:${k}`, hx + ax * d, hy + ay * d, z + lift, parts, { dir })];
}

/** Die kleine Quelle: Tropfen sprudeln in Bögen aus dem Loch und fallen zurück; still steht ein Tropfen darüber */
function spring(h: Hole, hx: number, hy: number, z: number, r: number, quiet: boolean): RideBody[] {
  if (quiet) return [body(`sand:quelle:${h.n}:0`, 'sand:quelle', hx, hy, z + 0.35, DROP)];
  const out: RideBody[] = [];
  const strength = Math.sin(clamp(r) * Math.PI);
  for (let i = 0; i < 5; i++) {
    const t = (r * 4 + i / 5) % 1;
    const a = (hash(217, h.n, i) % 360) * (Math.PI / 180);
    const d = 0.28 * t;
    out.push(
      body(
        `sand:quelle:${h.n}:${i}`,
        'sand:quelle',
        hx + Math.cos(a) * d,
        hy + Math.sin(a) * d,
        z + 0.06 + Math.sin(t * Math.PI) * 0.55 * strength,
        DROP,
      ),
    );
  }
  return out;
}

/** Der Wind weht das Loch langsam zu: ab und zu gleitet ein Korn am Boden ins Loch (nie im Takt: je Loch versetzt) */
function windIn(h: Hole, hx: number, hy: number, z: number, now: number): RideBody[] {
  const period = 2300 + (hash(217, h.n, 3) % 700);
  const t = ((now + (hash(217, h.n, 5) % period)) % period) / 1100;
  if (t >= 1) return [];
  const from = 0.75 * (1 - t);
  const color = C.korn[1];
  return [
    body(`sand:buddel:wind:${h.n}`, `sand:buddel:korn:${color}`, hx - from, hy - from * 0.3, z + 0.03, [
      mp(-0.03, -0.03, 0, 0.06, 0.06, 0.05, color, color, FLAT),
    ]),
  ];
}

/**
 * Bild der Hände der knienden Figur (0 … 3, `digFigure`), solange sie an einer Buddelstelle buddelt; still immer das
 * zweite (beide Hände halb unten); sonst undefined
 */
export function buddelPose(state: Pick<State, 'tick' | 'player'>, now: number, reduced: boolean): number | undefined {
  const h = diggingAt(state.tick);
  if (!h || state.player.x !== h.x || state.player.y !== h.y) return undefined;
  return reduced ? 1 : Math.floor(now / BUDDEL.hand) % 4;
}

/** Die Funde in der Leiste unten, solange die Figur in der Wüste ist: alle sechs, gefunden in Farbe */
export function buddelFinds(state: Pick<State, 'packs'>, realm: RegionId): readonly AlbumFind[] | undefined {
  if (realm !== 'sand') return undefined;
  const found = fundeOf(state.packs);
  return FUNDE.map((f, n) => ({ id: f.id, parts: f.show ?? f.parts, scale: f.scale, found: found.has(n) }));
}

/* ---------- Töne ---------- */

/**
 * Je Fund ein sanfter Ton aus zwei Noten der C-Pentatonik (Sinus, leise, die zweite gleich danach): Sandrose E5 G5,
 * Scherbe G5 C6, Skarabäus C5 D5 (kurz, wie Krabbeln), Quelle A5 G5 (wie Plätschern), Schneckenstein D5 A5, Perle A5 C6
 */
export const FUND_NOTES: readonly (readonly [number, number])[] = [
  [659.25, 783.99],
  [783.99, 1046.5],
  [523.25, 587.33],
  [880, 783.99],
  [587.33, 880],
  [880, 1046.5],
];

/** Töne der Buddelstellen: der Fund sein Ton; Buddeln und eine heute schon gebuddelte Stelle still; sonst undefined */
export function buddelScore(e: PackEvent): Scored[] | undefined {
  if (e.type !== 'sandort') return undefined;
  switch (e.ort) {
    case 'fund': {
      const [a, b] = FUND_NOTES[e.n ?? 0] ?? FUND_NOTES[0]!;
      return [
        [a, 0.36, 'sine', 0.045, 1, 0],
        [b, 0.5, 'sine', 0.04, 1, 0.14],
      ];
    }
    case 'buddeln':
    case 'zu':
      return [];
    default:
      return undefined;
  }
}
