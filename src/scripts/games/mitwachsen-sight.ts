// Hinführen zu Sehenswürdigkeiten – rein, ohne DOM (Issue 28, Review vom 25.11.2026): Die Figur sieht 7 Felder weit,
// die Welten haben über 13 000 Felder; ohne Hilfe findet ein Kind von 3 das Schöne nur durch Zufall. Darum ruft jede
// Sehenswürdigkeit leise mit ihrem eigenen Klang, und ein Funkelfreund fliegt ein Stück voraus. Eine Sehenswürdigkeit
// ist alles, wo das Kind etwas tun kann: Spielzeug (Glockenspiele, Schneehaufen, Netze, Laterne, Steg), Klangsteine
// und Halte der Fahrzeuge bis zur ersten Fahrt. Jede trägt sich als `Sight` ein: die Klangsteine hier, Spielzeug und
// der Halt eines Fahrzeugs im Paket seiner Welt (`WorldPack.sights`; ein Test verlangt den Halt für jedes Fahrzeug).
//
// Regeln: Immer nur ein Ziel, das nächste nicht gefundene, bereite Ding in der Gegend der Figur, vom Bett nach hinten.
// Ruhig spielen (#122, „piept immer irgendwas in regelmäßigen abständen“): Der Ruf kommt nur, solange das Kind läuft
// (Eingabe in den letzten `MOVING` Takten), nur bis `HEAR` Felder, höchstens `CALLS` Mal je Ding und Spieltag (danach
// je einmal, wenn das Kind von selbst `NEARER` Felder näher kommt), frühestens `CALL_EVERY` Takte nach dem letzten, mit Streuung
// (`CALL_SPREAD`), und nie in einer Ruhe. Auch der Freund erscheint nur, solange das Kind läuft. Er bleibt `AHEAD`
// Schritte vor der Figur auf ihrem Weg und gibt auf, wenn sie `GIVE_UP` Takte nicht näher kommt (nur eigene Schritte
// zählen, kein Tier, das ihr entgegenläuft): höchstens `TRIES` Versuche je Ziel und Spieltag, danach `REST` Takte Ruhe
// (mit Streuung `REST_SPREAD`, nie fast so lang wie die letzte, `REST_APART`). Nicht folgen hat keine Folge. Nach dem
// ersten Finden ist für immer Ruhe (`found`, gespeichert); das Ding selbst bleibt, wie es ist. Vorrang haben die alten
// Führer, und es gibt Ruhezeiten (`quiet`). Ton und Freund dürfen zu Unerkundetem führen: die bewusste Ausnahme von
// „aus dem Nebel kommt nichts“. Kein Gold, kein Pfeil, kein Text.
// Bild und Ton: mitwachsen-sight-look.ts. Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Hinführen“)

import type { Point, RegionId } from '../../data/games/mitwachsen';
import type { StoryId } from '../../data/games/mitwachsen-stories';
import type { Cell } from './mitwachsen-cell';
import { leader, opening } from './mitwachsen-guide';
import type { HeraldEvent, Heralded } from './mitwachsen-herald';
import type { PackEvent, RideEvent } from './mitwachsen-pack-types';
import type { Rider } from './mitwachsen-rider';
import { hash } from '../../lib/games/rng';
import { heardStone } from './mitwachsen-story';
import { canWalk, standHeight, type World } from './mitwachsen-world';
import { SANDORT_SIGHT } from './mitwachsen-sandort-sight';
import { WASSERORT_SIGHT } from './mitwachsen-wasserort-sight';

/** So weit (Felder, Luftlinie) hört man den Ruf */
export const HEAR = 16;
/** So weit lockt der Freund; weiter weg als `LOSE` fliegt er fort, ohne dass es als Versuch zählt */
export const LURE = 25;
export const LOSE = 32;
/**
 * Ruf (#122): frühestens so viele Takte nach dem letzten (30 s), dazu eine Streuung bis `CALL_SPREAD` (15 s), damit
 * kein Takt entsteht; höchstens `CALLS` Rufe je Ding und Spieltag, wieder erst, wenn das Kind von selbst `NEARER`
 * Felder näher ist als beim letzten Ruf; nur, wenn in den letzten `MOVING` Takten (5 s) eine Eingabe war
 */
