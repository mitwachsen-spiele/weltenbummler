// Garten oben von innen – die Geschichte (#255 X1, Schritt d „Zone 4 mit der Geschichte“; Hub-Seite „Der Garten oben“,
// Die Geschichte: „Der Lichtschacht ist zugewachsen, darum schläft die große Sonnenblume. Auf jeder Moosstufe schlafen
// Knospis. Jonas gießt sie, jede offene Blüte macht den Schacht ein Stück heller. Im Glashaus dreht er die Lichtfänger,
// jeder schickt einen Strahl weiter hinauf. Sind alle Knospis wach und alle Strahlen oben, öffnet sich die Sonnenblume,
// und Blütenblätter segeln den Schacht hinunter. … Am nächsten Tag schlafen die Knospis wieder und lassen sich wieder
// gießen.“). Rein, ohne DOM; Bild und Ton in mitwachsen-garten-geschichte-look.ts und -wesen-look.ts.
// - Wasser holen „wie überall im Spiel“: Mit leeren Händen in die Tropfquelle (A) oder in den Tropfi-Teich (C) laufen,
//   die Figur schöpft eine Kanne voll (Ereignis `fill` des Kerns, Kanne aus Stein wie in der Grotte); ein Tropfi in der
//   Nähe hüpft dabei einmal in die Höhe (Hub-Seite: „Sie hüpfen einmal in die Höhe, wenn Jonas Wasser holt“).
// - Gießen: Mit voller Kanne in einen Erdhügel laufen, dessen Knospi heute noch schläft: Das Wasser kommt hinein
//   (Ereignis `pour`), der Spross wächst in drei sichtbaren Stufen in 2 s (`GROW`), dann gähnt die Knospi und geht auf
//   (Ereignis `innenwesen` 'bluete'); ihre Blume kommt gepresst ins Album (die Leiste unten, `album`, für immer). Am
//   nächsten Spieltag (`State.day`) schläft sie wieder und lässt sich wieder gießen; das Album bleibt.
// - Lichtfänger: Hineinlaufen, er dreht sich ein Viertel (`TURN`) und schickt einen Sonnenstrahl hinauf (Ereignis
//   'lichtfaenger'); er bleibt gedreht. Ein Tippen, kein Rätsel (das Rätsel mit dem Strahl gehört der Pyramide). Danach
//   glänzt er nur noch leise, einmal je Annäherung ('lichtglanz').
// - Sonnenblume: Sind alle zehn Blumen im Album und alle drei Strahlen oben, geht sie auf, sobald Jonas im Garten ist
//   (Ereignis 'sonnenblume-auf', `OPEN`), Blütenblätter segeln den Schacht hinunter, und draußen am Höhlenbett liegt für
//   immer ein warmweißer Lichtfleck (das Andenken, neutral `markKeepsake`, Hub-Seite: „Ruhiges Ende: Andenken: ein
//   warmweißer Lichtfleck am Höhlenbett, für immer“). Wie viel schon geschafft ist, sieht man am Licht im Garten: Jede
//   offene Blüte und jeder Strahl macht den Lichtfleck unter dem Schacht größer (`shaftLight`).
// - Geheimweg (D): Toks Korb-Aufzug am Rand des Gartens. Jonas steigt ein, der Korb sinkt langsam, und er steht wieder
//   am Höhlenbett (neutral `insideSink`, langes Abblenden). Daneben derselbe Wegweiser wie auf der Lichtung, mit dem Bett.
// Nichts davon ist nötig, nichts eilt, nichts geht verloren, nichts kommt auf Jonas zu. Gespeichert in
// `packs.garten.geschichte`; die Takte darin stammen aus `State.tick`, der nach jedem Laden bei 0 beginnt. Darum räumt
// jeder Takt auf (`gartenSettle`, wie die Geheimwände der Pyramide): Was fertig ist oder aus einem früheren Laden stammt,
// steht danach als `DONE` da, sonst holte der neue Takt den alten Wert ein, und der Spross wüchse, der Lichtfänger
// drehte sich oder die Sonnenblume ginge noch einmal von selbst auf.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Garten oben: Zone 4 und die Geschichte (#255 X1d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { dirOf } from '../../mitwachsen-inside-look';
import { settledTick } from '../../mitwachsen-inside-geheim';
import { insideSink } from '../../mitwachsen-inside-rules';
import { beingSays, beingsOf, cellsNow } from '../../mitwachsen-inside-wesen';
import { planCells, placeMap } from '../../mitwachsen-inside-zonen';
import type { MoveCmd } from '../../mitwachsen-rider';
import { markKeepsake } from '../../mitwachsen-stage-door';
import type { GameEvent, InsideRules, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { GARTEN, GARTEN_KORB, GARTEN_PLACE, WALK } from './mitwachsen-garten';
import { GARTEN_WESEN, gartenWesenOf } from './mitwachsen-garten-wesen';

/** Takte (100 ms): Der Spross wächst in drei Stufen in 2 s, ein Lichtfänger dreht sich in 1 s, die Sonnenblume geht in 4 s auf */
export const GROW = 20;
export const TURN = 10;
export const OPEN = 40;
/**
 * Der Takt, der im Spielstand „längst fertig“ heißt (gegossen und gewachsen, gedreht, offen): weit vor jedem Takt eines
 * Ladens, so gilt er immer als fertig, und kein Takt trifft je wieder genau das Ende des Wachsens
 */
export const DONE = -1_000_000;
/** In so vielen sichtbaren Stufen wächst der Spross (Hub-Seite: „in drei sichtbaren Stufen, in etwa 2 Sekunden“) */
export const GROW_STEPS = 3;

/**
 * Der Stand der Geschichte (`packs.garten.geschichte`): die heute gegossenen Knospis (`gegossen`: Kennung → Takt des
 * Gießens, gilt nur am Spieltag `tag`), die Blumen im Album (`album`, für immer), die gedrehten Lichtfänger (`strahlen`:
 * Kennung → Takt), seit wann die Sonnenblume offen ist (`offen`), und von welchem Feld ein Lichtfänger zuletzt
 * geantwortet hat (`still`: Solange die Figur dort weiter hineindrückt, bleibt er still)
 */
export type GartenGeschichte = {
  readonly tag?: number;
  readonly gegossen: Readonly<Record<string, number>>;
  readonly album: readonly string[];
  readonly strahlen: Readonly<Record<string, number>>;
  readonly offen?: number;
  readonly still?: string;
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const ticks = (v: unknown): Record<string, number> =>
  isRecord(v)
    ? Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => typeof e[1] === 'number'))
    : {};

