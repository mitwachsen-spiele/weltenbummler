// Ansicht drinnen – die 3D-Szene eines Innenraums (#234 P6), neutral für Welt-Pakete (Pyramide, später der
// Unterwasser-Teil der Wasserwelt #235), nur aus deren 3D-Teil geladen (Architektur-Regel `inside-view-lives-in-packs`).
// Eine eigene Szene ohne Himmel, aber derselbe Zeichner und dieselbe Kamera wie draußen (`InsideView3D`, der kleine Haken
// im Kern: mitwachsen-3d.ts ruft `draw`, solange die Figur in der Gegend ist), dieselben Modelle (`modelGeometry`) und
// feinen Muster (`composeShader`, `skinTexture`): Jonas sieht drinnen genauso aus wie draußen, eine zweite Engine gibt es
// nicht. Über die Schulter (P1), genau hinter der Figur in Blickrichtung, an Ecken steiler von oben, aber nie steiler als
// 60° über ihrem Kopf (mitwachsen-inside-camera.ts); Wände, die dann noch zwischen Auge und Figur stehen, blendet sie aus
// (mitwachsen-inside-cut-3d.ts). Keine Decke: nach oben ein Übergang ins
// Dunkle (Spieltest vom 24.12.2026). Dunkler als draußen, warmes Licht in Inseln: um die Figur (dort fliegt mit P10
// Glitzi) und an Laternen, die zwei nächsten leuchten echt auf die Wände, alle legen einen Lichtfleck auf den Boden;
// dazwischen dämmrig, nie schwarz. Keine Schatten. Elternschalter „Dunkle Orte hell: an“ macht es heller, „Feine Wände
// drinnen: aus“ (P1: Rückfall „einfache Wände“, falls die Messung auf dem Tablet niedrig ausfällt) zeichnet die Wände
// und Boden ohne Muster (das Band dann als Streifen mit Punkten). Seit P7 (Spieltest: „mehr Abwechslung am Boden“):
// Platten mit Muster und leisen Tönen je Feld, das Band als Fries mit Bildzeichen, Sand in den Ecken und eine Note je Ort
// (`InsideLook3D.notes`). Seit P8 auch von oben (`kind` 'oben': bei reduzierter Bewegung und „Kamera bewegen: aus“), mit
// derselben Szene, nur die Kamera steht hoch über der Figur und dreht nicht mit (die Pfeile gelten dann wie draußen).
// Seit P9 die Wesen drinnen: Körper aus dem Paket (`Scene.rides`, wie draußen und in 2D, `RideBody`), je Form einmal
// gebaut; was leise glimmt (`beacon`), trägt einen kleinen warmen Schein, so ist es auch im Dämmer zu sehen; was
// durchscheint (`sheer`, `veil`), ist auch hier durchscheinend wie in 2D (#255 X3c Review). Seit P10
// (Bettkammer und Glitzi): Der Begleiter fliegt vor der Figur her, größer als im Test-Gang, mit Flügelschlag und eigenem
// warmem Schein, und das Licht um die Figur kommt von ihm (mitwachsen-inside-begleiter.ts); führt er, zeichnet ihn sein
// Paket, Schein und Licht folgen ihm. Im Schlaf zeichnet die Szene von oben über dem Bett: die Figur liegt im Himmelbett
// (`sleeperBoxes` wie in jedem Bett), der Begleiter schläft daneben. Nach dem Aufwachen fällt ein warmer Sonnenstrahl
// durch die Tür (`morningOf`, `beamCells`), der in 30 s vergeht. Seit #255 X1e je Stück von 16 × 16 Feldern ein Mesh.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Pyramiden-Ansicht (#234 P6)“, „Feine Muster drinnen (#234 P7)“
// und „Bettkammer, Mond-Knopf und Glitzi drinnen (#234 P10)“)

