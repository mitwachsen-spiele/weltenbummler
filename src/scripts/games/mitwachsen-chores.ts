// Handgriffe von Mitwachsen – rein und ohne DOM: Beeren pflücken, Fische fangen, Leuchtpilze sammeln, Wasser schöpfen
// und alles in die Tröge der Wiese bringen. Immer gleich: hineinlaufen, tragen, hineinlaufen. Korb (Rücken), Netz (linke
// Hand) und Eimer (rechte Hand, in der Grotte eine Kanne) trägt die Figur gleichzeitig, jeder Trog nimmt nur das Seine;
// der Korb trägt immer nur eine Sorte, Beeren oder Leuchtpilze. Seit #217 Aufgabe 3 die Oase der Wüstenwelt: Datteln an
// den Dattelpalmen und Kaktusfeigen an den Kakteen kommen in denselben Korb (wachsen aber langsam nach wie die Äpfel,
// eine Frucht nach der anderen, mitwachsen-apfel-zeit.ts), der Schöpfrad-Brunnen füllt die Kanne, Futtertrog und
// Wasserbecken am Zeltbett zeigen, ob sie voll sind.
// Spezifikation: docs/specs/mitwachsen.md (Regeln 3a und 3b, Abschnitt „Sammeln in der Grotte“)

import { fromKey } from '../../lib/games/chunks';
import type { RegionId } from '../../data/games/mitwachsen';
import type { OasisFruit } from '../../data/games/mitwachsen-oase';
import { fruitPicked, isPicked } from './mitwachsen-apfel-zeit';
import type { PackEvent } from './mitwachsen-pack-types';
import type { Cell } from './mitwachsen-cell';
import type { World } from './mitwachsen-world';

export const REGROW = 300; // Takte, bis an einem Busch neue Beeren hängen, in einer Fischkiste neue Fische liegen und in einem Pilzbeet neue Leuchtpilze stehen (30 s)

/** Was die Figur trägt und was gerade leer ist (Teil des Zustands der Regeln) */
export type Hands = {
  tick: number;
  picked: Record<string, number>; // leere Büsche, Fischkisten und Pilzbeete: "x,y" → Takt des Leerens; volle Pilzschale und volle Steintröge der Grotte: Takt des Füllens
  basket: boolean; // Korb mit Beeren auf dem Rücken
  apples?: boolean; // im Korb liegen Äpfel von der Krone des Riesenbaums statt Beeren (#161 Aufgabe B4; dasselbe Tragen)
  fruit?: OasisFruit; // im Korb liegen Datteln oder Kaktusfeigen aus der Oase statt Beeren (#217 Aufgabe 3; dasselbe Tragen)
  packs?: Record<string, unknown>; // Zustand der Pakete: Die Schlange der gepflückten Früchte der Oase liegt dort
  shrooms: boolean; // Korb mit Leuchtpilzen auf dem Rücken (nie zugleich mit Beeren)
  fish: boolean; // Netz mit Fischen in der linken Hand
  bucket: boolean; // Eimer mit Wasser in der rechten Hand
  animals: readonly { id: string; mode: string; realm: RegionId }[];
};

export type ChoreEvent =
  | { type: 'pick'; x: number; y: number; apple?: true; fruit?: OasisFruit } // Beeren gepflückt (`apple`: Äpfel oben auf der Krone, #161 B4; `fruit`: Datteln oder Feigen der Oase)
  | { type: 'catch'; x: number; y: number } // Fische ins Netz gefangen
  | { type: 'gather'; x: number; y: number } // Leuchtpilze aus dem Beet in den Korb gesammelt
  | { type: 'regrow'; x: number; y: number; apple?: true } // neue Beeren am Busch, neue Fische in der Kiste, neue Pilze im Beet; Pilzschale oder Steintrog wieder leer (`apple`: neue Äpfel in einem Nest auf der Krone)
  | {
      type: 'feed';
      food: 'berries' | 'fish' | 'pilze';
      ids: string[];
      x: number;
      y: number;
      apple?: true;
      fruit?: OasisFruit;
    } // Futter in Trog (x, y), Eisschale oder Pilzschale: diese Tiere freuen sich (`apple`: es waren Äpfel; `fruit`: Früchte der Oase)
  | { type: 'fill'; x: number; y: number } // Eimer am Wasser (oder Kanne an der Tropfquelle) gefüllt
  | { type: 'pour'; ids: string[]; x: number; y: number }; // Wasser in den Wassertrog oder Steintrog (x, y): diese Tiere der Wiese freuen sich

