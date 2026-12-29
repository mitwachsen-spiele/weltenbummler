// Haken der 3D-Ansicht für die Welten hinter den Toren: Was nur eine Welt in 3D zeigt (Eis-Welt: Iglu,
// Eisschale, Eistrog, Fischkiste, Rutschspur, Schnee und Eis im Kessel, Bett aus Schnee, Tür und Eiszapfen des Eistors,
// Schmuck der Torplatte), baut der 3D-Teil ihres Welt-Pakets (worlds/<welt>/view-3d.ts). Das Paket lädt ihn per import() erst,
// wenn es an der Welt hängt und die 3D-Ansicht da ist (`WorldPack.view3d`); bis dahin baut die 3D-Ansicht schlicht:
// ein Block in Kartenfarbe je Ding der Welt (`drawDeco`), Böden und Bett wie auf der Lichtung, schlichte Türbretter.
// `Views3D` hält die geladenen 3D-Teile für die 3D-Ansicht (rein, ohne Three.js; läuft mit ihr nachgeladen).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Welt-Pakete“)

import type { Object3D, PerspectiveCamera, WebGLRenderer } from 'three';
import type { GateId, Look, RegionId } from '../../data/games/mitwachsen';
import type { Cell } from './mitwachsen-cell';
import type { GateLook } from './mitwachsen-gate-kit';
import type { Tile } from './mitwachsen-geo';
import type { BedFrame } from './mitwachsen-yard-look';
import type { Box, DecoAt, Deck, DrawDeco, DrawRails, View2D, WaterMark } from './mitwachsen-view';
import type { WorldPack } from './mitwachsen-pack-types';
import type { MoveCmd } from './mitwachsen-rider';
import type { Scene } from './mitwachsen-render';
import type { State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';

/** Nach so vielen ms wird ein gescheiterter 3D-Teil neu versucht (wie die Pakete, `RETRY_MS` in mitwachsen-packs.ts) */
export const RETRY_3D_MS = 30_000;
const WHITE = [1, 1, 1] as const;

/**
 * Boden eines Felds: Kacheln oben, oberste Seitenkachel, Seiten darunter; `top` färbt die Oberseite (Rutschspur),
 * `side` die Seiten (Eisfall); `light` macht die Oberseite so viel heller (0,35: um 35 %, Lichtfleck in der Grotte), negativ
 * dunkler (−0,25: Rand im Dunkel). Lava zeichnet der Kern immer als Block-Lava (mitwachsen-glut-3d.ts), dort zählt
 * `Ground` nicht. `inlay`: ein flacher Stein in dieser Farbe obenauf, Lage und Größe als Anteil eines Felds [quer, nach
 * vorn, breit, tief] (Krustensaum der Lava-Welt: eine Glutfuge, wie in 2D)
 */
export type Ground = {
  tiles: readonly [Tile, Tile, Tile];
  top?: string;
  side?: string;
  light?: number;
  inlay?: { color: string; rect: readonly [number, number, number, number] };
  /**
   * Flache Zeichen obenauf ohne Dicke (#336 R2: Windrippeln, Risse der Tonpfanne, Kiesel der Wüste), je [quer, nach vorn,
   * breit, tief] als Anteil eines Felds und Farbe; dicht über dem Boden, unter den Fußspuren (`MARK_LIFT`)
   */
  marks?: readonly (readonly [number, number, number, number, string])[];
};

/** So hoch über dem Boden liegen die flachen Zeichen (`Ground.marks`): unter den Fußspuren (0,012), ohne Flimmern */
export const MARK_LIFT = 0.004;

/**
 * Luft einer Welt, solange die Figur in ihr ist (Grotte: lila Höhlenhimmel ohne Decke): Farbe des Himmels und der
 * Nebel-Maske über dem Unerkundeten; nachts dunkeln beide wie der Himmel der Lichtung
 */
export type Air = { realm: RegionId; sky: string; mist: string };

/** Rahmen des Betts: Farbe der Seiten, oben (null: wie die Seiten), Muster (mitwachsen-yard-look.ts) */
export type Frame = BedFrame;

/**
 * Was ein 3D-Teil je Bild nachführt (Eis-Welt: Fußspuren im Schnee, Schneespur des Schlittens): ein Objekt in der Szene
 * und sein Nachführen aus Welt, Zustand und Bild
 */
export type Layer = { object: Object3D; update(world: World, state: State, sc: Scene): void };

/**
 * Dinge aller geladenen Welten je Deko-Art (für `drawDeco`): Bringen zwei Welten dieselbe Art (`rock`: Zacken auf dem
 * Tiefeis der Eis-Welt, Buckel auf dem Tiefstein der Grotte), fragt die Ansicht beide der Reihe nach und nimmt die erste
 * Antwort mit Quadern, sonst die erste, die nicht null ist (null: die Ansicht zeichnet wie sonst)
 */
export function mergeDecos(views: readonly Pick<View3D, 'decos'>[]): View2D['decos'] {
  const all = new Map<string, DrawDeco[]>();
  for (const v of views) for (const [k, f] of Object.entries(v.decos)) if (f) all.set(k, [...(all.get(k) ?? []), f]);
  const chain =
    (fs: DrawDeco[]): DrawDeco =>
    (...args) => {
      let first: readonly Box[] | null = null;
      for (const f of fs) {
        const boxes = f(...args);
        if (boxes?.length) return boxes;
        first ??= boxes;
      }
      return first;
    };
  return Object.fromEntries([...all].map(([k, fs]) => [k, fs.length === 1 ? fs[0] : chain(fs)]));
}

/**
 * Die eigene Ansicht eines Innenraums (#234 P6, der kleine Haken im Kern: „ist Jonas drinnen, zeichnet der Innenraum“;
 * neutral gebaut in mitwachsen-inside-3d.ts, Architektur-Regel `inside-view-lives-in-packs`): eine eigene Szene ohne
 * Himmel mit Kamera über der Schulter, gezeichnet mit dem Zeichner und der Kamera der 3D-Ansicht (eine Engine, kein
 * zweiter Zeichner). `realm`: seine Gegend. `draw`: ein Bild drinnen, über der Schulter oder (`kind` 'oben', #234 P8:
 * bei reduzierter Bewegung und „Kamera bewegen: aus“) von oben; false, wenn er hier nicht zeichnet (die 3D-Ansicht
 * zeichnet dann wie sonst von oben). `steer`: ein Pfeil, solange er über der Schulter zeichnet: „vor“ und Drehen
 * (`MoveCmd.turn`), null heißt verwerfen (gehalten dreht nichts, während einer Drehung im Bild keine zweite)
 */
export type InsideView3D = {
  realm: RegionId;
  draw(
    renderer: WebGLRenderer,
    camera: PerspectiveCamera,
    world: World,
    state: State,
    sc: Scene,
    look: Look,
    kind?: 'schulter' | 'oben',
  ): boolean;
  steer(cmd: MoveCmd, state: State): MoveCmd | null;
};

/**
 * Die Ansicht drinnen, die jetzt gilt (#234 P6): die des Innenraums, in dem die Figur steht, solange sie wach ist, sein
 * Paket ihn gebaut hat und die Ansicht drinnen erlaubt ist (`allowed`: nicht bei reduzierter Bewegung, nicht bei „Kamera
 * bewegen: aus“). Aus dem Zustand, nicht aus dem zuletzt gezeichneten Bild: Ein Pfeil gleich nach „raus“ geht draußen wie
 * draußen, gleich nach dem Eintreten drinnen schon wie drinnen
 */
export function insideHere(
  views: Pick<Views3D, 'inside'>,
  world: Pick<World, 'realm' | 'insides'>,
  state: Pick<State, 'player' | 'sleeping'>,
  allowed: boolean,
): InsideView3D | undefined {
  if (!allowed || state.sleeping) return undefined;
  const own = views.inside(world.realm(state.player.x, state.player.y));
  return own && world.insides?.has(own.realm) ? own : undefined;
}

/**
 * Die Ansicht drinnen, die dieses Bild zeichnet (#234 P10): wie `insideHere`, aber auch im Schlaf, dann von oben über
 * dem Bett der Bettkammer (Einschlafen, Gute Nacht und Aufwachen drinnen, nicht die Ansicht von draußen)
 */
export function insideDrawn(
  views: Pick<Views3D, 'inside'>,
  world: Pick<World, 'realm' | 'insides'>,
  state: Pick<State, 'player' | 'sleeping'>,
  allowed: boolean,
): InsideView3D | undefined {
  return state.sleeping
    ? insideHere(views, world, { ...state, sleeping: false }, true)
    : insideHere(views, world, state, allowed);
}

/**
 * Zeichnet ein Innenraum über der Schulter (#234 P6)? Nicht bei reduzierter Bewegung und nicht mit „Kamera bewegen: aus“
 * (`calm`); dann zeichnet er von oben (P8), und die Pfeile gelten wie draußen
 */
export const shoulderOn = (sc: { reduced: boolean; calm?: boolean }): boolean => !sc.reduced && !sc.calm;

/**
 * Ein Pfeil (#234 P6, P8): Steht die Figur in einem Innenraum mit eigener Ansicht und zeichnet er über der Schulter
 * (`shoulder`), heißt der Pfeil dort „vor, drehen, umdrehen“ (`InsideView3D.steer`, null: verwerfen); von oben und
 * draußen bleibt der Befehl, wie er ist (nach der Himmelsrichtung)
 */
export function steerArrow(
  views: Pick<Views3D, 'inside'>,
  world: Pick<World, 'realm' | 'insides'>,
  state: State,
  shoulder: boolean,
  cmd: MoveCmd,
): MoveCmd | null {
  const own = insideHere(views, world, state, shoulder);
  return own ? own.steer(cmd, state) : cmd;
}

/**
 * Der 3D-Teil eines Welt-Pakets (ein Paket ohne eigene Welt, die Bahn, hat kein Tor, keinen Zugang und kein Bett, dafür
 * das Gleis `rails`)
 */
export type View3D = {
  /** das Tor dieser Welt: Nur an ihm baut `look` mit */
  gate?: GateId;
  /** Tür, Eiszapfen und Torplatte seines Zugangs */
  look?: GateLook;
  /** je Deko-Art, die nur diese Welt hat, ihre Quader (wie in 2D, `DrawDeco`; in 3D zuckt nichts) */
  decos: View2D['decos'];
  /**
   * Boden eines Felds dieser Welt (`open`: die offenen Tore) auf dem Feld (x, y), sonst null: wie auf der Lichtung (die
   * Lage braucht, wer je Feld fest anders aussieht wie in 2D, etwa die Lava der Lava-Welt)
   */
  ground(c: Cell, open: readonly GateId[], x: number, y: number): Ground | null;
  /** Rahmen des Betts dieser Welt, sonst null: Holz */
  bedFrame?(c: Cell): Frame | null;
  /** Gleis auf Feldern mit Strecke (wie in 2D, `DrawRails`) */
  rails?: DrawRails;
  /**
   * Was am Zustand der Pakete die Stücke dieses Pakets ändert (die Bahn: ihr Ausbau und, solange gebaut wird, die Stufe
   * der Gleiswelle aus `work`, wie weit der Bote mit seiner Arbeit ist); ändert es sich, baut die 3D-Ansicht alle Stücke neu
   */
  stamp?(packs: Readonly<Record<string, unknown>>, work?: number): string;
  /**
   * Farbe, mit der die Quader `'glow'` dieser Welt leuchten (multipliziert, 1 = wie gebaut), je nach Polarlicht (0 … 1),
   * reduzierter Bewegung und Zeit; fehlt sie, leuchten sie wie gebaut. Es gibt ein Leuchtmaterial für alle Welten, darum
   * darf nur ein Paket `glow` haben (bisher die Eis-Welt); leuchtet eine zweite Welt, das Material je Tor schlüsseln
   */
  glow?(aurora: number, reduced: boolean, now: number): readonly [number, number, number];
  /** was sich je Bild ändert (Eis-Welt: Fußspuren und Schneespur); die 3D-Ansicht hängt es in ihre Szene */
  layer?: Layer;
  /**
   * Wie weit die Lava gerade abgekühlt ist (0 hell … 1 tiefer Bernstein; Lava-Welt: Herdplatten-Nacht), je Bild
   * gefragt; fehlt es, leuchtet sie wie am Tag
   */
  cool?(sc: Pick<Scene, 'evening' | 'night'>): number;
  /** Himmel und Nebel-Maske in ihrer Gegend (Grotte), sonst wie auf der Lichtung */
  air?: Air;
  /** Farbe des Wassers dieser Welt (Grotte: türkis), sonst blau wie überall */
  water?: string;
  /**
   * Wasser dieser Welt schimmert (Wasserwelt, #235 W3): Liefert es für ein Wasserfeld (x, y) eine Liste, liegt sein Wasser
   * im Material mit langsamem Schimmern über die Zeit (ohne Spiegelung, ohne Textur, ohne zweiten Durchgang,
   * `shimmer` in mitwachsen-fine-3d.ts), die Flecken darauf (Schaum am Ufer) fest im Stück; null: Wasser wie überall
   */
  shimmer?(world: World, x: number, y: number): readonly WaterMark[] | null;
  /**
   * Laub wird in dieser Welt (`air.realm`) nicht nur vor der Figur durchsichtig, sondern auch vor den nächsten Tieren und
   * Fahrzeugen (Wald-Welt, #147 Aufgabe 3: `seeTargets` in mitwachsen-crowns.ts)
   */
  crowns?: true;
  /**
   * Große Kronen dieser Welt, die der Kern nicht kennt (Wald-Welt: Riesenbaum, hohler Baum am Bett): Liegt der Punkt
   * (Feld-Koordinaten x, y, Höhe h in Blöcken) in ihrer Hülle? Damit wählt der Durchblick zuerst Körper, vor denen Laub
   * liegt (`seeTargets`, `crossesCrown` in mitwachsen-crowns.ts); die Bäume des Kerns prüft er selbst (`treeCrownAt`)
   */
  canopy?(world: World, x: number, y: number, h: number): boolean;
  /**
   * Begehbare Ebene dieser Welt über den Feldern (Wald-Welt: Oberseite der Krone des Riesenbaums), für den Höhencheck des
   * Durchblicks (#168 Aufgabe C1, `levelTargets` in mitwachsen-crowns.ts); je Welt dasselbe Objekt, ohne Ebene null
   */
  deck?(world: World): Deck | null;
  /** Ansicht drinnen (#234 P6): Gegend in einer Gegend mit eigener Szene, über die Schulter (`InsideView3D`) */
  inside?: InsideView3D;
  /**
   * Glatter Hang über einem Feld mit `Cell.swell` (wie in 2D, `View2D.swell`; Wüstenwelt: weiche Dünen). Liegt das Feld
   * über dem Fuß (`h` > `swell`), deckt der Hang es ganz; ist keins seiner Stücke durchscheinend, baut 3D die Oberseite
   * der Säule darunter nicht (`World3D.buildChunk`)
   */
  swell?: DrawDeco;
};

/** Die 3D-Teile der Welt-Pakete, die die 3D-Ansicht schon hat, und ihr Nachladen */
export class Views3D {
  constructor(private readonly retryMs = RETRY_3D_MS) {}

  private views: View3D[] = [];
  private asked = new Set<string>(); // Welt-Pakete, deren 3D-Teil schon lädt oder da ist
  private retries: ReturnType<typeof setTimeout>[] = []; // nächste Versuche nach gescheitertem Laden
  /** Dinge aller geladenen Welten je Deko-Art (für `drawDeco`) */
  decos: Pick<View2D, 'decos'> = { decos: {} };

  /**
   * 3D-Teil eines Welt-Pakets nachladen, einmal je Paket; `ready`, sobald er da ist. Scheitert es, bleibt alles
   * schlicht (ohne Fehler), und nach `retryMs` (`RETRY_3D_MS`, 30 s wie bei den Paketen) oder beim nächsten Aufruf wird es
   * wieder versucht, bis er da ist oder die 3D-Ansicht geht (`stop`).
   */
  use(pack: Pick<WorldPack<unknown, unknown, View3D>, 'id' | 'view3d'>, ready: () => void): Promise<void> {
    if (!pack.view3d || this.asked.has(pack.id)) return Promise.resolve();
    this.asked.add(pack.id);
    return pack.view3d().then(
      (view) => {
        this.views = [...this.views, view];
        this.decos = { decos: mergeDecos(this.views) };
        ready();
      },
      () => {
        this.asked.delete(pack.id);
        this.retries.push(setTimeout(() => void this.use(pack, ready), this.retryMs));
      },
    );
  }

  /** Keine weiteren Versuche (die 3D-Ansicht geht) */
  stop() {
    for (const t of this.retries) clearTimeout(t);
    this.retries = [];
  }

  /** Tür, Eiszapfen und Torplatte am Tor `gate` aus dem Paket seiner Welt, solange es fehlt nichts */
  look(gate: GateId): GateLook | undefined {
    return this.views.find((v) => v.gate === gate)?.look;
  }

  /** Glatter Hang über einem Feld mit `Cell.swell` aus dem 3D-Teil der Welt des Felds (`biome`), sonst null */
  swell(world: World, c: Cell, x: number, y: number, at: DecoAt): readonly Box[] | null {
    return (c.biome && this.views.find((v) => v.gate === c.biome)?.swell?.(world, c, x, y, at)) || null;
  }

  /** Boden eines Felds (x, y) aus dem 3D-Teil eines Pakets (`open`: die offenen Tore), sonst null */
  ground(c: Cell, open: readonly GateId[], x: number, y: number): Ground | null {
    for (const v of this.views) {
      const own = v.ground(c, open, x, y);
      if (own) return own;
    }
    return null;
  }

  /** Farbe des Wassers auf einem Feld aus dem 3D-Teil der Welt des Felds (`biome`), sonst undefined: blau */
  water(c: Cell): string | undefined {
    return c.biome && this.views.find((v) => v.gate === c.biome)?.water;
  }

  /** Schimmern und Flecken auf einem Wasserfeld aus dem 3D-Teil der Welt des Felds (`View3D.shimmer`), sonst null */
  shimmer(world: World, c: Cell, x: number, y: number): readonly WaterMark[] | null {
    return (c.biome && this.views.find((v) => v.gate === c.biome)?.shimmer?.(world, x, y)) || null;
  }

  /** Leuchten der Quader `'glow'` aus dem 3D-Teil des (einzigen) Pakets mit `glow` (multipliziert), sonst wie gebaut */
  glow(aurora: number, reduced: boolean, now: number): readonly [number, number, number] {
    for (const v of this.views) if (v.glow) return v.glow(aurora, reduced, now);
    return WHITE;
  }

  /** Wie weit die Lava abgekühlt ist (`View3D.cool` des ersten Pakets, das es sagt), sonst 0 */
  cool(sc: Pick<Scene, 'evening' | 'night'>): number {
    for (const v of this.views) if (v.cool) return v.cool(sc);
    return 0;
  }

  /**
   * Je Bild: was die 3D-Teile der Pakete nachführen (`View3D.layer`, Eis-Welt: Fußspuren, Schneespur), in die Szene
   * `into` hängen (einmal; nach einem neuen WebGL-Kontext in die neue) und nachführen
   */
  layers(into: Object3D, world: World, state: State, sc: Scene) {
    for (const { layer } of this.views) {
      if (!layer) continue;
      if (layer.object.parent !== into) into.add(layer.object);
      layer.update(world, state, sc);
    }
  }

  /** Himmel und Nebel-Maske der Gegend `realm` aus dem 3D-Teil ihres Pakets, sonst undefined (wie auf der Lichtung) */
  air(realm: RegionId): Air | undefined {
    return this.views.find((v) => v.air?.realm === realm)?.air;
  }

  /** Wird Laub in der Gegend `realm` auch vor Tieren und Fahrzeugen durchsichtig (`View3D.crowns`)? */
  crowns(realm: RegionId): boolean {
    return this.views.some((v) => v.crowns && v.air?.realm === realm);
  }

  /** Liegt der Punkt (x, y, Höhe h) in einer großen Krone eines Pakets der Gegend `realm` (`View3D.canopy`)? */
  canopy(realm: RegionId, world: World, x: number, y: number, h: number): boolean {
    return this.views.some((v) => v.air?.realm === realm && !!v.canopy?.(world, x, y, h));
  }

  /** Begehbare Ebene der Gegend `realm` aus dem 3D-Teil ihres Pakets (`View3D.deck`), sonst null */
  deck(realm: RegionId, world: World): Deck | null {
    for (const v of this.views) if (v.air?.realm === realm && v.deck) return v.deck(world);
    return null;
  }

  /** Ansicht drinnen der Gegend `realm` aus dem 3D-Teil ihres Pakets (#234 P6), sonst undefined (von oben wie sonst) */
  inside(realm: RegionId): InsideView3D | undefined {
    return this.views.find((v) => v.inside?.realm === realm)?.inside;
  }

  /** Rahmen des Betts aus dem 3D-Teil eines Pakets, sonst `wood` */
  bedFrame(c: Cell, wood: Frame): Frame {
    for (const v of this.views) {
      const own = v.bedFrame?.(c);
      if (own) return own;
    }
    return wood;
  }

  /** Gleis auf einem Feld mit Strecke aus dem 3D-Teil eines Pakets (der Bahn), sonst null: wie sonst bauen */
  rails(
    c: Cell,
    x: number,
    y: number,
    at: Pick<DecoAt, 'packs' | 'reduced' | 'work'>,
    world?: World,
  ): readonly Box[] | null {
    for (const v of this.views) {
      const own = v.rails?.(c, x, y, at, world);
      if (own) return own;
    }
    return null;
  }

  /** Was am Zustand der Pakete die Stücke ändert (`View3D.stamp` aller 3D-Teile, hintereinander) */
  stamp(packs: Readonly<Record<string, unknown>>, work?: number): string {
    return this.views.map((v) => v.stamp?.(packs, work) ?? '').join('|');
  }
}
