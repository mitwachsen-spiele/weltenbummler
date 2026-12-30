// Glitzi kommt – rein, ohne DOM: der Bote der Wolkenwelt im Welt-Paket der Wolkenwelt (`WorldRules.herald`,
// mitwachsen-herald.ts), Lieferung 3 des Plans docs/games/wolkenwelt.md (Teil A „Nach dem Schlafen passiert etwas“,
// „Sonderfälle“). Kann er kommen (Wolkentor zu, sein Schlüssel im Spiel: nach der Höhlenwelt, nur mit dem Schalter
// `WOLKEN_LIVE`) und hat das Kind in allen Gegenden, die es erreicht, jede Art getroffen (`allMet`, „getroffen genügt“),
// wird er beim nächsten Einschlafen in irgendeinem Bett fällig: gespeichert `packs.fahrt.wolken = { stage: 'faellig' }`
// und das Bett `packs.wolken.bett` (mitwachsen-wolken-save.ts); eine Sternschnuppe zieht auf den Platz neben dem Bett
// (`appear`). Schläft das Kind zur „ins Bett“-Zeit ein (`late`), kommt er schlafend (`schlaeft`) und wacht erst am
// nächsten echten Spieltag auf (`wakeRides` als Haken `dawn`). Beim Aufwachen liegt er eingerollt auf seinem Wolkenkissen
// am Platz des Gasts neben dem Bett der Gegend, in der die Figur ist (`GUEST`, besetzt: das nächste freie Feld),
// und schnarcht Glitzerwölkchen. Läuft die Figur in ihn hinein oder tippt ihn an, niest er Glitzer, wacht auf und
// trillert (`wake`, Stufe `bereit`, gleich gespeichert, goldener Sattel); schläft er seit dem Abend, schnarcht er nur.
// Wach flattert er der Figur zu Fuß hinterher, höchstens `FOLLOW` Felder hinter ihr, über Brücken, durch offene Tore
// und Gänge (Ausnahme von der Weltgrenze, nur für ihn); auf einer Torplatte, einem Gleis oder einer Plattform bleibt er
// nie stehen (darüber hinweg flattert er nur); ist sie weiter als
// `LOST` Felder weg oder findet er keinen Weg (etwa nach einer Reise mit der Plattform), ist er gleich wieder neben ihr.
// Wartet sie, pustet er etwa alle 20 s einen leisen Glitzerpuff (`call`). Läuft sie in den wachen Glitzi, tauscht er den
// Platz mit ihr: Er steht nie im Weg. Schläft das Kind woanders ein, liegt er beim Aufwachen an diesem Bett (`bett` wird
// überschrieben), solange das Tor zu ist. Nach dem Laden liegt er wieder am Bett der Gegend der Figur. Gespeichert wird
// nie, wo er steht. Das Glitzerfeuer am Wolkentor regelt mitwachsen-glitzer.ts. Seit Lieferung 4 teilen sich Bote und
// Fahrzeug (mitwachsen-flight.ts) den einen Glitzi, und genau eine Stelle entscheidet, wer ihn zeigt (`saddled`): Wach und
// bereit liegt er mit Sattel auf seinem Wolkenkissen am Bett; dann ist er das Fahrzeug (kein Wesen unter den Tieren), die
// Figur steigt ein und fliegt zur Bucht des Wolkentors. Geht sie weiter als `STAY` Felder vom Kissen weg, steht er auf und
// flattert hinterher (Wesen, ohne Sattel zu zeigen); kommt sie zurück ans Kissen (`BACK`), legt er sich wieder hin. Nach
// der Landung steht er als Wesen neben der Torplatte. Seit #33 bleibt er nach dem Glitzerfeuer als Begleiter (`buddy`,
// die Stufe des Begleiters: gespeichert `offen`, später `fest`; ein Stand aus Lieferung 4 ist damit schon Begleiter, ohne
// Migration) in allen Welten: Er liegt am Platz des Gasts neben dem Bett, in dem zuletzt geschlafen wurde (`bett`, nach
// dem Laden dort, wo die Figur aufwacht), schläft mit ihr und wacht seit #73 mit ihr auf (`rise`); wach und nah an Bett
// oder Kissen (`atBed`) ist er das Fahrzeug (mitwachsen-flight.ts, `buddyRoute`, seit #47 von Bett zu Bett), weiter weg
// folgt er ohne Sattel (`solo`). Seit #47 übernimmt er das Bett, an dessen Kissen die Figur mit ihm ankommt (seit #52 an
// jedem Bett, `SHUTTLE`; geflogen: `landed` in mitwachsen-flight.ts, zu Fuß: `arrive`). Seit #73 setzt er sich sofort
// hin, wenn die Figur mit ihm an einem Bett steht: morgens, nach einer Landung und zu Fuß, damit sie gleich losfliegen
// kann (Antippen steigt erst 3 s nach dem Aussteigen ein, `RideSpec.tapCalm`; wer aus Versehen aufsitzt, steigt wie bei
// jedem Fahrzeug mit einem Pfeil in den ersten 2 s wieder ab).
// Fährt die Figur mit einem anderen Fahrzeug, fliegt er nebenher (`aloft`, besetzt kein Feld, das Bild zeichnet sein
// Paket) und landet am Halt; fährt es durch einen Tunnel (`RideSpec.tunnel`), sitzt er seit #74 im Zug mit darin
// (`aboard`, dazu `aloft`: das Bild setzt ihn hinter ihren Sitz) und steigt am Ziel mit ihr aus (landet neben ihr in
// ihrer Gegend, in der Höhlenwelt wie zurück auf der Lichtung); bei einer Runde durch einen Tunnel (Funkel, `loop`: Start
// gleich Ziel) wartet er am Halt (`bench`), bis die Figur wieder nah ist. Führt der Funkelfreund zu Neuem, fliegt er an dessen Stelle voraus (`Friend.by`,
// mitwachsen-sight.ts) und landet danach wieder bei ihr. Steht sie oben auf der flachen Krone des Riesenbaums (`deck`,
// #161 Aufgabe B3), fliegt er neben ihr, statt unten zu landen.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Die Wolkenwelt“, Glitzi kommt)

