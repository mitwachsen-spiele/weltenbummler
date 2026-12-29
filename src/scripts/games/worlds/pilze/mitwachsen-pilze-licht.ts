// Tag, Abend und Nacht im Pilzwald (#298 PZ12, Konzept „Pilzwelt öffnen“, Teil F „Tag, Abend, Nacht und alle Töne“) –
// rein, ohne DOM und Three.js: wo und wann. Welches Wetter gerade ist, sagt der Kern (`weatherLook` mit der Gegend
// `pilze`, mitwachsen-weather.ts: Sonne 75 %, sanfter Nieselregen 25 %, danach Tau; bei Nieselregen laufen die Tiere
// unter die großen Hüte, `sheltering` und `coverSpots`). Hier steht:
// - Morgen: leichter lila Dunst über dem Moos und Tau, der auf den Hüten glitzert (im ersten Abschnitt jedes Tags und
//   eine Weile nach dem Nieselregen).
// - Nieselregen: feine Tropfen um die Figur, nie unter einem großen Hut (dort bleibt es trocken: der Unterstand).
// - Abend: Zur „Ins Bett“-Zeit beginnen die großen Hüte zu glimmen, einer nach dem anderen, vom Weltenpilz aus wie ein
//   langsamer Kreis nach außen, ohne Takt (jeder Hut zu seiner eigenen Stelle des Abends, nicht nach der Uhr) und ohne
//   Ton. Schirmpilz und Weltenpilz zuerst: Nie dunkel um das Kind, der Weg zum Bett bleibt hell. Gleich danach glimmen
//   die Orte, die antworten (PZ7), mit: je ein kleiner Fleck auf jedem Hüpfhut und an der Spitze jedes Glockenpilzes.
// - Nacht: Die großen Hüte leuchten blau (blaue Hüte) und lila (alle anderen), wie es die Tor-Geschichte verspricht; ein
//   paar Sporen schweben langsam um die Figur. Bei reduzierter Bewegung keine Sporen, nur das ruhige Leuchten.
// Leuchten nur über den weichen Schein (`halo`), keine Punktlichter (Konzept, Teil I). Alles stumm; nur Bild, nichts wird
// gespeichert; gleiche Welt, gleicher Tag, gleiche Zeit: gleiches Bild. Teil des Welt-Pakets des Pilzwalds; Bild in
// mitwachsen-pilze-licht-look.ts.
// Muster: Wetter und Abend der Wüste (worlds/sand/mitwachsen-sand-wetter.ts, #217 Aufgabe 12).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, PZ12)

import { PILZE_COLORS } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { hash } from '../../../../lib/games/rng';
import type { State } from '../../mitwachsen-state';
import { cellsOf } from '../../mitwachsen-sight';
import { BLOCK, weatherLook } from '../../mitwachsen-weather';
import type { World } from '../../mitwachsen-world';
import { SCHIRM } from './mitwachsen-pilze-home-look';
import { hutTop, riesenAnchors, riesenMass } from './mitwachsen-pilze-riesen-look';
import { hutOf } from './mitwachsen-pilzwall';
import { weltenpilzOf } from './mitwachsen-weltenpilz';

/**
 * Maße: Glimmen und Leuchten bis `reach` Felder um die Figur; der Abend, an dem der erste Hut glimmt (`first`) und an
 * dem alle glimmen (`all`, die „Ins Bett“-Zeit, `LATE_EVENING`), jeder Hut wird über `ramp` des Abends hell; Tau bis
 * `dew` Felder, höchstens `glints` Glanzpunkte, je Hut `perHat`; Dunst bis `haze` Felder, höchstens `veils`; Tropfen bis
 * `fly` Felder, höchstens `drops`, aus `from` Blöcken Höhe; Sporen bis `fly` Felder, höchstens `spores` (Konzept: höchstens
 * 30), sie steigen in einer Runde von `sporeRound` ms (dazu bis `sporeSpread`) `rise` Blöcke
 */
export const LICHT = {
  reach: 14,
  first: 0.05,
  all: 0.6,
  ramp: 0.08,
  dew: 9,
  glints: 36,
  perHat: 4,
  haze: 7,
  veils: 8,
  fly: 6,
  drops: 22,
  from: 3.2,
  spores: 24,
  sporeRound: 11_000,
  sporeSpread: 6000,
  rise: 1.6,
} as const;

/** Leuchtfarben (Konzept, Teil G): blau „nachts Leuchten #7fb0ff“, lila „Leuchten lila #e08cff“ */
export const LEUCHT = { blau: PILZE_COLORS.licht.blau, lila: PILZE_COLORS.licht.lila } as const;

/** Steht die Figur im Pilzwald? */
export const inPilze = (world: World, s: Pick<State, 'player'>) =>
  world.realm(Math.round(s.player.x), Math.round(s.player.y)) === 'pilze';

/**
 * Ein großer Hut, der am Abend glimmt: Lage seiner Mitte (Felder wie die Körper), Höhe seiner Oberkante, halbe Breite,
 * Leuchtfarbe und an welcher Stelle des Abends er zu glimmen beginnt (`on`, 0 … `LICHT.all`)
 */
