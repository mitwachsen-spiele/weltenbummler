// Messung (kein Gate): Bildrate drinnen in einem Innenraum, seit #255 X1b für jeden Ort (`ORT=pyramide`, Vorgabe,
// `ORT=garten`, seit #255 X3b `ORT=eisgrotte`, seit #255 X4b `ORT=glutkueche`, seit #255 X5b `ORT=wolkenschloss`, seit #255 X6b `ORT=biberbau`, seit #255 X7b `ORT=lichternetz`, seit #255 X2b `ORT=riff`; bis dahin scripts/measure-pyramide.ts, #234 P11). Die echten Zahlen
// kommen vom Tablet (Anleitung docs/games/pyramide-messen.md, für den Garten docs/games/garten-oben.md). Öffnet die
// fertige Seite (dist/, vorher `npm run build`) mit dem Entwickler-Schalter des Orts (`?entwickler=sand&innen=1` die
// Pyramide, `?entwickler=hoehle&innen=1` der Garten oben, dessen Tür dabei wach ist, `?entwickler=eis&innen=1` die
// Eisgrotte, `?entwickler=lava&innen=1` die Glutküche, `?entwickler=wolken&innen=1` das Wolkenschloss, `?entwickler=wald&innen=1` der Biberbau, `?entwickler=pilze&innen=1` das Lichternetz, `?entwickler=wasser&innen=1` das Riff, dessen Tauchsteg dabei wach ist) in Chromium (3D mit Software-WebGL wie in der Pipeline; mit `TWO_D=1` ohne
// WebGL in 2D), Seed 1, Tablet-Größe 1024 × 768, und misst an den Stellen des Orts (`PLACES`) je 10 s im Stand und 10 s
// im Gehen (alle 0,5 s ein Schritt vor, vor einer Wand eine Vierteldrehung nach rechts). Pyramide: in der Halle hinter
// der Tür, an der Ankunft im Irrgarten und in der Grabkammer vor dem Pharao. Garten oben (Schritt b, nur Zone 1): in der
// Halle hinter der Wurzeltreppe, im Tunnel bergauf und an der Tropfquelle bei den Tropfis; seit Schritt c (#255 X1c) auf
// der mittleren Moosstufe zwischen den Knospis und im Saal des Glashauses vor den Lichtfängern (`SPOTS=stufen,saal`
// misst nur diese Stellen); seit Schritt d (#255 X1d) im Garten im Lichtschacht vor der Sonnenblume (`SPOTS=garten`).
// Eisgrotte (#255 X3b, Zone 1): im Raum am Spalt, im Eisgang am ersten Fenster und in der Krümel-Kammer; seit X3c die Klingende Halle und der Eissee
// (`SPOTS=halle,see`); seit Schritt d (#255 X3d) im Flockensaal vor der großen Flocke (`SPOTS=saal`, mit `STORY=1` alle
// Fenster frei, die Flocke leuchtet, das Polarlicht zieht). Glutküche seit Schritt d (#255 X4d) in der Küchenhalle vor
// dem Kessel (`SPOTS=halle`, mit `STORY=1` die Suppe gekocht).
// Glutküche (#255 X4b, Zone 1): im Raum an der Ofenklappe, im Gang (2), im Gang mit der Topf-Orgel und in der Gästestube
// vor den Fünkchen; seit X4c in der Backstube vor dem Plätzchen-Ofen und im Speisesaal an der Tafel
// (`SPOTS=backstube,saal`).
// Wolkenschloss (#255 X5b, Zone 1): auf der breiten Wolke an der Tür, auf dem Weg zwischen den Lücken, im Kissengarten
// und auf der Regenbogenbrücke vor dem Tor (weite Sicht über den Dunst); seit X5c im Schlosshof, im Gästezimmer, im
// rosa und im lila Turm (`SPOTS=hof,gaeste,turm,lila`); seit X5d im Glockensaal vor den vier Glocken (`SPOTS=saal`,
// mit `STORY=1` hängen alle Federn, das Lied ist gesungen und der Regenbogen steht).
// Biberbau (#255 X6b, Zone 1): im Raum am Eingang, im Mund der warmen Nische mit Blick auf Blätterbett und Moospuschel,
// im Tunnel (2) und im langen Gang am Damm (3); seit X6c in der Vorratskammer, in der Werkstatt vor dem großen Biber
// und im Teichfenster-Gang an den Fenstern (`SPOTS=vorrat,werkstatt,fenster`); seit X6d im Wohnkessel vor dem Nest mit
// den Biberkindern (`SPOTS=kessel`, mit `STORY=1` alle Löcher zu und die Lichterkette an).
// Lichternetz (#255 X7b, Zone 1): im Raum an der Hutklappe vor Glimmers erstem Halt, im Mund der Nische mit Blick auf
// das Moosnest, im langen Gang (2) und im Raum mit dem ersten schlafenden Knoten (3); seit X7c im Keller (4) vor den
// Kammern, in der linken Kammer vor den Knollos, im Lamellensaal (6) und mitten zwischen den Lamellen
// (`SPOTS=keller,kammer,saal,lamellen`); seit X7d im Herz vor dem großen Fadenknoten (`SPOTS=herz`, mit `STORY=1` alle
// Knoten wach und das Herz leuchtet).
// Riff (#255 X2b, Zone 1): auf dem Steg hinter dem Tauchsteg, in der Korallen-Allee vor dem oberen Bogen, auf dem
// Lichterfisch-Platz drei Felder vor dem Schwarm und im Schneckengarten.
// Gemessen werden der Abstand
// der Bilder (requestAnimationFrame: Bilder je Sekunde, Median, 95 %, längstes) und in 2D die Zeit je Bild im Zeichnen
// (`Renderer.draw`, hier umwickelt; in 3D zeichnet drinnen die eigene Szene), seit #255 X1e in 3D auch die
// Zeichenaufrufe je Bild (`World3D.drawCalls`, Mittel und höchstens). Mit `WALLS=einfach` der Elternschalter
// „Feine Wände drinnen: aus“, mit `CALM=1` „Kamera bewegen: aus“ (3D von oben), mit `STORY=1` ist in der Pyramide die
// Geschichte geschafft (drei helle Spiegel mit ihren Strahlen, die Sonne, der Lichtschacht: die meisten Körper), im
// Garten (#255 X1d) alle Knospis offen, alle Lichtfänger gedreht, die Sonnenblume offen und die Blütenblätter im Schacht.
// Aufruf: `ORT=garten taskset -c 0,1 node scripts/measure-inside.ts` (2 CPUs wie gates:ci). Ergebnis als Tabelle; die
// Zahlen stehen in docs/games/pyramide-innen.md und docs/games/garten-oben.md.
import { spawn } from 'node:child_process';
import { chromium, type Page } from '@playwright/test';