import { DIRS } from '../../../../lib/games/front';
import { animalId, keyInPlay, type Point, type RegionId } from '../../../../data/games/mitwachsen';
import { RAINBOW_SOFT } from '../../../../data/games/mitwachsen-wolken';
import { RIDES, type RideId } from '../../../../data/games/mitwachsen-rides';
import { OPENING, PACE, allMet } from '../../mitwachsen-guide';
import type { HeraldEvents as Events, HeraldRules, Heralded } from '../../mitwachsen-herald';
import { dirTo, freeNear, occupied } from '../../mitwachsen-free';
import type { MoveCmd } from '../../mitwachsen-rider';
import type { Sight } from '../../mitwachsen-sight';
import { key, TAP_REACH } from '../../mitwachsen-ride-kit';
import { rank, rideOf, withRide, type RideEntry } from '../../mitwachsen-ride-save';
import { canStep, standHeight, type World } from '../../mitwachsen-world';
import { AFAR, choose, clear, legOf } from './mitwachsen-flight-way';
import { bettOf, withBett } from './mitwachsen-wolken-save';

/** Glitzi unter den Wesen: ein Gast aus der Wolkenwelt (wie Tok `hoehle:tok`) */
export const DRACHE = animalId('wolken', 'drache');
/** Sein Eintrag im Spielstand der Fahrzeuge (`packs.fahrt.wolken`): als Fahrzeug fliegt er erst ab Lieferung 4 */
export const RIDE: RideId = 'wolken';
/** So weit (Felder, Schachbrett) bleibt er hinter der Figur, wenn er ihr folgt */
export const FOLLOW = 3;
/** Weiter weg (oder ohne Weg zu ihr): Er ist gleich wieder neben ihr */
export const LOST = 10;
/**
 * Wach am Kissen: Geht die Figur weiter weg vom Kissen (Felder, Schachbrett, oder in eine andere Gegend) und weiter als
 * `BACK` vom Bett, flattert er hinterher
 */
export const STAY = 5;
/**
 * Folgt er und steht die Figur so nah an Kissen oder Bett (#73: auch auf der anderen Seite des Betts), legt er sich
 * sofort darauf (mit Sattel, als Fahrzeug)
 */
export const BACK = 3;
/** Wartet die Figur, pustet er höchstens so oft einen leisen Glitzerpuff (20 s) */
export const PUFF_EVERY = 200;
/**
 * Die Betten, deren Bett er übernimmt, wenn die Figur mit ihm an ihrem Kissen ankommt (#47: Pendel Lichtung ↔
 * Wolkenwelt; seit #52 auch Gletschertal und Grotte, von dort fliegt er bis ans Wolkenbett)
 */
export const SHUTTLE: readonly RegionId[] = ['lichtung', 'wolken', 'eis', 'hoehle'];
/** So nah am Bett (Felder, Schachbrett) liegt sein Wolkenkissen höchstens */
export const BEDSIDE = 4;
/**
 * Platz des Gasts am Bett, relativ zum Bett (im Raster der Karte wie `HOMES`): rechts daneben, ein Feld nach hinten, auf
 * der anderen Seite als der Futtertrog (links vorn); gleich für jedes Bett. Eigene Angabe im Paket statt eines Felds in
 * `HOMES`, damit die Welt des Kindes ohne Schalter bleibt, wie sie war (Fingerabdruck der Betten)
 */
export const GUEST: Point = [3, -1];
/**
 * Zur guten Nacht im Kachelofen-Bett der Lava-Welt (#96, Aufgabe 10) legt er sich ans Fußende, zwei Felder vor das Bett
 * (davor liegt ein Platz zum Aufwachen), und deckt sich mit einem Flügel zu (`wingBodies`, mitwachsen-drache-look.ts);
 * in den anderen Betten bleibt sein Platz der des Gasts
 */
export const FOOT: Point = [0, 2];

type Walker = Heralded['animals'][number];
type Cmd = 'move' | 'action' | 'tick';
type Explored = (x: number, y: number) => boolean;
/** Was er vom Hinführen sieht (mitwachsen-sight.ts, `State.lure`): wohin der Freund gerade führt und wer an seiner Stelle */
type Led = Heralded & { lure?: { friend?: { x: number; y: number; at: Point; by?: string } } };
const STEPS = Object.values(DIRS);
const cheb = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/**
 * Kann Glitzi kommen? Das Wolkentor ist zu, sein Schlüssel im Spiel (`keyInPlay`: nach der Höhlenwelt, nur mit dem
 * Schalter) und jede Art der erreichten Gegenden getroffen (`allMet`). Fällig wird er erst beim nächsten Einschlafen
 */
export const dracheWanted = (s: Pick<Heralded, 'openGates' | 'met'> & Partial<Pick<Heralded, 'garden'>>): boolean =>
  !s.openGates.includes('wolken') && keyInPlay('wolken', s.openGates) && allMet(s, OPENING.wolken);

/** Sein Eintrag (undefined: noch nicht da; ab `offen` ist er durch das Tor geflogen) */
export const dracheOf = (packs: Readonly<Record<string, unknown>>): RideEntry | undefined => rideOf(packs)[RIDE];

/**
 * Ist er Begleiter (#33)? Ab dem Glitzerfeuer (Stufe `offen`, später `fest`) bleibt er in allen Welten; die neue Stufe
 * des Verhaltens braucht keinen neuen Wert im Spielstand, ein Stand aus Lieferung 4 ist schon Begleiter
 */
export const buddy = (e: RideEntry | undefined): boolean => rank(e?.stage) >= rank('offen');

