// Die Glutküche von innen – die Geschichte (#255 X4, Schritt d „Zone 4 mit der Geschichte“; Hub-Seite „Die Glutküche“,
// Die Geschichte: „Der Kochtopfberg hat Geburtstag. Oma Glimm will die Geburtstagssuppe kochen, aber sie ist müde. Jonas
// holt aus jeder Zone etwas: Beeren aus der Vorratskammer, einen Keks aus der Backstube, ein Glas aus der Gewürzstube
// oder der Teestube. Kein Rezept, jede Mischung klappt. Auf dem Kochplatz kommt alles in den Kessel. Dann ziehen Oma
// Glimm und die Fünkchen am Blasebalg, der Berg pustet einen großen bunten Ring, und im Speisesaal gehen alle Lampen
// an.“). Rein, ohne DOM; Bild und Ton in mitwachsen-glutkueche-geschichte-look.ts.
// - Holen und tragen („Jonas trägt immer eins, wie überall im Spiel“): Tritt Jonas auf den Fund am Ende der
//   Vorratskammer (R), der Gewürzstube (C) oder der Teestube (F), nimmt er, was dort steht: ein Schälchen Beeren, ein
//   Gewürzglas, ein Teeglas (`State.thing`, neutral im Kern, bleibt in der Glutküche wie die Laterne in der Grotte).
//   Trägt er schon etwas anderes, stellt er es zurück und nimmt das Neue; nichts geht verloren, nichts ist falsch.
// - Plätzchen-Ofen (Was Jonas tut: „eine Trittplatte, nach 3 bis 4 Sekunden ein leuchtender Keks in Form eines
//   Lava-Tiers, jede Form einmal ins Album“): Bleibt Jonas 3,5 s auf der Trittplatte stehen (`BACKEN`, der Kern zählt
//   `State.still`), backt der Ofen einen Keks; die Formen kommen der Reihe nach (die acht Feuerwesen der Lava-Welt,
//   `KEKS_FORMEN`), jede neue ins Album (die Leiste unten, für immer), und Jonas hat den Keks in der Hand. Wieder backen
//   erst nach einem Schritt von der Platte (der Kern setzt `still` dann auf 0).
// - Kochen (Was Jonas tut: „Auf dem Kochplatz kommt mit einem Tippen alles in den Kessel. Er blubbert und wechselt die
//   Farbe. Kein „falsch“, jede Mischung gibt einen Ring.“): Vom goldenen Kochplatz in den Kessel laufen (ein Druck auf
//   „vor“): Was Jonas trägt, kommt hinein (Ereignis 'kessel'), der Kessel blubbert, die Suppe nimmt seine Farbe an, und
//   ein kleiner Ring in der Farbe der Suppe steigt auf. Mit leeren Händen blubbert er nur leise, einmal je Annäherung.
// - Das Ende: Ist aus jeder der drei ersten Zonen etwas im Kessel (Beeren oder Gewürz aus dem warmen Gang, ein Keks aus
//   der Backstube, Tee aus dem Speisesaal; `ZONE_DER_ZUTAT`, Reihenfolge und Menge gleich), ziehen Oma Glimm und der
//   Blasebalg (Ereignisse über `beingSays`), ein großer bunter Ring steigt aus dem Kessel (Ereignis 'ring',
//   `RING`), die Hängelampen im Speisesaal leuchten von da an, und draußen schwebt für immer ein bunter Ring über dem
//   Kochtopfberg (das Andenken, neutral `markKeepsake`; Bild in worlds/lava/mitwachsen-glutkueche-tuer-look.ts). Danach
//   blubbert der Kessel weiter für jede Zutat, nichts muss mehr.
// - Kamera am Kessel (Kamera und Steuern: „Steht er darauf, dreht sich die Kamera in etwa einer halben Sekunde sanft
//   zum Topf und bleibt dort, wie an den Torplatten. Zurück mit dem Wendepfeil.“): Tritt Jonas auf ein Feld des
//   Kochplatzes, schaut die Figur zum Kessel (`State.player.dir`; die Kamera über der Schulter dreht wie bei jeder
//   Vierteldrehung sanft mit), und Oma Glimm gähnt, rührt und kichert. Dreht er sich um, bleibt es so, bis er den Platz
//   verlässt.
// - Geheimweg (H, Hub-Seite: „die Durchreiche in der Küchenhalle. Jonas läuft hinein, eine Klappe schwingt auf, und er
//   steht wieder im warmen Gang“): die neutrale Geheimwand über zwei Zonen (`DURCHREICHE.toFloor`, wie die Schmelzwand
//   der Eisgrotte): Hineinlaufen, die Klappe schwingt auf ('durchreiche'), danach hindurch mit kurzem Abblenden, und
//   Jonas steht im Gang (2) vor dem Bild der Durchreiche. Daneben derselbe Wegweiser wie auf der Lichtung, mit dem Bett
//   (`wayBackSign`, hinter `WEGWEISER_LIVE`).
// Nichts davon ist nötig, nichts eilt, nichts geht verloren, nichts kommt auf Jonas zu. Gespeichert in
// `packs.glutkueche.geschichte` (die Durchreiche in `packs.glutkueche.geheim`, die Wesen in `packs.glutkueche.wesen`);
// die Takte darin stammen aus `State.tick`, der nach jedem Laden bei 0 beginnt. Darum räumt jeder Takt auf
// (`glutkuecheSettle`, wie Garten oben und Eisgrotte): Was fertig ist oder aus einem früheren Laden stammt, steht danach
// als `DONE` da, sonst stiege ein Ring noch einmal auf.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Glutküche: Zone 4 und die Geschichte (#255 X4d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { geheimWalls, settledTick, type Geheim } from '../../mitwachsen-inside-geheim';
import { dirOf } from '../../mitwachsen-inside-look';
import { beingSays } from '../../mitwachsen-inside-wesen';
import { placeMap, planCells, zoneOf } from '../../mitwachsen-inside-zonen';
import type { MoveCmd } from '../../mitwachsen-rider';
import { markKeepsake } from '../../mitwachsen-stage-door';
import type { GameEvent, InsideRules, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { DURCHREICHE, GLUTKUECHE_PLACE, KESSEL, KOCHPLATZ, KUECHENHALLE, TRITT } from './mitwachsen-glutkueche';
import { GLUTKUECHE_WESEN } from './mitwachsen-glutkueche-wesen';

/** Takte (100 ms): ein kleiner Ring steigt in 2 s auf, der große bunte Ring am Ende in 4 s */
export const RINGLEIN = 20;
export const RING = 40;
/** So lange (Takte) steht Jonas auf der Trittplatte, bis der Keks fertig ist: 3,5 s (Hub-Seite: „nach 3 bis 4 Sekunden“) */
export const BACKEN = 35;
/** Der Takt, der im Spielstand „längst fertig“ heißt: weit vor jedem Takt eines Ladens */
export const DONE = -1_000_000;
/** So viele Zutaten merkt sich der Kessel für die Farbe der Suppe (die letzten) */
export const KESSEL_MERKT = 6;

/** Was in den Kessel kommen kann (die Zutaten, `State.thing` ohne das Präfix `glutkueche:`) */
export type Zutat = 'beeren' | 'gewuerz' | 'keks' | 'tee';
export const ZUTATEN_ARTEN: readonly Zutat[] = ['beeren', 'gewuerz', 'keks', 'tee'];

/** Wo Jonas eine Zutat nimmt: der Fund am Ende eines Nebenraums (Zeichen im Plan) und was dort steht */
export const FUND_ZUTAT: Readonly<Record<string, Zutat>> = { R: 'beeren', C: 'gewuerz', F: 'tee' };

/** Aus welcher Zone eine Zutat kommt (Hub-Seite: „aus jeder Zone etwas“) */
export const ZONE_DER_ZUTAT: Readonly<Record<Zutat, string>> = {
  beeren: 'warmgang',
  gewuerz: 'warmgang',
  keks: 'backstube',
  tee: 'speisesaal',
};

/** Die Formen der Kekse, der Reihe nach: die acht Feuerwesen der Lava-Welt (Hub-Seite: „in Form eines Lava-Tiers“) */
export const KEKS_FORMEN = [
  'phoenix',
  'feuersalamander',
  'lavawal',
  'glutseepferdchen',
  'flaemmchen',
  'glutqualle',
  'glutraupe',
  'glutdino',
] as const;
export type KeksForm = (typeof KEKS_FORMEN)[number];

/** Kennung eines Dings in der Hand (`State.thing`, `THINGS` in data/games/mitwachsen-dinge.ts) */
export const thingOf = (z: Zutat): string => `glutkueche:${z}`;
/** Die Zutat in der Hand, sonst undefined */
export const heldZutat = (s: Pick<State, 'thing'>): Zutat | undefined =>
  ZUTATEN_ARTEN.find((z) => s.thing === thingOf(z));

/**
 * Der Stand der Geschichte (`packs.glutkueche.geschichte`): was im Kessel ist (`kessel`, die letzten `KESSEL_MERKT`
 * Zutaten), aus welchen Zonen schon etwas drin war (`zonen`, für immer), welche Keksformen im Album sind (`album`), wie
 * viele Kekse gebacken sind (`gebacken`, die nächste Form), wann zuletzt etwas hineinkam (`zuletzt`, der kleine Ring),
 * seit wann die Suppe fertig ist (`fertig`, der große Ring, die Lampen), auf welchem Feld des Kochplatzes die Figur
 * zuletzt zum Kessel gedreht wurde (`platz`) und von welchem Feld der Kessel zuletzt leise blubberte (`still`)
 */
export type GlutkuecheGeschichte = {
  readonly kessel: readonly Zutat[];
  readonly zonen: readonly string[];
  readonly album: readonly KeksForm[];
  readonly gebacken: number;
  readonly zuletzt?: number;
  readonly fertig?: number;
  readonly platz?: string;
  readonly still?: string;
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const ZONES = new Set(Object.values(ZONE_DER_ZUTAT));
const strings = <T extends string>(v: unknown, known: ReadonlySet<string>): T[] =>
  Array.isArray(v) ? v.filter((x): x is T => typeof x === 'string' && known.has(x)) : [];

/** Der Stand aus dem Spielstand (fehlt oder kaputt: nichts geschafft; Unbekanntes fällt weg) */
export function geschichteOf(packs: Readonly<Record<string, unknown>>): GlutkuecheGeschichte {
  const own = packs.glutkueche;
  const v = isRecord(own) ? own.geschichte : undefined;
  if (!isRecord(v)) return { kessel: [], zonen: [], album: [], gebacken: 0 };
  return {
    kessel: strings<Zutat>(v.kessel, new Set(ZUTATEN_ARTEN)).slice(-KESSEL_MERKT),
    zonen: [...new Set(strings<string>(v.zonen, ZONES))],
    album: [...new Set(strings<KeksForm>(v.album, new Set(KEKS_FORMEN)))],
    gebacken: typeof v.gebacken === 'number' && v.gebacken >= 0 ? Math.floor(v.gebacken) : 0,
    ...(typeof v.zuletzt === 'number' && { zuletzt: v.zuletzt }),
    ...(typeof v.fertig === 'number' && { fertig: v.fertig }),
    ...(typeof v.platz === 'string' && { platz: v.platz }),
    ...(typeof v.still === 'string' && { still: v.still }),
  };
}

/** Den Stand ersetzen (der übrige Spielstand des Pakets, Wesen und Durchreiche, bleibt) */
function written(s: State, next: GlutkuecheGeschichte) {
  const own = s.packs.glutkueche;
  s.packs = { ...s.packs, glutkueche: { ...(isRecord(own) ? own : {}), geschichte: next } };
}

/** Ohne einen der Merker (`platz`, `still`) */
function without(st: GlutkuecheGeschichte, k: 'platz' | 'still'): GlutkuecheGeschichte {
  const out = { ...st };
  delete out[k];
  return out;
}

/**
 * Wie weit etwas ist, das zum Takt `at` begann (0 … 1); `DONE` oder ein Takt aus einem früheren Laden (später als jetzt,
 * noch nicht aufgeräumt): fertig
 */
export const progressOf = (at: number | undefined, tick: number, span: number): number =>
  at === undefined ? 0 : at === DONE || at > tick ? 1 : Math.max(0, Math.min(1, (tick - at) / span));

/** Ist die Suppe fertig (aus jeder der drei ersten Zonen war etwas im Kessel)? */
export const soupReady = (st: Pick<GlutkuecheGeschichte, 'zonen'>): boolean =>
  [...ZONES].every((z) => st.zonen.includes(z));

/**
 * Je Takt, vor allem anderen: Was fertig ist oder aus einem früheren Laden stammt, auf `DONE` setzen (der kleine und der
 * große Ring), wie im Garten oben und in der Eisgrotte. Ändert nichts, wenn alles schon so steht
 */
export function glutkuecheSettle(s: State) {
  const own = s.packs.glutkueche;
  if (!isRecord(own) || !isRecord(own.geschichte)) return;
  const st = geschichteOf(s.packs);
  const zuletzt = st.zuletzt === undefined ? undefined : settledTick(st.zuletzt, s.tick, RINGLEIN, DONE);
  const fertig = st.fertig === undefined ? undefined : settledTick(st.fertig, s.tick, RING, DONE);
  if (zuletzt === st.zuletzt && fertig === st.fertig) return;
  written(s, { ...st, ...(zuletzt !== undefined && { zuletzt }), ...(fertig !== undefined && { fertig }) });
}

/** Wo die Geschichte auf der Karte spielt */
export type GlutkuecheStory = {
  /** die Funde mit ihrer Zutat: Feld → Zutat */
  readonly funde: ReadonlyMap<string, Zutat>;
  /** die Trittplatte vor dem Plätzchen-Ofen, ihre Mitte und wohin man von ihr zum Ofen schaut */
  readonly tritt: ReadonlySet<string>;
  readonly trittMitte: readonly [number, number] | null;
  readonly zumOfen: Dir;
  /** die Felder des goldenen Kochplatzes und des Kessels */
  readonly platz: ReadonlySet<string>;
  readonly kessel: readonly Point[];
  /** die Mitte des Kessels (zwischen den Feldern) und wohin man vom Kochplatz zu ihm schaut */
  readonly mitte: readonly [number, number] | null;
  readonly zumKessel: Dir;
};

export const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
/** Die Mitte von Feldern (zwischen ihnen), ohne Felder null */
const middle = (ps: readonly Point[]): [number, number] | null =>
  ps.length ? [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length] : null;
const MEMO = new WeakMap<World, GlutkuecheStory>();
const NONE: GlutkuecheStory = {
  funde: new Map(),
  tritt: new Set(),
  trittMitte: null,
  zumOfen: 'n',
  platz: new Set(),
  kessel: [],
  mitte: null,
  zumKessel: 'n',
};

/** Die Orte der Geschichte in der gebauten Glutküche (ohne Innenraum keine; je Welt einmal gerechnet) */
export function glutkuecheStory(world: World): GlutkuecheStory {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const map = placeMap(world, 'glutkueche', GLUTKUECHE_PLACE);
  if (!map) return NONE;
  const funde = new Map<string, Zutat>();
  for (const f of GLUTKUECHE_PLACE.floors)
    for (const [ch, z] of Object.entries(FUND_ZUTAT))
      for (const [c, r] of planCells(GLUTKUECHE_PLACE, f.id, ch)) funde.set(key(map(f.id, c, r)), z);
  const trittCells = planCells(GLUTKUECHE_PLACE, 'backstube', TRITT).map(([c, r]) => map('backstube', c, r));
  const tritt = new Set(trittCells.map(key));
  const trittMitte = middle(trittCells);
  // der Ofen steckt im Plan nördlich der Trittplatte in der Wand
  const zumOfen = dirOf(map('backstube', 0, 1), map('backstube', 0, 0)) ?? 'n';
  const hall = KUECHENHALLE.id;
  const platz = new Set(planCells(GLUTKUECHE_PLACE, hall, KOCHPLATZ).map(([c, r]) => key(map(hall, c, r))));
  const kessel = planCells(GLUTKUECHE_PLACE, hall, KESSEL).map(([c, r]) => map(hall, c, r));
  const mitte = middle(kessel);
  // der Kessel steht im Plan nördlich des Kochplatzes (an der Rückwand der Halle)
  const zumKessel = dirOf(map(hall, 0, 1), map(hall, 0, 0)) ?? 'n';
  const out: GlutkuecheStory = { funde, tritt, trittMitte, zumOfen, platz, kessel, mitte, zumKessel };
  MEMO.set(world, out);
  return out;
}

/** Die Durchreiche: die neutrale Geheimwand mit dem Plan der Glutküche, gespeichert in `packs.glutkueche.geheim` */
const DURCH_WALLS = geheimWalls({
  region: 'glutkueche',
  pack: 'glutkueche',
  place: GLUTKUECHE_PLACE,
  plans: [DURCHREICHE],
  who: 'durchreiche',
});

/** Der Geheimweg der gebauten Glutküche auf der Karte (ohne Innenraum keiner; je Welt einmal gerechnet) */
export const durchOf: (world: World) => readonly Geheim[] = DURCH_WALLS.of;
/** Offene Durchreichen aus dem Spielstand: Kennung und Takt des Aufschwingens */
export const durchOpen = DURCH_WALLS.open;

/** Etwas in den Kessel: die Suppe wechselt die Farbe, ein kleiner Ring steigt auf; vielleicht ist sie dann fertig */
function cook(s: State, world: World, st: GlutkuecheGeschichte, z: Zutat, at: Point, events: GameEvent[]) {
  delete s.thing;
  const zonen = st.zonen.includes(ZONE_DER_ZUTAT[z]) ? st.zonen : [...st.zonen, ZONE_DER_ZUTAT[z]];
  const next: GlutkuecheGeschichte = {
    ...st,
    kessel: [...st.kessel, z].slice(-KESSEL_MERKT),
    zonen,
    zuletzt: s.tick,
  };
  const done = next.fertig === undefined && soupReady(next);
  written(s, done ? { ...next, fertig: s.tick } : next);
  events.push({ type: 'innenwesen', x: at[0], y: at[1], who: 'kessel', act: 'antwort' });
  if (!done) return;
  // das Ende: Oma Glimm und der Blasebalg ziehen, der große bunte Ring steigt, draußen bleibt das Andenken
  s.packs = markKeepsake(s.packs, 'glutkueche');
  beingSays(GLUTKUECHE_WESEN, s, world, 'glimm', events);
  beingSays(GLUTKUECHE_WESEN, s, world, 'blasebalg', events);
  events.push({ type: 'innenwesen', x: at[0], y: at[1], who: 'ring', act: 'antwort' });
}

/**
 * Vor dem Schritt der Figur in der Glutküche: in die Durchreiche (schwingt auf, danach hindurch), vom Kochplatz in den
 * Kessel (was Jonas trägt, kommt hinein; mit leeren Händen blubbert er leise). true: Der Zug ist erledigt. Alles andere
 * (Wesen, Tür, Treppen) wie immer
 */
export function glutkuecheMeet(s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || s.deck || cmd.tap || world.realm(s.player.x, s.player.y) !== 'glutkueche') return false;
  if (DURCH_WALLS.meet(s, world, cmd, events)) return true;
  const [dx, dy] = DIRS[cmd.dir];
  const me: Point = [s.player.x, s.player.y];
  const target: Point = [me[0] + dx, me[1] + dy];
  const story = glutkuecheStory(world);
  const st = geschichteOf(s.packs);
  const here = key(me);
  if (!story.platz.has(here) || !story.kessel.some((p) => key(p) === key(target))) {
    if (st.still !== undefined) written(s, without(st, 'still')); // weg vom Kessel: beim nächsten Mal blubbert er wieder
    return false;
  }
  s.player.dir = cmd.dir;
  const z = heldZutat(s);
  if (z) {
    cook(s, world, st, z, target, events);
    return true;
  }
  if (st.still === here) return true; // drückt noch dagegen: still
  written(s, { ...st, still: here });
  events.push({ type: 'innenwesen', x: target[0], y: target[1], who: 'blubb', act: 'antwort' });
  return true;
}

/** Ist die Figur in der Küchenhalle (Zone 4)? */
export const inHalle = (world: World, p: Point): boolean =>
  zoneOf(world, 'glutkueche', GLUTKUECHE_PLACE, p) === KUECHENHALLE.id;

/** Auf einem Fund: nehmen, was dort steht (trägt Jonas etwas anderes, stellt er es zurück) */
function take(s: State, z: Zutat, at: Point, events: GameEvent[]) {
  if (s.thing === thingOf(z)) return;
  s.thing = thingOf(z);
  events.push({ type: 'innenwesen', x: at[0], y: at[1], who: 'nehmen', act: 'antwort' });
}

/** Auf der Trittplatte, genau nach `BACKEN` Takten Stehen: Der Keks ist fertig, seine Form kommt ins Album */
function bake(s: State, st: GlutkuecheGeschichte, at: Point, events: GameEvent[]) {
  const form = KEKS_FORMEN[st.gebacken % KEKS_FORMEN.length]!;
  written(s, {
    ...st,
    gebacken: st.gebacken + 1,
    album: st.album.includes(form) ? st.album : [...st.album, form],
  });
  s.thing = thingOf('keks');
  events.push({ type: 'innenwesen', x: at[0], y: at[1], who: 'keks', act: 'antwort' });
}

/** Auf dem Kochplatz angekommen: zum Kessel schauen, Oma Glimm gähnt; vom Platz herunter: vergessen */
function platz(s: State, world: World, story: GlutkuecheStory, st: GlutkuecheGeschichte, events: GameEvent[]) {
  const here = key([s.player.x, s.player.y]);
  if (!story.platz.has(here)) {
    if (st.platz !== undefined) written(s, without(st, 'platz'));
    return;
  }
  if (st.platz !== undefined && story.platz.has(st.platz)) {
    if (st.platz !== here) written(s, { ...st, platz: here }); // auf dem Platz weiter: wohin er schaut, bleibt
    return;
  }
  written(s, { ...st, platz: here });
  s.player.dir = story.zumKessel;
  beingSays(GLUTKUECHE_WESEN, s, world, 'glimm', events);
}

/**
 * Je Takt (wach): erst aufräumen (`glutkuecheSettle`, auch die Durchreiche); dann in der Glutküche: auf einem Fund
 * nehmen, auf der Trittplatte backen, auf dem Kochplatz zum Kessel schauen
 */
export function glutkuecheTick(s: State, world: World, events: GameEvent[]) {
  glutkuecheSettle(s);
  DURCH_WALLS.settle(s);
  if (s.ride || world.realm(s.player.x, s.player.y) !== 'glutkueche') return;
  const story = glutkuecheStory(world);
  const me: Point = [s.player.x, s.player.y];
  const here = key(me);
  const fund = story.funde.get(here);
  if (fund) take(s, fund, me, events);
  if (story.tritt.has(here) && s.still === BACKEN) bake(s, geschichteOf(s.packs), me, events);
  platz(s, world, story, geschichteOf(s.packs), events);
}

/**
 * Die Regeln drinnen samt Geschichte (`WorldRules.inside` der Glutküche): zuerst Durchreiche und Kessel, dann wie immer
 * (Tür, Treppen, Wesen; `rules`); im Takt erst die Wesen, dann die Geschichte. Raus und Mond-Knopf bleiben, wie sie sind
 */
export function withGlutkuecheGeschichte(rules: InsideRules): InsideRules {
  return {
    meet: (s, world, cmd, events) => glutkuecheMeet(s, world, cmd, events) || rules.meet(s, world, cmd, events),
    raus: rules.raus,
    ...(rules.mond && { mond: rules.mond }),
    tick: (s, world, events) => {
      rules.tick?.(s, world, events);
      if (!s.sleeping) glutkuecheTick(s, world, events);
    },
  };
}