import {
  AdditiveBlending,
  Color,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  PointLight,
  Scene,
  Sprite,
  SpriteMaterial,
  type BufferGeometry,
  type Material,
  type Object3D,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import type { Dir, Part } from '../../lib/games/front';
import type { Look, RegionId } from '../../data/games/mitwachsen';
import { YAW, modelGeometry } from './mitwachsen-3d';
import { composeShader, skinTexture } from './mitwachsen-fine-3d';
import { Companion3D, buildBeam, footPool, shineBeam, type Beam } from './mitwachsen-inside-begleiter-3d';
import { carried, carryKey } from './mitwachsen-carry';
import { chunkMesh, figureModel, quarterYaw, seeThrough, softDisc, swingLegs } from './mitwachsen-inside-body-3d';
import {
  crownedGrid,
  crownsOf,
  cutOf,
  tallCells,
  thingsCut,
  type InsidePose,
  type V3,
} from './mitwachsen-inside-camera';
import { CornerHold, GAP_MS, InsideEye } from './mitwachsen-inside-eye';
import { WallCut } from './mitwachsen-inside-cut-3d';
import {
  bandParts,
  cornersOf,
  driftParts,
  floorParts,
  STEP,
  insideGrid,
  lanternParts,
  lanternSpots,
  glideLiftStep,
  liftedGround,
  liftedHemi,
  liftedNear,
  liftedSky,
  poolOf,
  stairParts,
  wallParts,
  wallsNear,
  type InsideLook3D,
  type Lantern,
  type LookGrid,
} from './mitwachsen-inside-look';
import { steerInside } from './mitwachsen-inside-steer';
import { FOOT_POOL, NEAR_LIGHT, nearLightAt } from './mitwachsen-inside-begleiter';
import { DARK_STORE, WALLS_STORE, switchOf } from './mitwachsen-switch';

import type { InsideWay } from './mitwachsen-pack-types';
import type { Scene as Frame } from './mitwachsen-render';
import type { RideBody } from './mitwachsen-ride-view';
import type { MoveCmd } from './mitwachsen-rider';
import type { State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';

/** Hände ohne alles (nur das Licht in der Hand zählt) */
const noHands = { basket: false, shrooms: false, bucket: false, fish: false } as const;

/** Tageslicht an der Tür von oben: so stark (über der Schulter ganz); vier Flecken übereinander blieben sonst nur Weiß */
export const DOOR_TOP = 0.45;

/** Kamera drinnen: nah (die Figur steht keine 3 Felder vor ihr) bis zum Dunst */
export const INSIDE_CAM = { near: 0.08, far: 40 } as const;
/** Dunst: beginnt erst 5 Felder hinter der Figur (Plan „Ich-Sicht“: Wände dürfen nicht nah verschwimmen), bis `far` */
export const INSIDE_FOG = { from: 5, far: 13 } as const;
/** Laternen, die echt auf die Wände leuchten (die nächsten), und wie weit */
const LIT = { count: 2, reach: 5 } as const;
/** Schein eines glimmenden Wesens (P9, `RideBody.beacon`): so groß, so hoch über seinem Boden */
const BEACON = { size: 0.9, up: 0.35 } as const;
/**
 * Boden fein im feinen Stoff; Felder ohne Muster (`InsideNote.plain`, #255 X5b: der Dunst unter den Wolkenwegen) im
 * einfachen, der ist günstiger je Bildpunkt. Mit einfachen Wänden alles im einfachen. Ohne solche Felder (alle Orte
 * außer dem Wolkenschloss) nur das eine Netz wie bisher
 */
const floorMeshes = (parts: readonly Part[], fine: boolean, rich: Material, plain: Material): Group[] => {
  if (!fine) return [chunkMesh(parts, plain)];
  const flat = parts.filter((p) => !p[9]);
  if (flat.length === 0) return [chunkMesh(parts, rich)];
  return [
    chunkMesh(
      parts.filter((p) => p[9]),
      rich,
    ),
    chunkMesh(flat, plain),
  ];
};

/** #255 X5b: Trägt ein Körper die Figur über eine Lücke (`RideBody.cam`), sein Hinweis an die Kamera; im Schlaf keiner */
const carryHint = (rides: readonly RideBody[], asleep: boolean) =>
  asleep ? undefined : rides.find((r) => r.carry && r.cam)?.cam;

/** Die Laternen, nächste zuerst, zum Punkt (x, y) */
const nearest = (lanterns: readonly Lantern[], x: number, y: number) =>
  [...lanterns].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));