/** Liegt er schlafend auf dem Kissen? Bis man ihn weckt (`faellig`), seit dem Abend (`schlaeft`) und im Schlaf der Figur */
const napping = (s: Pick<Heralded, 'sleeping'>, e: RideEntry) => s.sleeping || e.stage === 'faellig' || !!e.schlaeft;

/**
 * Darf er auf diesem Feld stehen? Nie auf einer Torplatte, einem Gleis, einer Plattform oder dem Startplatz der
 * Dünenrutsche (#217 Aufgabe 6: dort liegt die Schale, die lockt; er stünde davor und deckte sie zu) oder der
 * Muschelrutsche (#235 W7), nie unter der Rinne der Hutrutsche (#298 PZ8: ihre Brücke über der Rampe; ihr Startplatz ist
 * ein Feld des Huts des Weltenpilzes und hier nicht zu erkennen)
 */
const fits = (world: World, x: number, y: number) => {
  const c = world.cell(x, y);
  const slide = c.deco === 'duenenrutsche' || c.deco === 'muschelrutsche' || c.deco === 'hutrutsche';
  return !c.plate && !c.rail && !c.portal && !slide;
};

/**
 * Sein Wolkenkissen am Bett der Gegend `realm`: der Platz des Gasts (`GUEST`, rechts neben dem Bett; zum Schlafen im
 * Kachelofen-Bett `want` = `FOOT`), sonst das nächste freie Feld höchstens `BEDSIDE` Felder vom Bett in derselben Gegend,
 * nicht auf einem Platz zum Aufwachen; null, wenn dort keins frei ist
 */
export function guestSpot(s: Heralded, world: World, realm: RegionId, want: Point = GUEST): Point | null {
  const { bed, wake } = world.homes[realm];
  const guest: Point = [bed[0] + want[0], bed[1] + want[1]];
  const waking = new Set(wake.map(([x, y]) => key(x, y)));
  const ok = (x: number, y: number) =>
    cheb({ x, y }, { x: bed[0], y: bed[1] }) <= BEDSIDE &&
    world.realm(x, y) === realm &&
    !waking.has(key(x, y)) &&
    world.cell(x, y).deco !== 'bed' &&
    fits(world, x, y);
  return freeNear(s, world, guest, ok, DRACHE);
}

/**
 * Sein Wolkenkissen am Bett der Gegend `realm`, nur aus der Welt (für die Strecke des Flugs, die je Welt einmal gerechnet
 * wird): wie `guestSpot`, nur ohne Rücksicht auf Tiere und Figur (am Halt hüpfen sie beiseite); null ohne Platz
 */
export function cushionOf(world: World, realm: RegionId): Point | null {
  return guestSpot({ sleeping: true, player: { x: NaN, y: NaN }, animals: [], openGates: [] } as never, world, realm);
}

/**
 * Die eine Stelle, die entscheidet, wer Glitzi zeigt: das Fahrzeug (true: er liegt wach und bereit mit Sattel auf dem
 * Kissen am Bett oder fliegt; vor dem Glitzerfeuer der erste Flug, als Begleiter der Flug zur Wolkenwelt) oder das Wesen
 * unter den Tieren (false: er schläft, folgt der Figur, wartet am Halt, fliegt neben einem Fahrzeug, sitzt im Zug, fliegt
 * voraus, steht nach der Landung neben ihr). Nie beide: Gibt es ihn als Wesen, zeigt ihn das Fahrzeug nicht
 */
export function saddled(s: Pick<Heralded, 'packs'> & { animals?: readonly { id: string }[] }): boolean {
  const e = dracheOf(s.packs);
  if (!e || rank(e.stage) < rank('bereit')) return false;
  return !e.schlaeft && !s.animals?.some((a) => a.id === DRACHE);
}

/** Glitzi als Wesen auf (x, y), zu `to` gewandt */
export const dracheAt = ([x, y]: Point, to: Point): Walker => ({
  id: DRACHE,
  species: 'drache',
  x,
  y,
  dir: dirTo(to[0] - x, to[1] - y),
  mode: 'herald',
  home: { kind: 'region', region: 'wolken' },
  realm: 'wolken',
  spawn: [x, y],
  rest: PUFF_EVERY,
});

/** Ihn aus der Welt nehmen (das Tor ist offen oder sein Schlüssel nicht mehr im Spiel) */
const remove = (s: Heralded) => void (s.animals = s.animals.filter((a) => a.id !== DRACHE));

/**
 * Nach jedem Befehl (`HeraldRules.step`): beim Einschlafen fällig werden bzw. ans neue Bett ziehen, nach dem Aufwachen
 * (und nach dem Laden) am Bett liegen, aufwachen, wenn der Spielstand es sagt, wach der Figur folgen und warten. Solange
 * das Glitzerfeuer läuft, regelt es ihn (mitwachsen-glitzer.ts)
 */
export function dracheStep(s: Heralded, world: World, cmd: Cmd, events: Events, explored: Explored) {
  if (s.heave?.gate === 'wolken' || s.ride?.id === RIDE) return; // im Flug zeigt ihn das Fahrzeug
  const d = s.animals.find((a) => a.id === DRACHE);
  if (s.openGates.includes('wolken') && buddy(dracheOf(s.packs))) return buddyStep(s, world, d, cmd, events, explored);
  if (s.openGates.includes('wolken') || !keyInPlay('wolken', s.openGates)) return void (d && remove(s));
  if (events.some((e) => e.type === 'sleep')) return sleepIn(s, world, d, events);
  const saved = dracheOf(s.packs);
  if (!saved || rank(saved.stage) >= rank('offen')) return void (d && remove(s));
  if (!d) return void (!s.sleeping && onCushion(s, world, cmd, events, saved));
  nap(s, d, saved, events);
  if (cmd !== 'tick' || d.nap || s.sleeping) return;
  if (!away(s, world, BACK)) return remove(s); // zurück am Kissen: Er legt sich mit Sattel darauf (das Fahrzeug)
  follow(s, world, d, events);
}

