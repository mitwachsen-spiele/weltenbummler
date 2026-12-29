// Spielregeln von Mitwachsen als reine Zustandsmaschine – ohne DOM, ohne Timer, ohne Math.random.
// Die Web Component (larmic-mitwachsen.ts) schickt Befehle (`move`, `action`, `tick`) an `step` und reagiert auf die
// Ereignisse, die zurückkommen (Töne, Herzen, Speichern). Zufall kommt aus einer Folge im Zustand.
// Spezifikation: docs/specs/mitwachsen.md

import { bumpEdge, type EdgeEvent } from './mitwachsen-edge';
import { chunkOf } from '../../lib/games/chunks';
import { DIRS, type Dir } from '../../lib/games/front';
import { cycle, hash, nextRandom, pick } from '../../lib/games/rng';
import {
  REGIONS,
  keyOf,
  realmOfAnimal,
  regionAnimalList,
  type GateId,
  type Point,
  type RegionId,
  type SpeciesId,
} from '../../data/games/mitwachsen';
import { STORIES, type StoryId } from '../../data/games/mitwachsen-stories';
import { beyondRing, canStep, canWalk, standHeight, type World } from './mitwachsen-world';
import { holds, wakeRealm } from './mitwachsen-pack';
import { MORNING_FADE, morningSpot, wakeDoors, withoutMorning } from './mitwachsen-stage-door';
import type { Age } from '../../data/games/mitwachsen-stage';
import { scatter, scatterArrivals } from './mitwachsen-scatter';
import { canStay, wildAnimals } from './mitwachsen-wild';
import { chore, regrow, type ChoreEvent } from './mitwachsen-chores';
import { growApples, growErdbeeren, growFruit, growShore } from './mitwachsen-apfel-zeit';
import { homeAt } from './mitwachsen-home';
import { landed, wakePortals, type PortalEvent } from './mitwachsen-travel';
import { RAZE_KEYS, razePortals, type PlatformSide, type RazeEvent } from './mitwachsen-abbau';
import { PORTAL_IDS, type PortalId } from '../../data/games/mitwachsen-portals';
import { sheltering } from './mitwachsen-weather';
import { PENGUIN, atHome, makeWay, meadowSpots, shelterPlaces, windOk, type Home } from './mitwachsen-meadow';
import { comesHome, homeward, ownSpot, restAt, walkHome } from './mitwachsen-arrive';
import { dirTo, freeNear, occupied } from './mitwachsen-free';
import { crossBorder, type BorderEvent, type Mode } from './mitwachsen-border';
import { full, lost, type GuideEvent, type GuideRules, type Heave } from './mitwachsen-guide';
import type { InsideEvent, PackEvent, Ride, RideEvent, WorldRules } from './mitwachsen-pack-types';
import { linkedBy, type MoveCmd, type OnDeck, type RideEngine, type RideRules, type Vehicle } from './mitwachsen-rider';
import type { RideId } from '../../data/games/mitwachsen-rides';
import type { BasketFruit } from '../../data/games/mitwachsen-strand';
import { thingOf } from '../../data/games/mitwachsen-dinge';
import { hooksOf, type HeraldEvent, type HeraldRules, type Work } from './mitwachsen-herald';
import { sightStep, sightsOf, type Lure, type Sight, type SightEvent } from './mitwachsen-sight';
import { dozingOf } from './mitwachsen-preload';
import { listen } from './mitwachsen-listen';
import { restGoal, staysPut } from './mitwachsen-roost';
import { cornered } from './mitwachsen-corner';

export const SLEEP_LOCK = 30; // Takte nach dem Einschlafen, in denen Tasten nicht wecken (3 s)
export const WAKE_GRACE = 15; // Takte nach dem Aufwachen, in denen das Bett nur ein Hindernis ist (1,5 s)
export { REGROW } from './mitwachsen-chores';
export const WILD_RADIUS = 1; // Stücke um die Figur, in denen Tiere der Landschaft unterwegs sind
export const WILD_KEEP = 2; // ab diesem Abstand verschwinden sie wieder (und tauchen später an ihrem Platz auf)

export type { Home } from './mitwachsen-meadow';
export type Animal = {
  id: string;
  species: SpeciesId;
  x: number;
  y: number;
  dir: Dir;
  mode: Mode; // umherlaufen, folgen, auf der Wiese wohnen oder an der Weltgrenze warten (mitwachsen-border.ts)
  home: Home;
  realm: RegionId; // Gegend, zu der das Tier gehört: Zu Hause ist es nur auf der Wiese ihres Betts
  spawn: readonly [number, number];
  rest: number; // Takte bis zum nächsten Schritt beim Umherlaufen
  nap?: true; // ein Bote schläft (Tok, am Abend gekommen; mitwachsen-herald.ts)
  solo?: true; // ohne den, der auf ihm saß (Tok nach Bau 2: Der Maulwurf ist eingezogen; Modell `Species.solo`)
  bench?: true; // wartet am Halt eines Fahrzeugs, bis die Figur wieder nah ist (mitwachsen-border.ts, `BENCH`)
  door?: RegionId; // wartet vor der Tür dieses Innenraums, gleich aus welcher Gegend (#234 P5, mitwachsen-inside-rules.ts)
  buddy?: true; // Begleiter (Glitzi nach dem Glitzerfeuer): zählt nie als Grund zum Schweigen, führt wach statt des Funkelfreunds (mitwachsen-sight.ts)
  aloft?: true; // fliegt (Glitzi neben einem Fahrzeug oder voraus): besetzt kein Feld, das Bild zeichnet sein Paket (`View2D.bodies`)
  aboard?: true; // sitzt mit im Fahrzeug der Figur (Glitzi im Zug, #74; dazu `aloft`): das Bild setzt ihn hinter ihren Sitz
};
export type HomeAnimal = { id: string; species: SpeciesId };

