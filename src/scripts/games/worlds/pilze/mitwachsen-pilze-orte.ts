// Orte des Pilzwalds, die antworten (#298 PZ7, Plan docs/games/pilzwelt.md; Konzept „Pilzwelt öffnen“, Teil D: „Jeder
// Ort antwortet nur, wenn Jonas hingeht. Einmal, sanft, ohne Wiederholung im Leerlauf“) – rein, ohne DOM. Muster: die
// Orte der Wasserwelt (worlds/wasser/mitwachsen-wasser-orte.ts): dieselbe Form (Antwort je Ort mit Dauer, einmal je Mal,
// gemeinsames Buch mitwachsen-answer-book.ts), eigener Code, weil Pakete einander nicht importieren. Alles vom ersten
// Besuch an:
// - Hüpfhüte (begehbar, eine Stufe hoch): Betreten lässt den Hut federn, die Figur hüpft einmal klein, der nächste
//   Marienkäfer fliegt auf und landet wieder (Trick `loop`); weiches „boing“, je Hutgröße eine Tonhöhe.
// - Pustepilze (fest): Hineinlaufen oder Antippen, eine Sporenwolke steigt langsam auf wie Seifenblasen, der Pilz wird
//   kleiner und wächst über Minuten nach (`PILZE.orte.regrow`, nur Bild, nicht gespeichert); leises „pfff“.
// - Tanzkreis: Kommt die Figur an einem Glockenpilz vorbei (daneben, vorher nicht) oder läuft sie gegen ihn, nickt er
//   und klingt (C-Pentatonik, ein Ton je Pilz); betritt sie den Kreis, drehen sich die Hütchen in der Nähe einmal (`twirl`).
// - Tauteich: Schöpft die Figur am Ufer Wasser (Handgriff des Kerns), laufen Ringe über das Wasser, die nächste Kröte
//   blinzelt (`blink`); leises „plitsch“.
// - Krötenstein (begehbar, eine Stufe hoch): Hinaufsteigen, die Kröte daneben bläst die Backen auf (ihr Trick), die
//   Seerosen-Pilze davor öffnen sich; das „ung“ der Kröte.
// - Schnirkels Glitzerspur (nur Bild, seit PZ10 auf ihrer Strecke hinter ihrem Halt, `spurOf`): Wo die Füße sind,
//   funkelt sie kurz auf. Still.
// - Pilze sprießen wie auf der Lichtung: Mit jedem Tag stehen mehr kleine Pilze auf freiem Moos (`grown` in
//   mitwachsen-growth.ts, nur Bild, was gewachsen ist, bleibt). Still.
// Jeder Ort antwortet höchstens einmal in 2 s (`ANSWER_TICKS`, Konzept „Alle Töne“: „je Berührung, höchstens einmal in
// 2 s je Ort“), nie im Schlaf oder im Fahrzeug, nie von selbst. Glitzi führt zu Hüpfhüten, Pustepilzen, Tanzkreis,
// Tauteich und Krötenstein, bis sie gefunden sind (`ORTE_SIGHTS`, `PILZORT_SIGHT` in mitwachsen-pilzort-sight.ts). Bild und
// Ton: mitwachsen-pilze-orte-bild.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Der Pilzwald“, Orte)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Greet } from '../../../../data/games/mitwachsen-species';
import { PILZE } from '../../../../data/games/worlds/pilze/mitwachsen-pilze';
import { DIRS } from '../../../../lib/games/front';
import { answerBook, type Answer as BookAnswer } from '../../mitwachsen-answer-book';
import type { Cell } from '../../mitwachsen-cell';
import type { HeraldEvents, HeraldRules } from '../../mitwachsen-herald';
import type { PilzOrt, PilzortEvent, WorldRules } from '../../mitwachsen-pack-types';
import { cellsOf, type Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { aufstiegSpots, glitzerSpots } from './mitwachsen-pilze';
import { pilzField } from './mitwachsen-pilze-feld';
import { schnirkelRoute } from './mitwachsen-schnirkel';

const key = (x: number, y: number) => `${x},${y}`;
type Answers = { push(e: PilzortEvent): unknown };

/** So lange (Takte zu 0,1 s) antwortet ein Ort; so lange antwortet er nicht noch einmal (mindestens 2 s) */
export const ANSWER_TICKS: Readonly<Record<PilzOrt, number>> = {
  hut: 20,
  puste: 45,
  glocke: 20,
  teich: 24,
  stein: 70,
  spur: 20,
  // das Besondere (PZ13, mitwachsen-pilze-fest.ts) antwortet nicht über dieses Buch (jedes nur einmal bzw. mit Abstand)
  fleck: 20,
  oben: 20,
  kette: 20,
  bote: 20,
};
/** Diese Orte antworten als Ganzes (nicht je Feld) */
const WHOLE: ReadonlySet<PilzOrt> = new Set<PilzOrt>(['teich', 'stein']);

/**
 * Wo die Figur nach dem letzten Schritt stand: auf welchem Hüpfhut, an welchen Glockenpilzen, auf dem Stein, der Spur;
 * `bumped`: gegen welches Feld sie zuletzt lief, `from`: von wo (bleibt der Pfeil unten, antwortet es nicht noch einmal)
 */
const memo = { hut: '', bells: new Set<string>(), stein: false, spur: '', bumped: '', from: '' };
const fresh = () => ({ hut: '', bells: new Set<string>(), stein: false, spur: '', bumped: '', from: '' });
/** Wann ein Pustepilz zuletzt gepustet hat (Takt je Feld; nur Bild, nicht gespeichert) */
const puffed = new Map<string, number>();

const book = answerBook<PilzOrt>(ANSWER_TICKS, WHOLE, (tick) => {
  for (const [k, t] of puffed) if (t > tick) puffed.delete(k);
});
const busy = book.busy;

/** Vergessen, was geantwortet hat (für Tests und eine neue Welt) */
export function forgetOrte() {
  book.forget();
  puffed.clear();
  Object.assign(memo, fresh());
}

/** Ein Ort, der gerade antwortet: Feld, Art, Zahl des Ereignisses (`n`) und wie weit (0 … 1) */
export type Answer = BookAnswer<PilzOrt>;
/** Die Orte, die zur Zeit `tick` (plus `frac` eines Takts) gerade antworten */
export const answering = (tick: number, frac = 0): Answer[] => book.answering(tick, frac);

/**
 * Wie groß ein Pustepilz zur Zeit `tick` ist (1: ganz, nach dem Pusten `PUSTE_SMALL`, dann wächst er in
 * `PILZE.orte.regrow` Takten gleichmäßig nach)
 */
export const PUSTE_SMALL = 0.45;
export function pusteSize(x: number, y: number, tick: number): number {
  const t = puffed.get(key(x, y));
  if (t === undefined || tick < t) return 1;
  return Math.min(1, PUSTE_SMALL + ((1 - PUSTE_SMALL) * (tick - t)) / PILZE.orte.regrow);
}

/** Ein Ort antwortet: merken (Bild) und das Ereignis (Ton, Hinführen, Trick der Tiere) */
function answer(
  tick: number,
  ort: PilzOrt,
  x: number,
  y: number,
  events: Answers,
  n = 0,
  greets: readonly string[] = [],
  trick?: Greet,
) {
  book.tell(tick, ort, x, y, n);
  events.push({
    type: 'pilzort',
    x,
    y,
    ort,
    n,
    ...(greets.length && { greets }),
    ...(trick && greets.length && { trick }),
  });
}

/* ---------- Lage der Orte in Feldern der Welt ---------- */

export { pilzField };

/**
 * Schnirkels Glitzerspur in Feldern dieser Welt (#298 PZ10, „Zieht er dort eine andere Linie, folgt die Spur ihr“): die
 * Felder ihrer Strecke gleich hinter ihrem Halt am Vorplatz, so viele wie im Grundriss (`PILZE.orte.spur`); der Halt
 * selbst nicht (dort steht sie, wer hineinläuft, steigt ein). Wo ihr Gang auf den Vorplatz kommt, liegt je nach Seed
 * rechts, gerade oder links vom Hauptweg, darum nicht mehr fest im Grundriss. Ohne ihre Strecke (kein Pilztor, keine
 * Lichtung) die Felder des Grundrisses
 */
function spurOf(world: World, at: (u: number, v: number) => Point): Point[] {
  const r = schnirkelRoute(world);
  const n = PILZE.orte.spur.length;
  const own = r?.path.slice(1, 1 + n).filter((p) => world.realm(...p) === 'pilze');
  return own?.length === n ? own : PILZE.orte.spur.map((s) => at(...s));
}

/**
 * Die Orte, die nur Bild sind, in Feldern der Karte: die Seerosen-Pilze, Schnirkels Glitzerspur, der Krötenstein, die
 * Spur hinauf auf den Weltenpilz (#352 F3): Glitzerpilze vom Ringweg bis an die Rampe (`glitzer`, `glitzerSpots`) und
 * flache Glanzpunkte die Rampe hinauf (`aufstieg`, `aufstiegSpots`)
 */
export type Orte = {
  seerosen: readonly Point[];
  spur: readonly Point[];
  stein: Point;
  glitzer: readonly Point[];
  aufstieg: readonly Point[];
};
const known = new WeakMap<World, Orte | null>();
export function orteOf(world: World): Orte | undefined {
  if (known.has(world)) return known.get(world) ?? undefined;
  const at = pilzField(world);
  const out = at
    ? {
        seerosen: PILZE.orte.seerosen.map((s) => at(...s)),
        spur: spurOf(world, at),
        stein: at(...PILZE.orte.stein),
        glitzer: glitzerSpots().map((s) => at(...s)),
        aufstieg: aufstiegSpots().map((s) => at(...s)),
      }
    : null;
  known.set(world, out);
  return out ?? undefined;
}

const has = (cells: readonly Point[], x: number, y: number) => cells.some(([a, b]) => a === x && b === y);

/* ---------- Tiere, die antworten ---------- */

type Stepped = Parameters<HeraldRules['step']>[0];
const cheb = (a: { x: number; y: number }, x: number, y: number) => Math.max(Math.abs(a.x - x), Math.abs(a.y - y));

/** Die Tiere einer Art in der Nähe (`PILZE.orte.greet` Felder), das nächste zuerst; mit `all` alle, sonst eins */
function nearOf(s: Pick<Stepped, 'animals'>, species: string, x: number, y: number, all = false): string[] {
  const near = s.animals
    .filter((a) => a.species === species && cheb(a, x, y) <= PILZE.orte.greet)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
    .map((a) => a.id);
  return all ? near : near.slice(0, 1);
}

/* ---------- Antippen und Dagegenlaufen ---------- */

/**
 * Läuft die Figur zum ersten Mal gegen dieses Feld (true)? Bleibt der Pfeil unten, läuft sie immer wieder dagegen: Das
 * zählt nur einmal, sonst klänge die Glocke alle 2 s wie ein Takt (Regel: nichts im Takt). Neu zählt es erst, wenn sie
 * woanders steht oder in eine andere Richtung läuft (`ORTE_RULES.step` vergisst es dann)
 */
function firstBump(s: { player: { x: number; y: number } }, x: number, y: number): boolean {
  const [bumped, from] = [key(x, y), key(s.player.x, s.player.y)];
  const first = memo.bumped !== bumped || memo.from !== from;
  Object.assign(memo, { bumped, from });
  return first;
}

/**
 * Die Figur läuft gegen einen Pustepilz oder einen Glockenpilz (oder tippt ihn an): Er antwortet, sie bleibt stehen
 * (true, kein Anstoßen). Läuft sie mit gehaltenem Pfeil weiter dagegen, antwortet er nicht noch einmal (`firstBump`).
 * Alles andere antwortet beim Schritt (`ORTE_RULES`)
 */
export const orteBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (c.region !== 'pilze' || walks) return false;
  if (c.deco !== 'pustepilz' && c.deco !== 'glockenpilz') return false;
  const first = firstBump(s, x, y);
  if (c.deco === 'pustepilz') {
    if (first && !busy(s.tick, 'puste', key(x, y))) {
      puffed.set(key(x, y), s.tick);
      answer(s.tick, 'puste', x, y, events, c.note ?? 0);
    }
    return true;
  }
  if (first && !busy(s.tick, 'glocke', key(x, y))) answer(s.tick, 'glocke', x, y, events, c.note ?? 0);
  return true;
};