/**
 * Nach diesen Ereignissen sieht ein Feld anders aus (Busch, Fischkiste oder Pilzbeet leer bzw. wieder voll, Pilzschale
 * oder Steintrog voll bzw. wieder leer, Schneehaufen um eine Kugel gewachsen, Leuchtpilz der Grotte geweckt,
 * Kristalltürmchen gewachsen): Die 3D-Ansicht baut sein Stück neu.
 * Ausdrücklich aufgezählt, damit ein neues Ereignis mit Feld nicht unbemerkt Stücke neu bauen lässt. Äpfel gepflückt
 * oder nachgewachsen (`apple`, #161 B4) baut nichts neu: Die Apfelnester sind Körper oben auf der Krone (RideBody.deck),
 * kein Schmuck eines Felds; das Stück unter dem Riesenbaum ist eines der schwersten der Welt. Futter mit Äpfeln im Trog
 * dagegen schon (der Trog ist voll).
 */
const RESHAPES = new Set(['pick', 'catch', 'gather', 'regrow', 'snowman', 'feed', 'pour', 'caveshroom', 'cavetower']);
export const reshapes = (e: {
  type: string;
  apple?: boolean;
}): e is Extract<
  ChoreEvent | PackEvent,
  { type: 'pick' | 'catch' | 'gather' | 'regrow' | 'snowman' | 'feed' | 'pour' | 'caveshroom' | 'cavetower' }
> => RESHAPES.has(e.type) && !(e.apple && (e.type === 'pick' || e.type === 'regrow'));

/** Wohin die Ereignisse gehen (die Liste der Regeln, die auch andere Ereignisse enthält) */
type Events = { push(e: ChoreEvent): unknown };

/** Tiere der Wiese, auf der der Trog (x, y) steht: Nur sie freuen sich über Futter und Wasser */
const meadowAnimals = (s: Hands, world: World, x: number, y: number) =>
  s.animals.filter((a) => a.mode === 'home' && a.realm === world.realm(x, y)).map((a) => a.id);

/**
 * Was ein volles Feld beim Hineinlaufen gibt: Busch Beeren (auch der Regenbogenbusch der Wolkenwelt: Regenbogenbeeren in
 * denselben Korb; das Kürbisbeet der Lava-Welt: Kürbisse in denselben Korb, kein neues Tragen), Fischkiste Fische,
 * Pilzbeet Leuchtpilze
 */
const SOURCES = {
  bush: 'pick',
  rainbowbush: 'pick',
  pumpkin: 'pick',
  fishcrate: 'catch',
  shroombed: 'gather',
} as const;
/**
 * Trog, der Futter nimmt, und welches (Wolkentrog der Wolkenwelt: Beeren, vom Regenbogenbusch; Futterkrippe der
 * Lava-Welt: was im Korb liegt, dort Kürbisse)
 */
const BOWLS = {
  trough: 'berries',
  icebowl: 'fish',
  shroombowl: 'pilze',
  cloudtrough: 'berries',
  basaltcrib: 'berries',
  oasentrog: 'berries',
} as const;
/**
 * Pilzschale und Steintrog der Grotte, Wolkentrog und Wolkenschale der Wolkenwelt, Futterkrippe und Steinschale der
 * Lava-Welt zeigen, ob sie voll sind: Gefüllt merkt `picked` den Takt, nach `REGROW` Takten
 * haben die Tiere sie geleert (Ereignis `regrow`), dann kann das Kind sie wieder füllen
 */
const SHOWS_FULL: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>([
  'shroombowl',
  'stonetrough',
  'cloudtrough',
  'cloudbowl',
  'basaltcrib',
  'stonebowl',
  'oasentrog',
  'oasenbecken',
]);
/**
 * Wo der leere Eimer voll wird: am Wasser, an der Tropfquelle der Grotte, am Gieß-Wölkchen der Wolkenwelt, an der
 * Warmquelle der Lava-Welt
 */
const SPRINGS: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>(['dripspring', 'raincloud', 'warmspring', 'brunnen']);
/** Wohin der volle Eimer geleert wird: Wassertrog, Steintrog der Grotte, Wolkenschale der Wolkenwelt, Steinschale der Lava-Welt */
const TROUGHS: ReadonlySet<Cell['deco']> = new Set<Cell['deco']>([
  'watertrough',
  'stonetrough',
  'cloudbowl',
  'stonebowl',
  'oasenbecken',
]);