export type State = Omit<Progress, 'position'> & {
  tick: number;
  rng: number;
  player: { x: number; y: number; dir: Dir };
  sleeping: boolean;
  sleptAt: number;
  // Spielstufe der Welt (#234 P2), nur gelesen: Die Spielseite setzt sie aus dem Spielstand und nach dem Umstellen im Menü
  // für Eltern; das Spiel stellt sie nie um, `progressOf` speichert sie nicht. Fehlt sie, gilt 3
  age?: Age;
  wokeAt: number;
  animals: Animal[];
  followers: string[]; // Reihenfolge = Platz in der Kette hinter der Figur
  arrived: readonly [number, number] | null; // Mittelfeld, auf dem die Figur angekommen ist: erst runter, dann wieder rauf (nicht gespeichert)
  picked: Record<string, number>; // Büsche ohne Beeren, leere Fischkisten und Pilzbeete: "x,y" → Takt des Leerens; volle Pilzschale und Steintrog der Grotte: Takt des Füllens (nicht gespeichert)
  dayStart: number; // Takt, an dem der heutige Tag begann (Aufwachen): Das Wetter zählt ab hier, jeder Tag beginnt mit Sonne
  basket: boolean; // Korb mit Beeren auf dem Rücken (nach dem Pflücken, bis zum Futtertrog)
  apples?: boolean; // im Korb liegen Äpfel von der Krone des Riesenbaums statt Beeren (#161 Aufgabe B4; nicht gespeichert)
  fruit?: BasketFruit; // im Korb liegen Datteln oder Kaktusfeigen aus der Oase der Wüste (#217 Aufgabe 3), Kokosnüsse oder Seegras aus der Wasserwelt (#235 W4; nicht gespeichert)
  shrooms: boolean; // Korb mit Leuchtpilzen auf dem Rücken (nach dem Sammeln am Pilzbeet, bis zur Pilzschale; nie zugleich mit Beeren)
  bucket: boolean; // Eimer mit Wasser in der Hand (nach dem Schöpfen, bis zum Wassertrog)
  fish: boolean; // Netz mit Fischen in der linken Hand (nach dem Fangen an der Fischkiste, bis zur Eisschale)
  lamp?: RegionId; // Laterne dieser Gegend in der Hand (Grotte: Kristall-Laterne, Regel im Welt-Paket); bleibt in ihrer Gegend, über Nacht zurück an ihren Platz (nicht gespeichert)
  thing?: string; // Ding eines Geheimorts in der Hand (#255 X4d: eine Zutat der Glutküche, eingetragen vom Paket des Orts, `thingOf` in data/games/mitwachsen-dinge.ts, Regel im Paket); bleibt in seiner Gegend wie die Laterne, über Nacht weg (nicht gespeichert)
  calm: number; // Tag, an dem der Pinguin auf die Schneewiese gezogen ist: an ihm weht kein Pustewind (nicht gespeichert)
  guideDue: number; // verlaufener Pinguin: Takt, ab dem er auftaucht bzw. aufgetaucht ist (nicht gespeichert, mitwachsen-guide.ts)
  ritual: number; // Takt, an dem das Ritual am Eistor beginnt, nach dem Vorspiel (-1: noch nicht; nicht gespeichert, worlds/eis/mitwachsen-ritual.ts)
  heave?: Heave; // Hau-ruck am Höhlentor mit Tok, solange es läuft (nicht gespeichert: ein halb geschobener Stein bleibt zu, worlds/hoehle/mitwachsen-heave.ts)
  still: number; // Takte, die die Figur auf demselben Feld steht: jeder Schritt setzt ihn auf 0 (nicht gespeichert; Torplatte)
  held?: readonly [number, number]; // gespeicherte Position, solange ein Welt-Paket fehlt: bleibt im Spielstand (Abschnitt „Welt-Pakete“)
  ride?: Ride; // laufende Fahrt mit einem Fahrzeug (nicht gespeichert; Regeln aus dem Welt-Paket, `WorldRules.ride`)
  empty?: Ride; // eine Rundfahrt fährt leer ihre Runde zu Ende, nachdem die Figur per Antippen ausstieg (#168 Aufgabe C5; nicht gespeichert)
  deck?: OnDeck; // oben auf der Ebene eines Fahrzeugs (der Seilzug auf die Krone des Riesenbaums, #161 Aufgabe B3; Schritte regelt die Fahr-Engine; nicht gespeichert)
  rideDue: number; // Takt, ab dem das Fahrzeug erscheint, danach: herbeigetrabt bzw. angestoßen (-1: nie; nicht gespeichert)
  nudged?: { id: RideId; at: number }; // zuletzt angestoßenes Fahrzeug, das nicht von selbst erscheint (Zug), und wann (nicht gespeichert)
  docked?: Partial<Record<RideId, 'home' | 'out'>>; // an welchem Halt ein Fahrzeug zuletzt ankam (beide Halte in einer Gegend; nicht gespeichert)
  dozing?: readonly RideId[]; // Fahrzeuge, denen ein Paket zum Fahren fehlt: Sie schlafen am Halt (`dozingOf`, je Befehl; nicht gespeichert)
  snored?: { id: RideId; at: number }; // zuletzt auf einen Druck schnarchendes Fahrzeug und wann (Drossel; nicht gespeichert)
  edgeAt?: number; // Takt der letzten Antwort eines Weltrands (Drossel, mitwachsen-edge.ts; nicht gespeichert)
  laps?: Partial<Record<RideId, number>>; // gewählte Runden je Rundfahrt (Zahlensteine an Funkel; nicht gespeichert, ohne Wahl eine)
  stand?: Partial<Record<RideId, number>>; // an welchem Halt eine Schleife mit Halten steht (Fortschritt, #217 Aufgabe 7; nicht gespeichert)
  fetching?: { id: RideId; until: number }; // Fahrzeug, das leer herbeifährt, und bis wann: so lange steigt niemand ein (der Seilzug, #161 B3; nicht gespeichert)
  alighted?: { id: RideId; at: number }; // Fahrzeug, aus dem die Figur zuletzt ausstieg, und wann (Bild: Tür kurz offen; nicht gespeichert)
  heraldDue: number; // Bote einer Welt (Tok): Takt, ab dem er auftaucht bzw. aufgetaucht ist (-1: nicht fällig; nicht gespeichert, mitwachsen-herald.ts)
  work?: Work; // Bote einer Welt baut (Tok: Bau 1), von Takt bis Takt; solange hüpft die Figur nur (nicht gespeichert, mitwachsen-herald.ts)
  dig?: Work; // der Maulwurf gräbt den Glitzergang der Grubenbahn, von Takt bis Takt; solange hüpft die Figur nur (nicht gespeichert, worlds/grube/mitwachsen-dig.ts)
  lure?: Lure; // Hinführen zu Sehenswürdigkeiten: Versuche, Ruhe, der Funkelfreund (nicht gespeichert, mitwachsen-sight.ts)
  late: boolean; // Abend: Die Uhr des Kinds hat `BED_AT` erreicht (die Komponente setzt es, mitwachsen-tired.ts; nicht gespeichert)
  razing?: { id: PortalId; side: PlatformSide; at: number }; // zuletzt begonnener Abbau einer Plattform und sein Takt (#187 E2, mitwachsen-abbau.ts; nicht gespeichert)
};

/** Was gespeichert wird (und im Zustand steht, bis auf die Position: die hat die Figur) */
export type Progress = {
  met: string[];
  garden: HomeAnimal[];
  openGates: GateId[];
  portals: PortalId[]; // wache Portal-Plattformen (je Portal eine, mit Gegenstück am Bett)
  position: [number, number];
  day: number; // Tage, die die Welt schon erlebt hat (jedes Schlafen zählt einen); Blumen wachsen damit
  heard: StoryId[]; // Geschichten, deren Klangstein schon einmal erklungen ist
  found: string[]; // Sehenswürdigkeiten, die das Kind schon einmal gefunden hat: Sie locken nie wieder (mitwachsen-sight.ts)
  razed: string[]; // abgebaute Portal-Plattformen, je "Portal:Seite" (#187 E2, mitwachsen-abbau.ts): Abgebaut bleibt abgebaut
  // Zustand der Welt-Pakete je Kennung, in ihrem eigenen Format (Eis-Welt: gebaute Schneemänner); der Kern trägt ihn nur,
  // auch solange ein Paket fehlt (`WorldRules` in mitwachsen-pack-types.ts)
  packs: Record<string, unknown>;
};