/**
 * Als Begleiter, kein Wesen (er liegt mit Sattel auf dem Kissen oder kam gerade aus dem Laden): nach dem Laden am Bett,
 * wo die Figur aufwacht, schlafend; weckt sie die erste Taste, wacht er mit ihr auf (#73). Fährt sie mit einem anderen,
 * bleibt er dort; nur wo er einen Platz hat (`RideSpec.perch`: der Glutballon, der morgens neben dem Bett steht, #96
 * Aufgabe 14) steht er auf und fährt mit. Sonst wartet er am Kissen oder legt sich dorthin
 */
function saddledStep(s: Heralded, world: World, cmd: Cmd, events: Events) {
  if (s.sleeping) return lieDown(s, world, true);
  if (events.some((e) => e.type === 'wake')) {
    lieDown(s, world, true);
    return rise(s, world, events);
  }
  if (s.ride) return void (perched(s.ride.id) && !dracheOf(s.packs)?.schlaeft && hopIn(s));
  return away(s, world, STAY) ? lieDown(s, world, false) : wait(s, world, cmd, events);
}

/**
 * Liegt er am Bett von Gletschertal oder Grotte (#52): Fliegt er von dort gerade über die Felsen (jedes Feld erkundet, nur
 * offene Gegenden, keine Torplatte; mitwachsen-flight-way.ts)? Nur am Boden entschieden, im Flug bleibt es dabei
 */
function decide(s: Heralded, world: World, explored: Explored) {
  const bett = bettOf(s.packs);
  if (bett && AFAR.includes(bett))
    choose(
      world,
      bett,
      clear(legOf(world, bett, cushionOf(world, bett), cushionOf(world, 'wolken')), s.openGates, explored),
    );
}

/**
 * Als Begleiter nach jedem Befehl (#33): beim Einschlafen ans neue Bett (schlafend), nach dem Laden am Bett der Figur
 * (schlafend); er schläft, bis man ihn weckt (`dracheMeet`). Wach: nah am Kissen ist er das Fahrzeug, sonst folgt er; im
 * Fahrzeug eines anderen fliegt er nebenher (im Zug fährt er mit, #74; bei Funkels Runde wartet er am Halt), führt er zu Neuem, fliegt er voraus
 */
function buddyStep(s: Heralded, world: World, d: Walker | undefined, cmd: Cmd, events: Events, explored: Explored) {
  decide(s, world, explored);
  if (events.some((e) => e.type === 'sleep')) return sleepIn(s, world, d, events);
  if (!d) return saddledStep(s, world, cmd, events);
  d.buddy = true;
  d.solo = true; // ohne Sattel (Modell `solos`): folgend ist er nur Begleiter
  if (d.nap && !s.sleeping) return rise(s, world, events); // morgens: Er wacht mit ihr auf (#73)
  if (d.nap || s.sleeping || cmd !== 'tick') return;
  if (s.ride) return alongside(s, world, d);
  if (s.perch) return perchIn(s, d); // im Tretboot der Wasserwelt (#336 R3b): Er sitzt auf dem Kopf des Pelikans
  if (s.deck) return overhead(s, d); // oben auf der Krone des Riesenbaums (#161 Aufgabe B3): Er fliegt neben ihr
  if (d.bench) {
    if (cheb(d, s.player) > LOST || world.realm(d.x, d.y) !== world.realm(s.player.x, s.player.y)) return;
    delete d.bench; // sie ist wieder da
  }
  const f = (s as Led).lure?.friend;
  if (f?.by === DRACHE) return lead(d, f, events);
  if (d.aloft) return land(s, world, d);
  walk(s, world, d, events);
}

/**
 * Morgens (#73): Wacht die Figur auf, wacht er schlafend am Bett mit ihr auf (Hatschi, `wake`, ohne neue Stufe); steht
 * sie an Bett oder Kissen (`BACK`), liegt er gleich mit Sattel auf dem Kissen (das Fahrzeug), sonst folgt er ihr. Schläft
 * er seit dem Abend (`schlaeft`), schläft er weiter bis zum nächsten Spieltag (antippen: er schnarcht)
 */
function rise(s: Heralded, world: World, events: Events) {
  const d = s.animals.find((a) => a.id === DRACHE);
  if (!d?.nap || dracheOf(s.packs)?.schlaeft) return;
  delete d.nap;
  d.rest = PUFF_EVERY;
  events.push({ type: 'herald', what: 'wake', id: DRACHE, x: d.x, y: d.y });
  if (!away(s, world, BACK)) remove(s);
}

/**
 * Wach am Boden: Er übernimmt ein Bett, an dem sie mit ihm ankommt, und legt sich sofort mit Sattel aufs Kissen, wenn
 * sie an Bett oder Kissen steht (das Fahrzeug, #73); weiter weg folgt er
 */
function walk(s: Heralded, world: World, d: Walker, events: Events) {
  arrive(s, world);
  if (!away(s, world, BACK)) return remove(s); // an Bett oder Kissen: Er legt sich mit Sattel darauf (das Fahrzeug)
  follow(s, world, d, events);
}

/**
 * Zu Fuß mit ihm an einem Bett angekommen (#47): Steht die Figur mit dem folgenden Glitzi höchstens `BACK` an Bett
 * oder Kissen eines anderen Betts des Pendels (`SHUTTLE`; das Bett zählt seit #73), übernimmt er dieses Bett (`bett`);
 * dann legt er sich dort mit Sattel hin, und das Pendel geht von hier weiter; seit #52 auch in Gletschertal und Grotte
 * (von dort fliegt er bis ans Wolkenbett)
 */
function arrive(s: Heralded, world: World) {
  const realm = world.realm(s.player.x, s.player.y);
  if (!SHUTTLE.includes(realm) || realm === bettOf(s.packs)) return;
  if (atBed(s, world, realm, BACK)) s.packs = withBett(s.packs, realm);
}

