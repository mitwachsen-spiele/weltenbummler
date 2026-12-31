// Entwickler-Schalter – rein, ohne DOM: Was das Kind noch nicht erreichen kann, schon einmal ansehen („Blick hinein“).
// Er hängt nur an der Adresse der Spielseite (`/?entwickler=hoehle`), nie am Spielstand und nie am Menü: Das Kind
// findet ihn nicht. Mit ihm holt die Seite die genannten Pakete (mehrere mit Komma: `?entwickler=hoehle,bahn`), die
// Figur wacht im Bett der ersten genannten Welt auf (die Bahn hat keine: dann im Bett der Lichtung), und es wird nichts
// gespeichert, auch nicht über das Menü (`sandbox`; der Spielstand des Kindes bleibt, wie er war; nach dem Neuladen ohne
// Schalter wacht die Figur wieder dort auf, wo sie war). Die Tore bleiben zu, bis auf das Höhlentor mit der Bahn (unten):
// Hinaus geht es sonst nur durch Neuladen ohne Schalter. Er bleibt für den Blick in künftige Welten und um Stände der
// Bahn vorzuspielen, die das Kind erst nach langem Spielen erreicht. Die Bahn (`bahn`; für das Kind kommt sie nach der
// Eis-Welt und der ersten Heimfahrt mit dem Schlitten) holt die Grotte mit, damit das Gleis bis zum Bahnhof Fledermaus liegt, und die Fahr-Engine mit und spielt einen
// Ausbau vor (`devProgress`: `&bau=1` bis zum Prellbock in der Bucht, sonst 2, die ganze Linie; der Zug steht dann am
// Bahnhof Bär, Stufe `bereit`, die Figur kann einsteigen und fahren; bei 2 ist das Höhlentor schon offen, Stufe
// `offen`, der Maulwurf wohnt im Gehege am Höhlenbett und Tok im Lokschuppen, denn Bau 2 kommt erst nach dem Hau-ruck,
// außer mit `&vorladen=1`). Mit `&bau=1&tor=1` ist das Hau-ruck gemacht (Höhlentor offen, Stufe `offen`, Tok in der
// Bucht): Die nächste Fahrt von Bahnhof Bär spielt Bau 2. Mit `&bau=1&bucht=1` ist die erste Fahrt schon gemacht: Tok wartet
// in der Bucht (er sitzt zuerst neben dem Bett und hüpft hin, wenn die Figur aufwacht), zu Fuß zur Torplatte beginnt das
// Hau-ruck. Mit `&bau=0` spielt sie den Stand vor, in dem Tok kommt: noch nichts gebaut, Eistor offen (dafür holt sie das
// Paket der Eis-Welt mit), Eis-Leiste voll, erste Heimfahrt mit dem Schlitten gemacht; `&abend=1` macht es Abend (Tok
// kommt schlafend, `devLate`); `&vorladen=1` bringt die Grotte nicht mit: Sie kommt erst, wenn die Figur 6 Felder vor
// einem Halt steht (`RIDE_PRELOAD`), bis dahin schläft der Zug (bei Ausbau 2, dem Standard; mit `&bau=1` fährt er ohne
// sie bis zum Prellbock, sie wird nur vorgeladen). `&fest=1` (Ausbau 2) macht die Höhlen-Leiste voll und lässt die Figur im
// Höhlenbett aufwachen: Die nächste Fahrt auf die Lichtung ist die Laternenfahrt. `&eis=1` (mit `&bau=1` oder 2) holt
// die Eis-Welt mit und spielt dazu vor, was das Kind vor der Bahn schon hat (Eistor offen, Eis-Leiste voll, der
// Schlitten nach der ersten Heimfahrt), wie im echten Spielstand: Schlitten und Zug in einem Spiel. `&laterne=1` gibt der
// Figur im Höhlenbett die Kristall-Laterne in die Hand (`devLamp`): So sind die kleinen Lichtgeister gleich zu sehen.
// Die Grubenbahn (`grube`; für das Kind gräbt der Maulwurf ihren Gang erst später) holt die Grotte und die Fahr-Engine
// mit, die Figur wacht im Höhlenbett auf, und das Grubenbähnchen Funkel steht an seinem Halt (Stufe `bereit`, `withFunkel`):
// Gleis und Gang liegen, die Figur kann einsteigen und eine Runde fahren. Mit `&graben=1` ist der Gang noch Fels, der
// erste Maulwurf wohnt zu Hause und das Graben ist fällig (`withDig`; im Spiel ist es das, sobald er eingezogen ist):
// Geht die Figur zum Grubenhalt, gräbt er ihn. Die Wolkenwelt (`wolken`, hinter `WOLKEN_LIVE`): Die Figur wacht im
// Wolkenbett auf; mit `&drache=1` ist Glitzi fällig (Eis- und Höhlentor offen, alle Arten getroffen, die Pakete von
// Eis-Welt und Grotte kommen mit), die Figur wacht im Bett aus `&bett=` auf (`lichtung`, `eis`, `hoehle`, sonst die
// Lichtung), und neben dem Bett liegt er; mit `&abend=1` kam er schlafend. Mit `&tor=1` (statt oder mit `&drache=1`) ist
// das Glitzerfeuer gemacht: Wolkentor offen, Glitzi ist Begleiter (#33) und liegt schlafend am Bett; geweckt liegt er
// mit Sattel auf seinem Kissen und fliegt zur Wolkenwelt. Die Lava-Welt (`lava`, hinter `LAVA_LIVE`, #96): schaltet
// ihren Schalter an (`livesIn`, `tryLive`), holt ihr Paket (seit Aufgabe 1, Grundriss) und speichert nichts; die Figur
// wacht im Bett im Dampftal auf, das Lavator bleibt zu. Mit `&salamander=1` (Aufgabe 5) ist Pünktchen fällig: Eis-,
// Höhlen- und Wolkentor offen, Glitzi Begleiter, jede Art samt Wolken getroffen (die Pakete von Eis-Welt, Grotte,
// Wolkenwelt und die Fahr-Engine kommen mit); die Figur wacht im Bett aus `&bett=` auf (`lichtung`, `eis`, `hoehle`,
// `wolken`, sonst die Lichtung), daneben steht seit Aufgabe 14 der Glutballon, Pünktchen wartet am Vorfeld des
// Lavators; mit `&abend=1` kam er schlafend (der Ballon schläft mit). Die Wald-Welt (`wald`, `WALD_LIVE`, #147, seit
// Aufgabe 12 an): schaltet ihren Schalter an (`livesIn`, `tryLive`), holt ihr Paket (seit Aufgabe 1, Grundriss) und speichert nichts;
// die Figur wacht im Waldbett im hohlen Baumfuß auf, das Tor im Spechtbaum bleibt zu; mit `&tor=1` (#147 Aufgabe 7) ist
// es offen (`devGates`, nach dem Start), und die Fahr-Engine kommt mit: Der Traktor pendelt zwischen Waldbett und
// Lichtung. Mit `&specht=1` (#147 Aufgabe 9) ist der alte Specht fällig: Eis-, Höhlen-, Wolken- und Lavator offen,
// Glitzi Begleiter, Pünktchen zu Hause, jede Art samt Wolken und Lava getroffen (die Pakete von Eis-Welt, Grotte,
// Wolkenwelt, Lava-Welt und die Fahr-Engine kommen mit); die Figur wacht im Bett aus `&bett=` auf (`lichtung`, `eis`,
// `hoehle`, `lava`, `wolken`, sonst die Lichtung), daneben wartet der Traktor mit dem Specht (am Wolkenbett am Fuß der
// Treppe, Glitzi fliegt hin); mit `&abend=1` kam er schlafend (der Traktor schläft mit). Die Wüstenwelt (`sand`,
// `SAND_LIVE`, #217, seit Aufgabe 14 an): schaltet ihren Schalter an (`livesIn`, `tryLive`), holt ihr Paket und
// speichert nichts; bis Aufgabe 2 hat sie keine Welt und kein Bett: Hinter dem Sandtor liegt ihr Platz (ohne Paket-Welt
// eine Klippe), die Figur wacht im Bett der Lichtung auf, das Sandtor bleibt zu (seit Aufgabe 2 wacht sie im Zeltbett der
// Oase auf); mit `&tor=1` (#217 Aufgabe 9) ist es offen (`devGates`), und die Fahr-Engine kommt mit: Der Sandsegler
// pendelt zwischen Oase und Lichtung. Mit `&erdmaennchen=1` (#217 Aufgabe 10) sind die Erdmännchen fällig: wie mit
// `?entwickler=wald&specht=1`, dazu das Tor im Spechtbaum offen (der Specht zu Hause, Stufe `offen`) und jede Art auch der
// Wald-Welt getroffen (die Pakete von Eis-Welt, Grotte, Wolken-, Lava- und Wald-Welt und die Fahr-Engine kommen mit); die
// Figur wacht im Bett aus `&bett=` auf (`lichtung`, `eis`, `hoehle`, `lava`, `wolken`, `wald`, sonst die Lichtung),
// daneben liegt am Morgen der Sandhügel mit dem Segler (am Wolkenbett am Fuß der Treppe, Glitzi fliegt hin); mit
// `&abend=1` kamen sie schlafend. (Die Bildraten-Probe der Sturmglocke, `&probe=sturm`, gibt es seit #217 Aufgabe 11
// nicht mehr: Die echte Glocke steht um die Pyramide.) Die Wasserwelt (`wasser`, `WASSER_LIVE`, #235, seit W12
// an): schaltet ihren Schalter an (`livesIn`, `tryLive`), holt ihr Paket und speichert nichts; seit W1 (Grundriss) wacht
// die Figur im Bett am Pfahlhaus auf, das Muscheltor bleibt zu (Schlüssel erst mit W11); mit `&tor=1` (#235 W10b) ist es
// offen (`devGates`), und die Fahr-Engine kommt mit: Das Muschelboot pendelt zwischen Strand und Lichtung. Mit
// `&otter=1` (#235 W11) sind die Otter fällig: wie mit `?entwickler=sand&erdmaennchen=1`, dazu das Sandtor offen (die
// Erdmännchen zu Hause, Stufe `offen`) und jede Art auch der Wüste getroffen (die Pakete aller Welten davor und die
// Fahr-Engine kommen mit); die Figur wacht im Bett aus `&bett=` auf (`lichtung`, `eis`, `hoehle`, `lava`, `wolken`,
// `wald`, `sand`, sonst die Lichtung), daneben wartet am Morgen das Muschelboot mit den drei Ottern (am Wolkenbett am
// Fuß der Treppe, Glitzi fliegt hin); mit `&abend=1` kamen sie schlafend. Mit `&probe=see` oder `glanz` zeichnet ihr
// Paket die See-Probe rund um die Figur (worlds/wasser/mitwachsen-wasser-probe.ts). Der Pilzwald (`pilze`, hinter
// `PILZ_LIVE`, #298, seit PZ15 an): schaltet seinen Schalter an (`livesIn`, `tryLive`), holt sein Paket und speichert
// nichts; seit PZ1 (Grundriss) wacht die Figur im Pilzbett am Vorplatz auf (bis PZ3 Bett, Moos und zwei Tröge), das
// Pilztor bleibt zu (Schlüssel erst mit PZ11); mit `&tor=1` (#298 PZ10) ist es offen (`devGates`), und die Fahr-Engine
// kommt mit: Schnecke Schnirkel mit dem Blattwägelchen pendelt zwischen Vorplatz und Lichtung. Mit `&schnecke=1` (#298
// PZ11) ist Schnirkel fällig: wie mit `?entwickler=wasser&otter=1`, dazu das Muscheltor offen (die Otter zu Hause,
// Stufe `offen`) und jede Art auch der Wasserwelt getroffen (die Pakete aller Welten davor und die Fahr-Engine kommen
// mit); die Figur wacht im Bett aus `&bett=` auf (`lichtung`, `eis`, `hoehle`, `lava`, `wolken`, `wald`, `sand`,
// `wasser`, sonst die Lichtung), daneben wartet am Morgen Schnirkel mit dem Blattwägelchen (am Wolkenbett am Fuß der
// Treppe, Glitzi fliegt hin); mit `&abend=1` hat sie sich ins Haus zurückgezogen. Mit `&probe=pilze` oder `dicht`
// zeichnet sein Paket die Pilz-Probe rund um die Figur (worlds/pilze/mitwachsen-pilze-probe.ts). Mit `&pilzfest=1`
// (#298 PZ13) ist dazu das Pilztor offen, jede Art des Pilzwalds getroffen und das Fest fällig: Die Figur schläft im
// Bett aus `&bett=` (eines der neun), am Morgen holt Glitzi sie zum Fest auf die Lichtung.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Die Kristallgrotte“, Entwickler-Schalter, und „Tok und die Bahn“)

