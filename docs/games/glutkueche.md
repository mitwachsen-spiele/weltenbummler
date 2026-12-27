# Glutküche

Der Geheimort der Lava-Welt, X4 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Die Glutküche“ (Skizzen 7a und 7b). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234), der Garten oben ([garten-oben.md](garten-oben.md), X1) und die Eisgrotte ([eisgrotte.md](eisgrotte.md), X3).

**Status:** Schritt a gebaut (Pläne mit Prüfungen), Schritt b gebaut (Gegend, Ofenklappe am Westfuß des Kochtopfbergs mit den Platten über die Lava, Zone 1 mit Aussehen, Regeln, den Fünkchen und der Topf-Orgel, erste Messung), Schritt c gebaut (Backstube und Speisesaal mit offenen Treppen, Aussehen je Zone, den Fünkchen im Aschenest und auf den Bänken und der Mühle der Mühlenkammer), alles hinter dem eigenen Schalter `GLUTKUECHE_LIVE` (aus): Für Jonas ändert sich nichts. Ansehen mit `?entwickler=lava&innen=1` (mit `&messen=1` die Leiste zum Messen). Es folgen d (Zone 4 mit der Geschichte), e (Feinschliff mit zweiter Messung) und f (Spieltest, beim Vater).

## Aus der Hub-Seite

- Stufe 4, XL, über die Schulter. Heller und wärmer als der Krater, wie ein Bauernhaus am Abend: Honig, Cremekacheln, Terrakotta, Kupfer, im Gang warme Lichtinseln. Glut nur hinter Ofenglas und unter dem Kessel, Jonas fasst nie Feuer an. Blubbern nur ab und zu, keine Küchenuhr, kein „Pling, fertig“.
- Hinein: Ist die Lava-Leiste voll und Jonas hat geschlafen, liegt morgens Pünktchen mit einem Kochlöffel am Bett. Ein kurzer Weg aus erkalteten Basaltplatten legt sich zur Insel; die runde Ofenklappe am Fuß des Kochtopfbergs ist die Tür, halb offen mit warmem Licht, der Griff golden.
- Vier Zonen, ein Haus mit Stockwerken, dazwischen je eine kurze Treppe mit Abblenden. Hauptweg 1 bis 9, Nebenräume B bis G, Bett A, Geheimweg H.
- Bett drinnen: die Gästestube (A) mit Oma Glimms Ofenbett gleich hinter der Ofenklappe. Mond-Knopf, Aufwachen und Neustart dort.
- Die Geschichte: Der Kochtopfberg hat Geburtstag. Jonas holt aus jeder Zone etwas (Beeren, einen Keks, ein Glas), auf dem goldenen Kochplatz kommt alles in den Kessel, jede Mischung klappt; dann pustet der Berg einen bunten Ring, und im Speisesaal gehen alle Lampen an.
- Wesen: Oma Glimm, die Salamanderfrau am Kessel, und die Fünkchen. Sie antworten und bleiben an ihrem Platz; gesammelt wird keins. Pünktchen wartet draußen.
- Kamera: Kein Weg um den Kessel. Vom Gang kommt Jonas gerade auf den goldenen Kochplatz zu; steht er darauf, dreht sich die Kamera in etwa einer halben Sekunde sanft zum Topf und bleibt dort, zurück mit dem Wendepfeil. Im Speisesaal geht der Weg an der Tafel entlang, nicht um sie herum.

## Schritt a: Pläne mit Prüfungen

Daten im eigenen Paket des Orts `src/scripts/games/worlds/glutkueche/mitwachsen-glutkueche.ts` (wie `worlds/garten/` und `worlds/eisgrotte/`), Tests in `mitwachsen-glutkueche.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts` und `mitwachsen-inside-zonen.ts` und das Werkzeug `src/scripts/games/test-inside-plans.ts`. Dort ist neu und neutral (unten, „Verallgemeinert“): Stücke in der Wand, feste Stücke ohne Weg rundherum, Spitzkehren und der Geheimweg in Zahlen.

### Die vier Zonen

