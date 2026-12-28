// Die Damm-Aufgabe am Biberteich (#255 X6e; Hub-Seite „Der Biberbau“, Draußen: „Stöcke vom Traktor-Anhänger zu den
// vier Lücken im Damm tragen, jede schließt sich mit ‚tock‘. Schon nach dem ersten Stock passiert etwas, keine
// Reihenfolge. Das Wasser steigt sanft, Seerosen gehen auf, kein Weg wird abgeschnitten. Abends sitzt die Biberfamilie
// auf dem Damm. Ist der Damm zu und Jonas hat geschlafen, ist am Morgen der Eingang der Burg wach.“) – rein, ohne DOM.
// Draußen von oben wie der Rest der Wald-Welt, ab Stufe 3 (Entscheidung vom 24.12.2026), nur mit dem Schalter
// `BIBERBAU_LIVE` (die Aufgabe ist die Bedingung für die Tür, `eingangOn`): sonst gibt es sie nicht, und für Jonas
// ändert sich nichts.
// - Holen: Am Ufer gleich am Ende des Damms (das Ende näher am Waldbett) liegt der Stöckehaufen, den der Traktor dort
//   abgeladen hat (`dammOf`, `heap`). Tritt Jonas darauf, hat er ein Bündel Stöcke in der linken Hand (`State.thing`,
//   neutral im Kern wie die Dinge der Geheimorte; es bleibt im Wald, über Nacht ist es weg), so viele Stöcke, wie Lücken
//   offen sind. Der Haufen liegt nah am Damm: kein langer Weg (der Halt des Traktors am Waldbett liegt gut 30 Schritte
//   vom Teich).
// - Schließen: Läuft Jonas mit dem Bündel auf den Damm, steckt er in jede offene Lücke dieses Felds einen Stock (je
//   Lücke ein „tock“, Ereignis `waldamm`). Vier Lücken auf den drei Feldern des Damms (`gaps`, in der Mitte zwei); keine
//   Reihenfolge, nichts ist falsch, nichts geht verloren (Stöcke, die übrig sind, bleiben in der Hand).
// - Gespeichert sofort in `packs.wald.damm` (die Nummern der geschlossenen Lücken), nach dem Muster der Feuerschalen der
//   Wüste; die Tür des Biberbaus verlangt alle vier (`StagePlace.ready` in data/games/mitwachsen-stage.ts). Kein Feld der
//   Welt ändert sich, kein Weg wird abgeschnitten: Haufen, Lücken, Wasser, Seerosen und Biber sind nur Bild
//   (mitwachsen-damm-look.ts).
// Glitzi führt zum Haufen und danach zu den offenen Lücken, bis der Damm zu ist (`DAMM_SIGHT`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Feinschliff und Damm-Aufgabe (#255 X6e)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Thing } from '../../../../data/games/mitwachsen-dinge';
import type { Part } from '../../../../lib/games/front';
import type { Sight } from '../../mitwachsen-sight';
import type { GameEvent, InsideRules, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { eingangOn } from './mitwachsen-biberbau-tuer';
import { decoCells } from './mitwachsen-wald-orte';

type Packs = Readonly<Record<string, unknown>>;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const key = (x: number, y: number) => `${x},${y}`;

/** Schlüssel im Spielstand der Wald-Welt (`packs.wald.damm`): die Nummern der geschlossenen Lücken */
export const DAMM_KEY = 'damm';
/** So viele Lücken hat der Damm (Hub-Seite: „die vier Lücken im Damm“) */
export const LUECKEN = 4;

/** Nummern der geschlossenen Lücken (0 … 3); kaputt: keine */
export function closedOf(packs: Packs): ReadonlySet<number> {
  const wald = packs.wald;
  const list = isRecord(wald) ? wald[DAMM_KEY] : undefined;
  if (!Array.isArray(list)) return new Set();
  return new Set(list.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < LUECKEN));
}

/** Neuer Spielstand der Pakete mit diesen Lücken zu (sortiert, ohne doppelte); andere Einträge bleiben */
export function withClosed(packs: Packs, ns: readonly number[]): Record<string, unknown> {
  const wald = isRecord(packs.wald) ? packs.wald : {};
  const all = [...new Set([...closedOf(packs), ...ns])].sort((a, b) => a - b);
  return { ...packs, wald: { ...wald, [DAMM_KEY]: all } };
}

/** Ist der Damm zu (alle vier Lücken)? Folgt aus den Lücken, wird nicht eigens gespeichert */
export const dammZu = (packs: Packs): boolean => closedOf(packs).size >= LUECKEN;

