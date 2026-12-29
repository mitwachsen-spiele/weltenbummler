// Pyramide von innen – die Geschichte des Pharaos (#234 P11; Konzeptseite „Kurz für dich“: „Der kleine Pharao ist müde
// und traurig, weil seine Sonne ausgegangen ist. Skarabäen rollen kleine Sonnenkugeln durch die Gänge. Jonas nimmt eine
// mit, wie die Laterne, und bringt sie in einen Spiegelraum. Ein Lichtstrahl macht den nächsten Gang hell, und der bleibt
// hell. Drei Sonnenstücke auf drei Etagen lassen die Sonne in der Grabkammer wieder leuchten. Der Pharao gähnt, lächelt
// und schläft ein. Oben öffnet sich ein Lichtschacht.“; „Ein Besuch dauert 5 bis 10 Minuten, die ganze Pyramide braucht
// 3 bis 5 Besuche an mehreren Tagen“; „Am Ende des Pharao-Abenteuers geht es durch den Lichtschacht oben hinaus: Glitzi
// trägt Jonas in einem kurzen, sanften Flug zur Tür“).
// - Sonnenkugel: Läuft Jonas in einen Skarabäus (er zirpt, P9), gibt der ihm eine Sonnenkugel in die Hand, solange noch
//   ein Spiegel dunkel ist und er keine trägt. Er trägt sie wie die Kristall-Laterne der Grotte (`State.lamp`): Sie bleibt
//   in der Pyramide, draußen und über Nacht ist sie wieder beim Skarabäus (die Regel des Kerns).
// - Spiegel: Je Etage hängt einer an der Wand am Ende eines langen Gangs. Läuft Jonas mit der Kugel hinein, leuchtet er
//   auf, und ein Lichtstrahl macht den Gang davor hell; der Spiegel bleibt hell, das ist ein Sonnenstück. Ohne Kugel
//   glänzt er nur.
// - Sonne: Sind alle drei Spiegel hell und läuft Jonas in den müden Pharao (er gähnt, P9), leuchtet die Sonnenscheibe auf
//   seinem Sarkophag wieder; er lächelt und schläft ein, und neben dem Sarkophag fällt Licht durch einen Schacht herab.
// - Flug: Tritt Jonas in den Lichtschacht, trägt Glitzi ihn hinaus vor die Tür (`insideFly`, langes warmes Abblenden).
// Alles bleibt im Spielstand des Pakets (`packs.pyramide.sonne`): helle Spiegel bleiben hell, die Sonne bleibt an. Nichts
// davon ist nötig, nichts eilt, nichts geht verloren. Wo es sie gibt (Spiegel, Sonnenscheibe, Lichtschacht) steht hier;
// Bild und Ton: mitwachsen-pyramide-sonne-look.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Geheimgänge und die Geschichte des Pharaos (#234 P11)“)

import type { Point } from '../../../../data/games/mitwachsen';
import type { Dir } from '../../../../lib/games/front';
import { DIRS } from '../../../../lib/games/front';
import { insideFly } from '../../mitwachsen-inside-rules';
import type { MoveCmd } from '../../mitwachsen-rider';
import type { GameEvent, InsideRules, State } from '../../mitwachsen-state';
import type { World } from '../../mitwachsen-world';
import { dirOf, geheimMeet, geheimSettle, type PlanCell } from './mitwachsen-pyramide-geheim';
import { planToMap } from './mitwachsen-pyramide-wegweiser';

/**
 * Ein Spiegel im Plan: Etage, die beiden Wandfelder, an denen er hängt (`wall`), die Felder davor (`from`, je eins zu
 * einem Feld der Wand) und wie weit der Lichtstrahl von dort den Gang hinab reicht (`beam`, Felder je Reihe, weg von der
 * Wand)
 */
export type SpiegelPlan = {
  readonly floor: string;
  readonly wall: readonly PlanCell[];
  readonly from: readonly PlanCell[];
  readonly beam: number;
};

/**
 * Die drei Spiegel, einer je Etage, nah am Skarabäus der Etage, am Ende eines langen Gangs von 2 Feldern: in der Halle
 * an der Westwand, der Strahl macht den Gang vor der Treppe in den Irrgarten hell; im Irrgarten am Westende des unteren
 * Gangs (unter dem blauen Flügel), der Strahl läuft auf der unteren Ebene bis vor die Rampe zum grünen Flügel; in der
 * Grabkammer oben links, der Strahl macht den linken Weg hinab in die Vorkammer hell
 */
export const SPIEGEL: readonly SpiegelPlan[] = [
  {
    floor: 'halle',
    wall: [
      [0, 3],
      [0, 4],
    ],
    from: [
      [1, 3],
      [1, 4],
    ],
    beam: 22,
  },
  {
    floor: 'irrgarten',
    wall: [
      [1, 24],
      [1, 25],
    ],
    from: [
      [2, 24],
      [2, 25],
    ],
    beam: 22,
  },
  {
    floor: 'grabkammer',
    wall: [
      [2, 1],
      [3, 1],
    ],
    from: [
      [2, 2],
      [3, 2],
    ],
    beam: 20,
  },
];