const PORT = 4343;
const BASE = `http://localhost:${PORT}`;
const TWO_D = !!process.env.TWO_D;
const MS = 10_000;
const SETTLED = TWO_D ? 'larmic-mitwachsen.settled' : 'larmic-mitwachsen.settled.three';

type Point = [number, number];
type Stats = { frames: number; ms: number; maxMs: number };
type El = HTMLElement & {
  gl3d: { stats: Stats; drawCalls(): number } | null;
  state: { player: { x: number; y: number; dir: string }; packs: Record<string, unknown>; tick: number };
  world: {
    insides: Map<
      string,
      { landing: Point[]; inner: Point[]; inward: string; stairs: Map<string, { to: Point; dir: string }> }
    >;
  };
  renderer: { draw(...a: unknown[]): unknown };
  lift(): void;
};
type Probe = { __gaps: number[]; __stop: boolean; __draw: Stats; __calls: number[] };

async function waitServer() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {
      /* noch nicht da */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Server kommt nicht');
}

/**
 * Ein Ort zum Messen: Adresse mit dem Entwickler-Schalter, Gegend und die Stellen, an die die Figur gestellt wird. Eine
 * Stelle ist entweder eine eigene Regel der Pyramide (`halle`, `irrgarten`, `grabkammer`) oder ein Versatz zur ersten
 * Tür drinnen (`inner[0]`) mit Blickrichtung, gerechnet aus dem Plan (Zeile kleiner heißt nach Norden)
 */