/**
 * Die Figur fährt mit einem anderen Fahrzeug: Er fliegt nebenher (`aloft`, auf ihrem Feld, ohne es zu besetzen; das
 * Bild setzt ihn neben sie in die Luft); fährt es durch einen Tunnel (`RideSpec.tunnel`) oder hat es einen Platz für
 * ihn (`RideSpec.perch`, #96: der Glutballon auf dem Korbrand, der Stapftopf auf dem Deckelknauf, der Drehkran auf der
 * Spitze des Arms), sitzt er mit darin
 * (`aboard`, #74: der Zug, das Bild setzt ihn hinter ihren Sitz bzw. auf seinen Platz), nur bei einer Runde durch
 * einen Tunnel (`loop`: Funkel, zurück zum selben Halt) wartet er am Halt (`bench`). Nach der Fahrt landet er neben
 * ihr (`land`)
 */
function alongside(s: Heralded, world: World, d: Walker) {
  const spec = RIDES.find((r) => r.id === s.ride!.id);
  if (spec?.tunnel && spec.loop) {
    if (d.aloft) land(s, world, d, true);
    if (!d.aloft) d.bench = true;
    return;
  }
  d.aloft = true;
  if (spec?.tunnel || spec?.perch)
    d.aboard = true; // im Tunnel und wo er einen Platz hat (Glutballon: Korbrand, Stapftopf: Deckelknauf, Drehkran: Arm)
  else delete d.aboard;
  [d.x, d.y, d.dir] = [s.player.x, s.player.y, s.player.dir];
}

/**
 * Die Figur sitzt ohne Fahrt in einem Körper mit Platz für ihn (`Heralded.perch`, #336 R3b: das Tretboot der
 * Wasserwelt): Er sitzt mit darin (`aboard`, dazu `aloft`: das Bild setzt ihn auf seinen Platz, den Kopf des Pelikans),
 * auf ihrem Feld, ohne es zu besetzen. Steigt sie aus, landet er neben ihr (`land`)
 */
function perchIn(s: Heralded, d: Walker) {
  d.aloft = true;
  d.aboard = true;
  delete d.bench;
  [d.x, d.y, d.dir] = [s.player.x, s.player.y, s.player.dir];
}

/**
 * Die Figur steht oben auf einer Ebene über den Feldern (`Heralded.deck`, die flache Krone des Riesenbaums, #161 Aufgabe
 * B3): Er fliegt neben ihr (`aloft`, auf ihrem Feld, ohne es zu besetzen; das Bild setzt ihn neben sie auf die Höhe der
 * Ebene), statt unten zu landen. Steigt sie wieder in den Korb, sitzt er auf dem Korbrand (`alongside`), unten landet er
 */
function overhead(s: Heralded, d: Walker) {
  d.aloft = true;
  delete d.aboard;
  delete d.bench;
  [d.x, d.y, d.dir] = [s.player.x, s.player.y, s.player.dir];
}

/** Hat er in diesem Fahrzeug einen Platz (`RideSpec.perch`: Glutballon, Stapftopf, Drehkran)? */
const perched = (id: RideId) => !!RIDES.find((r) => r.id === id)?.perch;

/**
 * Sie steigt neben seinem Kissen in ein Fahrzeug, in dem er einen Platz hat (#96 Aufgabe 14: der Glutballon am Bett):
 * Er steht auf und sitzt mit darin (`aboard`), als Begleiter wie sonst im Fahrzeug eines anderen (`alongside`)
 */
function hopIn(s: Heralded) {
  const d = dracheAt([s.player.x, s.player.y], [s.player.x, s.player.y]);
  s.animals.push({ ...d, dir: s.player.dir, buddy: true, solo: true, aloft: true, aboard: true });
}

/** Er fliegt voraus zu Neuem, an die Stelle des Funkelfreunds (beim ersten Mal ein Glitzerpuff) */
function lead(d: Walker, f: { x: number; y: number; at: Point }, events: Events) {
  if (!d.aloft) events.push({ type: 'herald', what: 'call', id: DRACHE, x: d.x, y: d.y });
  d.aloft = true;
  [d.x, d.y] = [f.x, f.y];
  d.dir = dirTo(f.at[0] - f.x, f.at[1] - f.y);
}

/**
 * Aus der Luft landen oder aus dem Zug steigen (#74): auf dem nächsten freien Feld, auf dem er bleiben darf, in der
 * Gegend der Figur und höchstens `LOST` von ihr (`here`: in der Gegend, in der er gerade ist, etwa am Halt, wenn sie mit
 * Funkel eine Runde fährt); ist keins frei, bleibt er in der Luft und versucht es im nächsten Takt
 */
function land(s: Heralded, world: World, d: Walker, here = false) {
  delete d.aboard; // ausgestiegen: Findet er kein Feld, fliegt er bis zum nächsten Takt neben ihr
  const from: Point = here ? [d.x, d.y] : [s.player.x, s.player.y];
  const realm = world.realm(...from);
  const ok = (x: number, y: number) =>
    world.realm(x, y) === realm && fits(world, x, y) && (here || cheb({ x, y }, s.player) <= LOST);
  const spot = freeNear(s, world, from, ok, DRACHE);
  if (!spot) return;
  [d.x, d.y] = spot;
  delete d.aloft;
}

/** Schlafen und aufwachen mit der Figur: morgens mit ihr wach (er war schon geweckt) oder am neuen Spieltag */
function nap(s: Heralded, d: Walker, saved: RideEntry, events: Events) {
  if (d.nap && !napping(s, saved)) {
    delete d.nap;
    d.rest = PUFF_EVERY;
    if (cheb(d, s.player) <= LOST) events.push({ type: 'herald', what: 'call', id: DRACHE, x: d.x, y: d.y });
  } else if (!d.nap && napping(s, saved)) d.nap = true;
}

