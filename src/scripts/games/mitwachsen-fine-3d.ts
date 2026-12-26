// Feine Dinge in der 3D-Ansicht (Entwurf „Feine Grafik“): Muster der Oberflächen als eine Textur (`skinTexture`) und
// ein Shader-Zusatz für alle Materialien der Welt (`composeShader`): Nebel, Durchblick vor der Figur, Wind und – für
// feine Dinge – Muster und helle Oberkante. Seitenverlauf und Leuchten-Lage schreibt `Geo.box` (mitwachsen-geo.ts).
// Gelände bleibt Block: Seine Flächen tragen keine Feinheit, der Zusatz lässt sie unberührt. Gehört zur 3D-Ansicht und
// wird nur mit ihr nachgeladen (Three.js).
// Spezifikation: docs/specs/mitwachsen.md (Feinheit)

import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
  type IUniform,
  type MeshBasicMaterial,
  type MeshLambertMaterial,
} from 'three';
import { SKINS, SKIN_UPRIGHT, skinPixels } from '../../lib/games/skins';
import { SEE, SEE_MORE } from './mitwachsen-crowns';

/** Pixel einer Kachel im Atlas */
export const SKIN_PX = 64;
/** Rand um jede Kachel (mit dem Muster weitergeführt), damit beim Verkleinern (Mipmaps) keine Nachbarkachel blutet */
export const SKIN_GUTTER = 8;
const CELL = SKIN_PX + 2 * SKIN_GUTTER;
const COLS = 4;
const ROWS = Math.ceil(SKINS.length / COLS);

/**
 * Alle Muster als RGBA in einem Atlas mit Rand: Kachel `i` (Stelle in `SKINS`) liegt in Spalte i % 4, Zeile i / 4
 * (Zeile 0 zuerst), jede `SKIN_GUTTER` Pixel weit über ihren Rand hinaus gekachelt. Muster mit einem Oben
 * (`SKIN_UPRIGHT`, das Band mit Bildzeichen, #234 P7) liegen auf dem Kopf: Die Flächen der Quader zählen in 3D von unten
 * nach oben, in 2D von oben nach unten; so stehen die Zeichen in beiden Ansichten aufrecht
 */
export function skinAtlasPixels(): { data: Uint8Array; width: number; height: number } {
  const width = COLS * CELL,
    height = ROWS * CELL;
  const data = new Uint8Array(width * height * 4);
  SKINS.forEach((skin, i) => {
    const tile = skinPixels(skin, SKIN_PX);
    const flip = SKIN_UPRIGHT.has(skin);
    const ox = (i % COLS) * CELL,
      oy = Math.floor(i / COLS) * CELL;
    for (let y = 0; y < CELL; y++)
      for (let x = 0; x < CELL; x++) {
        const sx = (x - SKIN_GUTTER + SKIN_PX) % SKIN_PX,
          row = (y - SKIN_GUTTER + SKIN_PX) % SKIN_PX,
          sy = flip ? SKIN_PX - 1 - row : row;
        const from = (sy * SKIN_PX + sx) * 4,
          to = ((oy + y) * width + ox + x) * 4;
        data.set(tile.subarray(from, from + 4), to);
      }
  });
  return { data, width, height };
}