import { REGIONS, animalId, type GateId, type RegionId } from '../../data/games/mitwachsen';
import { FIRST_MOLE } from '../../data/games/mitwachsen-hoehle';
import { LIVE_IDS, type InsideId, type LiveId } from '../../data/games/mitwachsen-live';
import { STAGE_PLACES } from '../../data/games/mitwachsen-stage';
import type { PackId } from './mitwachsen-pack-types';
import type { Store } from './mitwachsen-save';
import type { Progress } from './mitwachsen-state';

/** Name des Schalters in der Adresse */
export const DEV_PARAM = 'entwickler';
/** Ausbau des Gleises, den der Schalter für die Bahn vorspielt (`&bau=0` oder `&bau=1`, sonst 2) */
export const DEV_BUILT = 'bau';
/** Abend vorspielen (`&abend=1`): Die Regeln sehen die Uhr des Kinds bei `BED_AT` (Tok kommt schlafend) */
export const DEV_EVENING = 'abend';
/**
 * Vorladen vorspielen (`&vorladen=1`): Die Bahn bringt die Grotte nicht mit, sie kommt erst, wenn die Figur 6 Felder vor
 * einem Halt steht (`RIDE_PRELOAD`); bis dahin schläft der Zug am Bahnhof (ab Ausbau 2)
 */
export const DEV_PRELOAD = 'vorladen';
/** Erste Fahrt schon gemacht vorspielen (`&bucht=1`, mit `&bau=1`): Tok wartet in der Bucht vor dem Höhlentor */
export const DEV_BAY = 'bucht';
/**
 * Hau-ruck schon gemacht vorspielen (`&tor=1`, mit `&bau=1`): Höhlentor offen, Stufe `offen`, Tok wartet in der Bucht;
 * die nächste Fahrt von Bahnhof Bär spielt Bau 2. Mit `?entwickler=wolken`: das Glitzerfeuer gemacht, Wolkentor offen,
 * Glitzi Begleiter (Stufe `offen`, #33)
 */
export const DEV_OPEN = 'tor';
/**
 * Laternenfahrt vorspielen (`&fest=1`, mit Ausbau 2): von jeder Höhlen-Art wohnt ein Tier am Höhlenbett (die
 * Höhlen-Leiste ist voll), die Figur wacht im Höhlenbett auf; die nächste Fahrt von Bahnhof Fledermaus auf die Lichtung
 * ist die Laternenfahrt
 */