export const CALL_EVERY = 300;
export const CALL_SPREAD = 150;
export const CALLS = 2;
export const NEARER = 4;
export const MOVING = 50;
/** So viele Schritte bleibt der Freund vor der Figur; so nah am Ding schwebt er über ihm */
export const AHEAD = 3;
export const NEAR = 2;
/**
 * Drinnen (#234 P10, Plan: „Er fliegt eine Abzweigung voraus und wartet“): so weit voraus höchstens, und nur so weit,
 * wie die Figur ihn in gerader Linie sieht (bis zur nächsten Biegung des Wegs). 3 wie draußen (`AHEAD`; Review P10,
 * vorher 6): Von oben zeigt das Bild in 3D nach Norden nur gut 3 Felder vor der Figur, weiter voraus war er dort am Rand
 * oder aus dem Bild
 */
export const AHEAD_INSIDE = 3;
/** Kommt die Figur so viele Takte nicht näher (15 s), gibt der Freund auf: ein Versuch */
export const GIVE_UP = 150;
/** Versuche je Ziel und Spieltag; Ruhe nach einem Versuch (30 s) und nach dem Finden (1 min), in Takten */
export const TRIES = 2;
export const REST = 300;
/** Streuung der Ruhe nach einem Versuch (Takte, bis 10 s): Der Freund kommt nicht im Takt wieder */
export const REST_SPREAD = 100;
/**
 * So viele Takte (1,5 s) liegt die Streuung einer Ruhe mindestens neben der der letzten (`Lure.rested`): Sonst kamen
 * drei Versuche hintereinander zufällig fast gleich lang nach dem vorigen, ein hörbarer Takt (#197 H1, gefunden am
 * Waldbett in Seed 1 nach einer Änderung der Lichtung: Abstände 513, 519, 516 Takte)
 */
export const REST_APART = 15;
export const PAUSE = 600;
/** So lange nach dem Aufwachen lockt nichts (20 s) */
export const CALM = 200;

/**
 * Welche Sehenswürdigkeit ein Ereignis der Welt-Regeln als gefunden meldet (`null`: keine, mit Grund). Jede neue Art
 * von `PackEvent` muss hier stehen, sonst baut es nicht: So bekommt jedes neue Spielzeug einen Eintrag oder einen Grund
 */
export const SIGHT_OF: Record<PackEvent['type'], string | null> = {
  snowman: 'eis:schneehaufen',
  icicle: 'eis:glockenspiel',
  column: 'hoehle:saeulen',
  olm: 'hoehle:steg',
  web: 'hoehle:netze',
  lantern: 'hoehle:laterne',
  chimegate: null, // Klingeltore liegen an der Strecke von Funkel: Dorthin führt sein Halt
  heave: null, // Hau-ruck am Höhlentor: Dorthin führt Tok
  lapstone: 'grube:zahlensteine',
  numflag: 'eis:faehnchen',
  treelamp: 'eis:laternen',
  caveshroom: 'hoehle:leuchtpilze',
  cavetower: 'hoehle:tuermchen',
  numstone: 'hoehle:zahlen',
  echo: 'hoehle:echo',
  friends: 'wolken:freunde', // gefunden, sobald eines der neuen Tiere getroffen ist (`done`); das Ereignis ist nur ihr Ruf
  bridge: null, // Brückenschalter (`wolken:bruecke-b` … `-d`, bis U5 auch `-a` und `-e`): gefunden, sobald ihre Brücke an ist (`done`, Spielstand)
  stripe: null, // Farbstreifen einer angeschalteten Brücke: Dorthin führt ihr Schalter
  sheep: 'wolken:wolkenhaufen',
  bleat: null, // ein fertiges Wolkenschaf blökt: Dorthin führte schon sein Wolkenhaufen
  numstar: 'wolken:sternchen',
  cloudstone: 'wolken:zahlensteine', // Zahlensteine der Glitzerblase (#27; nicht `lapstone`, das gehört Funkel)
  potstone: 'lava:zahlensteine', // Zahlensteine des Stapftopfs (#96, Aufgabe 7)
  bounce: 'wolken:trampolin',
  fountain: 'wolken:brunnen',
  pond: 'wolken:teich',
  dandelion: 'wolken:pusteblumen',
  geysir: 'lava:geysire', // Geysirsteine im Dampftal (#96, Aufgabe 9)
  meet: null, // Begegnung einer Art der Lava-Welt (`lava:<art>`): gefunden, sobald ein Tier der Art getroffen ist (`done`)
  lavanum: 'lava:zahlenpfad', // Spielorte der Lava-Welt (#96, Aufgabe 10)
  organ: 'lava:orgel',
  kuller: 'lava:kullerglut',
  cairn: 'lava:steinmaennchen',
  wesen: null, // ein Lavaschwimmer der Lava-Welt ist getroffen (#137 Aufgabe 5): Hinführen über seine Begegnung (`SWIM_SIGHTS`)
  lavaort: null, // Orte der Lava-Welt, die antworten (#137 Aufgabe 2): kleine Antworten schöner Orte, kein Spielzeug; sie rufen nicht (ruhig spielen, #122)
  punkt: null, // Pünktchen am warmen Stein (am Kachelofen-Bett, nach dem Öffnen): keine Sehenswürdigkeit, er führt nie (Entscheidung 2)
  wurzelbogen: 'wald:wurzelbogen', // Orte der Wald-Welt, die antworten (#147 Aufgabe 5)
  laubhaufen: 'wald:laubhaufen',
  schiffchen: 'wald:schiffchen',
  klangholz: 'wald:klanghoelzer',
  waldzahl: 'wald:zahlenpfad',
  waldbeeren: 'wald:beeren', // Beeren an einer Hecke der Wald-Welt gepflückt (nicht auf der Lichtung)
  waldteich: 'wald:biberteich', // am Biberteich geschöpft
  gondelzahl: 'wald:gondelzahlen', // Baumscheiben der Eichelgondel (#147 Aufgabe 6)
  waldamm: null, // Damm-Aufgabe am Biberteich (#255 X6e): gefunden, wenn der Damm zu ist (`done`, Spielstand)
  sandort: null, // Orte der Wüstenwelt (#217 Aufgabe 5): ein Ereignis für alle, gefunden je Ort (`SANDORT_SIGHT`)
  wasserort: null, // Orte der Wasserwelt (#235 W6): ein Ereignis für alle, gefunden je Ort (`WASSERORT_SIGHT`)
  innenwesen: null, // Wesen drinnen (#234 P9, P10): je Art gefunden, wenn eins antwortet (`innen:<art>`, `sightOf`)
};

