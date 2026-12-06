// Der Kochtopfberg der Lava-Welt im Bild (#137 Aufgabe 4, Spieltest des Vaters am 06.12.2026: „der berg in der mitte
// darf filigraner sein - wie die bäume oder so“), gleich für 2D und 3D – rein, ohne DOM und Three.js. Ein feines Modell
// wie die Bäume statt eines Blockhaufens: schlanker Kegel aus sieben runden Stufen in Tönen von dunkel unten bis hell
// oben, glühende Risse, Brocken auf den Tritten, Kraterrand aus acht Steinen, darin die Mulde; vorn der Lavafall wie
// Honig aus dem Glas bis in den See, hinten, links und rechts schmale Rinnen. Im Krater brennt eine Flamme, drei
// Rauchwölkchen steigen nacheinander mit ein paar Funken (nie im Takt); alle 30 bis 40 s pustet er einen weißen
// Dampfring (am Abend langsamer, nachts schläft er, die Flamme glimmt dann klein). Mulde, Rinnen und Fall kühlen wie die
// Block-Lava (Glut-Nacht, `coolOf`). Steht auf seiner Insel im Glutsee, auch über dem Nebel (`landmark`); durchscheinend
// nur, wenn er im Bild vor der Figur steht. Bei reduzierter Bewegung und „Kamera bewegen: aus“ keine Teilchen, die
// Flamme steht still. Teil des Welt-Pakets der Lava-Welt (Körper über `wetterBodies` in mitwachsen-lava-wetter-look.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, „Kochtopfberg“)

import type { Dir, Fine, Part } from '../../../../lib/games/front';
import { hash } from '../../../../lib/games/rng';
import type { Point } from '../../../../data/games/mitwachsen';
import { LAVA, LAVA_COLORS as C, LAVA_TIMES as T } from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { RideAt, RideBody } from '../../mitwachsen-ride-view';
import type { State } from '../../mitwachsen-state';
import type { Box } from '../../mitwachsen-view';
import type { World } from '../../mitwachsen-world';
import { COOL_STEPS, coolStep } from '../../mitwachsen-glut-block';
import { coolOf, lavaField, ringAt } from './mitwachsen-lava-wetter';
import { emberParts, stillFire, sway, tongue } from './mitwachsen-lava-feuer-look';

const STEIN: Fine = {};

/**
 * Runde Scheibe aus zwei gekreuzten Quadern (wie die Stufen des Kochtopfbergs): Mitte (cx, cy), Halbmesser r, Höhe z,
 * Dicke h (Feinere Lava, Aufgabe 16: rund statt eckig)
 */
export function disc(
  cx: number,
  cy: number,
  r: number,
  z: number,
  h: number,
  side: string,
  top: string,
  fine?: Fine,
): Box[] {
  const k = r * 0.62;
  return [
    [cx - r, cy - k, z, 2 * r, 2 * k, h, side, top, undefined, fine],
    [cx - k, cy - r, z, 2 * k, 2 * r, h, side, top, undefined, fine],
  ];
}

/* ---------- Farben der Lava-Dinge zur Nacht (Herdplatte; Stufen wie die Block-Lava, mitwachsen-glut-block.ts) ---------- */

const mixHex = (a: string, b: string, k: number) => {
  const p = (s: string, i: number) => parseInt(s.slice(1 + 2 * i, 3 + 2 * i), 16);
  const c = (i: number) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k);
  return `#${[0, 1, 2].map((i) => c(i).toString(16).padStart(2, '0')).join('')}`;
};

const PALETTES = Array.from({ length: COOL_STEPS + 1 }, (_, i) => {
  const k = i / COOL_STEPS;
  return {
    orange: mixHex(C.glut.orange, C.cool.orange, k),
    yellow: mixHex(C.glut.yellow, C.cool.yellow, k),
    glint: mixHex(C.glut.glint, C.cool.glint, k),
  };
});

/** Farben der Lava bei diesem Abkühlen (0 … 1, `coolOf`), in `COOL_STEPS` Stufen */
export const glutPalette = (cool: number) => PALETTES[coolStep(cool)]!;