/**
 * Der Stand aus dem Spielstand (fehlt oder kaputt: nichts geschafft). Mit `day` (dem Spieltag jetzt) gelten die
 * gegossenen Knospis eines anderen Tags nicht mehr: Sie schlafen wieder
 */
export function geschichteOf(packs: Readonly<Record<string, unknown>>, day?: number): GartenGeschichte {
  const own = packs.garten;
  const v = isRecord(own) ? own.geschichte : undefined;
  if (!isRecord(v)) return { gegossen: {}, album: [], strahlen: {} };
  const tag = typeof v.tag === 'number' ? v.tag : undefined;
  const today = day === undefined || tag === day;
  return {
    ...(tag !== undefined && { tag }),
    gegossen: today ? ticks(v.gegossen) : {},
    album: Array.isArray(v.album) ? [...new Set(v.album.filter((x): x is string => typeof x === 'string'))] : [],
    strahlen: ticks(v.strahlen),
    ...(typeof v.offen === 'number' && { offen: v.offen }),
    ...(typeof v.still === 'string' && { still: v.still }),
  };
}

/** Den Stand ersetzen (der übrige Spielstand des Pakets bleibt) */
function written(s: State, next: GartenGeschichte) {
  const own = s.packs.garten;
  s.packs = { ...s.packs, garten: { ...(isRecord(own) ? own : {}), geschichte: next } };
}

/**
 * Wie weit etwas ist, das zum Takt `at` begann (0 … 1); `DONE` oder ein Takt aus einem früheren Laden (später als jetzt,
 * noch nicht aufgeräumt): fertig
 */
export const progressOf = (at: number | undefined, tick: number, span: number): number =>
  at === undefined ? 0 : at === DONE || at > tick ? 1 : Math.max(0, Math.min(1, (tick - at) / span));

