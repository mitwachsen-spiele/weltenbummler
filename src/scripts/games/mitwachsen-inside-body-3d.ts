// Körper drinnen – kleine Three.js-Bausteine, die der Test-Gang (P0, gang/gang-scene-3d.ts) und die Ansicht drinnen
// (#234 P6, mitwachsen-inside-3d.ts) teilen, statt sie doppelt zu halten: die Figur wie draußen mit einzeln schwingenden
// Beinen, die Drehung der Modelle zum Blick und ein weicher, warmer Lichtkreis als Textur; seit #255 X1e große Teile-Mengen
// als Gruppe aus Stücken (`chunkMesh`, nur die Ansicht drinnen), seit #255 X3c durchscheinende Wesen (`seeThrough`).
// Neutral, ohne Ort; nur diese
// beiden importieren es (Architektur-Regel `inside-body-is-for-inside-views`), so lädt es nur mit ihnen nach.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Pyramiden-Ansicht (#234 P6)“)

import { CanvasTexture, Group, Mesh, MeshLambertMaterial, type Material } from 'three';
import type { Part } from '../../lib/games/front';
import { figureParts, type Look } from '../../data/games/mitwachsen';
import { FIGURE_LEGS } from '../../data/games/mitwachsen-fine';
import { modelGeometry } from './mitwachsen-3d';
import { SHEER, VEIL } from './mitwachsen-ride-view';

/**
 * Materialien durchscheinender Wesen drinnen (`RideBody.sheer`, als Schleier `veil`): Deckkraft wie in 2D und draußen
 * (#255 X3c Review: die Fische unter dem Eis, der Silberfisch hinter dem beschlagenen Glas)
 */
export function seeThrough(): { sheer: MeshLambertMaterial; veil: MeshLambertMaterial } {
  const see = (opacity: number) =>
    new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false });
  return { sheer: see(SHEER), veil: see(VEIL) };
}

/** Hüfte der Figur (Drehpunkt der Beine) und wie weit sie beim Gehen schwingen */
const HIP = 0.34;
const SWING = 0.45;

/** Drehung der Modelle zum Blick (Viertel, 0 = Norden): wie `YAW` der 3D-Ansicht */
export const quarterYaw = (q: number) => Math.PI / 2 - (q * Math.PI) / 2;

/** Weicher, warmer Kreis (Lichtfleck, Schein der Laterne) als Textur */
export function softDisc(): CanvasTexture {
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

/**
 * Die Figur wie draußen, die Beine einzeln (um die Hüfte drehbar), damit sie beim Gehen schwingen; dazu, was sie in der
 * Hand trägt (`held`), wie draußen (`carried`); was davon selbst leuchtet (`light`, #234 P11: die Sonnenkugel), mit
 * eigenem Material ohne Schatten
 */
export function figureModel(
  look: Look,
  material: Material,
  held: readonly Part[] = [],
  light?: { parts: readonly Part[]; material: Material },
): { group: Group; legs: Mesh[] } {
  const parts = figureParts(look);
  const group = new Group();
  group.add(new Mesh(modelGeometry([...parts.slice(FIGURE_LEGS), ...held]).geo, material));
  if (light?.parts.length) group.add(new Mesh(modelGeometry(light.parts).geo, light.material));
  const legs: Mesh[] = [];
  for (const left of [true, false]) {
    const side = parts
      .slice(0, FIGURE_LEGS)
      .filter((p) => p[1] < -0.1 === left)
      .map((p): Part => [p[0], p[1], p[2] - HIP, ...p.slice(3)] as unknown as Part);
    const leg = new Mesh(modelGeometry(side).geo, material);
    leg.position.y = HIP;
    legs.push(leg);
    group.add(leg);
  }
  return { group, legs };
}

/** Beine im Schritt schwingen lassen (still: stehen) */
export function swingLegs(legs: readonly Mesh[], moving: boolean, now: number) {
  const swing = moving ? Math.sin(now / 75) * SWING : 0;
  legs.forEach((l, i) => (l.rotation.z = i ? -swing : swing));
}

/** So viele Felder breit und tief ist ein Stück, in das die großen Teile-Mengen drinnen zerfallen (#255 X1e) */
export const CHUNK = 16;

/**
 * Teile nach Stücken von `size` × `size` Feldern (nach der Ecke des Teils; #255 X1e, zweite Messung des Gartens): Die
 * Ansicht über der Schulter baut je Stück ein eigenes Mesh, so lässt Three.js weg, was nicht im Bild ist (vorher waren alle
 * Wände aller Zonen ein Mesh und wurden immer gezeichnet). Jedes Teil liegt in genau einem Stück, die Reihe bleibt
 */
export function chunkParts(parts: readonly Part[], size: number = CHUNK): Part[][] {
  const by = new Map<string, Part[]>();
  for (const p of parts) {
    const key = `${Math.floor(p[0] / size)},${Math.floor(p[1] / size)}`;
    const list = by.get(key);
    if (list) list.push(p);
    else by.set(key, [p]);
  }
  return [...by.values()];
}

/**
 * Teile als Gruppe, ein Mesh je Stück von `size` × `size` Feldern (`chunkParts`, #255 X1e): Three.js zeichnet nur die
 * Stücke im Bild. Sichtbar schalten (feine oder einfache Wände) und Wegräumen gehen über die Gruppe. Ohne Teile eine
 * leere Gruppe (#255 X5b: Die Wolkenwege haben kein Mauerwerk dahinter; `Group.add()` ohne Kind warnt in der Konsole)
 */
export function chunkMesh(parts: readonly Part[], material: Material, size: number = CHUNK): Group {
  const meshes = chunkParts(parts, size).map((c) => new Mesh(modelGeometry(c).geo, material));
  return meshes.length ? new Group().add(...meshes) : new Group();
}
