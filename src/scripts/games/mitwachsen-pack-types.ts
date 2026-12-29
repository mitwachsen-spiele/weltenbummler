// Welt-Pakete – nur Typen: Was eine Welt hinter einem Tor dem Kern liefert. Der Kern (Spielseite, sofort geladen) kennt
// Regeln, Eingabe, Lichtung und Tiere; alles, was nur eine Welt braucht (Gelände, Wohnorte, Regeln ihres Schlüssels),
// steckt in ihrem Paket unter src/scripts/games/worlds/<welt>/ und kommt per import() (einziger Einstieg: index.ts).
// Fehlt ein Paket (noch nicht nötig oder Laden gescheitert), baut die Welt hinter dem Gang seines Tors eine Klippe;
// das Spiel läuft ohne. Wann es nötig ist, entscheidet mitwachsen-pack.ts (`needsPack`).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Welt-Pakete“)

import type { Dir, Part } from '../../lib/games/front';
import type { GateId, Point, RegionId, SpeciesId } from '../../data/games/mitwachsen';
import type { RideId } from '../../data/games/mitwachsen-rides';
import type { StoryId } from '../../data/games/mitwachsen-stories';
import type { Age } from '../../data/games/mitwachsen-stage';
import type { GeheimortId } from '../../data/games/mitwachsen-geheimorte';
import type { Thing } from '../../data/games/mitwachsen-dinge';
import type { Greet } from '../../data/games/mitwachsen-species';
import type { Cell } from './mitwachsen-cell';
import type { Portal, PortalId } from './mitwachsen-portal';

/**
 * Kennung eines Welt-Pakets: die Gegend hinter einem Tor, deren Welt es baut (Eis-Welt, Höhlenwelt), oder ein Paket, das
 * keine eigene Welt hat: `'bahn'` legt etwas in die gebauten Welten (das Gleis der Höhlenbahn auf Lichtung und Grotte,
 * `WorldPack.lay`), `'fahrt'` bringt nur Regeln (die Fahr-Engine aller Fahrzeuge, `WorldRules.ride`), `'grube'` legt
 * das Gleis des Grubenbähnchens Funkel in die Grotte und bringt das Bähnchen (`WorldRules.vehicle`). Unter ihr steht
 * auch sein Zustand in `State.packs` (`packs.fahrt`: der Spielstand der Fahrzeuge); je Kennung ein Lader in
 * mitwachsen-packs.ts
 */
export type PackId = Exclude<RegionId, 'lichtung'> | 'bahn' | 'fahrt' | 'grube';

/** Gang hinter einem Tor, in Koordinaten u (entlang des Tors) und t (nach außen) */
export type Gang = {
  at: (u: number, t: number) => Point;
  depth: number; // t der Torreihe
  end: number; // letzte Reihe des Gangs durch den Felsring
  half: number; // Boden des Gangs: u von −half bis half
  wall: number; // daneben auf jeder Seite so viele Felder Wand
  aside?: Aside; // Lage der Welt neben dem Gang, wenn der Kern sie gerückt hat (Wolkenwelt und Lava-Welt, `asideOf`)
};

/**
 * Lage einer Welt, die neben ihren Gang rücken darf (`Region.aside`, Umbau U4 #48: sonst läge sie hinter der Eis-Welt,
 * ihr Steg wäre bis 184 Felder lang): Mitte bei t = `centre`, quer um `side` Felder versetzt; ihr Steg biegt in der
 * Reihe `turn` quer zur Seite (`stegOf` in mitwachsen-behind.ts). Ohne Versatz (`side` 0) liegt sie gerade dahinter
 */
export type Aside = {
  centre: number;
  side: number;
  turn: number;
  /**
   * Nur bei einer Welt, die ausweicht (`Region.yields`, die Wald-Welt): Sie liegt samt Steg und Abstand fern dessen, was
   * die späteren Welten ohne sie belegen (die Grotte); dann suchen diese ihren Platz, als gäbe es sie nicht (`roomOf`)
   */
  clear?: true;
  /**
   * Nur bei einer Welt mit `Region.wayClear` (die Wüstenwelt, #217 Aufgabe 2), wenn schon die Verlängerung ihres Gangs
   * eine frühere Welt berührt: Ihr Steg hält keinen Abstand, nur Boden und Wulst liegen fern der anderen Welten (sonst
   * fand sie in den Seeds 140, 320 und 628 keinen Platz); so gehört auch nur er zu ihrem Land (`movedLand`)
   */
  narrow?: true;
  /**
   * Nur bei einer Welt mit `Region.wayClear`: Sie fand weder gerade hinter noch neben ihrem Gang eine Lage fern der
   * früheren Welten und liegt gerade dahinter, ihr Land berührt dort eine frühere Welt. Darf nie vorkommen (Test über
   * Seeds 1–900 in worlds/sand/mitwachsen-sand-weg.test.ts)
   */
  touches?: true;
};

/** Lage einer Welt hinter ihrem Gang: ihr Bett und alle Felder samt Klippen (wo ihre Mitte liegt, weiß nur ihr Paket) */
export type KesselPlace = { bed: Point; cells: readonly Point[] };

/**
 * Eine gebaute Welt: Bett, ihre Felder (`realm`, als "x,y"), Wohnplätze und Wohnorte ihrer Tiere, Klangstein und
 * Portal, wenn sie eins hat (als Eintrag für `world.portals`)
 */
export type Kessel = {
  bed: Point;
  realm: ReadonlySet<string>;
  spots: readonly Point[];
  spawns: ReadonlyMap<string, Point>;
  /** Ruheplätze einzelner Tiere (`World.rests`, #336 R2: die Gäste unter den Akazien und an der Säule der Wüste) */
  rests?: ReadonlyMap<string, Point>;
  stone: Point;
  /** weitere Klangsteine dieser Welt mit eigener Geschichte (Grotte: `lichtgeister` in der Kristallhalle) */
  more?: readonly [StoryId, Point][];
  /** ihr Portal (die Wolkenwelt hat bis Lieferung 4 noch keins) */
  portal?: [PortalId, Portal];
  /**
   * Ihre freie Stelle für eine Gegend in ihr (`Region.within`, #234 P3: die Wüste für die Pyramide von innen); ohne sie
   * baut die Welt dort nichts
   */
  inside?: InsideSlot;
  /**
   * Türen dieser Welt zu ihren Geheimorten an der Stelle weit weg (#255 K0, `Region.far`): Der Ort liegt fern aller Welten
   * in seinem Platz (`FAR_SLOTS`), hier draußen ist nur seine Tür. Ohne Eintrag baut die Welt den Ort nicht
   */
  doors?: Partial<Record<GeheimortId, InsideDoor>>;
};

