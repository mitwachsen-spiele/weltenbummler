// Orte der Wüstenwelt „Sandwelt“, die antworten (#217 Aufgabe 5, Plan docs/games/wuestenwelt.md; Entwurf Teil C „Orte,
// die antworten“: kein Ort bleibt stumm, jeder antwortet auf das, was Jonas tut) – rein, ohne DOM. Muster: die Orte der
// Wald-Welt (worlds/wald/mitwachsen-wald-orte.ts). Alles vom ersten Besuch an, durch Hineinlaufen oder Antippen (das
// Antippen läuft hin und hinein):
// - Klangkrüge (fest): jeder Krug sein Ton (C4 D4 E4 G4 A4), Sand hüpft heraus, das Chamäleon in der Nähe nimmt die
//   Farbe des Krugs an (`holdTint`).
// - Singende Düne: Läuft die Figur auf ihren Kamm, tanzen Sandkörner den Kamm entlang; höchstens einmal je `HUM_GAP`
//   Takte (30 s, mit Streuung) summt sie dabei tief (C3 und G3), sonst still. Fährt die Dattelbahn mit dem Kind über
//   den Kamm (Aufgabe 8, `bahnHum`), tanzen die Körner ebenso; summen tut sie aus der Bahn höchstens einmal je Spieltag.
// - Kakteengarten (fest): Mit voller Kanne gießen leert sie, eine Blüte geht auf und bleibt bis zum Abend (`bloomOf`);
//   ohne Wasser nickt die Knospe still.
// - Sandsteinfelsen (fest): Antippen gibt ein leises Echo der letzten Note (Krug oder Düne; sonst G4), Sand rieselt.
// - Sandburg (fest): Antippen klopft das Förmchen, die Burg wächst um einen Turm (höchstens drei, `packs.sand.burg`,
//   gespeichert); voll wackelt nur das Fähnchen, leiser.
// - Erdmännchenbau (fest): Kommt die Figur nah (`SAND.orte.near` Felder) oder tippt ihn an, ploppen drei Köpfe
//   nacheinander hoch; gepfiffen wird höchstens `WHISTLES` mal am Tag und mindestens 30 s auseinander, sonst still.
// - Dünen: Steigt die Figur auf eine Düne, stiebt still ein wenig Sand (`puff`); auf dem Gipfel der großen Düne zieht
//   still eine Glitzerspur zur Pyramide (`gipfel`).
// - Pyramiden-Vorplatz: Die Feuerschalen zündet seit Aufgabe 11 Glitzi an (mitwachsen-sand-fackeln.ts); die
//   schlafende Tür hinter der Türnische (frei, sobald der Sturm fort ist) summt tief (C3) höchstens zweimal am Tag,
//   danach rieselt nur still Sand aus der Fuge; ist sie wach (#234 P2), klingt sie hell (mit dem Paket der Pyramide geht es dann hinein, #234 P5).
// - Halte der Dattelbahn (begehbar; seit Aufgabe 8 hält dort gleich daneben die Bahn): Auf die Bohle treten, das
//   Schild wackelt, Datteln hüpfen.
// - Oase: Mit voller Kanne in den Brunnen dreht sich das Rad eine Runde und es plätschert (`rad`); mit voller Kanne ans
//   Wasserloch: Ringe (still); eine gepflückte Palme oder ein gepflückter Kaktus lässt still Blätter bzw. Blüten fallen.
//   Pflücken und Schöpfen selbst sind Handgriffe des Kerns (mitwachsen-chores.ts); `fundStep` meldet sie als gefunden.
//   Futtertrog und Wasserbecken am Zeltbett füllt der Kern; mit leeren Händen hüpfen still ein paar Dattelkrümel im
//   Trog bzw. zieht das Becken still Ringe (`trog`, `becken`).
// - Spurenfeld: Fußspuren im Sand, die langsam verwehen (nur Bild, mitwachsen-sand-spuren.ts; überall auf dem Sand).
// Solange ein Ort antwortet, antwortet er nicht noch einmal (kein Dauerfeuer). Gespeichert wird nur die Sandburg; alles
// andere ist Bild und Ton. Glitzi führt zu Brunnen, Palmen, Kakteen, Klangkrügen, singender Düne, Felsen, Sandburg und
// Kakteengarten (`ORTE_SIGHTS`), bis sie gefunden sind (`SANDORT_SIGHT` in mitwachsen-sight.ts). Bild und Ton:
// mitwachsen-sand-orte-look.ts und mitwachsen-sand-orte-bild.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wüstenwelt“, Orte)

