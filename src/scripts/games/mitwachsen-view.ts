// Haken der 2D-Ansicht für die Welten hinter den Toren: Was nur eine Welt zeigt (Eis-Welt: Iglu, Eisschale, Eistrog,
// Fischkiste, Rutschspur, Wetter, Bild der Weltgrenze), zeichnet ihr Welt-Paket (worlds/<welt>/view-2d.ts, mit dem Paket
// nachgeladen). Der Kern kennt nur die Haken: je Deko-Art eine Zeichnung (`drawDeco`), solange das Paket lädt ein
// einfacher Block in Kartenfarbe. Gleich für 2D und die Ebene über 3D (dort nur Wetter und Leiste).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Welt-Pakete“)

import {
  box,
  ribbon,
  ribbonFringe,
  type Fine,
  type FinePainter,
  type Part,
  type Projection,
} from '../../lib/games/front';
import type { Ribbon } from '../../lib/games/ribbon';
import type { Skin } from '../../lib/games/skins';
import { MARK_FRINGE, softMark } from '../../lib/games/shade';
import type { GateId, RegionId, SpeciesId } from '../../data/games/mitwachsen';
import type { HeraldEvent } from './mitwachsen-herald';
import type { Deco } from './mitwachsen-cell';
import type { PackEvent, RideEvent } from './mitwachsen-pack-types';
import type { GoodNight, RideAt, RideBody, RideFx } from './mitwachsen-ride-view';
import type { Guest } from './mitwachsen-guest-look';
import { mapColor } from './mitwachsen-map';
import type { SkyScene } from './mitwachsen-sky';
import type { State } from './mitwachsen-state';
import type { Cell, GatePlace, World } from './mitwachsen-world';
import type { Scored, Sfx } from './sfx';
import type { Hint } from './mitwachsen-guide';
import type { PlateLook } from './mitwachsen-plate';
import type { Front } from './mitwachsen-front';

/**
 * Quader: x (rechts), y (nach vorn), z (Höhe), Breite, Tiefe, Höhe, Farbe der Seiten und oben, Art in 3D: `see` wird
 * vor der Figur durchsichtig (wie Laub und der Hut des Riesenpilzes), `sway` wiegt sich im Wind (wie die Grasbüschel),
 * `glow` leuchtet aus sich selbst, so hell, wie das Paket sagt (`View3D.glow`; Eiskristalle beim Polarlicht); zuletzt
 * die Feinheit (`Fine`: Muster, Leuchten kompakter Teile), die erst ein feiner Maler zeigt. Ein glattes Feinteil (#188
 * Aufgabe F2: Schiene, Schwelle, Rinne, Spur, Seil genau auf dem Bogen) trägt dahinter sein Band (`Ribbon`, Ecken relativ
 * zu x, y, z); der Quader davor umschließt es dann nur (für Reihe, Reihenfolge und Schatten), gezeichnet wird das Band
 */
export type Box = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  string,
  ('see' | 'sway' | 'glow')?,
  Fine?,
  Ribbon?,
];

/**
 * Töne zu einem Ereignis aus den Regeln einer Welt: Jedes geladene Paket wird gefragt und antwortet nur auf die
 * Ereignisse seiner Welt (Eis-Welt: Eiszapfen, Schneemann; Grotte: Säule, Grottenolm), so stört keins das andere
 */
export const packScore = (views: Iterable<View2D>, e: PackEvent): Scored[] =>
  [...views].flatMap((v) => v.score?.(e) ?? []);

/** Tiere, die gerade nur im Bild eines Pakets unterwegs sind (`View2D.aside`) */
export const asideIn = (views: Iterable<View2D>, state: State, world: World, still: boolean): Set<string> =>
  new Set([...views].flatMap((v) => v.aside?.(state, world, still) ?? []));

/** Alle „Gute Nacht“ der Pakete beim Einschlafen (`View2D.goodNight`), eins oder mehrere je Paket, in ihrer Reihe */
export const nightsOf = (views: Iterable<View2D>, state: State, world: World): GoodNight[] =>
  [...views].flatMap((v) => [v.goodNight?.(state, world) ?? []].flat());

/** Ist das Tier am Sitzplatz (x, y) gerade nur im Bild eines Pakets unterwegs (`View2D.away`)? */
export const awayIn = (views: Iterable<View2D>, x: number, y: number, now: number) =>
  [...views].some((v) => v.away?.(x, y, now) ?? false);

/**
 * Einen Quader von vorn zeichnen (nichts, wenn keiner da ist); `painter` wie bei `box` (undefined: der Maler des
 * Kontexts, null: flach, etwa Böden)
 */