/* ---------- Nach jedem Schritt ---------- */

/** Ein Hüpfhut: Betreten (vorher stand die Figur woanders) lässt ihn federn, die Figur hüpft, der Marienkäfer fliegt auf */
function hutStep(s: Stepped, c: Cell, x: number, y: number, events: HeraldEvents) {
  const k = c.deco === 'huepfhut' ? key(x, y) : '';
  if (k && k !== memo.hut && !busy(s.tick, 'hut', k)) {
    answer(s.tick, 'hut', x, y, events, c.note ?? 0, nearOf(s, 'marienkaefer', x, y), 'loop');
    events.push({ type: 'hop' });
  }
  memo.hut = k;
}

/** Glockenpilze neben der Figur: jeder, an den sie neu herankommt, nickt und klingt; Hütchen drehen sich beim Hineingehen */
function bellStep(s: Stepped, world: World, x: number, y: number, events: HeraldEvents) {
  const now = new Set<string>();
  const fresh: Point[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (world.cell(x + dx, y + dy).deco !== 'glockenpilz') continue;
      const k = key(x + dx, y + dy);
      now.add(k);
      if (!memo.bells.has(k)) fresh.push([x + dx, y + dy]);
    }
  const entering = memo.bells.size === 0;
  fresh.forEach(([bx, by], i) => {
    if (busy(s.tick, 'glocke', key(bx, by))) return;
    const greets = entering && i === 0 ? nearOf(s, 'huetchen', x, y, true) : [];
    answer(s.tick, 'glocke', bx, by, events, world.cell(bx, by).note ?? 0, greets, 'twirl');
  });
  memo.bells = now;
}