export type Step = { state: State; events: GameEvent[] };
/** Regeln der geladenen Pakete für `step` (`WorldPack.rules`, `WorldPack.sights`) */
type StepRules = readonly {
  rules?: WorldRules<RideEngine, HeraldRules, Vehicle, InsideRules>;
  sights?: readonly Sight[];
}[];

/**
 * Regeln eines Innenraums (#234 P5) aus seinem Paket (`WorldRules.inside`, neutral in mitwachsen-inside-rules.ts:
 * Pyramide, später der Unterwasser-Teil #235). Hier beim Zustand, weil sie ihn ganz brauchen (Figur, Kette, Wartende,
 * Fahrzeug, Ebene, offene Tore); als Funktions-Eigenschaften, damit der Compiler die Parameter streng prüft.
 * `meet`: vor dem Schritt der Figur; true, wenn der Zug damit erledigt ist (durch die wache Tür hinein, durch die Tür
 * drinnen hinaus, über eine Treppe in die andere Etage). `raus`: der Raus-Knopf (oder Escape) aus jedem Zustand drinnen;
 * true, wenn die Figur danach draußen vor der Tür steht. Beide schreiben in den Zustand und melden `InsideEvent`,
 * wartende Tiere (`wait`) und wieder eingereihte (`rejoin`). `tick` (#234 P9): je Takt, solange die Figur wach ist, die
 * Wesen drinnen (rollen, sich einmal je Besuch melden; neutral in mitwachsen-inside-wesen.ts). `mond` (#234 P10): der
 * Mond-Knopf in der Bett-Blase; true, wenn die Figur jetzt ins Bett ihrer Gegend darf (drinnen, wach, spät): Der Kern
 * legt sie dann schlafen wie im Bett (`sleep`). `corner` (#336 R1, „Ecke mitnehmen“): Zu einer Vierteldrehung (`turn`)
 * das Feld voraus, auf das die Figur erst geht, wenn sie ein Feld zu früh gedreht hat (nur die Lage der Felder, ohne den
 * Zustand zu ändern); null: nur drehen. Ob der Schritt dorthin ein schlichter Schritt ist, prüft der Kern (`cornered` in mitwachsen-corner.ts)
 */
export type InsideRules = {
  meet: (s: State, world: World, cmd: MoveCmd, events: GameEvent[]) => boolean;
  raus: (s: State, world: World, events: GameEvent[]) => boolean;
  tick?: (s: State, world: World, events: GameEvent[]) => void;
  mond?: (s: State, world: World, events: GameEvent[]) => boolean;
  corner?: (s: State, world: World, cmd: MoveCmd) => Point | null;
};
type Explored = (x: number, y: number) => boolean;
type StepCtx = { explored: Explored; guide: GuideRules | undefined; rules: StepRules };
const EVERYWHERE: Explored = () => true;
// move: `fresh` neu gedrückt, `tap` Fahrzeug angetippt, `turn` drinnen nur drehen (mitwachsen-rider.ts); tick: `held`
// Pfeil unten; raus: der Raus-Knopf oder Escape drinnen (#234 P5, `InsideRules.raus` aus dem Paket des Innenraums);
// mond: der Mond-Knopf in der Bett-Blase drinnen (#234 P10, `InsideRules.mond`)
export type Cmd = MoveCmd | { type: 'action' } | { type: 'tick'; held?: boolean } | { type: 'raus' } | { type: 'mond' };
export type GameEvent =
  | { type: 'step'; climb: number }
  | { type: 'bump' }
  | EdgeEvent // die Figur läuft gegen den Rand einer Welt (mitwachsen-edge.ts)
  | { type: 'sing'; id: string; species: SpeciesId; first: boolean }
  | { type: 'follow'; id: string }
  | { type: 'swap'; id: string }
  | { type: 'story'; id: StoryId; first: boolean } // Klangstein angelaufen: Melodie und Geschichte des Ortes
  | { type: 'aside'; id: string; species: SpeciesId } // ein Tier der Wiese macht der Figur Platz
  | { type: 'home'; id: string; species: SpeciesId } // auf der Wiese angekommen
  | { type: 'gate'; id: GateId; at: number } // `at`: Takte, bis die Flügel aufschwingen (nach dem Vorspiel)
  | PortalEvent // Plattformen erwachen, reisen, wieder bereit (mitwachsen-travel.ts)
  | RazeEvent // eine Plattform wird abgebaut (mitwachsen-abbau.ts)
  | ChoreEvent // Handgriffe: pflücken, fangen, nachwachsen, füttern, schöpfen, tränken (mitwachsen-chores.ts)
  | BorderEvent // Weltgrenze am Tor: warten, wieder einreihen, Gegend wechseln (mitwachsen-border.ts)
  | GuideEvent // der verlaufene Pinguin taucht auf und piept (mitwachsen-guide.ts)
  | SightEvent // Hinführen: eine Sehenswürdigkeit ruft, der Funkelfreund erscheint, gefunden (mitwachsen-sight.ts)
  | PackEvent // Regeln einer Welt aus ihrem Paket: Schneehaufen wächst, Eiszapfen klingt (mitwachsen-pack-types.ts)
  | RideEvent // Fahrzeug aus einem Welt-Paket: erscheint, einsteigen, fahren, ankommen (mitwachsen-pack-types.ts)
  | HeraldEvent // Bote einer Welt aus ihrem Paket (Tok): taucht auf, kommt an, ruft, schläft (mitwachsen-herald.ts)
  | InsideEvent // Innenraum (#234 P5): hinein, hinaus, Treppe, raus (mitwachsen-pack-types.ts)
  | { type: 'call' }
  | { type: 'sleep' }
  | { type: 'wake' };

const ALL_DIRS: Dir[] = ['n', 'e', 's', 'w'];
const cheb = (ax: number, ay: number, bx: number, by: number) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));

/**
 * Darf ein Tier einen Schritt nach (tx, ty) gehen? Es bleibt in seinem Zuhause; wer draußen steht (`away`), zieht heim,
 * ein Tier der Wiese dabei nur über die Wiese. Halte und Strecke eines Fahrzeugs meidet es (`ride.blocks`).
 */
function mayWalk(s: State, world: World, a: Animal, away: boolean, tx: number, ty: number, ride?: RideRules): boolean {
  const allowed = away ? a.home.kind !== 'garden' || world.cell(tx, ty).garden === true : atHome(world, a.home, tx, ty);
  return (
    allowed &&
    canWalk(world, s.openGates, a.x, a.y, tx, ty) && // an einer Kante des Weltenpilzes nicht hinab (#298 PZ5)
    !occupied(s, tx, ty) &&
    !ride?.blocks(s, world, a, tx, ty)
  );
}

/** Steht die Figur gleich neben dem Tier, unten bei ihm (nicht oben auf der Krone des Riesenbaums, `deck`)? */
const beside = (s: State, a: Animal) => !s.deck && cheb(a.x, a.y, s.player.x, s.player.y) <= 1;

function random(s: State): number {
  const [v, next] = nextRandom(s.rng);
  s.rng = next;
  return v;
}

// ---------- Aufbau ----------