/* ---------- Körper ---------- */

/** Blickrichtung der Körper, deren „vorn“ zum Tor zeigt (weg von der Klippe dahinter) */
export function facing(out: Point): Dir {
  if (out[1] < 0) return 's';
  if (out[1] > 0) return 'n';
  return out[0] > 0 ? 'w' : 'e';
}

/**
 * Der Kochtopfberg steht [quer, vom Tor weg] an `LAVA.berg`, mitten im Glutsee auf seiner Insel (#125 Aufgabe 2: vorher
 * als Bild hinter der oberen Klippe); gezeichnet ab der Mitte der Insel, auch über dem Nebel (`landmark`): von überall
 * zu sehen
 */
export const BERG_AT = LAVA.berg;
/** So weit hinter `BERG_AT` liegt die Mitte des Bergs (seit dem Krater genau dort) */
const BACK = 0;
/**
 * Stufen des Bergs: Halbmesser, Unterkante, Oberkante. Seit #137 Aufgabe 4 („der berg in der mitte darf filigraner sein
 * - wie die bäume oder so“) ein schlanker Kegel aus sieben runden Stufen statt vier breiter Blöcke: ein flacher Fuß, der
 * genau die Insel deckt (vorher ragten die gekreuzten Quader 4,2 weit bis in den See, jetzt 3,2), darüber ein immer
 * schmalerer Hals bis zum Krater, der auf 7,6 statt 9 liegt; der Platz bleibt derselbe
 */
export const TIERS = [
  [3.2, 0, 0.6],
  [2, 0.6, 2],
  [1.6, 2, 3.4],
  [1.3, 3.4, 4.7],
  [1.05, 4.7, 5.9],
  [0.85, 5.9, 6.9],
  [0.7, 6.9, 7.6],
] as const;
/** Bis hierher (Felder ab der Mitte) reicht die Insel; dahinter fällt der Lavafall in den See */
const SHORE = LAVA.lake.island + 0.4;
/** Höhe der Mulde oben (Unterkante der Lava im Krater) */
export const CRATER = 7.6;

/** Lagen des Lavafalls: wie weit vor der Stufe, halbe Breite, Farben (Seite, oben), wie hoch über der Stufenkante */
const STRANDS = (g: { orange: string; yellow: string; glint: string }) =>
  [
    [0, 0.3, g.orange, g.yellow, 0],
    [0.03, 0.16, g.yellow, g.yellow, 0.015],
    [0.05, 0.05, g.glint, g.glint, 0.03],
  ] as const;

/**
 * Eine runde Stufe aus fünf Quadern, die einander nicht durchdringen (2D malt sie nach ihrer Mitte, so bleibt die
 * Reihenfolge richtig): ein langer Streifen in der Mitte, daneben je ein kürzerer und außen je ein kurzer; von oben fast
 * ein Kreis. Halbe Länge je Streifen als Teil des Halbmessers
 */
const ROWS = [
  [0, 0.45, 1],
  [0.45, 0.78, 0.8],
  [0.78, 1, 0.52],
] as const;
function tier(r: number, z0: number, z1: number, side: string, top: string): Part[] {
  const out: Part[] = [];
  for (const [a, b, len] of ROWS) {
    const l = len * r;
    if (a === 0) out.push([-BACK - l, -b * r, z0, 2 * l, 2 * b * r, z1 - z0, side, top, undefined, STEIN]);
    else
      for (const sign of [-1, 1])
        out.push([-BACK - l, sign > 0 ? a * r : -b * r, z0, 2 * l, (b - a) * r, z1 - z0, side, top, undefined, STEIN]);
  }
  return out;
}

/**
 * Töne je Stufe (Seite, Tritt): unten dunkel, oben hell, wie die Krone eines Baums; der flache Fuß ist dunkel wie der
 * Fels der Insel, sonst läge er als helle Platte im See, aber heller als die fast schwarze Kruste (mindestens 1,6 : 1),
 * sonst verschwände er in 3D von vorn im Schatten
 */