/** Am Tauteich geschöpft (Handgriff des Kerns in diesem Schritt): Ringe, die Kröte blinzelt */
function teichStep(s: Stepped, world: World, events: HeraldEvents) {
  for (const e of [...events]) {
    if (e.type !== 'fill') continue;
    const { x, y } = e as unknown as { x: number; y: number };
    if (world.realm(x, y) !== 'pilze' || world.cell(x, y).ground !== 'water' || busy(s.tick, 'teich')) continue;
    answer(s.tick, 'teich', x, y, events, 0, nearOf(s, 'kroete', x, y), 'blink');
  }
}

/** Krötenstein und Glitzerspur: antworten, wenn die Figur darauf kommt (vorher stand sie woanders) */
function groundStep(s: Stepped, o: Orte, c: Cell, x: number, y: number, events: HeraldEvents) {
  const stein = c.deco === 'kroetenstein';
  if (stein && !memo.stein && !busy(s.tick, 'stein'))
    answer(s.tick, 'stein', x, y, events, 0, nearOf(s, 'kroete', x, y));
  memo.stein = stein;
  const spur = has(o.spur, x, y) ? key(x, y) : '';
  if (spur && spur !== memo.spur && !busy(s.tick, 'spur', spur)) answer(s.tick, 'spur', x, y, events);
  memo.spur = spur;
}