export function drawBox(
  ctx: CanvasRenderingContext2D,
  P: Projection,
  b: Box | null | undefined,
  painter?: FinePainter | null,
) {
  if (!b) return;
  if (b[10]) ribbon(ctx, P, b[0], b[1], b[2], b[10], b[6], b[7], b[9], painter);
  else box(ctx, P, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[9], painter);
}

/** Saum (Felder) um ein flaches glattes Band am Boden (`drawMark`) */
const RIBBON_FRINGE = 0.02;

/**
 * Flache Marke am Boden (Kufenspur, Schneefleck am Halt) mit weichem Rand (Entwurf „Feine Grafik“): zuerst der um den
 * Saum gewachsene Quader halb durchsichtig (`softMark`, `MARK_FRINGE`), dann die Marke selbst, flach. Läuft sie über die
 * ganze Länge eines Felds, bleibt diese Achse hart (sonst Lücken zwischen den Feldern)
 */
export function drawMark(ctx: CanvasRenderingContext2D, P: Projection, b: Box) {
  if (b[10]) {
    // ein glattes Band (#188 F2): der Saum als halb durchsichtiger Rand um seinen Umriss, dann das Band
    ribbonFringe(ctx, P, b[0], b[1], b[2], b[10], b[7], MARK_FRINGE, RIBBON_FRINGE);
    return drawBox(ctx, P, b, null);
  }
  const [x, y, z, w, d, h, side, top] = b;
  const s = softMark(x, y, w, d);
  if (s.w !== w || s.d !== d) {
    const a = ctx.globalAlpha;
    ctx.globalAlpha = a * MARK_FRINGE;
    drawBox(ctx, P, [s.x, s.y, z, s.w, s.d, h, side, top], null);
    ctx.globalAlpha = a;
  }
  drawBox(ctx, P, b, null);
}

/**
 * Was eine Zeichnung vom Bild weiß: Zeit, reduzierte Bewegung, geleerte Büsche und Fischkisten ("x,y"), Zustand der
 * Welt-Pakete (`State.packs`, Eis-Welt: wie weit jeder Schneemann gewachsen ist), wie weit ein Bote mit seiner Arbeit ist
 * (`work`, 0 … 1, `workOf` in mitwachsen-herald.ts; Tok baut: Die Gleiswelle läuft; ohne: er baut nichts)
 */
export type DecoAt = {
  now: number;
  reduced: boolean;
  picked: Readonly<Record<string, number>>;
  packs: Readonly<Record<string, unknown>>;
  work?: number;
};

/** Zeichnung einer Deko-Art: Quader, die in der Reihe ihrer Vorderkante drankommen; null: wie sonst zeichnen */
export type DrawDeco = (world: World, c: Cell, x: number, y: number, at: DecoAt) => readonly Box[] | null;

/** Was sich die Leiste über das Umklappen merkt: welche Gegend sie zeigt, welche davor und seit wann */
export type Turn = { shown?: RegionId; from?: RegionId; at?: number };

/**
 * Wetter und Bild der Weltgrenze einer Welt: was Ansicht, Leiste und Töne beim Öffnen ihres Tors vom Paket brauchen.
 * Der Kern kennt nur diese Form, jede Welt füllt sie in ihrem Paket (Eis-Welt: worlds/eis/view-2d.ts).
 */
export type Sky = {
  /**
   * Wetter in der Luft (die Ansicht ruft es, sobald die Welt Plätze hat); `state`: der Zustand (Grotte: Lichtkreis um die
   * Figur, größer mit der Kristall-Laterne)
   */
  weather(ctx: CanvasRenderingContext2D, world: World, sc: SkyScene, P: Projection, state?: State): void;
  /** Licht am Nachthimmel (Eis-Welt: Polarlicht über dem Schneebett, dazu leuchten in 2D die Eiskristalle) */
  aurora(ctx: CanvasRenderingContext2D, sc: SkyScene, P: Projection): void;
  /** Pfeil zum Tor über einem wartenden Tier (bei hx, hy) */
  waitArrow(
    ctx: CanvasRenderingContext2D,
    world: World,
    P: Projection,
    a: { x: number; y: number; realm: RegionId },
    b: { x: number; y: number; z: number },
    head: readonly [number, number],
    px: number,
  ): void;
  /** Zeichen der Gegend in der Leiste, unten mittig bei (cx, bottom), `size` breit */
  realmSign(ctx: CanvasRenderingContext2D, realm: RegionId, cx: number, bottom: number, size: number): void;
  /** Umklappen der Leiste beim Wechsel der Gegend: gezeigte Gegend und wie weit die Leiste offen ist (0 … 1) */
  turnAlbum(t: Turn, realm: RegionId, now: number, reduced: boolean): [RegionId, number];
  /** Gast am Tor der Welt (der führende Pinguin), sonst null */
  guestAt(world: World, state: State): Guest | null;
  /** Töne beim Öffnen des Tors; `at`: Takte (0,1 s), bis die Flügel aufschwingen (sonst 12, also 1,2 s) */
  gateScore(at?: number): Scored[];
};