/** Ein Tier an seinem Platz (Wohnort, Platz auf der Wiese oder in der Landschaft), schaut nach vorn */
const settle = (id: string, species: SpeciesId, [x, y]: Point, mode: Mode, home: Home, realm: RegionId): Animal => ({
  id,
  species,
  x,
  y,
  dir: 's',
  mode,
  home,
  realm,
  spawn: [x, y],
  rest: 5,
});

/**
 * Zustand beim Start: im Bett der Gegend der gespeicherten Position (`wakeRealm`); `age`: die Spielstufe der Welt (aus dem
 * Spielstand, #234 P2), sie entscheidet, ob die Figur in der Bettkammer eines Innenraums aufwacht (#234 P5)
 */
export function initialState(world: World, saved: Partial<Progress> = {}, rngSeed = 1, age?: Age): State {
  const garden = saved.garden ?? [];
  // Nur Tore, die überhaupt aufgehen können, bleiben aus dem Spielstand offen
  const open = (saved.openGates ?? []).filter((id) => !!keyOf(id));
  const animals = placeAnimals(world, open, garden, new Set());
  const [bx, by] = world.homes[wakeRealm(world, open, saved.position, beyondRing, age)].bed;
  const s: State = {
    tick: 0,
    rng: rngSeed >>> 0,
    player: { x: bx, y: by, dir: 's' },
    sleeping: true,
    sleptAt: -SLEEP_LOCK, // die erste Taste weckt sofort
    wokeAt: -WAKE_GRACE,
    animals,
    followers: [],
    met: [...(saved.met ?? [])].sort(),
    garden: [...garden],
    openGates: open,
    // Erwachte Portale und gehörte Steine bleiben, auch wenn die Welt sie gerade nicht kennt (Welt-Paket fehlt)
    portals: (saved.portals ?? []).filter((id) => PORTAL_IDS.includes(id)),
    arrived: null,
    picked: {},
    basket: false,
    shrooms: false,
    bucket: false,
    fish: false,
    day: saved.day ?? 0,
    dayStart: 0,
    heard: (saved.heard ?? []).filter((id) => Object.hasOwn(STORIES, id)),
    found: [...(saved.found ?? [])],
    razed: (saved.razed ?? []).filter((k) => RAZE_KEYS.includes(k)), // auch ohne Paket der Welt bleibt abgebaut
    calm: -1,
    guideDue: -1,
    ritual: -1,
    still: 0,
    rideDue: -1,
    heraldDue: -1,
    late: false,
    packs: { ...saved.packs }, // auch ohne Paket bleibt sein Zustand, wie er ist
    ...(age !== undefined && { age }),
  };
  // Fehlt das Paket der Welt, zu der die Position gehört (hinter einem Tor, das aufgehen kann), wüsste die Welt nicht,
  // ob die Figur dort war: Position behalten
  const pos = saved.position;
  if (pos && REGIONS.some((r) => holds(world, r, pos, beyondRing, open))) s.held = [...pos];
  scatter(s, world, () => random(s)); // jeder Besuch: Die Tiere wohnen woanders
  syncWild(s, world);
  return s;
}

/**
 * Tiere der Gegenden, die noch nicht da sind (`present`): frei umherlaufend an ihrem Wohnort, zu Hause auf der Wiese
 * ihrer Gegend. Ohne das Paket ihrer Welt kennt die Welt weder Wohnort noch Wiese: Dann fehlen sie (noch nicht da), nie
 * getroffen, nie gezeichnet, und bleiben doch im Spielstand.
 */
function placeAnimals(world: World, open: GateId[], garden: HomeAnimal[], present: ReadonlySet<string>): Animal[] {
  const atHomeIds = new Set(garden.map((p) => p.id));
  const animals: Animal[] = [];
  for (const r of REGIONS)
    for (const { id, species } of regionAnimalList(r)) {
      const at = world.spawns.get(id); // die Welt kennt den erreichbaren Wohnort
      // der verlaufene Pinguin wohnt nicht hinter seinem Tor, solange es den Schlüssel hat und zu ist (`lost`)
      // … und wer gerade woanders ist (`World.away`: der erste Maulwurf auf Toks Helm bis Bau 2)
      if (at && !atHomeIds.has(id) && !present.has(id) && !lost(id, open) && !world.away?.has(id))
        animals.push(settle(id, species, at, 'wander', { kind: 'region', region: r.id }, r.id));
    }
  const placed = new Map<RegionId, number>(); // je Gegend: so viele Tiere stehen schon auf ihrer Wiese
  for (const p of garden) {
    const realm = realmOfAnimal(p.id);
    if (present.has(p.id) || !meadowSpots(world, realm).length) continue; // ohne Paket: keine Wiese
    const i = placed.get(realm) ?? 0;
    placed.set(realm, i + 1);
    animals.push(settle(p.id, p.species, cycle(meadowSpots(world, realm), i), 'home', { kind: 'garden' }, realm));
  }
  return animals;
}

/**
 * Ein Welt-Paket kam mitten im Spiel an (`world`: die Welt mit ihm, `World.attach`). Die Tiere seiner Welt ziehen ein,
 * auf ihre Wiese bzw. frei umherlaufend verteilt wie beim Öffnen (`scatter`), aber mit eigenem Zufall aus Seed und Tag:
 * Der Zufall des Spielstands (`rng`) bleibt unberührt, alle anderen Tiere, Wiese, Portale und Nebel bleiben, wie sie
 * sind (Tiere der Landschaft nur, wo sie noch stehen können). Die gehaltene Position braucht es nicht mehr: Die Figur
 * ist, wo sie ist.
 */
export function attachPack(state: State, world: World): State {
  const s: State = { ...state };
  delete s.held;
  s.animals = state.animals.filter((a) => canStay(world, a) && (a.mode !== 'wander' || !world.away?.has(a.id)));
  const fresh = placeAnimals(world, s.openGates, s.garden, new Set(s.animals.map((a) => a.id)));
  s.animals.push(...scatterArrivals(s, fresh, world, s.day)); // verteilt nur die neuen Tiere
  return s;
}

export const progressOf = (s: State): Progress => ({
  met: [...s.met],
  garden: [...s.garden],
  openGates: [...s.openGates],
  portals: [...s.portals],
  position: s.held ? [...s.held] : [s.player.x, s.player.y],
  day: s.day,
  heard: [...s.heard],
  found: [...s.found],
  razed: [...s.razed],
  packs: { ...s.packs },
});

/** Tiere einer Gegend (Kennungen) */
export const regionAnimals = (region: RegionId): string[] =>
  regionAnimalList(REGIONS.find((r) => r.id === region)!).map((a) => a.id);

// ---------- Ein Schritt ----------

/**
 * Ein Befehl. `explored(x, y)` sagt, ob ein Feld schon aus dem Nebel ist (der Nebel gehört der Ansicht): Nur dort
 * erwacht eine Portal-Plattform. Ohne Angabe gilt alles als erkundet. `guide` sind die Regeln des verlaufenen Pinguins
 * (worlds/eis/mitwachsen-lead.ts, aus dem Welt-Paket), die die Ansicht erst hereinreicht, wenn er fällig ist; ohne sie
 * taucht er nicht auf. `rules`: Regeln der Welten aus ihren geladenen Paketen (`WorldPack.rules`, Eis-Welt: Schneemänner;
 * `ride`: die Fahr-Engine, `vehicle`: ein Fahrzeug, mitwachsen-rider.ts; `herald`: der Bote einer Welt, Tok, mitwachsen-herald.ts).
 */