import type { Point } from '../../../../data/games/mitwachsen';
import { SAND, SAND_COLORS } from '../../../../data/games/worlds/sand/mitwachsen-sand';
import { hash } from '../../../../lib/games/rng';
import type { Cell } from '../../mitwachsen-cell';
import type { HeraldRules } from '../../mitwachsen-herald';
import type { PackEvent, SandOrt, SandortEvent, WorldRules } from '../../mitwachsen-pack-types';
import { holdTint } from '../../mitwachsen-roost';
import { cellsOf, type Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { DOOR_NOTE, DUNE_NOTE } from './mitwachsen-sand';
import { doorStage } from './mitwachsen-sand-fackeln';

const key = (x: number, y: number) => `${x},${y}`;
type Events = { push(e: PackEvent): unknown };
/** Wohin ein Ort antwortet: nur sein Ereignis (`sandort`), so passt auch die Fahr-Engine (`RideEvents`) */
type Answers = { push(e: SandortEvent): unknown };
type Ort = Exclude<
  SandOrt,
  'schoepfen' | 'datteln' | 'feigen' | 'fackel' | 'warm' | 'wind' | 'sturm' | 'buddeln' | 'fund' | 'zu'
>;

/** So lange (Takte zu 0,1 s) antwortet ein Ort; so lange antwortet er nicht noch einmal */
export const ANSWER_TICKS: Readonly<Record<Ort, number>> = {
  krug: 12,
  duene: 30,
  bluete: 14,
  garten: 10,
  echo: 14,
  burg: 12,
  bau: 34,
  puff: 8,
  gipfel: 34,
  tuer: 24,
  halt: 12,
  rad: 40,
  wasser: 12,
  palme: 18,
  kaktus: 16,
  trog: 12,
  becken: 14,
};
/** Diese Orte antworten als Ganzes (nicht je Feld): der Kamm der singenden Düne, der Gipfel, der Bau, die Tür */
const WHOLE: ReadonlySet<Ort> = new Set<Ort>(['duene', 'gipfel', 'bau', 'tuer']);

/** Die singende Düne summt höchstens einmal je `HUM_GAP` Takte (30 s), dazu bis `HUM_SPREAD` Takte Streuung */
export const HUM_GAP = 300;
export const HUM_SPREAD = 100;
/** Der Erdmännchenbau pfeift höchstens so oft je Tag, mindestens `WHISTLE_GAP` Takte (30 s) auseinander */
export const WHISTLES = 2;
export const WHISTLE_GAP = 300;
/** Die schlafende Tür summt höchstens so oft je Tag, danach antwortet sie still */
export const DOOR_HUMS = 2;
/** `n` der Antwort der wachen Tür (#217 Aufgabe 11; 1: schlafend summen, 0: still) */
export const DOOR_AWAKE = 2;
/**
 * Die wache Tür klingt einmal je Annäherung: Wer gegen sie drückt, hört C4 und E4 nur beim ersten Mal; erst wer so viele
 * Takte (1,5 s) nicht mehr gegen sie gedrückt hat, hört es wieder (sonst klänge es beim Halten alle 2,4 s, im Takt)
 */
export const DOOR_QUIET = 15;
/** So lange (Takte) zeigt das Chamäleon die Farbe des Krugs; so weit (Felder, Schachbrett) darf es höchstens sein */
export const TINT_HOLD = 60;
export const TINT_NEAR = 6;
/** So viele Türme hat die Sandburg höchstens */
export const TOWERS = 3;
/** Echo: Note des letzten Tons (0 … 4 die Krüge, 5 die Düne), ohne einen die Note `ECHO_DEFAULT` (G4) */
export const ECHO_DUNE = 5;
export const ECHO_DEFAULT = 6;

/** Welcher Ort zuletzt wann geantwortet hat, je Feld "x,y", und die Zahl seines Ereignisses (nur Bild und Ton) */
const told = new Map<string, { what: Ort; tick: number }>();
const ns = new Map<string, number>();
/** Wann die Blüten im Kakteengarten aufgingen, je Feld (bis zum Abend offen; nicht gespeichert) */
const blooms = new Map<string, number>();
/** Kleine Erinnerungen: letzter Ton fürs Echo, wann die Düne wieder summen darf, Pfiffe und Summen je Tag */
const memo = {
  echo: ECHO_DEFAULT,
  echoAt: -1,
  hum: 0,
  humAt: -1,
  whistle: { day: -1, n: 0, at: -Infinity },
  door: { day: -1, n: 0 },
  doorAt: -Infinity, // Takt, an dem zuletzt jemand gegen die wache Tür drückte (`DOOR_QUIET`)
  near: false,
  bahnDay: -1, // Spieltag, an dem die Düne zuletzt aus der Dattelbahn summte (Aufgabe 8)
};

/** Vergessen, was geantwortet hat (für Tests und eine neue Welt) */
export function forgetOrte() {
  told.clear();
  ns.clear();
  blooms.clear();
  Object.assign(memo, {
    echo: ECHO_DEFAULT,
    echoAt: -1,
    hum: 0,
    humAt: -1,
    whistle: { day: -1, n: 0, at: -Infinity },
    door: { day: -1, n: 0 },
    doorAt: -Infinity,
    near: false,
    bahnDay: -1,
  });
}

/**
 * Einträge aus einem früheren Spiel vergessen: Eine neue oder gewechselte Welt beginnt wieder bei Takt 0, alte Einträge
 * lägen dann in der Zukunft
 */
function forgetLater(tick: number) {
  for (const [k, a] of told) if (a.tick > tick) told.delete(k);
  for (const [k, t] of blooms) if (t > tick) blooms.delete(k);
  if (memo.humAt > tick) Object.assign(memo, { hum: 0, humAt: -1, bahnDay: -1 });
  if (memo.echoAt > tick) Object.assign(memo, { echo: ECHO_DEFAULT, echoAt: -1 });
  if (memo.whistle.at > tick) memo.whistle = { day: -1, n: 0, at: -Infinity };
  if (memo.doorAt > tick) memo.doorAt = -Infinity;
}

/** Ein Ort, der gerade antwortet: Feld, Art, Zahl des Ereignisses (`n`) und wie weit (0 … 1) */
export type Answer = { x: number; y: number; what: Ort; n: number; p: number };

/** Die Orte, die zur Zeit `tick` (plus `frac` eines Takts) gerade antworten */
export function answering(tick: number, frac = 0): Answer[] {
  forgetLater(tick);
  const out: Answer[] = [];
  for (const [k, a] of told) {
    const p = (tick - a.tick + frac) / ANSWER_TICKS[a.what];
    if (p < 0 || p >= 1) continue;
    const [x, y] = k.split(',').map(Number) as [number, number];
    out.push({ x, y, what: a.what, n: ns.get(k) ?? 0, p });
  }
  return out;
}

/** Antwortet ein Ort der Art `what` (auf dem Feld `k` oder, als Ganzes, irgendwo) gerade? */
function busy(tick: number, what: Ort, k?: string): boolean {
  forgetLater(tick);
  for (const [at, a] of told)
    if (a.what === what && (!k || at === k) && tick >= a.tick && tick - a.tick < ANSWER_TICKS[what]) return true;
  return false;
}

/** Ein Ort antwortet: merken (Bild) und das Ereignis (Ton, Hinführen) */
function answer(tick: number, what: Ort, x: number, y: number, events: Answers, n = 0) {
  const k = key(x, y);
  if (WHOLE.has(what)) for (const [at, a] of told) if (a.what === what) told.delete(at);
  told.set(k, { what, tick });
  ns.set(k, n);
  events.push({ type: 'sandort', x, y, ort: what, n });
}

/**
 * Die Dattelbahn fährt mit dem Kind über den Kamm der singenden Düne auf das Feld (x, y) (Aufgabe 8, `Vehicle.pass`):
 * Die Körner tanzen wie zu Fuß; summen tut die Düne dabei höchstens einmal je Spieltag (`day`) und nie innerhalb von
 * `HUM_GAP` nach dem letzten Summen (auch zu Fuß), sonst still. Antwortet der Kamm noch, geschieht nichts Neues
 */
export function bahnHum(tick: number, day: number, x: number, y: number, events: Answers) {
  if (busy(tick, 'duene')) return;
  const hums = memo.bahnDay !== day && tick >= memo.hum;
  if (hums)
    Object.assign(memo, {
      bahnDay: day,
      hum: tick + HUM_GAP + (hash(tick, x, y) % HUM_SPREAD),
      humAt: tick,
      echo: ECHO_DUNE,
      echoAt: tick,
    });
  answer(tick, 'duene', x, y, events, hums ? 1 : 0);
}

/** Die Blüten im Kakteengarten: Feld und Takt, an dem sie aufgingen (das Bild zeigt sie bis zum Abend) */
export function bloomOf(tick: number): ReadonlyMap<string, number> {
  forgetLater(tick);
  return blooms;
}

/** Wie viele Türme die Sandburg hat (`packs.sand.burg`, 0 … `TOWERS`); ohne oder kaputt: keiner */
export function towersOf(packs: Readonly<Record<string, unknown>>): number {
  const sand = packs.sand;
  const n = typeof sand === 'object' && sand !== null ? (sand as Record<string, unknown>).burg : undefined;
  return typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(TOWERS, Math.floor(n))) : 0;
}
/** Neuer Zustand der Pakete mit einem Eintrag der Wüste; alle anderen bleiben */
const withSand = (packs: Record<string, unknown>, add: Record<string, unknown>): Record<string, unknown> => ({
  ...packs,
  sand: { ...(typeof packs.sand === 'object' && packs.sand !== null ? packs.sand : {}), ...add },
});