/**
 * Freie Stelle einer Welt für eine Gegend in ihr (#234 P3, „Gegend in einer Gegend“, Bau-Notiz in
 * docs/games/pyramide-innen.md): ein Rechteck `area` in den Lagen [quer, nach Norden] der äußeren Welt (Grenzen
 * eingeschlossen), `at` bildet diese Lagen auf Felder der Karte ab (wie der Grundriss der äußeren Welt), `door` ist das
 * Feld der Tür in der äußeren Welt, durch die es später hinein und hinaus geht (P5). Neutral: In den Typen kommt kein
 * bestimmter Ort vor, so nutzt sie auch der Unterwasser-Teil der Wasserwelt (#235)
 */
export type InsideSlot = {
  at: (u: number, v: number) => Point;
  area: { x0: number; y0: number; x1: number; y1: number };
  door: Point;
  /**
   * P5: die Felder der Tür draußen (fest), quer von links nach rechts: Wer bei wacher Tür (`open`) dagegen läuft, geht
   * hinein. `porch`: die Felder davor, auf denen man nach dem Hinausgehen steht (gleiche Reihe, `door` ist das erste)
   */
  gate: readonly Point[];
  porch: readonly Point[];
  /** P5: Ist die Tür wach? Die Regel der äußeren Welt (die Wüste: `doorStage` ist `wach`), mit Spielstufe `age` */
  open: (packs: Readonly<Record<string, unknown>>, age: Age) => boolean;
};

/**
 * Tür einer Welt zu einem Geheimort an der Stelle weit weg (#255 K0, `Kessel.doors`): die Felder der Tür draußen wie bei
 * `InsideSlot`; Rechteck und Abbildung kommen vom Platz des Orts (`farSlot` in mitwachsen-ferne.ts), nicht von der Welt
 */
export type InsideDoor = Pick<InsideSlot, 'door' | 'gate' | 'porch' | 'open'> & {
  /**
   * #327: die Felder vor der verschlossenen Tür (Vorfeld, mitwachsen-vorfeld.ts), wenn es nicht `porch` ist: dort liegt
   * der Stein, dort schwenkt die Kamera zur Tür (die Glutküche: am Westufer, die Platten über die Lava kommen erst mit
   * dem Ort)
   */
  vorfeld?: readonly Point[];
};

/**
 * Der Weg durch die Tür eines Innenraums (#234 P5), aus der freien Stelle (`InsideSlot`) und den Etagen des Pakets
 * (`buildInside` in mitwachsen-inside.ts), alle Felder der Karte. Draußen: Tür `gate`, davor `porch`, Blick hinaus
 * `outward`, wach nach `open`. Drinnen: Tür `inner` (Felder, auf die man tritt, um hinauszugehen), Ankunft `landing`
 * (gleiche Reihe wie `gate`), Blick hinein `inward`. `stairs`: je Feld einer Treppe ("x,y") die Ankunft am Absatz der
 * anderen Etage und der Blick dort. Neutral: kein bestimmter Ort in den Typen (auch der Unterwasser-Teil, #235)
 */
export type InsideWay = {
  region: RegionId;
  gate: readonly Point[];
  porch: readonly Point[];
  outward: Dir;
  open: InsideSlot['open'];
  inner: readonly Point[];
  landing: readonly Point[];
  inward: Dir;
  stairs: ReadonlyMap<string, { to: Point; dir: Dir }>;
};

/**
 * Was eine Gegend in einer Gegend baut (`WorldPack.inside`): Bett, Felder, Wohnplätze und Wohnorte, ohne Klangstein und
 * Portal; seit P5 der Weg durch ihre Tür (`way`, ohne `region`: die setzt der Kern). Seit #255 K1 ist das Bett drinnen
 * wahlweise (`bed` fehlt: Riff und Garten oben haben ihr Bett draußen): Dann schläft und wacht man im Bett der Welt mit
 * der Tür (`Region.within`), auch nach dem Mond-Knopf
 */
export type InsideBuilt = Pick<Kessel, 'realm' | 'spots' | 'spawns'> & {
  bed?: Kessel['bed'];
  way?: Omit<InsideWay, 'region'>;
};

/** Was die Spielseite von den Innenräumen der Welt sieht (`World` erfüllt es; hier ohne sie, weil die Welt diese Datei kennt) */
export type InsideWorld = {
  insides?: ReadonlyMap<RegionId, InsideWay>;
  /** Türen zu Geheimorten, wie ihre Welten sie melden, auch ohne Schalter (`Realms.doors`, #327) */
  doors?: ReadonlyMap<RegionId, InsideDoor>;
  realm(x: number, y: number): RegionId;
};

/**
 * Ereignis eines Innenraums (#234 P5): hineingegangen (`in`), zu Fuß durch die Tür hinaus (`out`), über eine Treppe in
 * die andere Etage (`stair`), mit dem Raus-Knopf oder Escape hinaus (`raus`), seit P10 mit dem Mond-Knopf ins Bett der
 * Bettkammer (`mond`, danach schläft die Figur), seit P11 durch einen offenen Geheimgang (`geheim`) und der Flug am
 * Schluss vor die Tür (`flug`), seit #255 K2 der Morgen-Ruf (`morgen`: Glitzi bringt Jonas nach dem Aufwachen vor die
 * Tür, die über Nacht aufwachte; die Figur steht draußen), seit #255 X1d das Sinken auf einem Geheimweg hinab vor die
 * Tür (`sinken`, Toks Korb-Aufzug im Garten oben). `region`: die Gegend des Innenraums; `fade`: so lange (ms) blendet das
 * Bild warm ab (bei reduzierter Bewegung ein harter Schnitt)
 */
export type InsideEvent = {
  type: 'inside';
  what: 'in' | 'out' | 'stair' | 'raus' | 'mond' | 'geheim' | 'flug' | 'sinken' | 'morgen';
  region: RegionId;
  fade: number;
};