export type Hut = {
  x: number;
  y: number;
  z: number;
  half: number;
  color: string;
  on: number;
  id: string;
  /** nur bei den Orten (Hüpfhut, Glockenpilz): Größe ihres einen Leuchtflecks, sie tragen keinen Tau */
  ort?: number;
};

/** Oberkante der Glocke eines Glockenpilzes über seinem Feld (`glockeParts` in mitwachsen-pilze-orte-bild.ts) */
const GLOCKE_TOP = 1.09;

const known = new WeakMap<World, readonly Hut[]>();

/**
 * Die großen Hüte des Pilzwalds, je Welt einmal: der Schirmpilz über dem Bett und der Weltenpilz zuerst (`on` 0: der Weg
 * zum Bett bleibt hell), dann die Riesenpilze, je weiter vom Weltenpilz, desto später (wie ein langsamer Kreis nach
 * außen), jeder mit einer kleinen eigenen Verzögerung aus dem Hash (kein Takt). Blaue Hüte leuchten blau, alle anderen
 * lila. Dazu die Orte, die antworten (Hüpfhüte und Glockenpilze, `ort`), gleich zu Beginn des Abends. Ohne Pilzwald keine
 */
export function huete(world: World): readonly Hut[] {
  const seen = known.get(world);
  if (seen) return seen;
  const out: Hut[] = [];
  const home = world.homes.pilze;
  const mitte = weltenpilzOf(world);
  if (home) {
    const { x0, x1, y0, y1 } = home.shelter;
    const top = SCHIRM.base + SCHIRM.layers.reduce((a, l) => a + l.h, 0);
    const z = world.cell(...home.bed).h + top;
    out.push({
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2 + 0.5,
      z,
      half: (x1 - x0) / 2,
      color: LEUCHT.lila,
      on: 0,
      id: 'schirm',
    });
  }
  if (mitte) {
    const [mx, my] = mitte.mid;
    const z = Math.max(...mitte.cells.map(([x, y]) => world.cell(x, y).h));
    out.push({ x: mx - 0.5, y: my - 0.5, z, half: 3.6, color: LEUCHT.lila, on: 0, id: 'weltenpilz' });
  }
  const [cx, cy] = mitte?.mid ?? [0, 0];
  const far = Math.max(1, ...riesenAnchors(world).map(([x, y]) => Math.hypot(x - cx, y - cy)));
  for (const [x, y] of riesenAnchors(world)) {
    const c = world.cell(x, y);
    const size = c.note ?? 0;
    const d = Math.hypot(x - cx, y - cy) / far;
    const jitter = ((hash(world.seed, x, y, 12) % 100) / 100) * 0.06;
    const on = Math.min(
      LICHT.all - LICHT.ramp,
      LICHT.first + d * (LICHT.all - LICHT.first - LICHT.ramp - 0.06) + jitter,
    );
    const color = hutOf(c) === 'blau' ? LEUCHT.blau : LEUCHT.lila;
    out.push({ x, y, z: c.h + hutTop(size), half: riesenMass(size).half, color, on, id: `riese:${x},${y}` });
  }
  // die Orte, die antworten (PZ7): Hüpfhüte und die Spitzen der Glockenpilze glimmen gleich zu Beginn des Abends mit
  for (const [x, y] of cellsOf(world, 'pilze', 'pilze:huete', (c) => c.deco === 'huepfhut')) {
    const c = world.cell(x, y);
    out.push({ x, y, z: c.h, half: 0.35, color: LEUCHT.lila, on: LICHT.first, id: `hut:${x},${y}`, ort: 0.4 });
  }
  for (const [x, y] of cellsOf(world, 'pilze', 'pilze:glocken', (c) => c.deco === 'glockenpilz')) {
    const z = world.cell(x, y).h + GLOCKE_TOP;
    out.push({ x, y, z, half: 0.1, color: LEUCHT.lila, on: LICHT.first, id: `glocke:${x},${y}`, ort: 0.16 });
  }
  known.set(world, out);
  return out;
}

/**
 * Wie hell Hut `h` gerade glimmt (0 … 1): am Abend ab seiner Stelle `on` weich über `LICHT.ramp` hell, in der Nacht ganz
 * (`night`, schon während sie einsetzt); am Tag nicht
 */
export function glimm(h: Pick<Hut, 'on'>, evening: number, night: number): number {
  const eve = evening > 0 ? Math.max(0, Math.min(1, (evening - h.on) / LICHT.ramp)) : 0;
  return Math.max(eve, Math.max(0, Math.min(1, night)));
}

/** Wetter und Tageszeit im Pilzwald dort, wo die Figur ist (je 0 … 1); null: Sie ist nicht im Pilzwald */
export type PilzSky = { niesel: number; tau: number; dunst: number };

/**
 * Wie es im Pilzwald gerade aussieht: Nieselregen aus dem Kern (weich überblendet); Tau am Morgen (im ersten Abschnitt
 * jedes Tags, im letzten Drittel weich aus) und nach dem Nieselregen (so lange wie die Pfützen im Wald), der lila Dunst
 * nur am Morgen; abends und nachts keiner von beiden. Null außerhalb des Pilzwalds
 */