// Orte der Wüstenwelt je Ort (`SANDORT_SIGHT`, eigene Datei seit #217 Aufgabe 11b), der Wasserwelt (#235 W6)
export { SANDORT_SIGHT, WASSERORT_SIGHT };

/**
 * Kennung der Sehenswürdigkeit eines Wesens drinnen (#234 P10): je Art (`innen:mumie`); gefunden, sobald eins dieser Art
 * antwortet. Neutral: Die Art bringt das Paket des Innenraums
 */
export const innenSight = (who: string) => `innen:${who}`;

/**
 * Welche Sehenswürdigkeit ein Ereignis als gefunden meldet (`SIGHT_OF`, die Orte der Wüste je Ort, die Wesen drinnen je
 * Art, nur wenn sie antworten)
 */
function sightOf(e: { type: string }): string | null | undefined {
  if (e.type === 'sandort') return SANDORT_SIGHT[(e as Extract<PackEvent, { type: 'sandort' }>).ort];
  if (e.type === 'wasserort') return WASSERORT_SIGHT[(e as Extract<PackEvent, { type: 'wasserort' }>).ort];
  if (e.type !== 'innenwesen') return (SIGHT_OF as Record<string, string | null | undefined>)[e.type];
  const w = e as Extract<PackEvent, { type: 'innenwesen' }>;
  return w.act === 'antwort' ? innenSight(w.who) : null;
}

/** Womit ein Ding ruft: sein eigenes Ereignis (die Ansicht spielt dessen Klang leiser) oder die Melodie seines Steins */
export type SightCall = PackEvent | RideEvent | HeraldEvent | { type: 'story'; id: StoryId };

/** Was die Regeln des Hinführens vom Zustand brauchen (Teil des Zustands der Regeln) */
export type Sighted = Rider &
  Heralded & {
    wokeAt: number;
    still: number; // Takte ohne Eingabe (`State.still`): Gerufen wird nur, solange das Kind läuft
    late: boolean;
    heard: readonly StoryId[];
    lamp?: RegionId;
    dig?: unknown;
    found: string[]; // gefundene Sehenswürdigkeiten (gespeichert)
    lure?: Lure;
  };