/**
 * Spuren am Boden einer Welt (Eis-Welt: Fußspuren im Schnee), nur Bild: `step` je Bild (in beiden Ansichten), `draw`
 * in 2D je Reihe nach ihrem Boden
 */
export type Trail = {
  step(world: World, state: State, sc: SkyScene): void;
  draw(ctx: CanvasRenderingContext2D, world: World, P: Projection, y: number): void;
};

/**
 * Gleis auf einem Feld mit Strecke (`Cell.ride`, Paket der Bahn): seine Quader (Schwellen, Schienen, Prellbock,
 * Tunnelportal, Einschnitt), je nach Ausbau im Zustand der Pakete (`at.packs`) und, solange gebaut wird, wie weit die
 * Gleiswelle ist (`at.work`; bei reduzierter Bewegung in Stufen, `at.reduced`); null: dort liegt (noch) nichts, das Feld
 * zeigt sich wie sonst. Gleich für 2D und 3D. Liegt Gleis, zeigt das Feld weder Grasbüschel noch Blumen. `world`: die
 * Welt des Felds (die Spuren der Eis-Welt liegen auf dem Bogen ihrer Strecke, #175 Aufgabe D4)
 */
export type DrawRails = (
  c: Cell,
  x: number,
  y: number,
  at: Pick<DecoAt, 'packs' | 'reduced' | 'work'>,
  world?: World,
) => readonly Box[] | null;

/**
 * Fragt die Ansicht auf diesem Feld nach Gleis (`rails`)? Auf Feldern mit Strecke (`Cell.ride`) und auf den
 * Regenbogenbrücken der Wolkenwelt (Boden `rainbow`: der blasse Schleier, solange ihr Schalter aus ist, #34)
 */
export const railed = (c: Pick<Cell, 'ride' | 'ground'>): boolean => !!c.ride || c.ground === 'rainbow';

/**
 * Wann die 2D-Ansicht das Gleis eines Felds zeichnet: sonst in der Reihe seiner Vorderkante (`later`, wie die Dinge der
 * Welt-Pakete) statt Büscheln, Blumen und Deko; auf einem Feld des Tors (die Tür des Höhlentors auf der Spur u −2) gleich
 * (`now`) und danach die Tür darüber (`deco`), sonst fehlte ihr dort ein Streifen, solange sie zu ist oder aufgeht
 */
export function railsOrder(
  c: Cell,
  rails: readonly Box[],
): { now: readonly Box[]; later: readonly Box[]; deco: boolean } {
  return c.gate ? { now: rails, later: [], deco: true } : { now: [], later: rails, deco: false };
}

/** Weicher Fleck am Boden unter einem Teil des Gleises: Mitte (x, y), Höhe des Bodens, Halbbreite */
export type RailFoot = readonly [number, number, number, number];
/**
 * Weicher Fleck am Boden unter einem Ding eines Welt-Pakets (nur 2D; in 3D macht das die Sonne): Mitte (x, y), Höhe des
 * Bodens, Halbbreite quer und tief (Felder). Er darf über mehrere Reihen reichen (Iglu): `FootSpots` in mitwachsen-fine-2d.ts
 */
export type Spot = readonly [number, number, number, number, number];
/**
 * Ab `low` steht ein Teil des Gleises (Prellbock, Pfeiler des Tunnelportals; Schwellen sind flacher), bis `long` ist es
 * kompakt; unter `full` (Höhe des Prellbocks) wird sein Fleck mit der Höhe kleiner, so schrumpft er beim Versinken stetig
 */
const RAIL_STANDS = { low: 0.1, full: 0.45, long: 0.9 } as const;
/**
 * Wo das Gleis eines Felds einen weichen Fleck auf den Boden wirft (nur 2D; in 3D macht das die Sonne): unter jedem
 * stehenden, kompakten Teil, das auf dem Boden steht (Prellbock, Pfeiler des Portals), nicht unter Schwellen, Schienen,
 * dem Sturz oder den langen Wänden des Einschnitts; ein niedriges Teil (versinkender Prellbock, Bau 2) mit kleinerem Fleck
 */