/** Was gebaut ist, je Welt: Gitter, Weg, Laternen und die Meshes (fein und einfach) */
type Built = {
  world: World;
  way: InsideWay;
  grid: LookGrid;
  lanterns: Lantern[];
  objects: Object3D[];
  walls: Object3D[][];
  /** Schein je Laterne und das Wand-Feld, an dem sie hängt (fällt die Wand weg, auch er) */
  glows: { sprite: Sprite; x: number; y: number }[];
  /** Tageslicht an der Tür drinnen (von oben schwächer) */
  door: MeshBasicMaterial;
  /** Sonnenstrahl am Morgen (P10): der Strahl durch die Tür und die Flecken am Boden */
  beam: Beam;
  /** Felder mit hohen Dingen und ihre Oberkante (P10 Review: das Himmelbett), sie fallen weg wie Wände */
  tall: Map<string, number>;
  /** #255 X5c Review: die Felder für die Kamera (`crownedGrid`: Wände so hoch wie die Zinnen auf ihnen) */
  cam: LookGrid['cell'];
  /** #255 X5c Review: die Kulissen des Pakets (`InsideLook3D.backdrop`) und wo jede zu sehen ist */
  backdrops: { mesh: Object3D; seen: (x: number, y: number) => boolean }[];
};

/** Die Ansicht drinnen eines Pakets (`View3D.inside`) */
export class InsideScene {
  readonly realm: RegionId;
  private scene = new Scene();
  private hemi: HemisphereLight;
  /** #255 X1c: die Helligkeit, zu der das Grundlicht gerade gleitet (`InsideLook3D.lift`), zuerst gleich am Ziel */
  private liftNow: number | undefined;
  /** #255 X1c: wann das Grundlicht zuletzt gerechnet wurde (ms), für die echte Zeit beim Gleiten */
  private liftAt = -Infinity;
  private near = new PointLight('#ffcf8a', 2.4, NEAR_LIGHT.reach, 1.1);
  private lit: PointLight[] = [];
  private skins = skinTexture();
  private fineMat = new MeshLambertMaterial({ vertexColors: true }); // Wände fein
  private wallMat = new MeshLambertMaterial({ vertexColors: true }); // Wände einfach und das Mauerwerk dahinter
  private plainMat = new MeshLambertMaterial({ vertexColors: true }); // Boden einfach, Stufen, Dinge
  private floorMat = new MeshLambertMaterial({ vertexColors: true }); // Boden fein (P7: Platten), ohne Ausblenden
  private bracketMat = new MeshLambertMaterial({ vertexColors: true }); // Halter der Laternen
  private tallMat = new MeshLambertMaterial({ vertexColors: true }); // hohe Dinge (Himmelbett): fallen weg wie Wände
  private bodyMat = new MeshLambertMaterial({ vertexColors: true });
  private seeMat = seeThrough(); // durchscheinende Wesen (`RideBody.sheer`, `veil`) wie in 2D (#255 X3c Review)
  private glowMat = new MeshBasicMaterial({ vertexColors: true });
  private cut = new WallCut();
  /** Kamera, Drehen im Bild und Glätten (rein, getestet) */
  readonly eye = new InsideEye();
  private figure: { group: Group; legs: Mesh[]; look: Look; key: string } | null = null;
  private built: Built | null = null;
  private lightAt: [number, number, number] | null = null;
  /** #336 R1: der Lichtkreis unter der Figur (gebaut mit dem ersten Bild) */
  private pool: Mesh | null = null;
  /** #336 R1: „Ecke mitnehmen“ im Bild: erst gleiten, dann drehen */
  readonly corner = new CornerHold();
  private stored: Record<string, boolean> = {}; // Elternschalter aus dem Speicher, bis das Menü sie setzt
  /** Wesen drinnen (P9): Form je Schlüssel einmal gebaut, Mesh und Schein je Körper */
  private shapes = new Map<string, BufferGeometry>();
  private beings = new Map<string, { mesh: Mesh; glow: Sprite | null }>();
  private beaconMat: SpriteMaterial | null = null;
  /** Der Begleiter (P10) und die schlafende Figur im Bett */
  private pal = new Companion3D(this.scene, this.bodyMat);
  /** Messung (nur gezählt, ändert nichts; die Messung der Bildrate liest sie): Bilder drinnen und Zeit je Bild ohne GPU */
  readonly stats = { frames: 0, ms: 0 };