type Spot = string | { dx: number; dy: number; dir: 'n' | 'e' | 's' | 'w' };
const PLACES: Record<string, { url: string; region: string; spots: Record<string, Spot> }> = {
  pyramide: {
    url: '?entwickler=sand&innen=1',
    region: 'pyramide',
    spots: { halle: 'halle', irrgarten: 'irrgarten', grabkammer: 'grabkammer' },
  },
  // der Garten oben (#255 X1b), Zone 1: Halle (Plan 16, 23), Tunnel bergauf (17, 11), vor der Tropfquelle (5, 15) mit
  // Blick zu den Tropfis; die Tür drinnen liegt im Plan bei (16, 28). Seit X1c auch Zone 2, die mittlere Moosstufe
  // (Plan der Moosstufen 18, 14, Blick auf die obere Stufe), und Zone 3, der Saal des Glashauses (Plan 18, 9, Blick
  // zur Wurzeltreppe hinauf); die Zonen liegen in jedem Seed gleich im Platz weit weg. Seit X1d Zone 4, der Garten im
  // Lichtschacht (Plan 18, 14: Raum 9 unter dem Schacht, Blick zur Sonnenblume)
  garten: {
    url: '?entwickler=hoehle&innen=1',
    region: 'garten',
    spots: {
      halle: { dx: 0, dy: -5, dir: 'n' },
      tunnel: { dx: 1, dy: -17, dir: 'n' },
      quelle: { dx: -11, dy: -13, dir: 'n' },
      stufen: { dx: 41, dy: -12, dir: 'n' },
      saal: { dx: 2, dy: -45, dir: 'n' },
      garten: { dx: 45, dy: -54, dir: 'n' },
    },
  },
  // die Eisgrotte (#255 X3b), Zone 1: der Raum am Spalt (Plan 15, 23), der Eisgang mit dem ersten Fenster (15, 18) und
  // die Krümel-Kammer vor der Eiskrümel-Familie (15, 9, Blick zur Eistreppe); die Tür drinnen liegt im Plan bei (15, 26),
  // die Zonen liegen in jedem Seed gleich im Platz weit weg. Seit X3c Zone 2, die Klingende Halle zwischen den
  // Eiszapfen (Plan der Halle 21, 14, Blick zur Eistreppe hinab), und Zone 3, am Ufer des Eissees (Plan des Sees 20, 19,
  // Blick über das Eis mit den Fischen). Seit X3d Zone 4, der Flockensaal (Plan 17, 19, gleich vor der Ankunft, Blick
  // zur großen Flocke)
  eisgrotte: {
    url: '?entwickler=eis&innen=1',
    region: 'eisgrotte',
    spots: {
      spalt: { dx: 0, dy: -3, dir: 'n' },
      gang: { dx: 0, dy: -8, dir: 'n' },
      kammer: { dx: 0, dy: -17, dir: 'n' },
      halle: { dx: 41, dy: -14, dir: 'n' },
      see: { dx: 5, dy: -44, dir: 'n' },
      saal: { dx: 45, dy: -47, dir: 'n' },
    },
  },
  // die Glutküche (#255 X4b), Zone 1: der Raum an der Ofenklappe (Plan 15, 25), der Gang (2) mit dem Bild der Durchreiche
  // (16, 18), der Gang mit der Topf-Orgel (15, 8, Blick zur Treppe, die Töpfe rechts) und die Gästestube vor den
  // Fünkchen (23, 23, Blick zur Nordwand); die Tür drinnen liegt im Plan bei (15, 28), die Zonen liegen in jedem Seed
  // gleich im Platz weit weg. Seit X4c Zone 2, mitten in der runden Backstube (Plan der Backstube 18, 12, Blick zum
  // Plätzchen-Ofen und zur Treppe hinauf), und Zone 3, im Speisesaal neben der Tafel (Plan des Saals 17, 18, Blick die
  // Tafel entlang mit den Fünkchen auf den Bänken). Seit X4d Zone 4, in der Küchenhalle vor dem Kochplatz (Plan der Halle
  // 22, 9, Blick zum Kessel mit Oma Glimm daneben; mit `STORY=1` ist die Suppe gekocht und die Lampen im Saal leuchten)
  glutkueche: {
    url: '?entwickler=lava&innen=1',
    region: 'glutkueche',
    spots: {
      klappe: { dx: 0, dy: -3, dir: 'n' },
      gang: { dx: 1, dy: -10, dir: 'n' },
      orgel: { dx: 0, dy: -20, dir: 'n' },
      stube: { dx: 8, dy: -5, dir: 'n' },
      backstube: { dx: 34, dy: -18, dir: 'n' },
      saal: { dx: 2, dy: -50, dir: 'n' },
      halle: { dx: 51, dy: -52, dir: 'n' },
    },
  },
  // das Wolkenschloss (#255 X5b), Zone 1: die breite Wolke an der Tür (Plan 13, 25, Blick zu den Wegen und zum Schloss),
  // der Weg zwischen den Lücken (13, 13), der Kissengarten (23, 13) und die Regenbogenbrücke vor dem Tor (13, 3); die Tür
  // drinnen liegt im Plan bei (13, 29), die Zonen liegen in jedem Seed gleich im Platz weit weg. Im Gehen springt die
  // Figur an den Kanten geradeaus über die Lücken. Seit X5c Zone 2, mitten im Schlosshof (Blick nach Norden, die Türme
  // dahinter) und am Absatz des Tors mit Blick über das Gästezimmer zum Himmelbett, und Zone 3, im rosa Turm (Blick über
  // die Mitte des Sternenzimmers zum Sternbild) und im lila Turm vor der Windharfe. Seit X5d Zone 4, im Glockensaal vor
  // den vier Glocken (Plan des Saals 24, 24, Blick nach Norden über die Kissen; mit `STORY=1` der Regenbogen darüber)
  wolkenschloss: {
    url: '?entwickler=wolken&innen=1',
    region: 'wolkenschloss',
    spots: {
      wolke: { dx: 0, dy: -4, dir: 'n' },
      weg: { dx: 0, dy: -16, dir: 'n' },
      garten: { dx: 10, dy: -16, dir: 'w' },
      bruecke: { dx: 0, dy: -26, dir: 'n' },
      hof: { dx: 39, dy: -17, dir: 'n' },
      gaeste: { dx: 37, dy: -1, dir: 'w' },
      turm: { dx: -5, dy: -45, dir: 'n' },
      lila: { dx: 12, dy: -48, dir: 'n' },
      saal: { dx: 47, dy: -47, dir: 'n' },
    },
  },
  // der Biberbau (#255 X6b), Zone 1: der Raum am Eingang (Plan 12, 25), der Mund der warmen Nische (14, 29, Blick nach
  // Osten auf Blätterbett und Moospuschel), der Tunnel (12, 19) und der lange Gang am Damm (12, 9, Blick zur Rampe); die
  // Tür drinnen liegt im Plan bei (12, 31), die Zonen liegen in jedem Seed gleich im Platz weit weg. Seit X6c Zone 2, in
  // der Vorratskammer (Plan von Vorrat und Werkstatt 16, 21, Blick nach Norden auf Moos, Regal und den Gang hinab) und
  // in der Werkstatt (15, 10, Blick nach Westen auf den großen Biber an der Nagebank), und Zone 3, im langen Gang mit
  // den Fenstern (Plan des Teichfenster-Gangs 18, 12, Blick nach Osten die Fenster entlang). Seit X6d Zone 4, im
  // Wohnkessel vor dem Nest (Plan des Wohnkessels 19, 15, Blick nach Norden auf Nest, Biberkinder und die Kette an der
  // Wand dahinter; mit `STORY=1` sind alle Löcher zu und die Lichterkette leuchtet)
  biberbau: {
    url: '?entwickler=wald&innen=1',
    region: 'biberbau',
    spots: {
      eingang: { dx: 0, dy: -6, dir: 'n' },
      nische: { dx: 2, dy: -2, dir: 'e' },
      tunnel: { dx: 0, dy: -12, dir: 'n' },
      damm: { dx: 0, dy: -22, dir: 'n' },
      vorrat: { dx: 34, dy: -9, dir: 'n' },
      werkstatt: { dx: 33, dy: -20, dir: 'w' },
      fenster: { dx: 6, dy: -47, dir: 'e' },
      kessel: { dx: 41, dy: -55, dir: 'n' },
    },
  },
  // das Lichternetz (#255 X7b), Zone 1: der Raum an der Hutklappe vor Glimmers erstem Halt (Plan 11, 25), der Mund der
  // Nische (14, 28, Blick nach Osten auf das Moosnest), der lange Gang (11, 16) und der Raum mit dem ersten schlafenden
  // Knoten (11, 8, Blick nach Norden zum Knoten und zum Loch hinab); die Tür drinnen liegt im Plan bei (11, 30), die
  // Zonen liegen in jedem Seed gleich im Platz weit weg. Seit X7c Zone 2, im Keller (Plan des Knollenkellers 19, 19,
  // Blick nach Norden zur Kammer mit dem Knoten) und in der linken Kammer (8, 16, Blick nach Norden auf die drei Knollos),
  // und Zone 3, im Saal (Plan des Lamellensaals 21, 27, Blick nach Norden auf die Lamellen) und zwischen den Lamellen
  // (21, 20); seit X7d Zone 4, im Herz vor dem großen Fadenknoten (Plan des Herzens 17, 17, Blick nach Norden)
  lichternetz: {
    url: '?entwickler=pilze&innen=1',
    region: 'lichternetz',
    spots: {
      eingang: { dx: 0, dy: -5, dir: 'n' },
      nische: { dx: 3, dy: -2, dir: 'e' },
      gang: { dx: 0, dy: -14, dir: 'n' },
      knoten: { dx: 0, dy: -22, dir: 'n' },
      keller: { dx: 37, dy: -10, dir: 'n' },
      kammer: { dx: 26, dy: -13, dir: 'n' },
      saal: { dx: 50, dy: -38, dir: 'n' },
      lamellen: { dx: 50, dy: -45, dir: 'n' },
      herz: { dx: 6, dy: -45, dir: 'n' },
    },
  },
  // das Riff (#255 X2b), Zone 1: der Steg hinter dem Tauchsteg (Plan 19, 29), die Korallen-Allee vor dem oberen Bogen
  // (19, 22), der Lichterfisch-Platz drei Felder vor dem Schwarm (19, 15, Blick nach Norden zu den Fischen und zur
  // Korallenrampe) und der Schneckengarten (32, 16, Blick nach Osten zu den Schnecken); die Tür drinnen liegt im Plan bei
  // (19, 32), die Zonen liegen in jedem Seed gleich im Platz weit weg. Kein Bett drinnen: Die Figur wacht im Pfahlhaus auf
  riff: {
    url: '?entwickler=wasser&innen=1',
    region: 'riff',
    spots: {
      steg: { dx: 0, dy: -3, dir: 'n' },
      allee: { dx: 0, dy: -10, dir: 'n' },
      platz: { dx: 0, dy: -17, dir: 'n' },
      garten: { dx: 13, dy: -16, dir: 'e' },
    },
  },
};
const ORT = process.env.ORT ?? 'pyramide';
const PLACE = PLACES[ORT];
if (!PLACE) throw new Error(`unbekannter Ort ${ORT}, bekannt: ${Object.keys(PLACES).join(', ')}`);

