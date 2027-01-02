// Welt-Pakete laden (Browser): per import() aus dem Netz oder dem Cache des Service Workers, je Paket ein Lader
// (`LOADERS`), aber erst, wenn sein Tor eine Rolle spielt (`needsPack`, mitwachsen-pack.ts; jedes Paket für sich) oder
// die Figur 6 Felder vor dem Halt eines Fahrzeugs steht, das es braucht (`RIDE_PRELOAD`, mitwachsen-preload.ts). Braucht eine Welt das Paket schon beim Öffnen, wartet der Start
// höchstens `PACK_WAIT_MS` darauf; sonst kommt es im Takt nach, sobald es nötig wird, und wird in die laufende Welt
// eingebaut (`arrive`). Scheitert das Laden, läuft das Spiel ohne diese Welt weiter, still wie ohne WebGL: Hinter ihrem
// Tor steht eine Eisklippe, der Spielstand behält alles; beim nächsten Bedarf (frühestens nach `RETRY_MS`) neu versucht.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Welt-Pakete“)

import type { Part } from '../../lib/games/front';
import { REGIONS, SPECIES, type GateId, type SpeciesId } from '../../data/games/mitwachsen';
import type { GuideRules, Hint } from './mitwachsen-guide';
import {
  bahnWanted,
  fahrtWanted,
  insideWanted,
  lavaWanted,
  needsPack,
  pilzeWanted,
  sandWanted,
  wasserWanted,
  waldWanted,
  wolkenWanted,
  type GateAt,
  type Need,
} from './mitwachsen-pack';
import { addThings } from '../../data/games/mitwachsen-dinge';
import type { PackId, WorldPack } from './mitwachsen-pack-types';
import type { RideEngine, Vehicle } from './mitwachsen-rider';
import type { Sight } from './mitwachsen-sight';
import type { InsideRules } from './mitwachsen-state';
import type { HeraldRules } from './mitwachsen-herald';
import type { View2D } from './mitwachsen-view';
import type { View3D } from './mitwachsen-view-3d';
import { beyondRing } from './mitwachsen-world';

/**
 * Auslöser der späten Welten: Ihr Paket kommt schon vor dem Tor, sobald ihr Bote kommen kann (Glitzi `wolkenWanted`,
 * Pünktchen `lavaWanted`, der alte Specht `waldWanted`, #147 Aufgabe 9; die Erdmännchen `sandWanted`, #217 Aufgabe 10;
 * die Otter `wasserWanted`, #235 W11; Schnirkel `pilzeWanted`, #298 PZ11).
 * Die Pyramide von innen (#234 P11, freigeschaltet am 26.12.2026): ab Stufe 4 mit offenem Sandtor (`insideWanted`)
 */
const TRIGGERS: Partial<Record<PackId, (need: Need) => boolean>> = {
  wolken: wolkenWanted,
  lava: lavaWanted,
  wald: waldWanted,
  sand: sandWanted,
  wasser: wasserWanted,
  pilze: pilzeWanted,
  pyramide: (need) => insideWanted('pyramide', need),
};

/** Ein geladenes Welt-Paket mit den Regeln und Zeichenteilen, die es der Ansicht mitbringt (3D-Teil auf Abruf) */
export type LoadedPack = WorldPack<GuideRules, View2D, View3D, RideEngine, HeraldRules, Vehicle, Sight, InsideRules>;

/**
 * Ein neuer echter Spieltag (mehr als `BREAK` Pause, mitwachsen-tired.ts): Zustand der Pakete nach den Haken `dawn` der
 * geladenen Pakete (Bahn: Tok, der am Abend schlafend kam, wacht auf); ohne Haken bleibt er, wie er ist. Der Maulwurf
 * der Grubenbahn wartet seit Issue 14 auf keinen Spieltag mehr
 */
export const dawnOf = (packs: readonly Pick<LoadedPack, 'dawn'>[], saved: Record<string, unknown>) =>
  packs.reduce((p, pack) => pack.dawn?.(p) ?? p, saved);