  constructor(private readonly look: InsideLook3D) {
    this.realm = look.realm;
    this.hemi = new HemisphereLight(look.light.sky, look.light.ground, look.light.hemi);
    if (look.light.nearColor) this.near.color.set(look.light.nearColor); // #255 X3b: kühles Licht um die Figur im Eis
    for (let i = 0; i < LIT.count; i++) this.lit.push(new PointLight(look.colors.lamp, 0, LIT.reach, 1.2));
    // Wände ohne Muster aus Löchern (nah an der Kamera nur unruhig): Steht eine zwischen Auge und Figur, fällt ihr ganzes
    // Feld weg (`WallCut`), mit Band und Laterne daran
    for (const m of [this.fineMat, this.bodyMat, this.floorMat, this.seeMat.sheer, this.seeMat.veil])
      composeShader(m, {}, this.skins, { fine: true });
    for (const m of [this.wallMat, this.bracketMat, this.glowMat, this.tallMat]) composeShader(m, {}, null, {});
    this.cut.apply(this.tallMat, { normal: false, margin: 0, low: 0 });
    for (const m of [this.fineMat, this.wallMat]) this.cut.apply(m, { normal: true, margin: 0.12, low: 1.6 });
    for (const m of [this.bracketMat, this.glowMat]) this.cut.apply(m, { normal: false, margin: 0.4, low: 3 });
    this.scene.background = new Color(look.dark);
    // #255 X3e: ein Ort kann weiter sehen (`look.fog`)
    this.scene.fog = new Fog(new Color(look.dark), (look.fog ?? INSIDE_FOG).from, (look.fog ?? INSIDE_FOG).far);
    this.scene.add(this.hemi, this.near, ...this.lit);
  }