/** Eine Lücke im Damm: Nummer, ihr Feld (ein Feld des Damms), wo sie quer auf dem Damm liegt (0 … 1 im Feld) */
export type Luecke = { n: number; at: Point; t: number };

/**
 * Der Damm in dieser Welt: seine Felder der Reihe nach (`cells`), die Richtung entlang des Damms (`along`) und zum Teich
 * (`pond`), die vier Lücken und der Stöckehaufen am Ufer (`heap`, ein begehbares Feld ohne Ding gleich am Ende des Damms,
 * das dem Waldbett näher ist)
 */
export type Damm = {
  cells: readonly Point[];
  along: Point;
  pond: Point;
  gaps: readonly Luecke[];
  heap: Point;
};

const MEMO = new WeakMap<World, Damm | null>();

/** Ein Feld, auf dem der Haufen liegen kann: begehbar, kein Wasser, kein Ding, in der Wald-Welt */
const free = (world: World, [x, y]: Point): boolean => {
  const c = world.cell(x, y);
  return !c.solid && c.ground !== 'water' && !c.deco && world.realm(x, y) === 'wald';
};

/** Der Damm dieser Welt (je Welt einmal), null ohne Wald-Welt oder wenn er nicht in einer geraden Reihe liegt */
export function dammOf(world: World): Damm | null {
  const known = MEMO.get(world);
  if (known !== undefined) return known;
  const found = decoCells(world, 'biberdamm');
  let out: Damm | null = null;
  const first = found[0];
  if (first) {
    const row = found.every((p) => p[1] === first[1]);
    const col = found.every((p) => p[0] === first[0]);
    if (row || col) {
      const along: Point = row ? [1, 0] : [0, 1];
      const cells = [...found].sort((a, b) => a[0] - b[0] + a[1] - b[1]);
      const [a, b] = [cells[0]!, cells[cells.length - 1]!];
      // zum Teich: zur Biberburg hin (sie steht mitten im Teich), quer zum Damm
      const burg = decoCells(world, 'biberburg')[0] ?? a;
      const side = row ? Math.sign(burg[1] - a[1]) || 1 : Math.sign(burg[0] - a[0]) || 1;
      const pond: Point = row ? [0, side] : [side, 0];
      // vier Lücken gleich verteilt über die ganze Länge (auf drei Feldern: eine, zwei, eine)
      const span = cells.length;
      const gaps = Array.from({ length: LUECKEN }, (_, n): Luecke => {
        const pos = ((n + 0.5) / LUECKEN) * span;
        const i = Math.min(span - 1, Math.floor(pos));
        return { n, at: cells[i]!, t: pos - i };
      });
      // der Haufen am Ufer gleich hinter einem Ende des Damms, das dem Waldbett nähere zuerst
      const bed = world.homes.wald?.bed ?? a;
      const ends: Point[] = [
        [a[0] - along[0], a[1] - along[1]],
        [b[0] + along[0], b[1] + along[1]],
      ];
      ends.sort((p, q) => Math.hypot(p[0] - bed[0], p[1] - bed[1]) - Math.hypot(q[0] - bed[0], q[1] - bed[1]));
      const heap = ends.find((p) => free(world, p));
      if (heap) out = { cells, along, pond, gaps, heap };
    }
  }
  MEMO.set(world, out);
  return out;
}

/** Kennung des Bündels in der Hand mit `n` Stöcken (`State.thing`, 1 … 4) */
export const stoeckeOf = (n: number): string => `wald:stoecke-${n}`;
/** Wie viele Stöcke Jonas trägt (`State.thing`); 0: keine */
export function heldStoecke(s: Pick<State, 'thing'>): number {
  const m = /^wald:stoecke-([1-4])$/.exec(s.thing ?? '');
  return m ? Number(m[1]) : 0;
}

/**
 * Was gerade geschieht (nur Bild, nicht gespeichert): je Lücke der Takt, an dem sie zuging (das Bild lässt den Stock
 * hineinrutschen und das Wasser sanft steigen), und das Feld, auf dem zuletzt gesteckt wurde (je Ankunft auf einem Feld
 * einmal)
 */
const memo = { shut: new Map<number, number>(), last: undefined as string | undefined };

/** Vergessen, was gerade geschah (für Tests und eine neue Welt) */
export function forgetDamm() {
  memo.shut.clear();
  memo.last = undefined;
}

/** Wann die Lücke `n` zuging (Takt), undefined: nicht in diesem Laden */
export function shutAt(n: number, tick: number): number | undefined {
  const t = memo.shut.get(n);
  if (t !== undefined && t > tick) memo.shut.delete(n); // eine neue Welt beginnt wieder bei Takt 0
  return memo.shut.get(n);
}

