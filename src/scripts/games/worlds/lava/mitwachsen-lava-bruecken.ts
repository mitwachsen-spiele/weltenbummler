// Brückenschalter der Lava-Welt (Aufgabe 4 des Plans docs/games/lavawelt.md, #96) – rein, ohne DOM, wie die
// Brückenschalter der Wolkenwelt (worlds/wolken/mitwachsen-bruecken.ts). Jede der drei Basaltbrücken (A zur Muschelinsel,
// B zum Terrassenberg, C ins Säulenfeld) ist von Anfang an begehbar; ihre runden Knubbel am Geländer tragen oben eine
// Laterne, die zuerst blass ist. Am Brückenkopf (Seite zum Bett hin, neben dem Geländer) liegt ein Glutstein
// (`lavaswitch`, gesetzt vom Grundriss in mitwachsen-lava.ts). Läuft die Figur hinein, gehen die Laternen einer nach
// dem anderen an, vom Brückenkopf zum anderen Ende, dazu eine kleine Tonleiter (`glutbridge`); die Brücke bleibt an
// und ist gleich gespeichert (`packs.lava.bruecken`). Die Platten der Brücke leuchten nie (Regel „Begehbares glüht nie
// offen“), aber auf einer angeschalteten Brücke klingt jede Platte beim Betreten wie ein Steinxylophon (`xylo`), tief
// und warm. Jeder Glutstein ist eine Sehenswürdigkeit, gefunden, sobald seine Brücke an ist: Dorthin führt Glitzi (oder
// der Funkelfreund), wie in der Wolkenwelt. Die Erreichbarkeit bleibt, wie sie ist: Blass ist nur ein Bild.
// Bild und Ton: mitwachsen-lava-bruecken-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Lava-Welt“, Brücken)

import type { Point } from '../../../../data/games/mitwachsen';
import {
  LAVA,
  LAVA_BRIDGE_IDS,
  LAVA_COLORS,
  type LavaBridgeId,
} from '../../../../data/games/worlds/lava/mitwachsen-lava';
import type { Cell } from '../../mitwachsen-cell';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { cellsOf, type Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Nummer `note` der Brücke mit dieser Kennung: ihre Stelle in `LAVA_BRIDGE_IDS` (0 = A … 2 = C) */
export const lavaNoteOf = (id: LavaBridgeId): number => LAVA_BRIDGE_IDS.indexOf(id);
const NONE: ReadonlySet<number> = new Set();
const clean = new WeakMap<object, ReadonlySet<number>>();

/**
 * Angeschaltete Basaltbrücken als Nummern (0 = A … 2 = C) aus `packs.lava.bruecken`, über ihre feste Kennung. Ohne
 * Eintrag, mit kaputtem Eintrag oder unbekannten Kennungen: keine (alle Laternen blass, jede Brücke begehbar)
 */
export function lavaLitOf(packs: Readonly<Record<string, unknown>>): ReadonlySet<number> {
  const raw = packs.lava;
  if (!isRecord(raw)) return NONE;
  let lit = clean.get(raw);
  if (!lit) {
    const ids: readonly unknown[] = Array.isArray(raw.bruecken) ? raw.bruecken : [];
    lit = new Set(LAVA_BRIDGE_IDS.flatMap((id, n) => (ids.includes(id) ? [n] : [])));
    clean.set(raw, lit);
  }
  return lit;
}

/**
 * Neuer Zustand der Pakete mit angeschalteter Brücke `n`: Ein kaputter Eintrag `packs.lava` wird ersetzt, andere
 * Felder darin und alle anderen Pakete bleiben
 */
export function withLavaLit(packs: Readonly<Record<string, unknown>>, n: number): Record<string, unknown> {
  const lit = new Set([...lavaLitOf(packs), n]);
  const bruecken = LAVA_BRIDGE_IDS.filter((_, i) => lit.has(i));
  return { ...packs, lava: { ...(isRecord(packs.lava) ? packs.lava : {}), bruecken } };
}

/** Ist das Feld Boden einer Basaltbrücke (begehbar, Basalt, mit Nummer der Brücke)? */
export const isDeck = (c: Pick<Cell, 'region' | 'ground' | 'deco' | 'solid' | 'note'>): boolean =>
  c.region === 'lava' && c.ground === 'basalt' && c.deco === null && !c.solid && c.note !== undefined;

/** So viele Töne hat das Steinxylophon (Pentatonik, `XYLO` in mitwachsen-lava-bruecken-look.ts) */
export const XYLO_NOTES = 5;
/**
 * Ton der Platte (x, y): Jeder Schritt geradeaus über die Brücke ist der nächste Ton, hinauf und wieder hinab
 * (0 1 2 3 4 3 2 1 …), nie ein Sprung; fest je Feld, in jeder Lage der Welt
 */
export function plateNote(x: number, y: number): number {
  const period = 2 * (XYLO_NOTES - 1);
  const i = (((x + y) % period) + period) % period;
  return i < XYLO_NOTES ? i : period - i;
}

/**
 * Die Figur läuft in einen Glutstein, dessen Brücke noch aus ist: Die Laternen gehen an (gespeichert, `glutbridge`),
 * die Figur bleibt stehen; ist sie schon an, stößt die Figur sanft an wie an jedem festen Ding. Die Figur betritt eine
 * Platte einer angeschalteten Brücke: Die Platte klingt (`xylo`), sie läuft weiter
 */
export const lavaBridgeBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (c.deco === 'lavaswitch' && c.note !== undefined) {
    if (lavaLitOf(s.packs).has(c.note)) return false;
    s.packs = withLavaLit(s.packs, c.note);
    events.push({ type: 'glutbridge', x, y, n: c.note });
    return true;
  }
  if (walks && isDeck(c) && lavaLitOf(s.packs).has(c.note!)) events.push({ type: 'xylo', x, y, n: plateNote(x, y) });
  return false;
};

