// Begleiter, Schläfer und Morgen in der Szene drinnen (#234 P10) – Three.js-Bausteine nur für die Szene drinnen
// (mitwachsen-inside-3d.ts, Architektur-Regel `inside-body-is-for-inside-views`), neutral für Welt-Pakete:
// - der Begleiter (Glitzi nach dem Glitzerfeuer): fliegt vor der Figur her (`companionSpot`) mit dem Flügelschlag seines
//   Pakets (`Species.flaps`), größer als im Test-Gang, mit eigenem warmem Schein, sanft hinterher; führt er (in der Luft
//   voraus, mitwachsen-sight.ts), gleitet er in derselben Größe und Höhe zu seinem Wartefeld (der Körper seines Pakets,
//   `RideBody.pal`, fällt drinnen weg: der wäre fast doppelt so groß und flöge höher), Schein und Licht mit ihm; von
//   oben steht er an seinem Feld der Regeln wie in 2D (`palTarget`); schläft er oder die Figur, liegt er still auf
//   seinem Feld;
// - die schlafende Figur im Bett (`sleeperBoxes`, wie in jedem Bett);
// - der Sonnenstrahl am Morgen: eine schräge, weiche Fläche durch die Tür und helle Flecken am Boden (`beamCells`).
// Die reinen Teile (wo er fliegt, wie stark der Morgen ist) liegen in mitwachsen-inside-begleiter.ts.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Bettkammer, Mond-Knopf und Glitzi drinnen (#234 P10)“)

import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  Sprite,
  SpriteMaterial,
  type Material,
  type Object3D,
  PlaneGeometry,
  type Scene,
} from 'three';
import { SPECIES, type Look, type RegionId, type SpeciesId } from '../../data/games/mitwachsen';
import type { Part } from '../../lib/games/front';
import { YAW, modelGeometry } from './mitwachsen-3d';
import {
  BEAM_REACH,
  COMPANION,
  FOOT_POOL,
  beamCells,
  companionIn,
  morningOf,
  palTarget,
} from './mitwachsen-inside-begleiter';
import { quarterYaw, softDisc } from './mitwachsen-inside-body-3d';
import type { InsidePose, V3 } from './mitwachsen-inside-camera';
import { STEP, type LookGrid } from './mitwachsen-inside-look';
import type { InsideWay } from './mitwachsen-pack-types';
import type { State } from './mitwachsen-state';
import type { World } from './mitwachsen-world';
import { sleeperBoxes } from './mitwachsen-yard-look';

/** Schein um den Begleiter: im Flug, schlafend; ein Bild seines Flügelschlags dauert so lange (ms) */
const PAL_GLOW = { fly: 1.7, rest: 1.1 } as const;
const FLAP_MS = 130;
/** Sonnenstrahl am Morgen: so hoch an der Tür, so hell höchstens (Strahl, Flecken am Boden) */
const BEAM = { top: 2.1, shaft: 0.5, pool: 0.9 } as const;

/** Weicher Strahl: oben an der Tür hell, zum Boden hin schwächer, an den Seiten weich (Textur von oben nach unten) */
function beamTexture(color: string): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 64;
  const g = c.getContext('2d')!;
  const [r, gr, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const down = g.createLinearGradient(0, 0, 0, 64);
  down.addColorStop(0, `rgba(${r},${gr},${b},0.9)`);
  down.addColorStop(1, `rgba(${r},${gr},${b},0.12)`);
  g.fillStyle = down;
  g.fillRect(0, 0, 32, 64);
  g.globalCompositeOperation = 'destination-in';
  const side = g.createLinearGradient(0, 0, 32, 0);
  side.addColorStop(0, 'rgba(0,0,0,0)');
  side.addColorStop(0.25, 'rgba(0,0,0,1)');
  side.addColorStop(0.75, 'rgba(0,0,0,1)');
  side.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = side;
  g.fillRect(0, 0, 32, 64);
  return new CanvasTexture(c);
}

/**
 * Der Strahl als eine schräge Fläche: oben an der Tür drinnen in voller Breite der Tür, `BEAM_REACH` Felder weiter innen
 * auf dem Boden, etwas breiter
 */
