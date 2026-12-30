// Die Schwimmer der Wasserwelt (#235 W5 „Tiere“, Konzept „Tiere: 8 Arten zu je 4“) – rein, ohne DOM: Seekuh und Delfin
// leben im See, kommen nie an Land und folgen nicht, wie die Lavaschwimmer der Lava-Welt (worlds/lava/
// mitwachsen-lava-schwimmer.ts). Es gibt kein Tier von ihnen, das umherläuft (`herd` 0 in `REGIONS`); ihr Paket zeichnet
// je vier an festen Stellen (`WASSER.swimmers`: die Seekühe neben der Plankenbrücke, die Delfine vor der Inselspitze und am
// Ende des langen Stegs; mitwachsen-wasser-schwimmer-look.ts) und meldet, wann das Kind sie trifft. Getroffen gilt die
// Kennung des ersten Tiers ihrer Art (`animalId`), wie bei den Tieren an Land: So zeigen Leiste und Album sie farbig.
// - Zu Fuß (`swimShore`, nach jedem Schritt und Takt): Steht die Figur in der Wasserwelt auf dem Ufer, einem Steg oder der
//   Brücke und ist ein Schwimmer einer Art, die sie noch nicht getroffen hat, höchstens `WASSER.swimReach` Felder weit,
//   ist die Art getroffen (Ereignis `wesen` über ihm, gleich gespeichert). Jede feste Stelle liegt in Treffweite eines
//   Felds, auf dem man steht (Plan-Test): So trifft ein Kind jede Art zu Fuß, auch ohne Boot.
// - Vom Boot (`swimPass`, der Haken `Vehicle.pass`, „onTick“ im Konzept, bei jedem Takt unterwegs wie der Lavawal am
//   Topfboot): dieselbe Regel um das Boot statt um die Figur. Vorbereitet für das Glasbodenboot (W8), das ihn nur noch
//   mit seiner Lage im Takt aufruft.
// Glitzi führt zu den Schwimmern, bis sie getroffen sind (`SWIM_SIGHTS`): zum nächsten Feld, von dem aus man sie trifft.
// Kein Gold, kein Zeichen auf der Karte, kein Ton von selbst.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wasserwelt“, Tiere)

import { animalId, type Point } from '../../../../data/games/mitwachsen';
import { WASSER_SWIMMERS } from '../../../../data/games/mitwachsen-wasser';
import { WASSER, type WasserSwimmer } from '../../../../data/games/worlds/wasser/mitwachsen-wasser';
import type { Cell } from '../../mitwachsen-cell';
import type { HeraldEvents, HeraldRules } from '../../mitwachsen-herald';
import { fieldOf, standable } from '../../mitwachsen-reach';
import type { Rider, Vehicle } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import type { World } from '../../mitwachsen-world';
import { WASSER_SPECIES_MARK } from './mitwachsen-wasser-tiere';

/** Die Arten der Schwimmer, in der Reihenfolge der Leiste */
export const SWIM_IDS: readonly WasserSwimmer[] = WASSER_SWIMMERS;
/** Kennung, unter der eine Art der Schwimmer getroffen ist (die des ersten Tiers) */
export const swimmerKey = (species: WasserSwimmer) => animalId('wasser', species);

/**
 * Feld der Wasserwelt [quer, nach Norden] dieser Welt (aus dem Bett im Pfahlhaus und der Richtung des Muscheltors, wie
 * das Raster des Gangs; `fieldOf` aus mitwachsen-reach.ts); undefined ohne Wasserwelt. Die einzige Abbildung im Paket
 * der Wasserwelt: Orte, Fahrzeuge und Rutsche (W6 bis W8) importieren sie von hier, statt sie noch einmal zu bauen
 */
export function wasserField(world: World): ((u: number, v: number) => Point) | undefined {
  const bed = world.homes.wasser?.bed;
  if (!bed || world.realm(...bed) !== 'wasser') return undefined;
  return fieldOf(world, 'wasser', bed, WASSER.bed);
}