/** Das Chamäleon, das einem Krug am nächsten ist (höchstens `TINT_NEAR` Felder), nimmt seine Farbe an */
function tintNear(s: Ruled, x: number, y: number, note: number) {
  const near = s.animals
    .filter((a) => a.species === 'chamaeleon' && Math.max(Math.abs(a.x - x), Math.abs(a.y - y)) <= TINT_NEAR)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  if (near) holdTint(near.id, SAND_COLORS.krug[note] ?? 0, s.tick, TINT_HOLD);
}

/** Der Erdmännchenbau antwortet (nah gekommen oder angetippt): pfeift, wenn es heute noch darf, sonst still */
function burrow(tick: number, day: number, x: number, y: number, events: Events) {
  if (busy(tick, 'bau')) return;
  const w = memo.whistle.day === day ? memo.whistle : { day, n: 0, at: memo.whistle.at };
  const whistles = w.n < WHISTLES && tick - w.at >= WHISTLE_GAP;
  memo.whistle = whistles ? { day, n: w.n + 1, at: tick } : w;
  answer(tick, 'bau', x, y, events, whistles ? 1 : 0);
}

type Ruled = Parameters<WorldRules['bump']>[0];
/** Ein fester Ort antwortet, wenn die Figur hineinläuft oder ihn antippt (Feld `k`, Takt `t`); true: erledigt */
type Solid = (s: Ruled, c: Cell, x: number, y: number, events: Events, k: string, t: number) => boolean;