function shaftGeometry(way: Pick<InsideWay, 'inner' | 'inward'>, floor: number): BufferGeometry {
  const [dx, dy] = STEP[way.inward];
  const [px, py] = [-dy, dx];
  const along = way.inner.map(([x, y]) => (x + 0.5) * px + (y + 0.5) * py);
  const [a, b] = [Math.min(...along) - 0.5, Math.max(...along) + 0.5];
  const [x0, y0] = way.inner[0]!;
  const edge = (x0 + 0.5 - dx * 0.5) * dx + (y0 + 0.5 - dy * 0.5) * dy; // Lage der Tür in Richtung hinein
  const at = (u: number, v: number, z: number) => [u * px + v * dx, z, u * py + v * dy];
  const wide = 0.15;
  const pos = [
    ...at(a, edge, floor + BEAM.top),
    ...at(b, edge, floor + BEAM.top),
    ...at(a - wide, edge + BEAM_REACH, floor + 0.02),
    ...at(b + wide, edge + BEAM_REACH, floor + 0.02),
  ];
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
  geo.setIndex([0, 2, 1, 1, 2, 3]);
  return geo;
}

/** Der Sonnenstrahl einer gebauten Welt: Strahl und Flecken am Boden (nur am Morgen zu sehen) */
export type Beam = { shaft: Mesh; mat: MeshBasicMaterial; pool: MeshBasicMaterial };

/**
 * Den Sonnenstrahl bauen (je Welt einmal): `door` das Material des Tageslichts an der Tür (die Flecken sind seine
 * Kopie), `flat` eine flache Platte, `add` legt ein Teil in die Szene der Welt
 */
