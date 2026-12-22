// Tageslicht der 3D-Ansicht als Zahlen (#217 Aufgabe 2b, Nachbesserung „heller und runder“) – rein, generisch, läuft im
// Browser. Die 3D-Ansicht stellt Sonne und Himmelslicht danach ein (mitwachsen-3d.ts); Tests rechnen damit nach, wie hell
// eine Farbe auf einer Fläche in 3D gezeichnet wird (`litColor`), etwa für den Kontrast am Rand einer Welt.

/**
 * Licht am Tag ohne Stimmung und Wolken: Sonne von links oben vorn (vom Ziel aus x, Höhe, z nach vorn; dreht mit der
 * Kamera), ihre Farbe (bei Tag weiß, die Stimmung eines Tors tönt sie) und Stärke, Himmelslicht von oben und vom Boden
 * und seine Stärke
 */
export const DAY_LIGHT = {
  sun: [-9, 22, 7],
  sunColor: '#ffffff',
  sunPower: 2.4,
  sky: '#cfe9ff',
  ground: '#5e7f3c',
  hemiPower: 1.35,
} as const;

/** Richtung einer Fläche (x, Höhe, z nach vorn), Länge 1 */
export type Normal = readonly [number, number, number];

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toSrgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const linearOf = (hex: string) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));

/**
 * So zeichnet 3D die Farbe `hex` auf einer Fläche mit der Richtung `n` (Lambert wie `MeshLambertMaterial`: Sonne nach
 * dem Winkel, Himmelslicht zwischen Boden und Himmel nach der Neigung, beides durch π; linear gerechnet, sRGB zurück),
 * mit dem Faktor `shade` der Ecken (`vertexShade`); ohne Nebel, Schatten und Abenddämmerung
 */
export function litColor(hex: string, n: Normal, shade = 1, light = DAY_LIGHT): string {
  const l = Math.hypot(...light.sun);
  const sunDot = Math.max(0, (n[0] * light.sun[0] + n[1] * light.sun[1] + n[2] * light.sun[2]) / l);
  const up = 0.5 * n[1] + 0.5;
  const [sun, sky, ground] = [linearOf(light.sunColor), linearOf(light.sky), linearOf(light.ground)];
  return `#${linearOf(hex)
    .map((a, i) => {
      const hemi = (ground[i]! * (1 - up) + sky[i]! * up) * light.hemiPower;
      const v = (a * shade * (sun[i]! * light.sunPower * sunDot + hemi)) / Math.PI;
      return Math.round(Math.max(0, Math.min(1, toSrgb(v))) * 255);
    })
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}