/** Ein fester Ort, der nur still oder mit seinem einen Ton antwortet, solange er nicht schon antwortet */
const simple =
  (what: Ort): Solid =>
  (_s, _c, x, y, events, k, t) => {
    if (!busy(t, what, k)) answer(t, what, x, y, events);
    return true;
  };

/** Feste Orte je Ding: Antippen bzw. Dagegenlaufen */
const SOLID: Partial<Record<NonNullable<Cell['deco']>, Solid>> = {
  klangkrug: (s, c, x, y, events, k, t) => {
    if (busy(t, 'krug', k)) return true;
    const note = c.note ?? 0;
    Object.assign(memo, { echo: note, echoAt: t });
    tintNear(s, x, y, note);
    answer(t, 'krug', x, y, events, note);
    return true;
  },
  sandfels: (_s, _c, x, y, events, k, t) => {
    if (!busy(t, 'echo', k)) answer(t, 'echo', x, y, events, memo.echo);
    return true;
  },
  sandburg: (s, _c, x, y, events, k, t) => {
    if (busy(t, 'burg', k)) return true;
    const towers = towersOf(s.packs);
    if (towers < TOWERS) s.packs = withSand(s.packs, { burg: towers + 1 });
    answer(t, 'burg', x, y, events, towers < TOWERS ? towers + 1 : 0);
    return true;
  },
  gartenkaktus: (s, c, x, y, events, k, t) => {
    if (!s.bucket) return simple('garten')(s, c, x, y, events, k, t);
    s.bucket = false; // die Kanne ist leer
    blooms.set(k, t);
    answer(t, 'bluete', x, y, events);
    return true;
  },
  erdbau: (s, _c, x, y, events, _k, t) => {
    burrow(t, s.day ?? 0, x, y, events);
    return true;
  },
  pyramide: (s, c, x, y, events, _k, t) => {
    if (c.note !== DOOR_NOTE) return false; // die Pyramide selbst ist Kulisse
    if (doorStage(s.packs, s.age) === 'wach') {
      // einmal je Annäherung hell (`DOOR_QUIET`), danach still; ist das Paket der Pyramide da, geht es vorher hinein (#234 P5)
      const fresh = t - memo.doorAt >= DOOR_QUIET;
      memo.doorAt = t;
      if (!busy(t, 'tuer')) answer(t, 'tuer', x, y, events, fresh ? DOOR_AWAKE : 0);
      return true;
    }
    if (busy(t, 'tuer')) return true;
    const day = s.day ?? 0;
    const d = memo.door.day === day ? memo.door : { day, n: 0 };
    memo.door = { day, n: d.n + 1 };
    answer(t, 'tuer', x, y, events, d.n < DOOR_HUMS ? 1 : 0);
    return true;
  },
  // mit voller Kanne: Das Rad dreht sich eine Runde, es plätschert (leer schöpft der Kern)
  brunnen: (s, _c, x, y, events, k, t) => {
    if (busy(t, 'rad', k)) return true;
    s.packs = withSand(s.packs, { rad: { at: k, tick: t } });
    answer(t, 'rad', x, y, events);
    return true;
  },
  dattelpalme: simple('palme'), // gepflückt (volle pflückt der Kern): ein paar Blätter fallen
  kaktusfeige: simple('kaktus'),
  // mit leeren Händen (mit Futter bzw. voller Kanne füllt der Kern sie): ein paar Dattelkrümel hüpfen, Ringe im Becken
  oasentrog: simple('trog'),
  oasenbecken: simple('becken'),
};

