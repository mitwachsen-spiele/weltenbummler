// Buddelstellen der Wüstenwelt (#217 Aufgabe 11b, Wunsch von Jonas, entschieden am 24.12.2026; Plan
// docs/games/wuestenwelt.md) – rein, ohne DOM. Sechs feste Stellen mit weichem, gewelltem Sand (`SAND.buddel`, im Bau
// `buddelstelle` mit ihrer Nummer in `Cell.note`); kein freies Graben, die Welt bleibt, wie sie ist. Läuft die Figur auf
// eine Stelle (Pfeil oder Antippen: das Antippen läuft hin und hinein), buddelt sie mit den Händen (`BUDDEL.dig` Takte,
// so lange bleibt sie stehen, `buddelHold`), Sand fliegt, ein Loch entsteht; dann kommt der Fund der Stelle heraus (`fund`,
// ein sanfter Ton je Fund) und kommt ins Album (Leiste unten, `findsOf`). Gespeichert sofort in `packs.sand.buddel`
// (welche Stellen am Spieltag `tag` gebuddelt sind) und `packs.sand.funde` (die Nummern der Funde, für immer), kein
// neues Format des Spielstands. Der Wind weht das Loch langsam zu (`BUDDEL.fill`); am selben Spieltag stiebt auf der
// Stelle nur still ein wenig Sand (`zu`), am nächsten (`State.day`, nach dem Schlafen) kann man wieder buddeln, und der
// Fund kommt wieder heraus. Glitzi führt zur nächsten Stelle, deren Fund noch fehlt, bis alle sechs im Album sind
// (`BUDDEL_SIGHT`). Muster: Feuerschalen (mitwachsen-sand-fackeln.ts) und die Orte (mitwachsen-sand-orte.ts); die Figur
// hält beim Buddeln wie beim Graben des Maulwurfs (worlds/grube/mitwachsen-dig.ts), ohne zu hüpfen. Bild und Ton:
// mitwachsen-sand-buddel-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Buddelstellen)

import type { Point } from '../../../../data/games/mitwachsen';
import { SAND } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { BUDDEL, FUNDE } from '../../../../data/games/worlds/sand/mitwachsen-sand-buddel';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { WorldRules } from '../../mitwachsen-pack-types';
import { cellsOf, type Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';

type Packs = Readonly<Record<string, unknown>>;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const sandOf = (packs: Packs): Record<string, unknown> => (isRecord(packs.sand) ? packs.sand : {});
/** Gültige Nummern einer Liste (0 … Zahl der Stellen − 1), sortiert, ohne doppelte; Kaputtes fällt weg */
const numbers = (list: unknown): number[] =>
  Array.isArray(list)
    ? [...new Set(list.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < SAND.buddel.length))].sort(
        (a, b) => a - b,
      )
    : [];

/** Schlüssel im Spielstand der Wüste: gebuddelte Stellen des Spieltags und die gefundenen Funde */
export const BUDDEL_KEY = 'buddel';
export const FUNDE_KEY = 'funde';

/** Nummern der Funde, die schon im Album sind (`packs.sand.funde`); ohne oder kaputt: keine */
export const fundeOf = (packs: Packs): ReadonlySet<number> => new Set(numbers(sandOf(packs)[FUNDE_KEY]));

/** Nummern der Stellen, die am Spieltag `day` schon gebuddelt sind; an einem anderen Tag (oder kaputt) keine */
export function dugOn(packs: Packs, day: number): ReadonlySet<number> {
  const b = sandOf(packs)[BUDDEL_KEY];
  if (!isRecord(b) || b.tag !== day) return new Set();
  return new Set(numbers(b.heute));
}

/** Neuer Spielstand der Pakete: Stelle `n` am Spieltag `day` gebuddelt, ihr Fund im Album; andere Einträge bleiben */
export function withDug(packs: Packs, n: number, day: number): Record<string, unknown> {
  const sand = sandOf(packs);
  const heute = numbers([...dugOn(packs, day), n]);
  const funde = numbers([...fundeOf(packs), n]);
  return { ...packs, sand: { ...sand, [BUDDEL_KEY]: { tag: day, heute }, [FUNDE_KEY]: funde } };
}

/**
 * Ein Loch, das gerade gebuddelt wird oder zuweht (nur Bild und Ton, nicht gespeichert): Stelle `n`, ihr Feld, der Takt,
 * an dem die Figur zu buddeln begann, aus welcher Richtung sie kam (`dx`, `dy`: dort steht sie, das Loch liegt vor ihr)
 * und ob der Fund schon gemeldet ist
 */
export type Hole = { n: number; x: number; y: number; tick: number; dx: number; dy: number; told: boolean };

/** Was gerade geschieht: offene Löcher je Stelle, und wann auf einer heute schon gebuddelten Stelle zuletzt Sand stob */
const memo = { holes: new Map<number, Hole>(), zu: new Map<number, number>() };

/** Vergessen, was gerade geschah (für Tests und eine neue Welt) */
export function forgetBuddel() {
  memo.holes.clear();
  memo.zu.clear();
}

/** Eine neue oder gewechselte Welt beginnt wieder bei Takt 0: Einträge aus der Zukunft vergessen */
function forgetLater(tick: number) {
  for (const [n, h] of memo.holes) if (h.tick > tick) memo.holes.delete(n);
  for (const [n, t] of memo.zu) if (t > tick) memo.zu.delete(n);
}