/**
 * Je Takt (wach, nicht in einer Fahrt, nur mit dem Schalter): auf dem Haufen ein Bündel nehmen, auf dem Damm die offenen
 * Lücken dieses Felds schließen
 */
export function dammTick(s: State, world: World, events: GameEvent[]) {
  if (!eingangOn() || s.ride || s.deck || world.realm(s.player.x, s.player.y) !== 'wald') return;
  const d = dammOf(world);
  if (!d) return;
  const me: Point = [s.player.x, s.player.y];
  const here = key(...me);
  const closed = closedOf(s.packs);
  const open = LUECKEN - closed.size;
  if (here === key(...d.heap)) {
    if (open > 0 && heldStoecke(s) < open) {
      s.thing = stoeckeOf(open);
      events.push({ type: 'waldamm', x: me[0], y: me[1], was: 'nehmen' });
    }
    memo.last = here;
    return;
  }
  const onDam = d.cells.some((p) => key(...p) === here);
  if (!onDam) {
    memo.last = undefined;
    return;
  }
  if (memo.last === here) return;
  memo.last = here;
  const held = heldStoecke(s);
  if (!held) return;
  const shut = d.gaps
    .filter((g) => key(...g.at) === here && !closed.has(g.n))
    .slice(0, held)
    .map((g) => g.n);
  if (!shut.length) return;
  s.packs = withClosed(s.packs, shut);
  for (const n of shut) memo.shut.set(n, s.tick);
  const rest = held - shut.length;
  if (rest > 0) s.thing = stoeckeOf(rest);
  else delete s.thing;
  const zu = dammZu(s.packs);
  shut.forEach((_, i) =>
    events.push({
      type: 'waldamm',
      x: me[0],
      y: me[1],
      was: zu && i === shut.length - 1 ? 'zu' : 'tock',
      n: closedOf(s.packs).size - (shut.length - 1 - i),
    }),
  );
}

/**
 * Die Regeln der Damm-Aufgabe für den Kern (`WorldRules.inside` der Wald-Welt: die Haken mit dem ganzen Zustand, wie
 * die Geheimorte drinnen; die Wald-Welt hat keinen Innenraum, Raus und Treppen gibt es hier nicht): nur der Takt
 */
export const DAMM_RULES: InsideRules = {
  meet: () => false,
  raus: () => false,
  tick: dammTick,
};

/**
 * Glitzi führt zur Damm-Aufgabe, nur mit dem Schalter: zuerst zum Stöckehaufen, mit Stöcken in der Hand zu den Feldern
 * mit offenen Lücken; gefunden, wenn der Damm zu ist. Der Ruf ist das leise „tock“ eines Stocks; kein Gold beim
 * Hinführen
 */
export const DAMM_SIGHT: Sight = {
  id: 'wald:damm',
  ready: () => eingangOn(),
  cells: (world, s) => {
    const d = dammOf(world);
    if (!d || dammZu(s.packs)) return [];
    if (!heldStoecke(s as Pick<State, 'thing'>)) return [d.heap];
    const closed = closedOf(s.packs);
    return d.gaps.filter((g) => !closed.has(g.n)).map((g) => g.at);
  },
  done: (s) => dammZu(s.packs),
  call: (_, [x, y]) => ({ type: 'waldamm', x, y, was: 'tock', n: 0 }),
  color: '#a07448',
};

/** Farben der Stöcke im Bündel: frisch geschnittenes Holz, heller als der alte Damm */
export const STOCK_COLORS = { stick: '#8a5a34', top: '#c8945e', dark: '#6e4628', cut: '#e2b886' } as const;

/** Das Bündel in der linken Hand mit `n` Stöcken: schräg hinauf, die geschnittenen Enden hell (wie im Biberbau) */
export function bundleParts(n: number): Part[] {
  const S = STOCK_COLORS;
  const tones = [S.stick, S.dark, S.stick, S.dark] as const;
  const out: Part[] = [];
  for (let i = 0; i < n; i++) {
    const r = -0.46 - i * 0.07;
    out.push([-0.05 + (i % 2) * 0.03, r, 0.28, 0.06, 0.06, 0.5 - (i % 2) * 0.06, tones[i]!, S.top]);
    out.push([-0.05 + (i % 2) * 0.03, r, 0.78 - (i % 2) * 0.06, 0.06, 0.06, 0.03, S.cut, S.cut]);
  }
  return out;
}

/** Die Bündel als Dinge in der Hand (`WorldPack.things`): sie bleiben im Wald */
export const DAMM_THINGS: Readonly<Record<string, Thing>> = Object.fromEntries(
  [1, 2, 3, 4].map((n) => [stoeckeOf(n), { realm: 'wald', parts: bundleParts(n) }]),
);