/**
 * Die Figur an eine Stelle drinnen stellen. Pyramide: `halle` hinter der Tür, `irrgarten` an der Ankunft der Treppe,
 * deren Feld der Tür am nächsten liegt, `grabkammer` vier Felder vor dem Pharao; sonst der Versatz zur Tür drinnen
 */
async function place(page: Page, region: string, spot: Spot) {
  await page.locator('larmic-mitwachsen').evaluate(
    (node, [region, spot, story]) => {
      const el = node as unknown as El;
      const way = el.world.insides.get(region)!;
      if (typeof spot === 'object') {
        const i = way.inner[0]!;
        // der Garten mit erzählter Geschichte (#255 X1d): Takte aus „einem früheren Laden“ heißen fertig
        const done = 1e9;
        const knospis = Array.from({ length: 10 }, (_, n) => `knospi-${n + 1}`);
        const geschichte = {
          tag: (el.state as unknown as { day: number }).day,
          album: knospis,
          gegossen: Object.fromEntries(knospis.map((k) => [k, done])),
          strahlen: { 'licht-1': done, 'licht-2': done, 'licht-3': done },
          offen: done,
        };
        // die Eisgrotte mit erzählter Geschichte (#255 X3d): alle Fenster frei, die Flocke leuchtet
        const fenster = ['eisgang-gang', 'eisgang-kammer', 'schal', 'silberfisch', 'eissee-sued', 'schlitten'];
        const eis = {
          frei: Object.fromEntries([...fenster, 'saal-links', 'saal-rechts'].map((f) => [f, done])),
          flocke: done,
        };
        // die Glutküche mit erzählter Geschichte (#255 X4d): die Suppe gekocht, alle Kekse im Album, die Lampen an
        const glut = {
          kessel: ['beeren', 'keks', 'tee'],
          zonen: ['warmgang', 'backstube', 'speisesaal'],
          album: ['phoenix', 'feuersalamander', 'lavawal'],
          gebacken: 3,
          zuletzt: done,
          fertig: done,
        };
        const told: Record<string, unknown> = { garten: { geschichte }, eisgrotte: { geschichte: eis } };
        told.glutkueche = { geschichte: glut };
        // das Wolkenschloss mit erzählter Geschichte (#255 X5d): alle vier Federn an den Glocken, das Lied gesungen
        const glocken = { 'glocke-1': 'hof', 'glocke-2': 'stern', 'glocke-3': 'harfe', 'glocke-4': 'balkon' };
        told.wolkenschloss = { geschichte: { glocken, klang: {}, fertig: done } };
        // der Biberbau mit erzählter Geschichte (#255 X6d): alle drei Löcher zu, die Lichterkette leuchtet
        const zu = ['stock', 'moos'];
        told.biberbau = { geschichte: { loecher: { 'loch-1': zu, 'loch-2': zu, 'loch-3': zu }, fertig: done } };
        // das Lichternetz mit erzählter Geschichte (#255 X7d): alle drei Knoten wach, das Herz leuchtet
        const knoten = { 'knoten-1': done, 'knoten-2': done, 'knoten-3': done };
        told.lichternetz = { geschichte: { knoten, fertig: done, herz: done } };
        const packs = story && told[region] ? { ...el.state.packs, [region]: told[region] } : el.state.packs;
        el.state = { ...el.state, packs, player: { x: i[0] + spot.dx, y: i[1] + spot.dy, dir: spot.dir } };
        el.lift();
        return;
      }
      const door = way.landing[0]!;
      const d = (p: Point) => Math.hypot(p[0] - door[0], p[1] - door[1]);
      const stairs = [...way.stairs.entries()].map(([k, v]) => ({ at: k.split(',').map(Number) as Point, ...v }));
      const up = [...stairs].sort((a, b) => d(a.at) - d(b.at))[0]!;
      // die Grabkammer: vier Felder vor dem Pharao (sein Körper steht im Bild, gleich auf welcher Etage die Figur ist)
      const ph = (el as unknown as { rides: { id: string; x: number; y: number }[] }).rides.find(
        (r) => r.id === 'innen:pharao',
      ) as { x: number; y: number; dir: 'n' | 's' | 'e' | 'w' } | undefined;
      const D = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] } as const;
      const back = { n: 's', s: 'n', e: 'w', w: 'e' } as const;
      const [fx, fy] = ph ? D[ph.dir] : [0, 1];
      const p =
        spot === 'halle'
          ? { x: door[0], y: door[1], dir: way.inward }
          : spot === 'irrgarten'
            ? { x: up.to[0], y: up.to[1], dir: up.dir }
            : { x: Math.round(ph!.x) + fx * 4, y: Math.round(ph!.y) + fy * 4, dir: back[ph!.dir] };
      const packs = story
        ? { ...el.state.packs, pyramide: { sonne: { hell: ['halle', 'irrgarten', 'grabkammer'], sonne: 0 } } }
        : el.state.packs;
      el.state = { ...el.state, packs, player: p };
      el.lift();
    },
    [region, spot, !!process.env.STORY] as const,
  );
}

