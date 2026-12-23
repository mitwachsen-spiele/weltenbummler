// Test-Gang der Pyramide (#234 P0) – Bedienung im DOM: große Pfeile (dieselben vier Felder wie draußen, drinnen mit
// anderen Bildern: vor, Viertel links, Viertel rechts, umdrehen), der goldene Raus-Knopf (Tür mit Sonnenstrahlen, ohne
// Schrift, ein Tippen) und, weit weg davon, das kleine Feld für Eltern mit den Schaltern zum Vergleichen und der Messung.
// Nur der Entwickler-Schalter zeigt das alles (mitwachsen-gang.ts).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Test-Gang der Pyramide“)

import type { GangCmd } from './gang-walk';
import type { GangSettings } from './gang-meter';

/** Pixel-Bilder 10 × 10 als Rechtecke (x, y, Breite, Höhe) */
type Px = readonly (readonly [number, number, number, number])[];
const VOR: Px = [
  [4, 1, 2, 1],
  [3, 2, 4, 1],
  [2, 3, 6, 1],
  [1, 4, 8, 1],
  [4, 5, 2, 4],
];
const LINKS: Px = [
  [3, 1, 1, 6],
  [2, 2, 1, 4],
  [1, 3, 8, 2],
  [7, 5, 2, 4],
];
const RECHTS: Px = LINKS.map(([x, y, w, h]) => [10 - x - w, y, w, h] as const);
/** Umdrehen: links ein Schaft nach oben, oben ein Bogen, rechts die Spitze nach unten (Kehrtwende) */
const UM: Px = [
  [2, 1, 5, 1],
  [1, 2, 7, 1],
  [1, 3, 2, 7],
  [6, 3, 2, 3],
  [4, 6, 6, 1],
  [5, 7, 4, 1],
  [6, 8, 2, 1],
];

