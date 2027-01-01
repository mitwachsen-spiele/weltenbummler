// Architekturregeln (Guard-Gate, `npm run arch`): die Schichten der Seite, maschinell geprüft.
//   src/lib       generische Bausteine (Würfel-Grafik beim Build, Spiel-Bausteine) – kennt keine Seiteninhalte
//   src/data      Inhalte und Konfiguration der Seite – nutzt lib, kennt keine Oberfläche
//   src/scripts   Code im Browser – nur so viel lib wie nötig, nichts aus Node
//   src/lib/games, src/data/games – Bausteine und Inhalte des Spiels, laufen im Browser
//   components, layouts, pages – Oberfläche, darf alles darunter nutzen
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Zyklen machen Module untrennbar und die Ladereihenfolge zufällig.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'lib-is-generic',
      severity: 'error',
      comment: 'src/lib ist der generische Unterbau. Inhalte kommen als Parameter, nicht per Import.',
      from: { path: '^src/lib/' },
      to: { path: '^src/(data|components|layouts|pages|scripts)/' },
    },
    {
      name: 'data-knows-no-ui',
      severity: 'error',
      comment: 'Daten und Konfiguration hängen nicht von Komponenten, Layouts oder Seiten ab.',
      from: { path: '^src/data/' },
      to: { path: '^src/(components|layouts|pages|scripts)/' },
    },
    {
      name: 'client-gets-only-browser-lib',
      severity: 'error',
      comment:
        'Browser-Code nutzt aus lib nur die Texturen (textures.ts, reine Daten) und die Spiel-Bausteine (lib/games). Alles andere ist Build-Code und gehört nicht ins Bundle.',
      from: { path: '^src/scripts/', pathNot: '\\.test\\.ts$' },
      // Reine Typ-Importe verschwinden beim Kompilieren und sind erlaubt
      to: {
        path: '^src/lib/',
        pathNot: '^src/lib/(voxel/textures\\.ts|games/)',
        dependencyTypesNot: ['type-only'],
      },
    },
    {
      name: 'games-lib-is-browser-safe',
      severity: 'error',
      comment: 'lib/games läuft im Browser: keine Node-Module und aus lib nur die Texturen.',
      from: { path: '^src/lib/games/', pathNot: '\\.test\\.ts$' },
      to: { path: '^src/lib/', pathNot: '^src/lib/(games/|voxel/textures\\.ts)', dependencyTypesNot: ['type-only'] },
    },
    {
      name: 'games-data-is-browser-safe',
      severity: 'error',
      comment:
        'Spieldaten werden vom Browser-Code geladen: Sie dürfen aus lib nur lib/games und die Texturen nutzen, sonst rutscht Build-Code ins Bundle.',
      from: { path: '^src/data/games/', pathNot: '\\.test\\.ts$' },
      to: {
        path: '^src/(lib/(?!games/|voxel/textures\\.ts)|data/(?!games/))',
        dependencyTypesNot: ['type-only'],
      },
    },
    {
      name: 'no-node-in-games',
      severity: 'error',
      comment: 'Spiel-Bausteine und Spieldaten laufen im Browser und können keine Node-Module laden.',
      from: { path: '^src/(lib|data)/games/', pathNot: '\\.test\\.ts$' },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'no-node-in-client',
      severity: 'error',
      comment:
        'Browser-Code kann weder Node-Module noch sharp laden (Tests und test-bogen-guard.ts, Testcode, ausgenommen).',
      from: { path: '^src/scripts/', pathNot: ['\\.test\\.ts$', '^src/scripts/games/test-bogen-guard\\.ts$'] },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'no-sharp-in-client',
      severity: 'error',
      comment: 'sharp läuft nur beim Build.',
      from: { path: '^src/scripts/', pathNot: '\\.test\\.ts$' },
      to: { path: 'sharp' },
    },
    {
      name: 'world-packs-load-lazily',
      severity: 'error',
      comment:
        'Welt-Pakete (src/scripts/games/worlds/<welt>/, dazu ihre Daten in src/data/games/worlds/<welt>/) kommen nur per import(): Nichts außerhalb der Pakete importiert statisch daraus, sonst rutscht es in die Spielseite. Tests und ihre Helfer test-worlds.ts und test-bogen-guard.ts (Maschinerie des Bogen-Guards, #217 Aufgabe 9) ausgenommen.',
      from: {
        pathNot: [
          '^src/(scripts|data)/games/worlds/',
          '\\.test\\.ts$',
          '^src/scripts/games/test-(worlds|bogen-guard)\\.ts$',
        ],
      },
      to: {
        path: '^src/(scripts|data)/games/worlds/',
        dependencyTypesNot: ['dynamic-import', 'type-only'],
      },
    },
    {
      name: 'gang-loads-lazily',
      severity: 'error',
      comment:
        'Der Test-Gang der Pyramide (src/scripts/games/gang/, #234 P0) kommt nur per import() mit dem Entwickler-Schalter `?entwickler=pyramide`: Nichts außerhalb des Ordners importiert statisch daraus, sonst rutscht er in die Spielseite des Kindes. Tests ausgenommen.',
      from: { pathNot: ['^src/scripts/games/gang/', '\\.test\\.ts$'] },
      to: { path: '^src/scripts/games/gang/', dependencyTypesNot: ['dynamic-import', 'type-only'] },
    },
    {
      name: 'world-packs-stay-apart',
      severity: 'error',
      comment: 'Ein Welt-Paket importiert kein anderes, auch nicht dessen Daten: Jede Welt lädt für sich.',
      from: { path: '^src/(?:scripts|data)/games/worlds/([^/]+)/' },
      to: { path: '^src/(scripts|data)/games/worlds/', pathNot: '^src/(scripts|data)/games/worlds/$1/' },
    },
    {
      name: 'bay-is-for-packs',
      severity: 'error',
      comment:
        'Die Bucht vor einem Tor (mitwachsen-bay.ts: Felder vor der Tür, Reihe der Torplatte, Platz eines Boten), der Weg aus einer Welt hinaus (mitwachsen-way-out.ts: Glitzi und der Glutballon des Ereignisses), die Plätze neben einem Bett (mitwachsen-bedside.ts: wo ein Fahrzeug der Öffnung morgens wartet, an welchen Betten) und der Sonderfall Wolkenbett (mitwachsen-foot.ts: Glitzi fliegt zum Fuß der Treppe, dort wartet es) gelten für jedes Tor und jede Welt gleich, brauchen aber nur Welt-Pakete (Bote, Fahrzeug-Halt, Flug; dazu mitwachsen-ride-sled.ts, der Schlitten auf der Lichtung, den auch der Traktor kennt, und mitwachsen-ride-tor.ts, die Fahrt der Öffnung eines Bodenfahrzeugs von jedem Bett, und mitwachsen-ride-pendel.ts, sein Pendel mit der Spur neben der Torplatte; seit #298 PZ11 mitwachsen-herald-morning.ts, der Morgen eines Boten, der mit dem Fahrzeug der Öffnung am Bett wartet): Nur Pakete und Tests importieren sie, so landet sie nie im Kern der Spielseite.',
      from: {
        pathNot: [
          '^src/scripts/games/worlds/',
          '\\.test\\.ts$',
          '^src/scripts/games/mitwachsen-(way-out|bedside|foot|herald-morning)\\.ts$',
          '^src/scripts/games/mitwachsen-ride-(sled|tor|pendel)\\.ts$',
        ],
      },
      to: { path: '^src/scripts/games/mitwachsen-(bay|way-out|bedside|foot)\\.ts$' },
    },
    {
      name: 'wall-is-for-packs',
      severity: 'error',
      comment:
        'Die Regel am hohen Rand einer Welt (mitwachsen-wall.ts: innerste Reihe `foot` über jedem Nachbarn, auf dem man steht, und wie viele Reihen ein Feld davor liegt) gilt für jeden hohen Rand gleich (Sandberge der Wüste, Riff der Wasserwelt, #235 W2 Review), braucht aber nur Welt-Pakete: Nur Pakete und Tests importieren sie, so landet sie nie im Kern der Spielseite.',
      from: { pathNot: ['^src/scripts/games/worlds/', '\\.test\\.ts$'] },
      to: { path: '^src/scripts/games/mitwachsen-wall\\.ts$' },
    },
    {
      name: 'inside-is-for-packs',
      severity: 'error',
      comment:
        'Innenräume (mitwachsen-inside.ts, -rules.ts und -turn.ts, #234 P3: eine Gegend in einer Gegend, Etagen als Text-Pläne in der freien Stelle einer Welt; seit P5 die Regeln drinnen: Tür-Ereignis, Vierteldrehungen, Treppen, Raus; seit P6 die Kamera über der Schulter -camera.ts, das Aussehen -look.ts und das Drehen im Bild mit den Pfeilen drinnen -steer.ts; seit P8 die Ansicht von oben -2d.ts; seit P9 die Wesen drinnen -wesen.ts: antworten, rollen nie auf die Figur zu, melden sich einmal je Besuch; seit P10 der Begleiter als Licht und Wegweiser und der Morgen -begleiter.ts; seit #255 K1 die Zonen -zonen.ts, die Geheimwand -geheim.ts und der Wach-Stern an jeder wachen Tür -stern.ts; seit dem Review von #255 X4d das Bild jeder Geheimwand -geheim-look.ts und der Stand der Geschichte eines Geheimorts -geschichte.ts; seit #255 X5b die Kamera Bild für Bild -eye.ts, aus der Szene drinnen gelöst; seit dem Review von #255 X6b die Tür draußen -tuer.ts und die Antwort der Wesen im Bild -wesen-look.ts; seit #255 X7b Trittstein und Wach-Stern vor jeder wachen Tür draußen -tuer-look.ts; seit #355 das große Tor jedes Geheimorts draußen -tor.ts; seit #255 X7c Flächen an der Wand, Wände neben einem Feld und Stücke von Feldern -stuecke.ts) sind neutral und brauchen nur Welt-Pakete: die Pyramide von innen (worlds/pyramide/), die Geheimorte (#255) und die Welten mit ihren Türen. Nur Pakete, der Test-Gang (gang/, nur per import() mit Entwickler-Schalter; er teilt Drehzeiten, Kamera und Aussehen), die Szene drinnen (mitwachsen-inside-3d.ts, Regel inside-view-lives-in-packs, samt ihrem Ausblenden der Wände mitwachsen-inside-cut-3d.ts) und Tests samt ihrem Werkzeug für die Pläne der Geheimorte (test-inside-plans.ts) importieren es, so landet es nie im Kern der Spielseite; ein Paket importiert dafür kein anderes (world-packs-stay-apart). Der Kern ruft die Regeln nur über `WorldRules.inside`, die Ansicht nur über `View3D.inside`.',
      from: {
        pathNot: [
          '^src/scripts/games/worlds/',
          '^src/scripts/games/gang/',
          '^src/scripts/games/mitwachsen-inside(-rules|-look|-steer|-3d|-cut-3d|-2d|-begleiter|-begleiter-3d|-zonen|-geheim|-geheim-look|-geschichte|-eye|-tuer|-tuer-look|-tor|-wesen-look|-stuecke)?\\.ts$',
          '\\.test\\.ts$',
          '^src/scripts/games/test-inside-plans\\.ts$',
        ],
      },
      to: {
        path: '^src/scripts/games/mitwachsen-inside(-rules|-turn|-steer|-camera|-look|-2d|-wesen|-begleiter|-zonen|-geheim|-geheim-look|-geschichte|-stern|-eye|-tuer|-tuer-look|-tor|-wesen-look|-stuecke)?\\.ts$',
      },
    },
    {
      name: 'inside-view-lives-in-packs',
      severity: 'error',
      comment:
        'Die Ansicht drinnen (mitwachsen-inside-3d.ts, #234 P6: eigene Szene ohne Himmel, Kamera über der Schulter, Wände mit feinen Mustern, Laternen) ist neutral, braucht Three.js und gehört nur in den 3D-Teil eines Innenraum-Pakets (worlds/<welt>/view-3d.ts, eigene Zeile im Bundle-Gate, erst mit der 3D-Ansicht geladen): Nichts sonst importiert sie, auch nicht der Kern. Der Kern kennt nur den kleinen Haken `View3D.inside` (mitwachsen-view-3d.ts) und ruft ihn in mitwachsen-3d.ts. Tests ausgenommen.',
      from: { pathNot: ['^src/scripts/games/worlds/[^/]+/view-3d\\.ts$', '\\.test\\.ts$'] },
      to: { path: '^src/scripts/games/mitwachsen-inside-3d\\.ts$' },
    },
    {
      name: 'inside-body-is-for-inside-views',
      severity: 'error',
      comment:
        'Kleine Three.js-Bausteine der Szenen drinnen (#234 P6): die Figur mit schwingenden Beinen, die Drehung zum Blick und der weiche Lichtkreis (mitwachsen-inside-body-3d.ts), die der Test-Gang (gang/, nur per import() mit Entwickler-Schalter) und die Szene drinnen (mitwachsen-inside-3d.ts) teilen, statt sie doppelt zu halten, und das Ausblenden der Wände zwischen Kamera und Figur (mitwachsen-inside-cut-3d.ts, nur die Szene drinnen); seit P10 Begleiter, Schläfer und Sonnenstrahl (mitwachsen-inside-begleiter-3d.ts, nur die Szene drinnen). Nur diese importieren sie, so laden sie nur mit ihnen nach und nie mit dem Kern der Spielseite. Tests ausgenommen.',
      from: {
        pathNot: [
          '^src/scripts/games/gang/',
          '^src/scripts/games/mitwachsen-inside-(begleiter-)?3d\\.ts$',
          '\\.test\\.ts$',
        ],
      },
      to: { path: '^src/scripts/games/mitwachsen-inside-(body|cut|begleiter)-3d\\.ts$' },
    },
    {
      name: 'dark-is-for-packs',
      severity: 'error',
      comment:
        'Das gemeinsame Dunkel (mitwachsen-dark.ts, #234 P8: aus der Dunkelmaske der Grotte gezogen, Farben als Helligkeit, Elternschalter „Höhle und Pyramide dunkel“, Gleiten, Reihen, Zeichnen mit Löchern) brauchen nur Welt-Pakete: die Grotte (worlds/hoehle/mitwachsen-mask.ts) und die Innenräume über ihre Ansicht von oben (mitwachsen-inside-2d.ts). Nur sie und Tests importieren es, so landet es nie im Kern der Spielseite und kein Paket kopiert es.',
      from: {
        pathNot: ['^src/scripts/games/worlds/', '^src/scripts/games/mitwachsen-inside-2d\\.ts$', '\\.test\\.ts$'],
      },
      to: { path: '^src/scripts/games/mitwachsen-dark\\.ts$' },
    },
    {
      name: 'switch-is-for-packs',
      severity: 'error',
      comment:
        'Die Elternschalter, wie Pakete sie lesen (mitwachsen-switch.ts, #234 P8: Schlüssel „Höhle und Pyramide dunkel“ und „Feine Wände drinnen“, Lesen an der Spielfläche, sonst einmal aus dem Speicher), brauchen nur das gemeinsame Dunkel (mitwachsen-dark.ts), die Ansichten drinnen (mitwachsen-inside-2d.ts, mitwachsen-inside-3d.ts) und Welt-Pakete. So hängt die 3D-Ansicht drinnen weder an der 2D-Ansicht noch am Zeichnen des Dunkels, und der Kern (das Menü hat eigene Schlüssel, ein Test hält sie gleich) lädt es nie.',
      from: {
        pathNot: [
          '^src/scripts/games/worlds/',
          '^src/scripts/games/mitwachsen-(dark|inside-2d|inside-3d)\\.ts$',
          '\\.test\\.ts$',
        ],
      },
      to: { path: '^src/scripts/games/mitwachsen-switch\\.ts$' },
    },
    {
      name: 'fire-is-for-packs',
      severity: 'error',
      comment:
        'Feuer-Bausteine (mitwachsen-fire.ts, #217 Aufgabe 11: Flammenzunge, Funke, Glutfunke, Wiegen, Farben je Welt) brauchen nur Welt-Pakete: die Lava-Welt (Glutbäume, Kochtopfberg, Antworten) und die Feuerschalen der Wüste. Nur Pakete und Tests importieren sie, so landen sie nie im Kern der Spielseite; ein Paket importiert dafür kein anderes (world-packs-stay-apart).',
      from: { pathNot: ['^src/scripts/games/worlds/', '\\.test\\.ts$'] },
      to: { path: '^src/scripts/games/mitwachsen-fire\\.ts$' },
    },
    {
      name: 'home-roof-is-for-packs',
      severity: 'error',
      comment:
        'Gemeinsame Zeichenteile der Zuhause in den Welten (mitwachsen-home-roof.ts: Dach in Stufen `steppedRoof`, Krone einer Palme `palmCrown`; seit #235 W4 aus dem Zelt der Wüste gezogen, damit das Pfahlhaus der Wasserwelt es ohne Kopie nutzt) brauchen nur Welt-Pakete: Nur Pakete und Tests importieren es, so landet es nie im Kern der Spielseite.',
      from: { pathNot: ['^src/scripts/games/worlds/', '\\.test\\.ts$'] },
      to: { path: '^src/scripts/games/mitwachsen-home-roof\\.ts$' },
    },
    {
      name: 'meet-is-for-packs',
      severity: 'error',
      comment:
        'Die Begegnung mit den Tieren einer Welt (mitwachsen-meet.ts, #235 W5: Glitzi führt zu jeder Art, bis ein Tier von ihr getroffen ist, `meetSights`; ihr leiser Ruf `meetScoreOf`; der Klang des ersten Treffens `FRIEND_SCORE`; bis dahin je eine Kopie in Lava-, Wald- und Wüstenwelt, Umbau in #286) braucht nur Welt-Pakete: Nur Pakete und Tests importieren es, so landet es nie im Kern der Spielseite; ein Paket importiert dafür kein anderes (world-packs-stay-apart).',
      from: { pathNot: ['^src/scripts/games/worlds/', '\\.test\\.ts$'] },
      to: { path: '^src/scripts/games/mitwachsen-meet\\.ts$' },
    },
    {
      name: 'ride-kit-is-for-packs',
      severity: 'error',
      comment:
        'Was alle Fahrzeuge teilen (mitwachsen-ride-kit.ts: Zeiten, Halte, wo ein Fahrzeug steht; mitwachsen-ride-save.ts: Spielstand packs.fahrt; mitwachsen-ride-toots.ts: alle tuten zum Fest; mitwachsen-ride-stand.ts: Stellplätze am Portalstein, Glutballon und Traktor; mitwachsen-ride-sled.ts: wo der Schlitten auf der Lichtung fährt, hält und wartet, für den Traktor; seit #235 W10a mitwachsen-ride-ground.ts: der Weg eines Bodenfahrzeugs einer Welt, `groundOf`, und mitwachsen-ride-tor.ts: seine Fahrt der Öffnung von jedem Bett, `torOf`, aus dem Sandsegler gezogen, damit das Muschelboot der Wasserwelt sie ohne Kopie nutzt; seit #235 W7 mitwachsen-ride-slide.ts: die Fahrt einer Rutsche nur bergab, `slideRun`, aus der Dünenrutsche gezogen, für die Muschelrutsche der Wasserwelt; seit #298 PZ8 mitwachsen-ride-slide-look.ts: das Bild einer Rutsche, Rinne `slideTrough`, Fahrzeug `slideBoat`, Landeplatz `padBoxes`, aus der Muschelrutsche gezogen, damit die Hutrutsche des Pilzwalds sie ohne Kopie nutzt; seit #235 W8 mitwachsen-ride-loop.ts: die Rundfahrt mit Halten einer Welt, `haltLoop`, samt Glocke am Halt und Bild der Ereignisse, aus der Dattelbahn gezogen, damit das Glasbodenboot der Wasserwelt sie ohne Kopie nutzt; seit #235 W10b mitwachsen-ride-pendel.ts: das Pendel eines Bodenfahrzeugs zwischen seiner Welt und der Lichtung, `pendelOf`, samt der Reihenfolge der Halte am Portalstein, aus dem Sandsegler gezogen, für das Muschelboot; seit #298 PZ10 mitwachsen-ride-pendel-look.ts: wo ein Pendel im Bild steht, `pendelPose`, aus dem Muschelboot gezogen, damit Schnirkel des Pilzwalds es ohne Kopie nutzt; seit #298 PZ9 mitwachsen-ride-spin.ts: die Fahrart „drehen am Ort“, `spinRoute`, für das Pilzkarussell; seit #298 PZ11 mitwachsen-ride-tor-vehicle.ts: das Fahrzeug der Öffnung mit seinem Boten am Bett, `torVehicle`, aus dem Muschelboot gezogen, damit Schnirkel es ohne Kopie nutzt; seit #352 F5 mitwachsen-ride-loop-look.ts: das Bild einer Rundfahrt mit Halten, `loopSpot` und die Spur `loopTrack`, aus der Dattelbahn gezogen, damit die Schneckenbahn des Pilzwalds es ohne Kopie nutzt) brauchen nur Pakete: die Fahr-Engine (worlds/fahrt/) und das Bild jedes Fahrzeugs (Schlitten in worlds/eis/, Zug in worlds/bahn/). Nur Pakete und Tests importieren es, so landet es nie im Kern der Spielseite; die Fahr-Engine selbst kennt kein Fahrzeug (world-packs-stay-apart).',
      from: {
        pathNot: [
          '^src/scripts/games/worlds/',
          '\\.test\\.ts$',
          '^src/scripts/games/mitwachsen-ride-(kit|toots|stand|sled|ground|tor|tor-vehicle|slide|slide-look|loop|loop-look|pendel|pendel-look|spin)\\.ts$',
          '^src/scripts/games/test-bogen-guard\\.ts$',
        ],
      },
      to: {
        path: '^src/scripts/games/mitwachsen-ride-(kit|save|toots|stand|sled|ground|tor|tor-vehicle|slide|slide-look|loop|loop-look|pendel|pendel-look|spin)\\.ts$',
      },
    },
    {
      name: 'turn-lives-in-3d',
      severity: 'error',
      comment:
        'Die Drehung zur Torfront (mitwachsen-turn.ts: Feder, Pendeln, Heranrücken, Blinzeln; eingebaut in mitwachsen-turn-3d.ts) braucht nur die 3D-Ansicht und liegt in einem eigenen Chunk, den sie nachlädt (mitwachsen-turn-3d.<hash>.js), nie im Kern. Kern und Welt-Pakete nutzen nur den winzigen Takt mitwachsen-turn-pace.ts; was sie von der Drehung wissen müssen (Blinzeln, angekommen), fragen sie die 3D-Ansicht.',
      from: { pathNot: ['^src/scripts/games/mitwachsen-(3d|turn-3d)\\.ts$', '\\.test\\.ts$'] },
      to: { path: '^src/scripts/games/mitwachsen-turn(-3d)?\\.ts$' },
    },
    {
      name: 'no-test-in-production',
      severity: 'error',
      comment:
        'Tests und ihre Helfer (test-worlds.ts, test-plates.ts, test-canvas.ts, test-bogen.ts, test-bogen-guard.ts, test-inside-plans.ts, worlds/wald/test-wald-rand.ts) werden nur von Tests importiert (und vom Setup des tiefen Laufs, test-deep-setup.ts; die Maschinerie des Bogen-Guards test-bogen-guard.ts ist selbst Testcode).',
      from: { pathNot: '(\\.test\\.ts|/test-deep-setup\\.ts|/test-bogen-guard\\.ts)$' },
      to: {
        path: '(\\.test\\.ts|/test-(worlds|plates|canvas|bogen|bogen-guard|deep-setup|wald-rand|inside-plans)\\.ts)$',
      },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment: 'Jeder Import muss auflösbar sein (Astro-Module wie astro:content ausgenommen).',
      from: {},
      to: { couldNotResolve: true, pathNot: '^astro:' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '^(dist|\\.astro)/' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
    // Paket-Unterpfade wie astro/zod über das exports-Feld auflösen
    enhancedResolveOptions: { exportsFields: ['exports'], conditionNames: ['import', 'types', 'default'] },
  },
};
