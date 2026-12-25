// Der goldene Raus-Knopf eines Innenraums (#234 „Pyramide innen“, Plan „Ich will hier raus“): eine Tür mit Bogen und
// Knauf, ringsum Sonnenstrahlen, keine Schrift. Seit dem Test-Gang (P0, gang/gang-ui.ts) dasselbe Bild; seit P5 steht er
// auch im echten Spiel (src/components/MitwachsenGame.astro, beim Bauen der Seite eingesetzt, kein JavaScript dafür).
// Seit P10 der goldene Mond-Knopf in der Bett-Blase drinnen (Plan „Müde werden und das Bett“): ein Mond mit zwei
// kleinen Sternen, keine Schrift.
// Spezifikation: docs/specs/mitwachsen.md (Abschnitte „Regeln drinnen (#234 P5)“ und „Bettkammer (#234 P10)“)

/** Raus: Tür mit Bogen und Knauf, ringsum Sonnenstrahlen; keine Schrift */
export const RAUS_SVG =
  '<svg viewBox="0 0 40 40" aria-hidden="true">' +
  [...Array(8).keys()]
    .map(
      (i) => `<rect x="18.5" y="2" width="3" height="6" rx="1.5" fill="#fff3c4" transform="rotate(${i * 45} 20 20)"/>`,
    )
    .join('') +
  '<path d="M13 32V19a7 7 0 0 1 14 0v13z" fill="#6b4a30"/><path d="M15.5 30V19.5a4.5 4.5 0 0 1 9 0V30z" fill="#ffd98a"/>' +
  '<circle cx="22" cy="25" r="1.3" fill="#6b4a30"/></svg>';

/** Ins Bett: ein schmaler Mond mit zwei kleinen Sternen auf Gold; keine Schrift */
export const MOND_SVG =
  '<svg viewBox="0 0 40 40" aria-hidden="true">' +
  '<path d="M23 7a13 13 0 1 0 10 21A11 11 0 1 1 23 7z" fill="#fff3c4"/>' +
  '<path d="M23 7a13 13 0 0 0-9 3.6A11 11 0 0 1 28 9.2 13 13 0 0 0 23 7z" fill="#ffe7a0"/>' +
  '<circle cx="30" cy="12" r="1.6" fill="#fff3c4"/><circle cx="33.5" cy="19" r="1.1" fill="#fff3c4"/></svg>';