/** Trägt die Figur dieses Futter (Korb mit Beeren, Netz mit Fisch, Korb mit Leuchtpilzen)? */
const carries = (s: Hands, food: (typeof BOWLS)[keyof typeof BOWLS]) =>
  food === 'berries' ? s.basket : food === 'fish' ? s.fish : s.shrooms;

/** An einem vollen Busch, einer vollen Fischkiste oder einem vollen Pilzbeet: hinein in Korb oder Netz */
function harvest(s: Hands, c: Cell, x: number, y: number, events: Events): boolean {
  const source = c.deco && c.deco in SOURCES ? SOURCES[c.deco as keyof typeof SOURCES] : null;
  if (!source || `${x},${y}` in s.picked) return false;
  s.picked[`${x},${y}`] = s.tick;
  // Der Korb trägt eine Sorte: Was schon darin liegt, macht der neuen Platz (nie ein Hindernis, nichts ist versperrt);
  // Beeren und Pilze nehmen auch den Äpfeln und den Früchten der Oase den Platz (das Netz trägt die Fische daneben)
  if (source !== 'catch') {
    delete s.apples;
    delete s.fruit;
  }
  if (source === 'pick') [s.basket, s.shrooms] = [true, false];
  else if (source === 'catch') s.fish = true;
  else [s.basket, s.shrooms] = [false, true];
  events.push({ type: source, x, y });
  return true;
}

/**
 * Früchte der Oase (#217 Aufgabe 3): An der Dattelpalme Datteln, am Kaktus Kaktusfeigen, wenn dort gerade welche hängen
 * (nicht in der Schlange der Gepflückten, `packs.sand.fruechte`). Sie kommen in den Korb wie Beeren (der Korb trägt eine
 * Sorte: Was darin liegt, macht ihnen Platz); die Stelle stellt sich in die Schlange und wächst langsam nach, nur am Tag,
 * eine nach der anderen (`growFruit` im Takt, mitwachsen-apfel-zeit.ts). Leer versperrt sie wie ein Busch
 */
/** Was zuletzt in den Futtertrog der Oase kam (`packs.sand.trog`, nur fürs Bild): Datteln, wenn nichts oder Kaputtes */
export const fedOf = (packs: Readonly<Record<string, unknown>>): OasisFruit => {
  const sand = packs.sand;
  const t = typeof sand === 'object' && sand !== null ? (sand as Record<string, unknown>).trog : undefined;
  return t === 'feigen' ? 'feigen' : 'datteln';
};
const withSand = (packs: Record<string, unknown>, add: Record<string, unknown>): Record<string, unknown> => ({
  ...packs,
  sand: { ...(typeof packs.sand === 'object' && packs.sand !== null ? packs.sand : {}), ...add },
});
const withFed = (packs: Record<string, unknown>, fruit: OasisFruit): Record<string, unknown> =>
  withSand(packs, { trog: fruit });

/**
 * Wann zuletzt an welchem Brunnen der Oase geschöpft wurde (`packs.sand.rad`: "x,y" und Takt, nur fürs Bild: das Rad
 * dreht dann eine Runde), sonst null. Ein einziger Eintrag, jedes Schöpfen überschreibt ihn; nicht in `picked`, denn der
 * Brunnen ist nie leer, und ein `regrow` danach ließe 3D sein Stück umsonst neu bauen
 */
export const wheelOf = (packs: Readonly<Record<string, unknown>>): { at: string; tick: number } | null => {
  const sand = packs.sand;
  const r = typeof sand === 'object' && sand !== null ? (sand as Record<string, unknown>).rad : undefined;
  if (typeof r !== 'object' || r === null) return null;
  const { at, tick } = r as Record<string, unknown>;
  return typeof at === 'string' && typeof tick === 'number' ? { at, tick } : null;
};

const FRUITS: Partial<Record<NonNullable<Cell['deco']>, OasisFruit>> = {
  dattelpalme: 'datteln',
  kaktusfeige: 'feigen',
};
function gatherFruit(s: Hands, c: Cell, x: number, y: number, events: Events): boolean {
  const fruit = c.deco ? FRUITS[c.deco] : undefined;
  if (!fruit || !s.packs || isPicked(s.packs, x, y)) return false;
  s.packs = fruitPicked(s.packs, x, y);
  [s.basket, s.shrooms, s.fruit] = [true, false, fruit];
  delete s.apples;
  events.push({ type: 'pick', x, y, fruit });
  return true;
}

