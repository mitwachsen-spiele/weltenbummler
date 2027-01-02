// Das Lichternetz von innen – die Geschichte (#255 X7, Schritt d „Zone 4 mit der Geschichte“; Hub-Seite „Pilzwelt
// öffnen“, Teil H, Geschichte: „Die Pilze oben können sich nicht Gute Nacht sagen, weil das Netz schläft. Glimmer, ein
// kleines Licht, hüpft auf einem Faden voraus. Jonas folgt ihm zu drei schlafenden Knoten und läuft hinein. Jeder Knoten
// wacht auf, und ein Faden leuchtet bis ins Herz. Beim dritten öffnet die Schleierdame ihren Schleier wie einen Vorhang,
// das Herz leuchtet, und alle Fäden glimmen. Keine Reihenfolge, kein Zeitdruck.“). Rein, ohne DOM; Bild und Ton in
// mitwachsen-lichternetz-geschichte-look.ts.
// - Die Knoten: In den Fadengängen, im Knollenkeller und im Lamellensaal schläft je ein Knoten (`k`, 2 × 2 Boden). Tritt
//   Jonas hinein, wacht er auf (Ereignis 'knoten'): Er leuchtet in `WACH` Takten auf, dann läuft ein leuchtender Faden
//   in `FADEN` Takten über den Boden bis zum Loch tiefer hinein (dort geht es weiter ins Herz). Einmal für immer, in
//   jeder Reihenfolge; auf einem wachen Knoten passiert nichts mehr.
// - Im Herz kommen die Fäden an: Je geweckten Knoten leuchtet ein Faden vom Loch bis zum großen Fadenknoten und ein
//   Ring in ihm (das Bild zählt die wachen Knoten).
// - Das Ende: Sind alle drei Knoten wach (`fertig`, Takt des dritten), wacht das Herz auf, sobald Jonas es sieht (im Herz
//   steht; der dritte Knoten liegt in einer anderen Zone, und die Zonen sind eigene Karten): Die Schleierdame öffnet
//   ihren Schleier wie einen Vorhang, der große Fadenknoten leuchtet, die Fäden im Herz glimmen einer nach dem anderen
//   (in `HERZ` Takten; Ereignis 'herz'), die Schleierdame antwortet einmal (`beingSays`), und draußen liegt für immer
//   ein Ring aus leuchtenden Fäden im Moos um den Fuß des Weltenpilzes (das Andenken, neutral `markKeepsake`; Bild in
//   worlds/pilze/mitwachsen-lichternetz-tuer-look.ts).
// - Geheimweg (F, Hub-Seite: „Im Herz rollt sich ein Vorhang aus Fäden zur Seite. Dahinter führt eine kurze Fadenröhre
//   zurück zur Hutklappe. Am Anfang steht derselbe Wegweiser wie auf der Lichtung, mit dem Bild des Betts“): die
//   neutrale Geheimwand über zwei Zonen (`FADENVORHANG.toFloor`, wie die Hintertür des Biberbaus): Hineinlaufen, der
//   Vorhang rollt sich zur Seite ('vorhang'), dahinter die Röhre; danach hindurch mit kurzem Abblenden, und Jonas steht im
//   Raum an der Hutklappe vor dem Ende der Röhre, nah an Klappe und Moosnest. Daneben derselbe Wegweiser wie auf der
//   Lichtung, mit dem Bett (`wayBackSign`, hinter `WEGWEISER_LIVE`). Er ist jederzeit offen, nötig nie.
// Nichts davon ist nötig, nichts eilt, nichts geht verloren, nichts kommt auf Jonas zu. Gespeichert in
// `packs.lichternetz.geschichte` (der Vorhang in `packs.lichternetz.geheim`, die Wesen in `packs.lichternetz.wesen`);
// die Takte darin stammen aus `State.tick`, der nach jedem Laden bei 0 beginnt. Darum räumt jeder Takt auf
// (`lichternetzSettle`, wie die anderen Orte): Was fertig ist oder aus einem früheren Laden stammt, steht danach als
// `DONE` da.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Lichternetz: Zone 4 und die Geschichte (#255 X7d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { DIRS } from '../../../../lib/games/front';
import { geheimWalls, type Geheim } from '../../mitwachsen-inside-geheim';
import { isRecord, settled, settledAll, storyRecord, writePackKey } from '../../mitwachsen-inside-geschichte';
import { beingSays } from '../../mitwachsen-inside-wesen';
import { placeMap, planCells, zoneOf } from '../../mitwachsen-inside-zonen';
import type { MoveCmd } from '../../mitwachsen-rider';
import { markKeepsake } from '../../mitwachsen-stage-door';
import type { GameEvent, InsideRules, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import {
  FADENVORHANG,
  HERZKNOTEN,
  KNOTEN,
  KNOTEN_RAUM,
  LICHTERNETZ_PLACE,
  LICHTERNETZ_STAIRS,
} from './mitwachsen-lichternetz';
import { LICHTERNETZ_WESEN } from './mitwachsen-lichternetz-wesen';

/** Der Takt, der im Spielstand „längst fertig“ heißt, und wie weit etwas ist (neutral, wie die anderen Orte) */
export { DONE, progressOf } from '../../mitwachsen-inside-geschichte';

/**
 * Takte (100 ms): Ein Knoten leuchtet in 1,5 s auf, danach läuft sein Faden in 3 s bis zum Loch; das Herz wacht in 4 s
 * auf (der Schleier öffnet sich, der Fadenknoten leuchtet, die Fäden im Herz glimmen einer nach dem anderen)
 */
export const WACH = 15;
export const FADEN = 30;
export const HERZ = 40;

/** Die Zonen mit einem schlafenden Knoten, in der Reihe des Hauptwegs */
export const KNOTEN_ZONEN = Object.keys(KNOTEN_RAUM) as readonly (keyof typeof KNOTEN_RAUM)[];
/** Die Kennungen der Knoten: einer je Zone, `knoten-1` in den Fadengängen bis `knoten-3` im Lamellensaal */
export const KNOTEN_IDS = ['knoten-1', 'knoten-2', 'knoten-3'] as const;
const KNOTEN_SET = new Set<string>(KNOTEN_IDS);

/**
 * Der Stand der Geschichte (`packs.lichternetz.geschichte`): wann jeder Knoten aufwachte (`knoten`, Kennung → Takt, für
 * immer), wann der dritte (`fertig`) und wann das Herz aufwachte (`herz`, Jonas stand im Herz)
 */
export type LichternetzGeschichte = {
  readonly knoten: Readonly<Record<string, number>>;
  readonly fertig?: number;
  readonly herz?: number;
};

/** Der Stand aus dem Spielstand (fehlt oder kaputt: nichts geschafft; Unbekanntes fällt weg) */
export function geschichteOf(packs: Readonly<Record<string, unknown>>): LichternetzGeschichte {
  const v = storyRecord(packs, 'lichternetz');
  if (!v) return { knoten: {} };
  const knoten: Record<string, number> = {};
  for (const [id, t] of Object.entries(isRecord(v.knoten) ? v.knoten : {}))
    if (KNOTEN_SET.has(id) && typeof t === 'number') knoten[id] = t;
  return {
    knoten,
    ...(typeof v.fertig === 'number' && { fertig: v.fertig }),
    ...(typeof v.herz === 'number' && { herz: v.herz }),
  };
}

/** Den Stand ersetzen (der übrige Spielstand des Pakets, Wesen und Vorhang, bleibt) */
const written = (s: State, next: LichternetzGeschichte) => writePackKey(s, 'lichternetz', 'geschichte', next);

/** Wie viele Knoten sind wach (0 … 3)? So viele Fäden leuchten bis ins Herz */
export const wachCount = (st: Pick<LichternetzGeschichte, 'knoten'>): number =>
  KNOTEN_IDS.filter((id) => st.knoten[id] !== undefined).length;
/** Ist das Herz wach (die Geschichte erzählt)? */
export const herzWach = (st: Pick<LichternetzGeschichte, 'herz'>): boolean => st.herz !== undefined;

/**
 * Je Takt, vor allem anderen: Was fertig ist oder aus einem früheren Laden stammt, auf `DONE` setzen (das Aufwachen der
 * Knoten samt Faden, das Herz), wie in den anderen Orten. Ändert nichts, wenn alles schon so steht
 */
export function lichternetzSettle(s: State) {
  if (!storyRecord(s.packs, 'lichternetz')) return;
  const st = geschichteOf(s.packs);
  const knoten = settledAll(st.knoten, s.tick, WACH + FADEN);
  const fertig = settled(st.fertig, s.tick, WACH + FADEN);
  const herz = settled(st.herz, s.tick, HERZ);
  if (knoten === st.knoten && fertig === st.fertig && herz === st.herz) return;
  written(s, { knoten, ...(fertig !== undefined && { fertig }), ...(herz !== undefined && { herz }) });
}

/** Ein Knoten auf der Karte: Kennung, Zone, seine vier Felder, seine Mitte und der Faden von ihm bis zum Loch */
export type KnotenAt = {
  readonly id: (typeof KNOTEN_IDS)[number];
  readonly floor: string;
  readonly cells: readonly Point[];
  readonly mid: readonly [number, number];
  /** die Felder des Fadens, vom Knoten bis auf das Loch tiefer hinein, Schritt für Schritt */
  readonly faden: readonly Point[];
};

/** Wo die Geschichte auf der Karte spielt */
export type LichternetzStory = {
  /** die drei Knoten in der Reihe ihrer Kennungen */
  readonly knoten: readonly KnotenAt[];
  /** Feld → Knoten */
  readonly knotenAt: ReadonlyMap<string, KnotenAt>;
  /** die Felder des großen Fadenknotens im Herz und seine Mitte */
  readonly herz: readonly Point[];
  readonly herzMid: readonly [number, number];
  /** der Weg der Fäden im Herz: vom Loch, durch das Jonas kommt, bis an den großen Fadenknoten */
  readonly ankunft: readonly Point[];
};

export const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
const MEMO = new WeakMap<World, LichternetzStory>();
const NONE: LichternetzStory = { knoten: [], knotenAt: new Map(), herz: [], herzMid: [0, 0], ankunft: [] };

const midOf = (cells: readonly Point[]): [number, number] => [
  cells.reduce((a, [x]) => a + x, 0) / cells.length + 0.5,
  cells.reduce((a, [, y]) => a + y, 0) / cells.length + 0.5,
];

/**
 * Der kürzeste Weg zu Fuß in der Gegend von einem der Felder `from` bis zu einem Feld, das `goal` erfüllt (Felder der
 * Gegend, die nicht fest sind, und das Ziel selbst), Schritt für Schritt; keiner: leer
 */
function wayTo(world: World, from: readonly Point[], goal: (p: Point) => boolean): Point[] {
  const prev = new Map<string, string | null>();
  const queue: Point[] = [];
  for (const p of from) {
    prev.set(key(p), null);
    queue.push(p);
  }
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    if (goal(p)) {
      const out: Point[] = [];
      for (let k: string | null | undefined = key(p); k; k = prev.get(k)) {
        const [x, y] = k.split(',').map(Number) as [number, number];
        out.unshift([x, y]);
      }
      return out;
    }
    for (const [dx, dy] of Object.values(DIRS)) {
      const q: Point = [p[0] + dx, p[1] + dy];
      if (prev.has(key(q)) || world.realm(...q) !== 'lichternetz') continue;
      if (world.cell(...q).solid && !goal(q)) continue;
      prev.set(key(q), key(p));
      queue.push(q);
    }
  }
  return [];
}