/** Eine Brücke in dieser Welt: ihr Glutstein, ihre Laternen (Knubbel) und Platten, je mit `t` 0 am Kopf … 1 am Ende */
export type LavaSpan = {
  switch?: Point;
  knobs: { x: number; y: number; h: number; t: number }[];
  deck: { x: number; y: number; t: number }[];
};

const spans = new WeakMap<World, LavaSpan[]>();
/**
 * Die Brücken dieser Welt (Index = Nummer der Brücke), vom Bett aus gesucht, je Welt einmal; ohne Lava-Welt leer. `t`
 * misst, wie weit ein Feld vom Kopf der Brücke (die Platte am nächsten beim Glutstein) zum anderen Ende liegt
 */
export function lavaSpansOf(world: World): readonly LavaSpan[] {
  let all = spans.get(world);
  if (all) return all;
  const found = cellsOf(
    world,
    'lava',
    'lavabruecken',
    (c) => c.note !== undefined && (c.deco === 'lavaswitch' || c.deco === 'lavaknob' || isDeck(c)),
  );
  all = LAVA_BRIDGE_IDS.map((_, n): LavaSpan => {
    const mine = found.filter(([x, y]) => world.cell(x, y).note === n);
    const sw = mine.find(([x, y]) => world.cell(x, y).deco === 'lavaswitch');
    const deck = mine.filter(([x, y]) => isDeck(world.cell(x, y)));
    const knobs = mine.filter(([x, y]) => world.cell(x, y).deco === 'lavaknob');
    if (!deck.length) return { knobs: [], deck: [] };
    const from = sw ?? deck[0]!;
    const d = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);
    const near = deck.reduce((a, b) => (d(b, from) < d(a, from) ? b : a));
    const far = deck.reduce((a, b) => (d(b, near) > d(a, near) ? b : a));
    const [ax, ay] = [far[0] - near[0], far[1] - near[1]];
    const len2 = ax * ax + ay * ay || 1;
    const t = ([x, y]: Point) => Math.max(0, Math.min(1, ((x - near[0]) * ax + (y - near[1]) * ay) / len2));
    return {
      ...(sw ? { switch: sw } : {}),
      knobs: knobs.map((p) => ({ x: p[0], y: p[1], h: world.cell(...p).h, t: t(p) })).sort((a, b) => a.t - b.t),
      deck: deck.map((p) => ({ x: p[0], y: p[1], t: t(p) })),
    };
  });
  spans.set(world, all);
  return all;
}

/**
 * Sehenswürdigkeiten der Brücken: je Brücke ihr Glutstein, solange die Brücke aus ist (gefunden heißt angeschaltet,
 * `done`). Kein Vorrang (`first`): Alles ist vom ersten Besuch an da, Glitzi führt zum nächsten vom Bett aus. Kein
 * Gold beim Hinführen: Gold trägt nur der Rand des Glutsteins selbst
 */
export const LAVA_BRIDGE_SIGHTS: readonly Sight[] = LAVA.bridges.map(({ id }): Sight => {
  const n = lavaNoteOf(id);
  return {
    id: `lava:bruecke-${id}`,
    cells: (world) => {
      const at = lavaSpansOf(world)[n]?.switch;
      return at ? [at] : [];
    },
    done: (s) => lavaLitOf(s.packs).has(n),
    call: (_, [x, y]) => ({ type: 'glutbridge', x, y, n }),
    color: LAVA_COLORS.lantern.on[1],
  };
});

/**
 * Die Laternen gehen nacheinander an, vom Kopf zum anderen Ende, in `RUN` Takten (2 s, so lange wie die Tonleiter);
 * jede Laterne geht an, wenn der Lauf ihr `t` erreicht
 */
export const RUN = 20;
/** Nach so vielen Takten seit dem Anschalten geht diese Laterne an */
export const lightsAt = (k: { t: number }): number => k.t * RUN;

type Sweeps = { lit: ReadonlySet<number>; at: Map<number, number> };
const sweeps = new WeakMap<World, Sweeps>();
/**
 * Brücken dieser Welt, deren Laternen gerade angehen, mit dem Takt, an dem sie angingen. Gemerkt je Welt (nur Bild, nicht
 * gespeichert): Was beim ersten Blick schon an ist, läuft nicht mehr; was danach angeht, läuft ab diesem Takt `RUN` lang
 */
export function lavaSweepsOf(
  world: World,
  packs: Readonly<Record<string, unknown>>,
  tick: number,
): ReadonlyMap<number, number> {
  const lit = lavaLitOf(packs);
  const old = sweeps.get(world);
  if (!old) {
    sweeps.set(world, { lit, at: new Map() });
    return new Map();
  }
  for (const n of lit) if (!old.lit.has(n)) old.at.set(n, tick);
  old.lit = lit;
  for (const [n, t] of old.at) if (tick - t > RUN + 2 || tick < t) old.at.delete(n);
  return old.at;
}