const TONE = [
  ['under', 'side'],
  ['side', 'main'],
  ['side', 'main'],
  ['main', 'light'],
  ['main', 'light'],
  ['light', 'top'],
  ['light', 'top'],
] as const;
/** Glühende Risse vorn und hinten an den unteren Stufen: Stufe, quer (Teil des Halbmessers), Seite (+1 vorn, −1 hinten) */
const CRACKS = [
  [0, -0.3, 1],
  [0, 0.25, -1],
  [1, 0.2, 1],
  [2, -0.25, -1],
  [3, 0.3, 1],
] as const;
/**
 * Brocken auf den Tritten: Stufe (auf deren Oberseite), Seite (hinten, links, rechts), neben der Rinne links oder rechts
 * davon (−1, 1), Größe; so schmal, dass sie auf ihrem Tritt liegen, ohne in die Stufe darüber zu stecken
 */
const ROCKS = [
  [0, 'b', 1, 0.34],
  [0, 'r', -1, 0.3],
  [1, 'l', 1, 0.24],
  [2, 'b', -1, 0.2],
  [3, 'r', 1, 0.18],
  [4, 'l', -1, 0.14],
] as const;
/** Kraterrand: so viele Steine im Kreis, mit Lücken dort, wo die Rinnen über den Rand laufen (vorn, hinten, links, rechts) */
export const RIM = 8;

/**
 * Lavarinne außer dem großen Lavafall: ein schmaler Strang in Rot mit orangeroter Oberseite vom Krater die Stufen
 * hinunter bis auf den Fuß, auf der Seite `side` (b: hinten, l: links, r: rechts); je Stufe ein Stück an der Wand und
 * eins auf dem Tritt darunter
 */
function runnel(side: 'b' | 'l' | 'r', g: { orange: string; yellow: string }): Part[] {
  const half = 0.12;
  const out: Part[] = [];
  TIERS.forEach(([r, z0, z1], i) => {
    const next = TIERS[i + 1];
    const inner = next ? next[0] : 0;
    if (side === 'b') {
      out.push([-BACK - r - 0.05, -half, z0, 0.06, 2 * half, z1 - z0, g.orange, g.yellow]);
      if (next) out.push([-BACK - r, -half, z1, r - inner, 2 * half, 0.05, g.orange, g.yellow]);
    } else {
      const s = side === 'r' ? 1 : -1;
      out.push([-BACK - half, s > 0 ? r - 0.01 : -r - 0.05, z0, 2 * half, 0.06, z1 - z0, g.orange, g.yellow]);
      if (next) out.push([-BACK - half, s > 0 ? inner : -r, z1, 2 * half, r - inner, 0.05, g.orange, g.yellow]);
    }
  });
  return out;
}

/**
 * Der Kochtopfberg, fein wie die Bäume (#137 Aufgabe 4): sieben runde Stufen aus Basalt in Tönen von dunkel unten bis
 * hell oben, glühend rote Risse an den unteren Stufen, Brocken auf den Tritten, oben ein Kraterrand aus acht hellen
 * Steinen, darin die Mulde (Lava in drei Tönen, ihr Herz leuchtet weich); vorn der große Lavafall wie Honig aus dem Glas
 * (bis über die Insel und eine Stufe tief in den See), hinten, links und rechts schmale Rinnen. Alle Lava in den Farben
 * bei der Stufe `step` des Abkühlens (0 … `COOL_STEPS`, Glut-Nacht wie See und Fluss). Flamme und Rauch darüber sind
 * eigene Körper (`bergBodies`)
 */
