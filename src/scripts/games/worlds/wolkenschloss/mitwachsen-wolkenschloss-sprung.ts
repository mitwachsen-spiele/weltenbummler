// Das Wolkenschloss von innen – der Sprung und das Pendel-Wölkchen (#255 X5b; Hub-Seite „Das Wolkenschloss“, Springen
// für 3,5 Jahre: „Gesprungen wird nur geradeaus, in Jonas' Blickrichtung, und nur von einer goldenen Kante zu ihrem
// festen Ziel. Ein Tippen, ein Bogen von etwa 0,7 Sekunden, ‚puff‘, Landung. … Jonas kann nie fallen: Der Wulst am Rand
// hält ihn, ohne Kante passiert nichts, jede Kante hat genau ein Ziel. Zurück geht es mit dem Wendepfeil zur Kante auf
// der anderen Seite. Wer nicht springen mag, nimmt ein langsames Pendel-Wölkchen.“) – die Regeln, rein, ohne DOM. Das
// Bild (der Bogen, das Wölkchen, die Töne) liegt in mitwachsen-wolkenschloss-sprung-look.ts.
// - Sprung: Steht Jonas auf einem Feld einer goldenen Hüpfkante (`HUEPFKANTEN`, Zeichen `k`) und drückt einmal geradeaus
//   über die Lücke (in die Richtung der Kante zu ihrem Ziel), steht er danach auf dem Feld gegenüber in derselben Reihe
//   (das Ziel ist selbst die Kante zurück). Drückt er in eine andere Richtung, ist es ein Schritt wie überall (gegen den
//   Wulst: nichts). Kein anderer Weg führt über eine Lücke: Der Himmel ist fest.
// - Pendel-Wölkchen: genauso von einem Halt `P` über dieselbe Lücke zum Halt gegenüber (`PENDEL`), nur langsam: Das
//   Wölkchen schwebt erst heran (`PENDEL_TAKTE.come`), dann trägt es Jonas hinüber (`PENDEL_TAKTE.ride`).
// Während des Bogens und der Fahrt halten die Regeln die Figur fest (jeder Druck wartet, bis sie gelandet ist), das Bild
// führt sie (`carry`, mitwachsen-ride-view.ts). Der Raus-Knopf geht auch dann. Gemerkt wird im Spielstand des Pakets
// (`packs.wolkenschloss.hop`, ersetzt, nie verändert) in Takten (`State.tick`, nach dem Laden wieder 0: ein Hüpfer aus
// einem früheren Laden ist vorbei). Jede Landung klingt (ein Ereignis `innenwesen` mit `who` `huepf-<n>` oder `pendel`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Wolkenschloss: Tür und Zone 1 (#255 X5b)“)

import type { Point } from '../../../../data/games/mitwachsen';
import { DIRS, type Dir } from '../../../../lib/games/front';
import { dirOf } from '../../mitwachsen-inside-look';
import { placeMap } from '../../mitwachsen-inside-zonen';
import type { MoveCmd } from '../../mitwachsen-rider';
import type { GameEvent, InsideRules, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { HUEPFKANTEN, PENDEL, WOLKENSCHLOSS_PLACE, type Sprung } from './mitwachsen-wolkenschloss';
import { WOLKENSCHLOSS_BUILT } from './mitwachsen-wolkenschloss-bau';

/** So viele Takte (100 ms) dauert der Bogen eines Sprungs (Hub-Seite: „ein Bogen von etwa 0,7 Sekunden“) */
export const SPRUNG_TAKTE = 7;
/**
 * Das Pendel-Wölkchen in Takten: so lange schwebt es heran (es wartet mitten in der Lücke), so lange trägt es Jonas
 * hinüber (langsam, gut viermal so lange wie ein Sprung), so lange schwebt es danach zurück in die Mitte (nur Bild)
 */
export const PENDEL_TAKTE = { come: 6, ride: 24, back: 10 } as const;

/** Eine Lücke auf der Karte: Kennung, Art, wievielte Lücke (0, 1: der Ton der Landung), die zwei Seiten */
export type Luecke = {
  readonly id: string;
  readonly kind: 'sprung' | 'pendel';
  readonly n: number;
  /** die zwei Seiten (Kante oder Halt): ihre Felder quer in derselben Reihe und die Richtung über die Lücke */
  readonly sides: readonly [LueckenSeite, LueckenSeite];
};
export type LueckenSeite = { readonly cells: readonly Point[]; readonly dir: Dir };

/** Ein Hüpfer gerade: welche Lücke, Art, von wo nach wo, Richtung, seit welchem Takt */
export type Hop = {
  readonly id: string;
  readonly kind: 'sprung' | 'pendel';
  readonly n: number;
  readonly from: Point;
  readonly to: Point;
  readonly dir: Dir;
  readonly at: number;
};

/** Wie lange die Regeln die Figur bei einem Hüpfer festhalten (Takte) */
export const holdOf = (kind: Hop['kind']): number =>
  kind === 'sprung' ? SPRUNG_TAKTE : PENDEL_TAKTE.come + PENDEL_TAKTE.ride;

const LUECKEN = new WeakMap<object, readonly Luecke[]>();

/** Eine Lücke des Plans auf der Karte (null, wenn ihre Zone nicht gebaut ist oder die Abbildung fehlt) */
function lueckeOf(world: World, s: Sprung, kind: Luecke['kind'], n: number): Luecke | null {
  if (!WOLKENSCHLOSS_BUILT.some((f) => f.id === s.floor)) return null;
  const at = placeMap(world, 'wolkenschloss', WOLKENSCHLOSS_PLACE);
  if (!at) return null;
  const from = s.from.map(([c, r]) => at(s.floor, c, r));
  const to = s.to.map(([c, r]) => at(s.floor, c, r));
  const [f0] = s.from;
  const ahead = f0 && dirOf(at(s.floor, f0[0], f0[1]), at(s.floor, f0[0] + s.look[0], f0[1] + s.look[1]));
  if (!ahead) return null;
  const back: Dir = ({ n: 's', s: 'n', e: 'w', w: 'e' } as const)[ahead];
  return {
    id: s.id,
    kind,
    n,
    sides: [
      { cells: from, dir: ahead },
      { cells: to, dir: back },
    ],
  };
}

/** Die Lücken der gebauten Zonen auf der Karte (Hüpfkanten, dann Pendel-Wölkchen), je Welt einmal; ohne Schloss keine */
export function lueckenOf(world: World): readonly Luecke[] {
  const memo = LUECKEN.get(world);
  if (memo) return memo;
  const out = [
    ...HUEPFKANTEN.map((s, i) => lueckeOf(world, s, 'sprung', i)),
    ...PENDEL.map((s, i) => lueckeOf(world, s, 'pendel', i)),
  ].filter((l): l is Luecke => !!l);
  LUECKEN.set(world, out);
  return out;
}

/** Der Hüpfer aus dem Spielstand (fehlt oder kaputt: undefined) */
export function hopOf(packs: Readonly<Record<string, unknown>>): Hop | undefined {
  const own = packs.wolkenschloss;
  const h = own && typeof own === 'object' ? (own as { hop?: unknown }).hop : undefined;
  if (!h || typeof h !== 'object') return undefined;
  const v = h as Partial<Hop>;
  const pt = (p: unknown): p is Point => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === 'number');
  if (typeof v.at !== 'number' || !pt(v.from) || !pt(v.to) || (v.kind !== 'sprung' && v.kind !== 'pendel'))
    return undefined;
  return v as Hop;
}

