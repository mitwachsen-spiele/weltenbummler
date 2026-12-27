// Orte der Wasserwelt, die antworten (#235 W6, Plan docs/games/wasserwelt.md; Konzept Teil B „Orte, die antworten“:
// „Kein stummer Platz: Jeder Ort tut etwas, wenn Jonas hinkommt. Viele antworten nur mit Bewegung, damit die Welt ruhig
// klingt“) – rein, ohne DOM. Muster: die Orte der Wüste (worlds/sand/mitwachsen-sand-orte.ts). Alles vom ersten Besuch
// an, durch Hineinlaufen, Herankommen oder Antippen (das Antippen läuft hin und hinein):
// - Leuchtturm (fest): Antippen oder Dagegenlaufen, oben dreht sich das Licht einmal langsam, und die Möwe landet auf
//   dem Geländer. Abends leuchtet er von selbst, warmweiß (nur Bild). Still.
// - Wasserfall: Kommt das Kind in seine Nähe (`WASSER.orte.fall.near` Felder, vorher weiter weg), rauscht er einmal leise
//   (ohne Ton und Takt), höchstens einmal je `RAUSCH_GAP` Takte (30 s, dazu eine Streuung aus Takt und Feld), sonst
//   still (dann kein Ereignis). Hinter seinem Vorhang
//   (die Nische an der Klippe) teilt sich der Vorhang um die Figur, dahinter wird es heller und still (`vorhang`).
// - Fischschwarm: Kommt das Kind ans Ende des langen Stegs, springen Fische in einem kleinen Bogen über die Planken und
//   platschen zurück (still; einmal je Ankunft).
// - Gezeitenbecken (flaches Wasser): Hineinlaufen, Spritzringe um die Füße (wie im Planschbecken), ein paar Blasen; der
//   Seestern in der Nähe dreht einen Arm, die Krabbe winkt (ihr Trick, `greets`, ohne Ton: nur die Tiertöne beim Treffen).
// - Schilf: Hineinlaufen, das Schilf wiegt sich wie eine Welle von der Figur aus, in der Lagune taucht ein Ohr des
//   Zwergflusspferds auf (still). Antwortet als Ganzes.
// - Flaschenpost: Nach `WASSER.orte.nights` Nächten (gezählt ab dem ersten Schritt in der Wasserwelt bzw. ab der letzten
//   Karte) liegt morgens eine Flasche am Strand. Läuft das Kind hinein, zeigt sie eine Postkarte mit einem Tier aus einer
//   anderen Welt (`n`: die wievielte; gespeichert in `packs.wasser.post`), danach zählen die Nächte neu. Still.
// Solange ein Ort antwortet, antwortet er nicht noch einmal (kein Dauerfeuer). Gespeichert wird nur die Flaschenpost;
// alles andere ist Bild. Glitzi führt zu Leuchtturm, Wasserfall (hinter den Vorhang), Fischschwarm, Gezeitenbecken,
// Schilf, zur liegenden Flaschenpost und zu Kokospalmen und Seegras (`ORTE_SIGHTS`), bis sie gefunden sind
// (`WASSERORT_SIGHT` in mitwachsen-wasserort-sight.ts). Bild und Ton: mitwachsen-wasser-orte-look.ts und
// mitwachsen-wasser-orte-bild.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Orte)