Lage im Platz der Glutküche an der Stelle weit weg (`FAR_SLOTS.glutkueche`, 120 × 100), mindestens 3 Felder Mauerwerk dazwischen (`GLUTKUECHE_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenräume |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Warmer Gang (`warmgang`) | 28 × 30 | [2, 2] | 269 | 0 | 1 Raum an der Ofenklappe, 2 Gang (3 breit, ein Versatz, mit dem Bild der Durchreiche), 3 Gang mit der Topf-Orgel (4 breit, sieben Töpfe an der Ostseite) | Gästestube (A, Bett `B`), Vorratskammer `R` (B), Gewürzstube `C` (C) |
| 2 Backstube (`backstube`) | 38 × 32 | [33, 2] | 559 | 1, 0 | 4 Mehlgang (3 breit, ein Versatz), 5 die runde Backstube mit dem Plätzchen-Ofen | Mühlenkammer `D` (D), Aschenest `E` (E) |
| 3 Speisesaal (`speisesaal`) | 41 × 35 | [2, 37] | 641 | 0, 1 | 6 Aufgang aus dem Block (3 breit), 7 der Saal mit der langen Tafel | Teestube `F` (F) |
| 4 Küchenhalle (`kuechenhalle`) | 42 × 28 | [46, 37] | 666 | 1, 0 | 8 Gang aus dem Block (3 breit), 9 die Halle mit dem Kochplatz am Kessel | Blasebalgkammer `G` (G) |

Zusammen **2 135 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite für die Glutküche: 2 000 bis 2 600).

Zeichen, begehbar: `.` Boden, `T` Tür (die Ofenklappe), `U`, `V`, `W` Treppen zwischen den Zonen, `1` bis `9` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), die Funde `R`, `C`, `D`, `E`, `F`, `G` (die Buchstaben der Skizze, nur die Vorratskammer heißt `R`, weil `B` das Bett ist), `o` Boden unter einem Topf der Topf-Orgel (`TOPF`), `p` die Trittplatte vor dem Plätzchen-Ofen (`TRITT`), `k` der goldene Kochplatz (`KOCHPLATZ`), `B` das Ofenbett (fest gebaut wie in der Pyramide). Nicht begehbar: `#` Wand, `O` Plätzchen-Ofen in der Wand (`OFEN`), `X` der Kessel 4 × 3 (`KESSEL`), `S` Oma Glimms Ofenbank (`OFENBANK`), `L` die lange Tafel (`TAFEL`), `n` die Bänke der Fünkchen (`BANK`), `H` die Durchreiche und `h` ihr Bild drüben im warmen Gang (`DURCH`).

Weitere Daten für die späteren Schritte: `ZUTATEN` (was Jonas je Zone für die Suppe holt und wo sie in den Kessel kommt) und `WESEN` (Oma Glimm auf der Ofenbank, die Fünkchen auf den Bänken und im Aschenest).

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Ofenklappe oder Treppe zurück) zu Fuß erreichbar (`reachInFloor`, `stepsFrom`) |
| Größe | zusammen 2 000 bis 3 000 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), der warme Gang mindestens 250, jede Halle mindestens 500, die gemessenen Zahlen je Zone stehen im Test |
| Gänge 2 breit | jedes begehbare Feld liegt in einem Quadrat 2 × 2 aus begehbaren Feldern (`narrowSpots`); das Bett zählt dabei als fest |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (`PLAN_LIMITS.wayBack`). Gemessen: 27, 30, 30, 30. Darum kommen die Treppen im Speisesaal und in der Küchenhalle in einem Block unter der Mitte an, und die Hallen sind rund gewölbt |
| Rampen | Höhen bis 1, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), jede Rampe eine einzelne Stufe zwischen zwei ebenen Stücken (`rampProblems`) |
| Ein Haus mit Stockwerken | auf dem Hauptweg jeder Zone geht es nur in eine Richtung, je eine Stufe: warmer Gang eben, Backstube hinab (1 → 0), Speisesaal hinauf (0 → 1), Küchenhalle hinab (1 → 0) |
| Keine Spitzkehre | der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher (`turnsBack`) |
| Gänge und Räume | Gang (2), Mehlgang (4), Aufgang (6) und Gang (8) 3 breit, der Gang mit der Topf-Orgel (3) 4 breit; je Zone mindestens 5 Felder Gang am Hauptweg; die Räume 1, 5, 7, 9 mindestens 6 breit |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Tür, Treppen, Bett, die 9) höchstens 6 Felder tief und mit ihrem Fund am Ende; jeder Fund in einer Sackgasse; Vorratskammer und Gewürzstube im warmen Gang, Mühlenkammer und Aschenest in der Backstube, Teestube im Saal, Blasebalgkammer in der Halle |
| Höchstens eine Abzweigung je Raum | Hub-Seite, Verlaufen: jeder Raum 1 bis 9 hat höchstens einen Nebenraum (`branchesPerRoom`: der Raum eines Merkfelds ist, was ohne die Nebenräume zusammenhängend so breit ist wie das Merkfeld, ein Saal breiter als 4, ein Gang höchstens 4; ein Nebenraum zählt für den Raum vor seinem Eingang). Gemessen: Gänge 2 und 3 (ein Gang) die Gewürzstube, 1 die Vorratskammer, 4 die Mühlenkammer, 5 das Aschenest, 7 die Teestube, 9 die Blasebalgkammer |
| Treppen | Paare `U` Gang–Backstube, `V` Backstube–Speisesaal, `W` Speisesaal–Küchenhalle, je 2 breit mit Absatz (`stairProblems`) |
| Hauptweg 1 bis 9 | jeder Raum genau einmal: 1–3 im warmen Gang, 4–5 in der Backstube, 6–7 im Speisesaal, 8–9 in der Küchenhalle, in jeder Zone weiter weg vom Übergang zurück |
| Das nächste Ziel vorn | vom Absatz jedes Eingangs sieht man gerade zur Treppe tiefer hinein, in der Küchenhalle zum Kessel (`inSight`) |
| Bett | genau ein Bett, im warmen Gang; `buildInside` mit `bed: 'drinnen'` baut alle vier Zonen in den Platz weit weg (nur Felder des Platzes, ganz, das Bett darin), mit `bed: 'draussen'` wäre es ein Fehler. Ringsum ums Bett Boden, höchstens 5 Schritte hinter der Ofenklappe (gemessen 5), der Hauptweg führt nie durch den Ring ums Bett |
| Tür und Raus | die Ofenklappe nur im warmen Gang, 2 Felder nebeneinander am Rand, dahinter Wand, davor der Raum an der Klappe (1) höchstens 8 Schritte weit; jede Zone hängt über ihre Treppe zurück an der Tür (`wayBack`), der Weg drinnen kennt Tür und alle Treppen in beide Richtungen |
| Geheimweg | genau einer: die Durchreiche `H` in der geraden Ostwand der Küchenhalle, 2 Felder, davor je ein Feld Boden, dahinter nichts Begehbares, höchstens 30 Schritte von der Ankunft. Drüben steht Jonas im Gang (2) des warmen Gangs auf Boden vor dem Bild `h`, den Blick in den Gang, höchstens 15 Schritte bis zur Ofenklappe und zum Bett. Er spart den Weg zurück durch alle Zonen (Test: über 80 Schritte). Gleich neben der Reihe davor ein Feld Boden für den Wegweiser mit dem Bett (#255 K3) |
| Kochplatz | der Kessel 4 × 3 an der Rückwand der Küchenhalle (`leansOnWall`: kein Weg um ihn herum), Oma Glimms Ofenbank daneben an der Wand; der goldene Kochplatz 2 × 2 gleich vor dem Kessel, schmaler als er, vom Absatz der Treppe in derselben Spalte geradeaus erreicht, der ganze Hauptweg der Halle in einer Spalte |
| Tafel | die lange Tafel (2 breit, mindestens 8 lang, in der Richtung des Wegs) lehnt an der Wand, kein Weg um sie herum; mindestens 12 Bänke für die Fünkchen gleich daneben, jede mit Boden davor; der Hauptweg geht neben ihr her |
| Topf-Orgel | sieben Töpfe nur im Gang (3), in einer Reihe längs der Ostwand (rechts, wenn Jonas nach Norden geht), in ungleichen Abständen (nie im Takt) |
| Plätzchen-Ofen | 2 Felder in der Wand der Backstube, nur von einer Seite zu sehen, die Trittplatte 2 Felder gleich davor |
| Geschichte und Wesen | aus jeder der ersten drei Zonen eine Zutat (`ZUTATEN`), in der Küchenhalle der Kochplatz; zwei Wesen (`WESEN`) mit ihren Plätzen im Plan |

### Verallgemeinert

Statt die Prüfungen der Eisgrotte zu kopieren, sind die allgemeinen Teile ins neutrale Werkzeug `test-inside-plans.ts` gewandert (`planTools`):

- `inWallProblems`: ein Stück in der Wand (Fenster der Eisgrotte, Plätzchen-Ofen, Durchreiche) hängt zusammen, ist nur von einer Seite zu sehen, davor Boden, dahinter nichts.
- `leansOnWall`: ein festes Stück (Kessel, Tafel) berührt über die acht Nachbarn die Außenwand; dann führt kein Weg rundherum.
- `turnsBack`: wo ein Weg seinem Anfang wieder näher kommt (Spitzkehre), unabhängig von der Himmelsrichtung.
- `secretWay`: der Geheimweg in Zahlen (Wand, Bild drüben, Blick, Schritte von der Ankunft, zur Tür und zum Bett drüben, der Weg zu Fuß zurück über die Zonen, Platz für den Wegweiser).
- `branchesPerRoom`: wie viele Nebenräume von jedem Raum mit Merkfeld abgehen (Hub-Seite: „höchstens eine Abzweigung je Raum“); nur ganze Sackgassen zählen, nicht jede Engstelle darin.

Die Eisgrotte nutzt `inWallProblems` und `secretWay` jetzt auch (ihre Zahlen bleiben); der Garten oben hat keine Geheimwand und bleibt, wie er ist.

### Wo der Plan offen war, nächstliegend gewählt

- **Nebenräume je Zone:** wie in Skizze 7b: Gästestube (A), Vorratskammer (B) und Gewürzstube (C) im warmen Gang, die Gewürzstube rechts vom Gang (2) gegenüber der Vorratskammer; Mühlenkammer (D) und Aschenest (E) an der Backstube; Teestube (F) am Speisesaal; Blasebalgkammer (G) in der Küchenhalle beim Kessel. Die Geschichte („aus jeder Zone etwas“) geht so auch: Das Glas für den Saal kommt aus der Teestube. Die Vorratskammer hängt am Raum an der Ofenklappe (1), nicht am Gang (2), damit jeder Raum höchstens eine Abzweigung hat.
- **Zwei Wesen:** Die Hub-Seite nennt zwei (Oma Glimm, die Fünkchen); das Issue erlaubt 2 bis 4. Es bleibt bei den zweien der Hub-Seite.
- **Ankunft im Block:** Damit jedes Feld höchstens 30 Schritte vom Übergang liegt und der Ort trotzdem über 2 000 Felder kommt, kommen die Treppen in Speisesaal und Küchenhalle in einem Block unter der Mitte an (wie im Flockensaal der Eisgrotte). Der Aufgang (6) und der Gang (8) sind die Gänge aus dem Block hinaus.
- **Höhen:** „Eine Treppe tiefer“ und „oben“ sind die Stockwerke (Zonen). In jeder Zone geht der Hauptweg nur in eine Richtung: hinab in die Backstube, hinauf in den Saal, hinab vom Gang (8) in die Halle, so schaut Jonas vom Gang auf den Kessel.
- **Durchreiche drüben:** „Er steht wieder im warmen Gang“: Er kommt im Gang (2) heraus, nicht in der Gästestube; das Bild der Durchreiche sitzt in dessen Ostwand, nah an der Ofenklappe.
- **Topf-Orgel:** Sieben Töpfe hängen über der Ostseite des 4 breiten Gangs (3), rechts, wenn Jonas nach Norden geht, wie Skizze 7a („Rechts hängen sieben Kupfertöpfe an einer Stange“). Die Abstände sind 1 und 2 Felder gemischt, damit sie beim Gehen nicht im Takt klingen.
- **Kochplatz 2 × 2:** schmaler als der Kessel (4 breit), damit der Kessel von jedem Feld des Platzes geradeaus vor Jonas steht und die Kamera nur einen Blick braucht.

## Schritt b: Tür und Zone 1 mit erster Messung

Spec: Abschnitt „Glutküche: Tür und Zone 1 (#255 X4b)“. Alles hinter `GLUTKUECHE_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich, auch mit dem Paket der Glutküche in der Liste (`mitwachsen-glutkueche-live.test.ts`).

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Gegend | `glutkueche` in `REGIONS` (nach der Eisgrotte, vor Wasserwelt und Grotte): in der Lava-Welt (`within`), an der Stelle weit weg (`far`), ohne Tor, Platz und Tiere; das Bett steht drinnen (die Gästestube mit Oma Glimms Ofenbett, eigener Eintrag in `HOMES` wie die Bettkammer der Pyramide) | src/data/games/mitwachsen.ts, mitwachsen-homes.ts |
| Tür am Berg | die runde Ofenklappe am Westfuß der Insel des Kochtopfbergs: zwei Felder der Insel übereinander (`OFENKLAPPE`, im Grundriss [−3, 23] und [−3, 24], in jedem Seed gleich), Blick hinaus nach Westen. Davor der kurze Weg aus erkalteten Basaltplatten vom Westufer über die Lava (`PLATTEN`, 2 breit, 4 lang, auf der Höhe der Lava, hell wie der Rundweg), die letzten zwei sind die Felder vor der Klappe (`porch`). Gelegt ganz zuletzt im Bau der Lava-Welt (`ofenklappeDoors` in `buildLava`, nach allem, was würfelt, wohnt und erreichbar ist), gemeldet als `Kessel.doors.glutkueche`; dann ändern sich draußen genau diese zehn Felder (Test je Seed). Wach nach der Tür-Kette (Stufe 4, über Schlaf) | worlds/lava/mitwachsen-glutkueche-tuer.ts |
| Bild der Tür | ein kleines Ofenhaus aus Terrakotta mit einem Bogen aus Cremekacheln (hell vor dem dunklen Berg), darin die runde Klappe aus Kupfer. Schlafend: zu, kein Licht, der Griff dunkles Kupfer. Wach: Die Klappe steht halb offen (an der linken Angel schräg nach vorn), dahinter warmes Licht in Honig und Creme, davor ein warmer Schimmer auf den Platten, der Griff golden (dort geht man hinein), darüber der weiße Wach-Stern wie an jeder wachen Tür. 2D und 3D dieselben Körper; wo die Klappe sitzt, nimmt das Bild von der Tür, die die Welt gelegt hat (`ofenklappeOf` aus `World.insides`). In 2D legt `platteBox` die Platten als flache Steine hin (Boden auf Höhe 0 zeichnet die Ansicht sonst nicht) | worlds/lava/mitwachsen-glutkueche-tuer-look.ts |
| Kante der Lava | In 2D zeigt Block-Lava jetzt eine Vorderseite, wo davor eine der Platten zur Ofenklappe liegt (`frontBelow`: begehbarer Rundweg-Basalt auf Höhe 0, tiefer als die Lava); sonst schien zwischen Lava und Platten der Himmel durch. Nur vor den Platten, die es ohne Schalter nicht gibt: vor Dampfbank, Saum und Ufer keine Kante (Test: ohne Schalter vor keinem Lavafeld der Lava-Welt, Seeds 1, 42, 7). Die Blasen im Glutsee prüfen dazu die gebaute Welt (`lakeBubbles`): Auf und neben den Platten steigt keine auf | mitwachsen-glut-2d.ts |
| Zone 1 | der warme Gang aus dem Plan in seinem Platz weit weg (`buildGlutkueche`, nur die fertigen Zonen `GLUTKUECHE_BUILT`), mit Oma Glimms Ofenbett (`bed: 'drinnen'`); die Treppe `U` hinab in die Backstube ist bis Schritt c zu (fest, in der Gegend). Felder: Boden aus Terrakotta-Platten (Gelände `basalt`), Wände aus Basalt 2 darüber; das Bild der Durchreiche ist Wand | worlds/glutkueche/mitwachsen-glutkueche-bau.ts |
| Aussehen | Wände aus warmem, dunklem Basalt (Muster `sandstein`, gemauert), am Fuß ein Band aus Cremekacheln mit honigfarbenen Punkten, Boden aus Terrakotta-Platten (Muster `platte` und seine Spielarten) mit Tönen je Feld; kein Dunkel von oben, warmes Grundlicht wie in einem Bauernhaus am Abend, Lampen hinter Glas an den Wänden (die neutralen Lichtinseln, alle 5 Felder). Note je Raum (`GLUTKUECHE_NOTES`, `ortOf`): Raum an der Klappe Honig, Gang (2) Terrakotta, Gang mit der Topf-Orgel etwas dunkler, Gästestube rosig, Vorratskammer und Gewürzstube heller. Dinge: die Ofenklappe von innen (eine runde Öffnung mit dem warmen Schein des Kraters, die Klappe halb offen, ringsum Kacheln), die Treppe hinab zu (eine Holztür mit Kupferbeschlägen und einem runden Fensterchen, durch das warmes Licht fällt), Oma Glimms Ofenbett (eine Bank aus Cremekacheln, rot bezogen, am Kopfende der gekachelte Ofen mit einem Fenster aus Ofenglas, hinter dem Glut glimmt), die Stange der Topf-Orgel über der Ostseite des Gangs (3), das Bild der Durchreiche (eine Holzklappe mit Kupferband im Kachelrahmen, dort kommt in Schritt e der Geheimweg an), ein Regal mit Beeren und Glutpilzen in der Vorratskammer, eins mit bunten Gläsern in der Gewürzstube, an den Wänden Kochlöffel, Kupferschalen und Kräuterbündel. Kein Gold | worlds/glutkueche/mitwachsen-glutkueche-look.ts |
| Erstes Wesen | die Fünkchen: drei dösen in der Gästestube auf ihren Aschekissen an Nord- und Ostwand, gegenüber dem Ofenbett (Plan 22/20, 25/20, 26/23), kleine Flammen in Orange und Honig mit einem hellen Schopf, nicht alle gleich groß; sie glimmen sacht. Schein (`halo`) trägt nur die Spitze, bei der Antwort dazu der helle Kern, nie der Leib: so sehen sie in 2D aus wie in 3D (Farbe und Augen bleiben), nicht wie die Lampen an der Wand. Läuft Jonas in eins, öffnet es die Augen, blinzelt einmal und leuchtet kurz heller (2 s: die Flamme wächst, jede Lage eine Farbstufe heller, ein heller Kern), dazu ein leises, warmes „fff“. Sie bleiben an ihrem Platz (keine Bahn), der Ring ums Bett und der Weg hinein bleiben frei; gesammelt wird nie | worlds/glutkueche/mitwachsen-glutkueche-wesen.ts, -wesen-look.ts |
| Topf-Orgel | die sieben Kupfertöpfe hängen an Haken unter der Stange über den Feldern `o` (Unterkante 1,55 über dem Boden, Jonas geht darunter durch). Tritt Jonas unter einen Topf, schwingt er sacht aus und klingt tief und warm, einmal je Darunter-Gehen (neutral `steppedOn` wie die Eiszapfen der Eisgrotte); von Süden nach Norden steigen die Töne, in ungleichen Abständen, nie im Takt | worlds/glutkueche/mitwachsen-glutkueche-wesen.ts, -wesen-look.ts |
| Raus, Mond-Knopf | neutral wie in der Pyramide: Raus aus jedem Feld auf die Platten vor der Klappe; der Mond-Knopf bringt Jonas am Abend in Oma Glimms Ofenbett, dort schläft und wacht er | mitwachsen-inside-rules.ts |
| Blick hinein | `?entwickler=lava&innen=1`: Lava-Welt und Glutküche kommen, Jonas wacht im Ofenbett auf, die Klappe ist wach (Stufe 4 nur im Arbeitsspeicher), gespeichert wird nichts. Mit `&messen=1` die Leiste zum Messen auf dem Tablet | mitwachsen-dev.ts (unverändert, gilt für jeden Ort) |

Nichts Neues im Neutralen drinnen: Treppen in Schritten, Felder und Räume vom Plan, Wesen vom Plan und `steppedOn` kamen mit Garten oben und Eisgrotte und reichen. Neu und allgemein ist nur die Kante der Block-Lava in 2D (`frontBelow`).

### Alle Töne in der Glutküche (Schritt b)

| Ton | Wann | Noten |
| --- | --- | --- |
| Fünkchen „fff“ | nur als Antwort, wenn Jonas in ein Fünkchen läuft, einmal je Annäherung | G4 leicht fallend, dann C5, Sinus, leise (0,018 und 0,011), zusammen unter 0,3 s |
| Topf der Topf-Orgel | nur als Antwort, wenn Jonas unter einen Topf tritt, einmal je Darunter-Gehen | je Topf ein Ton von C3 (Süden) bis D4 (Norden): C3, D3, E3, G3, A3, C4, D4, Sinus 0,9 s (0,032) mit leiser Oktave darüber (0,008) |

Die Ofenklappe hat in Schritt b keinen eigenen Ton: Wach geht es beim Hineinlaufen gleich hinein (das Abblenden mit dem Ton der Tür, neutral), schlafend stößt Jonas sanft an. Blubbern nur ab und zu und die Töne der Tür kommen mit den späteren Schritten.

### Erste Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, gemessen auf dem Stand dieses Schritts (auf feat/255-glut-a vom 26.12.2026), `taskset -c 0,1`, `ORT=glutkueche node scripts/measure-inside.ts` (die allgemeine Messung der Orte). Die echten Zahlen kommen vom Tablet. Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Raum an der Klappe Stand / Gehen | Gang (2) Stand / Gehen | Gang mit der Topf-Orgel Stand / Gehen | Gästestube Stand / Gehen |
| --- | --- | ---: | ---: | ---: | ---: |
| 3D über der Schulter | fein | 15,5 / 13,5 | 9,3 / 10,8 | 12,7 / 12,0 | 12,0 / 10,5 |
| 3D über der Schulter | einfach | 37,7 / 33,7 | 24,3 / 30,5 | 32,9 / 28,7 | 32,9 / 25,3 |
| 2D von oben | fein | 59,9 / 59,9 (0,9 ms je Bild) | 59,8 / 59,8 (1,2 ms) | 59,9 / 59,9 (1,2 ms) | 59,8 / 59,9 (1,0 ms) |

Zeichenaufrufe in 3D: im Mittel 25 bis 49 je Bild, höchstens 101 (im Gehen am Gang mit der Topf-Orgel, wenn die Wände neu geschnitten werden). Zum Vergleich die Eisgrotte in Schritt b im selben Container: fein 11,4 / 10,8 am Spalt, 8,1 / 9,9 im Eisgang, 17,2 / 14,4 in der Krümel-Kammer. Der warme Gang liegt gleichauf: im schmalen Gang (2) am langsamsten (die Kamera steht steil, viele Wände im Bild), im Raum an der Klappe am schnellsten. Die feinen Wände kosten in 3D im Container wie überall gut die Hälfte bis zwei Drittel der Bildrate; „Feine Wände drinnen: aus“ ist der Rückfall. Auf dem Tablet misst der Vater mit `?entwickler=lava&innen=1&messen=1` (Anleitung wie [eisgrotte-messen.md](eisgrotte-messen.md), die Stellen: Raum an der Klappe, Gang (2), Gang mit der Topf-Orgel, Gästestube).

### Wo der Plan offen war, nächstliegend gewählt

- **Die Klappe am Westfuß, nicht vorn:** Vorn auf der Insel, zum Bett hin, fällt der Lavafall des Kochtopfbergs in den See; dort sitzt keine Tür (Jonas fasst nie Feuer an). Am Westfuß ist die Insel gerade, und das Westufer ist über den Rundweg schnell erreicht. Die Platten sind 4 Felder lang („ein kurzer Weg“).
- **Die Platten liegen auf der Höhe der Lava, das Topfboot gleitet darüber:** Die Runde des Topfboots führt einmal um die Insel, jeder Weg vom Ufer zur Insel kreuzt sie. Lägen die Platten eine Stufe höher (wie der Saum), führe das Boot durch sie hindurch; so gleitet es flach über sie hinweg (die Prüfung, dass kein Fahrzeug unter eine Oberfläche fährt, bleibt auch mit dem Schalter erfüllt). Jonas geht von Ufer und Insel eine Stufe hinab auf die Platten, wie in eine flache Rinne; die Lava daneben zeigt ihre Kante.
- **Platten und Klappe stehen, sobald der Schalter an ist; die Klappe schläft dann:** wie Spalt und Wurzeltreppe; die Felder einer Welt hängen nicht am Spielstand. Dass sich die Platten am Morgen „hinlegen“ (Pünktchen klopft dreimal), kommt mit dem Feinschliff (Schritt e), mit der Bedingung „Lava-Leiste voll“ und Pünktchen mit dem Kochlöffel am Bett; bis dahin wacht die Klappe nach der Tür-Kette (K2).
- **Das erste Wesen sind die Fünkchen in der Gästestube:** Die Hub-Seite setzt im warmen Gang kein Wesen; die Fünkchen dösen „auf den Bänken im Speisesaal und im Aschenest“, Oma Glimm am Kessel. Am nächsten liegen die Fünkchen bei Oma Glimms warmem Ofenbett (wie die Tropfis an der Quelle im Garten oben); Bänke und Aschenest bekommen ihre mit den Zonen 2 und 3, Oma Glimm kommt mit der Küchenhalle.
- **Die Topf-Orgel klingt schon:** Sie steht im warmen Gang und ist „Was Jonas tut“ in Zone 1; gebaut mit den neutralen Regeln der Eiszapfen. Sie ist kein Wesen der Hub-Seite und wird nie gesammelt.
- **Die Treppe hinab ist bis Schritt c zu:** eine kleine Holztür mit Kupferbeschlag und warmem Licht im Fensterchen, gegen die man sanft stößt, statt ins Leere zu führen.
- **Holen nur im Blick hinein:** Wie die Pakete von Pyramide, Garten und Eisgrotte holt das Spiel das Paket der Glutküche nie von selbst; das Holen bei wacher Klappe kommt mit dem Freischalten.

## Schritt c: Zonen 2 und 3

Spec: Abschnitt „Glutküche: Zonen 2 und 3 (#255 X4c)“. Alles hinter `GLUTKUECHE_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich (`mitwachsen-glutkueche-live.test.ts`). Tests: `worlds/glutkueche/mitwachsen-glutkueche-zonen.test.ts`.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | `GLUTKUECHE_BUILT` hat jetzt warmen Gang, Backstube und Speisesaal. Die Treppen `U` (hinab in die Backstube) und `V` (hinauf in den Saal) sind offen: 8 Treppen-Felder, kurzes Abblenden wie jede Treppe drinnen. `W` hinauf in die Küchenhalle bleibt bis Schritt d zu (die kleine Holztür). Die lange Tafel `L` und die Bänke `n` liegen fest in der Gegend auf der Höhe des Saals (`IM_SAAL`, `SAAL_STUFE`: der Baukasten gibt einem festen Stück die Höhe seiner begehbaren Nachbarn, die Mitte der 2 breiten Tafel hat keine), der Plätzchen-Ofen `O` ist Wand, die Trittplatte `p` Boden | worlds/glutkueche/mitwachsen-glutkueche-bau.ts, mitwachsen-glutkueche.ts |
| Aussehen | Note je Raum (`ortOf` mit Zone): die Backstube mehlig hell (Mehlgang wie bestäubt, die runde Backstube am hellsten, die Mühlenkammer holzig, das Aschenest grau), der Speisesaal in Honig und Holz (Aufgang Terrakotta, Saal honiggelb, Teestube rosig); jede Zone mit eigenen Bändern, alle Böden warm, kein Gold. Dinge: offene Treppen mit Kanten aus Kupfer und Pfosten aus Holz mit Kupferkappe; der Plätzchen-Ofen gekachelt in der Nordwand der Backstube, ein rundes Fenster aus Ofenglas über beide Felder mit Glut dahinter (flach an der Wand: Glut nur hinter Glas), ein Bogen aus Kupfer; davor die Trittplatte aus Kacheln mit Kupferrand, flach im Boden; das Aschenest als graue Mulde mit niedrigem Rand; die lange Tafel aus Holz mit Tischtuch, Tellern und Bechern, die Bänke daneben, darüber drei Hängelampen an einer Schnur (aus: Creme ohne Schein, über Jonas' Kopf); in der Teestube ein Regal mit bunten Teegläsern und einer Kupferkanne; an den Wänden der Backstube Mehlsäcke und Backbleche, im Saal Krüge und Tellerborde | worlds/glutkueche/mitwachsen-glutkueche-look.ts |
| Fünkchen | wie in der Gästestube (Art `fuenkchen`, „fff“), dazu zwei kleine im Aschenest (eins auf dem Fund `E`) und sechs auf den Bänken an der Tafel: vier auf der Ostbank am Weg (Plan Spalte 14, Zeilen 8, 10, 13, 16, ungleiche Abstände), zwei auf der Westbank (Spalte 11, Zeilen 12 und 15), mit dem Blick von der Tafel weg. Auf einer Bank sitzt ein Fünkchen auf dem Sitz (`SAAL_MOEBEL.bench`). Sie bleiben an ihrem Platz, keins steht auf dem Hauptweg, vor einer Treppe oder auf der Trittplatte | worlds/glutkueche/mitwachsen-glutkueche-wesen.ts, -wesen-look.ts |
| Mühle | die kleine Mühle der Mühlenkammer (Hub-Seite: „deren kleine Mühle sich dreht, wenn Jonas hineinläuft“): ein Holzbock mit zwei runden Mühlsteinen, oben ein Trichter, eine Kurbel, daneben ein Mehlsack, an der Wand am Ende der Kammer auf dem Fund `D` und dem Feld daneben. Läuft Jonas hinein, dreht sich die Kurbel zweimal herum (vier Stellungen je Runde), vorn stäubt ein wenig Mehl, dazu ein leises, hölzernes Klappern. Ein Ding, das antwortet, kein Wesen der Hub-Seite (wie der Krug der Pyramide), mit denselben neutralen Regeln | ebenda |

Nichts Neues im Neutralen: Treppen, Räume und Wesen vom Plan, Wesen mit mehreren Feldern (`more`) und fest auf Bänken gab es schon.

### Alle Töne in der Glutküche (Schritt c)

| Ton | Wann | Noten |
| --- | --- | --- |
| Fünkchen „fff“ | wie in Schritt b, auch im Aschenest und auf den Bänken | wie in Schritt b |
| Topf der Topf-Orgel | wie in Schritt b | wie in Schritt b |
| Mühle | nur als Antwort, wenn Jonas in die Mühle läuft, einmal je Annäherung | drei kurze Sinustöne A3, G3, A3 (0,09 s, 0,016, 0,013, 0,011), nach 0 s, 0,38 s und 1,0 s: ungleiche Abstände, nie im Takt |

Die Treppen klingen wie jede Treppe drinnen (neutral). Nichts meldet sich von selbst.

### Messung (Container, Schritt c)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, auf dem Stand dieses Schritts (27.12.2026), `taskset -c 0,1`, `ORT=glutkueche SPOTS=backstube,saal node scripts/measure-inside.ts`. Die Stellen: mitten in der runden Backstube (Plan der Backstube 18, 12, Blick zum Plätzchen-Ofen) und im Saal neben der Tafel (Plan des Saals 17, 18, Blick die Tafel entlang mit den Fünkchen). Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Backstube Stand / Gehen | Saal an der Tafel Stand / Gehen |
| --- | --- | ---: | ---: |
| 3D über der Schulter | fein | 21,2 / 11,8 | 9,0 / 9,8 |
| 3D über der Schulter | einfach | 58,9 / 29,7 | 29,1 / 32,0 |
| 2D von oben | fein | 59,9 / 59,9 (1,4 ms je Bild) | 59,8 / 59,8 (1,5 ms) |

Zeichenaufrufe in 3D: im Stand 24 (Backstube) und 35 (Saal), im Gehen bis 128 (in der Backstube, wenn die Wände neu geschnitten werden). Der Saal liegt mit den feinen Wänden gleichauf mit dem Gang (2) des warmen Gangs (9,3 / 10,8) und dem Eissee der Eisgrotte (8,0 / 8,4): viel Tafel, Bänke, Teller und acht Körper im Bild. Mit einfachen Wänden um 30. Die echten Zahlen kommen vom Tablet (`?entwickler=lava&innen=1&messen=1`, die neuen Stellen: Backstube, Saal an der Tafel).

**Bundle:** „Welt-Paket Glutküche“ gemessen 75,5 KB, über der Grenze von 74,1 KB; die Grenze steigt nach der Regel auf gemessen + 10 % (83,1 KB). Vorab gespeichert 1 744,6 von 1 796,6 KiB (ohne Three.js), nur noch 2,9 % Luft; nach der Regel steigt die Grenze auf gemessen + 10 % (1 919,1 KiB). Die Lava-Welt bleibt, wie sie ist.

### Wo der Plan offen war, nächstliegend gewählt

- **Backen kommt mit der Geschichte:** Die Hub-Seite lässt den Plätzchen-Ofen auf der Trittplatte nach 3 bis 4 Sekunden einen leuchtenden Keks backen, der ins Album kommt und den die Feuerwesen draußen bekommen. Das ist Geschichte und Spielstand (Schritt d: Holen und Tragen, Fortschritt). In Schritt c stehen Ofen und Trittplatte schon da, die Platte noch ohne Gold (Gold nur für Aktionen); sie wird mit dem Backen golden.
- **Die Lampen im Saal sind aus:** „im Speisesaal gehen alle Lampen an“ ist das Ende der Geschichte. Die drei Hängelampen über der Tafel hängen schon, noch ohne Schein; hell ist der Saal trotzdem durch die neutralen Lampen hinter Glas an den Wänden.
- **Die Mühle antwortet beim Hineinlaufen in sie:** „dreht sich, wenn Jonas hineinläuft“; wie bei jedem Wesen drinnen antwortet sie, wenn Jonas in sie hineinläuft (am Ende der Kammer), einmal je Annäherung. Sie hält die zwei Felder am Ende, wie der Silberfisch der Eisgrotte seinen Fund.
- **Fünkchen auf den Bänken antworten beim Hineinlaufen:** „Läuft Jonas vorbei, blinzelt eins“; wie in der Gästestube (Schritt b) antwortet ein Fünkchen, wenn Jonas in es hineinläuft, also an die Bank tritt, auf der es sitzt. Ein Blinzeln schon beim bloßen Vorbeigehen hätte beim Gang die Tafel entlang viele Antworten hintereinander gebracht, fast im Schritt.
- **Acht Fünkchen:** Die Hub-Seite nennt keine Zahl. Zwei im kleinen Nest, sechs auf den 15 Bänken, damit die Tafel bewohnt aussieht und nicht voll; mehr Körper kosten im Saal Bildrate.
- **Blick der Fünkchen auf den Bänken:** von der Tafel weg in den Saal, so sieht Jonas ihre Gesichter, wenn er an der Tafel entlanggeht.