/** Feste Orte beim Antippen bzw. Dagegenlaufen; true: erledigt (die Figur bleibt stehen, kein Anstoßen) */
function bumpSolid(s: Ruled, c: Cell, x: number, y: number, events: Events): boolean {
  const k = key(x, y);
  const own = c.deco && SOLID[c.deco];
  if (own) return own(s, c, x, y, events, k, s.tick);
  if (c.ground !== 'water' || c.deco) return false;
  return simple('wasser')(s, c, x, y, events, k, s.tick); // mit voller Kanne am Wasserloch: Ringe
}

/** Begehbare Orte beim Hineinlaufen: Halt, singende Düne, Gipfel, Düne (die Figur läuft weiter) */
function walkInto(s: Ruled, here: Cell, c: Cell, x: number, y: number, events: Events) {
  const t = s.tick;
  if (c.deco === 'dattelhalt') {
    if (!busy(t, 'halt', key(x, y))) answer(t, 'halt', x, y, events, c.note ?? 0);
    return;
  }
  if (c.deco) return;
  if (c.note === DUNE_NOTE.kamm) {
    if (busy(t, 'duene')) return;
    const hums = t >= memo.hum;
    if (hums)
      Object.assign(memo, { hum: t + HUM_GAP + (hash(t, x, y) % HUM_SPREAD), humAt: t, echo: ECHO_DUNE, echoAt: t });
    answer(t, 'duene', x, y, events, hums ? 1 : 0);
    return;
  }
  if (c.note === DUNE_NOTE.gipfel && here.note !== DUNE_NOTE.gipfel) {
    if (!busy(t, 'gipfel')) answer(t, 'gipfel', x, y, events);
    return;
  }
  if (c.h > here.h && !busy(t, 'puff', key(x, y))) answer(t, 'puff', x, y, events); // auf eine Düne gestiegen
}

/**
 * Die Figur läuft in einen Ort der Wüste oder tippt ihn an: Feste Orte antworten und sie bleibt stehen (true); auf
 * begehbare läuft sie weiter (false). Antwortet der Ort noch, geschieht nichts Neues
 */
export const orteBump: WorldRules['bump'] = (s, c, x, y, events, { here, walks }) => {
  if (c.region !== 'sand') return false;
  if (!walks) return bumpSolid(s, c, x, y, events);
  walkInto(s, here, c, x, y, events);
  return false;
};

const bauOf = (world: World) => cellsOf(world, 'sand', 'sand:erdbau', (c) => c.deco === 'erdbau');

/**
 * Nach jedem Schritt: Kommt die Figur nah an den Erdmännchenbau (vorher war sie weiter weg), ploppen die Köpfe hoch;
 * hat sie in der Wüste am Brunnen geschöpft oder Datteln bzw. Feigen gepflückt (Handgriffe des Kerns), meldet das den
 * Brunnen, die Palmen bzw. die Kakteen als gefunden (Bild und Ton macht der Kern)
 */