/**
 * Ereignis aus den Regeln einer Welt (Eis-Welt: ein Schneehaufen wächst um eine Kugel, Stufe 1 bis 3; ein Eiszapfen
 * des Glockenspiels klingt mit seiner Tonhöhe `note`, 0 tief. Höhlenwelt: eine Kristallsäule des Säulen-Glockenspiels
 * klingt mit ihrem Ton `note`, 0 = C5, `perch`: Sitzplatz im Kristallbogen nahe der Säule, an dem gerade eine Fledermaus
 * hängt (die verschlafene Fledermaus, die nach je vier Tönen eine Runde dreht), keiner: fehlt; der Grottenolm taucht am
 * Ende des Stegs auf (x, y: die Planke); die Figur läuft gegen das Netz einer Tupfspinne (x, y: das Netz); die Figur nimmt die Kristall-Laterne von ihrem Sockel (x, y: der Sockel);
 * Hau-ruck am Höhlentor: das Hau-ruck beginnt (`n` 0) bzw. ein Stoß rollt den Stein (`n` 1 bis 3; x, y: Mitte der Tür;
 * `who`: Tok, er lehnt sich mit an den Stein); Grubenbahn: die Figur läuft gegen ein Klingeltor des Glitzergangs (x, y: das
 * Tor; es spielt drei Töne, Funkel am Halt antwortet, `answer`: nur, wenn er nicht schläft))
 */