const BERGE = new Map<number, readonly Part[]>();
export function bergParts(step: number): readonly Part[] {
  const had = BERGE.get(step);
  if (had) return had;
  const b = C.berg;
  const g = glutPalette(step / COOL_STEPS);
  const c = -BACK;
  const parts: Part[] = TIERS.flatMap(([r, z0, z1], i) => tier(r, z0, z1, b[TONE[i]![0]], b[TONE[i]![1]]));
  for (const [i, q, s] of CRACKS) {
    const [r, z0, z1] = TIERS[i];
    const f = s > 0 ? c + r : c - r - 0.03;
    parts.push([f, q * r - 0.03, z0 + 0.15, 0.03, 0.06, (z1 - z0) * 0.55, b.crack, b.crack]);
    parts.push([f, q * r + 0.03, z0 + 0.15 + (z1 - z0) * 0.4, 0.03, 0.1, 0.05, b.crack, b.crack]); // kleiner Ast
  }
  for (const [i, side, sign, size] of ROCKS) {
    const [r, , z1] = TIERS[i];
    const mid = (r + TIERS[i + 1]![0]) / 2; // mitten auf dem Tritt
    const off = sign * (0.16 + size / 2); // neben der Rinne
    const [f, q] = side === 'b' ? [-mid, off] : [off, side === 'r' ? mid : -mid];
    parts.push([c + f - size / 2, q - size / 2, z1, size, size, size * 0.6, b.main, b.rimTop, undefined, STEIN]);
  }
  // Mulde: außen Rot, innen Orangerot, das Herz gelbweiß und weich leuchtend (vor dem Rand, so findet `CRATER` sie zuerst)
  parts.push(
    ...(disc(c, 0, 0.36, CRATER, 0.06, g.orange, g.yellow) as Part[]),
    ...(disc(c, 0, 0.2, CRATER + 0.06, 0.02, g.yellow, g.glint) as Part[]),
    [c - 0.07, -0.07, CRATER + 0.08, 0.14, 0.14, 0.02, g.glint, g.glint, undefined, { halo: true }],
  );
  for (let k = 0; k < RIM; k++) {
    const a = ((k + 0.5) * 2 * Math.PI) / RIM;
    parts.push([
      c + 0.56 * Math.cos(a) - 0.1,
      0.56 * Math.sin(a) - 0.1,
      CRATER,
      0.2,
      0.2,
      0.28,
      b.rim,
      b.rimTop,
      undefined,
      STEIN,
    ]);
  }
  // Lavafall wie Honig aus dem Glas: vorn an jeder Stufe hinunter und über ihre Kante, ohne Spritzer, in drei Lagen wie
  // ein runder Strang (außen Rot, davor schmaler Orangerot, ganz vorn ein dünner Glanz); unten läuft er über die Insel
  // weiter und fällt eine Stufe tief in den See: der kurze Lavafall
  const foot = c + TIERS[0][0];
  for (const [, half, side, top, lift] of STRANDS(g)) {
    parts.push([foot, -half, 0, SHORE - foot, 2 * half, 0.06 + lift, side, top]);
    parts.push([SHORE, -half, -1, 0.14, 2 * half, 1.06 + lift, side, top]);
  }
  TIERS.forEach(([r, z0, z1], i) => {
    const f = c + r;
    for (const [out, half, side, top] of STRANDS(g))
      parts.push([f - 0.02 + out, -half, z0, 0.14, 2 * half, z1 - z0, side, top]);
    const next = TIERS[i + 1];
    if (next) {
      const n = c + next[0];
      for (const [, half, side, top, lift] of STRANDS(g))
        parts.push([n, -half, z1, f - n, 2 * half, 0.06 + lift, side, top]);
    }
  });
  parts.push(...runnel('b', g), ...runnel('l', g), ...runnel('r', g));
  BERGE.set(step, parts);
  return parts;
}

/** So viele Stufen hat das helle Band im Lavafall, je so viele ms (fein seit Aufgabe 16: doppelt so viele, halb so lang) */
export const FALL_STEPS = 16;
const FALL_MS = 225;
/**
 * Helles Band, das durch den Lavafall hinunterwandert (Stufe `i`, oben 0), im Glanz der Lava bei der Stufe `step`: ein
 * schmaler Glanz vorn, dahinter ein breiterer, weicher Saum in Gelb
 */