/**
 * Die Orte der Geschichte im gebauten Lichternetz (ohne Herz keine: Die Geschichte endet dort; je Welt einmal
 * gerechnet): je Zone mit Knoten der Knoten und sein Faden bis zum Loch tiefer hinein (das Loch, dessen erste Zone sie
 * ist), im Herz der große Fadenknoten und der Weg vom Loch dorthin
 */
export function lichternetzStory(world: World): LichternetzStory {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const map = placeMap(world, 'lichternetz', LICHTERNETZ_PLACE);
  if (!map || !world.insides?.get('lichternetz')) return NONE;
  // nur wenn das Herz gebaut ist (Schritt d): Der große Fadenknoten ist dann ein Feld des Lichternetzes
  const herzPlan = planCells(LICHTERNETZ_PLACE, 'herz', HERZKNOTEN);
  const herz = herzPlan.map(([c, r]) => map('herz', c, r));
  if (!herz[0] || world.realm(...herz[0]) !== 'lichternetz') return NONE;
  const hole = (floor: string, ch: string) => {
    const cells = new Set(planCells(LICHTERNETZ_PLACE, floor, ch).map(([c, r]) => key(map(floor, c, r))));
    return (p: Point) => cells.has(key(p));
  };
  const knoten = KNOTEN_ZONEN.map((floor, i): KnotenAt => {
    const cells = planCells(LICHTERNETZ_PLACE, floor, KNOTEN).map(([c, r]) => map(floor, c, r));
    const deeper = LICHTERNETZ_STAIRS.find((st) => st.floors[0] === floor)!;
    return { id: KNOTEN_IDS[i]!, floor, cells, mid: midOf(cells), faden: wayTo(world, cells, hole(floor, deeper.ch)) };
  });
  const herzSet = new Set(herz.map(key));
  const nextTo = (p: Point) => Object.values(DIRS).some(([dx, dy]) => herzSet.has(key([p[0] + dx, p[1] + dy])));
  const w = LICHTERNETZ_STAIRS.find((st) => st.floors[1] === 'herz')!;
  const from = planCells(LICHTERNETZ_PLACE, 'herz', w.ch).map(([c, r]) => map('herz', c, r));
  const out: LichternetzStory = {
    knoten,
    knotenAt: new Map(knoten.flatMap((k) => k.cells.map((c) => [key(c), k] as const))),
    herz,
    herzMid: midOf(herz),
    ankunft: wayTo(world, from, nextTo),
  };
  MEMO.set(world, out);
  return out;
}

