// Der Biberbau von innen – die Geschichte (#255 X6, Schritt d „Zone 4 mit der Geschichte“; Hub-Seite „Der Biberbau“,
// Die Geschichte: „Die Biberkinder können nicht einschlafen, weil es durch drei Löcher zieht. Jonas holt Moos aus der
// Vorratskammer und Stöckchen aus der Werkstatt und stopft die Löcher: eins im Fenstergang, zwei im Wohnkessel. Mit
// jedem Loch wird es wärmer. Beim letzten geht die Lichterkette im Wohnkessel an, die Kinder kuscheln sich ins Nest und
// schlafen ein.“). Rein, ohne DOM; Bild und Ton in mitwachsen-biberbau-geschichte-look.ts.
// - Holen und tragen („Jonas trägt immer eins, wie überall im Spiel“): Tritt Jonas auf das Moos `m` der Vorratskammer,
//   nimmt er ein Büschel Moos, auf die Stöckchen `s` vor der Nagebank ein Bündel Stöckchen (`State.thing`, neutral im
//   Kern, bleibt im Biberbau wie die Zutaten der Glutküche). Hat er schon das andere in der Hand, trägt er danach beides
//   zusammen: ein Bündel Stöckchen mit Moos (`beides`). Moos und Stöckchen liegen in derselben Zone am Hauptweg; wer
//   einfach weitergeht, hat beides.
// - Stopfen: Läuft Jonas mit etwas in der Hand in ein Loch (`L`, in der Wand), kommt hinein, was dem Loch noch fehlt:
//   Stöckchen quer davor, Moos hinein. Ein Loch ist zu, wenn beides drin ist; mit `beides` in einem Schritt, mit einem
//   allein erst halb (es zieht dann schon weniger). Was er trägt und das Loch schon hat, bleibt in der Hand (aus
//   `beides` bleibt so das andere übrig); nichts geht verloren, nichts ist falsch, keine Reihenfolge der Löcher. Mit
//   leeren Händen oder an einem Loch, das schon zu ist, stößt er sanft an wie an jede Wand.
// - Wärmer: Mit jedem Loch, das zu ist, ziehen die Biberkinder ihre Blätterdecke ein Stück höher (Bild); solange ein Loch
//   offen ist, wehen dort Blätter herein.
// - Das Ende: Ist das dritte Loch zu, geht die Lichterkette im Wohnkessel an (Ereignis 'lichter', die Lichter eins nach
//   dem anderen in `LICHTER` Takten), die Biberkinder kuscheln sich ins Nest und schlafen ein (beide antworten über
//   `beingSays`), und draußen leuchtet für immer eine kleine Lichterkette über dem runden Eingang an der Biberburg (das
//   Andenken, neutral `markKeepsake`; Bild in worlds/wald/mitwachsen-biberbau-tuer-look.ts).
// - Geheimweg (F, Hub-Seite: „eine Hintertür im Wohnkessel. Sie führt durch eine kurze Röhre zurück zum Eingang“): die
//   neutrale Geheimwand über zwei Zonen (`HINTERTUER.toFloor`, wie die Durchreiche der Glutküche): Hineinlaufen, die
//   runde Tür aus Rinde schwingt auf ('hintertuer'), dahinter die Röhre; danach hindurch mit kurzem Abblenden, und Jonas
//   steht im Raum am Eingang vor dem Ende der Röhre, nah an Eingang und Blätterbett. Daneben derselbe Wegweiser wie auf
//   der Lichtung, mit dem Bett (`wayBackSign`, hinter `WEGWEISER_LIVE`).
// Nichts davon ist nötig, nichts eilt, nichts geht verloren, nichts kommt auf Jonas zu. Gespeichert in
// `packs.biberbau.geschichte` (die Hintertür in `packs.biberbau.geheim`, die Wesen in `packs.biberbau.wesen`); die Takte
// darin stammen aus `State.tick`, der nach jedem Laden bei 0 beginnt. Darum räumt jeder Takt auf (`biberbauSettle`, wie
// die anderen Orte): Was fertig ist oder aus einem früheren Laden stammt, steht danach als `DONE` da.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Biberbau: Zone 4 und die Geschichte (#255 X6d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { geheimWalls, type Geheim } from '../../mitwachsen-inside-geheim';
import { settled, storyRecord, writePackKey } from '../../mitwachsen-inside-geschichte';
import { beingSays } from '../../mitwachsen-inside-wesen';
import { placeMap, planCells } from '../../mitwachsen-inside-zonen';
import type { MoveCmd } from '../../mitwachsen-rider';
import { markKeepsake } from '../../mitwachsen-stage-door';
import type { GameEvent, InsideRules, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { BIBERBAU_PLACE, BIBERBAU_PLANS, HINTERTUER, LOCH, MOOS, STOECKCHEN } from './mitwachsen-biberbau';
import { BIBERBAU_WESEN } from './mitwachsen-biberbau-wesen';

/** Der Takt, der im Spielstand „längst fertig“ heißt, und wie weit etwas ist (neutral, wie die anderen Orte) */
export { DONE, progressOf } from '../../mitwachsen-inside-geschichte';

/** Takte (100 ms): ein Loch wird in 1 s gestopft (Bild), die Lichterkette geht in 4 s Licht für Licht an */
export const STOPFEN = 10;
export const LICHTER = 40;

/** Was Jonas trägt (`State.thing` ohne das Präfix `biberbau:`): Moos, Stöckchen oder beides zusammen */
export type Fund = 'moos' | 'stoeckchen' | 'beides';
export const FUNDE: readonly Fund[] = ['moos', 'stoeckchen', 'beides'];
/** Was in ein Loch kommt: Stöckchen quer davor, Moos hinein */
export type Lage = 'stock' | 'moos';
export const LAGEN: readonly Lage[] = ['stock', 'moos'];
/** Welche Lagen jedes Ding in der Hand mitbringt */
export const LAGEN_VON: Readonly<Record<Fund, readonly Lage[]>> = {
  moos: ['moos'],
  stoeckchen: ['stock'],
  beides: ['stock', 'moos'],
};

/** Kennung eines Dings in der Hand (`State.thing`, `BIBERBAU_THINGS` in mitwachsen-biberbau-hand.ts) */
export const thingOf = (f: Fund): string => `biberbau:${f}`;
/** Was Jonas gerade trägt, sonst undefined */
export const heldFund = (s: Pick<State, 'thing'>): Fund | undefined => FUNDE.find((f) => s.thing === thingOf(f));
/** Das Ding in der Hand, das genau diese Lagen bringt (keine: nichts) */
export function fundOf(lagen: readonly Lage[]): Fund | undefined {
  const stock = lagen.includes('stock');
  const moos = lagen.includes('moos');
  return stock && moos ? 'beides' : stock ? 'stoeckchen' : moos ? 'moos' : undefined;
}

/**
 * Der Stand der Geschichte (`packs.biberbau.geschichte`): was in jedem Loch steckt (`loecher`, Kennung → Lagen, für
 * immer), wann zuletzt etwas hineinkam (`zuletzt`, Takt, und in welches Loch, `in`), seit wann die Lichterkette leuchtet
 * (`fertig`)
 */
export type BiberbauGeschichte = {
  readonly loecher: Readonly<Record<string, readonly Lage[]>>;
  readonly zuletzt?: number;
  readonly in?: string;
  readonly fertig?: number;
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Die Kennungen der Löcher: `loch-1` im Fenstergang, `loch-2` und `loch-3` im Wohnkessel (Reihe der Zonen, dann Zeile) */
export const LOCH_IDS = ['loch-1', 'loch-2', 'loch-3'] as const;
const LOCH_SET = new Set<string>(LOCH_IDS);

/** Der Stand aus dem Spielstand (fehlt oder kaputt: nichts geschafft; Unbekanntes fällt weg, jede Lage einmal je Loch) */
export function geschichteOf(packs: Readonly<Record<string, unknown>>): BiberbauGeschichte {
  const v = storyRecord(packs, 'biberbau');
  if (!v) return { loecher: {} };
  const loecher: Record<string, Lage[]> = {};
  for (const [id, l] of Object.entries(isRecord(v.loecher) ? v.loecher : {})) {
    if (!LOCH_SET.has(id) || !Array.isArray(l)) continue;
    const da: readonly unknown[] = l;
    const lagen = LAGEN.filter((x) => da.includes(x));
    if (lagen.length) loecher[id] = lagen;
  }
  return {
    loecher,
    ...(typeof v.zuletzt === 'number' && { zuletzt: v.zuletzt }),
    ...(typeof v.in === 'string' && LOCH_SET.has(v.in) && { in: v.in }),
    ...(typeof v.fertig === 'number' && { fertig: v.fertig }),
  };
}

/** Den Stand ersetzen (der übrige Spielstand des Pakets, Wesen und Hintertür, bleibt) */
const written = (s: State, next: BiberbauGeschichte) => writePackKey(s, 'biberbau', 'geschichte', next);

/** Ist das Loch `id` zu (Stöckchen und Moos drin)? */
export const lochZu = (st: Pick<BiberbauGeschichte, 'loecher'>, id: string): boolean =>
  LAGEN.every((l) => st.loecher[id]?.includes(l));
/** Wie viele Löcher sind zu (0 … 3)? So warm ist es im Bau */
export const waerme = (st: Pick<BiberbauGeschichte, 'loecher'>): number =>
  LOCH_IDS.filter((id) => lochZu(st, id)).length;
/** Sind alle drei Löcher zu? */
export const alleZu = (st: Pick<BiberbauGeschichte, 'loecher'>): boolean => waerme(st) === LOCH_IDS.length;

/**
 * Je Takt, vor allem anderen: Was fertig ist oder aus einem früheren Laden stammt, auf `DONE` setzen (das Stopfen, die
 * Lichterkette), wie in den anderen Orten. Ändert nichts, wenn alles schon so steht
 */
export function biberbauSettle(s: State) {
  if (!storyRecord(s.packs, 'biberbau')) return;
  const st = geschichteOf(s.packs);
  const zuletzt = settled(st.zuletzt, s.tick, STOPFEN);
  const fertig = settled(st.fertig, s.tick, LICHTER);
  if (zuletzt === st.zuletzt && fertig === st.fertig) return;
  written(s, { ...st, ...(zuletzt !== undefined && { zuletzt }), ...(fertig !== undefined && { fertig }) });
}

/** Ein Loch auf der Karte: Kennung, das Feld in der Wand, das Feld davor und die Richtung von dort in die Wand */
export type LochAt = {
  readonly id: string;
  readonly wall: Point;
  readonly front: Point;
  readonly to: Dir;
};

/** Wo die Geschichte auf der Karte spielt */
export type BiberbauStory = {
  /** Moos und Stöckchen zum Nehmen: Feld → was dort liegt */
  readonly holen: ReadonlyMap<string, 'moos' | 'stoeckchen'>;
  /** die drei Löcher in der Reihe ihrer Kennungen */
  readonly loecher: readonly LochAt[];
  /** Feld in der Wand → Loch */
  readonly lochAt: ReadonlyMap<string, LochAt>;
};

export const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const MEMO = new WeakMap<World, BiberbauStory>();
const NONE: BiberbauStory = { holen: new Map(), loecher: [], lochAt: new Map() };

/**
 * Die Orte der Geschichte im gebauten Biberbau (ohne Wohnkessel keine: Die Geschichte endet dort; je Welt einmal
 * gerechnet). Die Löcher in der Reihe der Zonen und darin von oben nach unten; das Feld davor ist der Boden neben dem
 * Loch (je Loch genau einer, Plan-Test)
 */
export function biberbauStory(world: World): BiberbauStory {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const map = placeMap(world, 'biberbau', BIBERBAU_PLACE);
  if (!map || !world.insides?.get('biberbau')) return NONE;
  // nur wenn der Wohnkessel gebaut ist (Schritt d): der Boden vor seinem ersten Loch ist dann Boden des Biberbaus
  const probe = planCells(BIBERBAU_PLACE, 'wohnkessel', LOCH)[0];
  if (!probe || world.realm(...map('wohnkessel', probe[0], probe[1] + 1)) !== 'biberbau') return NONE;
  const holen = new Map<string, 'moos' | 'stoeckchen'>();
  for (const [ch, was] of [
    [MOOS, 'moos'],
    [STOECKCHEN, 'stoeckchen'],
  ] as const)
    for (const [c, r] of planCells(BIBERBAU_PLACE, 'vorrat', ch)) holen.set(key(map('vorrat', c, r)), was);
  const loecher: LochAt[] = [];
  for (const f of BIBERBAU_PLANS)
    for (const [c, r] of planCells(BIBERBAU_PLACE, f.id, LOCH)) {
      const wall = map(f.id, c, r);
      const to = (['n', 'e', 's', 'w'] as const).find((d) => {
        const [dx, dy] = DIRS[d];
        const front: Point = [wall[0] - dx, wall[1] - dy];
        return world.realm(...front) === 'biberbau' && !world.cell(...front).solid;
      });
      if (!to) continue;
      const [dx, dy] = DIRS[to];
      const id = LOCH_IDS[loecher.length] ?? `loch-${loecher.length + 1}`;
      loecher.push({ id, wall, front: [wall[0] - dx, wall[1] - dy], to });
    }
  const out: BiberbauStory = { holen, loecher, lochAt: new Map(loecher.map((l) => [key(l.wall), l])) };
  MEMO.set(world, out);
  return out;
}

/** Die Hintertür: die neutrale Geheimwand mit dem Plan des Biberbaus, gespeichert in `packs.biberbau.geheim` */
const HINTER_WALLS = geheimWalls({
  region: 'biberbau',
  pack: 'biberbau',
  place: BIBERBAU_PLACE,
  plans: [HINTERTUER],
  who: 'hintertuer',
});

/** Der Geheimweg des gebauten Biberbaus auf der Karte (ohne Innenraum keiner; je Welt einmal gerechnet) */
export const hinterOf: (world: World) => readonly Geheim[] = HINTER_WALLS.of;
/** Offene Hintertüren aus dem Spielstand: Kennung und Takt des Aufschwingens */
export const hinterOpen = HINTER_WALLS.open;

/** Auf Moos oder Stöckchen: nehmen; hat Jonas schon das andere in der Hand, trägt er danach beides */
function take(s: State, was: 'moos' | 'stoeckchen', at: Point, events: GameEvent[]) {
  const held = heldFund(s);
  const next = fundOf([...(held ? LAGEN_VON[held] : []), ...LAGEN_VON[was]]) ?? was;
  if (s.thing === thingOf(next)) return;
  s.thing = thingOf(next);
  events.push({ type: 'innenwesen', x: at[0], y: at[1], who: 'nehmen', act: 'antwort' });
}

/**
 * In ein Loch laufen mit etwas in der Hand: Was dem Loch fehlt und Jonas trägt, kommt hinein; was übrig bleibt, bleibt
 * in der Hand. Ist das Loch danach zu, wird es wärmer; ist es das dritte, geht die Lichterkette an. true: Der Zug ist
 * erledigt (sonst stößt Jonas sanft an wie an jede Wand)
 */
function stuff(s: State, world: World, loch: LochAt, events: GameEvent[]): boolean {
  const held = heldFund(s);
  if (!held) return false;
  const st = geschichteOf(s.packs);
  const has = st.loecher[loch.id] ?? [];
  const neu = LAGEN_VON[held].filter((l) => !has.includes(l));
  if (!neu.length) return false;
  const rest = fundOf(LAGEN_VON[held].filter((l) => has.includes(l)));
  if (rest) s.thing = thingOf(rest);
  else delete s.thing;
  s.player.dir = loch.to;
  const lagen = LAGEN.filter((l) => has.includes(l) || neu.includes(l));
  const next: BiberbauGeschichte = {
    ...st,
    loecher: { ...st.loecher, [loch.id]: lagen },
    zuletzt: s.tick,
    in: loch.id,
  };
  const zu = lochZu(next, loch.id);
  const done = next.fertig === undefined && alleZu(next);
  written(s, done ? { ...next, fertig: s.tick } : next);
  const [x, y] = loch.wall;
  events.push({ type: 'innenwesen', x, y, who: zu ? 'zu' : 'stopfen', act: 'antwort' });
  if (!done) return true;
  // das Ende: die Lichterkette im Wohnkessel, die Biberkinder kuscheln sich ins Nest, draußen bleibt das Andenken
  s.packs = markKeepsake(s.packs, 'biberbau');
  events.push({ type: 'innenwesen', x, y, who: 'lichter', act: 'antwort' });
  beingSays(BIBERBAU_WESEN, s, world, 'biberkind-1', events);
  beingSays(BIBERBAU_WESEN, s, world, 'biberkind-2', events);
  return true;
}

/**
 * Vor dem Schritt der Figur im Biberbau: in die Hintertür (schwingt auf, danach hindurch), in ein Loch (stopfen). true:
 * Der Zug ist erledigt. Alles andere (Wesen, Tür, Rampen) wie immer
 */
export function biberbauMeet(s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || s.deck || cmd.tap || world.realm(s.player.x, s.player.y) !== 'biberbau') return false;
  if (HINTER_WALLS.meet(s, world, cmd, events)) return true;
  const [dx, dy] = DIRS[cmd.dir];
  const loch = biberbauStory(world).lochAt.get(key([s.player.x + dx, s.player.y + dy]));
  return !!loch && stuff(s, world, loch, events);
}

/** Je Takt (wach): erst aufräumen (`biberbauSettle`, auch die Hintertür); dann im Biberbau auf Moos oder Stöckchen nehmen */
export function biberbauTick(s: State, world: World, events: GameEvent[]) {
  biberbauSettle(s);
  HINTER_WALLS.settle(s);
  if (s.ride || world.realm(s.player.x, s.player.y) !== 'biberbau') return;
  const me: Point = [s.player.x, s.player.y];
  const was = biberbauStory(world).holen.get(key(me));
  if (was) take(s, was, me, events);
}

/** Ist die Hintertür ganz offen (zum Takt `tick`)? */
export const hinterSlid = (packs: Readonly<Record<string, unknown>>, tick: number): boolean =>
  HINTER_WALLS.slid(packs, HINTERTUER.id, tick);

/**
 * Die Regeln drinnen samt Geschichte (`WorldRules.inside` des Biberbaus): zuerst Hintertür und Löcher, dann wie immer
 * (Tür, Rampen, Wesen; `rules`); im Takt erst die Wesen, dann die Geschichte. Raus und Mond-Knopf bleiben, wie sie sind
 */
export function withBiberbauGeschichte(rules: InsideRules): InsideRules {
  return {
    ...rules, // was sonst noch dazugehört, etwa „Ecke mitnehmen“ (`corner`, #336 R1)
    meet: (s, world, cmd, events) => biberbauMeet(s, world, cmd, events) || rules.meet(s, world, cmd, events),
    raus: rules.raus,
    ...(rules.mond && { mond: rules.mond }),
    tick: (s, world, events) => {
      rules.tick?.(s, world, events);
      if (!s.sleeping) biberbauTick(s, world, events);
    },
  };
}