export function step(
  state: State,
  world: World,
  cmd: Cmd,
  explored: Explored = EVERYWHERE,
  guide?: GuideRules,
  rules: StepRules = [],
): Step {
  // drinnen ein Feld zu früh gedreht: erst der Schritt voraus, dann die Drehung (#336 R1, mitwachsen-corner.ts)
  const once = (c: Cmd) => stepOnce(state, world, c, { explored, guide, rules });
  return cornered(state, world, cmd, rules, once) ?? once(cmd);
}

/** Ein Befehl ohne „Ecke mitnehmen“ (`step`), mit dem Übrigen von `step` in `ctx` */
function stepOnce(state: State, world: World, cmd: Cmd, ctx: StepCtx): Step {
  const { explored, guide, rules } = ctx;
  // Flache Kopie: Tiere werden beim Ändern ersetzt, nie verändert – alte Zustände bleiben gültig
  const s: State = {
    ...state,
    player: { ...state.player },
    animals: state.animals.map((a) => ({ ...a })),
    followers: [...state.followers],
    met: [...state.met],
    garden: [...state.garden],
    openGates: [...state.openGates],
    portals: [...state.portals],
    razed: [...state.razed],
    picked: { ...state.picked },
    ride: state.ride && { ...state.ride, greeted: [...state.ride.greeted] },
    empty: copied(state.empty),
  };
  const events: GameEvent[] = [];
  // Stehzeit (Torplatte): Es zählen nur Takte ohne gedrückten Pfeil; jede Eingabe setzt sie auf 0, und nur Eingaben
  // versetzen die Figur (Schritt, Reise, Bett), Takte nie
  s.still = cmd.type === 'tick' && !cmd.held ? s.still + 1 : 0;
  const { ride, herald, meet } = hooksOf(rules); // aus den Paketen: Fahrzeug (fällig, erscheinen, fahren), Bote (Tok)
  // Fehlt einem Fahrzeug ein Paket (Fahr-Engine, Ziel-Gegend), schläft es am Halt (Vorladen, mitwachsen-preload.ts)
  doze(s, dozingOf(rules, world, s));
  if (cmd.type === 'tick') {
    tick(s, world, events, ride);
    ride?.tick(s, world, events);
    insideTick(s, world, events, rules);
  } else if (insideCmd(s, world, cmd, events, rules)) {
    // drinnen (#234 P5): Raus oder eine Vierteldrehung, erledigt
  } else if (s.sleeping) {
    if (cmd.type !== 'move' || !cmd.tap) wake(s, world, events); // Antippen des Fahrzeugs weckt nicht, es steigt nur ein
  } else if (
    cmd.type === 'move' &&
    // Tür hinein und hinaus, Treppe (#234 P5), dann die Haken der Pakete
    !greeted(
      s,
      cmd,
      () => rules.some((r) => r.rules?.inside?.meet(s, world, cmd, events)) || meet(s, world, cmd, events),
    ) &&
    !tapped(s, cmd, events) &&
    !guide?.hold(s, events)
  ) {
    // Ein Schritt (am Fahrzeug: einsteigen, anstoßen, unterwegs winken; in den schlafenden Boten: Er schnarcht; ein
    // Antippen läuft nie, `tapped`; während das Eistor aufgeht, hüpft die Figur stattdessen nur: `hold` in
    // worlds/eis/mitwachsen-ritual.ts)
    const from: Point = [s.player.x, s.player.y];
    move(s, world, cmd.dir, events, rules);
    guide?.meetGuide(s, world, events); // in den führenden Pinguin gelaufen: Er hüpft voraus oder tauscht den Platz
    // Neues Feld: Plattformen (reisen, wieder bereit), dann die Weltgrenze am Tor (warten, wieder einreihen)
    if (s.player.x !== from[0] || s.player.y !== from[1]) {
      landed(s, world, events);
      crossBorder(s, world, from, events);
    }
  } else if (cmd.type === 'action' && !s.ride) {
    // im Fahrzeug: kein Singen, kein Schlafen; oben auf der Krone (`deck`) ruft die Figur nur, die Tiere sind unten
    if (s.deck) events.push({ type: 'call' });
    else action(s, world, events);
  }
  wakePortals(s, world, explored, events); // Portal-Plattformen in der Nähe erwachen (mitwachsen-travel.ts)
  // Plattformen einer Welt, die ihr Fahrzeug verbindet, werden abgebaut, wenn die Figur nah ist (mitwachsen-abbau.ts)
  razePortals(s, world, linkedBy(rules, s), explored, events);
  const kind = kindOf(cmd);
  guide?.guide(s, world, kind, events, explored); // der verlaufene Pinguin taucht auf und führt
  herald.step(s, world, kind, events, explored); // der Bote einer Welt (Tok) taucht auf und wartet
  keepLamp(s, world);
  sightStep(s, world, kind, events, sightsOf(rules)); // Hinführen: Ruf und Funkelfreund, gefunden merken
  return { state: s, events };
}

/** Art des Befehls für die Haken der Pakete: Raus und der Mond-Knopf versetzen die Figur wie ein Schritt (#234 P5, P10) */
const kindOf = (cmd: Cmd) => (cmd.type === 'raus' || cmd.type === 'mond' ? 'move' : cmd.type);

/** Fahrzeuge, denen ein Paket zum Fahren fehlt, schlafen am Halt (`State.dozing`, je Befehl) */
function doze(s: State, dozing: readonly RideId[]) {
  if (dozing.length) s.dozing = dozing;
  else delete s.dozing;
}

/**
 * Befehle drinnen (#234 P5), vor allem anderen: Raus aus einem Innenraum aus jedem Zustand, ohne Rückfrage (die Regeln
 * des Pakets, `InsideRules.raus`; draußen und im Schlaf nichts, weckt nicht); der Mond-Knopf (P10, `InsideRules.mond`)
 * legt die Figur drinnen am Abend ins Bett ihrer Gegend, sonst nichts; eine Vierteldrehung dreht die wache Figur nur
 * (kein Schritt, nicht für Tiere, Tempo und Müdigkeit; im Schlaf weckt sie wie jeder Pfeil). true: erledigt
 */
function insideCmd(s: State, world: World, cmd: Cmd, events: GameEvent[], rules: StepRules): boolean {
  if (cmd.type === 'raus') rules.some((r) => r.rules?.inside?.raus(s, world, events));
  else if (cmd.type === 'mond') {
    if (rules.some((r) => r.rules?.inside?.mond?.(s, world, events))) sleep(s, world, events);
  } else if (cmd.type !== 'move' || !cmd.turn || s.sleeping) return false;
  else s.player.dir = cmd.dir;
  return true;
}

/** Der Takt der Innenräume (#234 P9, `InsideRules.tick` der Pakete): die Wesen drinnen; im Schlaf still */
function insideTick(s: State, world: World, events: GameEvent[], rules: StepRules) {
  if (!s.sleeping) for (const r of rules) r.rules?.inside?.tick?.(s, world, events);
}