export const railFeet = (c: Pick<Cell, 'h'>, boxes: readonly Box[]): RailFoot[] =>
  boxes
    .filter((b) => Math.abs(b[2] - c.h) < 1e-9 && b[5] >= RAIL_STANDS.low && Math.max(b[3], b[4]) <= RAIL_STANDS.long)
    .map((b): RailFoot => [
      b[0] + b[3] / 2,
      b[1] + b[4] / 2,
      c.h,
      ((b[3] + b[4]) / 4) * Math.min(1, b[5] / RAIL_STANDS.full),
    ]);

/**
 * Gleis eines Felds mit Strecke (`Cell.ride`, auch der Schleier einer Regenbogenbrücke, `railed`) in 2D zeichnen (`railsOrder`; `rails` fragt die Pakete, nur dort): gleich
 * oder in `later`; false, wenn das Feld sonst nichts mehr zeigt (liegt kein Gleis, true). `shadow` zeichnet vorher
 * die weichen Flecken unter stehenden Teilen (`railFeet`)
 */
export function placeRails(
  ctx: CanvasRenderingContext2D,
  P: Projection,
  c: Cell,
  rails: () => readonly Box[] | null | undefined,
  later: Box[],
  shadow?: (foot: RailFoot) => void,
): boolean {
  const boxes = railed(c) ? rails() : null;
  if (!boxes) return true;
  if (shadow) for (const f of railFeet(c, boxes)) shadow(f);
  const order = railsOrder(c, boxes);
  for (const b of order.now) drawBox(ctx, P, b);
  later.push(...order.later);
  return order.deco;
}

/**
 * Rahmen des Betts: Farbe der Seiten, oben (null: wie die Seiten), Muster (Holz; in der Eis-Welt Schnee); dazu, wo es
 * eine eigene hat, die Farbe der Decke, und `bank`: eine warme Steinbank wie ein Kachelofen statt eines Bettgestells
 * (Kachelofen-Bett der Lava-Welt; gezeichnet von `bedBoxes` in mitwachsen-yard-look.ts)
 */
export type BedFrame = readonly [string, string | null, Skin, string?, ('bank' | 'low')?];

/**
 * Eine begehbare Ebene über den Feldern (die ebene Oberseite der Krone des Riesenbaums, #161 Aufgabe B3; `View2D.deck`,
 * `View3D.deck`): ihre Höhe (Blöcke, wie `Cell.h`) und die Felder darunter (Ecken). Damit gibt es zwei Ebenen, und das
 * Durchscheinen fragt nach der Höhe (#168 Aufgabe C1, mitwachsen-crowns.ts)
 */
export type Deck = { readonly z: number; readonly cells: readonly (readonly [number, number])[] };

/**
 * Ein flacher Fleck auf dem Wasser eines Felds (Glanz, Schaum; `View2D.waves`, `View3D.shimmer`): Lage und Größe als
 * Anteil des Felds [quer, nach vorn (Süden), breit, tief] und Farbe (auch mit Deckkraft, `rgba(…)`)
 */
export type WaterMark = readonly [number, number, number, number, string];

