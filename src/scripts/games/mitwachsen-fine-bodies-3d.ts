// Weicher Fleck unter den Körpern in der 3D-Ansicht (Entwurf „Feine Grafik“): Figur, Tiere und Fahrzeuge stehen auf
// einem runden, weichen Schatten, der beim Hüpfen kleiner und blasser wird (bei reduzierter Bewegung in Stufen) und
// dabei ein wenig dorthin rückt, wohin die Sonne ihn wirft. Ein Netz für alle, je Bild neu befüllt, ohne Schattenwurf;
// statische Dinge bekommen keinen (die Sonne wirft ihre Schatten). Dinge hoch in der Luft (`RideBody.aloft`: Ballon,
// Gondel, Glitzi im Flug) werfen statt des echten einen gemalten Schatten, in Sonnenrichtung versetzt auf den Boden,
// kleiner und weicher, je höher sie sind (#210 J2, `airSpot`); ein zweites Netz mit weicherem Verlauf. Dazu die Lage der
// Leuchten an Modellen (Laterne in der Hand) je Bild. Gehört zur 3D-Ansicht (Three.js).
// Spezifikation: docs/specs/mitwachsen.md (Feinheit)

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  RGBAFormat,
  UnsignedByteType,
} from 'three';
import type { HaloAt } from '../../lib/games/front';
import {
  AIR_FROM,
  AIR_MIN,
  AIR_SOLO,
  airFade,
  airTone,
  airFall,
  airRadius,
  castSpot,
  contactAlpha,
  contactFall,
  contactRadius,
} from '../../lib/games/shade';

/**
 * Farbe des Flecks (wie im Entwurf und in 2D: #1d2838), linear für die Farben je Ecke: Three.js rechnet Farben je Ecke
 * linear und gibt sRGB aus. Roh eingetragen kam ein helles Blaugrau heraus (#5e6e80), das dunklen Boden (Basalt)
 * aufhellte und auf Gras kaum dunkelte (#210 J2)
 */
const SHADE = (({ r, g, b }) => [r, g, b] as const)(new Color('#1d2838'));
/** Höchstens so viele Körper je Bild */
const MAX = 96;
/** So hoch über dem Boden liegt der Fleck (gegen Flimmern mit der Oberseite) */
export const CONTACT_LIFT = 0.012;

/** Ein Körper: Mitte (x rechts, y nach vorn), Boden `z`, Hüpfer `hop` (Ebenen), Halbbreite `foot` (Felder) */
export type Contact = { x: number; y: number; z: number; hop: number; foot: number };

/** Weicher runder Verlauf: Mitte voll, am Rand 0 (Deckkraft im Alphakanal, Farbe weiß; die Farbe kommt je Ecke) */
export function softDisc(n = 32, fall: (r: number) => number = contactFall): Uint8Array {
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.hypot((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5) * 2;
      data.set([255, 255, 255, Math.round(255 * fall(r))], (y * n + x) * 4);
    }
  return data;
}

/** Verlauf des gemalten Schattens eines Dings in der Luft: weicher als der Fleck, ohne Knick (`airFall`) */
export const airDisc = (n = 32): Uint8Array => softDisc(n, airFall);

/** Ein gemalter Schatten: Mitte (x, y), Höhe des Bodens `z`, Radius `r` (Felder), Deckkraft in der Mitte `a` */
export type Spot = { x: number; y: number; z: number; r: number; a: number };

/**
 * Flecken unter den Körpern als Schatten (`Spot`): beim Hüpfen kleiner und blasser, die Mitte um die Höhe des Sprungs in
 * Sonnenrichtung versetzt (`slope`, Versatz je Ebene aus `sunSlope`), wie die Sonne den Schatten wirft
 */
export const contactSpots = (list: readonly Contact[], reduced: boolean, slope: readonly [number, number] = [0, 0]) =>
  list.map((c): Spot => ({
    x: c.x + c.hop * slope[0],
    y: c.y + c.hop * slope[1],
    z: c.z,
    r: contactRadius(c.foot, c.hop, reduced),
    a: contactAlpha(c.hop, reduced),
  }));

/** Ein Ding in der Luft: Mitte (x, y), Fuß auf Höhe `z`, Mitte seiner Höhe `mid` über dem Fuß, halbe Breite `half` */
export type AirBody = { x: number; y: number; z: number; mid: number; half: number };

/** Gemalter Schatten eines Dings in der Luft; `solo`: hoch genug, dass sein echter Schatten aus ist (`AIR_SOLO`) */
export type AirSpot = Spot & { solo: boolean };

/**
 * Gemalter Schatten eines Dings in der Luft (#210 J2): dort, wohin die Sonne die Mitte seiner Höhe wirft (`castSpot` auf
 * den Boden samt Dingen und Ebene aus `groundAt` oder ins Laub darunter, `solidAt`), kleiner und blasser, je höher es über
 * dem Getroffenen ist (`airRadius`, `airAlpha`). Über dem, was senkrecht unter ihm liegt, blendet er von `AIR_FROM` bis
 * `AIR_SOLO` stufenlos ein (`airFade`); bis dahin wirft das Ding auch seinen echten Schatten (`solo` false), darüber nur
 * den gemalten. Null darunter, über dem Himmel und für kleine Dinge (`AIR_MIN`)
 */