/** So lange wartet der Start höchstens auf ein Paket, das die Welt gleich braucht; dann geht es ohne los */
export const PACK_WAIT_MS = 4000;
/** Nach einem gescheiterten Laden frühestens so viel später wieder versuchen */
export const RETRY_MS = 30_000;

/**
 * Ein Lader je Welt-Paket (per import(), einziger Einstieg `worlds/<welt>/index.ts`). Eine Gegend ohne Eintrag hat noch
 * kein Paket: Hinter ihrem Tor baut die Welt dann, was ohne Paket dort steht (mitwachsen-behind.ts). Das Paket der
 * Höhlenwelt (die Kristallgrotte) wie jede Welt hinter einem Tor mit Schlüssel (`needsPack`) oder vor einem Halt des
 * Zugs (`preloadOf`); das Paket der Bahn (Tok, Gleis, Zug), sobald das Eistor offen ist (`bahnWanted`); das Paket der
 * Fahrzeuge (die Fahr-Engine), sobald es ein Fahrzeug geben kann (`fahrtWanted`); das Paket der Grubenbahn (Gleis und
 * Bähnchen Funkel in der Grotte) mit der Grotte (`ALONG`). Der Entwickler-Schalter holt seine Pakete auch ohne Bedarf
 * (`Packs.extra`).
 */
const LOADERS: Partial<Record<PackId, () => Promise<LoadedPack>>> = {
  eis: () => import('./worlds/eis').then((m) => m.pack),
  hoehle: () => import('./worlds/hoehle').then((m) => m.pack),
  bahn: () => import('./worlds/bahn').then((m) => m.pack),
  fahrt: () => import('./worlds/fahrt').then((m) => m.pack),
  grube: () => import('./worlds/grube').then((m) => m.pack),
  wolken: () => import('./worlds/wolken').then((m) => m.pack), // hinter `WOLKEN_LIVE`; schon vor dem Tor, wenn Glitzi kommen kann (`wolkenWanted`)
  lava: () => import('./worlds/lava').then((m) => m.pack), // hinter `LAVA_LIVE` (#96); schon vor dem Tor, wenn Pünktchen kommen kann (`lavaWanted`)
  wald: () => import('./worlds/wald').then((m) => m.pack), // `WALD_LIVE` (#147, seit Aufgabe 12 an); schon vor dem Tor, wenn der alte Specht kommen kann (`waldWanted`, Aufgabe 9)
  sand: () => import('./worlds/sand').then((m) => m.pack), // `SAND_LIVE` (#217, seit Aufgabe 14 an); schon vor dem Tor, wenn die Erdmännchen kommen können (`sandWanted`, Aufgabe 10)
  // die Pyramide von innen (#234 P3b), eine Gegend in der Wüste ohne eigenes Tor: `PYRAMIDE_LIVE` (seit P11 am
  // 26.12.2026 an); geholt ab Stufe 4 mit offenem Sandtor (`TRIGGERS`, `insideWanted`), nie mit Stufe 3, dazu der
  // Entwickler-Schalter `?entwickler=sand&innen=1`
  pyramide: () => import('./worlds/pyramide').then((m) => m.pack),
  // der Garten oben (#255 X1b), der Geheimort der Grotte an der Stelle weit weg: holt kein Bedarf, solange `GARTEN_LIVE`
  // aus ist (wie die Pyramide bis P11); mit dem Freischalten bekommt er wie sie einen Eintrag in `TRIGGERS` über
  // `insideWanted`, bis dahin nur der Entwickler-Schalter `?entwickler=hoehle&innen=1`
  garten: () => import('./worlds/garten').then((m) => m.pack),
  // die Eisgrotte (#255 X3b), der Geheimort der Eis-Welt an der Stelle weit weg: ebenso nur der Entwickler-Schalter
  // `?entwickler=eis&innen=1`
  eisgrotte: () => import('./worlds/eisgrotte').then((m) => m.pack),
  // die Glutküche (#255 X4b), der Geheimort der Lava-Welt an der Stelle weit weg: ebenso nur der Entwickler-Schalter
  // `?entwickler=lava&innen=1`
  glutkueche: () => import('./worlds/glutkueche').then((m) => m.pack),
  // das Wolkenschloss (#255 X5b), der Geheimort der Wolkenwelt an der Stelle weit weg: ebenso nur der Entwickler-Schalter
  // `?entwickler=wolken&innen=1`
  wolkenschloss: () => import('./worlds/wolkenschloss').then((m) => m.pack),
  // der Biberbau (#255 X6b), der Geheimort der Wald-Welt an der Stelle weit weg: ebenso nur der Entwickler-Schalter
  // `?entwickler=wald&innen=1`
  biberbau: () => import('./worlds/biberbau').then((m) => m.pack),
  // das Lichternetz (#255 X7b), der Geheimort des Pilzwalds an der Stelle weit weg: ebenso nur der Entwickler-Schalter
  // `?entwickler=pilze&innen=1`
  lichternetz: () => import('./worlds/lichternetz').then((m) => m.pack),
  // das Riff (#255 X2b), der Geheimort der Wasserwelt an der Stelle weit weg: ebenso nur der Entwickler-Schalter
  // `?entwickler=wasser&innen=1`
  riff: () => import('./worlds/riff').then((m) => m.pack),
  wasser: () => import('./worlds/wasser').then((m) => m.pack), // `WASSER_LIVE` (#235, seit W12 an); schon vor dem Tor, wenn die Otter kommen können (`wasserWanted`, W11)
  pilze: () => import('./worlds/pilze').then((m) => m.pack), // hinter `PILZ_LIVE` (#298, seit PZ15 an); schon vor dem Tor, wenn Schnirkel kommen kann (`pilzeWanted`, PZ11)
};
/** Pakete, die immer mit einem anderen kommen: die Grubenbahn mit der Grotte (dort liegt ihre Schleife) */
export const ALONG: Partial<Record<PackId, PackId>> = { grube: 'hoehle' };
/** Die Pakete, die es gibt (je Lader eines) */
export const PACK_IDS = Object.keys(LOADERS) as PackId[];
/** Ein Paket holen; ohne Lader scheitert es (wie ein Netzfehler) */
const loadPack = (id: PackId) => LOADERS[id]?.() ?? Promise.reject(new Error(`kein Welt-Paket ${id}`));