/** Ein Schwimmer dieser Welt: Art, der wievielte (1 … 4), sein Feld */
export type Swimmer = { species: WasserSwimmer; n: number; x: number; y: number };

const known = new WeakMap<World, readonly Swimmer[]>();
/** Die acht Schwimmer dieser Welt an ihren festen Stellen (je Welt einmal gerechnet); leer ohne Wasserwelt */
export function swimmersIn(world: World): readonly Swimmer[] {
  const had = known.get(world);
  if (had) return had;
  const at = wasserField(world);
  const out = at
    ? SWIM_IDS.flatMap((species) =>
        WASSER.swimmers[species].map(([u, v], i): Swimmer => {
          const [x, y] = at(u, v);
          return { species, n: i + 1, x, y };
        }),
      )
    : [];
  known.set(world, out);
  return out;
}

/** So lange (Takte zu 0,1 s) grüßt ein Schwimmer beim Treffen (der Delfin springt, die Seekuh hebt den Kopf) */
export const GREET_TICKS = 20;
/**
 * Wer zuletzt gegrüßt hat und zu welchem Takt, je Schwimmer der letzte Gruß (nur Bild, nicht gespeichert; seit #336 R3b
 * mehrere zugleich: Das Tretboot kommt an zwei Seekühen auf einmal vorbei)
 */
let greeted: { species: WasserSwimmer; n: number; tick: number }[] = [];
/** Vergessen, wer gegrüßt hat (für Tests) */
export const forgetGreet = () => {
  greeted = [];
};
/** Ein Schwimmer grüßt zum Takt `tick` (ersetzt seinen letzten Gruß) */
function greet(species: WasserSwimmer, n: number, tick: number) {
  greeted = [...greeted.filter((g) => g.species !== species || g.n !== n), { species, n, tick }];
}
/**
 * Ein Schwimmer grüßt ohne Treffen (#336 R3b: das Tretboot kommt nah an eine Seekuh, sie hebt den Kopf; an einen Delfin
 * hinter den Bojen, er springt), nur Bild
 */
export function greetSwimmer(sw: Pick<Swimmer, 'species' | 'n'>, tick: number) {
  greet(sw.species, sw.n, tick);
}
/** Wie weit (0 … 1) der Gruß dieses Schwimmers zum Takt `tick` (plus `frac`) ist; null: gerade keiner */
export function greetOf(sw: Pick<Swimmer, 'species' | 'n'>, tick: number, frac = 0): number | null {
  const g = greeted.find((e) => e.species === sw.species && e.n === sw.n);
  if (!g || tick < g.tick) return null;
  const p = (tick - g.tick + frac) / GREET_TICKS;
  return p >= 0 && p < 1 ? p : null;
}

/** Ein Schwimmer ist getroffen: Ereignis über seinem Feld (Bild und Ton aus dem Paket, die Spielseite speichert) */
type Met = { type: 'wesen'; x: number; y: number; who: string };

/**
 * Trifft jede Art der Schwimmer, die noch nicht getroffen ist und deren nächster Schwimmer höchstens `WASSER.swimReach`
 * Felder von (x, y) liegt (gleich gespeichert, Ereignis `wesen`); der Schwimmer grüßt
 */
function meetNear(s: { tick: number; met: string[] }, world: World, x: number, y: number, push: (e: Met) => void) {
  for (const species of SWIM_IDS) {
    const who = swimmerKey(species);
    if (s.met.includes(who)) continue;
    const near = swimmersIn(world)
      .filter((w) => w.species === species)
      .map((w) => ({ w, d: Math.hypot(w.x - x, w.y - y) }))
      .filter(({ d }) => d <= WASSER.swimReach)
      .sort((a, b) => a.d - b.d)[0]?.w;
    if (!near) continue;
    s.met = [...s.met, who].sort();
    greet(species, near.n, s.tick);
    push({ type: 'wesen', x: near.x, y: near.y, who });
  }
}