/**
 * Nach jedem Schritt im Pilzwald: Hüpfhüte, Glockenpilze, Tauteich, Krötenstein und Glitzerspur antworten, wenn die
 * Figur dorthin kommt. Nicht im Schlaf und nicht im Fahrzeug
 */
export const ORTE_RULES: HeraldRules = {
  step: (s, world, cmd, events) => {
    const { x, y } = s.player;
    const o = world.realm(x, y) === 'pilze' && !s.sleeping && !s.ride ? orteOf(world) : undefined;
    if (!o) return void Object.assign(memo, fresh());
    if (cmd !== 'move') return;
    // woanders oder in eine andere Richtung: Das nächste Dagegenlaufen zählt wieder (`firstBump`)
    const [dx, dy] = DIRS[s.player.dir];
    if (memo.from !== key(x, y) || memo.bumped !== key(x + dx, y + dy)) Object.assign(memo, { bumped: '', from: '' });
    const c = world.cell(x, y);
    hutStep(s, c, x, y, events);
    bellStep(s, world, x, y, events);
    teichStep(s, world, events);
    groundStep(s, o, c, x, y, events);
  },
  meet: () => false,
};

/* ---------- Hinführen ---------- */

/** Farbe der Zeichen der Orte auf der Karte, sobald gefunden (kein Gold) */
const MARK = {
  huepfhuete: '#d4434a',
  pustepilze: '#f7f4ee',
  tanzkreis: '#ec8a4c',
  tauteich: '#bfe3f2',
  kroetenstein: '#a3a0ad',
} as const;