export type PackEvent =
  | { type: 'snowman'; x: number; y: number; stage: number }
  | { type: 'icicle'; x: number; y: number; note: number }
  | { type: 'column'; x: number; y: number; note: number; perch?: Point }
  | { type: 'olm'; x: number; y: number }
  | { type: 'web'; x: number; y: number }
  | { type: 'chimegate'; x: number; y: number; answer: boolean }
  | { type: 'lantern'; x: number; y: number }
  | { type: 'heave'; x: number; y: number; n: number; who?: string }
  | { type: 'lapstone'; x: number; y: number; n: number } // Zahlenstein an einer Rundfahrt gewählt: so viele Runden (Issue 48)
  | { type: 'numflag'; x: number; y: number; n: number } // Zahlen-Fähnchen der Eis-Welt bimmelt (Issue 52)
  | { type: 'treelamp'; x: number; y: number } // Laternen-Tanne der Eis-Welt angezündet (bleibt an, gleich gespeichert)
  | { type: 'caveshroom'; x: number; y: number } // schlafender Leuchtpilz der Grotte geweckt (bleibt an, gleich gespeichert; Issue 56)
  | { type: 'cavetower'; x: number; y: number; stage: number } // Kristalltürmchen um eine Stufe gewachsen (gleich gespeichert)
  | { type: 'numstone'; x: number; y: number; n: number } // Zahlen-Kristall der Grotte klingt
  | { type: 'echo'; x: number; y: number } // Echo-Wand der Grotte antwortet
  | { type: 'friends'; x: number; y: number } // „Neue Freunde sind da“ in der Wolkenwelt: nur ihr Ruf (die Stimmen der vier Neuen)
  | { type: 'bridge'; x: number; y: number; n: number } // Brückenschalter der Wolkenwelt: Brücke `n` (0 = A … 4 = E) geht an (bleibt an, gleich gespeichert; #34)
  | { type: 'stripe'; x: number; y: number; band: number } // Farbstreifen einer angeschalteten Regenbogenbrücke klingt beim Betreten (Band 0 … 5)
  | { type: 'sheep'; x: number; y: number; stage: number } // Wolkenhaufen der Wolkenwelt wächst (Stufe 1 … 3, 3: Wolkenschaf; gleich gespeichert; #35)
  | { type: 'bleat'; x: number; y: number } // ein fertiges Wolkenschaf blökt, wenn die Figur hineinläuft
  | { type: 'cloudstone'; x: number; y: number; n: number } // Zahlenstein der Glitzerblase betreten: so viele Runden (#27)
  | { type: 'potstone'; x: number; y: number; n: number } // Zahlenstein des Stapftopfs betreten: so viele Runden (#96, Aufgabe 7)
  | { type: 'numstar'; x: number; y: number; n: number } // Sternchen der Wolkenwelt klingt beim Betreten und zeigt seine Ziffer
  | { type: 'bounce'; x: number; y: number; n: number } // Wolken-Trampolin federt die Figur hoch (`n`: der wievielte Sprung in Folge, 0 … 4; #26)
  | { type: 'fountain'; x: number; y: number } // Glitzerbrunnen der Wolkenwelt sprudelt und spielt seine Melodie
  | { type: 'pond'; x: number; y: number; n: number } // Sternenteich der Wolkenwelt klingt (Ton `n`, 0 … 3)
  | { type: 'dandelion'; x: number; y: number } // Pusteblume der Wolkenwelt: Die Schirmchen fliegen
  // Geysirstein der Lava-Welt (Ziffer `n`, 1 … 3) pustet (#96); `bumped`: angestoßen, Wolke und Ton erst nach `BUMP_DELAY`
  | { type: 'geysir'; x: number; y: number; n: number; bumped?: true }
  // Ruf einer Art der Lava-Welt, die das Kind noch nicht getroffen hat (Begegnung, #96 Aufgabe 3): nur ihr Ruf mit der
  // Stimme `voice` (nicht `species`: Ereignisse mit `species` sind Rufe eines Tiers selbst)
  | { type: 'meet'; x: number; y: number; voice: SpeciesId }
  // Spielorte der Lava-Welt (#96, Aufgabe 10): ein Zahlenstein des Zahlenpfads klingt (Zahl `n`, 1 … 9), eine Säule der
  // Säulenorgel klingt (Ton `n`, 0 … 4), eine Kullerglut kullert zwei Felder zur Seite (`dx`, `dy`) und summt, das
  // Steinmännchen `n` (0 … 2) bekommt einen Stein obendrauf (Stufe `stage` 1 … 3, gleich gespeichert; 3 und schon voll:
  // `full`, es klackt nur)
  | { type: 'lavanum'; x: number; y: number; n: number }
  | { type: 'organ'; x: number; y: number; n: number }
  | { type: 'kuller'; x: number; y: number; dx: number; dy: number }
  | { type: 'cairn'; x: number; y: number; n: number; stage: number; full?: true }
  // Pünktchen sitzt tagsüber auf seinem warmen Stein am Kachelofen-Bett (Nachtrag zu #96): Hineinlaufen, er antwortet
  // freundlich mit seinen fünf Tönen, die Punkte leuchten nacheinander auf (führt nie, folgt nie)
  | { type: 'punkt'; x: number; y: number }
  // Kein stummer Platz (#137 Aufgabe 2): ein Ort der Lava-Welt antwortet, wenn die Figur hineinläuft (Glutstern,
  // Dampfgarten, Dampfloch, warmes Becken, Blubberschlamm; worlds/lava/mitwachsen-lava-antwort.ts)
  | { type: 'lavaort'; x: number; y: number; ort: LavaOrt }
  // Ein Lavaschwimmer der Lava-Welt ist getroffen (#137 Aufgabe 5): das Glutseepferdchen, wenn die Figur an seine
  // Glutpfütze kommt (x, y: das Feld der Pfütze), der Lavawal, wenn sie am Ufer steht und er vorbeischwimmt (x, y: sein
  // Feld); `who` die Kennung; gleich gespeichert, Bild und Ton aus dem Paket
  | { type: 'wesen'; x: number; y: number; who: string }
  // Ein Wesen drinnen (#234 P9, neutral in mitwachsen-inside-wesen.ts, `BeingEvent`): Die Figur lief hinein, es
  // antwortet (`act` 'antwort'), oder sie kam in diesem Besuch zum ersten Mal nah (`nah`, Pyramide: Sand rieselt vor der Mumie);
  // `who` seine Art aus dem Paket, x, y sein Feld; Bild und Ton aus dem Paket. `fade` (#255 X5b, ms): Bei reduzierter
  // Bewegung blendet die Spielseite kurz ab (der Sprung im Wolkenschloss: statt des Bogens steht die Figur gleich drüben)
  | { type: 'innenwesen'; x: number; y: number; who: string; act: 'antwort' | 'nah'; fade?: number }
  // Orte der Wald-Welt, die antworten (#147 Aufgabe 5, worlds/wald/mitwachsen-wald-orte.ts): unter dem Wurzelbogen
  // hindurch, in einen Laubhaufen, ein Rindenschiffchen schwimmt los (`boat` `ab`; `voll`: der Bach ist voll, der Stapel wackelt
  // nur) bzw. landet am Biberteich (`an`, x, y: der Landeplatz), ein Klangholz klingt (Ton `n` 0 … 4), eine Baumscheibe
  // des Zahlenpfads (Zahl `n` 1 … 5)
  | { type: 'wurzelbogen'; x: number; y: number }
  | { type: 'laubhaufen'; x: number; y: number }
  | { type: 'schiffchen'; x: number; y: number; boat: 'ab' | 'voll' | 'an' }
  | { type: 'klangholz'; x: number; y: number; n: number }
  | { type: 'waldzahl'; x: number; y: number; n: number }
  // Beeren an einer Beerenhecke der Wald-Welt gepflückt bzw. am Biberteich Wasser geschöpft (x, y: Busch bzw. Wasser):
  // nur für das Hinführen (gefunden), Bild und Ton macht der Handgriff des Kerns
  | { type: 'waldbeeren'; x: number; y: number }
  | { type: 'waldteich'; x: number; y: number }
  // Die Damm-Aufgabe am Biberteich (#255 X6e, worlds/wald/mitwachsen-damm.ts): ein Bündel Stöcke vom Haufen genommen
  // (`nehmen`), eine Lücke im Damm geschlossen („tock“, `n` die wievielte), die letzte (`zu`); Bild und Ton im Paket
  | { type: 'waldamm'; x: number; y: number; was: 'nehmen' | 'tock' | 'zu'; n?: number }
  // Baumscheibe vor der Station der Eichelgondel betreten (#147 Aufgabe 6): so viele Runden (`n` 1 … 3)
  | { type: 'gondelzahl'; x: number; y: number; n: number }
  // Ein Ort der Wüstenwelt antwortet (#217 Aufgabe 5, worlds/sand/mitwachsen-sand-orte.ts; Bild und Ton aus ihrem
  // Paket): `ort` welcher, `n` je Ort (Ton des Krugs, Türme der Sandburg, ob der Erdmännchenbau pfeift, welcher Halt …)
  | SandortEvent
  // Ein Ort der Wasserwelt antwortet (#235 W6, worlds/wasser/mitwachsen-wasser-orte.ts; Bild und Ton aus ihrem Paket):
  // `ort` welcher, `n` je Ort (ob der Wasserfall rauscht, welche Postkarte), `greets` Tiere, die dazu ihren Trick zeigen
  | WasserortEvent
  // Ein Ort des Pilzwalds antwortet (#298 PZ7, worlds/pilze/mitwachsen-pilze-orte.ts; Bild und Ton aus seinem Paket):
  // `ort` welcher, `n` je Ort (Größe des Hüpfhuts, Ton des Glockenpilzes), `greets` Tiere, die dazu einen Trick zeigen
  // (`trick`, sonst ihren eigenen)
  | PilzortEvent;

/**
 * Ein Ort der Wüstenwelt antwortet (`PackEvent` `sandort`); auch aus der Fahr-Engine (`RideEvents`: Die Dattelbahn fährt
 * über den Kamm der singenden Düne, #217 Aufgabe 8)
 */
export type SandortEvent = { type: 'sandort'; x: number; y: number; ort: SandOrt; n?: number };

/**
 * Orte der Wüstenwelt, die antworten (#217 Aufgabe 5): Klangkrug, singende Düne, Blüte im Kakteengarten (gegossen) und
 * Kaktus ohne Wasser, Echo am Sandsteinfelsen, Sandburg, Erdmännchenbau, Sand stiebt auf einer Düne, Glitzerspur vom
 * Gipfel der großen Düne, schlafende Tür, Halt der Dattelbahn, Rad des Brunnens mit voller Kanne,
 * Wasserloch, gepflückte Palme und gepflückter Kaktus der Oase, Futtertrog und Wasserbecken am Zeltbett mit leeren
 * Händen; `schoepfen`, `datteln`, `feigen`: nur gefunden (am
 * Brunnen geschöpft, Datteln oder Feigen gepflückt; Bild und Ton macht der Handgriff des Kerns). Pyramide außen (#217
 * Aufgabe 11): `fackel` Glitzi pustet eine kalte Feuerschale an (`n`: wie viele jetzt brennen, 1 … 6), `warm` vor einer
 * brennenden Schale hält Glitzi kurz die Hände warm, `wind` die Sturmglocke schiebt sanft zurück, `sturm` die sechste
 * Flamme brennt, der Sturm zieht ab (einmal im Spiel). Buddelstellen (#217 Aufgabe 11b): `buddeln` die Figur beginnt
 * an der Stelle `n` zu buddeln, `fund` der Fund der Stelle `n` kommt aus dem Loch (ein sanfter Ton je Fund), `zu` die
 * Stelle ist heute schon gebuddelt (still, ein wenig Sand stiebt)
 */