type Models = Partial<Record<SpeciesId, readonly Part[]>>;
/**
 * Modelle von Arten aus einem Welt-Paket eintragen (Eis-Welt: ihre zehn Tiere, `ICE_MODELS`; Höhlenwelt: ihre acht,
 * `roosts` die Fledermaus kopfüber; `outlines` die Grundform ohne Feinteile für den Umriss; `curls` eingerollt im Schlaf; `tints` die Farbtöne, durch die ein Tier langsam wechselt, das Chamäleon der Wüste; `flaps` die Bilder des Flügelschlags, Glitzi drinnen, #234 P10): sobald das Paket ankommt, bevor eines seiner Tiere erscheint. Bis dahin ist ihr
 * Modell leer (der Kern kennt nur Name, Ton, Gangart). Ändert `SPECIES` für die ganze Seite (in Tests: test-worlds.ts
 * ruft es beim Import).
 */
export function addModels(
  models: Models = {},
  roosts: Models = {},
  solos: Models = {},
  outlines: Models = {},
  curls: Models = {},
  tints: Partial<Record<SpeciesId, readonly (readonly Part[])[]>> = {},
  flaps: Partial<Record<SpeciesId, readonly (readonly Part[])[]>> = {},
) {
  for (const [id, parts] of Object.entries(models) as [SpeciesId, readonly Part[]][]) SPECIES[id].parts = parts;
  for (const [id, parts] of Object.entries(outlines) as [SpeciesId, readonly Part[]][]) SPECIES[id].outline = parts;
  for (const [id, parts] of Object.entries(roosts) as [SpeciesId, readonly Part[]][]) SPECIES[id].roost = parts;
  for (const [id, parts] of Object.entries(solos) as [SpeciesId, readonly Part[]][]) SPECIES[id].solo = parts;
  for (const [id, parts] of Object.entries(curls) as [SpeciesId, readonly Part[]][]) SPECIES[id].curled = parts;
  for (const [id, all] of Object.entries(tints) as [SpeciesId, readonly (readonly Part[])[]][]) SPECIES[id].tints = all;
  for (const [id, all] of Object.entries(flaps) as [SpeciesId, readonly (readonly Part[])[]][]) SPECIES[id].flaps = all;
}
const noop = () => {};