/** Der Fadenvorhang: die neutrale Geheimwand mit dem Plan des Lichternetzes, gespeichert in `packs.lichternetz.geheim` */
const VORHANG_WALLS = geheimWalls({
  region: 'lichternetz',
  pack: 'lichternetz',
  place: LICHTERNETZ_PLACE,
  plans: [FADENVORHANG],
  who: 'vorhang',
});

/** Der Geheimweg des gebauten Lichternetzes auf der Karte (ohne Innenraum keiner; je Welt einmal gerechnet) */
export const vorhangOf: (world: World) => readonly Geheim[] = VORHANG_WALLS.of;
/** Offene Fadenvorhänge aus dem Spielstand: Kennung und Takt des Aufrollens */
export const vorhangOpen = VORHANG_WALLS.open;
/** Ist der Fadenvorhang ganz offen (zum Takt `tick`)? */
export const vorhangSlid = (packs: Readonly<Record<string, unknown>>, tick: number): boolean =>
  VORHANG_WALLS.slid(packs, FADENVORHANG.id, tick);

/** Ist die Figur im Herz? */
const inHerz = (s: State, world: World) =>
  zoneOf(world, 'lichternetz', LICHTERNETZ_PLACE, [s.player.x, s.player.y]) === 'herz';

/** Auf einen schlafenden Knoten getreten: Er wacht auf; ist es der dritte, steht die Geschichte bereit für das Herz */
function wake(s: State, k: KnotenAt, events: GameEvent[]) {
  const st = geschichteOf(s.packs);
  if (st.knoten[k.id] !== undefined) return;
  const next: LichternetzGeschichte = { ...st, knoten: { ...st.knoten, [k.id]: s.tick } };
  const drei = next.fertig === undefined && wachCount(next) === KNOTEN_IDS.length;
  written(s, drei ? { ...next, fertig: s.tick } : next);
  events.push({ type: 'innenwesen', x: Math.floor(k.mid[0]), y: Math.floor(k.mid[1]), who: 'knoten', act: 'antwort' });
}