/**
 * Wie weit der Hüpfer zum Takt `tick` ist, in Takten seit seinem Beginn (Teil `frac` dazu); undefined: keiner, oder
 * aus einem früheren Laden (sein Takt liegt nach dem jetzigen)
 */
export function hopAge(hop: Hop | undefined, tick: number, frac = 0): number | undefined {
  if (!hop || hop.at > tick) return undefined;
  return tick - hop.at + frac;
}

/** Hält der Hüpfer die Figur gerade fest (Bogen oder Fahrt noch nicht vorbei)? */
export const holding = (s: Pick<State, 'packs' | 'tick'>): boolean => {
  const hop = hopOf(s.packs);
  const age = hopAge(hop, s.tick);
  return age !== undefined && age < holdOf(hop!.kind);
};

/** Den Hüpfer in den Spielstand schreiben (der übrige Spielstand des Pakets bleibt) */
function written(s: State, hop: Hop) {
  const own = s.packs.wolkenschloss;
  s.packs = { ...s.packs, wolkenschloss: { ...(own && typeof own === 'object' ? own : {}), hop } };
}

/** Ist die Figur im Wolkenschloss? */
const inside = (s: State, world: World) => world.realm(s.player.x, s.player.y) === 'wolkenschloss';

/**
 * Vor dem Schritt der Figur (`InsideRules.meet`): Hält ein Hüpfer sie noch, wartet der Druck (erledigt). Steht sie auf
 * einer Kante oder einem Halt und drückt geradeaus über die Lücke, hüpft sie (oder das Pendel-Wölkchen holt sie) aufs
 * Feld gegenüber in derselben Reihe, mit Blick weiter in diese Richtung. true, wenn der Zug damit erledigt ist
 */
export function sprungMeet(s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || s.sleeping || !inside(s, world)) return false;
  if (holding(s)) return true;
  if (cmd.tap || cmd.turn) return false; // angetippt oder nur gedreht: kein Hüpfer
  for (const l of lueckenOf(world))
    for (const [k, side] of l.sides.entries()) {
      if (side.dir !== cmd.dir) continue;
      const i = side.cells.findIndex(([x, y]) => x === s.player.x && y === s.player.y);
      const other = l.sides[k === 0 ? 1 : 0];
      const to = other.cells[i];
      if (i < 0 || !to) continue;
      const from: Point = [s.player.x, s.player.y];
      Object.assign(s.player, { x: to[0], y: to[1], dir: cmd.dir });
      s.arrived = null;
      written(s, { id: l.id, kind: l.kind, n: l.n, from, to, dir: cmd.dir, at: s.tick });
      const who = l.kind === 'sprung' ? `huepf-${l.n}` : 'pendel';
      events.push({ type: 'innenwesen', x: to[0], y: to[1], who, act: 'antwort' });
      return true;
    }
  return false;
}

/** Die Regeln drinnen samt Sprung und Pendel-Wölkchen: zuerst der Hüpfer, dann alles andere (`rules`) */
export function withSprung(rules: InsideRules): InsideRules {
  return {
    ...rules,
    meet: (s, world, cmd, events) => sprungMeet(s, world, cmd, events) || rules.meet(s, world, cmd, events),
  };
}

/** Für Tests: ein Schritt in Richtung `dir` von `p` */
export const stepFrom = ([x, y]: Point, dir: Dir): Point => [x + DIRS[dir][0], y + DIRS[dir][1]];
