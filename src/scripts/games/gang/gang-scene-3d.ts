// Test-Gang der Pyramide (#234 P0) – die 3D-Szene: eine eigene Szene ohne Himmel, eigene Kamera, eigene Wände, aber
// dieselbe 3D-Bibliothek und derselbe Zeichner wie draußen (`modelGeometry`, feine Muster `composeShader`/`skinTexture`).
// So sehen Jonas, Glitzi und das dösende Wesen drinnen genauso aus wie draußen; eine zweite Engine gibt es nicht.
// Licht wie in der Höhle: dunkler, warmer Dunst, ein Lichtkreis um Glitzi (die Laterne), Lichtflecken unter den
// Laternen an der Wand. Keine Schatten (drinnen aus), Pixeldichte 1 oder 1,5 zum Vergleich.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Test-Gang der Pyramide“)

import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  Sprite,
  SpriteMaterial,
  WebGLRenderer,
  type BufferGeometry,
} from 'three';
import type { Part } from '../../../lib/games/front';
import { LOOK, SPECIES, figureParts } from '../../../data/games/mitwachsen';
import { FIGURE_LEGS } from '../../../data/games/mitwachsen-fine';
import { modelGeometry } from '../mitwachsen-3d';
import { composeShader, skinTexture } from '../mitwachsen-fine-3d';
import { cellAt, floorAt, STEP, CLOCK, type GangPlan } from './gang-plan';
import { bandParts, ceilingParts, floorParts, GANG_COLORS, lanternParts, poolOf, wallParts } from './gang-look';
import { forward, type GangView } from './gang-camera';
import type { GangSettings } from './gang-meter';
import type { GangPose } from './gang-walk';

/** Glitzi: Bilder des Modells (aus dem Paket der Wolkenwelt nachgeladen; mit einem Bild stehen die Flügel still) */
export type GlitziFrames = readonly (readonly Part[])[];

const DARK = new Color(GANG_COLORS.dark);
/** Dunst drinnen (nah, fern) und von oben */
const FOG_IN = [2.5, 12] as const;
const FOG_ABOVE = [9, 24] as const;
/** Glitzi: Größe, Abstand vor der Figur, Höhe, Licht */
const GLITZI = { scale: 0.34, ahead: 1.4, up: 1.42, light: 2.2, reach: 7.5 } as const;
/** Kamera so nah an der Figur (Felder), dass sie halb durchsichtig wird, damit der Gang zu sehen bleibt */
const CLOSE = { from: 0.55, to: 1.3, min: 0.35 } as const;
/** Hüfte der Figur (Drehpunkt der Beine) und wie weit sie beim Gehen schwingen */
const HIP = 0.34;
const SWING = 0.45;

const quarterYaw = (q: number) => Math.PI / 2 - (q * Math.PI) / 2;

/** Weicher, warmer Kreis (Lichtfleck, Schein der Laterne) als Textur */
function softDisc(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,214,140,0.55)');
  r.addColorStop(0.5, 'rgba(255,190,110,0.22)');
  r.addColorStop(1, 'rgba(255,170,90,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

/** Ein kleines „z“ für das dösende Wesen, weich und hell, ohne Schrift */
function zTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  g.strokeStyle = '#fff6df';
  g.lineWidth = 4;
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  g.moveTo(8, 9);
  g.lineTo(24, 9);
  g.lineTo(8, 23);
  g.lineTo(24, 23);
  g.stroke();
  return new CanvasTexture(c);
}

export class GangScene {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(62, 1, 0.08, 40);
  private hemi = new HemisphereLight('#ffe7c2', '#4a3826', 1.25);
  private lamp = new PointLight('#ffcf8a', GLITZI.light, GLITZI.reach, 1.1);
  private entity = new MeshLambertMaterial({ vertexColors: true });
  private body = new MeshLambertMaterial({ vertexColors: true }); // die Figur: wird durchsichtig, wenn die Kamera nah ist
  private fineMat = new MeshLambertMaterial({ vertexColors: true });
  private plainMat = new MeshLambertMaterial({ vertexColors: true });
  private glow = new MeshBasicMaterial({ vertexColors: true });
  private sets = new Map<string, Mesh>();
  private figure = new Group();
  private legs: Mesh[] = [];
  private glitzi: Mesh | null = null;
  private glitziGeo: BufferGeometry[] = [];
  private glitziAt: [number, number, number] | null = null;
  private zs: Sprite[] = [];
  private being = new Group();