/**
 * Das Herz wacht auf (alle drei Knoten wach, Jonas im Herz, noch nicht geschehen): Die Schleierdame öffnet ihren
 * Schleier und antwortet, der Fadenknoten leuchtet, draußen bleibt das Andenken
 */
function herzAuf(s: State, world: World, events: GameEvent[]) {
  const st = geschichteOf(s.packs);
  if (st.fertig === undefined || st.herz !== undefined || !inHerz(s, world)) return;
  written(s, { ...st, herz: s.tick });
  s.packs = markKeepsake(s.packs, 'lichternetz');
  const [x, y] = lichternetzStory(world).herzMid;
  events.push({ type: 'innenwesen', x: Math.floor(x), y: Math.floor(y), who: 'herz', act: 'antwort' });
  beingSays(LICHTERNETZ_WESEN, s, world, 'schleierdame', events);
}

/**
 * Vor dem Schritt der Figur im Lichternetz: in den Fadenvorhang (rollt sich zur Seite, danach hindurch). true: Der Zug
 * ist erledigt. Alles andere (Wesen, Tür, Löcher) wie immer
 */
export function lichternetzMeet(s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || s.deck || cmd.tap || world.realm(s.player.x, s.player.y) !== 'lichternetz') return false;
  return VORHANG_WALLS.meet(s, world, cmd, events);
}

/**
 * Je Takt (wach): erst aufräumen (`lichternetzSettle`, auch der Vorhang); dann im Lichternetz auf einem schlafenden
 * Knoten: er wacht auf; im Herz mit drei wachen Knoten: das Herz wacht auf
 */
export function lichternetzTick(s: State, world: World, events: GameEvent[]) {
  lichternetzSettle(s);
  VORHANG_WALLS.settle(s);
  if (s.ride || world.realm(s.player.x, s.player.y) !== 'lichternetz') return;
  const k = lichternetzStory(world).knotenAt.get(key([s.player.x, s.player.y]));
  if (k) wake(s, k, events);
  herzAuf(s, world, events);
}

/**
 * Die Regeln drinnen samt Geschichte (`WorldRules.inside` des Lichternetzes): zuerst der Vorhang, dann wie immer (Tür,
 * Löcher, Wesen; `rules`); im Takt erst die Wesen, dann die Geschichte. Raus und Mond-Knopf bleiben, wie sie sind
 */
export function withLichternetzGeschichte(rules: InsideRules): InsideRules {
  return {
    ...rules, // was sonst noch dazugehört, etwa „Ecke mitnehmen“ (`corner`, #336 R1)
    meet: (s, world, cmd, events) => lichternetzMeet(s, world, cmd, events) || rules.meet(s, world, cmd, events),
    raus: rules.raus,
    ...(rules.mond && { mond: rules.mond }),
    tick: (s, world, events) => {
      rules.tick?.(s, world, events);
      if (!s.sleeping) lichternetzTick(s, world, events);
    },
  };
}