/** Die offenen Löcher (gebuddelt und noch nicht ganz zugeweht) zur Zeit `tick` */
export function holesAt(tick: number): readonly Hole[] {
  forgetLater(tick);
  const end = BUDDEL.dig + BUDDEL.show + BUDDEL.fill;
  return [...memo.holes.values()].filter((h) => tick - h.tick < end);
}

/** Das Loch, an dem die Figur gerade buddelt (zur Zeit `tick`), sonst undefined */
export function diggingAt(tick: number): Hole | undefined {
  forgetLater(tick);
  return [...memo.holes.values()].find((h) => tick >= h.tick && tick - h.tick < BUDDEL.dig);
}

/** Wann auf Stelle `n` zuletzt still Sand stob (heute schon gebuddelt), undefined: nie oder in der Zukunft */
export function zuAt(n: number, tick: number): number | undefined {
  forgetLater(tick);
  return memo.zu.get(n);
}

/**
 * Die Figur läuft auf eine Buddelstelle (Pfeil oder Antippen): Ist die Stelle heute noch nicht gebuddelt, beginnt sie
 * zu buddeln (gespeichert sofort: Stelle am Spieltag, Fund im Album; Ereignis `buddeln`); sonst stiebt still ein wenig
 * Sand (`zu`, einmal je Mal). Die Figur läuft immer hinein (false)
 */
export const buddelBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (c.region !== 'sand' || c.deco !== 'buddelstelle' || !walks) return false;
  const n = c.note ?? -1;
  if (n < 0 || n >= SAND.buddel.length) return false;
  forgetLater(s.tick);
  if (diggingAt(s.tick)) return false;
  const day = s.day ?? 0;
  if (dugOn(s.packs, day).has(n)) {
    const last = memo.zu.get(n);
    if (last === undefined || s.tick - last >= ZU_TICKS) {
      memo.zu.set(n, s.tick);
      events.push({ type: 'sandort', x, y, ort: 'zu', n });
    }
    return false;
  }
  s.packs = withDug(s.packs, n, day);
  const [dx, dy] = [Math.sign(x - s.player.x), Math.sign(y - s.player.y)];
  memo.holes.set(n, { n, x, y, tick: s.tick, dx, dy, told: false });
  events.push({ type: 'sandort', x, y, ort: 'buddeln', n });
  return false;
};

/** So lange (Takte) stiebt der Sand auf einer heute schon gebuddelten Stelle; so lange stiebt er nicht noch einmal */
export const ZU_TICKS = 8;

/**
 * Nach jedem Befehl (`HeraldRules.step`): Ist das Buddeln fertig, kommt der Fund aus dem Loch (`fund`, einmal je Loch;
 * der Ton spielt dann). Hineinlaufen tut nichts Eigenes (`meet`); solange gebuddelt wird, bleibt die Figur stehen
 * (`hold`: jeder Pfeil tut nichts, kein Hüpfer, kein Einsteigen)
 */
export const BUDDEL_RULES: HeraldRules = {
  step: (s, _world, _cmd, events) => {
    forgetLater(s.tick);
    for (const h of memo.holes.values()) {
      if (h.told || s.tick - h.tick < BUDDEL.dig) continue;
      h.told = true;
      events.push({ type: 'sandort', x: h.x, y: h.y, ort: 'fund', n: h.n });
    }
  },
  meet: () => false,
  hold: (s) => buddelHold(s),
};

/** Solange die Figur buddelt, bleibt sie stehen (`HeraldRules.hold`: jeder Pfeil tut nichts, kein Hüpfer) */
export const buddelHold = (s: { tick: number }): boolean => !!diggingAt(s.tick);

/** Die Buddelstellen dieser Welt (Felder, nach ihrer Nummer), vom Zeltbett aus gesucht (je Welt einmal) */
export const spotsOf = (world: World): readonly Point[] =>
  [...cellsOf(world, 'sand', 'sand:buddelstellen', (c) => c.deco === 'buddelstelle')].sort(
    (a, b) => (world.cell(...a).note ?? 0) - (world.cell(...b).note ?? 0),
  );

/**
 * Glitzi führt zur nächsten Buddelstelle, deren Fund noch nicht im Album ist und die heute noch nicht gebuddelt ist,
 * bis alle sechs Funde im Album sind (eine Sehenswürdigkeit für alle Stellen, `done`). Der Ruf ist der Ton des Funds
 * dieser Stelle, leiser; kein Gold beim Hinführen
 */
export const BUDDEL_SIGHT: Sight = {
  id: 'sand:buddelstellen',
  cells: (world, s) => {
    const found = fundeOf(s.packs);
    const dug = dugOn(s.packs, s.day);
    return spotsOf(world).filter((p) => {
      const n = world.cell(...p).note ?? 0;
      return !found.has(n) && !dug.has(n);
    });
  },
  done: (s) => fundeOf(s.packs).size >= FUNDE.length,
  call: (world, [x, y]) => ({ type: 'sandort', x, y, ort: 'fund', n: world.cell(x, y).note ?? 0 }),
  color: '#c99a5e',
};
