// Der goldene Raus-Knopf eines Innenraums (#234 „Pyramide innen“, Plan „Ich will hier raus“): eine Tür mit Bogen und
// Knauf, ringsum Sonnenstrahlen, keine Schrift. Seit dem Test-Gang (P0, gang/gang-ui.ts) dasselbe Bild; seit P5 steht er
// auch im echten Spiel (src/components/MitwachsenGame.astro, beim Bauen der Seite eingesetzt, kein JavaScript dafür).
// Spezifikation: docs/specs/mitwachsen.md (Abschnitt „Regeln drinnen (#234 P5)“)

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