export type SandOrt =
  | 'krug'
  | 'duene'
  | 'bluete'
  | 'garten'
  | 'echo'
  | 'burg'
  | 'bau'
  | 'puff'
  | 'gipfel'
  | 'tuer'
  | 'halt'
  | 'rad'
  | 'wasser'
  | 'palme'
  | 'kaktus'
  | 'trog'
  | 'becken'
  | 'schoepfen'
  | 'datteln'
  | 'feigen'
  | 'fackel'
  | 'warm'
  | 'wind'
  | 'sturm'
  | 'buddeln'
  | 'fund'
  | 'zu';

/**
 * Ein Ort der Wasserwelt antwortet (`PackEvent` `wasserort`, #235 W6): `greets` Kennungen der Tiere, die dazu ihren Trick
 * zeigen (`Species.greet`: am Gezeitenbecken dreht der Seestern einen Arm, die Krabbe winkt), ohne Ton und ohne Treffen
 */
export type WasserortEvent = {
  type: 'wasserort';
  x: number;
  y: number;
  ort: WasserOrt;
  n?: number;
  greets?: readonly string[];
};

/**
 * Orte der Wasserwelt, die antworten (#235 W6): `leuchtturm` das Licht dreht sich einmal langsam, die Möwe landet;
 * `rauschen` die Figur kommt an den Wasserfall (`n` 1: leises Rauschen, 0: still); `vorhang` hinter dem Vorhang des
 * Wasserfalls, dort wird es hell und still; `fische` am Ende des langen Stegs springt der Fischschwarm; `becken` im
 * Gezeitenbecken; `schilf` das Schilf wiegt sich wie eine Welle, ein Ohr taucht in der Lagune auf; `post` die
 * Flaschenpost zeigt ihre Postkarte (`n`: die wievielte); `kokos`, `seegras`: nur gefunden (gepflückt; Bild und Ton
 * macht der Handgriff des Kerns); seit #336 R3a `tretboot`: das Kind steigt ins Tretboot (`n` 0) oder aus (1), Glitzi
 * ruft zu ihm (2); still
 */
export type WasserOrt =
  'leuchtturm' | 'rauschen' | 'vorhang' | 'fische' | 'becken' | 'schilf' | 'post' | 'kokos' | 'seegras' | 'tretboot';

/**
 * Ein Ort des Pilzwalds antwortet (`PackEvent` `pilzort`, #298 PZ7): `greets` Kennungen der Tiere, die dazu still einen
 * Trick zeigen, `trick` welchen (ohne: den eigenen ihrer Art, `Species.greet`): Auf der Hüpfhutwiese fliegt der
 * Marienkäfer auf und landet wieder (`loop`), im Tanzkreis drehen sich die Hütchen (`twirl`), am Tauteich blinzelt die
 * Kröte (`blink`), am Krötenstein bläst sie die Backen auf (ihr eigener)
 */
export type PilzortEvent = {
  type: 'pilzort';
  x: number;
  y: number;
  ort: PilzOrt;
  n?: number;
  greets?: readonly string[];
  trick?: Greet;
};

/**
 * Orte des Pilzwalds, die antworten (#298 PZ7): `hut` ein Hüpfhut federt, die Figur hüpft (`n`: Größe 0 … 2);
 * `puste` ein Pustepilz pustet eine Sporenwolke; `glocke` ein Glockenpilz im Tanzkreis nickt und klingt (`n`: sein Ton
 * 0 … 7); `teich` am Tauteich geschöpft, Ringe auf dem Wasser; `stein` auf dem Krötenstein, die Seerosen-Pilze öffnen
 * sich; `spur` Schnirkels Glitzerspur funkelt unter den Füßen. Das Besondere (#298 PZ13, worlds/pilze/mitwachsen-pilze-fest.ts):
 * `fleck` auf der Rampe des Weltenpilzes leuchtet der Fleck einer Welt auf (`n`: Stelle in `FLECKEN`, −1: Glitzis stiller
 * Ruf), `oben` auf dem Hut leuchten alle übrigen ab `n`, `kette` Glitzi hängt auf der Lichtung die Wimpelkette auf,
 * `bote` ein Bote auf der Lichtung winkt (`n`: Stelle seiner Welt in `FLECKEN`)
 */
export type PilzOrt = 'hut' | 'puste' | 'glocke' | 'teich' | 'stein' | 'spur' | 'fleck' | 'oben' | 'kette' | 'bote';

/**
 * Orte der Lava-Welt, die antworten (#137 Aufgabe 2); `wach`: der Glutstern leuchtet unter dem Feuersalamander auf, wenn
 * das Kind den Glutriss-Platz betritt und er aufwacht (#137 Aufgabe 5)
 */
export type LavaOrt = 'stern' | 'wach' | 'garten' | 'loch' | 'becken' | 'schlamm';

/**
 * Bekommt die Figur zu diesem Ereignis einen Hüpfer und Glitzern, und wird gesichert (Spielseite)? An einem Steinmännchen,
 * das wächst; ist es schon voll (`full`), klackt es nur
 */
export const cheers = (e: PackEvent): boolean => e.type === 'cairn' && !e.full;

/**
 * Was die Regeln einer Welt vom Zustand sehen und ändern dürfen: den gespeicherten Zustand der Welt-Pakete (`packs`, je
 * Paket unter seiner Kennung in seinem eigenen Format; der Kern trägt ihn nur und speichert ihn mit), Figur und Tiere,
 * Takt und Beginn des Rituals am Eistor (`ritual`, mitwachsen-guide.ts), die Laterne in der Hand (`lamp`, nicht gespeichert)
 */