import type { Point } from '../../../../data/games/mitwachsen';
import { WASSER, inBlock, type Spot } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import { hash } from '../../../../lib/games/rng';
import type { Cell } from '../../mitwachsen-cell';
import type { HeraldEvents, HeraldRules } from '../../mitwachsen-herald';
import type { WasserOrt, WasserortEvent, WorldRules } from '../../mitwachsen-pack-types';
import { cellsOf, type Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { LAGOON, POOL, blockCells } from './mitwachsen-wasser-orte-place';
import { wasserField } from './mitwachsen-wasser-schwimmer';

const key = (x: number, y: number) => `${x},${y}`;
type Answers = { push(e: WasserortEvent): unknown };
/** Orte, die im Bild antworten (nicht die, die nur gefunden melden) */
export type Ort = Exclude<WasserOrt, 'kokos' | 'seegras'>;

/** So lange (Takte zu 0,1 s) antwortet ein Ort; so lange antwortet er nicht noch einmal */
export const ANSWER_TICKS: Readonly<Record<Ort, number>> = {
  leuchtturm: 60,
  rauschen: 30,
  vorhang: 40,
  fische: 30,
  becken: 20,
  schilf: 40,
  post: 90,
};
/** Diese Orte antworten als Ganzes (nicht je Feld) */
const WHOLE: ReadonlySet<Ort> = new Set<Ort>(['leuchtturm', 'rauschen', 'vorhang', 'fische', 'schilf', 'post']);

/** Der Wasserfall rauscht höchstens einmal je `RAUSCH_GAP` Takte (30 s), dazu bis `RAUSCH_SPREAD` Takte Streuung */
export const RAUSCH_GAP = 300;
export const RAUSCH_SPREAD = 100;
/** So weit (Felder, Schachbrett) dürfen Seestern und Krabbe vom Becken sein, um ihren Trick zu zeigen */
export const GREET_NEAR = 6;

/** Welcher Ort zuletzt wann geantwortet hat, je Feld "x,y", und die Zahl seines Ereignisses (nur Bild) */
const told = new Map<string, { what: Ort; tick: number }>();
const ns = new Map<string, number>();
/** Wo die Figur nach dem letzten Schritt stand (am Wasserfall, in der Nische, am Stegende, im Becken, im Schilf) */
const memo = {
  near: false,
  behind: false,
  end: false,
  pool: false,
  reed: false,
  rausch: 0, // Takt, ab dem der Wasserfall wieder rauschen darf
  rauschAt: -1,
};

/** Vergessen, was geantwortet hat (für Tests und eine neue Welt) */
export function forgetOrte() {
  told.clear();
  ns.clear();
  Object.assign(memo, { near: false, behind: false, end: false, pool: false, reed: false, rausch: 0, rauschAt: -1 });
}

/** Einträge aus einem früheren Spiel vergessen (eine neue Welt beginnt wieder bei Takt 0) */
function forgetLater(tick: number) {
  for (const [k, a] of told) if (a.tick > tick) told.delete(k);
  if (memo.rauschAt > tick) Object.assign(memo, { rausch: 0, rauschAt: -1 });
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

/** Ein Ort antwortet: merken (Bild) und das Ereignis (Ton, Hinführen, Trick der Tiere) */
function answer(tick: number, what: Ort, x: number, y: number, events: Answers, n = 0, greets?: readonly string[]) {
  const k = key(x, y);
  if (WHOLE.has(what)) for (const [at, a] of told) if (a.what === what) told.delete(at);
  told.set(k, { what, tick });
  ns.set(k, n);
  events.push({ type: 'wasserort', x, y, ort: what, n, ...(greets?.length && { greets }) });
}

/* ---------- Lage der Orte in Feldern der Welt ---------- */

/**
 * Die Orte einer gebauten Wasserwelt in Feldern der Karte (je Welt einmal): Nische hinter dem Vorhang und die Felder, an
 * deren Kante zum See der Vorhang fällt (`curtain`, samt Wasser daneben), Richtung nach draußen (`out`), Mitte des
 * Wasserfalls (`fall`, auch zwischen Feldern), Ende des langen Stegs, Platz der Flaschenpost, Mitte des Leuchtturms,
 * Felder der Lagune; dazu `lin`: eine Lage [quer, nach Norden] auch zwischen Feldern in Felder der Karte (ganze Zahlen
 * sind Felder wie bei `wasserField`)
 */
export type Orte = {
  niche: readonly Point[];
  curtain: readonly Point[];
  out: Point;
  fall: readonly [number, number];
  end: readonly Point[];
  post: Point;
  tower: Point;
  lagoon: readonly Point[];
  lin: (u: number, v: number) => readonly [number, number];
};
const known = new WeakMap<World, Orte | null>();
export function orteOf(world: World): Orte | undefined {
  if (known.has(world)) return known.get(world) ?? undefined;
  const at = wasserField(world);
  let out: Orte | null = null;
  if (at) {
    const [o, ex, ey] = [at(0, 0), at(1, 0), at(0, 1)];
    const lin = (u: number, v: number) =>
      [o[0] + (ex[0] - o[0]) * u + (ey[0] - o[0]) * v, o[1] + (ex[1] - o[1]) * u + (ey[1] - o[1]) * v] as const;
    const { fall, end, post, lagoon } = WASSER.orte;
    const row = fall.niche[0]![1];
    const curtain: Point[] = [];
    for (let u = fall.curtain.u0; u <= fall.curtain.u1; u++) curtain.push(at(u, row));
    const [n0, n1] = [at(...fall.niche[0]!), at(fall.niche[0]![0] + fall.out[0], row + fall.out[1])];
    const t = WASSER.tower;
    out = {
      niche: fall.niche.map((s) => at(...s)),
      curtain,
      out: [n1[0] - n0[0], n1[1] - n0[1]],
      fall: lin(...fall.at),
      end: blockCells(end).map((s) => at(...s)),
      post: at(...post),
      tower: at((t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2),
      lagoon: blockCells(lagoon).map((s) => at(...s)),
      lin,
    };
  }
  known.set(world, out);
  return out ?? undefined;
}

const has = (cells: readonly Point[], x: number, y: number) => cells.some(([a, b]) => a === x && b === y);

/* ---------- Flaschenpost (gespeichert) ---------- */

/** Die Flaschenpost im Spielstand (`packs.wasser.post`): ab welchem Tag die Nächte zählen, wie viele Karten gelesen */
export type Post = { from: number; n: number };

/** Die Flaschenpost aus dem Spielstand; ohne oder kaputt: undefined (dann zählt noch nichts) */
export function postOf(packs: Readonly<Record<string, unknown>>): Post | undefined {
  const w = packs.wasser;
  const p = typeof w === 'object' && w !== null ? (w as Record<string, unknown>).post : undefined;
  if (typeof p !== 'object' || p === null) return undefined;
  const { from, n } = p as Record<string, unknown>;
  return typeof from === 'number' && Number.isFinite(from) && typeof n === 'number' && Number.isFinite(n)
    ? { from: Math.floor(from), n: Math.max(0, Math.floor(n)) }
    : undefined;
}

/** Liegt die Flaschenpost am Tag `day` am Strand? Sobald seit `from` so viele Nächte (`WASSER.orte.nights`) vergangen sind */
export const postLies = (packs: Readonly<Record<string, unknown>>, day: number): boolean => {
  const p = postOf(packs);
  return !!p && day - p.from >= WASSER.orte.nights;
};

/** Neuer Zustand der Pakete mit einem Eintrag der Wasserwelt; alle anderen bleiben */
const withWasser = (packs: Record<string, unknown>, add: Record<string, unknown>): Record<string, unknown> => ({
  ...packs,
  wasser: { ...(typeof packs.wasser === 'object' && packs.wasser !== null ? packs.wasser : {}), ...add },
});

/* ---------- Antippen und Dagegenlaufen ---------- */

/**
 * Die Figur läuft gegen den Leuchtturm oder tippt ihn an: Das Licht dreht sich einmal, die Möwe landet; sie bleibt
 * stehen (true, kein Anstoßen). Alles andere antwortet beim Schritt (`ORTE_RULES`)
 */
export const orteBump: WorldRules['bump'] = (s, c, x, y, events, { walks }) => {
  if (c.region !== 'wasser' || c.deco !== 'leuchtturm' || walks) return false;
  if (!busy(s.tick, 'leuchtturm')) answer(s.tick, 'leuchtturm', x, y, events);
  return true;
};

/* ---------- Nach jedem Schritt ---------- */

type Stepped = Parameters<HeraldRules['step']>[0];

/** Die Tiere, die am Gezeitenbecken ihren Trick zeigen: je der nächste Seestern und die nächste Krabbe in der Nähe */
function greetersAt(s: Stepped, x: number, y: number): string[] {
  const out: string[] = [];
  for (const species of ['seestern', 'krabbe'] as const) {
    const near = s.animals
      .filter((a) => a.species === species && Math.max(Math.abs(a.x - x), Math.abs(a.y - y)) <= GREET_NEAR)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
    if (near) out.push(near.id);
  }
  return out;
}

/** Der Wasserfall: rauscht beim Herankommen, wenn er darf; hinter dem Vorhang hell und still */
function fallStep(s: Stepped, o: Orte, x: number, y: number, events: HeraldEvents) {
  const t = s.tick;
  const near = Math.hypot(x - o.fall[0], y - o.fall[1]) <= WASSER.orte.fall.near;
  if (near && !memo.near && t >= memo.rausch) {
    Object.assign(memo, { rausch: t + RAUSCH_GAP + (hash(t, x, y) % RAUSCH_SPREAD), rauschAt: t });
    answer(t, 'rauschen', x, y, events, 1);
  }
  memo.near = near;
  const behind = has(o.niche, x, y);
  if (behind && !memo.behind && !busy(t, 'vorhang')) answer(t, 'vorhang', x, y, events);
  memo.behind = behind;
}

/**
 * Nach jedem Schritt in der Wasserwelt: Wasserfall, Ende des langen Stegs, Gezeitenbecken, Schilf und Flaschenpost
 * antworten, wenn die Figur dorthin kommt (vorher war sie woanders); hat sie gepflückt (Handgriff des Kerns), meldet das
 * Kokospalmen bzw. Seegras als gefunden. Beim ersten Schritt in der Wasserwelt beginnen die Nächte der Flaschenpost zu
 * zählen. Nicht im Schlaf und nicht im Fahrzeug
 */
export const ORTE_RULES: HeraldRules = {
  step: (s, world, cmd, events) => {
    const { x, y } = s.player;
    const o = world.realm(x, y) === 'wasser' && !s.sleeping && !s.ride ? orteOf(world) : undefined;
    if (!o) return void Object.assign(memo, { near: false, behind: false, end: false, pool: false, reed: false });
    if (!postOf(s.packs)) s.packs = withWasser(s.packs, { post: { from: s.day, n: 0 } });
    if (cmd !== 'move') return;
    fallStep(s, o, x, y, events);
    shoreStep(s, world, o, x, y, events);
    postStep(s, o, x, y, events);
    pickStep(world, events);
  },
  meet: () => false,
};

/** Stegende, Gezeitenbecken und Schilf: antworten, wenn die Figur hineinkommt (vorher war sie woanders) */
function shoreStep(s: Stepped, world: World, o: Orte, x: number, y: number, events: HeraldEvents) {
  const t = s.tick;
  const end = has(o.end, x, y);
  if (end && !memo.end && !busy(t, 'fische')) answer(t, 'fische', x, y, events);
  const c = world.cell(x, y);
  const pool = c.deco === 'flachwasser' && c.note === POOL;
  if (pool && !memo.pool && !busy(t, 'becken', key(x, y))) answer(t, 'becken', x, y, events, 0, greetersAt(s, x, y));
  const reed = c.deco === 'reed';
  if (reed && !memo.reed && !busy(t, 'schilf')) answer(t, 'schilf', x, y, events);
  Object.assign(memo, { end, pool, reed });
}

/** Die Flaschenpost: Liegt sie und läuft die Figur hinein, zeigt sie die nächste Karte; dann zählen die Nächte neu */
function postStep(s: Stepped, o: Orte, x: number, y: number, events: HeraldEvents) {
  const post = postOf(s.packs);
  if (!post || x !== o.post[0] || y !== o.post[1] || !postLies(s.packs, s.day)) return;
  s.packs = withWasser(s.packs, { post: { from: s.day, n: post.n + 1 } });
  answer(s.tick, 'post', x, y, events, post.n);
}

/** Gepflückt (Handgriff des Kerns) an Kokospalme oder Seegras der Wasserwelt: gefunden */
function pickStep(world: World, events: HeraldEvents) {
  for (const e of [...events]) {
    if (e.type !== 'pick') continue;
    const at = e as unknown as { x: number; y: number; fruit?: string };
    if (world.realm(at.x, at.y) === 'wasser' && (at.fruit === 'kokos' || at.fruit === 'seegras'))
      events.push({ type: 'wasserort', x: at.x, y: at.y, ort: at.fruit });
  }
}

/* ---------- Hinführen ---------- */

/** Farbe der Zeichen der Orte auf der Karte, sobald gefunden (kein Gold) */
const MARK = {
  leuchtturm: '#f2efe8',
  wasserfall: '#9fd8e4',
  fische: '#8fb4c8',
  becken: '#a9e9ea',
  schilf: '#88b25c',
  post: '#bfe3d6',
  kokos: '#8c7258',
  seegras: '#4f9a4a',
} as const;

/** Felder eines Dings der Wasserwelt, vom Pfahlhaus aus gesucht (je Welt einmal) */
const things = (world: World, name: string, is: (c: Cell) => boolean): readonly Point[] =>
  cellsOf(world, 'wasser', `wasser:${name}`, is);

/** Ein Ruf, der still ist: das Ereignis des Orts ohne Bild (Glitzi führt, ohne dass es klingt) */
const quiet =
  (ort: WasserOrt) =>
  (_: World, [x, y]: Point) => ({ type: 'wasserort' as const, x, y, ort, n: 0 });

/**
 * Sehenswürdigkeiten der Orte (Konzept: „Kein stummer Platz“; Hinführen zu Palmen und Seegras wie zur Oase der Wüste):
 * je bis zum ersten Ereignis (`WASSERORT_SIGHT`). Gerufen wird leise: am Wasserfall sein Rauschen, sonst still (die
 * Liste der Töne der Wasserwelt hat für diese Orte keinen Ton). Die Flaschenpost lockt nur, solange sie am Strand liegt
 */
export const ORTE_SIGHTS: readonly Sight[] = [
  {
    id: 'wasser:leuchtturm',
    cells: (world) => things(world, 'turm', (c) => c.deco === 'leuchtturm'),
    call: quiet('leuchtturm'),
    color: MARK.leuchtturm,
  },
  {
    id: 'wasser:wasserfall',
    cells: (world) => orteOf(world)?.niche ?? [],
    call: (_, [x, y]) => ({ type: 'wasserort', x, y, ort: 'rauschen', n: 1 }),
    color: MARK.wasserfall,
  },
  {
    id: 'wasser:fische',
    cells: (world) => orteOf(world)?.end ?? [],
    call: quiet('fische'),
    color: MARK.fische,
  },
  {
    id: 'wasser:becken',
    cells: (world) => things(world, 'becken', (c) => c.deco === 'flachwasser' && c.note === POOL),
    call: quiet('becken'),
    color: MARK.becken,
  },
  {
    id: 'wasser:schilf',
    cells: (world) => things(world, 'schilf', (c) => c.deco === 'reed').slice(0, 4),
    call: quiet('schilf'),
    color: MARK.schilf,
  },
  {
    id: 'wasser:post',
    cells: (world, s) => {
      const o = orteOf(world);
      return o && postLies(s.packs, s.day) ? [o.post] : [];
    },
    call: quiet('post'),
    color: MARK.post,
  },
  {
    id: 'wasser:kokos',
    cells: (world) => things(world, 'palmen', (c) => c.deco === 'kokospalme').slice(0, 1),
    call: quiet('kokos'),
    color: MARK.kokos,
  },
  {
    id: 'wasser:seegras',
    cells: (world) => things(world, 'seegras', (c) => c.deco === 'seegras').slice(0, 1),
    call: quiet('seegras'),
    color: MARK.seegras,
  },
];

/** Die Lagune im Schilf (Felder), in ihrer Mitte taucht das Ohr auf; leer ohne Wasserwelt */
export const lagoonOf = (world: World): readonly Point[] =>
  (orteOf(world)?.lagoon ?? []).filter(([x, y]) => {
    const c = world.cell(x, y);
    return c.deco === 'flachwasser' && c.note === LAGOON;
  });

/** Liegt die Lage [quer, nach Norden] im Kreis des Schilfs? (für Tests und Bild) */
export const inReeds = ([u, v]: Spot) =>
  Math.hypot(u - WASSER.orte.reeds.at[0], v - WASSER.orte.reeds.at[1]) < WASSER.orte.reeds.r &&
  !inBlock(WASSER.orte.lagoon, u, v);