/** Alle Takte eines Eintrags aufgeräumt (`settledTick`); derselbe Eintrag, wenn sich nichts ändert */
function settledAll(
  rec: Readonly<Record<string, number>>,
  tick: number,
  span: number,
): Readonly<Record<string, number>> {
  const stale = Object.entries(rec).filter(([, at]) => settledTick(at, tick, span, DONE) !== at);
  return stale.length ? { ...rec, ...Object.fromEntries(stale.map(([id]) => [id, DONE])) } : rec;
}

/**
 * Je Takt, vor allem anderen: Was fertig ist oder aus einem früheren Laden stammt, auf `DONE` setzen (gegossen, Strahlen,
 * offen), wie `settle` der Geheimwände. Ein Spross gilt erst nach dem Takt seines Aufgehens als fertig (`GROW + 1`),
 * damit `gartenTick` das Aufgehen noch sieht. Ändert nichts, wenn alles schon so steht
 */
export function gartenSettle(s: State) {
  const own = s.packs.garten;
  if (!isRecord(own) || !isRecord(own.geschichte)) return;
  const st = geschichteOf(s.packs, s.day);
  const gegossen = settledAll(st.gegossen, s.tick, GROW + 1);
  const strahlen = settledAll(st.strahlen, s.tick, TURN);
  const offen = st.offen === undefined ? undefined : settledTick(st.offen, s.tick, OPEN, DONE);
  if (gegossen === st.gegossen && strahlen === st.strahlen && offen === st.offen) return;
  written(s, { ...st, gegossen, strahlen, ...(offen !== undefined && { offen }) });
}

/** Wo die Geschichte auf der Karte spielt */
export type GartenStory = {
  /** die Lichtfänger (`L` im Saal), Kennung und Feld */
  readonly licht: readonly { readonly id: string; readonly at: Point }[];
  /** Wasser: die Tropfquelle `Q` und der Teich `~` */
  readonly water: ReadonlySet<string>;
  readonly quelle: ReadonlySet<string>;
  /** die Erdhügel mit ihrer Knospi: Feld → Kennung */
  readonly hills: ReadonlyMap<string, string>;
  /** Toks Korb-Aufzug: die Felder `K`, die Felder davor und die Richtung hinein */
  readonly korb: { readonly cells: readonly Point[]; readonly from: readonly Point[]; readonly into: Dir } | null;
  /** alle Felder der Zone 4 (der Garten im Lichtschacht) */
  readonly garten: ReadonlySet<string>;
  /** die Mitte des Gartens (Raum 9), unter dem Lichtschacht */
  readonly mitte: Point | null;
};

const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const MEMO = new WeakMap<World, GartenStory>();
const NONE: GartenStory = {
  licht: [],
  water: new Set(),
  quelle: new Set(),
  hills: new Map(),
  korb: null,
  garten: new Set(),
  mitte: null,
};

/** Die Orte der Geschichte im gebauten Garten (ohne Innenraum keine; je Welt einmal gerechnet) */
export function gartenStory(world: World): GartenStory {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const map = placeMap(world, 'garten', GARTEN_PLACE);
  if (!map) return NONE;
  const licht = planCells(GARTEN_PLACE, 'glashaus', 'L').map(([c, r], i) => ({
    id: `licht-${i + 1}`,
    at: map('glashaus', c, r),
  }));
  const quelle = new Set(planCells(GARTEN_PLACE, 'wurzeltunnel', 'Q').map(([c, r]) => key(map('wurzeltunnel', c, r))));
  const pond = planCells(GARTEN_PLACE, 'glashaus', '~').map(([c, r]) => key(map('glashaus', c, r)));
  const hills = new Map<string, string>();
  for (const b of gartenWesenOf(world)) if (b.kind === 'knospi') hills.set(key(b.cells[0]!), b.id);
  const k = planCells(GARTEN_PLACE, GARTEN_KORB.floor, GARTEN_KORB.ch);
  // vor dem Korb: im Plan links daneben (die Nische öffnet sich nach Westen in den Garten)
  const kFrom = k.map(([c, r]) => [c - 1, r] as const);
  const cells = k.map(([c, r]) => map(GARTEN_KORB.floor, c, r));
  const from = kFrom.map(([c, r]) => map(GARTEN_KORB.floor, c, r));
  const into = cells[0] && from[0] ? dirOf(from[0], cells[0]) : undefined;
  const garten = new Set<string>();
  GARTEN.rows.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (WALK.has(ch) || ch === 'O') garten.add(key(map(GARTEN.id, c, r)));
    }),
  );
  const [nine] = planCells(GARTEN_PLACE, GARTEN.id, '9');
  const out: GartenStory = {
    licht,
    water: new Set([...quelle, ...pond]),
    quelle,
    hills,
    korb: into ? { cells, from, into } : null,
    garten,
    mitte: nine ? map(GARTEN.id, nine[0], nine[1]) : null,
  };
  MEMO.set(world, out);
  return out;
}