const pixels = (px: Px, rotate = 0) =>
  `<svg viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true"><g transform="rotate(${rotate} 5 5)">` +
  px.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`).join('') +
  '</g></svg>';

/** Raus: Tür mit Bogen und Knauf, ringsum Sonnenstrahlen; keine Schrift */
const RAUS_SVG =
  '<svg viewBox="0 0 40 40" aria-hidden="true">' +
  [...Array(8).keys()]
    .map(
      (i) => `<rect x="18.5" y="2" width="3" height="6" rx="1.5" fill="#fff3c4" transform="rotate(${i * 45} 20 20)"/>`,
    )
    .join('') +
  '<path d="M13 32V19a7 7 0 0 1 14 0v13z" fill="#6b4a30"/><path d="M15.5 30V19.5a4.5 4.5 0 0 1 9 0V30z" fill="#ffd98a"/>' +
  '<circle cx="22" cy="25" r="1.3" fill="#6b4a30"/></svg>';

/** Die vier Felder: drinnen gedreht und gegangen, von oben wie draußen */
const PAD_INSIDE: readonly [GangCmd, string, string][] = [
  ['vor', 'Vor', pixels(VOR)],
  ['links', 'Links drehen', pixels(LINKS)],
  ['rechts', 'Rechts drehen', pixels(RECHTS)],
  ['um', 'Umdrehen', pixels(UM)],
];
const PAD_ABOVE: readonly [GangCmd, string, string][] = [
  ['n', 'hoch', pixels(VOR)],
  ['w', 'links', pixels(VOR, -90)],
  ['e', 'rechts', pixels(VOR, 90)],
  ['s', 'runter', pixels(VOR, 180)],
];
const AREA = ['1 / 2', '2 / 1', '2 / 3', '3 / 2'];

export const GANG_CSS = `
.mw-gang{position:fixed;inset:0;z-index:50;background:#1c140e;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
.mw-gang canvas{display:block;width:100%;height:100%}
.mw-gang-pad{position:absolute;left:16px;bottom:16px;display:grid;grid-template-columns:repeat(3,64px);grid-template-rows:repeat(3,64px);gap:6px}
.mw-gang-key{display:grid;place-items:center;padding:12px;border:0;cursor:pointer;color:var(--ink,#1d2838);background:rgba(255,248,232,.88);touch-action:none;-webkit-tap-highlight-color:transparent;box-shadow:var(--px-3),inset 0 -5px 0 rgba(0,0,0,.18),inset 0 3px 0 rgba(255,255,255,.5)}
.mw-gang-key svg{width:100%;height:100%;fill:currentColor;pointer-events:none}
.mw-gang-key.down{transform:translateY(3px)}
.mw-gang-raus{position:absolute;right:16px;top:16px;width:76px;height:76px;padding:6px;border:0;border-radius:50%;cursor:pointer;background:var(--gold,#f0a531);box-shadow:0 0 0 3px var(--ink,#1d2838),0 0 22px 6px rgba(255,200,110,.45),inset 0 3px 0 var(--gold-light,#ffd47e),inset 0 -4px 0 var(--gold-dark,#b46a0c)}
.mw-gang-raus svg{width:100%;height:100%;pointer-events:none}
.mw-gang-raus:active{transform:translateY(2px)}
.mw-gang-dev{position:absolute;left:12px;top:12px;max-width:min(380px,calc(100vw - 120px));max-height:calc(100% - 260px);overflow:auto;z-index:1;font:12px/1.35 ui-monospace,Menlo,monospace;color:#f6ead2;background:rgba(20,14,9,.72);border-radius:6px;padding:4px 8px}
.mw-gang-dev summary{cursor:pointer;list-style:none;padding:2px 0}
.mw-gang-dev summary::-webkit-details-marker{display:none}
.mw-gang-dev[open] summary{margin-bottom:4px}
.mw-gang-dev .row{display:flex;flex-wrap:wrap;gap:4px;margin:3px 0;align-items:center}
.mw-gang-dev button{font:inherit;color:#1d2838;background:#efe2c6;border:0;border-radius:4px;padding:3px 7px;cursor:pointer}
.mw-gang-dev button[aria-pressed=true]{background:var(--gold,#f0a531)}
.mw-gang-dev output{display:block;white-space:pre-wrap;margin-top:4px}
.mw-gang-fade{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .45s ease;background:radial-gradient(circle at 50% 55%,#fff1cf,#f6c98a 55%,#e2a35f)}
.mw-gang-fade.on{opacity:1}
.mw-gang-note{position:absolute;inset:40% 16px auto;text-align:center;color:#f6ead2;font:16px/1.4 system-ui,sans-serif}
@media (prefers-reduced-motion: reduce){.mw-gang-fade{transition-duration:.15s}}
`;

/** Schalter des Eltern-Felds: Name, Werte (Beschriftung, Wert) */
type Toggle = { key: keyof GangSettings; label: string; values: readonly [string, GangSettings[keyof GangSettings]][] };
export const TOGGLES: readonly Toggle[] = [
  {
    key: 'view',
    label: 'Ansicht',
    values: [
      ['Schulter', 'schulter'],
      ['Ich', 'ich'],
      ['oben', 'oben'],
    ],
  },
  {
    key: 'fine',
    label: 'Wände',
    values: [
      ['fein', true],
      ['einfach', false],
    ],
  },
  {
    key: 'ceiling',
    label: 'Decke',
    values: [
      ['an', true],
      ['aus', false],
    ],
  },
  {
    key: 'dpr',
    label: 'Pixel',
    values: [
      ['1', 1],
      ['1,5', 1.5],
    ],
  },
  {
    key: 'autoTurn',
    label: 'Mitdrehen',
    values: [
      ['aus', false],
      ['an', true],
    ],
  },
];

export type GangDom = {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  pad: HTMLElement;
  raus: HTMLButtonElement;
  dev: HTMLDetailsElement;
  out: HTMLOutputElement;
  fade: HTMLElement;
};

/** Gerüst der Ansicht: Leinwand, Pfeile, Raus-Knopf, Eltern-Feld, Abblenden */
export function buildDom(): GangDom {
  const root = document.createElement('div');
  root.className = 'mw-gang';
  root.innerHTML =
    `<style>${GANG_CSS}</style><canvas></canvas><div class="mw-gang-pad" role="group" aria-label="Laufen"></div>` +
    `<button type="button" class="mw-gang-raus" aria-label="Raus">${RAUS_SVG}</button>` +
    '<details class="mw-gang-dev"><summary>Test-Gang ⚙</summary><div class="mw-gang-toggles"></div>' +
    '<div class="row"><button type="button" data-act="copy">Ergebnis kopieren</button>' +
    '<button type="button" data-act="sweep">Alle messen</button></div><output></output></details>' +
    '<div class="mw-gang-fade"></div>';
  const $ = <T extends Element>(s: string) => root.querySelector<T>(s)!;
  const toggles = $('.mw-gang-toggles');
  for (const t of TOGGLES) {
    const row = document.createElement('div');
    row.className = 'row';
    row.append(`${t.label}:`);
    for (const [label, value] of t.values) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.dataset.key = t.key;
      b.dataset.value = JSON.stringify(value);
      row.append(b);
    }
    toggles.append(row);
  }
  return {
    root,
    canvas: $('canvas'),
    pad: $('.mw-gang-pad'),
    raus: $('.mw-gang-raus'),
    dev: $('details'),
    out: $('output'),
    fade: $('.mw-gang-fade'),
  };
}

/** Pfeile für die Ansicht: drinnen drehen und gehen, von oben wie draußen */
export function fillPad(pad: HTMLElement, above: boolean) {
  pad.replaceChildren();
  (above ? PAD_ABOVE : PAD_INSIDE).forEach(([cmd, label, svg], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mw-gang-key';
    b.dataset.cmd = cmd;
    b.setAttribute('aria-label', label);
    b.style.gridArea = AREA[i]!;
    b.innerHTML = svg;
    pad.append(b);
  });
}

/** Schalter zeigen, welcher Wert gilt */
export function markToggles(dev: HTMLElement, s: GangSettings) {
  for (const b of dev.querySelectorAll<HTMLButtonElement>('button[data-key]'))
    b.setAttribute('aria-pressed', String(JSON.stringify(s[b.dataset.key as keyof GangSettings]) === b.dataset.value));
}