/**
 * Die Sonnenscheibe im Deckel des Sarkophags (Mitte im Plan der Grabkammer, Spalte, Zeile; „oben“ im Bild nach Süden,
 * zum Pharao und zur Treppe) und der Lichtschacht daneben (vier Felder Boden, oben rechts neben der Bahn des Skarabäus)
 */
export const SONNE = { floor: 'grabkammer', disc: [11.5, 6], shaft: [14, 2] } as const;
/** Die Felder des Lichtschachts im Plan (2 × 2 ab `SONNE.shaft`) */
export const SHAFT: readonly PlanCell[] = [0, 1].flatMap((dr) =>
  [0, 1].map((dc): PlanCell => [SONNE.shaft[0] + dc, SONNE.shaft[1] + dr]),
);

/** Ein Spiegel auf der Karte: Etage, Wand, Felder davor, Richtung in die Wand, die hellen Felder des Strahls */
export type Spiegel = {
  readonly floor: string;
  readonly wall: readonly Point[];
  readonly from: readonly Point[];
  readonly into: Dir;
  /** die hellen Felder je Reihe, vom Spiegel weg (Reihe 0 vor `from[0]`, Reihe 1 vor `from[1]`) */
  readonly beam: readonly (readonly [Point, Point])[];
};

/** Sonnenscheibe und Lichtschacht auf der Karte: Mitte der Scheibe, ihre Richtung, die Felder des Schachts */
export type SonneAt = { readonly disc: Point; readonly faces: Dir; readonly shaft: readonly Point[] };

type Story = { readonly spiegel: readonly Spiegel[]; readonly sonne: SonneAt | null };
const MEMO = new WeakMap<World, Story>();

/** Spiegel, Sonnenscheibe und Lichtschacht der gebauten Pyramide (ohne Innenraum keine; je Welt einmal gerechnet) */
export function storyOf(world: World): Story {
  const memo = MEMO.get(world);
  if (memo) return memo;
  const way = world.insides?.get('pyramide');
  const map = way && planToMap(way);
  const spiegel: Spiegel[] = [];
  let sonne: SonneAt | null = null;
  if (map) {
    for (const p of SPIEGEL) {
      const [f0, f1] = [p.from[0]!, p.from[1]!];
      const [w0] = [p.wall[0]!];
      const into = dirOf(map(p.floor, ...f0), map(p.floor, ...w0));
      if (!into) continue;
      const away: PlanCell = [f0[0] - w0[0], f0[1] - w0[1]];
      const beam: [Point, Point][] = [];
      for (let k = 0; k < p.beam; k++)
        beam.push([
          map(p.floor, f0[0] + away[0] * k, f0[1] + away[1] * k),
          map(p.floor, f1[0] + away[0] * k, f1[1] + away[1] * k),
        ]);
      spiegel.push({
        floor: p.floor,
        wall: p.wall.map(([c, r]) => map(p.floor, c, r)),
        from: p.from.map(([c, r]) => map(p.floor, c, r)),
        into,
        beam,
      });
    }
    const [dc, dr] = SONNE.disc;
    const faces = dirOf(map(SONNE.floor, 11, 5), map(SONNE.floor, 11, 6));
    if (faces) sonne = { disc: map(SONNE.floor, dc, dr), faces, shaft: SHAFT.map(([c, r]) => map(SONNE.floor, c, r)) };
  }
  const out = { spiegel, sonne };
  MEMO.set(world, out);
  return out;
}

/**
 * Was von der Geschichte geschafft ist: helle Spiegel (je Etage) und ob die Sonne wieder leuchtet (seit Takt `sonne`);
 * dazu das Feld, von dem aus ein Spiegel zuletzt geantwortet hat (`still`, „x,y“): Solange die Figur dort steht und
 * weiter hineindrückt, bleibt er still (einmal je Annäherung wie die Wesen, sonst klänge ein gehaltener Pfeil im Takt)
 */
export type SonneState = { readonly hell: readonly string[]; readonly sonne?: number; readonly still?: string };

/** Der Stand der Geschichte aus dem Spielstand (fehlt oder kaputt: nichts geschafft) */
export function sonneOf(packs: Readonly<Record<string, unknown>>): SonneState {
  const own = packs.pyramide;
  const v = own && typeof own === 'object' ? (own as { sonne?: unknown }).sonne : undefined;
  if (!v || typeof v !== 'object') return { hell: [] };
  const { hell, sonne, still } = v as { hell?: unknown; sonne?: unknown; still?: unknown };
  const floors = Array.isArray(hell) ? hell.filter((f): f is string => typeof f === 'string') : [];
  return {
    hell: floors,
    ...(typeof sonne === 'number' && { sonne }),
    ...(typeof still === 'string' && { still }),
  };
}

/** Leuchtet die Sonne wieder? */
export const sunLit = (packs: Readonly<Record<string, unknown>>) => sonneOf(packs).sonne !== undefined;