/**
 * Unterwegs in einem Fahrzeug, von der Abfahrt bis die Figur ausgestiegen ist (`Packs.hold`, #210 J1): auch angekommen
 * (`arrive`), denn das Bild rollt dann noch einen halben Takt nach (glatte Uhr). Vor der Abfahrt (`seated`) nicht: Dort
 * wartet ein schlafendes Fahrzeug vielleicht gerade auf dieses Paket
 */
export const riding = (ride: { readonly phase: string } | undefined) =>
  ride?.phase === 'go' || ride?.phase === 'stop' || ride?.phase === 'arrive';

/** Die Welt-Pakete einer Spielseite: welche schon da sind, und Laden bei Bedarf, jedes für sich */
export class Packs {
  private ready: LoadedPack[] = [];
  private loading = new Map<PackId, Promise<unknown>>();
  private failedAt = new Map<PackId, number>();
  /** Höchstens so lange wartet `wait`; ein Test setzt es hoch, wenn er den wartenden Start prüft (langsame Pipeline) */
  waitMs = PACK_WAIT_MS;
  /** Diese Pakete holt `want` immer, auch ohne Bedarf (Entwickler-Schalter, mitwachsen-dev.ts) */
  extra: readonly PackId[] = [];
  /**
   * Solange das true sagt, wartet ein angekommenes Paket, bevor es eingebaut wird (`release`; #210 J1: unterwegs in einem
   * Fahrzeug, die Spielseite). Einbauen baut Stücke der Welt neu und dauerte im echten Spiel mitten in der Fahrt des
   * Zugs ein Bild von 650 ms (vierfach gedrosselt 2,9 s): Das Bild stand still. Was die Fahrt selbst braucht, ist vor der
   * Abfahrt da (sonst schläft das Fahrzeug am Halt). Bis dahin zählt es nicht als geladen
   */
  hold: () => boolean = () => false;
  private held: LoadedPack[] = [];

  /** `arrive`: ein Paket ist angekommen (einbauen), `load` holt es (im Test ersetzbar), `ids`: diese Pakete gibt es */
  constructor(
    private readonly arrive: (pack: LoadedPack) => void,
    private readonly load: (id: PackId) => Promise<LoadedPack> = loadPack,
    private readonly ids: readonly PackId[] = PACK_IDS,
  ) {}

  /** Die geladenen Pakete (für `createWorld`) */
  get loaded(): readonly LoadedPack[] {
    return [...this.ready];
  }

  get(id: PackId): LoadedPack | undefined {
    return this.ready.find((p) => p.id === id);
  }

  /** Das geladene Paket der Welt hinter dem Tor `gate` (undefined: keines da) */
  at(gate: GateId | undefined): LoadedPack | undefined {
    return gate && this.ready.find((p) => p.gate === gate);
  }

  /**
   * „Noch nicht“ je Bild: fragt den Haken `View2D.hint` jedes geladenen Pakets, wo die Figur auch steht (jeder prüft
   * selbst, ob sie auf der Platte seines Tors steht). Nur so vergeht ein gezeigter Umriss samt Wackeln nach `HINT_MS`
   * von selbst, auch wenn die Figur die Platte schon verlassen hat, und was neben der Platte noch ausstand, verfällt.
   * Liefert, was ein Tor gerade zeigt (`id` gesetzt), sonst die Antwort des ersten Pakets, ohne Paket null
   */
  hint(...a: Parameters<NonNullable<View2D['hint']>>): Hint | null {
    const all = this.ready.flatMap((p) => (p.view?.hint ? [p.view.hint(...a)] : []));
    return all.find((h) => h.id) ?? all[0] ?? null;
  }

