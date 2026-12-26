# Garten oben

Der Geheimort der Grotte, X1 in #255 „Geheimorte: ein XL-Ort hinter jeder kleinen Welt“. Konzept mit Skizzen: Hub-Seite „Geheimorte für alle Welten“ (`zusatzwelten.html` im Artefakt „larmic.de und Mitwachsen“), Abschnitt „Der Garten oben“. Rahmen für alle Orte: [geheimorte.md](geheimorte.md). Vorbild ist die Pyramide von innen ([pyramide-innen.md](pyramide-innen.md), #234).

**Status:** Schritt a gebaut (Pläne mit Prüfungen), Schritt b gebaut (Tür in der Grotte, Zone 1 mit Aussehen, Regeln und den Tropfis, erste Messung), Schritt c gebaut (Moosstufen und Kristall-Glashaus mit den Knospis und den Tropfis am Teich, heller mit jeder Zone), Schritt d gebaut (Zone 4, der Garten im Lichtschacht mit der Sonnenblume, die Geschichte, Toks Korb-Aufzug mit dem Wegweiser, das Andenken am Höhlenbett), Schritt e gebaut (Feinschliff: Platz in der Tür-Kette mit voller Höhlen-Leiste, Toks Seil an der Treppe, alle Töne in einer Liste mit Test, die Ansicht zeichnet nur, was im Bild ist, zweite Messung aller Zonen, Anleitung fürs Tablet [garten-messen.md](garten-messen.md)). Der Schalter `GARTEN_LIVE` bleibt aus: Für Jonas ändert sich nichts. Ansehen mit `?entwickler=hoehle&innen=1` (mit `&wegweiser=1` auch der Wegweiser am Korb, mit `&messen=1` die Leiste zum Messen). Es folgt f (Spieltest, beim Vater).

## Aus der Hub-Seite

- Die hellste Stelle der dunkelsten Welt, Stufe 4, XL, über die Schulter, oben offen. Mit jeder Zone wird die Dunkelheit der Grotte dünner.
- Hinein: Ist die Höhlen-Leiste voll und Jonas hat geschlafen, hängt morgens eine Moosranke mit Blüte bis ans Höhlenbett, daneben eine Wurzeltreppe hinauf.
- Vier Zonen, zwischen ihnen eine Wurzeltreppe mit kurzem Abblenden. Hauptweg 1 bis 9, Nebenräume A bis C, Geheimweg D.
- Kein Bett drinnen: Das Höhlenbett unten an der Wurzeltreppe ist das Bett. Mond-Knopf und Korb-Aufzug bringen Jonas dorthin, Neustart dort.
- Wesen: die Knospis auf den Moosstufen, die Tropfis am Teich, die große Sonnenblume.

## Schritt a: Pläne mit Prüfungen

Daten in `src/scripts/games/worlds/garten/mitwachsen-garten.ts` (das eigene Paket des Orts, wie `worlds/pyramide/`), Tests in `mitwachsen-garten.test.ts` daneben. Die Prüfungen sind die neutralen aus `mitwachsen-inside.ts`; neu und für jeden Ort nutzbar sind (in `mitwachsen-inside-zonen.ts`) `rampProblems` (jede Rampe eine Stufe hoch), `planArea` (begehbare Felder) und `inSight` (Sicht von Feld zu Feld im Plan).

### Die vier Zonen

Lage im Platz des Gartens an der Stelle weit weg (`FAR_SLOTS.garten`, 120 × 100), je 3 Felder Mauerwerk dazwischen (`GARTEN_ZONES`, `ZONE_GAP`):

| Zone | Größe | Lage | begehbar | Höhen | Räume am Hauptweg | Nebenraum |
| --- | --- | --- | ---: | --- | --- | --- |
| 1 Wurzeltunnel (`wurzeltunnel`) | 36 × 30 | [2, 2] | 356 | 0 bis 3 | 1 Halle an der Wurzeltreppe, 2 Tunnel bergauf mit Versatz, 3 Kristallgang; 2 und 3 ein Gang von 3 Feldern | Tropfquelle `Q` (A) |
| 2 Moosstufen (`moosstufen`) | 44 × 28 | [41, 2] | 534 | 0, 1, 2 | 4, 5, 6: drei Stufen, jede schmaler als die darunter, an den Kanten niedrige Mauern | Pilzecke `P` (B) |
| 3 Kristall-Glashaus (`glashaus`) | 40 × 23 | [2, 35] | 371 | 0, 1 | 7 Aufgang, 8 Saal mit drei Lichtfängern | Tropfi-Teich `C` (C) |
| 4 Garten im Lichtschacht (`garten`) | 39 × 37 | [45, 35] | 907 | 0 | 9 der runde Garten mit der Sonnenblume | – (Korb-Aufzug D) |

Zusammen **2 168 begehbare Felder** (Issue: 2 000 bis 3 000; Hub-Seite für den Garten: 1 800 bis 2 400).

Zeichen: `#` Wand, `.` Boden, `T` Tür (die Wurzeltreppe hinab ans Höhlenbett), `U`, `V`, `W` Wurzeltreppen zwischen den Zonen, `1` bis `9` Mitte der Räume am Hauptweg (Boden, nur Merkfeld), `Q`, `P`, `C` Funde der Nebenräume (eigene Zeichen, weil `B` das Bett ist), `K` Toks Korb-Aufzug; fest: `m` niedrige Mauer an den Kanten der Moosstufen (`LOW_WALL`: so niedrig, dass man über sie sieht; die Gestalt baut sie ab Schritt b nicht als volle Wand), `h` Erdhügel mit Knospi, `L` Lichtfänger, `O` Sonnenblume (2 × 2), `~` Teich.

### Was die Tests garantieren