const FALLS = new Map<string, readonly Part[]>();
export function fallBand(i: number, step: number): readonly Part[] {
  const k = `${i}:${step}`;
  let parts = FALLS.get(k);
  if (!parts) {
    const c = -BACK;
    const z = CRATER - 0.3 - (i * (CRATER - 0.4)) / (FALL_STEPS - 1);
    const layer = TIERS.find(([, z0, z1]) => z >= z0 && z <= z1) ?? TIERS[0];
    const f = c + layer[0] + 0.16; // vor den drei Lagen des Falls
    const { glint, yellow } = glutPalette(step / COOL_STEPS);
    FALLS.set(
      k,
      (parts = [
        [f, -0.14, z, 0.06, 0.28, 0.2, glint, glint],
        [f - 0.03, -0.24, z - 0.06, 0.06, 0.48, 0.32, yellow, yellow],
      ]),
    );
  }
  return parts;
}

/** Dampfring in Stufe `s` (1 … 4): zehn runde weiße Polster im Kreis, jede Stufe größer und höher (immer weiß) */
const RINGS = new Map<number, readonly Part[]>();
export function ringParts(s: number): readonly Part[] {
  let parts = RINGS.get(s);
  if (!parts) {
    const R = 0.7 + 0.35 * s;
    const z = CRATER + 0.6 + s * 0.8;
    const color = C.steam.white;
    const t = 0.32 - 0.03 * s;
    parts = Array.from({ length: 10 }, (_, i): Part => {
      const a = (Math.PI * 2 * i) / 10;
      return [-BACK + R * Math.cos(a) - t, R * Math.sin(a) - t, z, 2 * t, 2 * t, t * 1.2, color, color];
    });
    RINGS.set(s, parts);
  }
  return parts;
}

/* ---------- Feuer und Rauch über dem Krater (#137 Aufgabe 4) ---------- */

/** So viele Rauchwölkchen steigen aus dem Krater, so hoch (Blöcke über der Mulde), so weit treibt der Wind sie zur Seite */
export const RAUCH = 3;
const RAUCH_RISE = 3.4;
const RAUCH_DRIFT = 0.8;

/**
 * Rauchwölkchen `i` zur Zeit `now`: wie weit es gestiegen ist (0 … 1), null zwischen zwei Runden. Die drei kommen
 * nacheinander (je ein Drittel von `rauch[0]` versetzt), jede Runde bis `rauch[1]` ms später (fest je Runde): nie im Takt
 */
export function rauchAt(i: number, now: number): number | null {
  const [life, jitter] = T.rauch;
  const t = now + (i * life) / RAUCH;
  const round = Math.floor(t / life);
  const p = (t - round * life - (hash(137, 4, i, round) % jitter)) / (life - jitter);
  return p >= 0 && p < 1 ? p : null;
}

/** Rauchwölkchen in Stufe `s` (1 … 4): ein weicher Ballen in warmem Grau, jede Stufe größer */
const PUFFS = new Map<number, readonly Part[]>();
export function rauchParts(s: number): readonly Part[] {
  let parts = PUFFS.get(s);
  if (!parts) {
    const r = 0.12 + 0.06 * s;
    const { smoke, smokeTop } = C.berg;
    parts = [
      [-r, -r, 0, 2 * r, 2 * r, 1.3 * r, smoke, smokeTop],
      [-0.6 * r, -0.6 * r, 1.3 * r, 1.2 * r, 1.2 * r, 0.5 * r, smokeTop, smokeTop],
    ];
    PUFFS.set(s, parts);
  }
  return parts;
}

/**
 * Flamme im Krater: eine Zunge (unten Rot, oben gelbweiß), am Tag und am Abend groß und langsam wiegend, in der
 * Glut-Nacht und im Schlaf klein und still; je Größe und Wiegen einmal gebaut
 */
export const bergFlame = (big: boolean, f: number) => tongue(big ? 1.1 : 0.55, f, big ? 0.56 : 0.36);

/**
 * Feuer und Rauch über dem Krater: die Flamme immer (still bei reduzierter Bewegung und ruhiger Kamera, klein in der
 * Glut-Nacht und im Schlaf), drei Rauchwölkchen nacheinander, die steigen, wachsen und mit dem Wind zur Seite treiben,
 * die ersten zwei mit einem Funken; keine Wölkchen und Funken bei reduzierter Bewegung, ruhiger Kamera und im Schlaf
 */