export type Ruled = {
  packs: Record<string, unknown>;
  tick: number;
  ritual: number;
  player: { x: number; y: number };
  animals: {
    id: string;
    species: SpeciesId;
    x: number;
    y: number;
    dir: Dir;
    mode: string;
    rest: number;
    aloft?: true;
  }[];
  lamp?: RegionId; // die Figur trägt die Laterne dieser Gegend (Grotte: Kristall-Laterne; der Kern legt sie zurück)
  dozing?: readonly string[]; // Fahrzeuge, die am Halt schlafen (`State.dozing`, nur lesen)
  laps?: Partial<Record<string, number>>; // gewählte Runden je Rundfahrt (`State.laps`, nicht gespeichert)
  bucket?: boolean; // Eimer oder Kanne voll Wasser in der Hand (`State.bucket`): Ein Ort darf ihn leeren (der Kakteengarten der Wüste)
  day?: number; // Tage, die die Welt schon erlebt hat (`State.day`, nur lesen): Ein Ort zählt seine Töne je Tag (die Wüste)
  age?: Age; // Spielstufe dieser Welt (`State.age`, nur lesen, #234 P2): die Tür der Pyramide antwortet wach anders (#217 Aufgabe 11)
};

/**
 * Eine Fahrt mit einem Fahrzeug (nicht gespeichert; Regeln im Paket der Fahrzeuge, worlds/fahrt/mitwachsen-ride.ts): `phase`
 * eingestiegen (`seated`, gleich geht es los), unterwegs (`go`), hält vor einem Hindernis (`stop`), angekommen (`arrive`,
 * gleich steigt die Figur aus); `at` Takt, an dem die Phase begann; `pos` Fortschritt auf der Strecke in Feldern,
 * `speed` Felder je Takt; `to` Halt, zu dem es fährt: sein Zuhause in der Welt (`home`) oder der Halt auf der
 * Lichtung (`out`; für das Kind die Heimfahrt); `feast` die Festfahrt (erste Heimfahrt);
 * `jingleAt` Takt des letzten Bimmelns; `greeted` Tiere, die auf der Festfahrt schon gewinkt haben; `stopover` ein Halt
 * unterwegs, den das Paket des Fahrzeugs beim Abfahren ansagt (`Vehicle.depart`, `Vehicle.hold`): steht noch aus
 * (`ahead`) oder ist gemacht (`done`; der Zug bei Bau 2: Tok versenkt den Prellbock und fährt dann im hinteren Wagen mit);
 * `from` beginnt die Fahrt mitten auf der Strecke (`Vehicle.onward`, der Zug aus der Bucht in die Höhle): an welchem
 * Halt eingestiegen wurde (`end`, sonst immer der Halt gegenüber von `to`) und bei welchem Fortschritt (`pos`)
 */
export type Ride = {
  id: RideId;
  phase: 'seated' | 'go' | 'stop' | 'arrive';
  at: number;
  pos: number;
  speed: number;
  to: 'home' | 'out';
  feast: boolean;
  jingleAt: number;
  greeted: string[];
  stopover?: 'ahead' | 'done';
  from?: { end: 'home' | 'out'; pos: number };
  laps?: number; // Rundfahrt: so viele Runden kommen noch, die laufende mitgezählt (fehlt: eine)
  was?: number; // Fortschritt vor dem letzten Takt unterwegs: Von dort gleitet das Bild zum neuen (der Glutballon)
  before?: number; // Fortschritt vor dem vorletzten Takt: Das Bild läuft einen halben Takt hinterher (glide-clock.ts)
  held?: number; // Fortschritt, an dem es zuletzt unterwegs hielt (`Vehicle.hold`): Von dort fährt es sanft wieder an
  /**
   * Aussteigen per Antippen (#168 Aufgabe C5, nur Rundfahrten): Es hält am Fortschritt `at` (ein Feld der Runde), die
   * Figur steigt auf `spot` aus; gebremst wird sanft über die letzten `d` Felder davor (`holdRamp`), über ebenso viele
   * sinkt ein fliegendes Fahrzeug im Bild zum Boden und steigt danach leer wieder auf (`offDip` in mitwachsen-ride-kit.ts)
   */
  off?: { at: number; spot: Point; d: number };
  /** Ein Pfeil, seit Takt `at` ohne Absetzen gehalten, während eine Rundfahrt läuft (Aussteigen per Tastatur, `heldOff`) */
  push?: { dir: Dir; at: number };
  /**
   * Schleife mit Halten (`RideRoute.halts`, #217 Aufgabe 7): Fortschritt des Halts, an dem die Figur einstieg (bzw. an
   * dem eine leere Fahrt stehen bleibt); dort endet die Fahrt (beim ersten Halt am Ende der Runde). Fehlt: wie bisher
   */
  halt?: number;
  /** Schleife mit Halten: Die Fahrt kommt noch über das Ende der Runde (stieg an einem späteren Halt ein) */
  wrap?: true;
  /** Schleife mit Halten: steht am Halt bei Fortschritt `at` (am ersten Halt `len`) seit Takt `since` */
  stay?: { at: number; since: number };
  /** Schleife mit Halten: hielt zuletzt hier (Fortschritt) und fährt davon weiter, ohne dort noch einmal zu halten */
  left?: number;
  /** Schleife mit Halten: angetippt, aber bis zum nächsten Halt kein Platz zum Aussteigen; dort steigt die Figur aus */
  offNext?: true;
};

/**
 * Ereignis eines Fahrzeugs (ein Typ, Unterart `what`): erscheint (`appear`, mit `persist` gespeichert), trabt herbei
 * (`come`), schnaubt (`snort`), stößt sanft an (`nudge`), Figur steigt ein (`board`) oder gleich wieder aus (`leave`),
 * fährt los (`go`), Figur winkt im Sitz (`wave`), hält vor einem Hindernis (`stop`), Tier hüpft beiseite (`shoo`, `who`),
 * kommt an (`arrive`), Figur steigt aus (`alight`), Fest nach der ersten Heimfahrt (`feast`, gespeichert), ein Tier
 * winkt am Weg (`cheer`, `who`), der Pinguin winkt zum Abschied (`farewell`), gleich kommt ein Tunnel (`tunnel`:
 * „Uh-uh“), ein Gast steigt nach der Fahrt aus und geht an seinen Platz (`guest`, `who`: Tok an seinem Platz neben der
 * Torplatte). `from`: Feld, von dem es herbeitrabt (`appear`); `ring`: das Fahrzeug bimmelt bzw. tutet dazu (`wave`,
 * höchstens alle 1,5 s); `first`: das Tier am Weg ist damit zum ersten Mal getroffen (`cheer`, mit `persist` gespeichert);
 * `early`: das Tier hüpft früh beiseite, ohne dass das Fahrzeug davor hielt (`shoo`, #210 J1): Das zeigt nur das Bild,
 * ohne Ton (`heard` in mitwachsen-ride-view.ts), so klingt nichts je Tier am Gleis
 */