/** Die Muster als Textur: weich gefiltert, mit Mipmaps (in der Ferne kein Flimmern), Farben in sRGB wie in 2D */
export function skinTexture(): DataTexture {
  const { data, width, height } = skinAtlasPixels();
  const tex = new DataTexture(data, width, height, RGBAFormat, UnsignedByteType);
  tex.magFilter = LinearFilter;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Was ein Material zusammensetzt: Nebel-Maske, Durchblick vor der Figur (Laub), Wind (Grasbüschel), feine Dinge */
export type Compose = { fog?: boolean; see?: boolean; sway?: boolean; fine?: boolean; shimmer?: boolean };

/** Schlüssel des Shader-Programms: jede Zusammensetzung ihr eigenes, sonst teilten sich zwei Materialien ein falsches */
export const shaderKey = (c: Compose): string =>
  ['mw', c.fog && 'fog', c.see && 'see', c.sway && 'sway', c.fine && 'fine', c.shimmer && 'shimmer']
    .filter(Boolean)
    .join('-');

const f = (v: number) => v.toFixed(1);

/** Muster und Kante im Fragment-Shader, nach den Vertex-Farben (die Farbe des Teils), vor dem Licht */
const FINE_FRAGMENT = `
  if (vMwSkin.x > 0.5) {
    float mwI = vMwSkin.x - 1.0;
    vec2 mwCell = vec2(mod(mwI, ${f(COLS)}), floor(mwI / ${f(COLS)}));
    vec2 mwT = vMwFine.xy * vMwSkin.z;
    vec2 mwSz = vec2(${f(COLS * CELL)}, ${f(ROWS * CELL)});
    vec2 mwUv = (mwCell * ${f(CELL)} + ${f(SKIN_GUTTER)} + fract(mwT) * ${f(SKIN_PX)}) / mwSz;
    vec2 mwDx = dFdx(mwT) * ${f(SKIN_PX)} / mwSz, mwDy = dFdy(mwT) * ${f(SKIN_PX)} / mwSz;
    float mwG = max(length(mwDx), length(mwDy)), mwLim = ${f(SKIN_GUTTER)} / mwSz.x;
    if (mwG > mwLim) { mwDx *= mwLim / mwG; mwDy *= mwLim / mwG; }
    vec4 mwS = textureGrad(mwSkin, mwUv, mwDx, mwDy);
    diffuseColor.rgb = mix(diffuseColor.rgb, mwS.rgb, mwS.a);
  }
  if (vMwSkin.y > 0.0) {
    vec2 mwQ = vMwFine.xy, mwW = vMwFine.zw;
    float mwE = min(min(mwQ.x, mwW.x - mwQ.x), min(mwQ.y, mwW.y - mwQ.y));
    float mwPx = max(fwidth(mwQ.x), fwidth(mwQ.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), vMwSkin.y * (1.0 - smoothstep(0.0, mwPx * 1.2, mwE)));
  }`;

/**
 * Durchblick: nah an der Sichtlinie Kamera → Figur Pixel im 2 × 2-Muster weglassen, dazu das offene Dach. In einer Welt,
 * die es will (`View3D.crowns`, Wald-Welt), auch auf die nächsten Tiere und Fahrzeuge (`mwMore`, die ersten `mwMoreN`; ohne sie
 * kostet es einen Vergleich je Bildpunkt; Maße
 * `SEE` in mitwachsen-crowns.ts, dort nachgerechnet)
 */
const SEE_FRAGMENT = `
  vec3 mwDir = normalize(mwTarget - mwEye);
  float mwLen = distance(mwTarget, mwEye);
  float mwT = dot(vMwWorld - mwEye, mwDir);
  float mwD = distance(vMwWorld, mwEye + mwDir * mwT);
  float mwBayer = (mod(floor(gl_FragCoord.x), 2.0) * 2.0 + mod(floor(gl_FragCoord.y), 2.0)) / 4.0;
  if (mwT < mwLen - ${f(SEE.near)} && vMwWorld.y > mwTarget.y - ${f(SEE.below)}) {
    float mwCut = ${SEE.cut.toFixed(2)} * smoothstep(${f(SEE.outer)}, ${f(SEE.inner)}, mwD);
    if (mwBayer < mwCut) discard;
  }
  for (int mwK = 0; mwK < ${SEE_MORE}; mwK++) {
    if (mwK >= mwMoreN) break;
    vec4 mwO = mwMore[mwK];
    if (mwO.w > 0.5) {
      vec3 mwDo = normalize(mwO.xyz - mwEye);
      float mwTo = dot(vMwWorld - mwEye, mwDo);
      float mwDd = distance(vMwWorld, mwEye + mwDo * mwTo);
      if (mwTo < distance(mwO.xyz, mwEye) - ${SEE.nearMore.toFixed(2)} && vMwWorld.y > mwO.y - ${f(SEE.below)}
        && mwBayer < ${SEE.cut.toFixed(2)} * smoothstep(${f(SEE.outer)}, ${f(SEE.inner)}, mwDd)) discard;
    }
  }
  if (distance(vMwWorld.xz, mwRoof.xy) < mwRoof.z && vMwWorld.y > mwTarget.y + 0.3) {
    float mwChk = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0);
    if (mwRoof.w > 0.5 ? mwChk < 0.5 : (mwRoof.w > 0.0 && mwBayer < 0.25)) discard;
  }`;

/** Wind (nur Grasbüschel): Spitzen schwingen seitlich, der Fuß bleibt stehen (Höhe über dem Boden = fract(y)) */
const SWAY_VERTEX = `
  float mwUp = fract(transformed.y);
  transformed.x += sin(mwTime * 2.3 + transformed.x * 1.7 + transformed.z * 1.3) * mwWind * mwUp * 0.6;
  transformed.z += cos(mwTime * 1.9 + transformed.x * 1.1) * mwWind * mwUp * 0.25;`;

/**
 * Schimmern (Wasser der Wasserwelt, #235 W3, `View3D.shimmer`): langsam wandernde helle Flecken aus drei Wellen über
 * Ort und Zeit `mwWave` (steht bei reduzierter Bewegung), ohne Textur und ohne Spiegelung; Schaum (fast weiße
 * Vertex-Farbe) atmet dazu langsam in seiner Deckkraft, je Stelle versetzt
 */
const SHIMMER_FRAGMENT = `
  vec2 mwP = vMwWorld.xz;
  float mwA = sin(mwP.x * 1.1 + mwWave * 0.55) + sin(mwP.y * 1.45 - mwWave * 0.4)
    + sin((mwP.x - mwP.y) * 0.7 + mwWave * 0.3);
  if (vColor.r > 0.8) diffuseColor.a = 0.88 + 0.1 * sin(mwWave * 0.9 + mwP.x * 2.3 + mwP.y * 1.9);
  else diffuseColor.rgb += vec3(0.1, 0.13, 0.14) * smoothstep(1.4, 2.6, mwA) - 0.03 * (1.0 - smoothstep(-2.6, -1.0, mwA));`;

/** Nebel: Farbe nach der Beleuchtung je nach Nebel-Maske in die Himmelsfarbe mischen */
const FOG_FRAGMENT = `float mwSeen = texture2D(mwFogMap, (vMwWorld.xz - mwFogOrigin) / mwFogSize).r;
  gl_FragColor.rgb = mix(mwFogTint, gl_FragColor.rgb, smoothstep(0.08, 0.92, mwSeen));
`;

/**
 * Ein Shader-Zusatz je Material, aus Teilen zusammengesetzt (nie zwei `onBeforeCompile` hintereinander): `uniforms`
 * sind die gemeinsamen der Ansicht (Nebel-Maske, Kamera, Figur, Dach, Zeit, Wind), `skin` die Textur der Muster.
 * Ohne `fine` sieht ein Material aus wie bisher; mit `fine` tragen nur Flächen mit Feinheit (`aSkin`) Muster und Kante,
 * die übrigen (Gelände, Torhäuser) bekommen vom Browser 0 für das fehlende Merkmal und bleiben, wie sie sind.
 */
export function composeShader(
  material: MeshLambertMaterial | MeshBasicMaterial,
  uniforms: Record<string, IUniform>,
  skin: DataTexture | null,
  c: Compose,
) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    if (c.fine && skin) shader.uniforms.mwSkin = { value: skin };
    const fine = !!(c.fine && skin);
    shader.vertexShader =
      'varying vec3 vMwWorld;\nuniform float mwTime;\nuniform float mwWind;\n' +
      (fine ? 'attribute vec4 aFine;\nattribute vec3 aSkin;\nvarying vec4 vMwFine;\nvarying vec3 vMwSkin;\n' : '') +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>' +
          (c.sway ? SWAY_VERTEX : '') +
          (fine ? '\n  vMwFine = aFine;\n  vMwSkin = aSkin;' : '') +
          '\n  vMwWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    let frag = shader.fragmentShader;
    if (c.see)
      frag = frag.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + SEE_FRAGMENT);
    if (fine) frag = frag.replace('#include <color_fragment>', '#include <color_fragment>' + FINE_FRAGMENT);
    if (c.shimmer) frag = frag.replace('#include <color_fragment>', '#include <color_fragment>' + SHIMMER_FRAGMENT);
    if (c.fog) frag = frag.replace('#include <tonemapping_fragment>', FOG_FRAGMENT + '#include <tonemapping_fragment>');
    shader.fragmentShader =
      'uniform sampler2D mwFogMap;\nuniform vec2 mwFogOrigin;\nuniform float mwFogSize;\nuniform vec3 mwFogTint;\n' +
      'uniform vec3 mwEye;\nuniform vec3 mwTarget;\nuniform vec4 mwRoof;\nuniform float mwWave;\nvarying vec3 vMwWorld;\n' +
      `uniform vec4 mwMore[${SEE_MORE}];\nuniform int mwMoreN;\n` +
      (fine ? 'uniform sampler2D mwSkin;\nvarying vec4 vMwFine;\nvarying vec3 vMwSkin;\n' : '') +
      frag;
  };
  material.customProgramCacheKey = () => shaderKey({ ...c, fine: !!(c.fine && skin) });
}