function kraterBodies(spot: Spot3, at: RideAt, step: number, asleep: boolean): RideBody[] {
  const still = stillFire(at);
  const big = !asleep && step < COOL_STEPS;
  const f = asleep ? 1 : sway(at.now, still, 97);
  const out: RideBody[] = [
    {
      id: 'lava:bergfeuer',
      key: `lava:bergfeuer:${big}:${f}`,
      ...spot,
      z: spot.z + CRATER + 0.06,
      parts: bergFlame(big, f),
      glow: true,
    },
  ];
  if (still || asleep) return out;
  for (let i = 0; i < RAUCH; i++) {
    const p = rauchAt(i, at.now);
    if (p === null) continue;
    const s = Math.min(4, 1 + Math.floor(p * 4));
    out.push({
      id: `lava:rauch:${i}`,
      key: `lava:rauch:${s}`,
      ...spot,
      x: spot.x + RAUCH_DRIFT * p * p,
      z: spot.z + CRATER + 0.9 + RAUCH_RISE * p,
      parts: rauchParts(s),
      aloft: true,
    });
    if (i < 2 && p < 0.6)
      out.push({
        id: `lava:bergfunke:${i}`,
        key: `lava:glutfunke:${Math.min(2, Math.floor(p * 5))}`,
        ...spot,
        x: spot.x + (i ? -0.25 : 0.2) * (1 + p),
        z: spot.z + CRATER + 0.4 + 2.4 * p,
        parts: emberParts(Math.floor(p * 5)),
        aloft: true,
      });
  }
  return out;
}

/** Wo die Körper des Bergs stehen (Feld, Höhe, Blick, `landmark`, durchscheinend?) */
type Spot3 = Pick<RideBody, 'x' | 'y' | 'z' | 'dir' | 'foot' | 'landmark' | 'sheer'>;

/**
 * Wird der Berg nah bei der Figur durchscheinend? Nur wenn er im Bild vor ihr steht: Die Figur ist hinter ihm (näher am
 * oberen Bildrand, weniger als 14 Reihen) und quer nicht weiter als sein Fuß (vorher bei jeder Richtung im Umkreis von
 * 16 Feldern, so stand er meist durchsichtig da)
 */
export const bergSheer = (px: number, py: number, x: number, y: number) =>
  py < y && y - py <= 14 && Math.abs(px - x) <= 5;

/**
 * Berg, Lavafall, Flamme, Rauch und Dampfring. Mulde, Rinnen und Fall kühlen wie See und Fluss (`coolOf` aus
 * `RideAt.evening` und `night`); ganz abgekühlt läuft kein helles Band mehr hinunter
 */
export function bergBodies(world: World, s: State, at: RideAt): RideBody[] {
  const g = world.gates.get('lava');
  const field = lavaField(world);
  if (!g || !field) return [];
  const [x, y] = field(...BERG_AT);
  const dir = facing(g.out);
  const still = at.reduced || !!at.calm;
  const asleep = s.sleeping;
  const step = coolStep(coolOf(at.evening, at.night));
  const near = bergSheer(s.player.x, s.player.y, x, y);
  const z = world.cell(x, y).h; // auf der Insel
  const spot = { x, y, z, dir, foot: 0, landmark: true as const, ...(near ? { sheer: true as const } : {}) };
  const out: RideBody[] = [{ id: 'lava:berg', key: `lava:berg:${step}`, ...spot, parts: bergParts(step) }];
  out.push(...kraterBodies(spot, at, step, asleep));
  if (still) return out;
  const i = Math.floor(at.now / FALL_MS) % FALL_STEPS;
  if (step < COOL_STEPS)
    out.push({ id: 'lava:fall', key: `lava:fall:${i}:${step}`, ...spot, parts: fallBand(i, step) });
  if (asleep) return out; // nachts schläft der Berg
  const p = ringAt(at.now, at.warm ? T.evening : 1);
  if (p !== null) {
    const rise = Math.min(4, 1 + Math.floor(p * 4));
    out.push({
      id: 'lava:ring',
      key: `lava:ring:${rise}`,
      ...spot,
      ...(rise >= 3 ? { sheer: true as const } : {}),
      parts: ringParts(rise),
    });
  }
  return out;
}