/**
 * Die Laterne bleibt in ihrer Gegend: Wer sie verlässt (zu Fuß, mit Portal oder Fahrzeug), hat sie nicht mehr, sie steht
 * wieder auf ihrem Platz. Ebenso ein Ding eines Geheimorts (#255 X4d, `thing`): Es bleibt drinnen
 */
function keepLamp(s: State, world: World) {
  const realm = world.realm(s.player.x, s.player.y);
  if (s.lamp && realm !== s.lamp) delete s.lamp;
  if (s.thing && realm !== thingOf(s.thing)?.realm) delete s.thing;
}

/** Eigene Kopie einer leeren Fahrt (die Fahr-Engine ändert sie je Takt), sonst undefined */
const copied = (r: Ride | undefined): Ride | undefined => r && { ...r };

function tick(s: State, world: World, events: GameEvent[], ride?: RideRules) {
  s.tick++;
  regrow(s, events); // Beeren, Fische und Leuchtpilze wachsen nach, auch nachts
  if (s.sleeping) return; // nachts ist es still
  growApples(s, events); // die Äpfel auf der Krone wachsen nur am Tag nach, langsam und eins nach dem anderen (#168 C3)
  growFruit(s, events); // genauso Datteln und Kaktusfeigen der Oase der Wüste (#217 Aufgabe 3)
  growShore(s, events); // und Kokosnüsse und Seegras der Wasserwelt (#235 W4)
  growErdbeeren(s, events); // und Walderdbeeren des Pilzwalds (#298 PZ3)
  syncWild(s, world);
  // Regnet es auf der Lichtung bzw. weht in der Eis-Welt der Pustewind, gehen die Tiere der Wiese dieser Gegend unter
  // ihren Unterstand: jedes an einen eigenen Platz darunter oder dicht daneben (Riesenpilz bzw. Iglu)
  const t = s.tick - s.dayStart;
  const places = shelterPlaces(world, s.animals, (realm) => sheltering(world.seed, s.day, t, realm, windOk(s)));
  for (const a of s.animals) {
    if (a.mode !== 'wander' && a.mode !== 'home') continue; // folgt, wartet an der Weltgrenze oder führt
    const spot = places.get(a.id);
    const wet = spot !== undefined;
    const goal = spot ?? a.spawn;
    const gap = Math.abs(a.x - goal[0]) + Math.abs(a.y - goal[1]);
    // Gerade heimgekommen oder Regen bzw. Wind: Es läuft zu seinem Platz auf der Wiese bzw. unter dem Dach (im Pilzwald
    // bei Nieselregen auch frei umher unter einen großen Hut, #298 PZ12)
    const arriving = (a.mode === 'home' || wet) && gap > (wet ? 0 : 2);
    if (wet && !arriving) {
      a.rest = Math.max(a.rest, 5); // bleibt im Trockenen bzw. Windstillen
      continue;
    }
    // Steht die Figur daneben, bleibt das Tier stehen und schaut sie an
    if (!arriving && beside(s, a)) {
      a.dir = dirTo(s.player.x - a.x, s.player.y - a.y);
      a.rest = Math.max(a.rest, 5);
      continue;
    }
    if (staysPut(a, world.cell(a.x, a.y), s.late, arriving)) continue; // hängt am Sitzplatz, liegt am Abend im Farn
    // ab und zu ruht es an seinem Ruheplatz oder geht hin (#336 R2: unter der Akazie, an der Säule)
    if (restAt(s, world, a, restGoal(world, a, s, wet), (x, y) => mayWalk(s, world, a, false, x, y, ride))) continue;
    if (--a.rest > 0) continue;
    a.rest = arriving ? 3 : 8 + Math.floor(random(s) * 18);
    if (!arriving && random(s) < 0.3) {
      a.dir = pick(ALL_DIRS, random(s));
      continue;
    }
    // Ein Tier der Wiese, das noch draußen steht (eingezogen, als die Figur nah an der Wiese war), findet selbst hin
    if (walkHome(s, world, a, goal)) continue;
    // Außerhalb des Zuhauses (nach einem Platztausch) zieht es heim, sonst läuft es zufällig
    const away = !atHome(world, a.home, a.x, a.y);
    // zielstrebig heim (außerhalb des Zuhauses) oder zum eigenen Platz auf der Wiese, sonst zufällig
    const order = away || arriving ? toward(s.tick, a, goal) : [pick(ALL_DIRS, random(s))];
    // Im Iglu schlüpft ein Tier an den schon Sitzenden vorbei zu seinem Platz, sonst blieben die hinteren Plätze zu
    // im Iglu an den schon Sitzenden vorbei, auf dem Weg an seinen Platz an Wartenden vorbei
    if (makeWay(s, world, a, order[0], places, arriving)) continue;
    for (const d of order) {
      const [dx, dy] = DIRS[d];
      const tx = a.x + dx,
        ty = a.y + dy;
      a.dir = d;
      if (mayWalk(s, world, a, away, tx, ty, ride)) {
        [a.x, a.y] = [tx, ty];
        break;
      }
    }
  }
}

/**
 * Hat ein Haken der Pakete den Schritt erledigt (`meet`) und stand vor der Figur ein Bote (Tok baut, schnarcht; Glitzi
 * wacht auf), gilt er als getroffen, auch wenn er dabei nicht singt: Wer in ihn hineinläuft, hat ihn getroffen (die Leiste
 * zeigt ihn dann farbig, nicht grau). Der Bote zählt, der vor dem Schritt vor ihr stand (angetippt: `MoveCmd.who`). Liefert, ob erledigt
 */
function greeted(s: State, cmd: MoveCmd, meet: () => boolean): boolean {
  const [dx, dy] = DIRS[cmd.dir];
  const [x, y] = [s.player.x + dx, s.player.y + dy];
  const front = s.animals.find(
    (b) => b.mode === 'herald' && (cmd.tap ? b.id === cmd.who : b.x === x && b.y === y && !b.aloft),
  );
  if (!meet()) return false;
  if (front && !s.met.includes(front.id)) s.met = [...s.met, front.id].sort();
  return true;
}

/**
 * Ein Antippen, das kein Haken der Pakete erledigt hat (wirkt wie Hineinlaufen: einsteigen, Tok baut oder schnarcht):
 * Ist es der Bote (`MoveCmd.who`; sein Paket hat schon geprüft, dass er nah genug ist), singt und hüpft er wie beim
 * Hineinlaufen; sonst nichts. true für jedes Antippen: Die Figur geht nie einen Schritt
 */
function tapped(s: State, cmd: MoveCmd, events: GameEvent[]): boolean {
  const a = cmd.tap && s.animals.find((b) => b.id === cmd.who && b.mode === 'herald');
  if (a) sing(s, a, false, events);
  return !!cmd.tap;
}

/**
 * Die Figur läuft in ein Tier, das ihr folgt oder auf der Wiese wohnt. Ein folgendes Tier tauscht den Platz (umdrehen
 * geht immer). Eines auf der Wiese macht Platz: Es hüpft zur Seite und die Figur geht weiter – so kommt sie auch durch
 * eine volle Wiese. Ist seitlich nichts frei, tauschen beide. Liefert true, wenn der Zug damit erledigt ist.
 */