/**
 * Eine Sehenswürdigkeit: feste Kennung (steht im Spielstand), ihre Felder in dieser Welt, die noch locken (`cells`,
 * leer: hier keins; es zählen nur die in der Gegend der Figur), ob schon gelockt werden darf (`ready`, ohne: immer) und
 * ob sie nach dem Spielstand schon gefunden ist (`done`: Klangstein gehört, Fahrzeug gefahren; ohne: es zählt das
 * Ereignis aus `SIGHT_OF`). `call`: ihr Ruf, wenn sie vom Feld `at` aus lockt. `color`: Farbe ihres Zeichens auf der
 * Karte, sobald sie gefunden ist (Issue 32); `marks`: wo es dann steht (ohne: auf ihren Feldern `cells`; leer: keins).
 * `first`: Vorrang vor allen anderen Zielen der Gegend, wie nah sie auch am Bett liegen (Glitzi, fällig am Bett: der
 * nächste Schritt der Geschichte; der Schalter der ersten Brücke an der Ankunftswolke, seit U5 B, #34); unter mehreren mit Vorrang zählt
 * der Abstand vom Bett. `roams`: Die Felder wandern mit (ein Tier, das umherläuft: die Begegnungen der Lava-Welt); ein
 * neues Feld desselben Ziels schickt den Freund nicht fort, er führt dorthin weiter (Fortschritt ab dem neuen Feld),
 * und solange er führt, bleibt es sein Ziel, auch wenn ein anderes inzwischen näher am Bett läuft. `order`: festes Feld,
 * nach dessen Abstand vom Bett das Ziel eingereiht wird (ohne: sein dem Bett nächstes Feld); wandern die Felder, bleibt
 * so die Reihenfolge der Ziele fest. `once`: Es zeigt sich, statt zu rufen (die Tiere der Lava-Welt, #125 Aufgabe 5,
 * Begegnung A): höchstens ein Ruf je Spieltag, wenn das Kind zum ersten Mal in Hörweite kommt, auch nicht wieder, wenn
 * es näher kommt
 */
export type Sight = {
  id: string;
  cells(world: World, s: Sighted): readonly Point[];
  ready?(s: Sighted, world: World): boolean;
  done?(s: Sighted): boolean;
  call(world: World, at: Point): SightCall;
  color: string;
  marks?(world: World, s: Sighted): readonly Point[];
  first?: true;
  roams?: true;
  order?(world: World, s: Sighted): Point | undefined;
  once?: true;
};

/**
 * Der Freund, solange er führt: Ziel (`id`, Feld `at`), sein Feld (`x`, `y`), kleinster Abstand der Figur zum Ziel
 * bisher (`best`), Takte ohne Fortschritt (`stalled`) und für welches Feld der Figur sein Platz gerechnet ist (`from`).
 * `by`: Ein wacher Begleiter, der der Figur folgt (Glitzi, `buddy`), übernimmt die Rolle; sein Paket fliegt ihn dorthin
 * und zeichnet ihn, der Funkelfreund bleibt dann fort
 */
export type Friend = {
  id: string;
  at: Point;
  x: number;
  y: number;
  best: number;
  stalled: number;
  from: string;
  by?: string;
  me?: string; // Feld der Figur im letzten Takt: Näher zählt nur, wenn sie selbst gegangen ist
};

/** Ein wacher Begleiter, der der Figur folgt (nicht schlafend, nicht am Halt wartend): Er führt statt des Funkelfreunds */
const buddyOf = (s: Sighted) => s.animals.find((a) => a.buddy && !a.nap && !a.bench)?.id;

/**
 * Buch des Hinführens (nicht gespeichert): Spieltag, Versuche je Ziel an ihm, Takt des letzten Rufs, frühestens dann
 * der nächste (`callNext`), Rufe je Ziel an ihm mit dem Abstand der Figur und dem Feld des Ziels beim letzten (`calls`), Ruhe bis zu diesem
 * Takt, das Ziel seit der letzten Wahl und der Freund
 */
export type Lure = {
  day: number;
  tries: Record<string, number>;
  callAt: number;
  callNext?: number;
  calls?: Record<string, { n: number; gap: number; at: Point }>;
  restUntil: number;
  /** Streuung der letzten Ruhe nach einem Versuch (`REST_APART`) */
  rested?: number;
  goal?: { id: string; at: Point };
  friend?: Friend;
};

export type SightEvent = {
  type: 'sight';
  what: 'call' | 'friend' | 'found' | 'leave'; // ruft, Freund erscheint, gefunden (er freut sich), Freund fliegt fort
  id: string;
  x: number;
  y: number;
  near?: number; // Ruf: wie nah (0 an der Hörgrenze … 1 am Ding)
  call?: SightCall;
  by?: string; // ein Begleiter führt statt des Freunds (Glitzi): Der Freund ist nicht zu sehen, also zwitschert er nicht
};
type Events = { readonly type: string }[] & { push(e: SightEvent): unknown };

const key = (x: number, y: number) => `${x},${y}`;
const dist = (a: { x: number; y: number }, [x, y]: Point) => Math.hypot(a.x - x, a.y - y);