export type RideEvent = {
  type: 'ride';
  what:
    | 'appear'
    | 'come'
    | 'snort'
    | 'nudge'
    | 'board'
    | 'leave'
    | 'go'
    | 'wave'
    | 'stop'
    | 'shoo'
    | 'arrive'
    | 'alight'
    | 'feast'
    | 'cheer'
    | 'farewell'
    | 'tunnel'
    | 'guest'
    | 'snore'
    | 'lap' // Rundfahrt: eine Runde ist um, es geht ohne Halt in die nächste
    | 'halt' // Schleife mit Halten: hält an einem Halt unterwegs (#217 Aufgabe 7; ohne eigenen Ton, wenn das Fahrzeug keinen sagt)
    | 'onward'; // Schleife mit Halten: fährt von einem Halt unterwegs weiter (ebenso)
  id: RideId;
  x: number;
  y: number;
  who?: string;
  from?: Point;
  ring?: true;
  persist?: true;
  first?: true;
  early?: true;
};

/**
 * Regeln einer Welt aus ihrem Paket (Eis-Welt: Schneemänner bauen, Glockenspiel). `step` bekommt sie hereingereicht,
 * sobald das Paket da ist. `bump`: Die Figur läuft in das Feld (x, y) mit dem Inhalt `c`; `move` sagt, auf welchem
 * Feld sie steht (`here`), ob der Schritt ginge (`walks`) und was auf anderen Feldern ist (`cell`). true, wenn der Zug damit erledigt ist (sie bleibt stehen),
 * sonst geht es weiter wie immer (auch nach einem Ereignis, etwa dem Ton eines Eiszapfens). `ride`: die Fahr-Engine
 * aller Fahrzeuge (Paket der Fahrzeuge; `RideEngine` in mitwachsen-rider.ts, hier nur als Parameter, weil die Welt diese
 * Datei kennt). `vehicle`: das Fahrzeug einer Welt (Eis-Welt: der Schlitten, Bahn: der Zug; `Vehicle`, ebenso). `herald`:
 * Regeln des Boten einer Welt (Paket der Bahn: Tok; `HeraldRules` in mitwachsen-herald.ts, ebenso nur als Parameter).
 * `ritual`: das Ritual am Tor dieser Welt, das ihr Bote aufschließt, in derselben Form (Höhlenwelt: Hau-ruck mit Tok,
 * worlds/hoehle/mitwachsen-heave.ts; Tok selbst kommt aus dem Paket der Bahn). `inside`: die Regeln eines Innenraums
 * (`InsideRules` in mitwachsen-state.ts, ebenso nur als Parameter; neutral aus mitwachsen-inside-rules.ts).
 */
export type WorldRules<Ride = never, Herald = never, Vehicle = never, Inside = never> = {
  bump(
    s: Ruled,
    c: Cell,
    x: number,
    y: number,
    // `hop`: Die Figur hüpft nur (Eistor im Vorspiel); `bump`: sie stößt sanft an wie an jeder Wand (Kante des Weltenpilzes)
    events: { push(e: PackEvent | { type: 'hop' } | { type: 'bump' }): unknown },
    move: { here: Cell; walks: boolean; cell: (x: number, y: number) => Cell },
  ): boolean;
  ride?: Ride;
  herald?: Herald;
  ritual?: Herald;
  vehicle?: Vehicle;
  /** Innenraum (#234 P5): Tür hinein und hinaus, Treppen, Raus (`InsideRules`, neutral aus mitwachsen-inside-rules.ts) */
  inside?: Inside;
  more?: readonly Vehicle[]; // weitere Fahrzeuge derselben Welt (Eis-Welt: der Rodelreifen neben dem Schlitten)
};

/** Liegt ein Feld ganz hinter dem Felsring der Lichtung? */
export type Beyond = (x: number, y: number) => boolean;

/** Ein großes Tor, wie es `lay` sieht: Kennung, Felder der Tür, ihre Mitte, nach außen (`GatePlace` in mitwachsen-world.ts) */
export type Door = { id: GateId; cells: readonly Point[]; mid: Point; out: Point };

/**
 * Was `lay` von der gebauten Welt bekommt: die Karte der festen Felder (Lichtung, Gänge, Welten aus Paketen; `lay`
 * ändert sie), die Tore und je Gegend mit Zuhause ihr Bett und die Felder, auf denen die Figur dort aufwacht; dazu der
 * Spielstand der Pakete (`State.packs`), mit dem die Welt gebaut wird: Was ein Paket legt, darf nur davon abhängen
 * (die Bahn legt ihr Gleis erst ab Ausbau 1, vorher bleibt die Lichtung, wie sie ist)
 */
export type Laid = {
  seed: number;
  map: Map<string, Cell>;
  gates: ReadonlyMap<GateId, Door>;
  beds: ReadonlyMap<RegionId, { bed: Point; wake: readonly Point[] }>;
  packs: Readonly<Record<string, unknown>>;
};

