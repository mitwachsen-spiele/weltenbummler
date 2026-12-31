# Lichternetz

Der Geheimort des Pilzwalds, X7 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“ (aus #298 dorthin umgezogen), der achte und letzte Ort der Kette. Konzept mit Skizzen: Hub-Seite „Pilzwelt öffnen“ (`pilzwelt.html` im Artefakt „larmic.de und Mitwachsen“), Teil H „Das Lichternetz“ (Skizzen 8 und 9). Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Die Welt darüber: [pilzwelt.md](pilzwelt.md). Vorbilder: die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234) und die gebauten Orte, zuletzt der Biberbau ([biberbau.md](biberbau.md), X6).

**Status:** Schritt a gebaut (Pläne mit Prüfungen und der Platz weit weg). Keine Gegend, keine Hutklappe, kein Schalter, nichts zu sehen: Für Jonas ändert sich nichts. Es folgt b (Hutklappe am Weltenpilz, von außen sichtbar und verschlossen wie jede Tür seit #330, der eigene Schalter `LICHTERNETZ_LIVE` aus, Gegend, Paket, Zone 1 mit erster Messung), dann c bis f wie bei allen Orten.

## Aus der Hub-Seite

- Drinnen Stufe 4, XL, über die Schulter, Moosnest drinnen, der achte Ort der Kette. Unter dem Pilzwald liegt ein Netz aus feinen, leuchtenden Fäden; durch sie sagen sich die Pilze Gute Nacht. Heute sind die Fäden dunkel, weil das Herz des Netzes schläft. Jonas folgt einem kleinen Licht und weckt das Netz Knoten für Knoten.
- Hinein: am Fuß des Weltenpilzes, an der Seite vom Pilzbett, eine runde Hutklappe im Boden. Wach hebt sie sich ein Stück, davor ein goldener Trittstein, darüber der weiße Stern wie bei allen Orten.
- Vier Zonen (Skizze 8), dazwischen ein Übergang mit kurzem Abblenden: 1 Fadengänge (Treppe hinab (1), lange Gänge zwischen Erdwänden mit Wurzeln und dunklen Fäden (2), der erste schlafende Knoten (3); warmes Erdbraun), 2 Knollenkeller (runde Kammern, in denen die Knollos dösen (4), der zweite Knoten zwischen ihnen (5); Rosa-Grau), 3 Lamellensaal (hohe, dünne Wände wie die Lamellen unter einem Pilzhut, durch die Licht in Streifen fällt (6), der dritte Knoten (7); Creme), 4 Herz des Netzes (ein Gang (8) und der runde Schlussraum (9) mit dem großen Fadenknoten und der alten Schleierdame).
- Nebenräume: Wurzelkammer (B) mit einem Schneckenhaus, Knollenlager (C), Lichtfenster (D), durch das man den Tauteich von unten sieht, Sporenkammer (E) mit schwebenden Sporen.
- Bett und Rast: gleich hinter dem Eingang ein Moosnest (A). Mond-Knopf, Aufwachen und Neustart dort.
- Geheimweg (F), genau einer: Im Herz rollt sich ein Vorhang aus Fäden zur Seite, dahinter führt eine kurze Fadenröhre zurück zur Hutklappe. Am Anfang steht derselbe Wegweiser wie auf der Lichtung, mit dem Bild des Betts.
- Die Geschichte: Glimmer hüpft auf einem Faden voraus, Jonas folgt ihm zu drei schlafenden Knoten und läuft hinein. Jeder Knoten wacht auf, ein Faden leuchtet bis ins Herz. Beim dritten öffnet die Schleierdame ihren Schleier wie einen Vorhang, das Herz leuchtet, alle Fäden glimmen. Keine Reihenfolge, kein Zeitdruck; ein Besuch 5 bis 10 Minuten, der ganze Ort 3 bis 5 Besuche.
- Wesen, drei, die es nur hier gibt: Glimmer (eine kleine, warme Lichtperle mit Augen, hüpft voraus und wartet, Jonas folgt ihm, nie umgekehrt), die Knollos (runde, braune Knollen-Wesen, dösen in ihren Kammern, rollen sich um, wenn Jonas vorbeigeht, und kichern), die Schleierdame (ein großer, alter Pilz mit einem Schleier aus feinen Fäden, nickt, gähnt, bleibt immer an ihrem Platz). Die Tiere des Pilzwalds und Schnirkel bleiben draußen an der Klappe; drinnen hilft Glitzi.
- Licht: dämmrig, nie dunkel um Jonas; die Fäden geben Licht, mehr mit jedem geweckten Knoten. Über die Schulter, keine Decke, Wände vorn durchsichtig.
- Andenken draußen: Ist das Herz wach, liegt ein Ring aus leuchtenden Fäden im Moos um den Fuß des Weltenpilzes; er glimmt jede Nacht. Kein Gold.
- Platz: `FERNE` wächst nach Osten um eine Spalte (x 1390 bis 1509), dann ist auch ein achter Platz frei. Nach Westen rückt nichts, kein Tal wird kürzer.
- Größe: XL, vier Zonen, zusammen etwa 1 800 bis 2 400 begehbare Felder, neun Räume am Hauptweg, vier Nebenräume; etwa 55 bis 90 KB im eigenen Paket.

## Schritt a: Pläne mit Prüfungen und der Platz weit weg

### Der Platz weit weg

Die Stelle weit weg (`FERNE` in `src/data/games/mitwachsen-geheimorte.ts`) hatte genau sechs Plätze, alle vergeben. Sie wächst um eine vierte Spalte nach Osten: x 1000 bis **1509** (vorher 1379), y −110 bis 109 wie bisher. Die sechs Plätze von K0 bleiben, wo sie sind (`areaOf` legt die ersten sechs wie bisher in drei Spalten und zwei Reihen, ab dem siebten in die vierte Spalte).

| Platz | Ort | Welt mit der Tür | x | y |
| --- | --- | --- | --- | --- |
| 7 (`FAR_SLOTS.lichternetz`) | Lichternetz | Pilzwald (`pilze`) | 1390–1509 | −105 bis −6 |
| 8 (`areaOf(7)`) | frei | – | 1390–1509 | 5 bis 104 |

Der Platz hat eine Kennung `lichternetz` in `FAR_IDS` (alle Plätze, Typ `FarId`), noch nicht in `GEHEIMORT_IDS` (die Tür-Kette): In die Kette, die Liste der Schalter (`INSIDE_IDS`) und die Orte im Elternmenü (`STAGE_PLACES`) kommt das Lichternetz mit seiner Tür und seinem Schalter in Schritt b. So ändert Schritt a auch für die Eltern nichts. `farSlot` nimmt jeden Platz (`FarId`).

**Gemessen: keine Welt rückt** (`scripts/measure-ferne.ts`, 31.12.2026). Je Seed die Lage der Welt des Kindes, ohne sie zu bauen: jedes Feld der acht Tore, jede Welt mit eigenem Paket (Eis, Grotte, Wolken, Lava, Wald, Wüste, Wasserwelt, Pilzwald) samt Bett und Steg, als Abdruck; einmal vor der Änderung (auf main), einmal danach.

| Was | Seeds 1 bis 900 |
| --- | --- |
| Seeds verglichen | 900 (je 8 Welten samt Toren, Stegen und Betten) |
| **Seeds, in denen etwas rückt** (Abdruck der Lage anders) | **0** |
| Luft bis zur Stelle vorher | mindestens 148 (Seed 367) |
| Luft bis zur Stelle nachher | mindestens 148 (Seed 367) |

Die Stelle wächst nur nach Osten, fort von allen Welten (die am weitesten draußen liegt bei x 852); die Luft zur Stelle misst sich an ihrem Westrand und bleibt gleich. Die Abstands-Tests (`mitwachsen-welten-ferne.test.ts`, `mitwachsen-abstand-ferne.test.ts`, `mitwachsen-abstand-ferne-pilze.test.ts`) prüfen weiter über die Seeds 1–900, mit der größeren Stelle; der Pilzwald steht dort seit PZ0. `FAR_CLEAR` bleibt 100.

### Die vier Zonen

Daten im eigenen Paket des Orts `src/scripts/games/worlds/lichternetz/`: Zeichen, Löcher, Knoten, Glimmers Halte, Funde, Geheimweg und Wesen in `mitwachsen-lichternetz.ts`, die vier Text-Pläne in `mitwachsen-lichternetz-zonen.ts`, Tests in `mitwachsen-lichternetz.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts`, `mitwachsen-inside-zonen.ts` und dem Werkzeug `src/scripts/games/test-inside-plans.ts`, ohne Kopie; nichts musste neu verallgemeinert werden.

Lage im Platz des Lichternetzes (`FAR_SLOTS.lichternetz`, 120 × 100) wie Skizze 8, mindestens 3 Felder dazwischen (`LICHTERNETZ_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenräume |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Fadengänge (`fadengaenge`), unten links | 26 × 32 | [2, 2] | 323 | 1, 0 | 1 der breite Raum an der Hutklappe mit der breiten Treppe hinab, 2 der lange Gang (genau 2 breit, 8 Reihen), 3 der Raum mit dem ersten Knoten | Moosnest (A, Bett `B`) in der Nische rechts neben der Klappe, Wurzelkammer mit dem Schneckenhaus `S` (B) |
| 2 Knollenkeller (`knollenkeller`), unten rechts | 40 × 31 | [31, 2] | 556 | 1, 0 | 4 der Raum zwischen den zwei runden Kammern (breit offen, je drei Mulden der Knollos), 5 die dritte Kammer mit dem zweiten Knoten | Knollenlager `C` (C) am Vorraum |
| 3 Lamellensaal (`lamellensaal`), oben rechts | 39 × 32 | [42, 37] | 658 | 0, 1 | 6 der breite Saal, 7 hinter den Lamellen der Raum mit dem dritten Knoten | Lichtfenster `D` (D) |
| 4 Herz des Netzes (`herz`), oben links | 37 × 29 | [2, 37] | 575 | 0, 1 | 8 der Gang in einem Block unter der Mitte (genau 2 breit, eine Stufe hinauf), 9 der runde Schlussraum mit dem großen Fadenknoten frei in der Mitte | Sporenkammer `E` (E), Fadenvorhang (F) |

Zusammen **2 112 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite: etwa 1 800 bis 2 400; geprüft wird beides zugleich, 2 000 bis 2 400).

Zeichen, begehbar: `.` Boden, `T` Innenseite der Hutklappe, `U`, `V`, `W` die Löcher zwischen den Zonen (kurzes Abblenden), `1` bis `9` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), `k` ein schlafender Knoten (`KNOTEN`, 2 × 2 Boden, Jonas läuft hinein), die Funde `S`, `C`, `D`, `E` (die Buchstaben der Skizze, nur die Wurzelkammer heißt `S` wie ihr Schneckenhaus, weil `B` das Bett ist), `B` das Moosnest (fest gebaut wie in der Pyramide). Nicht begehbar: `#` Erde, `o` eine Mulde in der Wand, in der ein Knollo döst (`MULDE`), `l` eine Lamelle (`LAMELLE`, dünne Wand frei im Saal), `G` der große Fadenknoten (`HERZKNOTEN`), `Q` die Schleierdame (`SCHLEIERDAME`), `F` der Fadenvorhang und `f` drüben an der Hutklappe das Ende der Fadenröhre (`VORHANG`).

Weitere Daten für die späteren Schritte: `KNOTEN_RAUM` (in welchem Raum jeder Zone ein Knoten liegt: 3, 5, 7), `GLIMMER_HALTE` (wo Glimmer je Zone wartet), `HAUPTWEG_STUFEN` (je Zone eine Stufe hinab oder hinauf), `WESEN` (Glimmer folgt man, die Knollos und die Schleierdame bleiben an ihrem Platz).

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Hutklappe oder Loch zurück) erreichbar (`stepsBack`) |
| Größe | zusammen 2 000 bis 2 400 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), jede Zone mindestens 250, die gemessenen Zahlen je Zone stehen im Test |
| Lage | die vier Zonen in der Größe ihres Platzes, ringsum Erde, nur bekannte Zeichen, mit 3 Feldern Abstand im Platz (`fitProblems`), angeordnet wie Skizze 8 |
| Gänge 2 breit | jedes begehbare Feld in einem Quadrat 2 × 2 aus begehbaren Feldern (`narrowSpots`), das Bett zählt als fest; dazu liegen je zwei begehbare Nachbarn in einem gemeinsamen Quadrat 2 × 2, so fällt auch ein schräg versetzter Durchschlupf 1 breit auf, den `narrowSpots` nicht sieht. Der lange Gang (2) und der Gang ins Herz (8) genau 2 breit (Skizze 9); die Räume 1, 3, 4, 5, 6, 7, 9 mindestens 6 |
| Langer Gang | der Gang (2) ist über mindestens 8 Reihen genau 2 breit, geradeaus vom Raum an der Klappe zum Raum mit dem ersten Knoten, breiter nur in den 2 Reihen der Mündung der Wurzelkammer |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (`PLAN_LIMITS.wayBack`), gemessen 30 in jeder Zone; darum werden die Räume nach außen schmaler, und das Loch ins Herz kommt in einem Block unter der Mitte an |
| Stufen | Höhen bis 1, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), jede Stufe zwischen zwei ebenen Stücken (`rampProblems`), jedes begehbare Feld und das Bett mit seiner Ziffer (`missingLevels`) |
| Erst hinab, dann hinauf | auf dem Hauptweg jeder Zone genau eine Stufe (`levelMoves`): die Treppe hinab hinter der Hutklappe, hinab in den Keller, hinauf unter den Hut, hinauf ins Herz (`HAUPTWEG_STUFEN`) |
| Keine Spitzkehre | der Hauptweg jeder Zone kommt seinem Anfang nie wieder näher (`turnsBack`) |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Klappe, Löcher, Moosnest, die 9) höchstens 6 Felder tief und mit ihrem Fund; je Zone einer: Wurzelkammer, Knollenlager, Lichtfenster, Sporenkammer; jeder Nebenraum mit Fund auch Feld für Feld eine Sackgasse (genau ein Eingang, 2 Felder breit; `pockets` rechnet in Quadraten, die Figur geht Feld für Feld); höchstens eine Abzweigung je Raum (`branchesPerRoom`) |
| Übergänge | Paare `U` Fadengänge–Knollenkeller, `V` Knollenkeller–Lamellensaal, `W` Lamellensaal–Herz, je 2 breit mit Absatz (`stairProblems`) |
| Hauptweg 1 bis 9 | jeder Raum genau einmal, 1–3, 4–5, 6–7, 8–9, in jeder Zone weiter weg vom Übergang zurück; vom Absatz jedes Eingangs das nächste Ziel in Sicht (das Loch tiefer hinein, im Herz die 9, `inSight`) |
| Moosnest | genau ein Bett, in den Fadengängen; `buildInside` mit `bed: 'drinnen'` baut alle vier Zonen in den Platz des Lichternetzes (nur Felder des Platzes, ganz, das Bett darin), mit `bed: 'draussen'` wäre es ein Fehler. Ringsum Boden (`ringOf`), höchstens 5 Schritte hinter der Klappe (gemessen 5), der Hauptweg nie durch den Ring; in einer Nische (an drei Seiten Erde, als Ziel keine Abzweigung) |
| Hutklappe und Raus | die Klappe nur in den Fadengängen, 2 Felder am Rand, dahinter fest, der Raum (1) höchstens 8 Schritte weit; jede Zone hängt über ihr Loch zurück an der Klappe (`wayBack`), der Weg drinnen kennt Klappe und alle Löcher in beide Richtungen |
| Geheimweg | genau einer: der Fadenvorhang `F` in der geraden Westwand des Herzens, 2 Felder, davor je ein Feld Boden, an beiden Enden Erde, höchstens 30 Schritte von der Ankunft. Drüben steht Jonas im Raum an der Klappe vor dem Ende der Röhre `f` gleich links neben der Klappe, den Blick nach Norden, höchstens 10 Schritte zur Klappe und 15 zum Moosnest. Er spart über 90 Schritte zurück durch alle Zonen; daneben Boden für den Wegweiser mit dem Bett (#255 K3). Gemessen mit `secretWay` |
| Knoten | drei, je 2 × 2 Boden, in den Räumen 3, 5 und 7: höchstens 4 Felder vom Merkfeld, von ihm aus zu sehen, höchstens 4 Felder neben dem Hauptweg (Jonas geht hin und läuft hinein); im Herz keiner, dort der große Fadenknoten |
| Glimmer | wartet an jedem Raum des Hauptwegs (`GLIMMER_HALTE`), der Reihe nach weiter weg; vom Absatz jedes Eingangs sieht Jonas den ersten Halt, von jedem Halt den nächsten (höchstens 16 Schritte weiter), vom letzten das Loch tiefer hinein. So ist Glimmer immer in Sicht, und Jonas kann ihm folgen |
| Knollos | sechs Mulden `o` in der Wand der zwei runden Kammern, je drei, jede nur von einer Seite mit Boden davor (`inWallProblems`), mindestens 6 Felder neben dem Hauptweg: Jonas geht an den Knollos vorbei |
| Lamellen | acht dünne Wände (1 breit, mindestens 4 lang) frei im Saal (`leansOnWall` nein), nebeneinander je 2 Felder Gang dazwischen, in der Mitte 4 (dort der Weg geradeaus von 6 zu 7), nach außen kürzer, links und rechts gleich |
| Herz | der große Fadenknoten 4 × 4 frei im Raum, die 9 gleich davor, vom Absatz des Lochs zu sehen; die Schleierdame 2 × 2 frei dahinter, nah am Knoten |
| Wesen | drei (`WESEN`: Glimmer, die Knollos, die Schleierdame), jedes mit seinen Plätzen im Plan; nur Glimmer folgt man |

### Wo der Plan offen war, nächstliegend gewählt

- **Größe 2 000 bis 2 400:** Das Issue sagt für alle Orte 2 000 bis 3 000, die Hub-Seite für das Lichternetz etwa 1 800 bis 2 400. Geprüft wird, was beide erlauben.
- **Der Platz in der vierten Spalte oben:** Die Hub-Seite schlägt die neue Spalte x 1390 bis 1509 vor. Das Lichternetz liegt oben, wie die ersten drei Orte der Kette; der achte Platz darunter bleibt frei.
- **Kennung nur bei den Plätzen, noch nicht in der Kette:** Mit `lichternetz` in `GEHEIMORT_IDS` müsste es gleich einen Schalter, einen Eintrag im Elternmenü („noch im Bau“) und ein Schild am Wegweiser geben. Das gehört zu Schritt b (Tür und Schalter). Bis dahin kennt nur `FAR_IDS` den Platz; Schritt b nimmt ihn in die Kette auf.
- **Löcher zwischen den Zonen:** Skizze 8 zeigt Pfeile mit kurzem Abblenden. Für die Pläne ist das dasselbe wie die Treppen und Rampen der anderen Orte (2 Felder, Absatz); wie die Löcher im Netz aussehen, kommt mit Schritt b und c.
- **Erst hinab, dann hinauf:** Die Hub-Seite nennt nur die „Treppe hinab (1)“. Im Plan geht es in jeder Zone genau eine Stufe: hinter der Hutklappe die breite Treppe hinab unter den Wald, hinab in den Keller, hinauf unter den Hut des Lamellensaals und hinauf ins Herz.
- **Die Treppe hinab im Raum an der Klappe:** Raum 1 ist zugleich die Treppe: oben an der Klappe Höhe 1, nach Norden die ganze Breite eine Stufe hinab. So geht es nie eine schmale Treppe hinunter.
- **Das Moosnest in einer Nische:** wie das Blätterbett des Biberbaus: rechts neben der Klappe, innen 5 × 5, an drei Seiten Erde, ihr Mund (2 breit) gleich am Absatz vor der Klappe; ringsum Boden für das Aufwachen in jeder Drehung, 5 Schritte von der Klappe.
- **Knoten als Boden neben dem Weg:** „Jonas folgt ihm zu drei schlafenden Knoten und läuft hinein“: Ein Knoten ist 2 × 2 Boden, auf den Jonas tritt, nah am Merkfeld seines Raums und ein paar Felder neben dem Hauptweg, damit er bewusst hingeht.
- **Glimmer wartet an den Räumen:** Die Hub-Seite lässt Glimmer „voraus hüpfen und warten“. Seine Halte sind die Merkfelder am Hauptweg; die Pläne sind so gerade, dass Jonas von jedem Halt den nächsten sieht. Wie Glimmer hüpft, kommt mit Schritt b.
- **Die Knollos in Mulden der Wand:** „runde Kammern, in denen die Knollos dösen“: zwei runde Kammern links und rechts, breit offen zum Raum (4), je drei Mulden in ihrer Wand; der Knoten (5) liegt in einer dritten, kleineren Kammer „zwischen ihnen“ im Norden. So liegen die Knollos nicht im Weg und rollen sich um, wenn Jonas vorbeigeht.
- **Die Lamellen als Reihe:** „hohe, dünne Wände wie die Lamellen unter einem Pilzhut“: acht Lamellen nebeneinander, je 2 Felder Gang dazwischen, in der Mitte ein breiterer Weg geradeaus, nach außen kürzer wie der Rand eines Huts. Strahlenförmig ginge auf dem Raster nur in Stufen, und schräge Wände sperren Gänge von 2 Feldern.
- **Das Herz um einen Block:** Ein runder Raum, in den man vom Rand kommt, hält in 30 Schritten nur etwa 400 Felder. Wie im Wohnkessel des Biberbaus kommt das Loch `W` darum in einem Block unter der Mitte an; der Gang (8) führt aus dem Block gerade auf den großen Fadenknoten zu, der Raum liegt rings um den Block.
- **Die Schleierdame hinter dem Knoten:** „mit dem großen Fadenknoten und der alten Schleierdame“, „bleibt immer an ihrem Platz“: frei im Raum gleich nördlich hinter dem Knoten, vom Gang aus hinter ihm zu sehen.
- **Der Fadenvorhang in der geraden Westwand:** Ein Stück in der Wand braucht eine gerade Wand mit Boden davor; die Westwand des Herzens ist dafür ein Stück gerade. Die Röhre endet „zurück zur Hutklappe“ wörtlich gleich links neben der Klappe.
- **Das Lichtfenster als Fund:** Im Plan ist es das Ende eines kurzen Gangs; dass man durch es den Tauteich von unten sieht, ist Bild (Schritt c).
- **Die Hutklappe draußen:** Wo sie am Weltenpilz liegt, entscheidet Schritt b. Der Grundriss des Pilzwalds hat dafür schon einen Platz (`hutklappe`, 30 Schritte vom Bett, siehe [pilzwelt.md](pilzwelt.md), „Hutklappe weiter vom Bett als in der Skizze“).