/** Zeichenteile einer Welt aus ihrem Paket (ein Paket ohne eigene Welt, die Bahn, hat keinen Himmel, `sky`) */
export type View2D = {
  /** je Deko-Art, die nur diese Welt hat, ihre Zeichnung */
  decos: Partial<Record<Deco, DrawDeco>>;
  /**
   * flach auf dem Boden eines Felds (Rutschspur, glänzt bei offenem Tor der Welt; Lichtfleck der Grotte, am Abend
   * `evening` golden-orange; Glutfuge im Krustensaum der Lava-Welt), sonst null
   */
  ground(c: Cell, x: number, y: number, open: boolean, evening?: number, night?: number): Box | null;
  /**
   * Flache Zeichen auf dem Boden eines Felds mit Kachel (Sand, Gras, Weg; Windrippeln, Tonpfanne und Kies der Wüste,
   * #336 R2), sonst null: dünner als die Fußspuren, unter Kanten und Nebelrand
   */
  floor?(c: Cell, x: number, y: number): readonly Box[] | null;
  /**
   * Wie weit die Lava dieser Welt gerade abgekühlt ist (0 … 1; Lava-Welt: Herdplatten-Nacht zur Bettzeit und nachts), je
   * Bild gefragt; fehlt es, glüht sie wie am Tag. Die Lava selbst zeichnet der Kern als Block (mitwachsen-glut-2d.ts)
   */
  cool?(sc: { evening?: number; night?: number }): number;
  /** Farbe des Abends über dieser Welt (RGB; Lava-Welt: Bernstein), solange die Figur in ihr ist, sonst golden */
  dusk?: readonly [number, number, number];
  /** Farbe des Abends unten im Bild (RGB; Wüste: Rosa unter dem Orange des Abendrots), sonst wie oben (`dusk`) */
  duskLow?: readonly [number, number, number];
  /**
   * Klarerer Nachthimmel dieser Welt, solange die Figur in ihr ist (Wüste, #217 Aufgabe 12): so viele Sterne statt der
   * 46 von überall (`starsOf` in mitwachsen-night-sky.ts), mit `shooting` einmal je Nacht eine stumme Sternschnuppe
   */
  stars?: { readonly count: number; readonly shooting?: true };
  /**
   * Weicher Fleck unter einem Ding dieser Welt in 2D (Eis-Welt: Iglu, Fischkiste, Schneehaufen, Schale, Trog), sonst null.
   * Die Grotte hat keinen: Ihre Dinge leuchten, der Kontrast bleibt (Regel „Farben der Grotte“)
   */
  foot?(world: World, c: Cell, x: number, y: number): Spot | null;
  /** Gleis auf Feldern mit Strecke (Paket der Bahn) */
  rails?: DrawRails;
  /** Rahmen des Betts dieser Welt in 2D (Lava-Welt: Kachelofen-Bett), sonst null: wie der Kern es zeichnet */
  bedFrame?(c: Cell): BedFrame | null;
  /**
   * Laub (`see`) wird in dieser Welt durchscheinend, wo es einen Körper verdeckt: die Figur, Tiere und Fahrzeuge (Wald-
   * Welt, #147 Aufgabe 3, mitwachsen-crowns.ts); sonst nur das Dach am Zuhause, und die Figur scheint wie überall durch
   */
  crowns?: true;
  /**
   * Große Dinge über mehrere Reihen (Wald-Welt: Krone des Riesenbaums, Baumhaus): `at` ihre Felder (je Welt fest), `draw`
   * die Quader eines Felds schon in Zeichenreihenfolge (`sortBoxes`). 2D zeichnet sie als Ganzes in der Reihe ihrer
   * Vorderkante, auch wenn ihr Feld neben oder unter dem Bild liegt, als ein Bild aus dem Cache, solange nichts darin
   * durchscheint
   */
  wide?: {
    at(world: World): readonly (readonly [number, number])[];
    draw(world: World, x: number, y: number): readonly Box[] | null;
  };
  /**
   * Wahrzeichen, die als Ganzes aus dem Nebel kommen, sobald eins ihrer Felder erkundet ist (Wald-Welt: das Blätterdach
   * des Riesenbaums, #161 Aufgabe B1; `revealWhole` in mitwachsen-fog.ts): je Wahrzeichen seine Felder, je Welt fest
   */
  landmarks?(world: World): readonly (readonly (readonly [number, number])[])[];
  /**
   * Begehbare Ebene dieser Welt über den Feldern (Wald-Welt: Oberseite der Krone des Riesenbaums), für den Höhencheck des
   * Durchscheinens (#168 Aufgabe C1, `levelSeen` und `wideSeen` in mitwachsen-crowns.ts); je Welt dasselbe Objekt, ohne
   * Ebene null
   */
  deck?(world: World): Deck | null;
  sky?: Sky;
  /** Himmel hinter der Welt in 2D (drei Streifen von oben), solange die Figur in ihr ist (Grotte), sonst blau */
  heaven?: readonly string[];
  /** Wasser dieser Welt (Grotte: türkis): Farbe und Glanz, sonst blau wie überall */
  water?: readonly [string, string];
  /**
   * Glanz und Schaum auf dem Wasser eines Felds dieser Welt (Wasserwelt, #235 W3: wenige Glanzbilder, die nur etwa alle
   * halbe Sekunde wechseln, Schaum am Ufer), je Bild gefragt; `still`: reduzierte Bewegung oder „Kamera bewegen: aus“,
   * dann steht es. null oder fehlt es: das Glitzern des Kerns, das langsam wandert
   */
  waves?(world: World, x: number, y: number, now: number, still: boolean): readonly WaterMark[] | null;
  trail?: Trail;
  /**
   * Töne zu Ereignissen der Regeln dieser Welt (Eis-Welt: Ploppen, wenn ein Schneemann wächst); ein Ereignis einer
   * anderen Welt: undefined. Gefragt werden alle geladenen Pakete (`packScore`)
   */
  score?(e: PackEvent): Scored[] | undefined;
  /**
   * Sitzplatz (x, y), dessen Tier gerade nur im Bild dieses Pakets unterwegs ist (Grotte: die verschlafene Fledermaus auf
   * ihrer Runde): Die Ansichten zeichnen es solange nicht an seinem Platz (nicht bei reduzierter Bewegung)
   */
  away?(x: number, y: number, now: number): boolean;
  /**
   * Tiere (Kennungen), die gerade nur im Bild dieses Pakets unterwegs sind, egal wo sie stehen (#298 PZ13: Glitzi fliegt
   * im Bogen um den Weltenpilz und hängt die Wimpelkette auf): Die Ansichten zeichnen sie so lange nicht, auch nicht als
   * Begleiter in der Luft (`RideBody.pal`). `still`: reduzierte Bewegung oder ruhige Kamera
   */
  aside?(state: State, world: World, still: boolean): readonly string[];
  /**
   * Töne der Umgebung, je Bild gefragt, solange das Spiel läuft (nicht im Menü, nicht im Schlaf), in beiden Ansichten
   * (Grotte: „plink“ der Tropfsteine); `explored`: was die Figur schon kennt (aus dem Nebel kommt nichts); `still`:
   * reduzierte Bewegung oder „Kamera bewegen: aus“, dann klingt nichts, was nur als Teilchen im Bild wäre; meist leer
   */
  ambient?(
    world: World,
    state: State,
    now: number,
    explored: (x: number, y: number) => boolean,
    still?: boolean,
  ): readonly Scored[];
  /**
   * Höhe (Blöcke, wie `Cell.h`), auf der beim Dagegenlaufen am Rand-Feld (x, y) dieser Welt an der Stelle (u, v) des
   * Felds (0 … 1) etwas zu rieseln beginnt (Wüstenwelt: knapp über dem gezeichneten Hang des Sandbergs); fehlt es oder
   * liefert undefined, beginnt es wie überall fest über dem Boden (`edgeParticles` in mitwachsen-glyphs.ts)
   */
  edgeTop?(world: World, x: number, y: number, u: number, v: number): number | undefined;
  /**
   * Glatter Hang über einem Feld mit `Cell.swell` (Wüstenwelt: weiche Dünen, #217 Review B): Quader, die wie Dinge in der
   * Reihe ihrer Vorderkante drankommen, auch auf Feldern ohne Deko; null: nichts darüber
   */
  swell?: DrawDeco;
  /** Klang der Torplatte vor dem Tor dieser Welt statt des Klonks (Eis-Welt: Klirren; `plateTones` in sfx.ts) */
  clink?: readonly Scored[];
  /** Schmuck der Torplatte vor dem Tor dieser Welt (Eis-Welt: Scholle mit Schneeflocke; wie `GateLook.plate` in 3D) */
  plate?: PlateLook;
  /**
   * Mehr an einem Feld der Tür des großen Tors dieser Welt in 2D (`g` das Tor, `open` 0 … 1 wie die Flügel), gezeichnet
   * nach Tür und Torbogen (Pilzwald, #298 PZ11 Review: die Ranken über dem Durchgang, die sich beim Öffnen zu den
   * Pfosten hin aufrollen; in 3D baut sie der Zugang mitwachsen-gate-pilze.ts). Leer: nichts
   */
  gate?(g: Pick<GatePlace, 'mid' | 'out'>, x: number, y: number, h: number, open: number): readonly Box[];
  /**
   * „Noch nicht“ am Tor dieser Welt, je Bild gefragt (Eis-Welt: worlds/eis/mitwachsen-plate-hint.ts): Steht die Figur
   * auf seiner Torplatte und fehlt noch etwas, zeigt es das in Bild und Ton (`now` ms, reduzierte Bewegung) und lichtet
   * den Nebel im Gang bis zur Mündung (`lift(true)`); liefert, was das Bild zeigt. Dreht die 3D-Ansicht (`r3d`) zur
   * Torfront, wartet es, bis sie angekommen ist
   */
  hint?(
    state: State,
    world: World,
    now: number,
    reduced: boolean,
    sfx: Pick<Sfx, 'score'>,
    lift: (peek: true) => void,
    r3d?: { arrived(): boolean } | null,
  ): Hint;
  /**
   * Fahrzeug dieser Welt (Eis-Welt: Schlitten, worlds/eis/mitwachsen-sled-look.ts; Bahn: Zug,
   * worlds/bahn/mitwachsen-train-look.ts; Haken in mitwachsen-ride-view.ts), gleich für 2D und 3D: Körper je Bild
   * (Fahrzeug samt sitzender Figur, Zugtier, Laternenpfahl), flache Marken am Boden (Spur, Fleck am Halt) und Ton, Hüpfer,
   * Herz und Funken zu jedem seiner Ereignisse (ein Ereignis eines anderen Fahrzeugs: undefined)
   */
  bodies?(state: State, world: World, at: RideAt): readonly RideBody[];
  marks?(state: State, world: World): readonly Box[];
  rideFx?(e: RideEvent, state: State): RideFx | undefined;
  /**
   * „Gute Nacht, Fahrzeuge“: Schläft die Figur im Bett der Lichtung und steht sein Fahrzeug in Sichtweite (`bedSight` in
   * mitwachsen-ride-kit.ts), seine Töne dazu (Zug: Pfiff; die Spielseite reiht alle nacheinander, höchstens 4 s, und
   * macht danach sein Licht aus); sonst undefined. Gefragt einmal beim Einschlafen. Ein Paket mit mehreren (#298 PZ13:
   * die Reise-Geschichte des Gute-Nacht-Steins und Schnirkel) gibt sie als Liste (`nightsOf`)
   */
  goodNight?(state: State, world: World): GoodNight | readonly GoodNight[] | undefined;
  /**
   * Licht der Szene (1 wie immer): Fährt die Figur durch einen Tunnel (Bahn: Tunnelportal, Einschnitt, Gang), dimmt es
   * auf das 0,7-Fache, nie dunkler als die Dämmerung (`tunnelNight` in mitwachsen-dusk.ts), in 2D und 3D gleich
   */
  dim?(state: State, world: World): number;
  /**
   * Tor dieser Welt, das ihr Paket gerade Stück für Stück öffnet, und wie weit (0 … 1, wie die Ansicht ihn sonst führt):
   * das Hau-ruck am Höhlentor rollt den Stein in Dritteln (worlds/hoehle/mitwachsen-heave-look.ts); null: keins. Je Bild
   * gefragt, gilt in 2D, 3D und auf der Postkarte; bei reduzierter Bewegung springt es
   */
  ajar?(state: State, reduced: boolean): readonly [GateId, number] | null;
  /**
   * Bote dieser Welt (Bahn: Tok, worlds/bahn/mitwachsen-tok-look.ts; Grubenbahn: der Maulwurf gräbt,
   * worlds/grube/mitwachsen-dig-look.ts): Ton, Hüpfer, Herz und Funken zu seinen Ereignissen (eines anderen: undefined)
   */
  heraldFx?(e: HeraldEvent, state: State): RideFx | undefined;
  /**
   * Was dem Tor `gate` als nächster Schritt fehlt, wenn es eines ist, das nie aufgeht (Bahn: am Höhlentor Tok, solange
   * nichts gebaut ist): „noch nicht“ zeigt dann seinen Umriss statt des Zeichens der Welt (mitwachsen-hint-look.ts)
   */
  lacks?(state: State, gate: GateId): SpeciesId | undefined;
  /**
   * Die Figur buddelt gerade mit den Händen (Wüstenwelt: an einer Buddelstelle, #217 Aufgabe 11b, worlds/sand/
   * mitwachsen-sand-buddel-look.ts): Bild der Hände 0 … 3 (`digFigure`, bei reduzierter Bewegung immer dasselbe), sonst
   * undefined; je Bild gefragt, gleich für 2D und 3D
   */
  digging?(state: State, now: number, reduced: boolean): number | undefined;
  /**
   * Funde dieser Welt für die Leiste unten (Wüstenwelt: was die Buddelstellen hergeben, #217 Aufgabe 11b), solange die
   * Figur in der Gegend `realm` steht; sonst undefined. Die Leiste zeigt sie nach den Arten, kleiner, noch nicht
   * gefunden als Umriss mit Fragezeichen
   */
  finds?(state: State, realm: RegionId): readonly AlbumFind[] | undefined;
  /**
   * Blickplatten dieser Welt (Wüste: die goldene Pyramidenplatte, #217 Aufgabe 11c, mitwachsen-front.ts): Platte und
   * Front, zu der die Kamera in 3D dreht wie an den Torplatten; je Welt dasselbe Objekt, ohne eine leer
   */
  fronts?(world: World): readonly Front[];
  /**
   * Postkarte der Front `id` in 2D (ohne WebGL), solange die Figur auf ihrer Platte steht: `key` ändert sich, wenn neu
   * gezeichnet werden muss (in 3D rendert die Kamera der Postkarte einmal neu), `draw` zeichnet sie von vorn auf `ctx`
   * (Breite `w`, Höhe `h` in Bildpunkten); undefined, wenn sie nicht diesem Paket gehört
   */
  frontCard?(id: string, state: State): FrontCard | undefined;
  /**
   * Ein Innenraum dieser Welt von oben (#234 P8; die Pyramide von innen, später der Unterwasser-Teil der Wasserwelt #235):
   * Steht die Figur in seiner Gegend, zeichnet die 2D-Ansicht seine Felder aus seinen Quadern statt der Blöcke, nichts
   * außerhalb davon und nichts von draußen, darüber sein Dunkel (neutral gebaut in mitwachsen-inside-2d.ts)
   */
  inside?: InsideView2D;
};