  constructor(
    canvas: HTMLCanvasElement,
    private readonly plan: GangPlan,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false });
    this.renderer.shadowMap.enabled = false; // drinnen ohne Schatten
    const skins = skinTexture();
    for (const m of [this.entity, this.body, this.fineMat]) composeShader(m, {}, skins, { fine: true });
    this.scene.background = DARK.clone();
    this.scene.fog = new Fog(DARK.clone(), ...FOG_IN);
    this.scene.add(this.hemi, this.lamp, this.figure, this.being);
    this.buildFigure();
    this.buildBeing();
    this.buildLanterns();
  }

  /** Teile als Mesh mit Material */
  private mesh(parts: readonly Part[], material: MeshLambertMaterial | MeshBasicMaterial, scale = 1): Mesh {
    return new Mesh(modelGeometry(parts, scale).geo, material);
  }

  /** Wände, Boden und Decke je Einstellung (fein oder einfach), erst gebaut, wenn sie gebraucht werden */
  private layer(name: 'walls' | 'floor' | 'ceiling', fine: boolean): Mesh {
    const key = `${name}:${fine ? 'fine' : 'plain'}`;
    let m = this.sets.get(key);
    if (!m) {
      const parts =
        name === 'walls'
          ? [...wallParts(this.plan, fine), ...bandParts(this.plan)]
          : name === 'floor'
            ? floorParts(this.plan, fine)
            : ceilingParts(this.plan, fine);
      m = this.mesh(parts, fine ? this.fineMat : this.plainMat);
      this.sets.set(key, m);
      this.scene.add(m);
    }
    return m;
  }

  /** Die Figur wie draußen, die Beine einzeln, damit sie beim Gehen schwingen */
  private buildFigure() {
    const parts = figureParts(LOOK);
    const legs = parts.slice(0, FIGURE_LEGS);
    const body = this.mesh(parts.slice(FIGURE_LEGS), this.body);
    this.figure.add(body);
    for (const left of [true, false]) {
      const side = legs
        .filter((p) => p[1] < -0.1 === left)
        .map((p): Part => [p[0], p[1], p[2] - HIP, ...p.slice(3)] as unknown as Part);
      const leg = this.mesh(side, this.body);
      leg.position.y = HIP;
      this.legs.push(leg);
      this.figure.add(leg);
    }
  }

  /** Das dösende Wesen in der Kammer (Platzhalter: ein Schaf), darüber drei kleine „z“ */
  private buildBeing() {
    const sp = SPECIES.schaf;
    const m = this.mesh(sp.parts, this.entity, sp.scale);
    m.scale.setScalar(sp.scale);
    this.being.add(m);
    const { x, y, dir } = this.plan.being;
    this.being.position.set(x + 0.5, cellAt(this.plan, x, y).h, y + 0.5);
    this.being.rotation.y = quarterYaw(CLOCK.indexOf(dir));
    const mat = new SpriteMaterial({ map: zTexture(), transparent: true, depthWrite: false, fog: true });
    for (let i = 0; i < 3; i++) {
      const s = new Sprite(mat.clone());
      s.scale.setScalar(0.18 + i * 0.05);
      this.zs.push(s);
      this.scene.add(s);
    }
  }

  /** Laternen an der Wand: Halter, Leuchtkörper und ein warmer Fleck auf dem Boden davor */
  private buildLanterns() {
    const disc = softDisc();
    const pool = new MeshBasicMaterial({
      map: disc,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      fog: true,
    });
    const bracket: Part[] = [];
    const lamp: Part[] = [];
    const shine = new SpriteMaterial({ map: disc, transparent: true, depthWrite: false, blending: AdditiveBlending });
    for (const l of this.plan.lanterns) {
      const p = lanternParts(this.plan, l);
      bracket.push(...p.bracket);
      lamp.push(...p.lamp);
      const [x, y, z, w, d, h] = p.lamp[0]!;
      const glow = new Sprite(shine);
      glow.position.set(x + w / 2, z + h / 2, y + d / 2);
      glow.scale.setScalar(1.1);
      this.scene.add(glow);
      const at = poolOf(this.plan, l);
      const m = new Mesh(new PlaneGeometry(at.r * 2, at.r * 2), pool);
      m.rotation.x = -Math.PI / 2;
      m.position.set(at.x, at.z, at.y);
      this.scene.add(m);
    }
    this.scene.add(this.mesh(bracket, this.plainMat), this.mesh(lamp, this.glow));
  }

  /** Glitzi einsetzen, sobald das Modell da ist (mehrere Bilder wechseln sich ab, eines steht still) */
  useGlitzi(frames: GlitziFrames) {
    this.glitziGeo = frames.map((f) => modelGeometry(f, GLITZI.scale).geo);
    if (!this.glitziGeo[0]) return;
    this.glitzi = new Mesh(this.glitziGeo[0], this.entity);
    this.glitzi.scale.setScalar(GLITZI.scale);
    this.scene.add(this.glitzi);
  }

  resize(w: number, h: number, dpr: number) {
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  /** Ein Bild: Figur, Glitzi, Wesen und Kamera setzen, zeichnen */
  render(pose: GangPose, view: GangView, s: GangSettings, now: number, dt: number, still: boolean) {
    for (const fine of [true, false]) {
      this.layer('walls', fine).visible = fine === s.fine;
      this.layer('floor', fine).visible = fine === s.fine;
      this.layer('ceiling', fine).visible = fine === s.fine && s.ceiling && s.view !== 'oben';
    }
    const fog = this.scene.fog as Fog;
    [fog.near, fog.far] = s.view === 'oben' ? FOG_ABOVE : FOG_IN;
    this.figure.visible = s.view !== 'ich';
    const near = Math.hypot(view.eye[0] - pose.x - 0.5, view.eye[2] - pose.y - 0.5);
    const see = Math.max(CLOSE.min, Math.min(1, (near - CLOSE.from) / (CLOSE.to - CLOSE.from)));
    if (this.body.transparent !== see < 1) [this.body.transparent, this.body.needsUpdate] = [see < 1, true];
    this.body.opacity = see;
    this.figure.position.set(pose.x + 0.5, pose.z, pose.y + 0.5);
    this.figure.rotation.y = quarterYaw(pose.facing);
    const swing = pose.moving && !still ? Math.sin(now / 75) * SWING : 0;
    this.legs.forEach((l, i) => (l.rotation.z = i ? -swing : swing));
    this.placeGlitzi(pose, s, now, dt, still);
    this.placeZs(now, still);
    this.camera.fov = view.fov;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(...view.eye);
    this.camera.lookAt(...view.look);
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Glitzi fliegt ein Stück voraus und leuchtet (das Licht der Laterne kommt von ihm); vor einer Wand schwebt er über
   * der Figur. Sanft hinterher, mit ruhigem Auf und Ab (bei reduzierter Bewegung nicht)
   */
  private placeGlitzi(pose: GangPose, s: GangSettings, now: number, dt: number, still: boolean) {
    const [fx, fz] = forward(s.view === 'oben' ? pose.facing : pose.quarter);
    const ahead = s.view === 'ich' ? GLITZI.ahead + 0.6 : GLITZI.ahead;
    const d = CLOCK[((Math.round(pose.facing) % 4) + 4) % 4]!;
    const open = !cellAt(this.plan, Math.round(pose.x) + STEP[d][0], Math.round(pose.y) + STEP[d][1]).wall;
    const reach = open ? ahead : 0.35;
    const [tx, tz] = [pose.x + 0.5 + fx * reach, pose.y + 0.5 + fz * reach];
    const ty = floorAt(this.plan, tx - 0.5, tz - 0.5) + GLITZI.up + (still ? 0 : Math.sin(now / 900) * 0.06);
    const k = this.glitziAt ? 1 - Math.exp(-dt / 0.25) : 1;
    const g = (this.glitziAt ??= [tx, ty, tz]);
    [g[0], g[1], g[2]] = [g[0] + (tx - g[0]) * k, g[1] + (ty - g[1]) * k, g[2] + (tz - g[2]) * k];
    this.lamp.position.set(g[0], g[1] + 0.1, g[2]);
    if (!this.glitzi) return;
    this.glitzi.position.set(...g);
    this.glitzi.rotation.y = quarterYaw(pose.facing);
    const n = this.glitziGeo.length;
    this.glitzi.geometry = this.glitziGeo[still ? 0 : Math.floor(now / 140) % n] ?? this.glitzi.geometry;
  }

  /** Drei „z“ steigen langsam über dem dösenden Wesen auf und vergehen; bei reduzierter Bewegung stehen sie still */
  private placeZs(now: number, still: boolean) {
    const b = this.being.position;
    this.zs.forEach((z, i) => {
      const t = still ? i / 3 : (now / 2600 + i / 3) % 1;
      z.position.set(b.x + 0.15 + t * 0.35, b.y + 0.95 + t * 0.7, b.z - 0.1);
      z.material.opacity = still ? 0.8 : Math.sin(t * Math.PI) * 0.9;
    });
  }

  dispose() {
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