  /** Alles für diese Welt bauen (einmal; eine neue Welt baut neu) */
  private build(world: World, way: InsideWay): Built {
    if (this.built)
      for (const m of this.built.objects) {
        this.scene.remove(m);
        m.traverse((o) => o instanceof Mesh && (o.geometry as BufferGeometry).dispose());
      }
    const grid = insideGrid(world, way);
    this.eye.regrid(); // neues Gitter: die Kamera neu rechnen
    const look = this.look;
    const first = [...way.landing, ...[...way.stairs.values()].map((s) => s.to)];
    const lanterns = lanternSpots(grid, look.lanternGap, first);
    const objects: Object3D[] = [];
    const add = <T extends Object3D>(m: T) => (this.scene.add(m), objects.push(m), m);
    // Wände, Band und Boden fein und einfach (Elternschalter „einfache Wände“), beide in der Note ihres Orts
    const note = look.notes?.(world, grid);
    const wallAt = look.walls?.(world, grid); // #255 X5c: Farbe und Muster je Wand-Feld
    // das Mauerwerk dahinter (steil von oben sieht man seine Oberseite, Review P8: sonst eine große, glatte Fläche):
    // fein mit dem Sandstein wie die Wände am Gang, ohne Ausblenden (weit weg); einfach ohne Muster
    const ring = new Set(wallsNear(grid).map(([x, y]) => `${x},${y}`));
    const behind = (fine: boolean) =>
      wallParts(grid, look, fine, look.wallReach, wallAt).filter((p) => !ring.has(`${p[0]},${p[1]}`));
    const walls = [true, false].map((fine) => [
      add(
        chunkMesh(
          [...wallParts(grid, look, fine, 1, wallAt), ...bandParts(grid, look, fine, note)],
          fine ? this.fineMat : this.wallMat,
        ),
      ),
      ...floorMeshes(floorParts(grid, look, fine, note), fine, this.floorMat, this.plainMat).map(add),
      add(chunkMesh(behind(fine), fine ? (look.cutBehind ? this.fineMat : this.floorMat) : this.wallMat)),
    ]);
    const { tall, cam, backdrops } = this.thingMeshes(world, grid, way, look, add);
    // Laternen: Halter, Leuchtkörper, Schein und Lichtfleck auf dem Boden
    const bracket: Part[] = [];
    const lamp: Part[] = [];
    const disc = softDisc();
    const pool = new MeshBasicMaterial({ map: disc, transparent: true, depthWrite: false, blending: AdditiveBlending });
    const shine = new SpriteMaterial({ map: disc, transparent: true, depthWrite: false, blending: AdditiveBlending });
    const flat = new PlaneGeometry(1, 1);
    const glows: Built['glows'] = [];
    for (const l of lanterns) {
      const p = lanternParts(grid, look, l);
      bracket.push(...p.bracket);
      lamp.push(...p.lamp);
      const [x, y, z, w, d, h] = p.lamp[0]!;
      const glow = new Sprite(shine);
      glow.position.set(x + w / 2, z + h / 2, y + d / 2);
      glow.scale.setScalar(1.1);
      glows.push({ sprite: add(glow), x: l.x + STEP[l.to][0], y: l.y + STEP[l.to][1] });
      const at = poolOf(grid, l, 1.7);
      const m = new Mesh(flat, pool);
      m.scale.setScalar(at.r * 2);
      m.rotation.x = -Math.PI / 2;
      m.position.set(at.x, at.z, at.y);
      add(m);
    }
    // durch die Tür drinnen fällt warmes Tageslicht: ein großer, heller Fleck auf dem Boden (doppelt), in der Farbe des
    // Lichts drinnen; von oben schwächer (`DOOR_TOP`), sonst überlagern sich die Flecken zu Weiß (Review P8)
    const door = new MeshBasicMaterial({
      map: disc,
      color: new Color(look.light.sky),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    for (const [x, y] of way.inner)
      for (const r of [2.4, 3.4]) {
        const m = new Mesh(flat, door);
        m.scale.setScalar(r);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x + 0.5, grid.cell(x, y).h + 0.016, y + 0.5);
        add(m);
      }
    add(chunkMesh(bracket, this.bracketMat));
    add(chunkMesh(lamp, this.glowMat));
    // der Sonnenstrahl am Morgen (P10): schräg durch die Tür, dazu helle Flecken am Boden
    const beam = buildBeam(grid, way, look.light.sky, door, flat, add);
    return (this.built = { world, way, grid, lanterns, objects, walls, glows, door, beam, tall, backdrops, cam });
  }

  /**
   * Treppen, Dinge des Pakets und Verwehungen als Meshes; hohe Dinge und (#255 X5c Review, `InsideLook3D.crowned`) Dinge
   * auf Wänden fallen weg wie Wände, die Kamera rechnet mit ihnen (`cam`); dazu die Kulissen nur für 3D
   */
  private thingMeshes(
    world: World,
    grid: LookGrid,
    way: InsideWay,
    look: InsideLook3D,
    add: <T extends Object3D>(m: T) => T,
  ): Pick<Built, 'tall' | 'cam' | 'backdrops'> {
    // Treppen heller (eine Platte mit zwei Stufenkanten)
    const marks = stairParts(grid, way, look, look.stair);
    const things = look.things?.(world, grid) ?? [];
    const drift = look.drift;
    const drifts = drift ? cornersOf(grid).flatMap((c) => driftParts(grid, c, drift)) : [];
    // hohe Dinge (das Himmelbett, P10 Review) in eigenem Mesh: Stehen sie zwischen Auge und Figur, fallen sie weg wie
    // eine Wand (`thingsCut`), der Boden darunter bleibt
    // #255 X5c Review: Dinge auf Wänden (Zinnen) zählen für die Kamera zur Wand und fallen mit ihr weg wie hohe Dinge
    const crowns = look.crowned ? crownsOf(grid.cell, things) : new Map<string, number>();
    const tall = new Map([...tallCells(things), ...crowns]);
    const cam = crownedGrid(grid.cell, crowns);
    const high = (p: Part) => tall.has(`${Math.floor(p[0] + p[3] / 2)},${Math.floor(p[1] + p[4] / 2)}`);
    add(chunkMesh([...marks, ...things.filter((p) => !high(p)), ...drifts], this.plainMat));
    if (tall.size) add(chunkMesh(things.filter(high), this.tallMat));
    // #255 X5c Review: Kulissen nur in 3D, je Bild nur dort zu sehen, wo das Paket es sagt
    const backdrops = (look.backdrop?.(world, grid) ?? [])
      .filter((k) => k.parts.length)
      .map((k) => ({ mesh: add(chunkMesh(k.parts, this.plainMat)), seen: k.seen }));
    return { tall, cam, backdrops };
  }

  /** Die Figur (einmal je Aussehen und dem, was sie trägt: #234 P11, die Sonnenkugel in der Hand) */
  private figureOf(look: Look, state: State) {
    const key = carryKey(state, this.realm);
    if (this.figure?.look !== look || this.figure.key !== key) {
      if (this.figure) this.scene.remove(this.figure.group);
      // das Licht in der Hand (die Sonnenkugel) leuchtet selbst, ohne Schatten; alles andere wie die Figur
      const held = carried({ ...state, lamp: undefined }, this.realm);
      const light = { parts: carried({ ...noHands, lamp: state.lamp }, this.realm), material: this.glowMat };
      this.figure = { ...figureModel(look, this.bodyMat, held, light), look, key };
      this.scene.add(this.figure.group);
    }
    return this.figure;
  }

  /**
   * Ein Bild drinnen (`InsideView3D.draw`), über der Schulter oder (`kind` 'oben', #234 P8) von oben; false: hier nicht
   * (die Figur schläft, oder der Innenraum fehlt)
   */
  draw(
    renderer: WebGLRenderer,
    camera: PerspectiveCamera,
    world: World,
    state: State,
    sc: Frame,
    look: Look,
    kind: 'schulter' | 'oben' = 'schulter',
  ): boolean {
    const way = world.insides?.get(this.realm);
    if (!way || world.realm(state.player.x, state.player.y) !== this.realm) {
      this.liftNow = undefined; // draußen: beim nächsten Besuch kein alter Wert (etwa vom Glashaus)
      return false;
    }
    const t0 = performance.now();
    const b = this.built?.world === world ? this.built : this.build(world, way);
    // im Schlaf (P10): von oben über dem Bett, in dem die Figur liegt
    const asleep = state.sleeping;
    const bed = { x: state.player.x, y: state.player.y, z: world.cell(state.player.x, state.player.y).h };
    const body = asleep ? bed : (sc.bodies.get('player') ?? bed);
    const seen = asleep ? 'oben' : kind;
    const dir = this.facing(state, body, asleep, seen);
    const hint = carryHint(sc.rides, asleep);
    const { pose, view, fresh, dt } = this.eye.frame(b.cam, body, dir, sc.now, sc.reduced, seen, hint);
    const quarter = pose.quarter;
    // was jetzt zwischen Auge und Figur steht, fällt weg, Bild für Bild am geglätteten Auge
    const things = thingsCut(b.tall, pose, view.eye); // auch hohe Dinge (P10 Review: das Himmelbett am Morgen)
    this.cut.frame(cutOf(b.cam, pose, view.eye), pose.z, dt, fresh, (x, y) => !b.grid.cell(x, y).wall, things);
    for (const g of b.glows) g.sprite.visible = this.cut.amount(g.x, g.y) < 0.5;
    camera.fov = view.fov;
    camera.near = INSIDE_CAM.near;
    camera.far = INSIDE_CAM.far;
    camera.updateProjectionMatrix();
    camera.position.set(...view.eye);
    camera.lookAt(...view.look);
    // Wände fein oder einfach (Elternschalter), hell oder dämmrig (Elternschalter „Dunkle Orte hell“)
    const host = renderer.domElement.closest<HTMLElement>('.mw');
    const plain = switchOf(this.stored, host?.dataset.walls, 'einfach', WALLS_STORE);
    b.walls.forEach((ms, i) => ms.forEach((m) => (m.visible = (i === 1) === plain)));
    b.backdrops.forEach((k) => (k.mesh.visible = k.seen(state.player.x, state.player.y)));
    const bright = switchOf(this.stored, host?.dataset.cave, '1', DARK_STORE);
    const lift = this.glideLift(world, state, sc.now, sc.reduced);
    this.hemi.intensity = liftedHemi(this.look.light, lift, bright);
    this.hemi.groundColor.setHex(liftedGround(this.look.light, lift)); // #255 X1e: von unten heller, wo es hell ist
    // #255 X1d: oben offen, mit der Helligkeit gleitet der Himmel über den Wänden herein (Hintergrund und Nebel)
    const sky = this.skyAt(world, state, lift);
    (this.scene.background as Color).setHex(sky);
    b.door.opacity = seen === 'oben' ? DOOR_TOP : 1;
    shineBeam(b.beam, state, seen === 'oben' ? DOOR_TOP : 1); // P10: der Sonnenstrahl nach dem Aufwachen
    const fog = this.scene.fog as Fog;
    fog.color.setHex(sky);
    const reach = Math.hypot(view.eye[0] - pose.x - 0.5, view.eye[1] - pose.z, view.eye[2] - pose.y - 0.5);
    [fog.near, fog.far] = [reach + (this.look.fog ?? INSIDE_FOG).from, reach + (this.look.fog ?? INSIDE_FOG).far];
    // die Figur: gleitend wie draußen, gedreht wie das Bild, die Beine schwingen beim Gehen
    const fig = this.figureOf(look, state);
    fig.group.visible = !asleep;
    fig.group.position.set(body.x + 0.5, body.z, body.y + 0.5);
    fig.group.rotation.y = quarterYaw(quarter);
    const moving = Math.hypot(body.x - state.player.x, body.y - state.player.y) > 0.01;
    swingLegs(fig.legs, moving && !sc.reduced, sc.now);
    this.footAt(body, pose.z, seen === 'schulter');
    this.pal.sleeperAt(asleep ? bed : null, look);
    this.syncBeings(world, sc.rides);
    this.light(b, pose, dt, fresh, this.pal.frame(b.grid, state, world, this.realm, pose, sc, dt, fresh, seen));
    renderer.render(this.scene, camera);
    this.stats.frames++;
    this.stats.ms += performance.now() - t0;
    return true;
  }

  /**
   * Farbe von Hintergrund und Nebel (#255 X1d) bei der Helligkeit `lift`; seit #255 X5e kann der Himmel je Stelle anders
   * sein (`InsideLook3D.openAt`, das Wolkenschloss je Zone), sonst `open`
   */
  private skyAt(world: World, state: State, lift: number): number {
    const open = this.look.openAt?.(world, state.player.x, state.player.y) ?? this.look.open;
    return liftedSky(this.look.dark, open, lift);
  }

  /**
   * #255 X1c: wie hell es an der Figur schon ist (`InsideLook3D.lift`, Zonen, die nach oben heller werden), sanft
   * gleitend (`glideLiftStep`, etwa 1,5 s) in echter Zeit, nicht in der gekappten Zeit der Kamera (sonst dauerte es im
   * Saal bei etwa 10 Bildern je Sekunde doppelt so lang); gleich dort beim ersten Bild drinnen, nach einer Lücke
   * (`GAP_MS`) und bei reduzierter Bewegung
   */
  private glideLift(world: World, state: State, now: number, reduced: boolean): number {
    const lift = this.look.lift?.(world, state.player.x, state.player.y) ?? 0;
    const jump = reduced || now - this.liftAt > GAP_MS;
    const dtSec = (now - this.liftAt) / 1000;
    this.liftAt = now;
    return (this.liftNow = glideLiftStep(this.liftNow, lift, dtSec, jump));
  }

  /**
   * Die Wesen drinnen an ihren Platz (P9): Körper aus dem Paket in dieser Gegend, gedreht wie draußen (`YAW`), wer
   * glimmt, mit Schein; was nicht mehr da ist, fällt weg
   */
  private syncBeings(world: World, rides: readonly RideBody[]) {
    const seen = new Set<string>();
    for (const r of rides) {
      // der Begleiter in der Luft (`pal`): Ihn zeichnet `Companion3D` in seiner Größe und Höhe (P10 Review)
      if (r.seat || r.pillion || r.pal || world.realm(Math.round(r.x), Math.round(r.y)) !== this.realm) continue;
      let geo = this.shapes.get(r.key);
      if (!geo) this.shapes.set(r.key, (geo = modelGeometry(r.parts).geo));
      let b = this.beings.get(r.id);
      if (!b) {
        b = { mesh: new Mesh(geo, this.bodyMat), glow: null };
        this.scene.add(b.mesh);
        this.beings.set(r.id, b);
      }
      b.mesh.geometry = geo;
      // was selbst leuchtet, ohne Schatten (P11); was durchscheint, wie in 2D (#255 X3c Review)
      b.mesh.material = r.shine ? this.glowMat : r.sheer ? this.seeMat[r.veil ? 'veil' : 'sheer'] : this.bodyMat;
      b.mesh.position.set(r.x + 0.5, r.z, r.y + 0.5);
      b.mesh.rotation.set(0, r.yaw === undefined ? YAW[r.dir] : -r.yaw, 0);
      if (r.beacon && !b.glow) {
        this.beaconMat ??= new SpriteMaterial({
          map: softDisc(),
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
        });
        b.glow = new Sprite(this.beaconMat);
        b.glow.scale.setScalar(BEACON.size);
        this.scene.add(b.glow);
      }
      b.glow?.position.set(r.x + 0.5, r.z + BEACON.up, r.y + 0.5);
      seen.add(r.id);
    }
    for (const [id, b] of this.beings)
      if (!seen.has(id)) {
        this.scene.remove(b.mesh);
        if (b.glow) this.scene.remove(b.glow);
        this.beings.delete(id);
      }
  }

  /**
   * Licht um die Figur (etwas vor ihr, sanft hinterher; seit P10 vom Begleiter, `pal`, wo er gerade fliegt) und die
   * nächsten Laternen echt
   */
  private light(b: Built, pose: InsidePose, dt: number, fresh: boolean, pal: V3 | null) {
    const to = nearLightAt(pose, pal);
    const k = fresh || !this.lightAt ? 1 : 1 - Math.exp(-dt / 0.25);
    const g = (this.lightAt ??= to);
    [g[0], g[1], g[2]] = [g[0] + (to[0] - g[0]) * k, g[1] + (to[1] - g[1]) * k, g[2] + (to[2] - g[2]) * k];
    this.near.position.set(...g);
    this.near.intensity = liftedNear(this.look.light.near, this.liftNow ?? 0); // #255 X1e: in hellen Zonen schwächer
    const close = nearest(b.lanterns, pose.x, pose.y);
    this.lit.forEach((p, i) => {
      const l = close[i];
      if (!l) return void (p.intensity = 0);
      const [x, y, z, w, d] = lanternParts(b.grid, this.look, l).lamp[0]!;
      p.position.set(x + w / 2, z, y + d / 2);
      p.intensity = this.look.light.lantern;
    });
  }

  /**
   * Blick fürs Bild: im Schlaf nach Süden, von oben wie die Regeln (dort dreht das Bild nicht), über der Schulter nach
   * „Ecke mitnehmen“ erst gleiten, dann drehen (#336 R1, `CornerHold`)
   */
  private facing(state: State, body: { x: number; y: number }, asleep: boolean, seen: 'schulter' | 'oben'): Dir {
    if (seen === 'schulter' && !asleep) return this.corner.dir(state.player, body);
    this.corner.reset();
    return asleep ? 's' : state.player.dir;
  }

  /**
   * #336 R1: der Lichtkreis unter der Figur (`footPool`, mit dem ersten Bild gebaut), nur über der Schulter (`shown`; dort
   * dreht man zu früh, von oben und im Schlaf keiner), in hellen Zonen schwächer
   */
  private footAt(body: { x: number; y: number }, z: number, shown: boolean) {
    if (!this.pool) this.scene.add((this.pool = footPool(this.look.light.nearColor)));
    this.pool.visible = shown;
    this.pool.position.set(body.x + 0.5, z + FOOT_POOL.up, body.y + 0.5);
    // in hellen Zonen schwächer, wie das Licht um die Figur (#255 X1e)
    const k = liftedNear(1, this.liftNow ?? 0);
    (this.pool.material as MeshBasicMaterial).opacity = FOOT_POOL.opacity * k;
  }

  /** Ein Pfeil drinnen (`InsideView3D.steer`) */
  steer(cmd: MoveCmd, state: State): MoveCmd | null {
    return steerInside(cmd, state.player.dir, this.eye.turn.turning || this.corner.holding);
  }
}