/** Szene, wie das Dunkel drinnen sie liest (`InsideView2D.dark`) */
export type InsideScene2D = {
  width: number;
  height: number;
  now: number;
  reduced: boolean;
  night?: number;
  cam: { x: number; y: number };
  bodies?: ReadonlyMap<string, { x: number; y: number; z: number; hop?: number }>;
  /** Körper aus den Paketen (#234 P9: die Wesen drinnen); wer glimmt (`beacon`), bekommt eine kleine Lichtinsel */
  rides?: readonly Pick<RideBody, 'x' | 'y' | 'z' | 'beacon'>[];
};

/**
 * Die Ansicht von oben eines Innenraums (#234 P8, der kleine Haken im Kern wie `View3D.inside`): `realm` seine Gegend,
 * `heaven` der Grund hinter ihm (drei Streifen von oben), `begin` zu Beginn jedes Bilds (liest die Elternschalter an der
 * Spielfläche um `ctx`), `cell` die Quader eines Felds der Gegend schon in Zeichenreihenfolge, `dark` das Dunkel über dem
 * Bild (vor Zeichen, Leuchten und Leiste)
 */
export type InsideView2D = {
  readonly realm: RegionId;
  readonly heaven: readonly string[];
  begin(ctx: CanvasRenderingContext2D): void;
  cell(world: World, x: number, y: number): readonly Box[];
  dark(ctx: CanvasRenderingContext2D, world: World, state: State, sc: InsideScene2D, P: Projection): void;
};