export function airSpot(
  b: AirBody,
  slope: readonly [number, number],
  groundAt: (x: number, y: number) => number | null,
  solidAt?: (x: number, y: number, h: number) => boolean,
): AirSpot | null {
  if (b.half < AIR_MIN) return null;
  const under = castSpot(b, [0, 0], groundAt, solidAt);
  if (!under || under.lift <= AIR_FROM) return null;
  const at = castSpot({ x: b.x, y: b.y, z: b.z + b.mid }, slope, groundAt, solidAt);
  if (!at) return null;
  const lift = Math.max(0, b.z - at.z); // Höhe über dem, worauf der Schatten fällt: Größe und Blässe
  // eingeblendet nach der Höhe über dem, was senkrecht unter ihm liegt (dort liegt sein echter Schatten)
  const a = airFade(under.lift) * airTone(lift);
  return { x: at.x, y: at.y, z: at.z, r: airRadius(b.half, lift), a, solo: under.lift >= AIR_SOLO };
}

/**
 * Gemalter Schatten senkrecht unter einem Ding in der Luft, das den Boden darunter selbst kennt (`RideBody.shade`, #352
 * F6 Review: der Schirmchenflug): auf Höhe `ground`, groß und blass wie `airSpot` nach der Höhe darüber, ebenso
 * eingeblendet. Null für kleine Dinge
 */
export function shadeSpot(b: Omit<AirBody, 'mid'>, ground: number): AirSpot | null {
  if (b.half < AIR_MIN) return null;
  const lift = Math.max(0, b.z - ground);
  const a = airFade(lift) * airTone(lift);
  return { x: b.x, y: b.y, z: ground, r: airRadius(b.half, lift), a, solo: lift >= AIR_SOLO };
}

/** Ecken (x, Höhe, y) und Farben (RGBA) der Flecken unter Körpern (`contactSpots`) */
export const contactQuads = (list: readonly Contact[], reduced: boolean, slope?: readonly [number, number]) =>
  spotQuads(contactSpots(list, reduced, slope));

/** Ecken (x, Höhe, y) und Farben (RGBA) gemalter Schatten, je Schatten ein Viereck aus zwei Dreiecken */
export function spotQuads(list: readonly Spot[]) {
  const pos: number[] = [],
    rgba: number[] = [],
    uv: number[] = [];
  for (const { x, y, z, r, a } of list.slice(0, MAX)) {
    const h = z + CONTACT_LIFT;
    const corners = [
      [-1, 1, 0, 0],
      [1, 1, 1, 0],
      [1, -1, 1, 1],
      [-1, 1, 0, 0],
      [1, -1, 1, 1],
      [-1, -1, 0, 1],
    ] as const;
    for (const [dx, dy, u, v] of corners) {
      pos.push(x + dx * r, h, y + dy * r);
      rgba.push(...SHADE, a);
      uv.push(u, v);
    }
  }
  return { pos, rgba, uv };
}

/** Gemalte Schatten: ein Netz, je Bild neu befüllt; `disc` ist ihr Verlauf (Fleck unter Körpern oder Schatten in der Luft) */
export class Contacts {
  readonly mesh: Mesh;
  private readonly tex: DataTexture;
  private readonly geo = new BufferGeometry();
  // Puffer für höchstens `MAX` Körper, einmal angelegt und je Bild nur befüllt
  private readonly pos = new BufferAttribute(new Float32Array(MAX * 18), 3);
  private readonly rgba = new BufferAttribute(new Float32Array(MAX * 24), 4);
  private readonly uv = new BufferAttribute(new Float32Array(MAX * 12), 2);

  constructor(disc: (n: number) => Uint8Array = softDisc) {
    const n = 32;
    this.tex = new DataTexture(disc(n), n, n, RGBAFormat, UnsignedByteType);
    this.tex.magFilter = LinearFilter;
    this.tex.minFilter = LinearFilter;
    this.tex.needsUpdate = true;
    const material = new MeshBasicMaterial({
      map: this.tex,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.geo.setAttribute('position', this.pos);
    this.geo.setAttribute('color', this.rgba);
    this.geo.setAttribute('uv', this.uv);
    this.geo.setDrawRange(0, 0);
    this.mesh = new Mesh(this.geo, material);
    this.mesh.frustumCulled = false; // ändert sich je Bild; die Hülle nachzurechnen lohnt nicht
    this.mesh.renderOrder = 1; // nach dem Boden
  }

  /** Flecken unter Körpern, beim Hüpfen in Sonnenrichtung (`slope`) versetzt */
  update(list: readonly Contact[], reduced: boolean, slope?: readonly [number, number]) {
    this.fill(contactSpots(list, reduced, slope));
  }

  fill(list: readonly Spot[]) {
    const { pos, rgba, uv } = spotQuads(list);
    (this.pos.array as Float32Array).set(pos);
    (this.rgba.array as Float32Array).set(rgba);
    (this.uv.array as Float32Array).set(uv);
    for (const a of [this.pos, this.rgba, this.uv]) a.needsUpdate = true;
    this.geo.setDrawRange(0, pos.length / 3);
    this.mesh.visible = pos.length > 0;
  }

  dispose() {
    this.geo.dispose();
    this.tex.dispose();
    (this.mesh.material as MeshBasicMaterial).dispose();
  }
}

/**
 * Leuchten eines Modells in der Welt: `halos` liegen im Modell (x vorn, y rechts, z Höhe, Blick nach Osten), das
 * Modell steht an (x, y) auf Höhe z, gedreht um `yaw` (wie `mesh.rotation.y`) und um `scale` vergrößert
 */
export function placeHalos(
  halos: readonly HaloAt[],
  at: { x: number; y: number; z: number },
  yaw: number,
  scale: number,
  id: string,
): (HaloAt & { id: string })[] {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return halos.map((h, i) => ({
    id: `${id}#${i}`,
    // Drehung um die Hochachse (Three.js: x' = x cos + z sin, z' = −x sin + z cos; Modell-z ist Welt-y)
    x: at.x + (h.x * c + h.y * s) * scale,
    y: at.y + (-h.x * s + h.y * c) * scale,
    z: at.z + h.z * scale,
    size: h.size * scale,
    color: h.color,
  }));
}