const scans = new WeakMap<World, Map<string, Point[]>>();
/**
 * Alle Felder einer Gegend, auf die `is` passt (je Welt und `name` einmal): vom Bett aus über die zusammenhängenden
 * Felder der Gegend gesucht, auch über feste. Für Pakete, deren Spielzeug nur als Zierde im Feld steht
 */
export function cellsOf(world: World, realm: RegionId, name: string, is: (c: Cell) => boolean): readonly Point[] {
  let known = scans.get(world);
  if (!known) scans.set(world, (known = new Map<string, Point[]>()));
  const had = known.get(name);
  if (had) return had;
  const out: Point[] = [];
  const bed = world.homes[realm]?.bed;
  const seen = new Set(bed ? [key(...bed)] : []);
  const queue: Point[] = bed ? [bed] : [];
  for (let i = 0; i < queue.length && i < 60_000; i++) {
    const [x, y] = queue[i]!;
    if (is(world.cell(x, y))) out.push([x, y]);
    for (const [dx, dy] of N4) {
      const k = key(x + dx, y + dy);
      if (seen.has(k) || world.realm(x + dx, y + dy) !== realm || world.cell(x + dx, y + dy).region !== realm) continue;
      seen.add(k);
      queue.push([x + dx, y + dy]);
    }
  }
  known.set(name, out);
  return out;
}
const N4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** Klangsteine: Es lockt jeder Stein, dessen Geschichte noch nie erklang (gefunden heißt gehört, `heard`) */
export const STONES: Sight = {
  id: 'klangstein',
  cells: (world, s) => [...world.stones].flatMap(([id, p]) => (heardStone(s, id) ? [] : [p])),
  call: (world, at) => ({ type: 'story', id: world.cell(...at).story ?? 'bett' }),
  color: '#e08a2c',
  marks: (world, s) => [...world.stones].flatMap(([id, p]) => (heardStone(s, id) ? [p] : [])), // je gehörter Stein
};

/**
 * Alle Sehenswürdigkeiten: die Klangsteine und was die geladenen Pakete eintragen (Spielzeug ihrer Welt, der Halt ihres
 * Fahrzeugs: `haltSight` in mitwachsen-ride-kit.ts)
 */
export const sightsOf = (packs: readonly { sights?: readonly Sight[] }[]): Sight[] => [
  STONES,
  ...packs.flatMap((p) => p.sights ?? []),
];

/**
 * Zeichen auf der Karte: je gefundener Sehenswürdigkeit (in `found`, oder nach dem Spielstand, `done`; Klangsteine je
 * gehörtem Stein) ihre Felder in ihrer Farbe. Nicht Gefundenes fehlt: Die Karte verrät nichts
 */
export const marksOf = (s: Sighted, world: World, sights: readonly Sight[]): { at: Point; color: string }[] =>
  sights.flatMap((x) => {
    const own = x.marks?.(world, s);
    const at = own ?? (s.found.includes(x.id) || x.done?.(s) ? x.cells(world, s) : []);
    return at.map((p) => ({ at: p, color: x.color }));
  });

/**
 * Ruhezeiten und Vorrang: Nichts lockt im Schlaf, beim Fahren, am Abend, kurz nach dem Aufwachen, solange der Pinguin
 * fällig ist oder führt, ein Bote wach wartet (Tok vor seinem Bau; nicht, wenn er nach Bau 2 nur noch wohnt, `solo`;
 * nie Glitzi als Begleiter, `buddy`: Er führt selbst), gebaut oder gegraben wird, das Hau-ruck läuft oder das Eistor
 * aufgeht
 */
export function quiet(s: Sighted): boolean {
  return (
    s.sleeping ||
    !!s.ride ||
    s.late ||
    s.tick - s.wokeAt < CALM ||
    s.guideDue >= 0 ||
    !!leader(s) ||
    s.animals.some((a) => a.mode === 'herald' && !a.nap && !a.solo && !a.buddy) ||
    !!s.work ||
    !!s.dig ||
    !!s.heave ||
    opening(s)
  );
}

/**
 * Ziele in der Gegend der Figur, vom Bett nach hinten: je Sehenswürdigkeit, die noch nicht gefunden und bereit ist, ihr
 * der Figur nächstes Feld; zuerst die mit Vorrang (`first`), dann geordnet nach dem Abstand ihres dem Bett nächsten
 * Felds oder ihres festen Felds `order` (so lernt das Kind das Muster an etwas Nahem), bei Gleichstand nach der Kennung
 */