/** Mit dem passenden Futter in Futtertrog, Eisschale oder Pilzschale: Es kommt hinein, die Tiere der Wiese freuen sich */
function feed(s: Hands, world: World, c: Cell, x: number, y: number, events: Events): boolean {
  const food = c.deco && c.deco in BOWLS ? BOWLS[c.deco as keyof typeof BOWLS] : null;
  if (!food || !carries(s, food)) return false;
  // Beeren (oder Äpfel) und Pilze kommen samt Korb weg, die Fische rutschen in die Schale (das Netz ist leer)
  const apple = food === 'berries' && !!s.apples;
  const fruit = food === 'berries' && !apple ? s.fruit : undefined;
  if (food === 'berries') {
    s.basket = false;
    delete s.apples;
    delete s.fruit;
  } else if (food === 'fish') s.fish = false;
  else s.shrooms = false;
  if (SHOWS_FULL.has(c.deco)) s.picked[`${x},${y}`] = s.tick;
  // der Futtertrog der Oase zeigt, was darin liegt (Datteln, Feigen; Beeren von anderswo sieht er als Datteln)
  if (c.deco === 'oasentrog' && s.packs) s.packs = withFed(s.packs, fruit ?? 'datteln');
  events.push({
    type: 'feed',
    food,
    ids: meadowAnimals(s, world, x, y),
    x,
    y,
    ...(apple && { apple: true as const }),
    ...(fruit && { fruit }),
  });
  return true;
}

/**
 * Die Figur läuft in das Feld (x, y): An einem vollen Busch pflückt sie Beeren in den Korb, an einer vollen Fischkiste
 * fängt sie Fische ins Netz, an einem vollen Pilzbeet hüpfen die Leuchtpilze in den Korb (alle sind danach eine Weile
 * leer). Der Korb trägt nur eine Sorte: Mit Beeren darin tauscht ein volles Pilzbeet sie gegen Pilze, mit Pilzen ein
 * voller Busch sie gegen Beeren. Mit Korb voll Beeren in den Futtertrog, mit Netz in die Eisschale, mit Korb voll Pilzen in die Pilzschale, mit
 * vollem Eimer (in der Grotte der Kanne) in den Wassertrog oder Steintrog: Es kommt hinein, alle Tiere dieser Wiese
 * freuen sich. Mit leerer Hand ans Wasser oder an die Tropfquelle: Sie schöpft einen Eimer voll. Liefert true, wenn der
 * Zug damit erledigt ist (die Figur bleibt stehen); sonst ist das Feld, was es ist (leere Quellen und Tröge versperren
 * wie ein Busch).
 */
export function chore(s: Hands, world: World, x: number, y: number, events: Events): boolean {
  const c = world.cell(x, y);
  if (harvest(s, c, x, y, events) || gatherFruit(s, c, x, y, events) || feed(s, world, c, x, y, events)) return true;
  if (!s.bucket && (c.ground === 'water' || SPRINGS.has(c.deco))) {
    s.bucket = true;
    if (c.deco === 'brunnen' && s.packs) s.packs = withSand(s.packs, { rad: { at: `${x},${y}`, tick: s.tick } }); // sein Rad dreht sich
    events.push({ type: 'fill', x, y });
    return true;
  }
  if (!s.bucket || !TROUGHS.has(c.deco)) return false;
  s.bucket = false;
  if (SHOWS_FULL.has(c.deco)) s.picked[`${x},${y}`] = s.tick;
  events.push({ type: 'pour', ids: meadowAnimals(s, world, x, y), x, y });
  return true;
}

/**
 * Nach `REGROW` Takten hängen am Busch neue Beeren, liegen in der Kiste neue Fische und stehen im Beet neue Pilze, auch
 * nachts; Pilzschale und Steintrog der Grotte sind dann leer gefressen und getrunken. Die Apfelnester oben auf der Krone
 * wachsen anders nach: langsam, nur am Tag, eins nach dem anderen (`growApples`, mitwachsen-apfel-zeit.ts)
 */
export function regrow(s: Hands, events: Events) {
  for (const [k, at] of Object.entries(s.picked))
    if (s.tick - at >= REGROW) {
      delete s.picked[k];
      const [x, y] = fromKey(k);
      events.push({ type: 'regrow', x, y });
    }
}