| Regel | Wie |
| --- | --- |
| Erreichbar | In jeder Zone ist jedes begehbare Feld vom Übergang zurück (Tür oder Wurzeltreppe hinab) zu Fuß erreichbar (`reachInFloor`, `stepsFrom`) |
| Größe | zusammen 2 000 bis 3 000 begehbare Felder (`planArea`, `PLAN_LIMITS.size`), die gemessenen Zahlen je Zone stehen im Test |
| Gänge 2 breit | jedes begehbare Feld liegt in einem Quadrat 2 × 2 aus begehbaren Feldern (`narrowSpots`) |
| Kurzer Rückweg | von jedem Feld höchstens 30 Schritte bis zum Übergang zurück (Hub-Seite; `PLAN_LIMITS.wayBack`, die Pyramide hat 40). Gemessen: 28, 30, 29, 30. Darum kommt die Wurzeltreppe im Garten in einem Wurzelstumpf etwas unter der Mitte an, nicht am Rand |
| Rampen | Höhen bis 3, zwischen Nachbarn höchstens eine Stufe (`levelProblems`), und jede Rampe ist eine einzelne Stufe zwischen zwei ebenen Stücken (`rampProblems`: kein Feld hat einen tieferen und einen höheren Nachbarn). Die Moosstufen wechseln nur in den beiden Öffnungen der Mauer (je 4 Felder) |
| Niedrige Mauern | jede Kante zwischen zwei Moosstufen ist eine Öffnung oder eine niedrige Mauer `m`, nie eine volle Wand `#` (Hub-Seite: „mit niedriger Mauer an jeder Kante“, die Kamera sieht das helle Ende); `m` gibt es nur dort |
| Gänge und Räume | im Wurzeltunnel sind Tunnel (2) und Kristallgang (3) ein Gang von 3 Feldern Breite, mindestens zweimal um ein Feld versetzt; auf dem kürzesten Weg von 1 zur Treppe hinauf mindestens 12 Felder am Stück, an denen er 2 bis 3 Felder breit ist |
| Nebenräume | jede Sackgasse (`pockets`, Ziele `GOALS`: Tür, Wurzeltreppen, Korb) ist höchstens 6 Felder tief und hat ihren Fund am Ende; jeder Fund liegt in einer Sackgasse; Zonen 1 bis 3 je genau einer, der Garten keiner |
| Wurzeltreppen | Paare `U` Tunnel–Moosstufen, `V` Moosstufen–Glashaus, `W` Glashaus–Garten, je 2 breit mit Absatz, Zone für Zone hinauf (`stairProblems`) |
| Hauptweg 1 bis 9 | jeder Raum genau einmal, 1–3 im Tunnel, 4–6 auf den Moosstufen, 7–8 im Glashaus, 9 im Garten, in jeder Zone weiter weg vom Übergang zurück |
| Das nächste Ziel vorn | vom Absatz jedes Eingangs sieht man gerade zur Treppe hinauf, im Garten zur Sonnenblume (`inSight`) |
| Bett | kein Bett in den Plänen; `buildInside` mit `bed: 'draussen'` baut alle vier Zonen in den Platz weit weg (nur Felder des Platzes, ganz), mit `bed: 'drinnen'` wäre es ein Fehler |
| Tür und Raus | die Tür nur im Wurzeltunnel, 2 Felder nebeneinander am Rand, dahinter Wand, davor die Halle (1) höchstens 8 Schritte weit; jede Zone hängt über ihre Wurzeltreppe zurück an der Tür (`wayBack`), der Weg drinnen kennt Tür und alle Treppen |
| Geheimweg | genau einer: Toks Korb-Aufzug `K` im Garten (Schlussraum mit der 9), zwei Felder in einer Nische am Rand, nur von vorn zu betreten, nie nötig (ohne ihn alles erreichbar), höchstens 30 Schritte von der Ankunft. Er sinkt ans Höhlenbett draußen an der Tür (`GARTEN_KORB.to`) und spart über 80 Schritte zu Fuß durch alle Zonen. Gleich neben der Reihe vor ihm ein Feld Boden für den Wegweiser mit dem Bett (#255 K3) |
| Plätze der Wesen | auf jeder Moosstufe mindestens zwei Erdhügel mit Knospis, drei Lichtfänger im Saal, der Teich der Tropfis gleich am Fund C, die Sonnenblume hinten im Garten, nördlich der Ankunft; jedes feste Stück hat Boden daneben |

### Wo der Plan offen war, nächstliegend gewählt

- **30 Schritte statt 40:** Die Hub-Seite verlangt für alle Orte nach der Pyramide „höchstens 30 Schritte zum Übergang zurück“. Die Pläne halten das; dafür sind die Zonen breit statt tief, und die Stufen werden nach oben schmaler.
- **Korb-Aufzug statt Geheimwand:** Der Geheimweg des Gartens führt nicht durch eine Wand wie die Käferwand der Pyramide (`GeheimPlan`), sondern aus dem Garten hinaus ans Höhlenbett, so steht es auf der Hub-Seite. Im Plan ist er darum eine Nische mit zwei Feldern `K` wie eine Treppe; das Sinken (Abblenden ans Bett wie der Mond-Knopf) kommt mit Schritt d, der Wegweiser daneben mit Schritt e.
- **Nebenräume nach Zonen:** Die Hub-Seite (Skizze 8b) legt die Tropfquelle in Zone 1, die Pilzecke in Zone 2 und den Tropfi-Teich in Zone 3; so stehen sie im Plan.
- **Höhen:** Der Tunnel steigt in drei Stufen bis Höhe 3, die Moosstufen liegen auf 0, 1 und 2, das Glashaus auf 0 und 1, der Garten ist eben. Jede Zone ist eine eigene Karte, die Höhen gelten je Zone.
- **Raum-Nummern im Plan:** `1` bis `9` stehen als Merkfeld im Plan, damit die Tests den Hauptweg prüfen können; gebaut werden sie als Boden.

## Schritt b: Tür und Zone 1 mit erster Messung

Spec: Abschnitt „Garten oben: Tür und Zone 1 (#255 X1b)“. Alles hinter `GARTEN_LIVE` (aus); die Abdrücke der Welt des Kindes bleiben gleich, auch mit dem Paket des Gartens in der Liste (`mitwachsen-garten-live.test.ts`).

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Gegend | `garten` in `REGIONS`: in der Grotte (`within`), an der Stelle weit weg (`far`), ohne Tor, Platz und Tiere; kein Bett drinnen, ihr Zuhause ist das Höhlenbett (`homeIn`, #255 K1) | src/data/games/mitwachsen.ts |
| Tür in der Grotte | die Wurzeltreppe links hinter dem Höhlenbett, gleich neben dem Unterstand an der Kristallwand: 2 × 2 Felder fest, davor 2 Felder Mooswiese, 4 bis 6 Schritte vom Bett; alle sechs Felder auf der Mooswiese, am Rand der Wiese (links daneben Grottenfels, rechts der Unterstand); nur mit dem Schalter gelegt und gemeldet (`Kessel.doors.garten`), dann ändern sich draußen genau diese vier Felder. Wach nach der Tür-Kette (Stufe 4, über Schlaf) | worlds/hoehle/mitwachsen-garten-tuer.ts |
| Bild der Tür | schlafend: dunkle Wurzeln mit einem Vorhang aus Würzelchen, die Moosranke hängt nur ein Stück herab mit geschlossener Knospe. Sie hängt an einem Arm aus Wurzelholz, der von der hohen Wurzel hinten an der Treppe herüberreicht, mit einem Knoten aus Moos (nichts schwebt, 2D und 3D gleich). Wach: warme Wurzeln, der Vorhang offen, die Ranke hängt bis neben das Bett mit offener Blüte in Lila und Rosa, darüber der weiße Wach-Stern wie an jeder wachen Tür | worlds/hoehle/mitwachsen-garten-tuer-look.ts |
| Zone 1 | der Wurzeltunnel aus dem Plan in seinem Platz weit weg (`buildGarten`, nur die fertigen Zonen `GARTEN_BUILT`); die Wurzeltreppe hinauf zu den Moosstufen ist bis Schritt c zu (Wurzelwerk, fest) | worlds/garten/mitwachsen-garten-bau.ts |
| Aussehen | Wände aus lila-grauem Grottenfels mit Wurzeln, Boden aus Erde und Moos, ein Band aus Wurzeln mit Leuchtmoos, Leuchtkristalle an den Wänden; je Raum eine Note (Halle moosig, Tunnel wurzelig, Kristallgang lila, Quelle kühl); Sprossen der Wurzeltreppe an der Tür, die Tropfquelle mit Becken und zwei Kristallen, Moosbüschel und Leuchtpilze. Von oben das Dunkel der Grotte, dünner als in der Pyramide | worlds/garten/mitwachsen-garten-look.ts |
| Erstes Wesen | zwei Tropfis an der Tropfquelle: einer sitzt neben ihr, einer hüpft an der Wand des Nebenraums auf und ab. Läuft Jonas hinein, springt der Tropfi einmal hoch und macht „plip“. Sie hüpfen nie auf Jonas zu, Jonas darf ihnen folgen, gesammelt werden sie nie | worlds/garten/mitwachsen-garten-wesen.ts, -wesen-look.ts |
| Raus, Mond-Knopf | neutral wie in der Pyramide: Raus aus jedem Feld vor die Tür am Höhlenbett; der Mond-Knopf bringt Jonas am Abend ins Höhlenbett | mitwachsen-inside-rules.ts |
| Blick hinein | `?entwickler=hoehle&innen=1`: Grotte und Garten kommen, Jonas wacht im Höhlenbett auf, die Tür ist wach (Stufe 4 nur im Arbeitsspeicher), gespeichert wird nichts. Mit `&messen=1` die Leiste zum Messen auf dem Tablet (wie in [pyramide-messen.md](pyramide-messen.md)) | mitwachsen-dev.ts |

### Alle Töne im Garten (Schritt b)

| Ton | Wann | Noten |
| --- | --- | --- |
| Tropfi „plip“ | nur als Antwort, wenn Jonas in einen Tropfi läuft, einmal je Annäherung | A5 aufwärts gleitend, dann E6, Sinus, leise (0,03 und 0,018), zusammen unter 0,2 s |

Die Tür hat in Schritt b keinen eigenen Ton: Wach geht es beim Hineinlaufen gleich hinein (das warme Abblenden mit dem tiefen Glockenton der Tür, neutral), schlafend stößt Jonas sanft an. Die Töne der Tür kommen mit dem Feinschliff (Schritt e).

### Erste Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=garten node scripts/measure-inside.ts` (die Messung der Pyramide, verallgemeinert). Die echten Zahlen kommen vom Tablet. Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Halle Stand / Gehen | Tunnel bergauf Stand / Gehen | Tropfquelle Stand / Gehen |
| --- | --- | ---: | ---: | ---: |
| 3D über der Schulter | fein | 20,6 / 25,9 | 7,3 / 8,8 | 11,1 / 10,2 |
| 3D über der Schulter | einfach | 60,1 / 26,1 | 20,2 / 25,7 | 28,0 / 24,9 |
| 2D von oben | fein | 59,9 / 59,9 (1,0 ms je Bild) | 60,0 / 59,9 (1,2 ms) | 59,8 / 59,9 (1,0 ms) |

Zum Vergleich die Pyramide im selben Container (P11): fein 16,7 / 10,0 in der Halle, 5,6 / 7,6 im Irrgarten, 9,2 / 10,5 in der Grabkammer. Der Wurzeltunnel liegt gleichauf oder etwas besser; wie in der Pyramide kosten die feinen Wände in 3D im Container etwa zwei Drittel der Bildrate, „Feine Wände drinnen: aus“ ist der Rückfall. Auf dem Tablet misst der Vater mit `?entwickler=hoehle&innen=1&messen=1` (Anleitung wie [pyramide-messen.md](pyramide-messen.md), die Stellen: Halle, Tunnel bergauf, Tropfquelle).

### Wo der Plan offen war, nächstliegend gewählt

- **Die Tür steht, sobald der Schalter an ist, und schläft dann:** Die Hub-Seite lässt Ranke und Treppe erst „morgens“ erscheinen. Die Felder einer Welt hängen nicht am Spielstand, darum steht die Wurzeltreppe mit dem Schalter immer da; schlafend ist sie dunkel und mit Würzelchen verhängt, und die Ranke hängt nur oben im Schacht. Erst wach hängt die Ranke mit Blüte bis ans Bett, und der Stern leuchtet.
- **Die Bedingung „Höhlen-Leiste voll“ kommt mit Schritt e:** Die Tür wacht in Schritt b nach der Tür-Kette (K2: Stufe 4, über Schlaf, nach dem ersten Betreten der Pyramide). Die Bedingung „Höhlen-Leiste voll“ der Hub-Seite gehört zum Platz in der Tür-Kette, den die Hub-Seite in Schritt e nennt; bis dahin ist der Garten ohnehin aus.
- **Das erste Wesen sind die Tropfis an der Tropfquelle:** Die Hub-Seite setzt Knospis auf die Moosstufen (Zone 2), die Tropfis an den Teich (Zone 3) und die Sonnenblume in den Garten (Zone 4); im Wurzeltunnel wohnt keins. Am nächsten liegen die Tropfis: Die Hub-Seite lässt Jonas „an der Tropfquelle oder am Tropfi-Teich Wasser holen“, und die Tropfquelle (A) liegt im Wurzeltunnel. Ihr Teich bekommt mit Schritt c weitere.
- **Die Wurzeltreppe hinauf ist bis Schritt c zu:** Die Moosstufen sind noch nicht gebaut. Die Treppe ist darum ein Stück Wurzelwerk, gegen das man sanft stößt, statt ins Leere zu führen; das nächste Ziel bleibt vorn sichtbar.
- **Der Blick hinein weckt die Tür:** Der Garten hat kein Bett drinnen, man wacht im Höhlenbett auf. Damit der Vater hinein kann (und messen), ist mit `?entwickler=hoehle&innen=1` die Tür wach und die Stufe 4, nur im Arbeitsspeicher. Die Pyramide bleibt, wie sie war (Aufwachen in der Bettkammer, ihre Tür schläft).
- **Die Messung ist eine:** `scripts/measure-pyramide.ts` heißt jetzt `scripts/measure-inside.ts` und misst jeden Ort (`ORT=pyramide`, Vorgabe, oder `ORT=garten`), statt eine Kopie anzulegen.
- **Holen nur im Blick hinein:** Wie das Paket der Pyramide holt das Spiel das Paket des Gartens nie von selbst; das Holen bei wacher Tür kommt mit dem Freischalten.

## Schritt c: Zonen 2 und 3

Spec: Abschnitt „Garten oben: Zonen 2 und 3 (#255 X1c)“. Alles hinter `GARTEN_LIVE` (aus); die Welt des Kindes bleibt gleich (`mitwachsen-garten-live.test.ts` unverändert grün).

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | `GARTEN_BUILT`: Wurzeltunnel, Moosstufen, Glashaus. Die Wurzeltreppen `U` (Tunnel–Moosstufen) und `V` (Moosstufen–Glashaus) sind offen, je 2 breit in beiden Zonen, mit dem kurzen Abblenden der Treppen (neutral); `W` hinauf in den Garten bleibt bis Schritt d zu (Wurzelwerk mit Vorhang) | worlds/garten/mitwachsen-garten-bau.ts |
| Feste Stücke | niedrige Mauer `m`, Erdhügel `h`, Lichtfänger `L`, Teich `~` (und später die Sonnenblume `O`, `FIXED`) liegen fest in der Gegend auf der Höhe des Bodens daneben, die Mauer auf der oberen Stufe; so zeichnet die Ansicht sie als Dinge, wie den Sarkophag der Pyramide | mitwachsen-garten.ts, -bau.ts |
| Moosstufen | Boden Mint-Moos, Band aus Moos (Note `moos`); an jeder Kante eine niedrige Mauer aus hellem Stein mit Moos obenauf, nur 0,4 hoch (`LEDGE`), so sieht man über sie auf die nächste Stufe; in der Mitte die Öffnung, dort eine Stufe hinauf. Erdhügel in zwei Lagen mit Moos, darauf die Knospis. Die Pilzecke (B) kühl und blau mit drei großen Leuchtpilzen in Hellblau | worlds/garten/mitwachsen-garten-look.ts |
| Kristall-Glashaus | der Aufgang lila (Note `aufgang`), der Saal aus hellem Kristall mit Rauten im Boden (Note `saal`), klare Kristalle in Hellblau an den Wänden des Saals (`saalCrystalSpots`, dichter als das Moos), drei Lichtfänger: ein heller Sockel, darauf ein hoher, klarer Kristall in Hellblau, um seine Mitte ein lila Kern (rundum zu sehen), und zwei kleine daneben, einer davon lila (still; das Drehen gehört zur Geschichte, Schritt d). Der Tropfi-Teich (C) mit Wasser bis an den Rand und Seerosenblättern | ebenda |
| Sprossen | jede offene Wurzeltreppe hat Sprossen aus Wurzelholz und ein Geländer aus dicken Wurzeln wie die Treppe an der Tür, in beiden Zonen | ebenda (`rungParts`) |
| Heller mit jeder Zone | neu neutral `InsideLook3D.lift` (wie hell es an einem Feld schon ist, 0 bis 1): von oben wird das Dunkel dünner (`liftedMask`), in 3D das Grundlicht heller (`liftedHemi`), beide gleiten über gut eine Sekunde dorthin, bei reduzierter Bewegung sofort; „Dunkle Orte hell“ gilt weiter. Garten: Tunnel 0, Moosstufen 0,45, Glashaus 0,7 (`GARTEN_LIFT`); das Dunkel von oben also 0,74, 0,41, 0,22; es gleitet in 2 s über den ganzen Weg von dunkel zu „hell“, von Zone zu Zone 0,8 bis 1,5 s; in 3D gleitet das Grundlicht mit einer Zeitkonstante von 0,5 s (`LIFT_GLIDE`, `glideLiftStep`, nach gut 1,5 s fast ganz dort) in echter Zeit, auch über die Wurzeltreppen, die die Figur weit in die nächste Zone tragen (nicht am Sprung der Kamera gekoppelt); sofort nur beim ersten Bild drinnen, nach einer Lücke und bei reduzierter Bewegung | mitwachsen-inside-2d.ts, mitwachsen-inside-3d.ts, -garten-look.ts (`gartenLift`) |
| Knospis | auf jedem der zehn Erdhügel der Moosstufen eine (je Stufe mindestens zwei), Gesicht zur Treppe hinab, oben lugt ihre Blütenfarbe heraus (Lila, Rosa, Himmelblau, helles Gelb, Mint, Weiß, reihum). Sie schlafen mit Strich-Augen und rosa Bäckchen und atmen langsam. Läuft Jonas in einen Hügel: Sie reckt sich auf ihrem Stiel nach oben (über den Kopf der Figur, so sieht man sie auch über der Schulter, wenn Jonas direkt davor steht), blinzelt, reckt sich nach links und rechts, gähnt mit rundem Mund („mmh“) und schläft weiter, einmal je Annäherung. Sie rollen nie, gesammelt wird nie | worlds/garten/mitwachsen-garten-wesen.ts, -wesen-look.ts |
| Tropfis am Teich | zwei weitere: einer sitzt auf dem Blatt gleich über dem Fund C, einer hüpft auf den Blättern der vorderen Reihe hin und her (neutrale Regeln: nie auf Jonas zu), am Ufer davor geht Jonas mit. Antwort wie an der Quelle: Sprung und „plip“ | ebenda |
| Messung | `ORT=garten SPOTS=stufen,saal node scripts/measure-inside.ts`: zwei neue Stellen (mittlere Moosstufe, Saal) | scripts/measure-inside.ts |

### Alle Töne im Garten (Schritt c)

| Ton | Wann | Noten |
| --- | --- | --- |
| Tropfi „plip“ | nur als Antwort, wenn Jonas in einen Tropfi läuft (Quelle und Teich), einmal je Annäherung | A5 aufwärts gleitend, dann E6, Sinus, leise (0,03 und 0,018), zusammen unter 0,2 s |
| Knospi „mmh“ | nur als Antwort, wenn Jonas in ihren Hügel läuft, einmal je Annäherung | G4 abwärts gleitend, dann E4, Sinus, leise (0,024 und 0,016), zusammen unter 0,6 s |

Von selbst klingt nichts; die Lichtfänger und die Pilzecke sind still.

### Messung der neuen Zonen (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=garten SPOTS=stufen,saal node scripts/measure-inside.ts` (die Messung aus Schritt b mit zwei neuen Stellen). Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | mittlere Moosstufe Stand / Gehen | Saal des Glashauses Stand / Gehen |
| --- | --- | ---: | ---: |
| 3D über der Schulter | fein | 13,4 / 25,0 | 10,7 / 11,1 |
| 3D über der Schulter | einfach | 43,6 / 26,2 | 31,8 / 27,1 |
| 2D von oben | fein | 59,9 / 59,9 (1,4 und 2,2 ms je Bild) | 60,3 / 60,0 (1,5 und 1,4 ms) |

Die Moosstufen liegen gleichauf mit der Halle des Tunnels, der Saal (der größte Raum bisher, mit Lichtfängern und Kristallen an den Wänden) gleichauf mit der Grabkammer der Pyramide (P11: 9,2 / 10,5). Wie dort kosten die feinen Wände in 3D im Container gut zwei Drittel; „Feine Wände drinnen: aus“ bleibt der Rückfall. Die echten Zahlen kommen vom Tablet (`?entwickler=hoehle&innen=1&messen=1`, neue Stellen: mittlere Moosstufe, Saal).

### Wo der Plan offen war, nächstliegend gewählt

- **Die Knospis schlafen und antworten im Schlaf:** Gießen, Aufgehen und das Album gehören zur Geschichte (Schritt d, „Zone 4 mit der Geschichte“). In Schritt c antworten sie, wie jedes Wesen drinnen, auf Hineinlaufen: blinzeln, recken, gähnen, weiterschlafen. Ihre Farbe lugt schon heraus, damit jede anders aussieht und Jonas sieht, dass etwas darin wartet.
- **Die Lichtfänger stehen still:** Drehen und Strahl sind die Geschichte (Schritt d); bis dahin sind sie feste Kristalle, gegen die man sanft stößt. Kein Ton, damit nichts zu einem Rätsel einlädt, das noch nicht da ist.
- **Zwei Tropfis am Teich, nicht mehr:** Die Hub-Seite nennt die Tropfis am Teich ohne Zahl; zwei wie an der Quelle, einer sitzt am Fund, einer hüpft. Beide stehen im Wasser, so bleibt das Ufer frei und kein Wesen steht auf dem Weg.
- **Heller als Zahl je Zone, neutral:** „Mit jeder Zone wird die Dunkelheit der Grotte dünner, über 1 bis 2 Sekunden“ ist für alle Orte nutzbar gebaut (`InsideLook3D.lift`), nicht als Ausnahme des Gartens. Der Garten oben (Schritt d) bekommt 1, ganz hell. Die Werte 0,45 und 0,7 sind nach den Bildern gewählt: Auf den Moosstufen ist das Mint-Moos klar zu sehen, die Grotte aber noch zu ahnen.
- **Die Stufen sind Stufen, keine Rampen:** Die Moosstufen wechseln in den Öffnungen der Mauer um eine Höhe wie die Stücke des Tunnels bergauf (die Figur steigt eine Stufe); die Pläne aus Schritt a prüfen, dass es nur dort geschieht.
- **Die Rechnung der Helligkeit bleibt außerhalb von `mitwachsen-inside-look.ts`:** `liftedMask` liegt in der Ansicht von oben, `liftedHemi` in der Szene über der Schulter, damit der Test-Gang (der das Aussehen teilt) nicht wächst.

## Schritt d: Zone 4 mit der Geschichte

Spec: Abschnitt „Garten oben: Zone 4 und die Geschichte (#255 X1d)“. Alles hinter `GARTEN_LIVE` (aus); die Welt des Kindes bleibt gleich (`mitwachsen-garten-live.test.ts` unverändert grün). Tests: `worlds/garten/mitwachsen-garten-geschichte.test.ts`.

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Bau | `GARTEN_BUILT` mit allen vier Zonen, alle Wurzeltreppen offen (auch `W` in den Garten, im Wurzelstumpf etwas unter der Mitte) | worlds/garten/mitwachsen-garten-bau.ts |
| Garten im Lichtschacht | ganz hell (`GARTEN_LIFT.garten` 1), Boden aus hellem Mint-Moos mit kleinen Blumen in den Farben der Knospis, am Rand ein Kranz aus lila Kristall (`kranzSpots`), rechts in der Nische Toks Korb-Aufzug: ein Weidenkorb an zwei Seilen unter einem Querholz aus Wurzel. Neu neutral `InsideLook3D.open`: Oben offen gleiten in 3D Hintergrund und Nebel mit der Helligkeit (im Quadrat) vom Dunkel der Grotte zum Himmelblau (`liftedSky`), im Garten sieht man über den Wänden den Himmel | worlds/garten/mitwachsen-garten-look.ts, mitwachsen-inside-3d.ts |
| Sonnenblume | das dritte Wesen (`sonnenblume`, auf den vier Feldern `O`, Gesicht zur Wurzeltreppe): hoher Stiel mit vier Blättern, oben der Kopf. Schlafend eine runde grüne Knospe mit hellgelben Spitzen, Augen zu, der Kopf etwas gesenkt; antwortet mit Nicken und tiefem „mmh“. Offen ein Kranz aus zwölf hellgelben Blütenblättern (nie wie Aktionsgold) um eine braune Mitte mit Gesicht; antwortet mit Gähnen | worlds/garten/mitwachsen-garten-wesen.ts, -wesen-look.ts |
| Wasser holen | mit leeren Händen in die Tropfquelle (A) oder in den Tropfi-Teich (C): eine Kanne voll (Ereignis `fill` wie überall, Kanne aus Stein wie in der Grotte); der Tropfi, der am nächsten ist, hüpft einmal (neu neutral `beingSays`). Mit voller Kanne stößt man an der Quelle sanft an, am Teich antwortet der Tropfi | worlds/garten/mitwachsen-garten-geschichte.ts, mitwachsen-inside-wesen.ts, mitwachsen-carry.ts |
| Gießen | mit voller Kanne in einen Erdhügel, dessen Knospi heute noch schläft: Das Wasser kommt hinein (Ereignis `pour`), der Stiel wächst in drei sichtbaren Stufen in 2 s (`GROW`), dann gähnt die Knospi und geht auf (Blätter in ihrer Farbe um ein helles Gesicht, über dem Kopf der Figur zu sehen), ihre Blume kommt gepresst ins Album (Leiste unten, `gartenFinds`; gespeichert schon beim Gießen, zu sehen nach dem Aufgehen). Am nächsten Spieltag ist sie wieder Knospe und lässt sich wieder gießen; das Album bleibt | ebenda, -wesen-look.ts, -geschichte-look.ts |
| Lichtfänger | hineinlaufen: Er dreht sich in 1 s ein Viertel (in 3D stufenlos), vorn leuchtet eine warmweiße Fläche, ein schmaler Sonnenstrahl steigt von seiner Spitze hinauf; er bleibt gedreht. Danach glänzt er nur, einmal je Annäherung | ebenda |
| Licht unter dem Schacht | ein runder Lichtfleck in der Mitte des Gartens (neu neutral `roundFlach`, flach je Reihe `flatRows`, aus der Pyramide in `mitwachsen-inside-flach.ts` gezogen), der mit jeder Blume im Album und jedem Strahl größer wird (`shaftLight`, 1,2 bis 4 Felder Halbmesser) | ebenda |
| Sonnenblume geht auf | sind alle zehn Blumen im Album und alle drei Strahlen oben, geht sie auf, sobald Jonas im Garten ist (4 s, Ereignis `sonnenblume-auf`); danach segeln neun Blütenblätter langsam den Schacht hinunter (bei stillem Bild liegen sie im Moos) | ebenda |
| Andenken | im selben Takt merkt der Spielstand das Andenken (neu neutral `markKeepsake`, `keepsakes`, `packs.innen.andenken`): draußen liegt für immer ein runder, warmweißer Lichtfleck um das Höhlenbett, das Bett selbst bleibt frei (`andenkenBodies`); kein Feld ändert sich, kein Tier | worlds/hoehle/mitwachsen-garten-tuer-look.ts, mitwachsen-stage-door.ts |
| Geheimweg | in Toks Korb treten (von vorn, aus dem Garten): der Korb sinkt, langes Abblenden 1,6 s (neu neutral `insideSink`, `INSIDE_FADE.sinken`, Ereignis `inside` mit `what: 'sinken'`), Jonas steht vor der Tür am Höhlenbett. Daneben derselbe Wegweiser wie auf der Lichtung mit dem Bett (`wayBackSign`, hinter `WEGWEISER_LIVE`) | worlds/garten/mitwachsen-garten-geschichte.ts, -geschichte-look.ts, mitwachsen-inside-rules.ts |
| Messung | `ORT=garten SPOTS=garten node scripts/measure-inside.ts`, mit `STORY=1` alles erzählt (offene Knospis, gedrehte Lichtfänger, offene Sonnenblume, Blütenblätter) | scripts/measure-inside.ts |

### Alle Töne im Garten (Schritt d)

| Ton | Wann | Noten |
| --- | --- | --- |
| Tropfi „plip“ | als Antwort, wenn Jonas in einen Tropfi läuft, und seit Schritt d, wenn er nebenan Wasser holt | A5 aufwärts gleitend, dann E6, Sinus, leise (0,03 und 0,018), zusammen unter 0,2 s |
| Knospi „mmh“ | als Antwort, wenn Jonas in ihren Hügel läuft, und wenn sie nach dem Gießen aufgeht | G4 abwärts gleitend, dann E4, Sinus, leise (0,024 und 0,016), zusammen unter 0,6 s |
| Blüte | eine Knospi ist aufgegangen, nach ihrem Gähnen | E5, dann G5, Sinus, leise (0,024 und 0,02), ab 0,55 s, zusammen unter 1,1 s |
| Lichtfänger | er dreht sich | C6 (Dreieck, 0,018), dann G6 (Sinus, 0,012), unter 0,5 s |
| Lichtfänger glänzt | ein gedrehter, einmal je Annäherung | G6, Sinus, sehr leise (0,01), 0,2 s |
| Sonnenblume „mmh“ | als Antwort, wenn Jonas in sie läuft | G3 abwärts gleitend, dann E3, Sinus, leise (0,024 und 0,016), unter 0,8 s |
| Sonnenblume geht auf | einmal, am Ende der Geschichte | C5 E5 G5 C6 nacheinander, Sinus, leise (0,026 bis 0,02), unter 1 s |
| Wasser holen, gießen | wie überall im Spiel (`fill`, `pour`) | gebaut |
| Korb-Aufzug | hineintreten | Ton des Aufwachens C5 E5 G5 wie Raus und der Flug der Pyramide (`wake`) |

Von selbst klingt nichts: zehn Minuten im Garten mit offener Sonnenblume ohne Zutun bleiben still (Test).

### Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=garten SPOTS=garten node scripts/measure-inside.ts`, an Raum 9 unter dem Schacht mit Blick zur Sonnenblume. Bilder je Sekunde, je 10 s im Stand und im Gehen:

| Ansicht | Wände | Geschichte | Stand / Gehen |
| --- | --- | --- | ---: |
| 3D über der Schulter | fein | noch nichts | 19,4 / 24,2 |
| 3D über der Schulter | fein | alles erzählt (`STORY=1`) | 17,7 / 23,5 |
| 3D über der Schulter | einfach | alles erzählt | 44,1 / 23,7 |
| 2D von oben | fein | alles erzählt | 59,9 / 59,9 (1,5 und 2,4 ms je Bild) |

Der Garten liegt gleichauf mit der Halle des Tunnels (20,6 / 25,9) und über dem Saal (10,7 / 11,1); die Blütenblätter und das Licht kosten im Container kaum etwas. „Feine Wände drinnen: aus“ bleibt der Rückfall. Die echten Zahlen kommen vom Tablet (`?entwickler=hoehle&innen=1&messen=1`, neue Stelle: Garten unter dem Schacht).

Bundle-Gate: „Welt-Paket Garten“ gemessen 82,5 KB (vorher 65,3), Grenze nach der Regel auf gemessen + 10 % (90,8 KB); die Hub-Seite rechnete für den ganzen Garten mit 55 bis 90 KB.

### Wo der Plan offen war, nächstliegend gewählt

- **„Alle Knospis wach“ heißt: jede einmal aufgegangen.** Die Hub-Seite lässt die Knospis am nächsten Tag wieder schlafen und rechnet für den ganzen Garten mit 3 bis 5 Besuchen; das Issue sagt „Fortschritt bleibt“. Darum zählt für die Sonnenblume das Album (jede Blume einmal gepresst, für immer), nicht, ob heute alle offen sind. Sonst müsste Jonas zehn Kannen an einem Tag tragen, und was er gestern geschafft hat, wäre weg.
- **Die Sonnenblume geht auf, wenn Jonas im Garten ist.** Sind alle Blumen und Strahlen da, wartet sie, bis Jonas oben ist, damit er sie aufgehen sieht. Nichts eilt, nichts geht verloren.
- **Das Licht des Schachts ist ein Lichtfleck, keine Zahl je Zone.** Die Helligkeit je Feld (`lift`) kennt den Spielstand nicht; der Garten ist ganz hell (1), und wie weit die Geschichte ist, zeigt der Lichtfleck unter dem Schacht, der mit jeder Blume und jedem Strahl größer wird.
- **Oben offen als Himmel in 3D:** neu neutral `InsideLook3D.open`. Der „runde Fleck Himmelblau“ ist der Hintergrund über den Wänden; 2D von oben zeigt ohnehin den Boden.
- **Der Korb sinkt vor die Tür, nicht ins Bett.** Die Tür des Gartens ist die Wurzeltreppe gleich am Höhlenbett (4 bis 6 Schritte); dort steht Jonas wie nach Raus, mit langem Abblenden (1,6 s, etwas länger als der Flug der Pyramide). Toks Seil unten am Bett (Hub-Seite: „Tok hält das Seil unten am Bett, er selbst kommt nicht herein“) kommt mit dem Feinschliff (Schritt e): Tok ist der Bote der Grotte mit eigenen Regeln draußen.
- **Der Wegweiser schon jetzt:** Die Pläne (Schritt a) legten ihn auf Schritt e; die Aufgabe zu Schritt d nennt ihn, und das Feld neben der Reihe vor dem Korb ist frei. Er steht wie in der Pyramide hinter `WEGWEISER_LIVE`.
- **Ein Andenken, kein Tier:** der Lichtfleck am Höhlenbett liegt flach um das Bett (das Bett bleibt zu sehen), für immer im Spielstand (`packs.innen.andenken`, neutral für alle Orte).
- **Das Album hat zehn Plätze.** „Jede Blume kommt gepresst ins Album“: je Knospi einer, in ihrer Farbe; die sechs Farben kommen reihum, also manche doppelt.
- **Glitzi zeigt im Garten noch nicht den Weg** (Sehenswürdigkeiten wie in der Pyramide): kommt mit dem Feinschliff, wenn der Spieltest zeigt, wo Jonas sucht.
- **Hinter dem Wurzelstumpf** steht die Kamera die ersten zwei, drei Schritte steil über der Figur (die neutrale Kamera weicht dem Mauerwerk des Stumpfs hinter ihr aus); ein Punkt für den Feinschliff.

## Schritt e: Feinschliff mit zweiter Messung

Spec: Abschnitt „Garten oben: Feinschliff (#255 X1e)“. Hub-Seite, Schritt e: „Geheimweg mit Wegweiser, Andenken draußen, Töne, Elternmenü, Platz in der Tür-Kette, Vorab-Speicher nach der Regel anheben. Zweite Messung auf dem Tablet, alle Zonen.“ Geheimweg mit Wegweiser und Andenken kamen schon mit Schritt d. Alles hinter `GARTEN_LIVE` (aus); die Welt des Kindes bleibt gleich (`mitwachsen-garten-live.test.ts` unverändert grün).

| Punkt | Wie gebaut | Wo |
| --- | --- | --- |
| Platz in der Tür-Kette | Die Tür wacht erst, wenn die Höhlen-Leiste voll ist (von jeder Art der Grotte wohnt ein Tier zu Hause) und Jonas geschlafen hat (Hub-Seite „Hinein“). Neu neutral `StagePlace.full` (die Gegend, deren Leiste voll sein muss); die vollen Gegenden rechnet `sleep` aus dem Spielstand der Tiere (`full` in mitwachsen-guide.ts) und gibt sie an `wakeDoors` und `chainNext`. Ist die Leiste nicht voll, wird der Garten übersprungen wie ein Ort mit geschlossenem Tor und kommt in einer späteren Nacht dazu; eine wache Tür schläft nicht wieder ein | src/data/games/mitwachsen-stage.ts, mitwachsen-stage-door.ts, mitwachsen-state.ts |
| Elternmenü | Der Satz zum Garten sagt, worauf die Tür wartet: „… wenn in der Grotte von jeder Art ein Tier zu Hause wohnt“ (Liste unter Stufe 4 und Satz beim Hochstellen) | src/data/games/mitwachsen-stage.ts |
| Toks Seil | An der wachen Wurzeltreppe hängt Toks Seil aus dem Schacht über den Wurzelarm der Moosranke (eine Windung um den Arm), gerade herab neben dem rechten Geländer, und liegt vorn rechts vor der untersten Stufe in zwei Ringen mit Lücke aufgerollt (Hub-Seite: „Tok hält das Seil unten am Bett“). Nach dem Review dick (0,15) und heller Hanf, damit man es über der Schulter und in 2D als Seil liest; die Rolle ist ein eigener Körper, flach am Boden (sonst läge sie in 2D unter dem Boden davor). Kein Gold | worlds/hoehle/mitwachsen-garten-tuer-look.ts (`seilParts`, `rolleParts`, `armAt`) |
| Töne | eine Liste für den ganzen Garten (unten), gegen den Code geprüft wie in der Pyramide | worlds/garten/mitwachsen-garten-toene.test.ts |
| Nur zeichnen, was im Bild ist | Die vier Zonen liegen nebeneinander im Platz; bis Schritt d waren alle Wände, Böden und Dinge des Orts je ein großes Mesh und wurden immer gezeichnet. Neu neutral zerfallen alle Teile der Szene drinnen (Wände, Band, Böden, Mauerwerk, Dinge, Laternen) in Stücke von 16 × 16 Feldern (`chunkParts`, `CHUNK`, `chunkMesh`), je Stück ein Mesh in einer Gruppe: Three.js lässt weg, was nicht im Bild ist (die Pyramide hat dasselbe). Die Zeichenaufrufe je Bild stehen in der Messung (unten) | mitwachsen-inside-body-3d.ts, mitwachsen-inside-3d.ts |
| Garten unter dem Schacht ohne Blenden | Review: Der Boden um die Figur wurde in 2D und 3D fast weiß. Der Lichtfleck bleibt nun hellgrün in drei Lagen (`pool`, `poolMid`, `poolCore`, nie Weiß), das warme Licht um die Figur wird in hellen Zonen schwächer (neu neutral `liftedNear`: ab halber Helligkeit bis auf 40 %, ohne `lift` wie bisher) | worlds/garten/mitwachsen-garten-geschichte-look.ts, mitwachsen-inside-look.ts |
| Blütenblätter | Review: Mit offener Sonnenblume hingen zwei braune Latten im Himmel, die Blütenblätter (aus 6 Feldern Höhe, bis 3,8 Felder weit, von unten im Nachtlila dunkel). Nun klein und spitz, hell wie im Sonnenlicht (`shine`), aus 2 Feldern Höhe (unter dem Auge der Kamera) und höchstens 1,95 Felder um die Mitte unter dem Schacht; ein Test hält Höhe und Fläche zu jeder Zeit | worlds/garten/mitwachsen-garten-geschichte-look.ts (`PETAL_FALL`) |
| Moosstufen heller | Review: über der Schulter ein grauer Dunst mit dunklem Band quer durchs Bild, die Knospis nur dunkle Flecken. Nun heller: `GARTEN_LIFT.moosstufen` 0,58 statt 0,45, Hintergrund und Nebel mit der Helligkeit hoch 1,5 statt im Quadrat (neutral `SKY_CURVE`), die Kanten der Stufen in Erde mit Moos statt Nachtlila (neu neutral `InsideNote.side`), die Knospis heller mit hellem Rand oben (`KNOSPI_COLORS.rim`), und in hellen Zonen wirft das Moos Licht von unten zurück (neu neutral `light.bounce`, `liftedGround`; Garten `#a4c48e`): Wesen und Kanten werden von unten nicht mehr nachtlila | worlds/garten/mitwachsen-garten-look.ts, -wesen-look.ts, mitwachsen-inside-look.ts, mitwachsen-inside-3d.ts |
| Ansehen und Messen | Anleitung für den Vater: [garten-messen.md](garten-messen.md) | – |

### Alle Töne im Garten

Die vollständige Liste, abgeglichen mit dem Code (Test `worlds/garten/mitwachsen-garten-toene.test.ts`): Jede Antwort jedes Wesens und jedes Ereignis der Geschichte läuft durch den Ton-Haken des Gartens; klingt es, steht es hier in seiner Zeile mit jeder Note, ein Gleiten um einen Ganzton oder mehr mit seiner Zielnote. Alles aus der C-Pentatonik, höchstens 0,03 laut, nie länger als 1,2 s, nur als Antwort. Melden ist still, von selbst klingt nichts: zehn Minuten im Garten mit offener Sonnenblume ohne Zutun bleiben still (`mitwachsen-garten-geschichte.test.ts`).

| Ton | Wann | Noten |
| --- | --- | --- |
| Tropfi „plip“ | als Antwort, wenn Jonas in einen Tropfi läuft, und wenn er nebenan Wasser holt | A5 aufwärts gleitend bis E6, dann E6 aufwärts gleitend bis G6, Sinus, leise (0,03 und 0,018), zusammen unter 0,2 s |
| Knospi „mmh“ | als Antwort, wenn Jonas in ihren Hügel läuft, und wenn sie nach dem Gießen aufgeht | G4 abwärts gleitend bis E4, dann E4, Sinus, leise (0,024 und 0,016), zusammen unter 0,6 s |
| Sonnenblume „mmh“ | als Antwort, wenn Jonas in sie läuft | G3 abwärts gleitend bis E3, dann E3, Sinus, leise (0,024 und 0,016), unter 0,8 s |
| Blüte | eine Knospi ist aufgegangen, nach ihrem Gähnen | E5, dann G5, Sinus, leise (0,024 und 0,02), ab 0,55 s, zusammen unter 1,1 s |
| Lichtfänger dreht sich | Jonas läuft in einen, der noch nicht gedreht ist | C6 (Dreieck, 0,018), dann G6 (Sinus, 0,012), unter 0,5 s |
| Lichtfänger glänzt | ein gedrehter, einmal je Annäherung | G6, Sinus, sehr leise (0,01), 0,2 s |
| Sonnenblume geht auf | einmal, am Ende der Geschichte | C5 E5 G5 C6 nacheinander, Sinus, leise (0,026 bis 0,02), unter 1 s |
| Wasser holen, gießen | wie überall im Spiel (`fill`, `pour`) | gebaut |
| Tür hinein | Jonas läuft in die wache Wurzeltreppe am Höhlenbett | tiefer Glockenton G4, Oberton G5 leise (gebaut, `bell`), wie jede Tür |
| Tür schläft | Jonas läuft gegen die schlafende Wurzeltreppe | sanft anstoßen wie an allem Festen (gebaut, `bump`), kein eigener Ton |
| Wurzeltreppe | zwischen zwei Zonen, kurzes Abblenden | Pling der Treppe (gebaut) |
| Tür hinaus zu Fuß, Raus-Knopf | hinaus vor die Tür am Höhlenbett | Ton des Aufwachens C5 E5 G5 (gebaut, `wake`) |
| Mond-Knopf | am Abend ins Höhlenbett | gebaut wie in der Pyramide |
| Korb-Aufzug | in Toks Korb treten, er sinkt vor die Tür am Höhlenbett | Ton des Aufwachens C5 E5 G5 (gebaut, `wake`), langes warmes Abblenden (1,6 s) |
| Morgen-Ruf | Glitzi bringt Jonas am Morgen vor die frisch erwachte Tür | gebaut (#255 K2), still abgeblendet |

### Zweite Messung (Container)

Software-WebGL ohne Grafikkarte, 1024 × 768, Seed 1, `taskset -c 0,1`, `ORT=garten node scripts/measure-inside.ts` an allen sechs Stellen in einem Lauf (Halle, Tunnel bergauf, Tropfquelle, mittlere Moosstufe, Saal des Glashauses, Garten unter dem Schacht). Bilder je Sekunde, je 10 s im Stand und im Gehen; „vorher“ ist derselbe Lauf am selben Tag vor den Stücken (`chunkParts`), „erste Messung“ die Zahl aus dem Schritt der Zone:

| Stelle | erste Messung, 3D fein | vorher, 3D fein | jetzt, 3D fein | vorher, 3D einfach | jetzt, 3D einfach | jetzt, 2D (ms je Bild) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Halle | 20,6 / 25,9 (b) | 17,3 / 20,4 | 17,9 / 20,2 | 44,3 / 21,0 | 60,2 / 26,0 | 60,3 / 59,8 (1,7 und 2,9) |
| Tunnel bergauf | 7,3 / 8,8 (b) | 4,9 / 5,0 | 5,0 / 5,1 | 13,0 / 13,6 | 15,0 / 16,5 | 57,9 / 59,2 (2,0 und 1,5) |
| Tropfquelle | 11,1 / 10,2 (b) | 7,5 / 7,7 | 7,7 / 7,8 | 18,2 / 17,9 | 22,3 / 22,2 | 59,9 / 59,9 (1,7 und 1,8) |
| Moosstufen | 13,4 / 25,0 (c) | 5,8 / 5,4 | 5,8 / 6,0 | 16,9 / 16,4 | 20,2 / 20,0 | 59,2 / 51,4 (2,0 und 2,1) |
| Saal | 10,7 / 11,1 (c) | 9,2 / 9,3 | 10,5 / 11,1 | 25,5 / 22,4 | 32,5 / 26,8 | 54,5 / 56,9 (2,0 und 1,9) |
| Garten | 19,4 / 24,2 (d) | 13,6 / 13,1 | 16,3 / 15,7 | 34,4 / 31,8 | 46,7 / 42,2 | 59,9 / 59,9 (1,6 und 1,5) |

Mit erzählter Geschichte (`STORY=1`, vorher, 3D fein): Moosstufen 11,7 / 20,0, Garten 12,1 / 12,1. Die Pyramide im selben Lauf nach den Stücken (3D fein): Halle 17,0 / 10,2, Irrgarten 5,6 / 7,6, Grabkammer 9,3 / 10,8, gleichauf mit P11.

**Zeichenaufrufe je Bild** (Review X1e: Die Stücke machen aus wenigen Meshes viele; der Container misst nur das Füllen der Bildpunkte, auf dem Tablet kann aber die Zahl der Aufrufe bremsen). Gemessen mit `World3D.drawCalls` (`renderer.info.render.calls`) im selben Lauf, 3D fein, im Stand / im Gehen, Mittel (höchstens); „ein Stück“ ist derselbe Bau mit `CHUNK` so groß, dass jede Teile-Menge ein Mesh bleibt (der Stand vor den Stücken), am 26.12.2026 nacheinander gemessen:

| Stelle | ein Stück | Stücke 16 × 16 | Bilder je s, ein Stück | Bilder je s, Stücke 16 × 16 |
| --- | ---: | ---: | ---: | ---: |
| Garten: Halle | 28 / 67 (73) | 41 / 68 (73) | 19,3 / 25,4 | 20,8 / 25,5 |
| Garten: Tunnel bergauf | 43 / 41 (44) | 83 / 84 (90) | 5,6 / 5,5 | 5,7 / 5,7 |
| Garten: Tropfquelle | 43 / 37 (55) | 76 / 67 (97) | 8,5 / 8,5 | 8,7 / 8,8 |
| Garten: Moosstufen | 37 / 36 (41) | 90 / 91 (102) | 6,5 / 6,2 | 6,6 / 6,3 |
| Garten: Saal | 18 / 18 (43) | 28 / 28 (106) | 10,3 / 10,7 | 10,7 / 11,2 |
| Garten: unter dem Schacht | 20 / 20 (42) | 30 / 33 (105) | 15,5 / 15,0 | 16,3 / 15,8 |
| Pyramide: Halle | 27 / 33 (77) | 38 / 57 (147) | 16,7 / 10,7 | 17,4 / 10,3 |
| Pyramide: Irrgarten | 53 / 42 (51) | 107 / 89 (102) | 5,7 / 7,5 | 5,7 / 7,6 |
| Pyramide: Grabkammer | 29 / 30 (90) | 43 / 49 (155) | 9,1 / 10,6 | 9,3 / 10,8 |

Die Stücke verdoppeln die Aufrufe dort, wo viele Wände nah im Bild stehen (Tunnel, Moosstufen, Irrgarten: bis gut 100 im Mittel, höchstens 155 beim Drehen). An den Stellen mit weitem Blick (Saal, Garten) kommen nur etwa 10 dazu; das war die Bedingung für größere Stücke (32 × 32) aus dem Review, darum bleibt `CHUNK` 16. Gut 100 Aufrufe je Bild sind für ein Tablet wenig; ob sie dort bremsen, zeigt die Leiste auf dem Tablet (sie schreibt die Zeichenaufrufe je Messung dazu). Wird es dort langsamer als vorher, ist der nächste Schritt `CHUNK` 32 (etwa ein Viertel der Stücke).

Was die Zahlen sagen: Mit allen vier Zonen ist jede Stelle im Container langsamer als bei ihrer ersten Messung, am meisten Tunnel und Moosstufen. Die Stücke helfen mit einfachen Wänden um 15 bis 35 % (die Halle wieder bei 60), mit feinen Wänden kaum: Dort begrenzt im Container das Füllen der Bildpunkte, nicht die Zahl der Wände. Die Schwankung zwischen zwei Läufen ist groß (die Moosstufen 5,8 ohne und 11,7 mit Geschichte, obwohl mit Geschichte mehr zu zeichnen ist). Wie in der Pyramide gilt: „Feine Wände drinnen: aus“ ist der Rückfall, 2D bleibt bei 60. Die echten Zahlen kommen vom Tablet: [garten-messen.md](garten-messen.md).

### Vorab-Speicher und Bundle

- **Vorab-Speicher:** vorab gespeichert 2 156,6 KiB, ohne Three.js 1 621,6 KiB von 1 677,1 KiB Budget (3,3 % Luft); nach dem Review (Seil als Spirale, Farben, Licht, Zeichenaufrufe) 2 157,3 KiB, ohne Three.js 1 622,4 KiB (3,3 % Luft). Der Garten ist seit Schritt b ganz darin (Paket und 3D-Teil). Nach der Regel (`PRECACHE_BUDGET` in scripts/verify-pwa.ts: angehoben erst unter 3 % Luft, dann auf gemessen + 10 %, nie auf Vorrat) bleibt die Grenze, wie sie ist. Die Entscheidung „alles vorab speichern“ gilt; die echte Zahl des Gartens: 36,2 KiB vorab (Paket und 3D-Teil; Hub-Seite: 55 bis 90 KB); Toks Seil kostet im Paket der Grotte 0,6 KiB (84,6 auf 85,2 KiB).
- **Bundle-Gate:** „Welt-Paket Garten“ 83,3 KB von 90,8 KB. „Welt-Paket Höhle“ mit Toks Seil 99,2 KB, 2,9 % Luft unter 102,2 KB, darum nach der Regel gemessen + 10 % (109,1 KB). Nach dem Review: Garten 83,6 KB, Höhle 99,6 KB, beide Grenzen bleiben.

### Wo der Plan offen war, nächstliegend gewählt

- **„Höhlen-Leiste voll“ als Bedingung der Kette, nicht der Tür selbst:** Die Hub-Seite sagt „Ist die Höhlen-Leiste voll und Jonas hat geschlafen, hängt morgens eine Moosranke mit Blüte bis ans Bett“. Gebaut ist das wie die Feuerschalen der Pyramide (`ready`): Die Leiste gehört zu den Bedingungen, unter denen der Garten in der Kette dran ist. Neu ist nur, dass sie aus den Tieren zu Hause kommt (nicht aus dem Spielstand der Pakete), darum ein eigenes Feld `full` statt `ready`.
- **Die Tür bekommt keinen eigenen Ton:** Schritt b ließ die Töne der Tür für den Feinschliff offen. Hinein klingt die Glocke wie an jeder Tür, schlafend stößt Jonas sanft an wie an allem Festen (der gebaute Ton des Anstoßens), wie an der Pyramide. Die Regeln wollen wenige sanfte Töne, nur als Antwort; ein eigenes Rascheln an der schlafenden Treppe hätte zum Hineinwollen eingeladen, ohne dass es geht.
- **Toks Seil, nicht Tok:** Tok ist der Bote der Grotte mit eigenen Regeln draußen (er kommt und geht mit der Bahn); ihn fest an die Treppe zu stellen, änderte seine Regeln in Jonas' Welt. Sein Seil zeigt, dass der Korb oben an ihm hängt, und es hängt nur an der wachen Tür.
- **Die Kamera nach jeder Wurzeltreppe:** Die Bilder zeigen sie in allen vier Zonen für zwei, drei Schritte etwas steiler über der Figur, weil hinter ihr Wurzelwerk steht (Schritt d nannte nur den Wurzelstumpf im Garten). So will es die neutrale Regel der Kamera (P1: lieber steiler als seitlich, nie eine Wand vor der Figur); Rücken, Blickrichtung und das nächste Ziel sind zu sehen. Ob es Jonas stört, zeigt der Spieltest (f), die Anleitung fragt danach.
- **Glitzi zeigt im Garten noch nicht den Weg:** wie in Schritt d entschieden, erst wenn der Spieltest zeigt, wo Jonas sucht.
- **Blütenblätter unter dem Auge:** Die Hub-Seite sagt nur „Blütenblätter segeln den Schacht hinunter“. Aus 6 Feldern Höhe sah man sie über der Schulter vor dem Himmel. Gewählt: aus 2 Feldern (knapp unter dem Auge der Kamera, 2,15) um die Figur unter dem Schacht; so segeln sie vor dem Moos und um Jonas herum.
- **Nur zeichnen, was im Bild ist, neutral:** Die zweite Messung zeigte alle Zonen langsamer als bei ihrer ersten Messung; mit jeder Zone kamen Wände dazu, die immer mitgezeichnet wurden. Statt am Garten zu sparen, zerfallen die Teile der Szene für jeden Ort in Stücke; die Pyramide bekommt das mit, ohne dass sich ihr Bild ändert. Es hilft vor allem dem Rückfall „Feine Wände drinnen: aus“; ob das Tablet mit feinen Wänden reicht, zeigt erst die Messung dort.