export function goalsOf(s: Sighted, world: World, sights: readonly Sight[]): { sight: Sight; at: Point }[] {
  const realm = world.realm(s.player.x, s.player.y);
  const bed = world.homes[realm]?.bed ?? [0, 0];
  const far = ([x, y]: Point) => Math.hypot(x - bed[0], y - bed[1]);
  return sights
    .flatMap((sight) => {
      if (s.found.includes(sight.id) || sight.done?.(s) || sight.ready?.(s, world) === false) return [];
      const cells = sight.cells(world, s).filter((p) => world.realm(...p) === realm);
      if (!cells.length) return [];
      const at = cells.reduce((a, b) => (dist(s.player, b) < dist(s.player, a) ? b : a));
      const anchor = sight.order?.(world, s);
      return [{ sight, at, order: anchor ? far(anchor) : Math.min(...cells.map(far)) }];
    })
    .sort(
      (a, b) =>
        Number(!!b.sight.first) - Number(!!a.sight.first) || a.order - b.order || (a.sight.id < b.sight.id ? -1 : 1),
    );
}

/**
 * Feld des Freunds: `AHEAD` Schritte vor der Figur auf ihrem kürzesten Weg zum Ziel (Breitensuche über begehbare
 * Felder bis `LOSE` um die Figur; am Ziel reicht ein Nachbarfeld, viele Dinge sind fest). Ist sie schon nah oder gibt
 * es keinen Weg, das Ziel selbst bzw. das Feld in gerader Richtung. Nur in der Lava-Welt (#96, Aufgabe 2): steht
 * dort etwas Festes (am Kachelofen-Bett der Klangstein), das nächste begehbare Feld daneben; die anderen Welten bleiben,
 * wie sie sind
 */
export function aheadOf(s: Pick<Sighted, 'player' | 'openGates'>, world: World, at: Point): Point {
  const { x: px, y: py } = s.player;
  const gap = Math.hypot(at[0] - px, at[1] - py);
  if (gap <= NEAR + 1) return at;
  const prev = new Map<string, Point | null>([[key(px, py), null]]);
  const queue: Point[] = [[px, py]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    if (Math.max(Math.abs(x - at[0]), Math.abs(y - at[1])) <= 1) {
      const path: Point[] = [];
      for (let p: Point | null = [x, y]; p; p = prev.get(key(...p)) ?? null) path.unshift(p);
      const indoor = world.insides?.has(world.realm(px, py)); // drinnen bis zur nächsten Biegung (#234 P10)
      return path[indoor ? bendAhead(s, world, path) : Math.min(AHEAD, path.length - 1)]!;
    }
    for (const [dx, dy] of N4) {
      const [nx, ny] = [x + dx, y + dy];
      if (prev.has(key(nx, ny)) || Math.max(Math.abs(nx - px), Math.abs(ny - py)) > LOSE) continue;
      if (!canWalk(world, s.openGates, x, y, nx, ny)) continue; // nie über eine Kante hinab (Weltenpilz, #298 PZ5)
      prev.set(key(nx, ny), [x, y]);
      queue.push([nx, ny]);
    }
  }
  const straight: Point = [
    Math.round(px + ((at[0] - px) / gap) * AHEAD),
    Math.round(py + ((at[1] - py) / gap) * AHEAD),
  ];
  if (world.realm(...straight) !== 'lava' || standHeight(world, s.openGates, ...straight) !== null) return straight;
  // in der Lava-Welt steht dort etwas Festes (am Bett etwa der Klangstein): das nächste begehbare Feld daneben
  let best = straight;
  let gapBest = Infinity;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const q: Point = [straight[0] + dx, straight[1] + dy];
      const d = Math.hypot(dx, dy) + Math.hypot(at[0] - q[0], at[1] - q[1]) / 100;
      if (d < gapBest && standHeight(world, s.openGates, ...q) !== null) [best, gapBest] = [q, d];
    }
  return best;
}

/**
 * Drinnen (#234 P10): Wie weit auf dem Weg `path` (ab der Figur) der Freund wartet: das fernste Feld bis `AHEAD_INSIDE`,
 * das die Figur in gerader Linie über begehbare Felder sieht, also die nächste Biegung oder Abzweigung; mindestens eins
 */
export function bendAhead(s: Pick<Sighted, 'openGates'>, world: World, path: readonly Point[]): number {
  const [x0, y0] = path[0]!;
  const seen = ([x1, y1]: Point) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 4);
    for (let i = 1; i < n; i++) {
      const [x, y] = [Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n)];
      if (standHeight(world, s.openGates, x, y) === null) return false;
    }
    return true;
  };
  for (let i = Math.min(AHEAD_INSIDE, path.length - 1); i > 1; i--) if (seen(path[i]!)) return i;
  return Math.min(1, path.length - 1);
}