export const DEV_FEAST = 'fest';
/**
 * Eis-Welt dazu vorspielen (`&eis=1`, mit `&bau=1` oder 2): Das Paket der Eis-Welt kommt mit, Eistor offen, Eis-Leiste
 * voll, der Schlitten hat seine erste Heimfahrt gemacht (Stufe `fest`) – wie bei `&bau=0`, nur mit gebauter Bahn
 */
export const DEV_ICE = 'eis';
/**
 * Kristall-Laterne in der Hand vorspielen (`&laterne=1`, mit dem Höhlenbett, etwa `?entwickler=hoehle&laterne=1`): Die
 * Figur wacht mit ihr auf, so sind die kleinen Lichtgeister in der Kristallhalle gleich zu sehen
 */
export const DEV_LAMP = 'laterne';
/**
 * Das Graben vorspielen (`&graben=1`, mit `?entwickler=grube`): Der Gang ist noch Fels, der erste Maulwurf wohnt am
 * Höhlenbett, das Graben ist fällig (Stufe `faellig`); kommt die Figur zum Grubenhalt, gräbt er den Glitzergang
 */
export const DEV_DIG = 'graben';
/**
 * Glitzi vorspielen (`&drache=1`, mit `?entwickler=wolken`): Eistor und Höhlentor offen (die Pakete von Eis-Welt und
 * Grotte kommen mit), jede Art von Lichtung, Eis und Höhle getroffen, Glitzi fällig (`packs.fahrt.wolken`, Stufe
 * `faellig`) am Bett aus `&bett=` (`lichtung`, `eis` oder `hoehle`, sonst die Lichtung); die Figur wacht dort auf, und
 * neben dem Bett liegt er auf seinem Wolkenkissen. Mit `&abend=1` kam er schlafend (`schlaeft`): Er schnarcht nur
 */
export const DEV_DRAGON = 'drache';
/**
 * Pünktchen vorspielen (`&salamander=1`, mit `?entwickler=lava`, #96 Aufgabe 5): Eis-, Höhlen- und Wolkentor offen (die
 * Pakete von Eis-Welt, Grotte und Wolkenwelt kommen mit, dazu die Fahr-Engine: Glitzi und der Glutballon fliegen),
 * Glitzi Begleiter (Stufe `offen`), jede Art von Lichtung, Eis, Höhle und Wolken getroffen, Pünktchen fällig
 * (`packs.lava.punkt`, Stufe `faellig`) am Bett aus `&bett=` (`lichtung`, `eis`, `hoehle` oder `wolken`, sonst die
 * Lichtung); die Figur wacht dort auf, daneben steht der Glutballon (Aufgabe 14), Glitzi liegt mit ihr am Bett,
 * Pünktchen wartet am Vorfeld des Lavators. Mit `&abend=1` kam er schlafend (`schlaeft`, der Ballon schläft mit)
 */
export const DEV_SALAMANDER = 'salamander';
/**
 * Den alten Specht vorspielen (`&specht=1`, mit `?entwickler=wald`, #147 Aufgabe 9): wie Pünktchen, dazu das Lavator
 * offen (Pünktchen zu Hause, Stufe `offen`), jede Art auch der Lava-Welt getroffen, der Specht fällig
 * (`packs.wald.specht`, Stufe `faellig`) am Bett aus `&bett=` (`lichtung`, `eis`, `hoehle`, `lava` oder `wolken`, sonst
 * die Lichtung); die Figur wacht dort auf, daneben wartet morgens der Traktor. Mit `&abend=1` kam er schlafend
 */
export const DEV_SPECHT = 'specht';
/** Betten, die `&bett=` mit `&specht=1` kennt */
const SPECHT_BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle', 'lava', 'wolken'];
/** Bett aus `&bett=` (sonst die Lichtung), wenn der alte Specht vorgespielt wird; sonst null */
const spechtIn = (own: readonly PackId[], q: URLSearchParams): RegionId | null => {
  if (!own.includes('wald') || q.get(DEV_SPECHT) !== '1') return null;
  const bed = q.get(DEV_BED) as RegionId;
  return SPECHT_BEDS.includes(bed) ? bed : 'lichtung';
};
/**
 * Die Erdmännchen vorspielen (`&erdmaennchen=1`, mit `?entwickler=sand`, #217 Aufgabe 10): wie den alten Specht, dazu das
 * Tor im Spechtbaum offen (der Specht zu Hause, Stufe `offen`), jede Art auch der Wald-Welt getroffen, die Erdmännchen
 * fällig (`packs.sand.erdmaennchen`, Stufe `faellig`) am Bett aus `&bett=` (`lichtung`, `eis`, `hoehle`, `lava`,
 * `wolken` oder `wald`, sonst die Lichtung); die Figur wacht dort auf, daneben liegt am Morgen der Sandhügel. Mit
 * `&abend=1` kamen sie schlafend
 */
export const DEV_ERD = 'erdmaennchen';
/** Betten, die `&bett=` mit `&erdmaennchen=1` kennt */
const ERD_BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle', 'lava', 'wolken', 'wald'];
/** Bett aus `&bett=` (sonst die Lichtung), wenn die Erdmännchen vorgespielt werden; sonst null */
const erdIn = (own: readonly PackId[], q: URLSearchParams): RegionId | null => {
  if (!own.includes('sand') || q.get(DEV_ERD) !== '1') return null;
  const bed = q.get(DEV_BED) as RegionId;
  return ERD_BEDS.includes(bed) ? bed : 'lichtung';
};
/**
 * Die Otter vorspielen (`&otter=1`, mit `?entwickler=wasser`, #235 W11): wie die Erdmännchen, dazu das Sandtor offen
 * (die Erdmännchen zu Hause, Stufe `offen`), jede Art auch der Wüste getroffen, die Otter fällig (`packs.wasser.otter`,
 * Stufe `faellig`) am Bett aus `&bett=` (`lichtung`, `eis`, `hoehle`, `lava`, `wolken`, `wald` oder `sand`, sonst die
 * Lichtung); die Figur wacht dort auf, daneben wartet am Morgen das Muschelboot. Mit `&abend=1` kamen sie schlafend
 */
export const DEV_OTTER = 'otter';
/** Betten, die `&bett=` mit `&otter=1` kennt: die aller sieben Welten vor der Wasserwelt */
const OTTER_BEDS: readonly RegionId[] = [...ERD_BEDS, 'sand'];
/** Bett aus `&bett=` (sonst die Lichtung), wenn die Otter vorgespielt werden; sonst null */
const otterIn = (own: readonly PackId[], q: URLSearchParams): RegionId | null => {
  if (!own.includes('wasser') || q.get(DEV_OTTER) !== '1') return null;
  const bed = q.get(DEV_BED) as RegionId;
  return OTTER_BEDS.includes(bed) ? bed : 'lichtung';
};
/**
 * Schnirkel vorspielen (`&schnecke=1`, mit `?entwickler=pilze`, #298 PZ11): wie die Otter, dazu das Muscheltor offen
 * (die Otter zu Hause, Stufe `offen`), jede Art auch der Wasserwelt getroffen, Schnirkel fällig (`packs.pilze.bote`,
 * Stufe `faellig`) am Bett aus `&bett=` (eines der acht Betten vor dem Pilzwald, sonst die Lichtung); die Figur wacht
 * dort auf, daneben wartet am Morgen Schnirkel mit dem Blattwägelchen. Mit `&abend=1` hat sie sich ins Haus zurückgezogen
 */