export const ORTE_RULES: HeraldRules = {
  step: (s, world, cmd, events) => {
    if (cmd !== 'move') return;
    const { x, y } = s.player;
    const bau = world.realm(x, y) === 'sand' ? bauOf(world)[0] : undefined;
    const near = !!bau && Math.max(Math.abs(bau[0] - x), Math.abs(bau[1] - y)) <= SAND.orte.near;
    if (near && !memo.near && bau) burrow(s.tick, s.day, bau[0], bau[1], events);
    memo.near = near;
    for (const e of [...events]) {
      if (e.type !== 'pick' && e.type !== 'fill') continue;
      const at = e as unknown as { x: number; y: number; fruit?: string };
      const c = world.cell(at.x, at.y);
      if (c.region !== 'sand') continue;
      const ort =
        e.type === 'fill' ? (c.deco === 'brunnen' ? 'schoepfen' : null) : at.fruit === 'feigen' ? 'feigen' : 'datteln';
      if (ort && (e.type === 'fill' || at.fruit)) events.push({ type: 'sandort', x: at.x, y: at.y, ort });
    }
  },
  meet: () => false,
};

/** Farbe der Zeichen der Orte auf der Karte, sobald gefunden (kein Gold) */
const MARK = {
  brunnen: '#b8a68a',
  datteln: '#8a5a2e',
  feigen: '#e39a8a',
  kruege: '#c99a62',
  duene: '#e2bc86',
  felsen: '#a8714a',
  burg: '#d8ae76',
  garten: '#74b0a0',
} as const;

/** Felder eines Dings der Wüste, vom Zeltbett aus gesucht (je Welt einmal) */
const things = (world: World, name: string, is: (c: Cell) => boolean): readonly Point[] =>
  cellsOf(world, 'sand', `sand:${name}`, is);

/**
 * Sehenswürdigkeiten der Orte (Entwurf: „Sehenswürdigkeiten rufen: je Ort sein eigener Klang“; Hinführen zu Brunnen,
 * Palmen und Kakteen wie zu den Beerenhecken der Wald-Welt): je bis zum ersten Ereignis (`SANDORT_SIGHT`). Der Ruf ist
 * der eigene Klang: Brunnen Plätschern, Krüge C4, Düne C3, Felsen Echo, Sandburg Klopfen, Kakteengarten E5; Palmen und
 * Kakteen der Oase still (den Ton spielt das Pflücken)
 */
export const ORTE_SIGHTS: readonly Sight[] = [
  {
    id: 'sand:brunnen',
    cells: (world) => things(world, 'brunnen', (c) => c.deco === 'brunnen').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'sandort', x, y, ort: 'rad' }),
    color: MARK.brunnen,
  },
  {
    id: 'sand:datteln',
    cells: (world) => things(world, 'palmen', (c) => c.deco === 'dattelpalme').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'sandort', x, y, ort: 'datteln' }),
    color: MARK.datteln,
  },
  {
    id: 'sand:feigen',
    cells: (world) => things(world, 'kakteen', (c) => c.deco === 'kaktusfeige').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'sandort', x, y, ort: 'feigen' }),
    color: MARK.feigen,
  },
  {
    id: 'sand:kruege',
    cells: (world) => things(world, 'kruege', (c) => c.deco === 'klangkrug' && c.note === 0),
    call: (_, [x, y]) => ({ type: 'sandort', x, y, ort: 'krug', n: 0 }),
    color: MARK.kruege,
  },
  {
    id: 'sand:duene',
    cells: (world) => things(world, 'kamm', (c) => !c.deco && c.note === DUNE_NOTE.kamm).slice(0, 1),
    call: (_, [x, y]) => ({ type: 'sandort', x, y, ort: 'duene', n: 1 }),
    color: MARK.duene,
  },
  {
    id: 'sand:felsen',
    cells: (world) => things(world, 'felsen', (c) => c.deco === 'sandfels').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'sandort', x, y, ort: 'echo', n: ECHO_DEFAULT }),
    color: MARK.felsen,
  },
  {
    id: 'sand:burg',
    cells: (world) => things(world, 'burg', (c) => c.deco === 'sandburg'),
    call: (_, [x, y]) => ({ type: 'sandort', x, y, ort: 'burg', n: 1 }),
    color: MARK.burg,
  },
  {
    id: 'sand:garten',
    cells: (world) => things(world, 'garten', (c) => c.deco === 'gartenkaktus').slice(0, 1),
    call: (_, [x, y]) => ({ type: 'sandort', x, y, ort: 'bluete' }),
    color: MARK.garten,
  },
];