/** Ein Ereignis der Welt-Regeln oder ein Spielstand meldet ein Ding als gefunden: merken, freuen, Ruhe */
function note(s: Sighted, l: Lure, events: Events, sights: readonly Sight[]) {
  for (const e of [...events]) {
    const id = sightOf(e);
    if (!id || s.found.includes(id) || !sights.some((x) => x.id === id)) continue;
    s.found = [...s.found, id].sort();
    const { x, y } = e as unknown as { x: number; y: number };
    const by = l.friend?.id === id ? l.friend.by : undefined;
    events.push({ type: 'sight', what: 'found', id, x, y, ...(by && { by }) });
    l.restUntil = s.tick + PAUSE;
    if (l.friend?.id === id) delete l.friend;
    if (l.goal?.id === id) delete l.goal;
  }
}

const leave = (l: Lure, events: Events) => {
  const f = l.friend;
  if (f) events.push({ type: 'sight', what: 'leave', id: f.id, x: f.x, y: f.y, ...(f.by && { by: f.by }) });
  delete l.friend;
};

/** Streuung `spread` (Takte) für diesen Takt, fest aus Seed, Spieltag und Takt: kein `Math.random`, testbar */
const jitter = (world: World, s: Sighted, salt: number, spread: number) =>
  hash(world.seed, s.day, s.tick, salt) % spread;

/** Läuft das Kind gerade (Eingabe in den letzten `MOVING` Takten)? Im Stehen, beim Lesen und Einnicken nicht */
export const moving = (s: Pick<Sighted, 'still'>) => s.still < MOVING;

/** Der Freund in diesem Takt: erscheinen (nur, solange das Kind läuft), vorausfliegen, aufgeben */
function friend(s: Sighted, world: World, l: Lure, sight: Sight, at: Point, events: Events) {
  const gap = dist(s.player, at);
  const f = l.friend;
  const here = key(s.player.x, s.player.y);
  if (!f) {
    if (gap > LURE || gap <= NEAR || s.tick < l.restUntil || !moving(s)) return;
    const [x, y] = aheadOf(s, world, at);
    const by = buddyOf(s);
    l.friend = { id: sight.id, at, x, y, best: gap, stalled: 0, from: here, me: here, ...(by && { by }) };
    events.push({ type: 'sight', what: 'friend', id: sight.id, x, y, ...(by && { by }) });
    return;
  }
  if (gap > LOSE) return leave(l, events);
  // näher zählt nur, wenn die Figur selbst gegangen ist: Ein Tier, das ihr entgegenläuft, hält den Freund nicht auf
  const closer = gap < f.best - 0.5 && here !== (f.me ?? here);
  const next = { ...f, best: closer ? gap : f.best, stalled: closer ? 0 : f.stalled + 1, me: here };
  if (next.stalled > GIVE_UP) {
    l.tries = { ...l.tries, [sight.id]: (l.tries[sight.id] ?? 0) + 1 };
    const j = jitter(world, s, 2, REST_SPREAD);
    // nie fast so lang wie die letzte: dann um die halbe Streuung versetzt (mindestens `REST_APART` daneben)
    const rest =
      l.rested !== undefined && Math.abs(j - l.rested) < REST_APART ? (j + REST_SPREAD / 2) % REST_SPREAD : j;
    l.rested = rest;
    l.restUntil = s.tick + REST + rest;
    return leave(l, events);
  }
  if (here !== f.from) [next.x, next.y, next.from] = [...aheadOf(s, world, at), here];
  const by = buddyOf(s);
  if (by) next.by = by;
  else delete next.by;
  l.friend = next;
}