export const DEV_SCHNECKE = 'schnecke';
/** Betten, die `&bett=` mit `&schnecke=1` kennt: die aller acht Welten vor dem Pilzwald */
const SCHNECKE_BEDS: readonly RegionId[] = [...OTTER_BEDS, 'wasser'];
/** Bett aus `&bett=` (sonst die Lichtung), wenn Schnirkel vorgespielt wird; sonst null */
const schneckeIn = (own: readonly PackId[], q: URLSearchParams): RegionId | null => {
  if (!own.includes('pilze') || q.get(DEV_SCHNECKE) !== '1') return null;
  const bed = q.get(DEV_BED) as RegionId;
  return SCHNECKE_BEDS.includes(bed) ? bed : 'lichtung';
};
/**
 * Das Fest im Pilzwald vorspielen (`&pilzfest=1`, mit `?entwickler=pilze`, #298 PZ13): wie Schnirkel, dazu das Pilztor
 * offen (Schnirkel zu Hause, Stufe `offen`), jede Art auch des Pilzwalds getroffen und das Fest fällig
 * (`packs.pilze.fest`, Stufe `faellig`); die Figur schläft im Bett aus `&bett=` (eines der neun Betten, sonst die
 * Lichtung). Am Morgen holt Glitzi sie zur Lichtung, dort sitzen die Boten, und Glitzi hängt die Wimpelkette auf
 */
export const DEV_PILZFEST = 'pilzfest';
/** Betten, die `&bett=` mit `&pilzfest=1` kennt: alle neun */
const FEST_BEDS: readonly RegionId[] = [...SCHNECKE_BEDS, 'pilze'];
/** Bett aus `&bett=` (sonst die Lichtung), wenn das Fest vorgespielt wird; sonst null */
const pilzfestIn = (own: readonly PackId[], q: URLSearchParams): RegionId | null => {
  if (!own.includes('pilze') || q.get(DEV_PILZFEST) !== '1') return null;
  const bed = q.get(DEV_BED) as RegionId;
  return FEST_BEDS.includes(bed) ? bed : 'lichtung';
};
/** Bett aus `&bett=` für Schnirkel oder das Fest im Pilzwald (`&pilzfest=1` vor `&schnecke=1`); sonst null */
const pilzwaldIn = (own: readonly PackId[], q: URLSearchParams): RegionId | null =>
  pilzfestIn(own, q) ?? schneckeIn(own, q);
/** Der Pinguin, der zur Eis-Welt führt (`PENGUIN` in mitwachsen-meadow.ts) */
const PINGUIN = animalId('eis', 'pinguin');
/** Betten, die `&bett=` mit `&salamander=1` kennt */
const SALAMANDER_BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle', 'wolken'];
/** Bett aus `&bett=` (sonst die Lichtung), wenn Pünktchen vorgespielt wird; sonst null */
const salamanderIn = (own: readonly PackId[], q: URLSearchParams): RegionId | null => {
  if (!own.includes('lava') || q.get(DEV_SALAMANDER) !== '1') return null;
  const bed = q.get(DEV_BED) as RegionId;
  return SALAMANDER_BEDS.includes(bed) ? bed : 'lichtung';
};

/** Bett, an dem Glitzi liegt und die Figur aufwacht (`&bett=eis|hoehle`, mit `&drache=1`) */
export const DEV_BED = 'bett';
/** Betten, die `&bett=` kennt */
const DRAGON_BEDS: readonly RegionId[] = ['lichtung', 'eis', 'hoehle'];
/**
 * Bett aus `&bett=` (sonst die Lichtung) und ob Glitzi vorgespielt wird; null ohne `&drache=1` oder `&tor=1` mit der
 * Wolkenwelt
 */
const dragonIn = (own: readonly PackId[], q: URLSearchParams): RegionId | null => {
  if (!own.includes('wolken') || (q.get(DEV_DRAGON) !== '1' && q.get(DEV_OPEN) !== '1')) return null;
  const bed = q.get(DEV_BED) as RegionId;
  return DRAGON_BEDS.includes(bed) ? bed : 'lichtung';
};

/** Pakete, die ein Paket im Blick hinein mitbringt: die Bahn die Grotte (dort endet ihr Gleis) und die Fahr-Engine (der Zug fährt) */
const WITH: Partial<Record<PackId, readonly PackId[]>> = { bahn: ['hoehle', 'fahrt'], grube: ['hoehle', 'fahrt'] };
/**
 * Bett, in dem die Figur mit diesem Paket aufwacht: die Grubenbahn im Höhlenbett, die Pakete ohne Welt in keinem eigenen
 * (die Wüste seit Aufgabe 2 von #217 im Zeltbett ihrer Oase, die Wasserwelt seit W1 von #235 im Bett am Pfahlhaus, wie
 * jede Welt in ihrem; der Pilzwald seit PZ1 von #298 im Pilzbett am Vorplatz)
 */
const BED: Partial<Record<PackId, RegionId | null>> = { bahn: null, fahrt: null, grube: 'hoehle' };

/** Was der Entwickler-Schalter will: welche Pakete er holt (leer: kein Schalter) und in welchem Bett die Figur aufwacht */
export type Glimpse = { packs: PackId[]; home: RegionId | null };

/**
 * Welten hinter einem Schalter, die der Blick hinein anschaltet (`?entwickler=wolken`, `?entwickler=lava`,
 * `?entwickler=wald`, auch mit Komma): `tryLive` je Welt, nur für diese Seite. Mit einer davon speichert die Seite
 * nichts, auch ohne Paket
 */
export const livesIn = (search: string): LiveId[] => {
  const named = (new URLSearchParams(search).get(DEV_PARAM) ?? '').split(',');
  return LIVE_IDS.filter((id) => named.includes(id));
};

/**
 * Test-Gang der Pyramide (#234 P0, `?entwickler=pyramide`, auch mit Komma): Die Spielseite holt ihn nach und legt ihn über
 * das Spiel (gang/mitwachsen-gang.ts); es ist kein Welt-Paket und keine Welt hinter einem Schalter. Mit ihm speichert
 * die Seite nichts
 */
export const GANG = 'pyramide';
export const gangIn = (search: string): boolean =>
  (new URLSearchParams(search).get(DEV_PARAM) ?? '').split(',').includes(GANG);

/**
 * Messen auf dem Gerät (`&messen=1`, #234 P11): Die Spielseite holt eine kleine Leiste nach (gang/mitwachsen-gang-messen.ts),
 * die Bildrate, Bildzeit, Verzögerung der Eingabe und die Zeit des Raus-Knopfs misst. Nur zusammen mit einem
 * Entwickler-Schalter (`?entwickler=…`, dann speichert die Seite nichts), nie für das Kind
 */
export const DEV_METER = 'messen';
export const messenIn = (search: string): boolean => {
  const q = new URLSearchParams(search);
  return q.get(DEV_METER) === '1' && !!q.get(DEV_PARAM);
};

/**
 * Innenraum einer Welt ansehen (`&innen=1`, #234 P3b): mit `?entwickler=sand` die Pyramide von innen. Schaltet ihren
 * Schalter für diese Seite an (`tryInside`, wie `PYRAMIDE_LIVE`), holt ihr Paket samt dem der Welt, und die Figur wacht
 * in der Bettkammer auf. Welcher Innenraum zu welcher Welt gehört, steht in `STAGE_PLACES` (mitwachsen-stage.ts; ohne
 * Welt-Schalter gilt das Tor, #255 K1), nur Orte mit Gegend. Die Spielstufe bleibt, wie sie ist, die Tür schläft weiter:
 * Er zeigt nur den Bau. `?entwickler=pyramide` bleibt der Test-Gang
 */