export function pilzSky(
  world: World,
  s: Pick<State, 'player' | 'tick' | 'dayStart' | 'day'>,
  evening = 0,
  night = 0,
): PilzSky | null {
  if (!inPilze(world, s)) return null;
  const t = s.tick - s.dayStart;
  const look = weatherLook(world.seed, s.day, t, 'pilze');
  const day = Math.max(0, 1 - Math.max(evening, night) / 0.3); // in der Dämmerung blassen Tau und Dunst aus
  const morning = t < BLOCK ? Math.max(0, Math.min(1, (BLOCK - t) / (BLOCK / 3))) : 0;
  return {
    niesel: (look.drizzle ?? 0) * Math.max(0, 1 - night / 0.6),
    tau: Math.max(morning, look.puddle ?? 0) * day,
    dunst: morning * day * (1 - (look.drizzle ?? 0)),
  };
}

/**
 * Liegt das Feld (x, y) unter einem großen Hut (Riesenpilz, Schirmpilz)? Dort fällt kein Tropfen: der Unterstand. Gemessen
 * an der Mitte des Felds und der halben Breite des Huts
 */
export function dry(world: World, x: number, y: number): boolean {
  const c = world.cell(x, y);
  if (c.roof) return true;
  return huete(world).some(
    (h) => h.id.startsWith('riese') && Math.abs(x - h.x) <= h.half && Math.abs(y - h.y) <= h.half,
  );
}

/** Offenes Moos oder Weg im Pilzwald: nichts Festes darauf, kein Wasser, kein Tor (dort darf Dunst liegen, Regen fallen) */
export function openMoss(world: World, x: number, y: number): boolean {
  const c = world.cell(x, y);
  return world.realm(x, y) === 'pilze' && !c.solid && !c.gate && !c.portal && c.ground !== 'water';
}

/** Wo Tropfen `i` im Nieselregen gerade ist (Feld, Höhe über dem Boden): Er fällt senkrecht, jede Runde woanders */
export function nieselAt(i: number, now: number, px: number, py: number): { x: number; y: number; fall: number } {
  const period = 1000 + (hash(i, 81, 7) % 500);
  const t = now + (hash(i, 82, 7) % period);
  const round = Math.floor(t / period);
  const span = 2 * LICHT.fly + 1;
  const x = px - LICHT.fly + (hash(i, round, 83) % span);
  const y = py - LICHT.fly + (hash(i, round, 84) % span);
  return { x, y, fall: LICHT.from * (1 - (t % period) / period) };
}

/**
 * Wo Spore `i` in der Nacht gerade schwebt (Feld, Höhe über dem Boden) und wie deutlich (`fade` 0 … 1): Jede Runde steigt
 * sie woanders um die Figur langsam auf und schwingt dabei sacht hin und her; Runden verschieden lang (kein Takt)
 */
export function sporeAt(i: number, now: number, px: number, py: number) {
  const period = LICHT.sporeRound + (hash(i, 91, 7) % LICHT.sporeSpread);
  const t = now + (hash(i, 92, 7) % period);
  const round = Math.floor(t / period);
  const q = (t % period) / period;
  const span = 2 * LICHT.fly + 1;
  const x = px - LICHT.fly + (hash(i, round, 93) % span) + 0.3 * Math.sin(q * 4 + i);
  const y = py - LICHT.fly + (hash(i, round, 94) % span);
  return { x, y, lift: 0.3 + q * LICHT.rise, fade: Math.min(1, q / 0.2, (1 - q) / 0.2) };
}

/**
 * Glanzpunkt `k` des Taus auf Hut `h`: Lage auf dem Hut (fest je Hut), wie hell er gerade glitzert (0,4 … 1, jeder in
 * seiner eigenen Zeit, kein Takt; bei reduzierter Bewegung ruhig 1)
 */
export function glintOf(h: Hut, k: number, now: number, still: boolean) {
  const n = hash(Math.round(h.x * 7), Math.round(h.y * 7), k, 95);
  const r = h.half * 0.65;
  const x = h.x + (((n % 1000) / 1000) * 2 - 1) * r;
  const y = h.y + ((((n >>> 10) % 1000) / 1000) * 2 - 1) * r * 0.8;
  const period = 1300 + ((n >>> 20) % 1700);
  const shine = still ? 1 : 0.4 + 0.6 * Math.max(0, Math.sin((now / period) * 2 * Math.PI + k));
  return { x, y, z: h.z, shine };
}

/** Wo Dunstschleier `i` am Morgen gerade liegt (Feld): flach am Boden, zieht sehr langsam; bei reduzierter Bewegung still */
export function dunstAt(i: number, now: number, px: number, py: number, still: boolean) {
  const span = 2 * LICHT.haze + 1;
  const drift = still ? 0 : Math.sin(now / (9000 + (hash(i, 96, 7) % 4000)) + i) * 0.6;
  return {
    x: Math.round(px) - LICHT.haze + (hash(i, 97, 7) % span) + drift,
    y: Math.round(py) - LICHT.haze + (hash(i, 98, 7) % span),
  };
}