/** Wie hell der Lichtschacht schon ist (0 … 1): jede Blume im Album und jeder Strahl ein Stück, offen ganz */
export function shaftLight(world: World, st: GartenGeschichte): number {
  if (st.offen !== undefined) return 1;
  const story = gartenStory(world);
  const all = story.hills.size + story.licht.length;
  if (!all) return 0;
  const blooms = st.album.filter((id) => [...story.hills.values()].includes(id)).length;
  const beams = story.licht.filter((l) => st.strahlen[l.id] !== undefined).length;
  return (blooms + beams) / all;
}

/** Ist alles bereit für die Sonnenblume: alle Knospis einmal aufgegangen, alle Strahlen oben? */
export function sunflowerReady(world: World, st: GartenGeschichte): boolean {
  const story = gartenStory(world);
  return (
    story.hills.size > 0 &&
    [...story.hills.values()].every((id) => st.album.includes(id)) &&
    story.licht.every((l) => st.strahlen[l.id] !== undefined)
  );
}

/** Der Tropfi, der dem Feld `p` am nächsten ist (höchstens 4 Felder weit), sonst undefined */
function tropfiNear(s: State, world: World, p: Point): string | undefined {
  const st = beingsOf(s.packs, GARTEN_WESEN.pack, s.tick);
  let best: [string, number] | undefined;
  for (const b of gartenWesenOf(world)) {
    if (b.kind !== 'tropfi') continue;
    const [x, y] = cellsNow(b, st)[0]!;
    const d = Math.max(Math.abs(x - p[0]), Math.abs(y - p[1]));
    if (d <= 4 && (!best || d < best[1])) best = [b.id, d];
  }
  return best?.[0];
}

/**
 * Vor dem Schritt der Figur im Garten: in den Korb-Aufzug (sinken), in Quelle oder Teich (schöpfen), mit voller Kanne
 * in einen Hügel mit schlafender Knospi (gießen), in einen Lichtfänger (drehen, danach glänzen). true: Der Zug ist
 * erledigt. Alles andere (Wesen, Tür, Treppen) wie immer
 */
export function gartenMeet(s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || s.deck || cmd.tap || world.realm(s.player.x, s.player.y) !== 'garten') return false;
  const [dx, dy] = DIRS[cmd.dir];
  const me: Point = [s.player.x, s.player.y];
  const target: Point = [me[0] + dx, me[1] + dy];
  const story = gartenStory(world);
  const k = key(target);
  if (story.korb?.cells.some((p) => key(p) === k)) return insideSink(s, world, events);
  const st = geschichteOf(s.packs, s.day);
  const here = key(me);
  if (story.water.has(k)) return water(s, world, cmd, target, story.quelle.has(k), events);
  const knospi = story.hills.get(k);
  if (knospi && s.bucket && st.gegossen[knospi] === undefined) {
    s.player.dir = cmd.dir;
    s.bucket = false;
    written(s, {
      ...st,
      tag: s.day,
      gegossen: { ...st.gegossen, [knospi]: s.tick },
      album: st.album.includes(knospi) ? st.album : [...st.album, knospi],
    });
    events.push({ type: 'pour', ids: [], x: target[0], y: target[1] });
    return true;
  }
  const licht = story.licht.find((l) => key(l.at) === k);
  if (licht) return catcher(s, st, licht.id, cmd, target, here, events);
  // weg vom Lichtfänger (oder anderswohin): beim nächsten Hineinlaufen glänzt er wieder
  if (st.still !== undefined) written(s, withoutStill(st));
  return false;
}

/** Ohne das Feld, von dem ein Lichtfänger zuletzt antwortete */
function withoutStill(st: GartenGeschichte): GartenGeschichte {
  const out = { ...st };
  delete out.still;
  return out;
}