export function buildBeam(
  grid: Pick<LookGrid, 'cell'>,
  way: Pick<InsideWay, 'inner' | 'inward'>,
  sky: string,
  door: MeshBasicMaterial,
  flat: PlaneGeometry,
  add: <T extends Object3D>(m: T) => T,
): Beam {
  const floor = grid.cell(...way.inner[0]!).h;
  const mat = new MeshBasicMaterial({
    map: beamTexture(sky),
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
  const shaft = add(new Mesh(shaftGeometry(way, floor), mat));
  const pool = door.clone();
  for (const c of beamCells(grid, way)) {
    const m = new Mesh(flat, pool);
    m.scale.setScalar(1.6 * c.k + 0.4);
    m.rotation.x = -Math.PI / 2;
    m.position.set(c.x + 0.5, grid.cell(c.x, c.y).h + 0.02, c.y + 0.5);
    add(m);
  }
  return { shaft, mat, pool };
}

/** Der Strahl in diesem Bild: so stark wie der Morgen (`morningOf`), von oben schwächer (`top`) */
export function shineBeam(beam: Beam, state: Pick<State, 'sleeping' | 'tick' | 'wokeAt'>, top: number) {
  const morning = morningOf(state);
  beam.shaft.visible = morning > 0;
  beam.mat.opacity = morning * BEAM.shaft;
  beam.pool.opacity = morning * BEAM.pool * top;
}

/** Der Begleiter: Art, Bilder des Flügelschlags, sein Bild in Ruhe, Mesh, Schein, wo er gerade ist */
type Pal = {
  species: SpeciesId;
  flaps: BufferGeometry[];
  rest: BufferGeometry;
  mesh: Mesh;
  glow: Sprite;
  at: V3 | null;
};

/** Begleiter und Schläfer in einer Szene drinnen (mit ihrem Material für Körper) */
export class Companion3D {
  private pal: Pal | null = null;
  private sleeper: { mesh: Mesh; key: string; look: Look } | null = null;
  private glowMat: SpriteMaterial | null = null;

  constructor(
    private readonly scene: Scene,
    private readonly body: Material,
  ) {}

  /** Die schlafende Figur im Bett (wie in jedem Bett: `sleeperBoxes`), einmal je Bett und Aussehen; `at` null: wach */
  sleeperAt(at: { x: number; y: number; z: number } | null, look: Look) {
    const key = at ? `${at.x},${at.y},${at.z}` : '';
    if (this.sleeper?.key === key && this.sleeper.look === look) return;
    if (this.sleeper) {
      this.scene.remove(this.sleeper.mesh);
      this.sleeper.mesh.geometry.dispose();
    }
    this.sleeper = null;
    if (!at) return;
    const parts = sleeperBoxes(at.x, at.y, at.z, look).map((q): Part => [
      q[0],
      q[1],
      q[2],
      q[3],
      q[4],
      q[5],
      q[6],
      q[7],
      undefined,
      q[9],
      q[10],
    ]);
    const mesh = new Mesh(modelGeometry(parts).geo, this.body);
    this.scene.add(mesh);
    this.sleeper = { mesh, key, look };
  }

  /** Der Begleiter einer Art: einmal gebaut, sobald sein Paket das Modell gebracht hat; sonst null */
  private palOf(species: SpeciesId): Pal | null {
    if (this.pal?.species === species) return this.pal;
    const sp = SPECIES[species];
    const still = sp.solo ?? sp.parts;
    if (!still.length) return null;
    if (this.pal) this.scene.remove(this.pal.mesh, this.pal.glow);
    const flaps = (sp.flaps?.length ? sp.flaps : [still]).map((p) => modelGeometry(p).geo);
    this.glowMat ??= new SpriteMaterial({
      map: softDisc(),
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const mesh = new Mesh(flaps[0], this.body);
    const pal: Pal = { species, flaps, rest: modelGeometry(still).geo, mesh, glow: new Sprite(this.glowMat), at: null };
    this.scene.add(pal.mesh, pal.glow);
    return (this.pal = pal);
  }

  /**
   * Der Begleiter in diesem Bild (Glitzi als Licht und Wegweiser); ohne Begleiter in der Gegend `realm` nichts. Liefert,
   * wo das Licht um die Figur steht (null: wie ohne ihn, etwas vor ihr)
   */
  frame(
    grid: Pick<LookGrid, 'cell'>,
    state: State,
    world: World,
    realm: RegionId,
    pose: InsidePose,
    sc: { now: number; reduced: boolean },
    dt: number,
    fresh: boolean,
    kind: 'schulter' | 'oben',
  ): V3 | null {
    const c = companionIn(state, world, realm);
    const pal = c && this.palOf(c.species);
    if (!c || !pal) {
      if (this.pal) this.pal.mesh.visible = this.pal.glow.visible = false;
      return null;
    }
    const rest = state.sleeping || c.nap;
    const to = palTarget(grid.cell, c, state.sleeping, pose, kind, sc.now, sc.reduced);
    const k = fresh || rest || !pal.at ? 1 : 1 - Math.exp(-dt / 0.22);
    const g = (pal.at ??= [...to]);
    for (const i of [0, 1, 2] as const) g[i] += (to[i] - g[i]) * k;
    pal.mesh.visible = true; // auch wenn er führt: dieselbe Größe und Höhe, der Körper seines Pakets fällt drinnen weg
    pal.mesh.position.set(...g);
    // vor der Figur mit ihrem Blick; führt er, von oben und im Schlaf, wie die Regeln ihn drehen (zum Ziel, zum Bett)
    pal.mesh.rotation.y = rest || c.lead || kind === 'oben' ? YAW[c.dir] : quarterYaw(pose.quarter);
    const beat = sc.reduced ? 0 : Math.floor(sc.now / FLAP_MS) % pal.flaps.length;
    pal.mesh.geometry = rest ? pal.rest : pal.flaps[beat]!;
    pal.mesh.scale.setScalar(rest ? 1 : COMPANION.scale);
    pal.glow.visible = true;
    pal.glow.position.set(g[0], g[1] + (rest ? 0.45 : 0.3), g[2]);
    pal.glow.scale.setScalar(rest ? PAL_GLOW.rest : PAL_GLOW.fly);
    return rest ? null : [g[0], g[1] + 0.2, g[2]];
  }
}

/**
 * #336 R1: der weiche Lichtkreis unter der Figur (`FOOT_POOL`), in der Farbe des Lichts um sie (`color`, sonst warm); quer
 * bis an beide Wände des Gangs, damit ein Gang neben ihr so hell ist wie einer voraus. Die Szene setzt ihn je Bild unter
 * die Figur
 */
export function footPool(color?: string): Mesh {
  const mat = new MeshBasicMaterial({
    map: softDisc(),
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    opacity: FOOT_POOL.opacity,
  });
  if (color) mat.color.set(color);
  const pool = new Mesh(new PlaneGeometry(1, 1), mat);
  pool.scale.setScalar(FOOT_POOL.r * 2);
  pool.rotation.x = -Math.PI / 2;
  return pool;
}