function meetAnimal(s: State, world: World, animal: Animal, dir: Dir, events: GameEvent[]): boolean {
  const p = s.player;
  const climbable = canStep(world, s.openGates, p.x, p.y, animal.x, animal.y);
  const aside = climbable && animal.mode === 'home' ? asideCell(s, world, animal, dir) : null;
  if (aside) {
    [animal.x, animal.y] = aside;
    animal.dir = dirTo(p.x + DIRS[dir][0] - aside[0], p.y + DIRS[dir][1] - aside[1]); // schaut zur Figur
    animal.rest = Math.max(animal.rest, 8); // bleibt kurz, wo es ist, statt gleich zurückzulaufen
    events.push({ type: 'aside', id: animal.id, species: animal.species });
    return false; // die Figur geht auf das frei gewordene Feld
  }
  // Tauschen: ein folgendes Tier, eines auf dem Weg zur Wiese oder eines, das auf dem Feld der Figur zu Hause ist
  if (climbable && (animal.mode === 'follow' || homeward(world, animal) || atHome(world, animal.home, p.x, p.y))) {
    const [dx, dy] = DIRS[dir];
    [animal.x, animal.y] = [p.x, p.y];
    animal.dir = dirTo(-dx, -dy);
    [p.x, p.y] = [p.x + dx, p.y + dy];
    events.push({ type: 'swap', id: animal.id });
    bringHome(s, world, events);
    return true;
  }
  sing(s, animal, false, events);
  return true;
}

/** Freies Feld neben einem Tier der Wiese, auf das es ausweichen kann: lieber seitlich als weiter geradeaus */
function asideCell(s: State, world: World, a: Animal, dir: Dir): [number, number] | null {
  const sides: Dir[] = dir === 'e' || dir === 'w' ? ['n', 's'] : ['e', 'w'];
  if (random(s) < 0.5) sides.reverse();
  for (const d of [...sides, dir]) {
    const [tx, ty] = [a.x + DIRS[d][0], a.y + DIRS[d][1]];
    if (mayWalk(s, world, a, false, tx, ty)) return [tx, ty];
  }
  return null;
}

const dist = (a: Animal, d: Dir, goal: readonly [number, number]) =>
  Math.abs(a.x + DIRS[d][0] - goal[0]) + Math.abs(a.y + DIRS[d][1] - goal[1]);

/**
 * Richtungen zu `goal`, die nächste zuerst; gleich nahe in wechselnder Reihenfolge (fest aus Takt und Feld, ohne
 * Zufallszahl): Mit fester Reihenfolge pendelte ein Tier vor einem besetzten Feld zwischen zwei Feldern hin und her,
 * statt außen herum zu gehen (#197 H1: ein Ara blieb nach dem Sonnenregen 7 Felder vor seinem Platz)
 */
export function toward(tick: number, a: Pick<Animal, 'x' | 'y'>, goal: readonly [number, number]): Dir[] {
  const tie = (d: Dir) => hash(tick, a.x, a.y, ALL_DIRS.indexOf(d));
  return [...ALL_DIRS].sort((p, q) => dist(a as Animal, p, goal) - dist(a as Animal, q, goal) || tie(p) - tie(q));
}

function move(
  s: State,
  world: World,
  dir: Dir,
  events: GameEvent[],
  packs: readonly { rules?: WorldRules<unknown, unknown, unknown, unknown> }[],
) {
  // oben auf einer Ebene geht nur, wer die Fahr-Engine hat (`deckMove`); kommt ein Schritt hierher, fehlt sie: am Boden
  delete s.deck;
  const p = s.player;
  p.dir = dir;
  const [dx, dy] = DIRS[dir];
  const [tx, ty] = [p.x + dx, p.y + dy];
  const animal = s.animals.find((a) => a.x === tx && a.y === ty && !a.aloft); // wer fliegt, steht nicht im Weg
  if (animal?.mode === 'wander') {
    // Hineinlaufen reicht: Das Tier singt, freut sich und folgt (die Aktionstaste braucht es dafür nicht)
    return sing(s, animal, true, events);
  }
  if (animal && meetAnimal(s, world, animal, dir, events)) return;
  const story = world.cell(tx, ty).story;
  if (story) return listen(s, story, events);
  // Handgriffe: Beeren pflücken, Fische fangen, Pilze sammeln, Wasser schöpfen, in die Tröge der Wiese bringen (mitwachsen-chores.ts)
  if (chore(s, world, tx, ty, events)) return;
  // Regeln der Welten aus ihren Paketen: etwa ein Schneehaufen, der um eine Kugel wächst (worlds/eis/mitwachsen-snowman.ts)
  const move = {
    here: world.cell(p.x, p.y),
    walks: canStep(world, s.openGates, p.x, p.y, tx, ty),
    cell: (x: number, y: number) => world.cell(x, y),
  };
  if (packs.some((r) => r.rules?.bump(s, world.cell(tx, ty), tx, ty, events, move))) return;
  // Ins Bett laufen: Die Figur legt sich schlafen (nicht gleich nach dem Aufwachen, sonst schläft sie aus Versehen ein)
  if (world.cell(tx, ty).deco === 'bed' && s.tick - s.wokeAt >= WAKE_GRACE) return sleep(s, world, events);
  if (!move.walks) {
    // der Rand einer Welt antwortet auf seine Art (mitwachsen-edge.ts), alles andere stößt sanft an
    if (!bumpEdge(s, world.cell(tx, ty), tx, ty, events)) events.push({ type: 'bump' });
    return;
  }
  const climb = standHeight(world, s.openGates, tx, ty)! - standHeight(world, s.openGates, p.x, p.y)!;
  const from: [number, number] = [p.x, p.y];
  p.x = tx;
  p.y = ty;
  events.push({ type: 'step', climb });
  // Gänsemarsch: Jedes folgende Tier rückt auf den Platz seines Vordermanns
  let prev = from;
  for (const id of s.followers) {
    const a = s.animals.find((x) => x.id === id)!;
    const old: [number, number] = [a.x, a.y];
    if (old[0] !== prev[0] || old[1] !== prev[1]) a.dir = dirTo(prev[0] - a.x, prev[1] - a.y);
    a.x = prev[0];
    a.y = prev[1];
    prev = old;
  }
  bringHome(s, world, events);
}

/**
 * Zu Hause: Kommt die Figur nah an die Wiese ums Bett einer Gegend, lösen sich alle folgenden Tiere dieser Gegend
 * zugleich aus der Kette, auch die hinteren; ebenso ein folgendes Tier, das selbst die Wiese seiner Gegend betritt
 * (`comesHome`). Jedes singt, bekommt einen eigenen Platz auf der Wiese, läuft von selbst dorthin und bleibt für immer
 * dort. Auf der Wiese einer anderen Gegend zieht es nicht ein.
 */
function bringHome(s: State, world: World, events: GameEvent[]) {
  for (const id of [...s.followers]) {
    const a = s.animals.find((x) => x.id === id)!;
    if (!comesHome(world, a, s.player)) continue;
    a.mode = 'home';
    a.home = { kind: 'garden' };
    a.rest = 2;
    s.followers = s.followers.filter((f) => f !== id);
    if (!s.garden.some((x) => x.id === id)) s.garden.push({ id, species: a.species });
    if (id === PENGUIN) s.calm = s.day; // heute bleibt es windstill
    ownSpot(world, s.animals, a, random(s)); // ein Platz der Wiese, den noch kein anderes Tier hat
    events.push({ type: 'home', id, species: a.species });
  }
}

