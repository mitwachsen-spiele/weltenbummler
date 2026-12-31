// Lint-Gate: empfohlene Regeln für JavaScript, TypeScript und Astro. Formatierung übernimmt Prettier.
// TypeScript-Dateien laufen mit Typinformation (typbewusste Regeln, z. B. nicht abgewartete Promises,
// überflüssige Casts). Dazu Grenzen für Größe und Verschachtelung: für neuen Code die Vorgaben unten, für die großen
// Dateien von heute eigene Grenzen mit gut 5 % Luft.
import { defineConfig } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import astro from 'eslint-plugin-astro';

export default defineConfig(
  {
    ignores: [
      'dist/',
      '.e2e/',
      '.astro/',
      'node_modules/',
      'test-results/',
      'playwright-report/',
      '.ci-fails/',
      'coverage/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  astro.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
  },
  // Grenzen für Größe und Verschachtelung (Tests ausgenommen bei der Länge): neuer Code bleibt klein und flach
  {
    files: ['**/*.ts'],
    rules: {
      complexity: ['error', 20],
      'max-depth': ['error', 4],
      'max-lines': ['error', { max: 400, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
    },
  },
  { files: ['**/*.test.ts', 'e2e/**'], rules: { 'max-lines': 'off', 'max-lines-per-function': 'off' } },
  // Die Maschinerie des Bogen-Guards ist Testcode wie die Tests selbst (aus mitwachsen-bogen-guard.test.ts gelöst, damit
  // der Sandsegler in eigener Datei und eigenem Teil des tiefen Laufs prüft, #217 Aufgabe 9)
  { files: ['src/scripts/games/test-bogen-guard.ts'], rules: { 'max-lines': 'off', 'max-lines-per-function': 'off' } },
  // Grenzen für die großen Dateien von heute: gemessen + gut 5 % (gerundet), damit nicht jede Zeile erst Platz machen
  // muss. Sie werden nicht bei jedem Schrumpfen von Hand gesenkt; angehoben wird erst, wenn weniger als 3 % Luft
  // bleiben, dann wieder auf gemessen + 5 %, mit einem Satz Begründung in der Commit-Nachricht. Was unter die Vorgabe
  // fällt, verliert seine Zeile.
  {
    files: ['src/data/games/mitwachsen.ts'],
    // gemessen 737 (#255 X5b: Gegend `wolkenschloss`, über der Grenze von 736), darum auf gemessen + 5 % angehoben
    rules: { 'max-lines': ['error', { max: 774, skipBlankLines: true, skipComments: true }] },
  },
  {
    files: ['src/scripts/games/larmic-mitwachsen.ts'],
    rules: {
      complexity: ['error', 35], // gemessen 33 (`chore`, #187 E2)
      'max-lines': ['error', { max: 1394, skipBlankLines: true, skipComments: true }], // gemessen 1327 (#298 PZ13, `View2D.aside`)
      'max-lines-per-function': ['error', { max: 96, skipBlankLines: true, skipComments: true }], // gemessen 91 (`frame`)
    },
  },
  {
    files: ['src/scripts/games/mitwachsen-3d.ts'],
    rules: {
      complexity: ['error', 38],
      'max-lines': ['error', { max: 960, skipBlankLines: true, skipComments: true }], // gemessen 914 (#234 P6: Haken der Ansicht drinnen)
      'max-lines-per-function': ['error', { max: 140, skipBlankLines: true, skipComments: true }],
    },
  },
  {
    files: ['src/scripts/games/mitwachsen-map.ts'],
    rules: { 'max-lines-per-function': ['error', { max: 92, skipBlankLines: true, skipComments: true }] }, // gemessen 87 (`drawMap`, Issue 17)
  },
  {
    files: ['src/scripts/games/mitwachsen-render.ts'],
    rules: {
      complexity: ['error', 53],
      'max-lines': ['error', { max: 1070, skipBlankLines: true, skipComments: true }], // gemessen 1017 (#234 P8: Ansicht von oben drinnen)
      'max-lines-per-function': ['error', { max: 153, skipBlankLines: true, skipComments: true }],
    },
  },
  { files: ['src/scripts/games/mitwachsen-save.ts'], rules: { complexity: ['error', 22] } },
  {
    files: ['src/scripts/games/worlds/lava/mitwachsen-lava.ts'],
    rules: { 'max-lines': ['error', { max: 421, skipBlankLines: true, skipComments: true }] }, // gemessen 401 (#96, Aufgabe 18)
  },
  {
    files: ['src/scripts/games/worlds/fahrt/mitwachsen-ride.ts'],
    rules: { 'max-lines': ['error', { max: 500, skipBlankLines: true, skipComments: true }] }, // gemessen 475 (#217, Aufgabe 7)
  },
  {
    files: ['src/scripts/games/mitwachsen-state.ts'],
    rules: {
      complexity: ['error', 24],
      'max-lines': ['error', { max: 665, skipBlankLines: true, skipComments: true }], // gemessen 633 (#336 R3b: `perch`, über der Grenze von 632)
    },
  },
  {
    files: ['src/scripts/games/mitwachsen-world.ts'],
    rules: {
      complexity: ['error', 68],
      'max-lines': ['error', { max: 824, skipBlankLines: true, skipComments: true }], // gemessen 785 (#298 PZ15, `shutIn`: Welten ohne Platz)
      'max-lines-per-function': ['error', { max: 142, skipBlankLines: true, skipComments: true }], // gemessen 135 (`buildStart`, Issue 17)
    },
  },
  {
    files: ['src/scripts/games/worlds/hoehle/mitwachsen-grotte.ts'],
    rules: { 'max-lines': ['error', { max: 505, skipBlankLines: true, skipComments: true }] }, // gemessen 481
  },
  // Browser-Tests warten auf einen Zustand, nie auf Uhrzeit oder eine Zahl von Bildern; das Spiel öffnen nur die Helfer
  // (e2e/helpers.ts: openGame mit Test-Uhr, ticks, render)
  {
    files: ['e2e/**'],
    ignores: ['e2e/helpers.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          property: 'waitForTimeout',
          message: 'Nicht auf Uhrzeit warten: auf einen Zustand warten oder die Test-Uhr nutzen (e2e/helpers.ts).',
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.name=/^(waitFrames|frames)$/]',
          message:
            'Nicht auf eine Zahl von Bildern warten: Bilder zeichnet `render`, Takte spielt `ticks` (e2e/helpers.ts).',
        },
        {
          selector: "CallExpression[callee.property.name='goto'][arguments.0.value=/^\\/(\\?|$)/]",
          message:
            'Das Spiel nur über e2e/helpers.ts öffnen: `openGame` (wartet, bis es steht), `gotoGame` nur fürs Laden.',
        },
      ],
    },
  },
  // Konfigurationsdateien laufen in Node
  { files: ['*.{js,mjs}'], languageOptions: { globals: { URL: 'readonly', process: 'readonly' } } },
  {
    files: ['*.cjs'],
    languageOptions: { sourceType: 'commonjs', globals: { module: 'writable', require: 'readonly' } },
  },
);