/** Steht man auf diesem Feld der Wasserwelt zu Fuß (Ufer, Steg, Brücke; nie im Wasser, nie auf Festem)? */
const onFoot = (c: Cell, world: World, x: number, y: number) => standable(c) && world.realm(x, y) === 'wasser';

/**
 * Treffen zu Fuß: Steht die Figur in der Wasserwelt auf einem Feld, auf dem man steht, trifft sie jede Art der Schwimmer
 * in Treffweite, auch wenn sie stillsteht. Nicht im Fahrzeug (dort `swimPass`), nicht im Schlaf. Einmal je Art
 */
export function swimShore(
  s: { tick: number; met: string[]; sleeping?: boolean; ride?: unknown; player: { x: number; y: number } },
  world: World,
  events: HeraldEvents,
): void {
  if (s.ride || s.sleeping) return;
  const { x, y } = s.player;
  if (!onFoot(world.cell(x, y), world, x, y)) return;
  meetNear(s, world, x, y, (e) => events.push(e));
}

/**
 * Treffen vom Boot (`Vehicle.pass`, bei jedem Takt unterwegs): dieselbe Regel um das Feld, auf dem das Boot gerade ist
 * (`where`, vom Fahrzeug; undefined: nicht in der Wasserwelt). Für das Glasbodenboot (W8) vorbereitet
 */
export const swimPass =
  (where: (s: Rider, world: World) => Point | undefined): NonNullable<Vehicle['pass']> =>
  (s, world, _from, events) => {
    const p = s.ride && where(s, world);
    if (!p || world.realm(...p) !== 'wasser') return;
    meetNear(s, world, p[0], p[1], (e) => events.push(e));
  };

/**
 * Treffen vom Tretboot (#336 R3a, bei jedem Takt mit dem Kind darin): dieselbe Regel um das Feld unter der Mitte des
 * Boots
 */
export function swimPaddle(
  s: { tick: number; met: string[] },
  world: World,
  x: number,
  y: number,
  events: HeraldEvents,
) {
  if (world.realm(x, y) === 'wasser') meetNear(s, world, x, y, (e) => events.push(e));
}

/** Haken für `rules.herald` des Pakets: nach jedem Schritt und Takt `swimShore`; nie ein Bote, der etwas will */
export const SWIM_RULES: HeraldRules = {
  step: (s, world, _cmd, events) => swimShore(s, world, events),
  meet: () => false,
};

/** Die Felder, auf denen man steht und von denen aus man diesen Schwimmer trifft */
function shoreOf(world: World, sw: Swimmer): Point[] {
  const r = Math.floor(WASSER.swimReach);
  const out: Point[] = [];
  for (let dy = -r; dy <= r; dy++)
    for (let dx = -r; dx <= r; dx++) {
      const [x, y] = [sw.x + dx, sw.y + dy];
      if (Math.hypot(dx, dy) <= WASSER.swimReach && onFoot(world.cell(x, y), world, x, y)) out.push([x, y]);
    }
  return out;
}

/** Farbe des Zeichens einer Begegnung (es steht nie eins da, `marks` ist leer): helles Meerblau, kein Gold */
export const SWIM_MARK = WASSER_SPECIES_MARK;

/**
 * Glitzi führt zu den Schwimmern, bis ihre Art getroffen ist, wie zu den Tieren an Land: zu den Feldern am Ufer, auf
 * Steg und Brücke, von denen aus man sie trifft (das Hinführen nimmt das der Figur nächste). Höchstens ein leiser Ruf je
 * Spieltag mit ihrer eigenen Stimme (`once`)
 */
export const SWIM_SIGHTS: readonly Sight[] = SWIM_IDS.map((species): Sight => ({
  id: `wasser:${species}`,
  cells: (world) => swimmersIn(world).flatMap((sw) => (sw.species === species ? shoreOf(world, sw) : [])),
  once: true,
  done: (s) => s.met.includes(swimmerKey(species)),
  call: (_, [x, y]) => ({ type: 'meet', x, y, voice: species }),
  color: SWIM_MARK,
  marks: () => [],
}));