/** Felder eines Dings des Pilzwalds, vom Pilzbett aus gesucht (je Welt einmal) */
const things = (world: World, name: string, is: (c: Cell) => boolean): readonly Point[] =>
  cellsOf(world, 'pilze', `pilze:${name}`, is);

/** Ein Ruf, der still ist: das Ereignis des Orts ohne Bild (Glitzi führt, ohne dass es klingt) */
const quiet =
  (ort: PilzOrt) =>
  (_: World, [x, y]: Point): PilzortEvent => ({ type: 'pilzort', x, y, ort, n: -1 });

/** Das Ufer des Tauteichs vor dem Krötenstein (dort schöpft man): Felder neben Wasser */
const shoreOf = (world: World): readonly Point[] => {
  const o = orteOf(world);
  if (!o) return [];
  return things(world, 'ufer', (c) => c.region === 'pilze' && c.ground === 'moss' && !c.solid && !c.deco)
    .filter(([x, y]) =>
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([dx, dy]) => world.cell(x + dx!, y + dy!).ground === 'water'),
    )
    .sort((a, b) => Math.hypot(a[0] - o.stein[0], a[1] - o.stein[1]) - Math.hypot(b[0] - o.stein[0], b[1] - o.stein[1]))
    .slice(0, 1);
};

/**
 * Sehenswürdigkeiten der Orte (wie in der Wasserwelt): je bis zum ersten Ereignis (`PILZORT_SIGHT`). Gerufen wird still
 * (`n` −1: kein Ton, kein Bild); Schnirkels Glitzerspur ruft nicht
 */
export const ORTE_SIGHTS: readonly Sight[] = [
  {
    id: 'pilze:huepfhuete',
    cells: (world) => things(world, 'huete', (c) => c.deco === 'huepfhut').slice(0, 1),
    call: quiet('hut'),
    color: MARK.huepfhuete,
  },
  {
    id: 'pilze:pustepilze',
    cells: (world) => things(world, 'puste', (c) => c.deco === 'pustepilz').slice(0, 1),
    call: quiet('puste'),
    color: MARK.pustepilze,
  },
  {
    id: 'pilze:tanzkreis',
    cells: (world) => things(world, 'glocken', (c) => c.deco === 'glockenpilz').slice(0, 1),
    call: quiet('glocke'),
    color: MARK.tanzkreis,
  },
  { id: 'pilze:tauteich', cells: shoreOf, call: quiet('teich'), color: MARK.tauteich },
  {
    id: 'pilze:kroetenstein',
    cells: (world) => things(world, 'stein', (c) => c.deco === 'kroetenstein'),
    call: quiet('stein'),
    color: MARK.kroetenstein,
  },
];