/**
 * Die Ansicht von oben des Innenraums, in dem die Figur gerade steht (`realm`: ihre Gegend), wenn sein Paket ihn gebaut
 * hat und seine Ansicht geladen ist; sonst undefined (die 2D-Ansicht zeichnet wie immer)
 */
export function insideTop(
  views: Iterable<View2D>,
  world: Pick<World, 'insides'>,
  realm: RegionId,
): InsideView2D | undefined {
  if (!world.insides?.has(realm)) return undefined;
  for (const v of views) if (v.inside?.realm === realm) return v.inside;
  return undefined;
}

/** Postkarte einer Front aus einem Paket (`View2D.frontCard`) */
export type FrontCard = { key: string; draw(ctx: CanvasRenderingContext2D, w: number, h: number): void };

/** Ein Fund in der Leiste unten (`View2D.finds`): Kennung, Modell und Größe, schon gefunden? */
export type AlbumFind = { id: string; parts: readonly Part[]; scale: number; found: boolean };

/** Deko-Arten, die nur ein Welt-Paket zeichnet: Ohne seine Zeichnung steht dort ein einfacher Block */
const PACKED: ReadonlySet<Deco> = new Set<Deco>([
  'igloo',
  'icebowl',
  'fishcrate',
  'snowheap',
  'shroombowl',
  'shroombed',
  'dripspring',
  'stonetrough',
  'shed',
  'cavelamp',
  'torch',
  'column',
  'crystalarch',
  'crystalbush',
  'lantern',
  'waterfall',
  'web',
  'sleepshroom',
  'crystalheap',
  'echostone',
]);

/**
 * Quader eines Dings, das ein Welt-Paket zeichnet (`view`, null solange es lädt): seine Zeichnung je Deko-Art, ohne sie
 * ein einfacher Block in der Farbe der Karte. null: kein Ding eines Pakets, die Ansicht zeichnet wie sonst. Gleich für
 * 2D und 3D (dort mit den Zeichnungen aus dem 3D-Teil des Pakets, `View3D.decos`).
 */
export function drawDeco(
  view: Pick<View2D, 'decos'> | null,
  world: World,
  c: Cell,
  x: number,
  y: number,
  at: DecoAt,
): readonly Box[] | null {
  if (!c.deco) return null;
  const draw = view?.decos[c.deco];
  if (draw) return draw(world, c, x, y, at);
  if (!PACKED.has(c.deco)) return null;
  const color = mapColor(c);
  return [[x + 0.15, y + 0.15, c.h, 0.7, 0.7, 0.5, color, color]];
}