export const DEV_INSIDE = 'innen';
export const insidesIn = (search: string): InsideId[] => {
  const q = new URLSearchParams(search);
  const named = (q.get(DEV_PARAM) ?? '').split(',');
  if (q.get(DEV_INSIDE) !== '1') return [];
  // nur Orte, die schon eine Gegend haben (#255 K1: die Geheimorte bringen sie erst mit X1 bis X6)
  const built = STAGE_PLACES.filter((p) => REGIONS.some((r) => r.inside === p.id));
  return built.filter((p) => named.includes(p.world ?? p.gate)).map((p) => p.id);
};

/**
 * Geheimorte, deren Tür der Blick hinein weckt (#255 X1b): mit `&innen=1` jeder genannte Geheimort an der Stelle weit
 * weg (`Region.far`, etwa `?entwickler=hoehle&innen=1` der Garten oben). Er hat kein Bett drinnen, die Figur wacht im
 * Bett seiner Welt gleich neben der Tür auf; damit man hineinkann, ist die Tür wach und die Spielstufe 4 (nur im
 * Arbeitsspeicher, gespeichert wird nichts). Die Pyramide bleibt, wie sie war: Man wacht in ihrer Bettkammer auf, ihre
 * Tür schläft weiter
 */
export const awakeIn = (search: string): InsideId[] =>
  insidesIn(search).filter((id) => REGIONS.some((r) => r.inside === id && r.far));

/**
 * Wegweiser zu den Geheimorten ansehen (`&wegweiser=1`, #255 K3): schaltet ihren Schalter für diese Seite an
 * (`tryWegweiser`, wie `WEGWEISER_LIVE`); er steht nur, wenn ein Ort an ist (etwa mit `?entwickler=sand&innen=1`).
 * `&wegweiser=alle` schaltet dazu jeden Ort an (`tryInside`), nur um alle Schilder zu sehen: Gebaut ist dann nur, was
 * eine Gegend hat. null: kein Wegweiser; sonst die Orte, die dazu angehen. Wirkt nur mit dem Entwickler-Schalter
 */
export const DEV_SIGNPOST = 'wegweiser';
export const signpostIn = (search: string): InsideId[] | null => {
  const v = new URLSearchParams(search).get(DEV_SIGNPOST);
  return v === 'alle' ? STAGE_PLACES.map((p) => p.id) : v === '1' ? [] : null;
};

/** Ausbau, den der Schalter der Bahn vorspielt: 0 oder 1 aus `&bau=`, sonst 2 */
const builtIn = (search: string): 0 | 1 | 2 => {
  const b = new URLSearchParams(search).get(DEV_BUILT);
  return b === '0' ? 0 : b === '1' ? 1 : 2;
};

/**
 * Pakete, in die der Entwickler-Schalter blicken lässt (`?entwickler=<welt>[,<welt>…]` in `search`, der Adresse ab
 * „?“), soweit es sie gibt (`ids`), in der genannten Reihe, dazu was sie mitbringen (`WITH`; die Bahn mit `&bau=0`
 * auch die Eis-Welt, deren Tor dann offen ist, ebenso mit `&eis=1`; mit `&vorladen=1` ohne die Grotte, die holt dann das Vorladen am Halt);
 * `home`: die erste genannte Welt mit Bett (die Grubenbahn: das Höhlenbett), mit der Bahn allein die
 * Lichtung (mit `&fest=1` bei Ausbau 2 ohne `&vorladen=1` das Höhlenbett; null: kein Schalter). Kein Schalter oder nichts Bekanntes: keine Pakete
 */
export function glimpse(search: string, ids: readonly PackId[]): Glimpse {
  // `pyramide` heißt der Test-Gang (`GANG`), nicht das Paket der Pyramide von innen: das kommt mit `&innen=1` (`insidesIn`)
  const named = (new URLSearchParams(search).get(DEV_PARAM) ?? '').split(',').filter((id) => id !== GANG);
  const own = ids.filter((id) => named.includes(id)).sort((a, b) => named.indexOf(a) - named.indexOf(b));
  // Innenräume mit Paket, in ihrer Bettkammer wach (ein Geheimort ohne Paket fällt weg, #255 K1)
  const inside = insidesIn(search).filter((id): id is Extract<InsideId, PackId> =>
    (ids as readonly string[]).includes(id),
  );
  const ice = builtIn(search) === 0 || new URLSearchParams(search).get(DEV_ICE) === '1';
  const tok: PackId[] = own.includes('bahn') && ice ? ['eis'] : [];
  // mit `&vorladen=1` kommt die Grotte erst am Halt (außer, sie ist selbst genannt)
  const later = new URLSearchParams(search).get(DEV_PRELOAD) === '1' && !own.includes('hoehle');
  const brought = own.flatMap((id) => WITH[id] ?? []).filter((id) => !(later && id === 'hoehle'));
  const dragon = dragonIn(own, new URLSearchParams(search));
  const salamander = salamanderIn(own, new URLSearchParams(search));
  const specht = spechtIn(own, new URLSearchParams(search));
  const erd = erdIn(own, new URLSearchParams(search));
  const otter = otterIn(own, new URLSearchParams(search));
  const schnecke = pilzwaldIn(own, new URLSearchParams(search));
  const packs = [...new Set([...own, ...brought, ...tok, ...heraldPacks(own, search), ...inside])].filter((id) =>
    ids.includes(id),
  );
  // Laternenfahrt vorspielen nur, wo `devProgress` es tut (Ausbau 2, Tor offen, also nicht mit `&vorladen=1`)
  const q = new URLSearchParams(search);
  const feasting = own.includes('bahn') && q.get(DEV_FEAST) === '1' && builtIn(search) === 2;
  const feast = feasting && q.get(DEV_PRELOAD) !== '1' ? 'hoehle' : null;
  const beds = own.map((id) => (id in BED ? (BED[id] ?? null) : (id as RegionId)));
  const home =
    inside[0] ??
    schnecke ??
    otter ??
    erd ??
    specht ??
    salamander ??
    dragon ??
    beds.find((r) => r !== null) ??
    feast ??
    (own.length ? 'lichtung' : null);
  return { packs, home };
}

/** Welten, deren Tor `&tor=1` öffnet, damit ihr Bodenfahrzeug pendelt (Traktor, Segler, Muschelboot, Schnirkel) */
const OPENED = ['wald', 'sand', 'wasser', 'pilze'] as const;

/**
 * Pakete, die ein vorgespielter Bote braucht: Glitzi kommt erst nach Eis-Welt und Höhlenwelt und fliegt mit der
 * Fahr-Engine; Pünktchen erst nach der Wolkenwelt (der Glutballon fliegt mit der Fahr-Engine zum Vorfeld); der alte
 * Specht erst nach der Lava-Welt (der Traktor fährt mit der Fahr-Engine durch die anderen Welten, #147 Aufgabe 9); die
 * Wald-Welt mit `&tor=1`: Das Tor im Spechtbaum ist offen, der Traktor fährt mit der Fahr-Engine (#147 Aufgabe 7);
 * ebenso die Wüste mit `&tor=1`: Das Sandtor ist offen, der Sandsegler fährt mit der Fahr-Engine (#217 Aufgabe 9), und
 * die Wasserwelt mit `&tor=1`: Das Muscheltor ist offen, das Muschelboot fährt mit der Fahr-Engine (#235 W10b), und der
 * Pilzwald mit `&tor=1`: Das Pilztor ist offen, Schnirkel gleitet mit der Fahr-Engine (#298 PZ10)
 */