/**
 * Kein Wesen: Er schläft (dann liegt er als Wesen am Bett, `lieDown`), oder er liegt wach mit Sattel auf dem Kissen und
 * wartet (`wait`); ist die Figur weiter als `STAY` weg, steht er auf und flattert hinterher
 */
const onCushion = (s: Heralded, world: World, cmd: Cmd, events: Events, saved: RideEntry) =>
  napping(s, saved) || away(s, world, STAY) ? lieDown(s, world, napping(s, saved)) : wait(s, world, cmd, events);

/**
 * Er liegt mit Sattel auf dem Kissen und wartet, dass die Figur aufsteigt: etwa alle `PUFF_EVERY` Takte ein leiser
 * Glitzerpuff (`call`, dazu lockt der Halt als Sehenswürdigkeit)
 */
function wait(s: Heralded, world: World, cmd: Cmd, events: Events) {
  const at = cushionOf(world, bettOf(s.packs) ?? 'lichtung');
  if (cmd === 'tick' && at && s.tick % PUFF_EVERY === 0)
    events.push({ type: 'herald', what: 'call', id: DRACHE, x: at[0], y: at[1] });
}

/**
 * Steht die Figur am Bett der Gegend `realm`: in dieser Gegend höchstens `far` Felder (Schachbrett) von seinem Kissen
 * oder höchstens `bed` vom Bett selbst (#73: so auch auf der anderen Seite des Betts und am Platz zum Aufwachen)? False
 * ohne Kissen, und in einem Innenraum (#234 P10, die Bettkammer der Pyramide): Drinnen ist er nur Begleiter, Licht und
 * Wegweiser, nie das Fahrzeug („keine Fahrten“ drinnen); er wacht dort mit ihr auf und fliegt mit ihr
 */
export function atBed(s: Pick<Heralded, 'player'>, world: World, realm: RegionId, far: number, bed = far): boolean {
  if (world.insides?.has(realm)) return false;
  const at = cushionOf(world, realm);
  const { x, y } = s.player;
  if (!at || world.realm(x, y) !== world.realm(...at)) return false;
  const [bx, by] = world.homes[realm].bed;
  return cheb({ x, y }, { x: at[0], y: at[1] }) <= far || cheb({ x, y }, { x: bx, y: by }) <= bed;
}

/**
 * Ist die Figur weiter als `far` Felder (Schachbrett) von seinem Kissen und weiter als `BACK` vom gemerkten Bett weg,
 * in einer anderen Gegend, oder gibt es dort keins? Das Bett zählt nur bis `BACK`: Wer sich dort hinlegt, steht nicht
 * gleich wieder auf (`BACK` < `STAY`), und er steht auf, sobald sie weiter als `STAY` vom Kissen geht (wie vor #73),
 * sonst hinge er auf dem Weg weg vom Bett zu weit zurück
 */
const away = (s: Heralded, world: World, far: number): boolean =>
  !atBed(s, world, bettOf(s.packs) ?? 'lichtung', far, BACK);

/**
 * Beim Einschlafen in einem Bett: Kann er kommen, wird er fällig (am Abend schlafend), oder er zieht an dieses Bett
 * (`bett` überschrieben), solange das Tor zu ist; ist er schon da, legt er sich dort schlafen. Beim ersten Mal zieht
 * die Sternschnuppe auf seinen Platz (`appear`, gleich gespeichert)
 */
function sleepIn(s: Heralded, world: World, d: Walker | undefined, events: Events) {
  const saved = dracheOf(s.packs);
  const pal = buddy(saved) && s.openGates.includes('wolken'); // als Begleiter: an jedes Bett, Stufe bleibt
  if (!pal && (saved ? rank(saved.stage) >= rank('offen') : !dracheWanted(s))) return;
  const realm = world.realm(s.player.x, s.player.y);
  const fresh = !saved;
  const ride = pal
    ? s.packs
    : withRide(s.packs, RIDE, saved?.stage ?? 'faellig', fresh && s.late ? true : saved?.schlaeft);
  s.packs = withBett(ride, realm);
  const spot = guestSpot(s, world, realm, realm === 'lava' ? FOOT : GUEST); // im Kachelofen-Bett ans Fußende
  const bed = world.homes[realm].bed;
  // lag er mit Sattel auf dem Kissen (kein Wesen), schläft er mit, als Wesen neben dem neuen Bett; beim ersten Mal kommt
  // er erst beim Aufwachen
  if (spot && !d && !fresh) s.animals.push((d = dracheAt(spot, bed)));
  if (spot && d) {
    [d.x, d.y] = spot;
    d.dir = dirTo(bed[0] - d.x, bed[1] - d.y);
    d.nap = true;
    delete d.aloft;
    delete d.aboard;
    delete d.bench;
  } else if (d) remove(s); // kein Platz frei: Er liegt beim Aufwachen dort, wo dann Platz ist
  const [x, y] = spot ?? bed;
  events.push({ type: 'herald', what: fresh ? 'appear' : 'nap', id: DRACHE, x, y, persist: true });
}

/**
 * Nach dem Aufwachen oder Laden: Er liegt am Bett der Gegend, in der die Figur ist (`nap`: schlafend, bis man ihn
 * weckt; dieses Bett merkt er sich, `bett`); wach und die Figur weit weg von seinem Kissen (`away`): Er steht auf und
 * flattert ihr nach
 */
function lieDown(s: Heralded, world: World, nap: boolean) {
  const realm = world.realm(s.player.x, s.player.y);
  const spot = guestSpot(s, world, realm) ?? guestSpot(s, world, bettOf(s.packs) ?? realm);
  if (!spot) return; // gleich noch einmal
  const at = world.realm(...spot);
  const d = dracheAt(spot, world.homes[at].bed);
  if (nap) {
    d.nap = true;
    if (bettOf(s.packs) !== at) s.packs = withBett(s.packs, at); // nach dem Laden: am Bett, an dem die Figur aufwacht
  }
  s.animals.push(d);
}