/**
 * Ein Welt-Paket. `build` baut die Welt hinter seinem Tor `gate` in die Karte der festen Felder (`map`, dort liegt schon
 * der Gang durch den Felsring; `passage` liefert ein Feld des Gangs), `place` sagt nur, wo sie läge; beides hat nur ein
 * Paket mit eigener Welt. `lay`: Ein Paket ohne eigene Welt (die Bahn) legt etwas in die fertig gebaute Karte (das Gleis
 * auf Lichtung und Grotte), nachdem alle Welten stehen und bevor die Lichtung ihre unerreichbaren Ecken zu Fels macht; es
 * liefert die Klangsteine, die es dabei gesetzt hat (Bahn: am Bahnhof Bär und am Lokschuppen), sie kommen zu
 * `World.stones`. `lead`: Regeln, die das Paket der
 * Ansicht mitbringt (Eis-Welt: der verlaufene Pinguin führt zum Tor und öffnet es, `GuideRules`). `view`: ihre
 * Zeichenteile für die Ansicht (Eis-Welt: `View2D` aus mitwachsen-view.ts, Wetter und Bild der Weltgrenze). `view3d`:
 * lädt ihren 3D-Teil nach (`View3D` aus mitwachsen-view-3d.ts; braucht Three.js, darum ein eigener `import()`, erst wenn
 * die 3D-Ansicht da ist). `models`: Modelle der Tiere dieser Welt (`addModels`), `roosts` ihre Ruhehaltungen (Höhlenwelt:
 * die Fledermaus kopfüber, `Species.roost`). `rules`: Regeln, die nur in dieser
 * Welt gelten (Eis-Welt: Schneehaufen wachsen zu Schneemännern, `vehicle`: der Schlitten; Bahn: `herald`, Tok, und
 * `vehicle`, der Zug; Fahrzeuge: `ride`, die Fahr-Engine), `step` hereingereicht.
 * `dawn`: Ein neuer echter Spieltag beginnt (mehr als `BREAK` Pause, mitwachsen-tired.ts): neuer Zustand der Pakete (Bahn:
 * Tok, der am Abend schlafend kam, wacht auf); die Spielseite fragt es beim Start und nach langer Pause.
 * `away`: Tiere, die nach dem Spielstand der Pakete gerade nicht in ihrer Welt wohnen (Bahn: der erste Maulwurf sitzt
 * bis Bau 2 auf Toks Helm); die Welt merkt sie sich (`World.away`), sie werden nicht verteilt. `solos`: Modell einer
 * Art ohne den, der auf ihr sitzt (Tok ohne den Maulwurf), für Tiere mit `solo`. `outlines`: Grundform einer Art ohne
 * ihre Feinteile (`Species.outline`, Eis-Tiere): Daraus entsteht der Umriss von „Noch nicht“. `curls`:
 * Modell der Art eingerollt im Schlaf (`Species.curled`, Lava-Welt: zur guten Nacht auf dem warmen Stein).
 */
export type WorldPack<
  Rules = unknown,
  View = unknown,
  View3 = unknown,
  Ride = unknown,
  Herald = unknown,
  Vehicle = unknown,
  Sight = unknown,
  Inside = unknown, // nur das Paket eines Innenraums bringt Regeln dafür (`WorldRules.inside`, #234 P5)
> = {
  id: PackId;
  gate?: GateId; // das Tor, hinter dem seine Welt liegt (`REGIONS`: `behind` der Gegend `id`); ohne eigene Welt keins
  build?(
    seed: number,
    gang: Gang,
    beyond: Beyond,
    passage: (x: number, y: number) => Cell,
    map: Map<string, Cell>,
  ): Kessel;
  place?(seed: number, gang: Gang, beyond: Beyond): KesselPlace;
  /**
   * Nur für das Paket einer Gegend in einer Gegend (`Region.within`, #234 P3): baut sie in die freie Stelle der äußeren
   * Welt (`slot`, `Kessel.inside`), nur wenn ihr Schalter an ist (`Region.inside`); ändert kein Feld außerhalb davon
   */
  inside?(seed: number, slot: InsideSlot, map: Map<string, Cell>): InsideBuilt;
  lay?(laid: Laid): readonly [StoryId, Point][] | void;
  /**
   * Nur für ein Paket mit eigener Welt: bringt seine Welt in Ordnung, nachdem alle Pakete gelegt haben (`lay`). Höhlenwelt:
   * Gräbt die Grubenbahn den Glitzergang zu Boden, bekommen die Felswände daneben den Tiefstein (`Cell.rim`,
   * worlds/hoehle/mitwachsen-cave-rim.ts, Issue 124). Ändert nur, was nach `build` ohne die anderen Pakete schon so wäre
   */
  settle?(laid: Laid): void;
  /**
   * Nur für ein Paket ohne eigene Welt: Legt `lay` nach dem Spielstand `packs` überhaupt etwas (Grubenbahn: erst, wenn
   * der Gang gegraben ist)? Wenn nicht, baut `World.attach` die Welt nicht neu, merkt sich das Paket aber für `relay`.
   * Dann darf es nach diesem Spielstand auch keine Tiere fortschicken (`away`) und keine Klangsteine setzen
   */
  lays?(packs: Readonly<Record<string, unknown>>): boolean;
  lead?: Rules;
  rules?: WorldRules<Ride, Herald, Vehicle, Inside>;
  /**
   * Sehenswürdigkeiten dieses Pakets (`Sight` in mitwachsen-sight.ts): jedes Spielzeug, zu dem das Kind hingeführt wird,
   * bis es es einmal gefunden hat. Wer ein neues Spielzeug baut, trägt es hier ein (Regel in CLAUDE.md)
   */
  sights?: readonly Sight[];
  dawn?(packs: Readonly<Record<string, unknown>>): Record<string, unknown>;
  away?(packs: Readonly<Record<string, unknown>>): readonly string[];
  view?: View;
  view3d?: () => Promise<View3>;
  models?: Partial<Record<SpeciesId, readonly Part[]>>;
  roosts?: Partial<Record<SpeciesId, readonly Part[]>>;
  solos?: Partial<Record<SpeciesId, readonly Part[]>>;
  outlines?: Partial<Record<SpeciesId, readonly Part[]>>;
  /**
   * Dinge, die die Figur an diesem Ort in der Hand trägt (`State.thing`, #255 X4d: die Zutaten der Glutküche), je
   * Kennung; der Kern trägt sie beim Ankommen ein (`addThings`), so liegen ihre Modelle nur im Paket
   */
  things?: Readonly<Record<string, Thing>>;
  curls?: Partial<Record<SpeciesId, readonly Part[]>>;
  /** Farbtöne einer Art nacheinander (`Species.tints`; das Chamäleon der Wüste, #217 Aufgabe 4) */
  tints?: Partial<Record<SpeciesId, readonly (readonly Part[])[]>>;
  /** Bilder des Flügelschlags je Art (#234 P10: Glitzi fliegt drinnen vor der Figur her, `Species.flaps`) */
  flaps?: Partial<Record<SpeciesId, readonly (readonly Part[])[]>>;
};