function heraldPacks(own: readonly PackId[], search: string): PackId[] {
  const q = new URLSearchParams(search);
  return [
    ...(dragonIn(own, q) ? (['eis', 'hoehle', 'fahrt'] as const) : []),
    ...(salamanderIn(own, q) ? (['eis', 'hoehle', 'wolken', 'fahrt'] as const) : []),
    ...(OPENED.some((g) => own.includes(g)) && q.get(DEV_OPEN) === '1' ? (['fahrt'] as const) : []),
    ...(spechtIn(own, q) ? (['eis', 'hoehle', 'wolken', 'lava', 'fahrt'] as const) : []),
    ...(erdIn(own, q) ? (['eis', 'hoehle', 'wolken', 'lava', 'wald', 'fahrt'] as const) : []),
    ...(otterIn(own, q) ? (['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'fahrt'] as const) : []),
    ...(pilzwaldIn(own, q) ? (['eis', 'hoehle', 'wolken', 'lava', 'wald', 'sand', 'wasser', 'fahrt'] as const) : []),
  ];
}

/**
 * Tore, die der Schalter nach dem Start offen hält, obwohl sie (noch) nicht aufgehen können (`opens: 'never'`, darum
 * filtert sie `initialState` aus dem Spielstand): mit der Wald-Welt und `&tor=1` das Tor im Spechtbaum, dann pendelt der
 * Traktor (#147 Aufgabe 7, bis zur Öffnung mit Aufgabe 9); mit der Wüste und `&tor=1` das Sandtor, dann pendelt der
 * Sandsegler (#217 Aufgabe 9, bis zur Öffnung mit Aufgabe 10); mit der Wasserwelt und `&tor=1` das Muscheltor, dann
 * pendelt das Muschelboot (#235 W10b, bis zur Öffnung mit W11); mit dem Pilzwald und `&tor=1` das Pilztor, dann pendelt
 * Schnirkel (#298 PZ10, bis zur Öffnung mit PZ11). Sonst keins
 */
export const devGates = (dev: readonly PackId[], search: string): GateId[] =>
  new URLSearchParams(search).get(DEV_OPEN) === '1' ? OPENED.filter((g) => dev.includes(g)) : [];

/**
 * Was der Schalter dem Spielstand vorspielt (nur im Arbeitsspeicher, `sandbox`): mit der Grubenbahn Funkel an seinem
 * Halt (`withFunkel`), mit `&graben=1` statt dessen das fällige Graben (`withDig`); mit der Bahn ihren Ausbau
 * (`packs.bahn.built`, aus `&bau=`: 0, 1 oder 2, sonst 2), ab 1 den Zug am Bahnhof (`packs.fahrt.hoehle`, Stufe
 * `bereit`, wenn dort noch nichts steht; mit `&bucht=1` die erste Fahrt gemacht, `gefahren`); bei 2 dazu das offene
 * Höhlentor (Stufe `offen`: Bau 2 kommt erst nach dem Hau-ruck; nicht mit `&vorladen=1`, sonst käme die Grotte schon
 * mit dem offenen Tor) und den ersten Maulwurf im Gehege am Höhlenbett (er zieht mit Bau 2 ein); bei 1 mit `&tor=1` das
 * offene Höhlentor (Stufe `offen`, das Hau-ruck ist gemacht: Die nächste Fahrt spielt Bau 2); bei 2 mit `&fest=1` die
 * volle Höhlen-Leiste (Laternenfahrt); bei 0 dazu den Stand, in dem Tok kommt: Eistor offen,
 * von jeder Eis-Art ein Tier auf der Schneewiese (die Eis-Leiste voll) und die erste Heimfahrt mit dem Schlitten gemacht
 * (`packs.fahrt.schlitten`, Stufe `fest`); diesen Stand der Eis-Welt bei 1 und 2 auch mit `&eis=1`. Ohne Bahn bleibt
 * der Spielstand, wie er ist
 */
export function devProgress(dev: readonly PackId[], search: string, given: Progress): Progress {
  const digging = new URLSearchParams(search).get(DEV_DIG) === '1';
  const grubed = dev.includes('grube') ? (digging ? withDig(given) : withFunkel(given)) : given;
  const q0 = new URLSearchParams(search);
  const dragon = dragonIn(dev, q0);
  const dragoned = dragon ? withDragon(grubed, dragon, q0.get(DEV_EVENING) === '1', q0.get(DEV_OPEN) === '1') : grubed;
  const salamander = salamanderIn(dev, q0);
  const lavaed = salamander ? withSalamander(dragoned, salamander, q0.get(DEV_EVENING) === '1') : dragoned;
  const p = withLate(lavaed, dev, q0);
  if (!dev.includes('bahn')) return p;
  const built = builtIn(search);
  const packs = { ...p.packs, bahn: { built } };
  const fahrt = typeof p.packs.fahrt === 'object' && p.packs.fahrt !== null ? p.packs.fahrt : {};
  // gebaut: Der Zug steht da (Stufe `bereit`, wie nach Bau 1), wenn der Spielstand nicht schon weiter ist
  const was = (fahrt as { hoehle?: { stage?: unknown; gefahren?: unknown } }).hoehle;
  // Ausbau 2 mit offenem Höhlentor; nur `&vorladen=1` lässt es zu, damit die Grotte nicht schon mit dem Tor kommt;
  // Ausbau 1 mit `&tor=1`: das Hau-ruck ist gemacht, Bau 2 kommt mit der nächsten Fahrt
  const q = new URLSearchParams(search);
  const opened = (built === 2 && q.get(DEV_PRELOAD) !== '1') || (built === 1 && q.get(DEV_OPEN) === '1');
  const train = trainOf(was, opened, q.get(DEV_BAY) === '1');
  const open = opened ? [...new Set([...p.openGates, 'hoehle' as const])] : p.openGates;
  const feast = built === 2 && opened && q.get(DEV_FEAST) === '1';
  const garden = built === 2 && opened ? (feast ? withCave(p.garden) : withMole(p.garden)) : p.garden;
  if (!built) return withIce({ ...p, packs: { ...packs, fahrt } });
  const laid = { ...p, openGates: open, garden, packs: { ...packs, fahrt: { ...fahrt, hoehle: train } } };
  return q.get(DEV_ICE) === '1' ? withIce(laid) : laid;
}

/**
 * Glitzi vorspielen: Eistor und Höhlentor offen, jede Art von Lichtung, Eis und Höhle getroffen, Glitzi fällig am Bett
 * `bed` (mit `late` schlafend, `schlaeft`), außer der Spielstand ist schon weiter; mit `open` (`&tor=1`) ist das
 * Glitzerfeuer gemacht: Wolkentor offen, Glitzi das Pendel (Stufe `offen`)
 */
function withDragon(p: Progress, bed: RegionId, late: boolean, open = false): Progress {
  const fahrt = typeof p.packs.fahrt === 'object' && p.packs.fahrt !== null ? p.packs.fahrt : {};
  const wolken = typeof p.packs.wolken === 'object' && p.packs.wolken !== null ? p.packs.wolken : {};
  const met = REGIONS.filter((r) => DRAGON_BEDS.includes(r.id)).flatMap((r) =>
    r.animals.map(({ species }) => animalId(r.id, species)),
  );
  return {
    ...p,
    openGates: [...new Set([...p.openGates, 'eis' as const, 'hoehle' as const, ...(open ? ['wolken' as const] : [])])],
    met: [...new Set([...p.met, ...met])].sort(),
    packs: {
      ...p.packs,
      fahrt: { ...fahrt, wolken: open ? { stage: 'offen' } : { stage: 'faellig', ...(late && { schlaeft: true }) } },
      wolken: { ...wolken, bett: bed },
    },
  };
}

/**
 * Pünktchen vorspielen: Eis-, Höhlen- und Wolkentor offen, jede Art von Lichtung, Eis, Höhle und Wolken getroffen, Glitzi
 * Begleiter am Bett `bed` (Stufe `offen`, außer er ist schon weiter), Pünktchen fällig am Bett `bed` (mit `late`
 * schlafend, `schlaeft`), außer der Spielstand ist schon weiter. Der Pinguin wohnt schon auf der Schneewiese (`PINGUIN`,
 * wie beim Kind, das so weit kam): sonst wartete er an der Mündung der Eis-Welt und führte (`lead`), und solange er
 * führt, lockt nichts (`quiet`), Glitzi führte in der Lava-Welt nie (Nachtrag zu #96)
 */
function withSalamander(p: Progress, bed: RegionId, late: boolean): Progress {
  const record = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});
  const fahrt = record(p.packs.fahrt);
  const met = REGIONS.filter((r) => SALAMANDER_BEDS.includes(r.id)).flatMap((r) =>
    r.animals.map(({ species }) => animalId(r.id, species)),
  );
  const glitzi = record(fahrt.wolken).stage === 'fest' ? fahrt.wolken : { stage: 'offen' };
  const lava = record(p.packs.lava);
  const punkt = record(lava.punkt).stage ? lava.punkt : { stage: 'faellig', ...(late && { schlaeft: true }) };
  const penguin = p.garden.some((a) => a.id === PINGUIN) ? [] : [{ id: PINGUIN, species: 'pinguin' as const }];
  return {
    ...p,
    openGates: [...new Set([...p.openGates, 'eis' as const, 'hoehle' as const, 'wolken' as const])],
    met: [...new Set([...p.met, ...met])].sort(),
    garden: [...p.garden, ...penguin],
    packs: {
      ...p.packs,
      fahrt: { ...fahrt, wolken: glitzi },
      wolken: { ...record(p.packs.wolken), bett: bed },
      lava: { ...lava, punkt, bett: bed },
    },
  };
}

/**
 * Den alten Specht vorspielen: wie Pünktchen (`withSalamander`, mit Glitzi am Bett `bed`), dazu das Lavator offen
 * (Pünktchen zu Hause, Stufe `offen`), jede Art der Lava-Welt getroffen und der Specht fällig am Bett `bed` (mit `late`
 * schlafend, `schlaeft`), außer der Spielstand ist schon weiter
 */
function withSpecht(given: Progress, bed: RegionId, late: boolean): Progress {
  const record = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});
  const p = withSalamander(given, bed, late);
  const lava = REGIONS.find((r) => r.id === 'lava')?.animals.map(({ species }) => animalId('lava', species)) ?? [];
  const wald = record(p.packs.wald);
  const specht = record(wald.specht).stage ? wald.specht : { stage: 'faellig', ...(late && { schlaeft: true }) };
  return {
    ...p,
    openGates: [...new Set([...p.openGates, 'lava' as const])],
    met: [...new Set([...p.met, ...lava])].sort(),
    packs: {
      ...p.packs,
      lava: { ...record(given.packs.lava), punkt: { stage: 'offen' } },
      wald: { ...wald, specht, bett: bed },
    },
  };
}