/**
 * Wach: Er flattert der Figur nach (ein Feld je `PACE.lead` Takte, auf dem kürzesten Weg zu einem Feld höchstens
 * `FOLLOW` Felder von ihr, auf dem er bleiben darf; über Gleis, Torplatte und Plattform flattert er nur hinweg, an ihr
 * selbst nie vorbei, durch ein Tier in einem engen Durchgang hindurch: Sie tauschen). Ist er da, schaut er sie an und
 * pustet höchstens alle `PUFF_EVERY` Takte einen Glitzerpuff. Gibt es nah bei ihr kein solches Feld oder nur auf einem
 * Umweg (sie steht mitten in einem Einschnitt oder auf einem Damm des Gleises), schwebt er so nah heran, wie es geht;
 * zu weit weg oder ohne Weg ist er gleich wieder
 * neben ihr
 */
function follow(s: Heralded, world: World, d: Walker, events: Events) {
  const gap = cheb(d, s.player);
  if (d.rest > 0) d.rest--;
  if (gap <= FOLLOW && fits(world, d.x, d.y)) {
    d.dir = dirTo(s.player.x - d.x, s.player.y - d.y);
    if (d.rest <= 0) {
      d.rest = PUFF_EVERY;
      events.push({ type: 'herald', what: 'call', id: DRACHE, x: d.x, y: d.y });
    }
    return;
  }
  if (s.tick % PACE.lead !== 0) return;
  if (gap > LOST) return catchUp(s, world, d);
  // zu einem Feld nah bei ihr, auf dem er bleiben darf; ist das ein Umweg (sie steht auf einem schmalen Damm, und die
  // Felder liegen vor ihr), schwebt er lieber gleich zu ihr
  const [rest, plain] = [fieldTo(s, world, true), fieldTo(s, world, false)];
  const [r, p] = [rest.get(key(d.x, d.y)), plain.get(key(d.x, d.y))];
  const field = r !== undefined && (p === undefined || r <= p + FOLLOW) ? rest : plain;
  const here = field.get(key(d.x, d.y));
  if (here === undefined) return void (gap > FOLLOW && catchUp(s, world, d));
  const closer = STEPS.map(([dx, dy]): Point => [d.x + dx, d.y + dy]).filter(([x, y]) => {
    const there = field.get(key(x, y));
    return there !== undefined && there < here && (x !== s.player.x || y !== s.player.y);
  });
  // lieber ein freies Feld; steht dort nur ein Tier (ein enger Durchgang), flattert er über es hinweg: Sie tauschen
  const next = closer.find(([x, y]) => !occupied(s, x, y, DRACHE)) ?? closer[0];
  if (next) hop(s, d, next);
}

/** Ein Schritt auf ein Nachbarfeld; steht dort ein Tier (ein enger Durchgang), flattert er über es hinweg: Sie tauschen */
function hop(s: Heralded, d: Walker, [x, y]: Point) {
  const other = s.animals.find((a) => a.id !== DRACHE && a.x === x && a.y === y);
  if (other) [other.x, other.y] = [d.x, d.y];
  d.dir = dirTo(x - d.x, y - d.y);
  [d.x, d.y] = [x, y];
}

/**
 * Schritte bis zum Ziel von jedem Feld höchstens `LOST` + 2 Felder um die Figur (Breitensuche rückwärts über Felder, auf
 * die er treten darf: Stufen wie zu Fuß, offene Tore und Gänge, jede Gegend, auch über Gleis und Platte hinweg). Ziel
 * mit `rest`: jedes freie Feld nah bei ihr (`near`), auf dem er bleiben darf (an ihr vorbei geht es nie); sonst sie
 * selbst
 */
function fieldTo(s: Heralded, world: World, rest: boolean): Map<string, number> {
  const { x: px, y: py } = s.player;
  const ok = (x: number, y: number) =>
    fits(world, x, y) && standHeight(world, s.openGates, x, y) !== null && !occupied(s, x, y, DRACHE);
  const goals = rest ? [...near(s, world)].filter(([x, y]) => ok(x, y)) : [[px, py] as const];
  const field = new Map<string, number>(goals.map(([x, y]) => [key(x, y), 0]));
  const queue: Point[] = [...goals];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    const n = field.get(key(x, y))!;
    for (const [dx, dy] of STEPS) {
      const [nx, ny] = [x + dx, y + dy];
      if (field.has(key(nx, ny)) || (rest && nx === px && ny === py)) continue;
      if (Math.max(Math.abs(nx - px), Math.abs(ny - py)) > LOST + 2) continue;
      if (!canStep(world, s.openGates, nx, ny, x, y)) continue; // von dort hierher
      field.set(key(nx, ny), n + 1);
      queue.push([nx, ny]);
    }
  }
  return field;
}

/**
 * Felder nah bei der Figur: höchstens `FOLLOW` Felder (Schachbrett) und zu Fuß höchstens `FOLLOW` + 2 Schritte von ihr
 * (nicht hinter einer Wand oder einem Wasser, wo er von ihr abgeschnitten wäre), ohne ihr eigenes
 */
function near(s: Heralded, world: World): Point[] {
  const { x: px, y: py } = s.player;
  const steps = new Map<string, number>([[key(px, py), 0]]);
  const queue: Point[] = [[px, py]];
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    const n = steps.get(key(x, y))!;
    if (n >= FOLLOW + 2) continue;
    for (const [dx, dy] of STEPS) {
      const [nx, ny] = [x + dx, y + dy];
      if (steps.has(key(nx, ny)) || Math.max(Math.abs(nx - px), Math.abs(ny - py)) > FOLLOW) continue;
      if (!canStep(world, s.openGates, x, y, nx, ny)) continue;
      steps.set(key(nx, ny), n + 1);
      queue.push([nx, ny]);
    }
  }
  return queue.slice(1);
}

