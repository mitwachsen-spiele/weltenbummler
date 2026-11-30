// Brückenschalter und klingende Regenbogenbrücken (#34, Nachtrag in docs/games/wolkenwelt.md) – rein, ohne DOM. Jede
// Regenbogenbrücke (seit dem Umbau U5 #49 B, C und D) ist zuerst blass, aber begehbar: ein heller Wolkensteg mit blassen Streifen. An ihrem
// Brückenkopf (Seite zum Bett hin) steht ein kleiner Regenbogen-Kristall auf einem Wolkensockel, mit goldenem Rand
// (`rainbowswitch`, gesetzt von mitwachsen-wolken.ts). Läuft die Figur hinein, geht die Brücke an: Der Regenbogen läuft
// Farbe für Farbe über sie, dazu eine Tonleiter (`bridge`); sie bleibt an und ist gleich gespeichert
// (`packs.wolken.bruecken`, mitwachsen-wolken-save.ts), der goldene Rand ist danach fort. Eine angeschaltete Brücke ist
// ein Glockenspiel: Jeder Farbstreifen klingt beim Betreten seinen Ton (`stripe`). Jeder Schalter ist eine
// Sehenswürdigkeit, gefunden, sobald seine Brücke an ist; die erste Brücke in `WOLKEN.bridges` kommt als erstes dran
// (`first`): seit dem Umbau (U5) Brücke B an der Ankunftswolke, vorher A. Seit #46 hat jede Brücke eine feste Kennung
// (`Bridge.id`); Nummer (`note`), Band und Sehenswürdigkeit hängen an ihr, nicht an ihrer Stelle in der Liste.
// Die Erreichbarkeit bleibt, wie sie war: Blass ist nur ein Bild. Bild und Ton: mitwachsen-bruecken-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Brückenschalter)

import type { Point } from '../../../../data/games/mitwachsen';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { WOLKEN, type Bridge } from '../../../../data/games/worlds/wolken/mitwachsen-wolken';
import type { Cell } from '../../mitwachsen-cell';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { cellsOf, type Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { wolkenField } from './mitwachsen-ferry';
import { bridgeCells } from './mitwachsen-wolken';
import { BRIDGE_IDS, litOf, noteOf, withLit } from './mitwachsen-wolken-save';

const BRIDGES = WOLKEN.bridges as readonly Bridge[];

/** Band eines Felds einer Regenbogenbrücke (0 … 5, aus seiner Farbe), sonst undefined */
export const bandOf = (c: Pick<Cell, 'ground' | 'color'>): number | undefined => {
  const i = c.ground === 'rainbow' ? (RAINBOW_SOFT as readonly string[]).indexOf(c.color ?? '') : -1;
  return i < 0 ? undefined : i;
};

/**
 * Die Figur läuft in einen Brückenschalter, dessen Brücke noch aus ist: Sie geht an (gespeichert, `bridge`), die Figur
 * bleibt stehen; ist sie schon an, stößt die Figur sanft an wie an jedem festen Ding. Die Figur betritt ein Feld einer
 * angeschalteten Brücke: Sein Farbstreifen klingt (`stripe`), sie läuft weiter
 */
export const bridgeBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (c.deco === 'rainbowswitch' && c.note !== undefined) {
    if (litOf(s.packs).has(c.note)) return false;
    s.packs = withLit(s.packs, c.note);
    events.push({ type: 'bridge', x, y, n: c.note });
    return true;
  }
  const band = bandOf(c);
  if (walks && band !== undefined && c.note !== undefined && litOf(s.packs).has(c.note))
    events.push({ type: 'stripe', x, y, band });
  return false;
};

/** Die Brückenschalter einer Welt (Feld und Brücke), vom Bett aus gesucht, je Welt einmal */
export const switchesOf = (world: World): { at: Point; n: number }[] =>
  cellsOf(world, 'wolken', 'brueckenschalter', (c) => c.deco === 'rainbowswitch').map((at) => ({
    at,
    n: world.cell(...at).note ?? -1,
  }));

/**
 * Sehenswürdigkeiten der Brücken `bridges`: je Brücke ihr Schalter, solange die Brücke aus ist (gefunden heißt
 * angeschaltet, `done`), Kennung und Farbe nach ihrer festen Kennung. Der Schalter der ersten Brücke kommt in der
 * Wolkenwelt vor allem anderen dran (`first`), weiter weg liegt etwa „Neue Freunde sind da“ an Brücke D. Eine Brücke,
 * die mit dem Umbau wegfällt, hat keine Sehenswürdigkeit mehr (steht auf der Karte nicht als „fehlt“). Kein Gold beim
 * Hinführen: Gold trägt nur der Rand des Schalters selbst
 */