function action(s: State, world: World, events: GameEvent[]) {
  const p = s.player;
  const [dx, dy] = DIRS[p.dir];
  const fx = p.x + dx,
    fy = p.y + dy;
  const [bx, by] = homeAt(world, p.x, p.y).bed; // Bett der Gegend, in der die Figur steht
  const isBed = (x: number, y: number) => x === bx && y === by;
  const [nearest] = s.animals
    .filter((a) => cheb(a.x, a.y, p.x, p.y) <= 1)
    .sort((a, b) => Math.abs(a.x - p.x) + Math.abs(a.y - p.y) - (Math.abs(b.x - p.x) + Math.abs(b.y - p.y)));
  const front = s.animals.find((a) => a.x === fx && a.y === fy && !a.aloft);
  if (front) return sing(s, front, true, events);
  const story = world.cell(fx, fy).story;
  if (story) return listen(s, story, events);
  if (isBed(fx, fy)) return sleep(s, world, events);
  // Bett daneben: schlafen, außer ein Tier steht näher als das Bett
  const man = (x: number, y: number) => Math.abs(x - p.x) + Math.abs(y - p.y);
  const bedNear = cheb(p.x, p.y, bx, by) <= 1;
  if (bedNear && (!nearest || man(nearest.x, nearest.y) >= man(bx, by))) return sleep(s, world, events);
  if (nearest) return sing(s, nearest, true, events);
  events.push({ type: 'call' });
}

/** Tier singt. Beim ersten Mal ist es getroffen; mit `follow` folgt es der Figur, wenn es frei umherläuft. */
function sing(s: State, a: Animal, follow: boolean, events: GameEvent[]) {
  const first = !s.met.includes(a.id);
  a.dir = dirTo(s.player.x - a.x, s.player.y - a.y);
  events.push({ type: 'sing', id: a.id, species: a.species, first });
  if (first) s.met = [...s.met, a.id].sort();
  if (follow && a.mode === 'wander') {
    a.mode = 'follow';
    s.followers.push(a.id);
    events.push({ type: 'follow', id: a.id });
  }
}

function sleep(s: State, world: World, events: GameEvent[]) {
  const [bx, by] = homeAt(world, s.player.x, s.player.y).bed; // ins Bett der Gegend, in der die Figur steht
  s.sleeping = true;
  s.day++; // über Nacht wächst die Wiese
  s.sleptAt = s.tick;
  // Folgende und an der Weltgrenze wartende Tiere gehen heim: Tiere der Gegenden an ihren Platz, Tiere der Landschaft
  // tauchen dort später wieder auf
  const waiting = s.animals.filter((a) => a.mode === 'wait').map((a) => a.id);
  for (const id of [...s.followers, ...waiting]) {
    const a = s.animals.find((x) => x.id === id)!;
    a.mode = 'wander';
    delete a.bench;
    delete a.door;
    if (a.home.kind === 'wild') {
      s.animals = s.animals.filter((x) => x.id !== id);
      continue;
    }
    const spot = freeNear(s, world, a.spawn, (x, y) => atHome(world, a.home, x, y), id);
    if (spot) [a.x, a.y] = spot;
  }
  s.followers = [];
  s.arrived = null;
  delete s.lamp; // die Laterne steht über Nacht wieder auf ihrem Platz am Bett
  delete s.thing; // ein Ding eines Geheimorts ist über Nacht weg (#255 X4d)
  delete s.deck; // im Bett ist niemand mehr oben auf der Krone
  s.player = { x: bx, y: by, dir: 's' };
  // Türen der Stufe wachen über Schlaf auf (#234 P2); ein Ort kann eine volle Leiste verlangen (#255 X1e) und dass Jonas
  // draußen schon an einer Stelle war (#255 X5e, gefundene Sehenswürdigkeiten)
  const fullRegions = REGIONS.filter((r) => full(s, r)).map((r) => r.id);
  s.packs = wakeDoors(s.packs, s.age ?? 3, s.openGates, fullRegions, s.found);
  events.push({ type: 'sleep' });
}

function wake(s: State, world: World, events: GameEvent[]) {
  if (s.tick - s.sleptAt < SLEEP_LOCK) return; // wildes Drücken direkt nach dem Einschlafen weckt nicht
  const home = homeAt(world, s.player.x, s.player.y); // die Figur liegt im Bett dieser Gegend
  const spot =
    home.wake.find(([x, y]) => standHeight(world, s.openGates, x, y) !== null && !occupied(s, x, y)) ??
    freeNear(s, world, home.bed, (x, y) => world.cell(x, y).region === home.realm);
  if (!spot) return;
  s.sleeping = false;
  s.wokeAt = s.tick;
  s.dayStart = s.tick; // ein neuer Morgen: Das Wetter des Tages beginnt von vorn (mit Sonne)
  // drinnen (#234 P10) mit Blick hinaus, zur Tür: Dort fällt am Morgen der Sonnenstrahl herein
  s.player = { x: spot[0], y: spot[1], dir: world.insides?.get(home.realm)?.outward ?? 's' };
  scatter(s, world, () => random(s)); // ein neuer Morgen: Die verlorenen Tiere sind woanders unterwegs
  events.push({ type: 'wake' });
  // eine Tür ist über Nacht aufgewacht (#255 K2): Glitzi bringt Jonas mit warmem Abblenden vor sie, aus jedem Bett
  const door = morningSpot(s.packs, s.age ?? 3, world, (p, ok) => freeNear(s, world, p, ok));
  if (!door) return;
  s.player = { x: door.at[0], y: door.at[1], dir: dirTo(door.door[0] - door.at[0], door.door[1] - door.at[1]) };
  s.packs = withoutMorning(s.packs);
  events.push({ type: 'inside', what: 'morgen', region: door.region, fade: MORNING_FADE });
}

/** Tiere der Landschaft in der Nähe der Figur auftauchen lassen, weit entfernte (umherlaufende) vergessen */
function syncWild(s: State, world: World) {
  const [pcx, pcy] = chunkOf(s.player.x, s.player.y);
  s.animals = s.animals.filter((a) => {
    if (a.home.kind !== 'wild' || a.mode !== 'wander') return true;
    return Math.max(Math.abs(a.home.cx - pcx), Math.abs(a.home.cy - pcy)) <= WILD_KEEP;
  });
  const present = new Set([...s.animals.map((a) => a.id), ...s.garden.map((p) => p.id)]);
  for (let cy = pcy - WILD_RADIUS; cy <= pcy + WILD_RADIUS; cy++)
    for (let cx = pcx - WILD_RADIUS; cx <= pcx + WILD_RADIUS; cx++)
      for (const w of wildAnimals(world, cx, cy)) {
        if (present.has(w.id) || occupied(s, w.x, w.y)) continue;
        s.animals.push(settle(w.id, w.species, [w.x, w.y], 'wander', { kind: 'wild', cx, cy }, realmOfAnimal(w.id)));
      }
}