/** Ziel neu wählen (jede Sekunde); der Freund bleibt bei einem Tier, das weiterläuft, sonst fliegt er bei neuem Ziel fort */
function retarget(s: Sighted, world: World, l: Lure, events: Events, sights: readonly Sight[]) {
  const ok = (g: { sight: Sight }) => (l.tries[g.sight.id] ?? 0) < TRIES;
  const f = l.friend;
  const led = f && sights.find((x) => x.id === f.id);
  // Führt der Freund zu einem umherlaufenden Ziel (`roams`), bleibt es sein Ziel, solange es gilt: Die Reihenfolge
  // der Ziele hängt sonst an den Tieren und kippt, wenn zwei Arten etwa gleich weit vom Bett sind (der Freund flöge
  // hin und her). Nur ein Ziel mit Vorrang (`first`) löst es ab
  const kept = led?.roams ? goalsOf(s, world, [led]).find(ok) : undefined;
  const top = goalsOf(s, world, sights).find(ok);
  const goal = kept && !(top?.sight.first && top.sight.id !== kept.sight.id) ? kept : top;
  if (goal) l.goal = { id: goal.sight.id, at: goal.at };
  else delete l.goal;
  if (f && (f.id !== l.goal?.id || key(...f.at) !== key(...l.goal.at))) {
    // ein Tier lief weiter: Der Freund bleibt und führt dorthin, wo es jetzt ist, und der Fortschritt zählt ab dem
    // neuen Feld (`best`; sonst gälte das Kind als stehen geblieben, obwohl es folgt); sonst fliegt er fort. Die Takte
    // ohne Fortschritt laufen weiter (`stalled`): Sonst gäbe er am Lava-Bett nie auf, weil dort immer ein Tier läuft (#122)
    if (l.goal && f.id === l.goal.id && led?.roams) {
      // gemessen vom Feld der Figur im letzten Takt: Geht sie in diesem Takt einen Schritt hinterher, zählt er
      const [mx, my] = (f.me ?? key(s.player.x, s.player.y)).split(',').map(Number) as [number, number];
      l.friend = { ...f, at: l.goal.at, from: '', best: dist({ x: mx, y: my }, l.goal.at) };
    } else leave(l, events);
  }
}

/**
 * Darf das Ziel `id` jetzt rufen (#122)? Nur in Hörweite, nur solange das Kind läuft, nicht in einer Ruhe (nach einem
 * Versuch, nach dem Finden), frühestens zum Takt `callNext`, höchstens `CALLS` Mal je Spieltag; danach je einmal,
 * wenn das Kind von selbst `NEARER` Felder näher ist als beim letzten Ruf. Gemessen wird vom Kind zu dem Feld, auf dem
 * das Ziel beim letzten Ruf war (`at`): Ein Tier, das dem stehenden Kind entgegenläuft, zählt nicht als näher. Mit
 * `once` (`Sight.once`) ruft es höchstens einmal je Spieltag
 */
export function callOk(
  s: Pick<Sighted, 'tick' | 'still'> & { player: { x: number; y: number } },
  l: Lure,
  id: string,
  gap: number,
  once = false,
): boolean {
  if (gap > HEAR || !moving(s) || s.tick < l.restUntil) return false;
  if (s.tick < (l.callNext ?? l.callAt + CALL_EVERY)) return false;
  const had = l.calls?.[id];
  if (once) return !had;
  return !had || had.n < CALLS || dist(s.player, had.at) <= had.gap - NEARER;
}

/**
 * Hinführen in einem Befehl (`step` ruft es zuletzt): merkt, was die Ereignisse dieses Befehls gefunden haben; in
 * jedem Takt wählt es das Ziel (jede Sekunde neu, mit Freund jeden Takt dasselbe), ruft und führt den Freund
 */
export function sightStep(
  s: Sighted,
  world: World,
  cmd: 'move' | 'action' | 'tick',
  events: Events,
  sights: readonly Sight[],
) {
  const old = s.lure?.day === s.day ? s.lure : undefined;
  const l: Lure = { day: s.day, tries: {}, callAt: -CALL_EVERY, restUntil: 0, ...old };
  s.lure = l;
  note(s, l, events, sights);
  if (cmd !== 'tick') return;
  if (quiet(s)) {
    delete l.friend; // still fort: Ein anderer führt, oder es ist Ruhezeit
    delete l.goal;
    return;
  }
  if (s.tick % 10 === 0) retarget(s, world, l, events, sights);
  const sight = l.goal && sights.find((x) => x.id === l.goal!.id);
  if (!l.goal || !sight) return;
  const [x, y] = l.goal.at;
  const gap = dist(s.player, l.goal.at);
  if (callOk(s, l, sight.id, gap, sight.once)) {
    const had = l.calls?.[sight.id];
    // nach `CALLS` Rufen bleibt es dabei: Jeder weitere braucht wieder `NEARER` Felder eigenen Weg
    l.calls = { ...l.calls, [sight.id]: { n: Math.min((had?.n ?? 0) + 1, CALLS), gap, at: l.goal.at } };
    l.callAt = s.tick;
    l.callNext = s.tick + CALL_EVERY + jitter(world, s, 1, CALL_SPREAD);
    events.push({
      type: 'sight',
      what: 'call',
      id: sight.id,
      x,
      y,
      near: 1 - gap / HEAR,
      call: sight.call(world, l.goal.at),
    });
  }
  friend(s, world, l, sight, l.goal.at, events);
}