/**
 * Die Boten der späten Welten vorspielen: den alten Specht (`&specht=1`), die Erdmännchen (`&erdmaennchen=1`), die
 * Otter (`&otter=1`) und Schnirkel (`&schnecke=1`)
 */
function withLate(p: Progress, dev: readonly PackId[], q: URLSearchParams): Progress {
  const late = q.get(DEV_EVENING) === '1';
  const specht = spechtIn(dev, q);
  const spechted = specht ? withSpecht(p, specht, late) : p;
  const erd = erdIn(dev, q);
  const erded = erd ? withErdmaennchen(spechted, erd, late) : spechted;
  const otter = otterIn(dev, q);
  const ottered = otter ? withOtter(erded, otter, late) : erded;
  const pilzfest = pilzfestIn(dev, q);
  if (pilzfest) return withPilzfest(ottered);
  const schnecke = schneckeIn(dev, q);
  return schnecke ? withSchnecke(ottered, schnecke, late) : ottered;
}

/**
 * Das Fest im Pilzwald vorspielen: wie Schnirkel (`withSchnecke`, Glitzi am Lichtungsbett), dazu das Pilztor offen
 * (Schnirkel zu Hause, Stufe `offen`), jede Art des Pilzwalds getroffen und das Fest fällig, außer der Spielstand ist
 * schon weiter (die Figur schläft im Bett aus `&bett=`, `pilzfestIn`)
 */
function withPilzfest(given: Progress): Progress {
  const record = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});
  const p = withSchnecke(given, 'lichtung', false);
  const pilze = REGIONS.find((r) => r.id === 'pilze')?.animals.map(({ species }) => animalId('pilze', species)) ?? [];
  const was = record(p.packs.pilze);
  const fest = record(was.fest).stage ? was.fest : { stage: 'faellig' };
  return {
    ...p,
    openGates: [...new Set([...p.openGates, 'pilze' as const])],
    met: [...new Set([...p.met, ...pilze])].sort(),
    packs: { ...p.packs, pilze: { bote: { stage: 'offen' }, fest } },
  };
}

/**
 * Die Erdmännchen vorspielen: wie den alten Specht (`withSpecht`, mit Glitzi am Bett `bed`), dazu das Tor im Spechtbaum
 * offen (der Specht zu Hause, Stufe `offen`), jede Art der Wald-Welt getroffen und die Erdmännchen fällig am Bett `bed`
 * (mit `late` schlafend, `schlaeft`), außer der Spielstand ist schon weiter
 */
function withErdmaennchen(given: Progress, bed: RegionId, late: boolean): Progress {
  const record = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});
  const p = withSpecht(given, bed, false);
  const wald = REGIONS.find((r) => r.id === 'wald')?.animals.map(({ species }) => animalId('wald', species)) ?? [];
  const sand = record(p.packs.sand);
  const erdmaennchen = record(sand.erdmaennchen).stage
    ? sand.erdmaennchen
    : { stage: 'faellig', ...(late && { schlaeft: true }) };
  return {
    ...p,
    openGates: [...new Set([...p.openGates, 'wald' as const])],
    met: [...new Set([...p.met, ...wald])].sort(),
    packs: {
      ...p.packs,
      wald: { ...record(given.packs.wald), specht: { stage: 'offen' } },
      sand: { ...sand, erdmaennchen, bett: bed },
    },
  };
}

/**
 * Die Otter vorspielen: wie die Erdmännchen (`withErdmaennchen`, mit Glitzi am Bett `bed`; am Zeltbett der Wüste wie am
 * Lichtungsbett), dazu das Sandtor offen (die Erdmännchen zu Hause, Stufe `offen`), jede Art der Wüste getroffen und die
 * Otter fällig am Bett `bed` (mit `late` schlafend, `schlaeft`), außer der Spielstand ist schon weiter
 */