/** 10 s messen; `walk`: dabei alle 0,5 s einen Schritt vor (vor einer Wand eine Vierteldrehung nach rechts) */
async function measure(page: Page, walk: boolean) {
  const game = page.locator('larmic-mitwachsen');
  await game.evaluate((node) => {
    const el = node as unknown as El;
    const w = window as unknown as Probe;
    w.__draw = { frames: 0, ms: 0, maxMs: 0 };
    w.__gaps = [];
    w.__calls = [];
    w.__stop = false;
    const r = el.renderer as El['renderer'] & { __wrapped?: true };
    if (!r.__wrapped) {
      r.__wrapped = true; // einmal umwickeln, jede Messung setzt nur die Zähler zurück
      const draw = r.draw.bind(r);
      r.draw = (...a: unknown[]) => {
        const t0 = performance.now();
        const out = draw(...a);
        const dt = performance.now() - t0;
        w.__draw.frames++;
        w.__draw.ms += dt;
        w.__draw.maxMs = Math.max(w.__draw.maxMs, dt);
        return out;
      };
    }
    let last = performance.now();
    const loop = (t: number) => {
      w.__gaps.push(t - last);
      if (el.gl3d) w.__calls.push(el.gl3d.drawCalls()); // Zeichenaufrufe des letzten Bilds (#255 X1e)
      last = t;
      if (!w.__stop) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  const t0 = Date.now();
  let was = '';
  while (Date.now() - t0 < MS) {
    if (walk) {
      const now = await game.evaluate((node) => {
        const p = (node as unknown as El).state.player;
        return `${p.x},${p.y}`;
      });
      await page.keyboard.press(now === was ? 'ArrowRight' : 'ArrowUp');
      was = now;
    }
    await page.waitForTimeout(500);
  }
  const secs = (Date.now() - t0) / 1000;
  return game.evaluate((node, s) => {
    const el = node as unknown as El;
    const w = window as unknown as Probe;
    w.__stop = true;
    const gaps = w.__gaps.slice(2).sort((a, b) => a - b);
    const q = (p: number) => gaps[Math.min(gaps.length - 1, Math.floor(p * gaps.length))] ?? 0;
    // in 3D zeichnet drinnen die Szene des Innenraums mit eigener Statistik: dort zählt der Abstand der Bilder
    const st = el.gl3d ? null : w.__draw;
    return {
      fps: +(gaps.length / s).toFixed(1),
      p50: +q(0.5).toFixed(1),
      p95: +q(0.95).toFixed(1),
      max: +(gaps.at(-1) ?? 0).toFixed(1),
      renderMs: st ? +(st.ms / Math.max(1, st.frames)).toFixed(2) : '–',
      calls: w.__calls.length ? Math.round(w.__calls.reduce((a, n) => a + n, 0) / w.__calls.length) : '–',
      callsMax: w.__calls.length ? Math.max(...w.__calls) : '–',
    };
  }, secs);
}

const server = spawn(process.execPath, ['e2e/serve.ts'], {
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'ignore',
});
try {
  await waitServer();
  const browser = await chromium.launch(TWO_D ? { args: ['--disable-3d-apis'] } : {});
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
  await ctx.addInitScript(() => {
    const real = crypto.getRandomValues.bind(crypto);
    const fixed = (a: ArrayBufferView<ArrayBuffer>) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : real(a);
    Object.defineProperty(crypto, 'getRandomValues', { value: fixed });
  });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/${PLACE.url}`);
  await page.locator(SETTLED).waitFor({ timeout: 120_000 });
  const ok = page.getByRole('button', { name: /Verstanden/ });
  if (await ok.isVisible().catch(() => false)) await ok.click();
  await page.locator('larmic-mitwachsen').evaluate(
    (node, [walls, calm]) => {
      const host = (node.closest('.mw') ?? node.querySelector('.mw') ?? node) as HTMLElement;
      if (walls) host.dataset.walls = walls;
      if (calm) node.setAttribute('data-calm', '1');
    },
    [process.env.WALLS ?? '', process.env.CALM ?? ''] as const,
  );
  const rows: Record<string, unknown>[] = [];
  const view = TWO_D ? '2D' : process.env.CALM ? '3D oben' : '3D Schulter';
  const only = process.env.SPOTS?.split(',');
  for (const [name, spot] of Object.entries(PLACE.spots).filter(([n]) => !only || only.includes(n)))
    for (const walk of [false, true]) {
      await place(page, PLACE.region, spot);
      await page.waitForTimeout(2000); // Kamera und Bild kommen an
      rows.push({
        ansicht: view,
        wände: process.env.WALLS ?? 'fein',
        ort: `${ORT}: ${name}`,
        gehen: walk,
        ...(await measure(page, walk)),
      });
    }
  await browser.close();
  console.table(rows);
} finally {
  server.kill();
}