  /**
   * Braucht der Spielstand ein Paket und fehlt es noch, wird es geholt; erfüllt, sobald alle nötigen da sind (oder
   * scheiterten). Jedes Paket für sich: sein Tor (`behind` seiner Gegend; ohne eigenes Tor die Bahn: `bahnWanted`, die
   * Fahrzeuge: `fahrtWanted`; die Grubenbahn, wann immer die Grotte gewollt ist, `ALONG`) oder ein Halt in der Nähe
   * (`need.ride`, Vorladen: `preloadOf`), sein Laden, sein Neuversuch
   */
  want(need: Need, gates: ReadonlyMap<GateId, GateAt>, now = performance.now()): Promise<void> {
    return Promise.all(this.ids.map((id) => this.wantOne(id, need, gates, now))).then(noop);
  }

  private wantOne(id: PackId, need: Need, gates: ReadonlyMap<GateId, GateAt>, now: number) {
    const as = ALONG[id] ?? id; // gewollt wie das Paket, mit dem es kommt
    // bewusst nur das eigene Tor (`behind`), nicht `gateOfRegion`: Eine Gegend in einer Gegend (die Pyramide, #234 P3)
    // hat kein Tor, ihr Paket soll nicht schon mit der Nähe zum Tor ihrer äußeren Welt kommen (sie kommt über ihren Auslöser, `insideWanted`)
    const gate = REGIONS.find((r) => r.id === as)?.behind;
    const own = as === 'bahn' ? bahnWanted(need) : as === 'fahrt' && fahrtWanted(need);
    const wanted =
      this.extra.includes(id) ||
      this.extra.includes(as) ||
      !!need.ride?.includes(as) ||
      !!TRIGGERS[as]?.(need) ||
      (gate ? needsPack(need, gates, beyondRing, gate) : own);
    if (this.get(id) || !wanted) return Promise.resolve();
    if (!this.loading.has(id) && now - (this.failedAt.get(id) ?? -Infinity) >= RETRY_MS)
      this.loading.set(
        id,
        this.load(id).then(
          (pack) => (this.hold() ? this.held.push(pack) : this.accept(pack)),
          () => {
            this.failedAt.set(id, performance.now());
            this.loading.delete(id);
          },
        ),
      );
    return this.loading.get(id) ?? Promise.resolve();
  }

  /** Ein angekommenes Paket einbauen */
  private accept(pack: LoadedPack) {
    addModels(pack.models, pack.roosts, pack.solos, pack.outlines, pack.curls, pack.tints, pack.flaps);
    addThings(pack.things); // Dinge in der Hand an diesem Ort (#255 X4d)
    this.ready.push(pack);
    this.arrive(pack);
  }

  /** Die wartenden Pakete einbauen, sobald `hold` es erlaubt (die Spielseite fragt je Takt) */
  release() {
    if (!this.held.length || this.hold()) return;
    for (const pack of this.held.splice(0)) this.accept(pack);
  }

  /**
   * Wie `want`, aber höchstens `ms` warten (Öffnen einer Welt: das Netz kann beim ersten Besuch hängen). `Infinity`:
   * ohne Frist, bis alle nötigen Pakete da sind oder scheiterten (Entwickler-Schalter, #68: Er zeigt, was er
   * vorspielt, auch wenn ein Paket auf einem ausgelasteten Rechner länger als `PACK_WAIT_MS` braucht)
   */
  wait(need: Need, gates: ReadonlyMap<GateId, GateAt>, ms = this.waitMs): Promise<void> {
    const all = this.want(need, gates);
    if (!Number.isFinite(ms)) return all; // setTimeout kennt kein Unendlich (es feuerte sofort)
    return Promise.race([all, new Promise<void>((done) => setTimeout(done, ms))]);
  }
}