/** Den Stand der Geschichte ersetzen (der übrige Spielstand des Pakets bleibt) */
function written(s: State, next: SonneState) {
  const own = s.packs.pyramide;
  s.packs = { ...s.packs, pyramide: { ...(own && typeof own === 'object' ? own : {}), sonne: next } };
}

/** Sind noch Spiegel dunkel? */
const darkLeft = (world: World, st: SonneState) => storyOf(world).spiegel.some((m) => !st.hell.includes(m.floor));

const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];

/**
 * Vor dem Schritt: in einen Spiegel (glänzt; mit Kugel leuchtet er auf und bleibt hell) oder, wenn die Sonne leuchtet,
 * in den Lichtschacht (Glitzi trägt Jonas hinaus). true: Der Zug ist erledigt
 */
export function sonneMeet(s: State, world: World, cmd: MoveCmd, events: GameEvent[]): boolean {
  if (s.ride || s.deck || cmd.tap) return false;
  const [dx, dy] = DIRS[cmd.dir];
  const me: Point = [s.player.x, s.player.y];
  const target: Point = [me[0] + dx, me[1] + dy];
  const story = storyOf(world);
  const st = sonneOf(s.packs);
  if (st.sonne !== undefined && story.sonne?.shaft.some((p) => same(p, target))) return insideFly(s, world, events);
  const here = `${me[0]},${me[1]}`;
  for (const m of story.spiegel) {
    if (cmd.dir !== m.into || !m.from.some((p, k) => same(p, me) && same(m.wall[k]!, target))) continue;
    s.player.dir = cmd.dir;
    const lights = s.lamp === 'pyramide' && !st.hell.includes(m.floor);
    if (st.still === here && !lights) return true; // drückt noch dagegen: still
    events.push({ type: 'innenwesen', x: target[0], y: target[1], who: 'spiegel', act: 'antwort' });
    if (lights) {
      delete s.lamp; // die Kugel geht in den Spiegel
      written(s, { ...st, hell: [...st.hell, m.floor], still: here });
      events.push({ type: 'innenwesen', x: target[0], y: target[1], who: 'sonnenstueck', act: 'antwort' });
    } else written(s, { ...st, still: here });
    return true;
  }
  if (st.still !== undefined) {
    // weg vom Spiegel (oder anderswohin): beim nächsten Hineinlaufen antwortet er wieder
    written(s, { hell: st.hell, ...(st.sonne !== undefined && { sonne: st.sonne }) });
  }
  return false;
}

/**
 * Nach dem Schritt, aus den Antworten der Wesen (P9): Ein Skarabäus gibt eine Sonnenkugel, solange noch ein Spiegel
 * dunkel ist und Jonas keine trägt; der Pharao bekommt seine Sonne wieder, sobald alle Spiegel hell sind. Gelesen wird
 * ab dem Ereignis `from`
 */
export function sonneAnswers(s: State, world: World, events: GameEvent[], from = 0) {
  for (const e of events.slice(from)) {
    if (e.type !== 'innenwesen' || e.act !== 'antwort') continue;
    const st = sonneOf(s.packs);
    if (e.who === 'skarabaeus' && !s.lamp && darkLeft(world, st)) {
      s.lamp = 'pyramide';
      events.push({ type: 'innenwesen', x: e.x, y: e.y, who: 'kugel', act: 'antwort' });
    }
    if (e.who === 'pharao' && st.sonne === undefined && !darkLeft(world, st) && storyOf(world).sonne) {
      written(s, { ...st, sonne: s.tick });
      const at = storyOf(world).sonne!.disc;
      events.push({ type: 'innenwesen', x: Math.round(at[0]), y: Math.round(at[1]), who: 'sonne', act: 'antwort' });
    }
  }
}

/**
 * Die Regeln drinnen samt Geheimgängen und Geschichte (`WorldRules.inside` der Pyramide): zuerst Käferwand, Spiegel und
 * Lichtschacht, dann wie immer (Tür, Treppen, Wesen; `rules`), danach, was die Antworten der Wesen für die Geschichte
 * heißen. Raus, Mond-Knopf und der Takt der Wesen bleiben, wie sie sind
 */
export function withGeschichte(rules: InsideRules): InsideRules {
  return {
    ...rules, // was sonst noch dazugehört, etwa „Ecke mitnehmen“ (`corner`, #336 R1)
    meet: (s, world, cmd, events) => {
      if (world.realm(s.player.x, s.player.y) === 'pyramide') {
        if (geheimMeet(s, world, cmd, events) || sonneMeet(s, world, cmd, events)) return true;
      }
      const from = events.length;
      const done = rules.meet(s, world, cmd, events);
      if (events.length > from && world.realm(s.player.x, s.player.y) === 'pyramide')
        sonneAnswers(s, world, events, from);
      return done;
    },
    raus: rules.raus,
    ...(rules.mond && { mond: rules.mond }),
    tick: (s, world, events) => {
      geheimSettle(s);
      rules.tick?.(s, world, events);
    },
  };
}