function withOtter(given: Progress, bed: RegionId, late: boolean): Progress {
  const record = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});
  const p = withErdmaennchen(given, bed === 'sand' ? 'lichtung' : bed, false);
  const sand = REGIONS.find((r) => r.id === 'sand')?.animals.map(({ species }) => animalId('sand', species)) ?? [];
  const wasser = record(p.packs.wasser);
  const otter = record(wasser.otter).stage ? wasser.otter : { stage: 'faellig', ...(late && { schlaeft: true }) };
  return {
    ...p,
    openGates: [...new Set([...p.openGates, 'sand' as const])],
    met: [...new Set([...p.met, ...sand])].sort(),
    packs: {
      ...p.packs,
      sand: { ...record(given.packs.sand), erdmaennchen: { stage: 'offen' } },
      wasser: { ...wasser, otter, bett: bed },
    },
  };
}

/**
 * Schnirkel vorspielen: wie die Otter (`withOtter`, mit Glitzi am Bett `bed`; am Bett im Pfahlhaus wie am
 * Lichtungsbett), dazu das Muscheltor offen (die Otter zu Hause, Stufe `offen`), jede Art der Wasserwelt getroffen und
 * Schnirkel fällig am Bett `bed` (mit `late` ins Haus zurückgezogen, `schlaeft`), außer der Spielstand ist schon weiter
 */
function withSchnecke(given: Progress, bed: RegionId, late: boolean): Progress {
  const record = (v: unknown) => (typeof v === 'object' && v !== null ? (v as Record<string, unknown>) : {});
  const p = withOtter(given, bed === 'wasser' ? 'lichtung' : bed, false);
  const wasser =
    REGIONS.find((r) => r.id === 'wasser')?.animals.map(({ species }) => animalId('wasser', species)) ?? [];
  const pilze = record(p.packs.pilze);
  const bote = record(pilze.bote).stage ? pilze.bote : { stage: 'faellig', ...(late && { schlaeft: true }) };
  return {
    ...p,
    openGates: [...new Set([...p.openGates, 'wasser' as const])],
    met: [...new Set([...p.met, ...wasser])].sort(),
    packs: {
      ...p.packs,
      wasser: { ...record(given.packs.wasser), otter: { stage: 'offen' } },
      pilze: { ...pilze, bote, bett: bed },
    },
  };
}

/**
 * Mit der Grubenbahn: Funkel steht an seinem Halt in der Grotte (`packs.fahrt.grube`, Stufe `bereit`, sein Gang ist
 * gegraben), außer der Spielstand ist schon weiter; ob er schon gefahren ist (`gefahren`), bleibt
 */
function withFunkel(p: Progress): Progress {
  const fahrt = typeof p.packs.fahrt === 'object' && p.packs.fahrt !== null ? p.packs.fahrt : {};
  const was = (fahrt as { grube?: { stage?: unknown; gefahren?: unknown } }).grube;
  const stage = was?.stage === 'offen' || was?.stage === 'fest' ? was.stage : 'bereit';
  const grube = { stage, ...(was?.gefahren === true && { gefahren: true }) };
  return { ...p, packs: { ...p.packs, fahrt: { ...fahrt, grube } } };
}

/**
 * Mit der Grubenbahn und `&graben=1`: Der erste Maulwurf wohnt zu Hause, das Graben ist fällig (`packs.fahrt.grube`,
 * Stufe `faellig`; im Spiel reicht dafür sein Einzug, ohne Eintrag); der Gang ist noch Fels
 */
function withDig(p: Progress): Progress {
  const fahrt = typeof p.packs.fahrt === 'object' && p.packs.fahrt !== null ? p.packs.fahrt : {};
  const met = p.met.includes(FIRST_MOLE) ? p.met : [...p.met, FIRST_MOLE]; // er ist schon gefunden (kein Fragezeichen)
  return {
    ...p,
    met,
    garden: withMole(p.garden),
    packs: { ...p.packs, fahrt: { ...fahrt, grube: { stage: 'faellig' } } },
  };
}

/**
 * Der Stand der Eis-Welt, den das Kind vor der Bahn erreicht: Eistor offen, von jeder Eis-Art ein Tier auf der
 * Schneewiese (die Eis-Leiste voll), die erste Heimfahrt mit dem Schlitten gemacht (`packs.fahrt.schlitten`, Stufe `fest`)
 */
function withIce(p: Progress): Progress {
  const eis = REGIONS.find((r) => r.id === 'eis')?.animals ?? [];
  const home = new Set(p.garden.map((a) => a.id));
  const fahrt = typeof p.packs.fahrt === 'object' && p.packs.fahrt !== null ? p.packs.fahrt : {};
  return {
    ...p,
    openGates: [...new Set([...p.openGates, 'eis' as const])],
    garden: [
      ...p.garden,
      ...eis.map(({ species }) => ({ id: animalId('eis', species), species })).filter((a) => !home.has(a.id)),
    ],
    packs: { ...p.packs, fahrt: { ...fahrt, schlitten: { stage: 'fest' } } },
  };
}

/**
 * Eintrag des Zugs im Blick hinein: Stufe `offen` mit offenem Höhlentor, sonst `bereit` (wie nach Bau 1), außer der
 * Spielstand ist schon weiter; `bay`: die erste Fahrt ist gemacht (`gefahren`)
 */
function trainOf(was: { stage?: unknown; gefahren?: unknown } | undefined, opened: boolean, bay: boolean) {
  const stage = was?.stage === 'offen' || was?.stage === 'fest' ? was.stage : opened ? 'offen' : 'bereit';
  const ridden = stage === 'bereit' && (bay || was?.gefahren === true);
  return { stage, ...(ridden && { gefahren: true }) };
}

/** Laternenfahrt vorspielen: von jeder Höhlen-Art wohnt ein Tier am Höhlenbett (samt dem ersten Maulwurf) */
function withCave(garden: Progress['garden']): Progress['garden'] {
  const cave = REGIONS.find((r) => r.id === 'hoehle')?.animals ?? [];
  const home = new Set(garden.map((a) => a.id));
  const more = cave.map(({ species }) => ({ id: animalId('hoehle', species), species })).filter((a) => !home.has(a.id));
  return [...garden, ...more];
}

/** Nach Bau 2 wohnt der erste Maulwurf im Gehege am Höhlenbett (er zog mit Tok ein); schon da: dieselbe Liste */
const withMole = (garden: Progress['garden']): Progress['garden'] =>
  garden.some((a) => a.id === FIRST_MOLE) ? garden : [...garden, { id: FIRST_MOLE, species: 'maulwurf' }];

/** Spielt der Schalter Abend vor (`&abend=1`)? Nur zusammen mit einem Blick hinein (`dev`) */
export const devLate = (dev: readonly PackId[], search: string): boolean =>
  dev.length > 0 && new URLSearchParams(search).get(DEV_EVENING) === '1';

/**
 * Laterne, die der Schalter der Figur in die Hand gibt (`&laterne=1`): die der Grotte, wenn sie im Höhlenbett aufwacht
 * (`home`), sonst keine
 */
export const devLamp = (home: RegionId | null, search: string): RegionId | undefined =>
  home === 'hoehle' && new URLSearchParams(search).get(DEV_LAMP) === '1' ? 'hoehle' : undefined;

/**
 * Speicher für den Entwickler-Schalter: liest den Spielstand des Kindes, schreibt aber nur in den Arbeitsspeicher. So
 * ändert nichts, was im Blick hinein geschieht (Speichern, Menü: neue Welt, Welt löschen, Ton, Elternschalter), den
 * Spielstand im `localStorage`; nach dem Neuladen ist alles vergessen
 */
export function sandbox(store: Store): Store {
  const own = new Map<string, string | null>(); // null: hier gelöscht
  return {
    getItem: (k) => (own.has(k) ? own.get(k)! : store.getItem(k)),
    setItem: (k, v) => void own.set(k, String(v)),
    removeItem: (k) => void own.set(k, null),
  };
}
