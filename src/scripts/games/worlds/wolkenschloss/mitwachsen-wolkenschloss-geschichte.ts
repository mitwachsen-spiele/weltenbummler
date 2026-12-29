// Das Wolkenschloss von innen – die Geschichte (#255 X5, Schritt d „Zone 4 mit der Geschichte“; Hub-Seite „Das
// Wolkenschloss“, Die Geschichte: „Das Schloss hat sein Wolkenlied vergessen. Die vier Töne sind als kleine leuchtende
// Federn im Schloss verstreut: bei den Pusteln im Hof, im Sternenzimmer, in der Windharfe und auf dem Balkon. Jonas trägt
// jede Feder zu ihrer Glocke. Mit allen vier spielt das Schloss das Wolkenlied, und ein Regenbogen geht hinunter zur
// Kuschelwolke. Er bleibt dort als Andenken.“). Rein, ohne DOM; Bild und Ton in mitwachsen-wolkenschloss-geschichte-look.ts.
// - Federn holen und tragen: Tritt Jonas auf das Feld einer Feder (`f` im Plan), nimmt er sie (`State.thing`, neutral im
//   Kern, bleibt im Wolkenschloss wie die Zutaten in der Glutküche). Er trägt immer eine; eine andere tauscht (die alte
//   liegt wieder an ihrem Platz). Raus, Schlaf oder ein anderer Ort nehmen sie weg, dann liegt sie wieder dort.
// - Die Glocken (Was Jonas tut: „Der Glockensaal: Draufstellen läutet, alle vier in beliebiger Reihenfolge“): Tritt Jonas
//   auf ein Kissen `g` (2 × 2), läutet die Glocke darüber, einmal je Hineintreten. Trägt er eine Feder und hängt an der
//   Glocke noch keine, fliegt die Feder hinauf an die Glocke: Das ist von nun an ihre Glocke, sie klingt in ihrem Ton.
//   Welches Kissen, ist gleich (kein „falsch“); hängt schon eine, läutet sie nur, und die Feder bleibt in der Hand.
// - Das Ende: Hängen alle vier Federn, spielt das Schloss das Wolkenlied (Ereignis 'lied'), über dem Saal wächst ein
//   Regenbogen, und draußen geht für immer ein Regenbogen hinunter zur Kuschelwolke (das Andenken, neutral
//   `markKeepsake`; Bild in worlds/wolken/mitwachsen-wolkenschloss-tuer-look.ts). Danach läuten die Glocken weiter.
// - Das Federvögelchen (Hub-Seite, Wesen: „das Federvögelchen, das von Feder zu Feder hüpft. Jonas kann ihm folgen: Es
//   zeigt, wo die nächste Feder liegt, und bleibt immer ein Stück vor ihm“): ein kleiner Vogel in Schloss, Türmen und
//   Saal, nur Bild, kein Feld (nie im Weg, kommt nie auf Jonas zu). Er sitzt beim nächsten Ziel (`vogelZiel`): bei der
//   nächsten Feder in Jonas' Zone, mit einer Feder in der Hand im Saal bei einem freien Kissen, sonst an der Treppe dorthin,
//   wo noch eine Feder liegt. Ändert sich das Ziel, hüpft er hinüber. Kommt Jonas auf `VOGEL_NAH` Schritte zu Fuß heran,
//   tschilpt er einmal je Ziel. Gesammelt wird er nie.
// - Geheimweg (Hub-Seite, F: „die Kuschelwand im Glockensaal, ‚flupp‘. Dahinter wartet ein kleines Aufzug-Wölkchen und
//   bringt Jonas sanft hinunter in den Hof“): die neutrale Geheimwand über zwei Zonen (`KUSCHELWAND.toFloor`, wie die
//   Durchreiche der Glutküche): Hineinlaufen, die Kissen geben nach, dahinter wartet das kleine Aufzug-Wölkchen
//   ('kuschelwand'); danach hindurch mit kurzem Abblenden, Jonas steht in der Torhalle vor dem kleinen Aufzug-Wölkchen,
//   nah an Tor und Himmelbett. Daneben derselbe Wegweiser wie auf der Lichtung, mit dem Bett (`wayBackSign`, hinter
//   `WEGWEISER_LIVE`).
// Nichts davon ist nötig, nichts eilt, nichts geht verloren, nichts kommt auf Jonas zu. Gespeichert in
// `packs.wolkenschloss.geschichte` (die Kuschelwand in `packs.wolkenschloss.geheim`); die Takte darin stammen aus
// `State.tick`, der nach jedem Laden bei 0 beginnt. Darum räumt jeder Takt auf (`wolkenschlossSettle`, wie Garten oben,
// Eisgrotte und Glutküche): Was fertig ist oder aus einem früheren Laden stammt, steht danach als `DONE` da.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Zone 4 und die Geschichte (#255 X5d)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { geheimWalls, type Geheim } from '../../mitwachsen-inside-geheim';
import { settled, settledAll, storyRecord, writePackKey } from '../../mitwachsen-inside-geschichte';
import { stepsOnFoot } from '../../mitwachsen-inside-wesen';
import { placeMap, planCells, zoneOf } from '../../mitwachsen-inside-zonen';
import type { MoveCmd } from '../../mitwachsen-rider';
import { markKeepsake } from '../../mitwachsen-stage-door';
import type { GameEvent, InsideRules, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import {
  FEDER,
  KISSEN,
  KUSCHELWAND,
  WOLKENSCHLOSS_PLACE,
  WOLKENSCHLOSS_PLANS,
  WOLKENSCHLOSS_STAIRS,
} from './mitwachsen-wolkenschloss';

/** Der Takt, der im Spielstand „längst fertig“ heißt, und wie weit etwas ist (neutral, wie die anderen Orte) */
export { DONE, progressOf } from '../../mitwachsen-inside-geschichte';

/** Takte (100 ms): eine Glocke schwingt 2,5 s, das Wolkenlied mit dem Regenbogen 6 s, ein Hüpfer des Vögelchens 0,8 s */
export const GLOCKE = 25;
export const LIED = 60;
export const HUEPFER = 8;
/** So nah (Schritte zu Fuß) tschilpt das Federvögelchen, einmal je Ziel */
export const VOGEL_NAH = 3;

/**
 * Die vier Federn, nach ihrem Platz (Hub-Seite: „bei den Pusteln im Hof, im Sternenzimmer, in der Windharfe und auf dem
 * Balkon“), der Reihe nach von unten nach oben
 */
export const FEDER_ARTEN = ['hof', 'stern', 'harfe', 'balkon'] as const;
export type Feder = (typeof FEDER_ARTEN)[number];

/** In welcher Zone jede Feder liegt (`FEDERN` im Plan: eine im Hof, zwei in den Türmen, eine auf dem Balkon) */
export const ZONE_DER_FEDER: Readonly<Record<Feder, string>> = {
  hof: 'schlosshof',
  stern: 'tuerme',
  harfe: 'tuerme',
  balkon: 'glockensaal',
};

/**
 * Farbe und Licht jeder Feder (Pastell, kein Gold, kein Rot: Rosa bei den Pusteln, blasses Gelb wie die Sterne, Lila wie
 * die Harfe, Himmelblau wie der Himmel über dem Balkon); in dieser Farbe leuchtet auch ihre Glocke
 */
export const FEDER_FARBEN: Readonly<Record<Feder, { readonly color: string; readonly light: string }>> = {
  hof: { color: '#f4a8c8', light: '#fde0ec' },
  stern: { color: '#f2dc84', light: '#fff6cc' },
  harfe: { color: '#b9a2ee', light: '#e6dcfb' },
  balkon: { color: '#8ec8f4', light: '#d8eefd' },
};

/**
 * Der Ton jeder Feder (Hz), C-Pentatonik, je höher ihr Platz, desto höher (Hub-Seite: „Töne steigen mit der Höhe“): G5,
 * A5, C6, D6. Zusammen sind sie das Wolkenlied
 */
export const FEDER_TON: Readonly<Record<Feder, number>> = { hof: 783.99, stern: 880, harfe: 1046.5, balkon: 1174.66 };

/** Kennung einer Feder in der Hand (`State.thing`, `WOLKENSCHLOSS_THINGS` in mitwachsen-wolkenschloss-hand.ts) */
export const thingOf = (f: Feder): string => `wolkenschloss:feder-${f}`;
/** Die Feder in der Hand, sonst undefined */
export const heldFeder = (s: Pick<State, 'thing'>): Feder | undefined =>
  FEDER_ARTEN.find((f) => s.thing === thingOf(f));

/**
 * Der Stand der Geschichte (`packs.wolkenschloss.geschichte`): welche Feder an welcher Glocke hängt (`glocken`,
 * Kennung der Glocke → Feder, für immer), wann jede Glocke zuletzt läutete (`klang`, Takt je Glocke), seit wann das
 * Wolkenlied klingt (`fertig`, der Regenbogen), auf welchem Kissen Jonas gerade steht (`auf`), und das Federvögelchen:
 * sein Ziel (`vogel`), woher es zuletzt hüpfte (`von`, seit `hops`) und wo es zuletzt tschilpte (`sang`)
 */
export type WolkenschlossGeschichte = {
  readonly glocken: Readonly<Record<string, Feder>>;
  readonly klang: Readonly<Record<string, number>>;
  readonly fertig?: number;
  readonly auf?: string;
  readonly vogel?: string;
  readonly von?: string;
  readonly hops?: number;
  readonly sang?: string;
};

const FEDERN_SET = new Set<string>(FEDER_ARTEN);
const isFeder = (v: unknown): v is Feder => typeof v === 'string' && FEDERN_SET.has(v);
const record = (v: unknown): Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

/** Der Stand aus dem Spielstand (fehlt oder kaputt: nichts geschafft; Unbekanntes fällt weg, jede Feder höchstens einmal) */
export function geschichteOf(packs: Readonly<Record<string, unknown>>): WolkenschlossGeschichte {
  const v = storyRecord(packs, 'wolkenschloss');
  if (!v) return { glocken: {}, klang: {} };
  const glocken: Record<string, Feder> = {};
  const seen = new Set<Feder>();
  for (const [id, f] of Object.entries(record(v.glocken)))
    if (isFeder(f) && !seen.has(f)) {
      seen.add(f);
      glocken[id] = f;
    }
  const klang = Object.fromEntries(
    Object.entries(record(v.klang)).filter((e): e is [string, number] => typeof e[1] === 'number'),
  );
  const str = (k: 'auf' | 'vogel' | 'von' | 'sang') => (typeof v[k] === 'string' ? { [k]: v[k] } : {});
  return {
    glocken,
    klang,
    ...(typeof v.fertig === 'number' && { fertig: v.fertig }),
    ...(typeof v.hops === 'number' && { hops: v.hops }),
    ...str('auf'),
    ...str('vogel'),
    ...str('von'),
    ...str('sang'),
  };
}

/** Den Stand ersetzen (der übrige Spielstand des Pakets, Wesen, Sprung und Kuschelwand, bleibt) */
const written = (s: State, next: WolkenschlossGeschichte) => writePackKey(s, 'wolkenschloss', 'geschichte', next);

/** Ohne einen Eintrag */
function without(st: WolkenschlossGeschichte, k: 'auf' | 'vogel' | 'von' | 'hops' | 'sang'): WolkenschlossGeschichte {
  const out = { ...st };
  delete out[k];
  return out;
}

/** Hängt jede der vier Federn an einer Glocke? */
export const liedReady = (st: Pick<WolkenschlossGeschichte, 'glocken'>): boolean =>
  FEDER_ARTEN.every((f) => Object.values(st.glocken).includes(f));
/** Hängt die Feder `f` schon an einer Glocke? */
export const hangs = (st: Pick<WolkenschlossGeschichte, 'glocken'>, f: Feder): boolean =>
  Object.values(st.glocken).includes(f);

/**
 * Je Takt, vor allem anderen: Was fertig ist oder aus einem früheren Laden stammt, auf `DONE` setzen (Glocken, Lied,
 * Hüpfer), wie in den anderen Orten. Ändert nichts, wenn alles schon so steht
 */
export function wolkenschlossSettle(s: State) {
  if (!storyRecord(s.packs, 'wolkenschloss')) return;
  const st = geschichteOf(s.packs);
  const klang = settledAll(st.klang, s.tick, GLOCKE);
  const fertig = settled(st.fertig, s.tick, LIED);
  const hops = settled(st.hops, s.tick, HUEPFER);
  if (klang === st.klang && fertig === st.fertig && hops === st.hops) return;
  written(s, {
    ...st,
    klang,
    ...(fertig !== undefined && { fertig }),
    ...(hops !== undefined && { hops }),
  });
}

/** Wo die Geschichte auf der Karte spielt */
export type WolkenschlossStory = {
  /** die Federn an ihrem Platz: Feld → Feder */
  readonly federn: ReadonlyMap<string, Feder>;
  /** wo jede Feder liegt */
  readonly federAt: Readonly<Partial<Record<Feder, Point>>>;
  /** die vier Kissen unter den Glocken: Feld → Kennung der Glocke (`glocke-1` bis `glocke-4`, von oben nach unten) */
  readonly kissen: ReadonlyMap<string, string>;
  /** die Mitte jedes Kissens (zwischen seinen vier Feldern) je Glocke, in der Reihe der Kennungen */
  readonly glocken: readonly {
    readonly id: string;
    readonly mitte: readonly [number, number];
    readonly cells: readonly Point[];
  }[];
};

export const key = (p: readonly [number, number]) => `${p[0]},${p[1]}`;
/** Die Mitte einer Liste von Feldern (nicht leer) */
const mitteOf = (cells: readonly (readonly [number, number])[]): [number, number] => [
  cells.reduce((a, p) => a + p[0], 0) / cells.length,
  cells.reduce((a, p) => a + p[1], 0) / cells.length,
];
const MEMO = new WeakMap<World, WolkenschlossStory>();
const NONE: WolkenschlossStory = { federn: new Map(), federAt: {}, kissen: new Map(), glocken: [] };

/** Welche Feder an einem Feld `f` im Plan liegt: im Hof die vom Hof, in den Türmen links die vom Sternenzimmer, rechts die von der Harfe, im Saal die vom Balkon */
export function federOf(floor: string, c: number): Feder | undefined {
  if (floor === 'schlosshof') return 'hof';
  if (floor === 'glockensaal') return 'balkon';
  if (floor === 'tuerme') return c <= 14 ? 'stern' : 'harfe';
  return undefined;
}

/** Die Kissen im Plan: je vier Felder `g`, zu Kissen zusammengefasst (von oben nach unten, dann von links) */
export function kissenPlan(): [number, number][][] {
  const cells = planCells(WOLKENSCHLOSS_PLACE, 'glockensaal', KISSEN);
  const seen = new Set<string>();
  const out: [number, number][][] = [];
  for (const [c, r] of [...cells].sort((a, b) => a[1] - b[1] || a[0] - b[0])) {
    if (seen.has(key([c, r]))) continue;
    const group = cells.filter(([c2, r2]) => c2 >= c && c2 <= c + 1 && r2 >= r && r2 <= r + 1);
    for (const g of group) seen.add(key(g));
    out.push(group);
  }
  return out;
}

/** Die Orte der Geschichte im gebauten Wolkenschloss (ohne Glockensaal keine; je Welt einmal gerechnet) */
export function wolkenschlossStory(world: World): WolkenschlossStory {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const map = placeMap(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE);
  if (!map || !world.insides?.get('wolkenschloss')) return NONE;
  // nur wenn der Glockensaal gebaut ist (Schritt d): sein Kissen ist dann begehbar
  const probe = planCells(WOLKENSCHLOSS_PLACE, 'glockensaal', KISSEN)[0];
  if (!probe || world.realm(...map('glockensaal', ...probe)) !== 'wolkenschloss') return NONE;
  const federn = new Map<string, Feder>();
  const federAt: Partial<Record<Feder, Point>> = {};
  for (const f of WOLKENSCHLOSS_PLANS)
    for (const [c, r] of planCells(WOLKENSCHLOSS_PLACE, f.id, FEDER)) {
      const feder = federOf(f.id, c);
      if (!feder) continue;
      const p = map(f.id, c, r);
      federn.set(key(p), feder);
      federAt[feder] = p;
    }
  const kissen = new Map<string, string>();
  const glocken = kissenPlan().map((group, i) => {
    const id = `glocke-${i + 1}`;
    const cells = group.map(([c, r]) => map('glockensaal', c, r));
    for (const p of cells) kissen.set(key(p), id);
    return { id, mitte: mitteOf(cells), cells };
  });
  const out: WolkenschlossStory = { federn, federAt, kissen, glocken };
  MEMO.set(world, out);
  return out;
}

/** Die Kuschelwand: die neutrale Geheimwand mit dem Plan des Wolkenschlosses, gespeichert in `packs.wolkenschloss.geheim` */
const KUSCHEL_WALLS = geheimWalls({
  region: 'wolkenschloss',
  pack: 'wolkenschloss',
  place: WOLKENSCHLOSS_PLACE,
  plans: [KUSCHELWAND],
  who: 'kuschelwand',
});

/** Der Geheimweg des gebauten Wolkenschlosses auf der Karte (ohne Innenraum keiner; je Welt einmal gerechnet) */
export const kuschelOf: (world: World) => readonly Geheim[] = KUSCHEL_WALLS.of;
/** Offene Kuschelwände aus dem Spielstand: Kennung und Takt des Aufgehens */
export const kuschelOpen = KUSCHEL_WALLS.open;

/** Die Reihe der Zonen auf dem Hauptweg */
const ZONEN = WOLKENSCHLOSS_PLANS.map((f) => f.id);
/** Die Zonen des Schlosses, in denen das Federvögelchen wohnt (nicht auf den Wolkenwegen) */
export const VOGEL_ZONEN: ReadonlySet<string> = new Set(ZONEN.slice(1));

/** Die Felder einer Treppe in der Zone `zone`, die in die Zone `to` führt (auf der Karte) */
function stairTo(world: World, zone: string, to: string): Point[] {
  const map = placeMap(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE);
  const stair = WOLKENSCHLOSS_STAIRS.find((s) => s.floors.includes(zone) && s.floors.includes(to));
  if (!map || !stair) return [];
  return planCells(WOLKENSCHLOSS_PLACE, zone, stair.ch).map(([c, r]) => map(zone, c, r));
}

/** Die Mitte einer Treppe von `zone` nach `to` auf der Karte (ohne Treppe undefined): ein Ziel des Federvögelchens */
function stairMitte(world: World, zone: string, to: string): [number, number] | undefined {
  const cells = stairTo(world, zone, to);
  return cells.length ? mitteOf(cells) : undefined;
}

const dist = (a: readonly [number, number], b: readonly [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const nearest = <T extends { at: readonly [number, number] }>(me: Point, xs: readonly T[]): T | undefined =>
  [...xs].sort((a, b) => dist(me, a.at) - dist(me, b.at))[0];

/** Ein Ziel des Federvögelchens: Feld (Kennung) und Lage auf der Karte (Mitte zwischen Feldern) */
export type VogelZiel = { readonly id: string; readonly at: readonly [number, number] };

/**
 * Wo das Federvögelchen gerade sitzt (rein, aus dem Stand): nur in Schloss, Türmen und Saal. Mit einer Feder in der Hand
 * im Saal beim nächsten Kissen ohne Feder, sonst an der Treppe hinauf zum Saal; ohne Feder bei der nächsten Feder in
 * Jonas' Zone, sonst an der Treppe dorthin, wo noch eine liegt (erst hinauf, dann hinab). Hängen alle, sitzt es im Saal
 * auf der ersten Glocke; anderswo ist es dann nicht da
 */
export function vogelZiel(s: Pick<State, 'player' | 'packs' | 'thing'>, world: World): VogelZiel | undefined {
  const me: Point = [s.player.x, s.player.y];
  if (world.realm(...me) !== 'wolkenschloss') return undefined;
  const zone = zoneOf(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE, me);
  if (!zone || !VOGEL_ZONEN.has(zone)) return undefined;
  const story = wolkenschlossStory(world);
  if (!story.glocken.length) return undefined;
  const st = geschichteOf(s.packs);
  const stairZiel = (to: string): VogelZiel | undefined => {
    const at = stairMitte(world, zone, to);
    return at && { id: `treppe:${zone}:${to}`, at };
  };
  const i = ZONEN.indexOf(zone);
  const toward = (target: string): VogelZiel | undefined => {
    const j = ZONEN.indexOf(target);
    if (j === i) return undefined;
    return stairZiel(ZONEN[j > i ? i + 1 : i - 1]!);
  };
  const held = heldFeder(s);
  if (held) {
    if (zone !== 'glockensaal') return toward('glockensaal');
    const frei = story.glocken.filter((g) => !st.glocken[g.id]).map((g) => ({ id: `kissen:${g.id}`, at: g.mitte }));
    return nearest(me, frei);
  }
  const liegen = FEDER_ARTEN.filter((f) => !hangs(st, f) && story.federAt[f]);
  const hier = liegen
    .filter((f) => ZONE_DER_FEDER[f] === zone)
    .map((f) => ({ id: `feder:${f}`, at: story.federAt[f]! }));
  const next = nearest(me, hier);
  if (next) return next;
  const deeper = liegen.find((f) => ZONEN.indexOf(ZONE_DER_FEDER[f]) > i);
  const lower = liegen.find((f) => ZONEN.indexOf(ZONE_DER_FEDER[f]) < i);
  const there = deeper ?? lower;
  if (there) return toward(ZONE_DER_FEDER[there]);
  if (zone === 'glockensaal' && story.glocken[0])
    return { id: `glocke:${story.glocken[0].id}`, at: story.glocken[0].mitte };
  return undefined;
}

/**
 * Wo ein Ziel des Federvögelchens liegt, aus seiner Kennung (für den Hüpfer vom vorigen Ziel) und in welcher Zone;
 * unbekannt: undefined
 */
export function zielAt(world: World, id: string): { at: readonly [number, number]; zone: string } | undefined {
  const story = wolkenschlossStory(world);
  const [kind, a, b] = id.split(':');
  if (kind === 'feder' && isFeder(a)) {
    const at = story.federAt[a];
    return at && { at, zone: ZONE_DER_FEDER[a] };
  }
  if (kind === 'kissen' || kind === 'glocke') {
    const g = story.glocken.find((x) => x.id === a);
    return g && { at: g.mitte, zone: 'glockensaal' };
  }
  if (kind === 'treppe' && a && b) {
    const at = stairMitte(world, a, b);
    return at && { at, zone: a };
  }
  return undefined;
}

/** Das Federvögelchen je Takt: neues Ziel → hüpfen (von, seit); nah heran → einmal je Ziel tschilpen */
function vogelTick(s: State, world: World, events: GameEvent[]) {
  const st = geschichteOf(s.packs);
  const ziel = vogelZiel(s, world);
  if (!ziel) {
    if (st.vogel !== undefined) written(s, without(without(st, 'vogel'), 'von'));
    return;
  }
  let next = st;
  if (st.vogel !== ziel.id) {
    next = { ...without(st, 'von'), vogel: ziel.id, hops: s.tick, ...(st.vogel !== undefined && { von: st.vogel }) };
    written(s, next);
  }
  if (next.sang === ziel.id) return;
  const spot: Point = [Math.floor(ziel.at[0]), Math.floor(ziel.at[1])];
  const me: Point = [s.player.x, s.player.y];
  if (stepsOnFoot(world, 'wolkenschloss', me, spot, VOGEL_NAH) === undefined) return;
  written(s, { ...next, sang: ziel.id });
  events.push({ type: 'innenwesen', x: spot[0], y: spot[1], who: 'vogel', act: 'antwort' });
}

/**
 * Auf ein Kissen getreten: Die Glocke darüber läutet. Mit einer Feder in der Hand und ohne Feder an der Glocke fliegt
 * die Feder hinauf (von nun an ihre Glocke, sie klingt in ihrem Ton); hängen dann alle vier, spielt das Schloss das
 * Wolkenlied, und draußen bleibt das Andenken
 */
function ring(s: State, st: WolkenschlossGeschichte, glocke: string, at: Point, events: GameEvent[]) {
  const held = heldFeder(s);
  const hang = held && !st.glocken[glocke] ? held : undefined;
  if (hang) delete s.thing;
  const glocken = hang ? { ...st.glocken, [glocke]: hang } : st.glocken;
  const next: WolkenschlossGeschichte = { ...st, glocken, auf: glocke, klang: { ...st.klang, [glocke]: s.tick } };
  const done = next.fertig === undefined && liedReady(next);
  written(s, done ? { ...next, fertig: s.tick } : next);
  const ton = glocken[glocke];
  events.push({ type: 'innenwesen', x: at[0], y: at[1], who: ton ? `glocke:${ton}` : 'glocke', act: 'antwort' });
  if (!done) return;
  // das Ende: das Wolkenlied, der Regenbogen über dem Saal, draußen das Andenken
  s.packs = markKeepsake(s.packs, 'wolkenschloss');
  events.push({ type: 'innenwesen', x: at[0], y: at[1], who: 'lied', act: 'antwort' });
}

/**
 * Je Takt (wach): erst aufräumen (`wolkenschlossSettle`, auch die Kuschelwand); dann im Wolkenschloss: auf einer Feder
 * nehmen, auf einem Kissen läuten (einmal je Hineintreten), das Federvögelchen
 */
export function wolkenschlossGeschichteTick(s: State, world: World, events: GameEvent[]) {
  wolkenschlossSettle(s);
  KUSCHEL_WALLS.settle(s);
  if (s.ride || world.realm(s.player.x, s.player.y) !== 'wolkenschloss') return;
  const story = wolkenschlossStory(world);
  if (!story.glocken.length) return;
  const me: Point = [s.player.x, s.player.y];
  const here = key(me);
  const feder = story.federn.get(here);
  if (feder && !hangs(geschichteOf(s.packs), feder) && s.thing !== thingOf(feder)) {
    s.thing = thingOf(feder);
    events.push({ type: 'innenwesen', x: me[0], y: me[1], who: `feder:${feder}`, act: 'antwort' });
  }
  const st = geschichteOf(s.packs);
  const glocke = story.kissen.get(here);
  if (glocke && st.auf !== glocke) ring(s, st, glocke, me, events);
  else if (!glocke && st.auf !== undefined) written(s, without(st, 'auf'));
  vogelTick(s, world, events);
}

/** Vor dem Schritt der Figur im Wolkenschloss: in die Kuschelwand (gibt nach, danach hindurch). true: Der Zug ist erledigt */
export function wolkenschlossMeet(s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || s.deck || cmd.tap || world.realm(s.player.x, s.player.y) !== 'wolkenschloss') return false;
  return KUSCHEL_WALLS.meet(s, world, cmd, events);
}

/** Ist die Kuschelwand ganz offen (zum Takt `tick`)? */
export const kuschelSlid = (packs: Readonly<Record<string, unknown>>, tick: number): boolean =>
  KUSCHEL_WALLS.slid(packs, KUSCHELWAND.id, tick);

/**
 * Die Regeln drinnen samt Geschichte: zuerst die Kuschelwand, dann wie immer (`rules`: Tür, Treppen, Wesen, Pusteln); im
 * Takt erst alles andere, dann die Geschichte. Raus und Mond-Knopf bleiben, wie sie sind
 */
export function withWolkenschlossGeschichte(rules: InsideRules): InsideRules {
  return {
    ...rules, // was sonst noch dazugehört, etwa „Ecke mitnehmen“ (`corner`, #336 R1)
    meet: (s, world, cmd, events) => wolkenschlossMeet(s, world, cmd, events) || rules.meet(s, world, cmd, events),
    raus: rules.raus,
    ...(rules.mond && { mond: rules.mond }),
    tick: (s, world, events) => {
      rules.tick?.(s, world, events);
      if (!s.sleeping) wolkenschlossGeschichteTick(s, world, events);
    },
  };
}
