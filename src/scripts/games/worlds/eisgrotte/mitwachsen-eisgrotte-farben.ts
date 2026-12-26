// Die Eisgrotte von innen – Farben (#255 X3): blaues Eis mit türkisen Adern, Schnee, Eiskristall, Milchglas, das Wasser
// des Beckens und die Risse im See; für das Aussehen (mitwachsen-eisgrotte-look.ts, das sie weiterreicht). Seit Schritt
// d (#255 X3d) eine eigene Datei, damit die Ansicht unter 400 Zeilen bleibt. Kein Gold, kein Rot, kein Lila.

/** Farben drinnen: blaues Eis mit türkisen Adern, Schnee, Eiskristall, Milchglas; kein Gold, kein Rot, kein Lila */
export const EISGROTTE_COLORS = {
  wall: '#8cc8f0',
  wallTop: '#d4eefc',
  floor: '#7e9cb8',
  floorTop: '#c2d6e6',
  band: '#4fc8d0',
  bandDot: '#e8fffc',
  lamp: '#c8fbff',
  bracket: '#8cc8f0',
  stair: '#c4e2f4',
  // das tiefe Blau unter allem (Rand von oben); Hintergrund und Dunst über der Schulter je Zone: -licht.ts (#255 X3e)
  dark: '#4a7fb0',
  ice: '#9cc8e4',
  iceTop: '#dff1fb',
  // #255 X3e: die Eiszapfen heller als das Eis der Wände, damit sie über der Schulter nicht als dunkle Schatten hängen
  zapfen: '#c6e2f4',
  deep: '#3f78aa',
  vein: '#6fe0dc',
  snow: '#eef4f8',
  snowShade: '#d4e2ec',
  frost: '#e6f1f8',
  pane: '#cfe4f0',
  paneTop: '#e9f4fa',
  mirror: '#d8f2ff',
  mirrorGlint: '#ffffff',
  day: '#f4fcff',
  blanket: '#9fd0ee',
  sheet: '#f6fafc',
  drift: '#f2f7fb',
  water: '#3f7fb4',
  waterTop: '#5a98c8',
  crack: '#eef8ff',
} as const;