/**
 * In Quelle oder Teich (`quelle`: die Tropfquelle): mit leeren Händen eine Kanne voll schöpfen, der nächste Tropfi hüpft;
 * mit voller Kanne an der Quelle sanft anstoßen, am Teich nichts (dort antwortet der Tropfi wie immer). true: erledigt
 */
function water(s: State, world: World, cmd: MoveCmd, target: Point, quelle: boolean, events: GameEvent[]): boolean {
  if (s.bucket) {
    if (!quelle) return false;
    s.player.dir = cmd.dir;
    events.push({ type: 'bump' }); // die Quelle ist voll Wasser: nicht hineintreten
    return true;
  }
  s.player.dir = cmd.dir;
  s.bucket = true;
  events.push({ type: 'fill', x: target[0], y: target[1] });
  const t = tropfiNear(s, world, target);
  if (t) beingSays(GARTEN_WESEN, s, world, t, events);
  return true;
}

/** In einen Lichtfänger: dreht sich (einmal, er bleibt gedreht), danach glänzt er einmal je Annäherung. true: erledigt */
function catcher(
  s: State,
  st: GartenGeschichte,
  id: string,
  cmd: MoveCmd,
  target: Point,
  here: string,
  events: GameEvent[],
): boolean {
  s.player.dir = cmd.dir;
  const turned = st.strahlen[id] !== undefined;
  if (turned && st.still === here) return true; // drückt noch dagegen: still
  written(s, { ...st, ...(!turned && { strahlen: { ...st.strahlen, [id]: s.tick } }), still: here });
  const who = turned ? 'lichtglanz' : 'lichtfaenger';
  events.push({ type: 'innenwesen', x: target[0], y: target[1], who, act: 'antwort' });
  return true;
}

/**
 * Je Takt (wach): erst aufräumen (`gartenSettle`); dann im Garten: Ist ein Spross fertig gewachsen, gähnt seine Knospi und geht auf ('bluete'); ist alles
 * bereit und die Figur im Garten (Zone 4), geht die Sonnenblume auf, und draußen bleibt das Andenken
 */
export function gartenTick(s: State, world: World, events: GameEvent[]) {
  gartenSettle(s);
  if (world.realm(s.player.x, s.player.y) !== 'garten') return;
  const st = geschichteOf(s.packs, s.day);
  const story = gartenStory(world);
  for (const [id, t] of Object.entries(st.gegossen)) {
    if (s.tick - t !== GROW) continue;
    beingSays(GARTEN_WESEN, s, world, id, events);
    const at = [...story.hills.entries()].find(([, v]) => v === id)?.[0];
    if (at) {
      const [x, y] = at.split(',').map(Number) as [number, number];
      events.push({ type: 'innenwesen', x, y, who: 'bluete', act: 'antwort' });
    }
  }
  if (st.offen !== undefined || !story.garten.has(key([s.player.x, s.player.y])) || !sunflowerReady(world, st)) return;
  written(s, { ...geschichteOf(s.packs, s.day), offen: s.tick });
  s.packs = markKeepsake(s.packs, 'garten');
  const sun = gartenWesenOf(world).find((b) => b.kind === 'sonnenblume');
  const [x, y] = sun?.cells[0] ?? story.mitte ?? [s.player.x, s.player.y];
  events.push({ type: 'innenwesen', x, y, who: 'sonnenblume-auf', act: 'antwort' });
}

/**
 * Die Regeln drinnen samt Geschichte (`WorldRules.inside` des Gartens): zuerst Korb, Wasser, Gießen und Lichtfänger,
 * dann wie immer (Tür, Treppen, Wesen; `rules`); im Takt erst die Wesen, dann die Geschichte. Raus und Mond-Knopf
 * bleiben, wie sie sind
 */
export function withGartenGeschichte(rules: InsideRules): InsideRules {
  return {
    meet: (s, world, cmd, events) => gartenMeet(s, world, cmd, events) || rules.meet(s, world, cmd, events),
    raus: rules.raus,
    ...(rules.mond && { mond: rules.mond }),
    tick: (s, world, events) => {
      rules.tick?.(s, world, events);
      if (!s.sleeping) gartenTick(s, world, events);
    },
  };
}