/** Gleich wieder neben der Figur: ein freies Feld zwei bis `FOLLOW` Felder von ihr, in ihrer Gegend */
function catchUp(s: Heralded, world: World, d: Walker) {
  const realm = world.realm(s.player.x, s.player.y);
  const ok = (x: number, y: number) => {
    const gap = cheb({ x, y }, s.player);
    return gap >= 2 && gap <= FOLLOW && world.realm(x, y) === realm && fits(world, x, y);
  };
  const spot = freeNear(s, world, [s.player.x, s.player.y], ok, DRACHE);
  if (!spot) return;
  [d.x, d.y] = spot;
  d.dir = dirTo(s.player.x - d.x, s.player.y - d.y);
}

/**
 * Vor dem Schritt der Figur (`HeraldRules.meet`): In den schlafenden Glitzi gelaufen (oder ihn angetippt, höchstens
 * `TAP_REACH` Felder weg): Ist er fällig, niest er Glitzer und wacht auf (`wake`, Stufe `bereit`, gleich gespeichert);
 * schläft er seit dem Abend, schnarcht er nur (`snore`); die Figur bleibt stehen. In den wachen gelaufen: Er tauscht den
 * Platz mit ihr und trillert (`call`), sie geht weiter. Sonst nichts (false)
 */
export function dracheMeet(s: Heralded, world: World, cmd: Pick<MoveCmd, 'dir' | 'tap' | 'who'>, events: Events) {
  if (cmd.tap && cmd.who !== DRACHE) return false;
  const d = s.animals.find((a) => a.id === DRACHE);
  const saved = dracheOf(s.packs);
  if (cmd.tap && (!d || cheb(d, s.player) > TAP_REACH)) return true; // zu weit weg: nichts
  const [dx, dy] = DIRS[cmd.dir];
  const [tx, ty] = [s.player.x + dx, s.player.y + dy];
  if (!d || !saved || (!cmd.tap && (d.x !== tx || d.y !== ty))) return false;
  if (!d.nap) {
    if (cmd.tap || d.aloft || !canStep(world, s.openGates, tx, ty, s.player.x, s.player.y)) return false; // singt (Kern)
    [d.x, d.y] = [s.player.x, s.player.y]; // Platz tauschen: Er steht nie im Weg
    d.dir = dirTo(-dx, -dy);
    events.push({ type: 'herald', what: 'call', id: DRACHE, x: d.x, y: d.y });
    return false; // die Figur geht auf sein Feld
  }
  s.player.dir = cmd.tap ? dirTo(d.x - s.player.x, d.y - s.player.y) : cmd.dir;
  if (buddy(saved) && !saved.schlaeft) {
    delete d.nap; // als Begleiter: morgens antippen oder hineinlaufen, und er ist wach
    d.rest = PUFF_EVERY;
    events.push({ type: 'herald', what: 'wake', id: DRACHE, x: d.x, y: d.y });
    return true;
  }
  if (saved.stage !== 'faellig' || saved.schlaeft) {
    events.push({ type: 'herald', what: 'snore', id: DRACHE, x: d.x, y: d.y });
    return true;
  }
  s.packs = withRide(s.packs, RIDE, 'bereit');
  delete d.nap;
  d.rest = PUFF_EVERY;
  events.push({ type: 'herald', what: 'wake', id: DRACHE, x: d.x, y: d.y, persist: true });
  return true;
}

/** Glitzis Regeln für `step` (`WorldRules.herald`) */
export const DRACHE_RULES: HeraldRules = { step: dracheStep, meet: dracheMeet };

/** Ist Glitzi wach und bereit fürs Glitzerfeuer (Stufe `bereit`, nicht seit dem Abend schlafend)? */
export const dracheReady = (packs: Readonly<Record<string, unknown>>): boolean => {
  const e = dracheOf(packs);
  return e?.stage === 'bereit' && !e.schlaeft;
};

/** Kennung der Sehenswürdigkeit „Glitzi schläft am Bett“ (steht im Spielstand unter `found`, sobald er geweckt ist) */
export const GLITZI = 'wolken:glitzi';

/**
 * Glitzi wird angekündigt wie alles Neue (Ton und Flugwesen, Hinführen in mitwachsen-sight.ts): Solange er fällig am
 * Bett schläft und noch nie geweckt war, ruft er von dort leise mit seinem Schnarchen samt Glitzerwölkchen, und der
 * Funkelfreund führt nach dem Aufwachen zu ihm (dieselben Versuche und Ruhezeiten wie überall). Schläft er seit dem
 * Abend, lockt er nicht (wecken geht erst am nächsten Spieltag). Er hat Vorrang vor allem anderen in der Gegend. Gefunden, sobald er geweckt ist (Stufe `bereit`);
 * danach lockt sein Sattel am Kissen (`haltSight`). Kein Gold, kein Zeichen auf der Karte
 */
export const GLITZI_SIGHT: Sight = {
  id: GLITZI,
  cells: (_world, s) => {
    const d = s.animals.find((a) => a.id === DRACHE && a.nap && !a.buddy && !a.aloft);
    return d && dracheOf(s.packs)?.stage === 'faellig' ? [[d.x, d.y]] : [];
  },
  ready: (s) => !dracheOf(s.packs)?.schlaeft,
  done: (s) => rank(dracheOf(s.packs)?.stage) >= rank('bereit'),
  call: (_world, [x, y]) => ({ type: 'herald', what: 'snore', id: DRACHE, x, y }),
  color: RAINBOW_SOFT[0],
  marks: () => [],
  first: true, // vor Laterne, Klangstein und Spielzeug am Bett: Er ist der nächste Schritt
};

/** Steht ein Feld frei für ihn (für das Glitzerfeuer: neben der Torplatte landen) */
export const freeFor = (s: Heralded, world: World, x: number, y: number) =>
  fits(world, x, y) && standHeight(world, s.openGates, x, y) !== null && !occupied(s, x, y, DRACHE);