export const bridgeSights = (bridges: readonly Bridge[]): readonly Sight[] =>
  bridges.map(({ id }, i): Sight => {
    const n = noteOf(id);
    return {
      id: `wolken:bruecke-${id}`,
      ...(i === 0 ? { first: true as const } : {}),
      cells: (world) => switchesOf(world).flatMap((sw) => (sw.n === n ? [sw.at] : [])),
      done: (s) => litOf(s.packs).has(n),
      call: (_, [x, y]) => ({ type: 'bridge', x, y, n }),
      color: RAINBOW_SOFT[n]!,
    };
  });

/** Die Sehenswürdigkeiten der Brücken der Wolkenwelt (seit U5 B, C, D; B zuerst) */
export const BRIDGE_SIGHTS: readonly Sight[] = bridgeSights(BRIDGES);

/** Ein Feld einer Brücke: Lage, Höhe, Band und wie weit es vom Brückenkopf (0) zum anderen Ende (1) liegt */
export type Span = { x: number; y: number; h: number; band: number; t: number };

const spans = new WeakMap<World, Span[][]>();
/**
 * Felder jeder Brücke dieser Welt, Index = Nummer der Brücke (`noteOf`, Stelle in `BRIDGE_IDS`), je Welt einmal; leer
 * ohne Wolkenwelt und für Brücken, die es nicht gibt. Nur Felder, die in der Welt wirklich Regenbogen sind
 */
export function spansOf(world: World): readonly (readonly Span[])[] {
  let all = spans.get(world);
  if (all) return all;
  const at = wolkenField(world);
  all = BRIDGE_IDS.map((): Span[] => []);
  for (const b of BRIDGES) {
    if (!at) break;
    const [from, to] = [WOLKEN.isles[b.from], WOLKEN.isles[b.to]];
    const [dx, dy] = [to.at[0] - from.at[0], to.at[1] - from.at[1]];
    const cells = [...bridgeCells(from, to, b).values()];
    const along = cells.map((c) => (c.u - from.at[0]) * dx + (c.o - from.at[1]) * dy);
    const [lo, hi] = [Math.min(...along), Math.max(...along)];
    all[noteOf(b.id)] = cells.flatMap((c, i): Span[] => {
      const [x, y] = at(c.u, c.o);
      const cell = world.cell(x, y);
      if (cell.ground !== 'rainbow') return [];
      return [{ x, y, h: cell.h, band: c.band, t: hi > lo ? (along[i]! - lo) / (hi - lo) : 0 }];
    });
  }
  spans.set(world, all);
  return all;
}

/**
 * Der Regenbogen läuft über eine Brücke, die gerade angeht: Band für Band (je `band` Takte später), jedes vom Brückenkopf
 * zum anderen Ende in `run` Takten; danach ist sie ganz an. Gut 2 s, so lange wie die Tonleiter
 */
export const SWEEP = { band: 3, run: 8 } as const;
/** So viele Takte dauert der ganze Lauf */
export const SWEEP_TICKS = SWEEP.band * (RAINBOW_SOFT.length - 1) + SWEEP.run;
/** Nach so vielen Takten seit dem Anschalten erreicht der Regenbogen dieses Feld */
export const reachedAt = (sp: Pick<Span, 'band' | 't'>): number => sp.band * SWEEP.band + sp.t * SWEEP.run;

type Sweeps = { lit: ReadonlySet<number>; at: Map<number, number> };
const sweeps = new WeakMap<World, Sweeps>();
/**
 * Brücken dieser Welt, über die der Regenbogen gerade läuft, mit dem Takt, an dem sie angingen. Gemerkt je Welt (nur
 * Bild, nicht gespeichert): Was beim ersten Blick schon an ist, läuft nicht mehr; was danach angeht, läuft ab diesem Takt
 * `SWEEP_TICKS` lang
 */
export function sweepsOf(
  world: World,
  packs: Readonly<Record<string, unknown>>,
  tick: number,
): ReadonlyMap<number, number> {
  const lit = litOf(packs);
  const old = sweeps.get(world);
  if (!old) {
    sweeps.set(world, { lit, at: new Map() });
    return new Map();
  }
  for (const n of lit) if (!old.lit.has(n)) old.at.set(n, tick);
  old.lit = lit;
  for (const [n, t] of old.at) if (tick - t > SWEEP_TICKS || tick < t) old.at.delete(n);
  return old.at;
}
