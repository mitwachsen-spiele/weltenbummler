# Die Wolkenwelt (Regenbogenwelt): Plan

Im Repo seit Lieferung 0 (Issue #20, Tracking #29). Der Plan steht unten unverändert, nur Pfade und Namen sind gegen den Code berichtigt; Zahlen im Plantext sind Stand der Planung. Gemessen und entschieden ist am Ende: **Budget-Entscheid** und **Spike** (beide aus Lieferung 0). Wo der Spike den Plan berichtigt, steht es dort unter „Berichtigungen am Plan“.

Stand: 28.11.2026. Grundlage sind das Spiel-Repo weltenbummler (HEAD a5113da) und die Hub-Seiten. Weicht der Plan vom Wunsch des Vaters oder von alten Absprachen ab, steht das als **Abweichung** dabei. Der Wunsch des Vaters hat Vorrang.

## Kurz gesagt

Hat das Kind auf der Lichtung, im Eis und in der Höhle **jedes Tier einmal getroffen**, zieht beim nächsten Einschlafen eine Sternschnuppe über das Bett. Das ist der Wortlaut des Vaters: „in allen Welten alle Tiere getroffen“. Ob es reicht, sie zu treffen, oder ob sie heimgebracht sein müssen, ist Frage 0. Das gilt für jedes Bett. Beim Aufwachen liegt neben genau diesem Bett ein runder **Glitzerdrache** eingerollt auf einem Wolkenkissen. Er niest Glitzer und wacht auf. Sein Wolkensattel leuchtet golden. Das Kind setzt sich darauf, und der Drache fliegt mit schwingenden Flügeln von diesem Bett zur Bucht des Wolkentors.

Stellt sich die Figur auf die Torplatte, pustet der Drache **Glitzerfeuer** auf die schlafende Riesenwolke. Sie kichert, niest und gähnt. Ihr Bauch wird zur Treppe, und ein Regenbogen baut sich auf. Diese Animation gibt es in 3D schon.

Dahinter liegen **sechs einzelne Wolkeninseln** im Ring um eine freie Himmelsmitte. Regenbogenbrücken und zwei Trage-Wölkchen verbinden sie. Dort leben **acht Tierarten zu je vier Tieren**. Für das Kind freigeschaltet wird zuerst ein kleinerer Teil: vier Inseln, vier Arten, Drache, Flug und Tor. Dazu kommen ein Wolkenbett, Regenbogenbeeren, ein Gieß-Wölkchen, ein Trampolin, eine Regenbogenrutsche und ein Glitzerbrunnen. Die Rundfahrt ist eine **Glitzerblase**, eine große schillernde Seifenblase mit Sitz, mit Zahlensteinen 1–4. Nach der Öffnung pendelt der Drache als Fahrzeug zwischen Lichtung und Wolkenwelt.

---

## A) Der Weg dahin

### Auslöser
- **Bedingung:** `allMet(s)` (neu, rein, in `mitwachsen-guide.ts`). Für jede Gegend ohne `behind` oder mit offenem Tor gilt: Jede Art dieser Gegend steht in `s.met`, das Feld gibt es schon im Spielstand. Heute sind das Lichtung, Eis und Höhle. Tiere der endlosen Landschaft zählen nicht.
  - **Abweichung zu den bisherigen Toren, ausdrücklich:** Am Eistor gilt `full`, also von jeder Art ein Tier auf der Wiese. Hier gilt auf Wunsch des Vaters „getroffen“. Treffen geht nebenbei, Heimbringen über Brücken, Tore und Gänge dauert viel länger. Will der Vater es strenger, wird `allMet` zu `allFull` (Frage 0).
- **Keine zweite, versteckte Bedingung.** Eine Heimfahrt mit der Höhlenbahn als zusätzliche Voraussetzung gibt es nicht. Die Laternenfahrt bleibt „Zierde, nie Bedingung“ (mitwachsen-rider.ts:130, docs/todo.md:48). „Eins nach dem anderen“ bleibt trotzdem gewahrt: Wer alle Höhlentiere getroffen hat, war lange in der Höhle, die Bahn ist dann nicht mehr neu.
- **Torschlüssel:** `GATES.wolken.opens = { key: 'drache', after: 'hoehle' }` statt `'never'`, aber **hinter dem Schalter `WOLKEN_LIVE`** (nach dem Muster des früheren `BAHN_LIVE`/`bahnOn` in `src/data/games/mitwachsen-live.ts`, entfernt mit acf81f0). Ist er aus, gilt weiter `'never'`, und `wolken` fehlt in der Hüllenrechnung (`roomOf`). Mit `?entwickler=wolken` gilt der neue Stand. Eingeschaltet wird mit Lieferung 4. Der Drache ist ein Bote wie Tok und zählt nicht in der Leiste.
- **Paket rechtzeitig laden:** reine Regel `wolkenWanted(s) = keyInPlay('wolken', open) && allMet(s)` nach dem Muster `bahnWanted`, eingehängt in `Packs`/`needsPack`. So ist das Wolkenpaket beim Einschlafen in jedem der drei Betten schon geladen und kann `faellig` schreiben. Test für alle drei Betten.
- **Reihenfolge, Abweichung auf Wunsch des Vaters, ausdrücklich:** Die Wolkenwelt kommt als vierte Welt, vor der Wasserwelt. In Reisewege stand: „Die Nummer ist die Reihenfolge, in der die Welten aufgehen“, mit den Wolken als 8 und Finale. Reisewege wird umnummeriert. Im Torplatte-Entwurf war die Bedingung des Wolkentors „die Wolkenbrücke“. Jetzt ist es der Glitzerdrache. Der Otter (docs/todo.md:121) kommt neu nach der Wolkenwelt: „Wolken-Leiste voll und erster Heimflug mit dem Drachen“.

### „Noch nicht“: Was fehlt, zeigt die Torplatte
- Steht die Figur vor der Öffnung auf der Torplatte des Wolkentors, zeigt das Tor über `hint`/`View2D.lacks` den **nächsten fehlenden Schritt**, wie am Eistor (`missing`):
  1. den Umriss der ersten noch nicht getroffenen Art, in der Reihenfolge Lichtung, Eis, Höhle,
  2. wenn alle getroffen sind und der Drache noch nicht kam: einen goldenen Umriss des Drachen mit Mond („schlafen gehen“).
- `missing` wird über alle offenen Gegenden erweitert, der Test „was fehlt“ ebenso. Es gibt keinen Zähler und kein Rot. Der Klangstein am Tor bleibt unverändert, das „Noch nicht“ zeigt die Torplatte.
- Die Eltern sehen damit am Tor, woran es liegt. Eine Eltern-Abkürzung „Nächste Welt öffnen“ entscheidet der Vater (Frage 9).

### Nach dem Schlafen passiert etwas
1. **Einschlafen** in **irgendeinem** Bett (Lichtung, Schneebett im Gletschertal, Grottenbett) bei erfüllter Bedingung: Gespeichert wird `packs.fahrt.wolken = { stage: 'faellig', bett: RegionId }`. Während der Schlafblende zieht langsam eine Sternschnuppe mit Glitzerschweif über das Bett, rechts oben hinein und auf den Platz neben dem Bett. Sie kündigt an, so taucht nichts plötzlich auf. Bei reduzierter Bewegung gibt es statt der Sternschnuppe nur ein ruhiges Leuchten an diesem Platz.
2. **Aufwachen** (`wake`): Der Drache liegt eingerollt auf seinem Wolkenkissen, auf dem freien Platz neben genau diesem Bett, auf der anderen Seite als der Futtertrog (Lage in `HOMES` je Gegend, neues Feld `guest`). Er schnarcht kleine Glitzerwölkchen. Der Bote sieht `wake` in der Ereignisliste, wie Tok heute.
3. **Läuft das Kind hinein:** Der Drache niest Glitzer, gähnt und streckt die Flügel. Er trillert G5–A5–C6 mit einem Flügel-Fwupp. Der Sattel pulsiert golden, denn Gold heißt „hier kannst du etwas tun“.
- **Abweichung von Reisewege, ausdrücklich:** Dort galt: „Bote nicht nach dem Schlafen, Schlafen im Spiel weckt ihn nicht“, gegen Schummeln. Jetzt kommt der Drache nach dem Schlafen. Schummeln lohnt sich trotzdem nicht, denn verdient wird er nur durch die getroffenen Tiere. Das Schlafen ist nur der Moment, in dem er kommt. Wer vorher schläft, wacht ganz normal auf.
- **Medienzeit:** Schläft das Kind zur „ins Bett“-Zeit ein (`late`, ab 25 min), kommt der Drache ebenfalls. Er bleibt aber schlafend auf dem Kissen und wacht erst am nächsten echten Spieltag auf (Haken `dawn`, gespeichert `schlaeft: true`). Für das Ritual heißt das: „Morgen fliegt ihr zusammen.“ (Frage 2)
- **Folgende Tiere:** `sleep` schickt sie ohnehin heim (state.ts:603). Beim Flug folgt also niemand. Bei späteren Fahrten gilt die Fahrzeugregel: Tiere fahren nie mit.

### Aufsitzen
- Aufsitzen geht mit einem neuen Druck oder durch Antippen. Danach bleiben 2 s, um mit einem Pfeil weg wieder abzusteigen, dann hebt der Drache ab. Gelenkt wird nie. Jeder Druck im Flug macht einen Glitzerpuff mit Triller, höchstens alle 1,5 s.
- **Abweichung von „Figur sitzt nie auf einem Tier“, ausdrücklich:** Die Figur sitzt **auf** dem Drachen, in einer tiefen Sattelmulde aus Wolkenbauschen mit Lehne und zwei Griffen. Die Gondel aus Reisewege fällt weg. Gegen die Nähe zu Minecraft hilft: Der Drache ist ein Fahrzeug-Wesen und Bote, kein Tier der Leiste. Er ist rund und pastellig, ohne Zähne, Stacheln und Zügel. (Frage 3)

### Der erste Flug: eigene Fahrart `flight`
Die Fahr-Engine kennt nur Pendel mit `stops: { home; out }` (mitwachsen-rider.ts:95). `Vehicle.route` sieht die Figur nicht, und Strecken werden je Welt einmal gecacht (`stopsOf`). Drei Starts an drei Betten passen da nicht hinein. Deshalb gilt, geklärt in einem **Spike vor Lieferung 3**:
- **(a) Eigene Fahrart `flight`** im Paket der Fahrzeuge: Start ist das Bett aus `packs.fahrt.wolken.bett`, Ziel die Bucht des Wolkentors. Die Strecke ist ein Feldweg ohne Höhe, gerechnet aus Weltdaten (Bettlage, Gang des Tors, Bucht des Wolkentors), ohne Import aus anderen Paketen. Sie setzt keine Felder (Spec 161).
- **(b) Höhe nur im Bild:** Das Wolkenpaket rechnet die Höhe als Funktion des Fortschritts `z(pos)`. Alle Strecken haben dieselbe Form: **steigen, Bogen, sinken**. Die Flughöhe liegt mindestens 2 über der höchsten Zelle unter der Strecke.
- **(c) Aussteigen nur an Start und Ziel.** Unterwegs steht die Figur logisch auf dem Feldweg unter dem Drachen, auch über Felsring und Wiese. Der Spike klärt, ob das ohne Ausnahme in `standHeight` geht.
- **(d) Bytes:** Größe von `flight` im Paket der Fahrzeuge (heute 10,0 von 11,0 KB) und im Kern mitmessen. Wird es knapp, gilt die dokumentierte Regel für Grenzen.
- Das Tempo passt sich der Länge an, jede Fahrt dauert 15–20 s.

| Bett | Strecke | Dauer | Höhepunkte |
|---|---|---|---|
| **Lichtung (0,0)** | 2 s senkrecht hoch, dann ein weiter Bogen über die Wiese und an Baum und Pilz vorbei, dann sinken in die Bucht des Wolkentors | ca. 15 s | Tiere auf der Wiese winken, Wolkenschatten, Wolkentor kommt in Sicht |
| **Schneebett (Gletschertal)** | Aufstieg, das Tal entlang zum Gang, über das offene Eistor, über den Felsring, quer über die Lichtung zur Bucht | ca. 20 s | Pinguine winken, Flug über das eigene Tor, Glocke beim Gegendwechsel |
| **Grottenbett** | Die Grotte ist „hell, ohne Decke“ (`night: 0.8`). Der Drache steigt deshalb **senkrecht wie ein Aufzug** in den Himmel, über den Felsring. Er leuchtet dabei (`halo`), Glühwürmchen tanzen mit. Dann geradeaus über die Lichtung zur Bucht | ca. 20 s | Aufstieg aus der Grotte, Kristalle glitzern von oben, Glocke |

- Der senkrechte Aufstieg umgeht die Biegung der Grotte (`bend`). **Abweichung** von der Reisewege-Regel „Fluggeräte fliegen nur über ihren eigenen Ringteil“, nur für diesen ersten Flug.
- Die Kamera dreht im Flug nie zur Torfront (Spec 177). Bei reduzierter Bewegung fliegt der Drache ruckweise, ohne Flügelschlag und ohne Glitzer, die Töne bleiben. Im Fahrzeug schläft man nie ein.
- **Landung** in Reihe 3 der Bucht neben der Torplatte. Die Figur steigt auf ein begehbares Feld höchstens eine Stufe daneben ab (ride.ts:381).

### Torplatte und Glitzerfeuer (Ritual, etwa 3,5 s, ohne Zeitgrenze davor)
- **Vorher:** Die Figur steht 0,4 s still auf dem Wolkenkissen. Die Platte federt 2 Voxel tief, macht puff und pulsiert golden. Dann folgt das Vorspiel (`leadTicks`): Die Kamera dreht zur Front.

| Zeit | Was passiert |
|---|---|
| 0,0 s | Der Drache hüpft neben die Riesenwolke und holt tief Luft. Bauch und Backen werden rund, die Bauchsterne leuchten. |
| 0,8 s | **Glitzerfeuer:** ein weicher Strom aus runden Funken und Sternchen in Vanille #ffe9a8, Hellgelb #fff6c2, Rosa #f6c1d1, Mint #8fe0c4 und Hellblau #9fd3f2. Kein Rot, kein Aktionsgold, keine Flammenzungen. Dazu ein aufsteigender Lauf C–D–E–G–A. |
| 1,5 s | Die Funken kitzeln die Nase der Wolke. Sie kichert, niest ein weiches „Hatschi“ und gähnt. Die vorhandenen Phasen am Öffnungsgrad laufen (gate-wolken.ts:96-99). |
| 2,0–3,5 s | Der Bauch wird zur Treppe, der Regenbogen baut sich Band für Band auf. |
| ab 3,5 s | Akkord mit höchstens 5 Stimmen. Das Tor ist offen und sofort gespeichert. Die Lichterkette der Wegsteine (Wolkenbällchen) läuft vom Lichtungsbett zum Tor. Der Drache kreist einmal um den Regenbogen und fliegt voraus durch das Tor. |

- Jede Taste lässt die Figur hüpfen und den Drachen ein kleines Extra-Glitzerwölkchen pusten. Es gibt keinen Fehlerton.
- **In 2D und bei reduzierter Bewegung** kommt eine **Postkarte**: Der Drache pustet Glitzer, die Wolke lacht, darüber der Regenbogen. Das Tor ist sofort offen, die Töne bleiben.
- Der Regenbogen der Riesenwolke bekommt die Pastell-Palette `RAINBOW_SOFT` (siehe B). Die heutige `RAINBOW` in gate-wolken.ts:21 enthält Rot (#e8504a) und wird ersetzt.
- Danach blinzelt die Riesenwolke alle 6–9 s („Tor schaut zurück“).

### Sonderfälle
- **Das Kind steigt nicht auf:** Der Drache wartet am Bett, macht etwa alle 20 s einen leisen Glitzerpuff und ruft leise (Sight, Funkelfreund). Geht das Kind weg, flattert er in 3–4 Feldern Abstand hinterher und steht nie im Weg.
- **Weltgrenze, Ausnahme für den Boten `drache`, ausdrücklich:** Jedes Tier gehört heute zu einer Welt, fremde Tiere setzen sich am Tor auf Warteplätze (mitwachsen-border.ts), Tok verlässt die Lichtung nie. Der Drache darf als Bote durch offene Tore und Gänge folgen. Er steht nie auf Torplatte oder Gleis. Läuft das Kind zu Fuß zum Wolkentor, landet er neben der Platte, und das Ritual läuft genauso. Der Fußweg geht immer, er ist das Sicherheitsnetz für das Kind. Test: vom Grottenbett zu Fuß bis zur Bucht des Wolkentors.
- **Das Kind schläft woanders:** Der Drache liegt beim Aufwachen an diesem Bett (`bett` wird überschrieben). Er folgt den Betten, solange das Tor zu ist.
- **Neu laden:** Der Drache liegt wieder am Bett der Gegend, in der die Figur ist. Ist die Figur in keiner Gegend mit Bett, liegt er an `bett`.
- **Prüf-Stände für Entwickler** (in `mitwachsen-dev.ts`, speichern nie etwas, dem Kind helfen sie nicht):
  - `?entwickler=wolken` – Blick in die Welt
  - `&drache=1` – alle Tiere getroffen, Drache fällig
  - `&bett=eis|hoehle` – Aufwachen an diesem Bett
  - `&abend=1` – Drache schläft bis `dawn`
  - `&tor=1` – Tor offen, Drache als Pendel
  - Mit Unit-Test in mitwachsen-dev.test.ts und Browser-Test in 2D und 3D.

### Nach der Öffnung (schon mit Lieferung 4)
- Der Drache ist ab der Öffnung das **Fahrzeug der Wolkenwelt**, ein Pendel wie Schlitten und Höhlenbahn (`RideId` um `'wolken'` erweitert, Eintrag in `RIDES`). Sein Halt auf der Lichtung ist ein Hügel mit Wolkenkissen am Wolken-Portalstein, auf einer Linie mit Pfad und Tor (Reiseknoten d). Der Halt in der Welt ist das Drachenkissen auf der Ankunftswolke. Hinflug: niedrig über die Lichtung, dann am Regenbogen hinauf.
- So gibt es keine Lücke: Der Klangstein verspricht „fliegen, so oft du willst“ erst, wenn es das Pendel gibt. Neuladen stellt den Drachen über `parked` an den Halt der Gegend der Figur.
- Die Halte an Schneebett und Grottenbett verschwinden nach der Öffnung. So bleibt es übersichtlich (Frage 3).
- **Klangstein `CLOUD_STONE`** am Wolkenbett ([-3,1], wie `CAVE_STONE`), Text siehe E. Dazu der **Portal-Partner** im Ring um das Wolkenbett.
- **Festfahrt** (Lieferung 6) beim ersten Heimflug mit voller Wolken-Leiste: Der Drache fliegt eine Schleife über die Lichtung, alle Fahrzeuge tuten (zusammen höchstens 6 s), dann kommen ein großer Regenbogen und der erste Stern.

---

## B) Die Welt

### Lage
- Neue Gegend `wolken` mit `room`. Die Fläche ist 48 × 64 Felder groß (u −24..24 quer, v 0..64 vom Gang weg), nach dem Muster der Grotte (Fläche + Klippen 5): `room: { rx: 53, ry: 69, gap: 2 }`.
- In REGIONS kommt `wolken` **vor `hoehle`**, denn die Welt mit `bend` muss die letzte mit `room` sein (grotte.test.ts:444-450). Dadurch kann sich die Lage der Grotte für einzelne Seeds verschieben, mit Gleis und Bahnhof Fledermaus. Deshalb:
  - Solange `WOLKEN_LIVE` aus ist, fehlt `wolken` in der Hüllenrechnung. Die Welt des Kindes bleibt unverändert.
  - Die Verschiebung kommt erst mit dem PR, der freischaltet (Lieferung 4). Vorher misst ein Lauf über `seedsFor`, wie viele Seeds betroffen sind. In diesem PR laufen die Bahn-Tests (Streckenlängen, `LONG_RIDE`) erneut.
  - Steht die Figur nach dem Laden auf keinem gültigen Feld, kommt sie ans Bett. Spielstände dürfen verloren gehen, einen Test gibt es trotzdem.
  - Die Alternative ist, dass `hullOf` die Biegung lernt und die Wolken nach der Höhle kommen (Frage 7).
- Durch das Tor führt die Wolkentreppe in den Gang aus `cloud` (world.ts:674). Er mündet bei (0,0) auf der Ankunftswolke.
- Zwischen den Inseln liegt Boden `sky`: In 2D scheint dort der Himmel durch, in 3D schweben die Inseln mit Seiten bis −4. Unter den Inseln ist Himmelsfarbe, nie Schwarz.

### Sechs Inseln im Ring um die Himmelsmitte
Koordinaten sind Mittelpunkte (u, v) im Wolkenraum. Die Höhe gilt für die Oberfläche, jede Stufe ist höchstens 1. **Fett** markiert, was zur ersten Freischaltung gehört.

| Nr. | Insel | Mitte | Radius | Höhe | Was dort ist | Tiere |
|---|---|---|---|---|---|---|
| 1 | **Ankunftswolke** | (0, 6) | 6 | 1 | Gangmündung, Klangstein des Tors, Drachenkissen (Halt des Drachen), Portalstein | – |
| 2 | **Kuschelwolke** (Zuhause) | (−13, 20) | 9 | 2 | Wolkenbett, `CLOUD_STONE`, Wiese r6, Wolkentrog [−4,3], Wolkenschale [4,3], Regenbogendach (Unterstand), Gieß-Wölkchen mit Pfütze, Steg der Glitzerblase bei (−5, 25) mit Zahlensteinen 1–4 | Wolkenalpaka, Flamingo |
| 3 | **Hüpfwolke** | (14, 19) | 7 | 1 | Wolken-Trampolin (3×3) in der Mitte | Ara, Pfau |
| 4 | **Blütenwolke** | (−15, 42) | 8 | 2 (Rand 3) | Regenbogenbüsche (Futterquelle), Pusteblumenwiese, Papierdrache am Pfahl | Einhornfohlen, Regenbogenfalter |
| 5 | Regenbogenberg | (14, 44) | 8 | 1 bis 5, Gipfel bei (14, 49) | Regenbogenrutsche, die spiralförmig um den Berg zum Südfuß führt | Wolkenkätzchen, Sternkäfer |
| 6 | Sternwolke (Belohnung) | (0, 58) | 5 | 6 | Glitzerbrunnen, Sternenteich, abends Sterne zum Antippen | keine Pflicht-Tiere |

- **Himmelsmitte** (0, 31), Radius etwa 8: Sie bleibt frei. Dort liegt die Schleife der Glitzerblase, beim Weltbau als `Cell.lane` freigehalten.

### Verbindungen
- **Regenbogenbrücken** (neue Bodenart `rainbow`): 3 Felder breit, mit Geländer aus `cloudpuff`, das man nicht betreten kann. Sie wölben sich in Stufen von je 1 hinauf und wieder hinab. Fünf Brücken schließen den Ring:
  - **A Ankunft–Kuschel:** etwa 8 Felder, Höhe 1→2
  - **B Ankunft–Hüpf:** etwa 8 Felder, eben 1, in der Mitte ein Buckel auf 2
  - **C Kuschel–Blüten:** etwa 12 Felder, 2→3→2
  - D Hüpf–Berg: etwa 16 Felder, an der Innenseite (u ≈ 10), 1→2→1
  - E Blüten–Berg: etwa 14 Felder, quer bei v ≈ 46, nördlich der Schleife der Glitzerblase, 2→3→2
  - Jede Insel mit Tieren ist zu Fuß vom Bett und vom Tor erreichbar. Das ist eine Invariante mit Test, in jeder Ausbaustufe.
- **Trage-Wölkchen** (2 Stück, kommen mit Regenbogenberg und Sternwolke): kleine runde Wölkchen mit Gesicht am Inselrand. Sie sind Spielgeräte wie der Rodel, nicht das Fahrzeug der Welt. Technisch eine kleine eigene Fahrart **`ferry`**, festgelegt im Spike: zwei Halte in derselben Welt, immer da, ohne Stufe, Wimpel und Festfahrt, kein Eintrag in `packs.fahrt`. Bytes im Paket der Fahrzeuge einplanen.
  - T1 Regenbogenberg-Gipfel (14, 49), Höhe 5 → Sternwolke (4, 57), Höhe 6
  - T2 Blütenwolke-Nordrand (−10, 47), Höhe 3 → Sternwolke (−4, 56)
  - Beide sind der Weg auf die Sternwolke, hin und zurück.
  - **Bedienung wie beim Rodel:** Einsteigen wie überall (hineinlaufen oder antippen, das Wölkchen sinkt kurz ein, puff). In den ersten 2 s steigt ein Pfeil weg wieder aus. Unterwegs (4–5 s) ist jeder Druck ein Winken mit Puff. Am Ziel steigt die Figur nach 1 s auf ein Feld der Insel aus. Gold gibt es nicht.
  - Folgende Tiere schweben auf eigenen Mini-Wölkchen hinterher.
  - Test: Die Figur steht nie auf `sky`, auch nicht bei Druck während des Schwebens.

### Rand und Sicherheit
- Auf `sky` kann man nicht stehen (`standHeight`), also fällt niemand hinunter.
- Jeder Inselrand trägt einen sichtbaren Wolkenwulst aus `cloudpuff`. Neue Rand-Antwort für `cloud` (wie `edge` an Hecke, Eisklippe und Grottenwand, `mitwachsen-edge.ts`): Läuft das Kind dagegen, federt die Wolke zurück, macht „boing“ und lässt ein paar Wölkchen aufstieben, höchstens alle 1,5 s.
- Wind schiebt die Figur nie.

### Material, Farben, Licht, Wetter
- **Eine Palette für Regenbögen:** `RAINBOW_SOFT`, sechs Pastellbänder ohne Rot (etwa #f7b3c2, #ffcf9e, #fff0a8, #bfe8b0, #a9d8f5, #cdb8f0), als einzige Quelle für Brücken, Regenbogen der Riesenwolke, Drache, Glitzerblase und Regenbogendach.
- **Gelände** in 8×8-Pixel-Blöcken: Wolke `cloud` mit Oberseite #ffffff, Seite #eef4fb und Unterseite #d6e2ef, ohne Muster. Neu ist `rainbow` mit zwei Kacheln (Streifen längs und quer) aus `RAINBOW_SOFT`. Himmel #9fd3f2 und hell #cfe9f8. Auf der Wiese der Kuschelwolke wächst Wolkenklee (Deko). Der Fingerabdruck in `mitwachsen-terrain-hash.test.ts` wird bewusst neu gesetzt.
- **Gold nur, wo das Kind etwas tun kann** (Spec mitwachsen.md:525). Deko-Glanz in Vanille #ffe9a8, Hellgelb #fff6c2 oder Bernstein #ffc06a, `halo` nur in diesen Tönen. Aktionsgold (#ffd45a, `--gold-*`) gibt es in der Wolkenwelt nur am Sattel bis zur ersten Fahrt, an der Torplatte, am Hinweis-Umriss und an den Zahlensteinen der Rundfahrt. Test: kein Aktionsgold an Tieren und Deko der Wolkenwelt.
- **Feine Dinge:**
  - Wolkenbett mit Steppdecke (`steppdecke`) in Pastellstreifen und Kopfteil als Wolkenbausch
  - Regenbogendach: vier Pfosten aus `holz`, Dach als Bogen in sechs Bändern
  - Glitzerblase: Hülle halb durchsichtig mit schillerndem Rand, Sitz aus `stoff`
  - Tröge in `lack`
  - `halo` nur an kompakten Teilen: Sterne, Beeren, Brunnen, Bauchsterne des Drachen
  - Keine neuen Three.js-Klassen (die Blase nutzt ein vorhandenes Material mit Durchsicht)
- **Licht:** neuer Eintrag `MOOD_LIGHT.wolken`, tagsüber hell und pastell, abends rosa-gold. Auf der Sternwolke tiefblau mit Sternen, nie dunkel.
- **Wetter:** Sonnenregen aus dem Gieß-Wölkchen-Himmel, kurz, danach ein kleiner Regenbogen. Dazu eine leichte Brise, die den Papierdrachen tanzen lässt. **Nie Gewitter**, denn davor hat der Drache Angst, das sagt schon der Klangstein. Bei Sonnenregen gehen die Tiere unter das Regenbogendach.

---

## C) Tiere: acht Arten zu je vier (32, wie die Höhle)

Geprüft gegen alle vorhandenen Arten, es gibt keine Dopplung. Weggelassen sind Schaf, Fuchs und Biene (Lichtung, auch Wildtiere), Polarfuchs (Eis), Hummel (zu nah an der Biene), Marienkäfer (rot) und Kolibri (zu klein, zu nah am Falter). Alle Tiere sind rund, aus wenigen Quadern gebaut, mit `outline` und Mustern aus SKINS. Je Insel gibt es höchstens einen kleinen Flieger. **Fett** sind die vier Arten der ersten Freischaltung.

| Art | Quader-Aufbau in Worten | Farben | Gangart | Ton | Wohnt auf |
|---|---|---|---|---|---|
| **Wolkenalpaka** | Kastenkörper 6×5×8 mit Muster `fell`, langer Hals 3×5×3, Kopf 4×4×4 mit Ponybausch, zwei spitze Ohren, vier kurze Beine | Fell #f7f4ee, Ohren innen #f6c1d1, Augen #2b3a52 | huepfen | weiches „hmm“, C4, Sinus 0,3 s | Kuschelwolke |
| **Flamingo** | Tropfenkörper 4×4×6, S-Hals aus drei kleinen Quadern, Kopf 2×2×3 mit gebogenem Schnabel, zwei dünne Beine; steht manchmal auf einem | #f5a3c0, Schnabelspitze #2b3a52 | watscheln | „tröt“, G4, Dreieck 0,2 s | Kuschelwolke (an der Pfütze) |
| **Ara** | runder Körper 4×5×4, Kopf 3×3×3 mit Hakenschnabel, langer Schwanz 1×1×5 | Himmelblau #3fa7e0, Bauch Vanille #ffe9a8, Schnabel #e8e2d0; kein Rot | huepfen | „rah“, D5 kurz | Hüpfwolke |
| Pfau | Körper 4×4×5, kleiner Kopf mit Krönchen aus drei Punkten, hinten ein Rad aus 7 flachen Fächern | Körper #3f7fd0, Rad in `RAINBOW_SOFT` mit Augen in Hellgelb #fff6c2 (halo); schlägt beim Singen das Rad auf | watscheln | Akkord C–E–G, leise | Hüpfwolke |
| **Einhornfohlen** | Pony-Körper 5×5×7, Kopf 3×4×4, Mähne aus 6 kleinen Würfeln in `RAINBOW_SOFT`, kurzes **rundes** Hörnchen (Kegelstumpf, keine Spitze) | Weiß #fbfbff, Hörnchen Vanille #ffe9a8 mit halo, Hufe #f6c1d1 | huepfen | Glöckchen-Wiehern G5–C6 | Blütenwolke |
| Regenbogenfalter | Körper 2×2×4, vier flache Flügel je 5×5, langsamer Flügelschlag | Flügel in Pastellstreifen aus `RAINBOW_SOFT`, Körper #2b3a52 | flattern, tief über den Blüten | Glöckchen A5 | Blütenwolke |
| Wolkenkätzchen | runder Körper 5×4×6, Kopf 4×4×4 mit zwei runden Ohren, Wolkenbausch als Schwanz, vier Stummelbeine | Weiß-Hellgrau #eef1f6, Nase und Ohren innen #f6c1d1, Augen #2b3a52 | huschen | leises „mau“, E5 | Regenbogenberg |
| Sternkäfer | halbe Kugel 3×2×3 als Panzer, kleiner Kopf, sechs Stummelbeine | Panzer Lavendel #cdb8f0 mit 5 Punkten in Vanille #ffe9a8; deutlich anders als der Drache | huschen | Klick E5 | Regenbogenberg |

- **Treffen und Einsammeln** wie überall: Hineinlaufen lässt das Tier singen, beim ersten Mal ist es getroffen (`met`), dann folgt es im Gänsemarsch. Die Brücken sind 3 breit, da passt der Gänsemarsch. Bis 2 Felder an der Wiese der Kuschelwolke ziehen alle Folgenden zugleich ein (NEAR_MEADOW). Kennungen: `wolken:<art>[:n]`.
- **Ankunft der übrigen vier Arten** (Lieferung 5): Sie kommen mit Regenbogenberg und Sternwolke. Der Funkelfreund zeigt einmal zur neuen Brücke D, „Neue Freunde sind da“. Eine schon volle Wolken-Leiste wird dadurch wieder unvollständig, das ist gewollt und freundlich: Es gibt etwas Neues zu entdecken. Für spätere Tore zählen alle acht Arten, sobald sie da sind.
- **Futter:** Regenbogenbeeren. Am Regenbogenbusch auf der Blütenwolke läuft man hinein und bekommt den Korb (vorhandenes Flag `basket`). Dann trägt man ihn zum Wolkentrog [−4,3] auf der Kuschelwolke. Der Busch trägt glitzernde Beeren (halo in Vanille) und wächst nach 300 Takten nach.
- **Wasser:** Das Gieß-Wölkchen schwebt über der Pfütze neben der Wiese und tröpfelt wie eine Tropfquelle. Man füllt dort den Eimer (`bucket`) und gießt ihn in die Wolkenschale [4,3]. Ist sie voll, steht kurz ein kleiner Regenbogen darüber.
- **Technik:** keine neuen Trage-Flags, denn das Kernbudget ist knapp (194,5 von 203,4 KB). Neu sind Deko-Arten in `Cell` (mitwachsen-cell.ts) und Einträge in `mitwachsen-chores.ts`:
  - `SOURCES.rainbowbush = 'pick'`
  - `BOWLS.cloudtrough = 'berries'`
  - Wasserquelle `raincloud` (füllt den Eimer) und Wassertrog `cloudbowl`
  - Bytes im Kernbudget je Lieferung messen. Gold gibt es nicht an Quellen und Trögen.
- **HOMES `wolken`:** Wiese r6, Futter [−4,3], Wasser [4,3], Unterstand Regenbogendach, `guest` (Drachenkissen) auf der freien Bettseite.

---

## D) Attraktionen und die Rundfahrt

Jede Attraktion und jeder Halt ist eine `Sight`. Die Sehenswürdigkeit ruft leise, der Funkelfreund zeigt sie. Jede neue PackEvent-Art kommt in `SIGHT_OF` und `PACK_TYPES`.

- **Riesenwolke** (Ankunft): blinzelt alle 6–9 s und lacht, wenn man auf die Treppe hüpft.
- **Wolken-Trampolin** (Hüpfwolke, 3×3, Rand aus Wolkenbauschen): Draufstellen, dann lässt jeder Druck die Figur hochhüpfen (im Bild z bis 3) mit puff. Die Töne steigen C–D–E–G–A. Ara und Pfau hüpfen mit. Es gibt keine Punkte. Ereignis `hop`. Das verspricht schon der Klangstein.
- **Regenbogenrutsche** (Regenbogenberg): bergab wie der Rodel (`SlideSpec`), vom Gipfel (Höhe 5) eine Spirale um den Berg bis zum Südfuß an Brücke D. Sie liegt auf Feldern der Insel, nicht über `sky`. Seit #175 Aufgabe D5 fährt sie auf dem Bogen ohne feste Dauer (gemessen 8,1 s, vorher 6–8 s), am Ende Glitzer und ein Wolkenpolster.
- **Glitzerbrunnen** (Sternwolke): sprudelt Sternchen. Hineinlaufen spielt eine kleine Melodie aus fünf Tönen.
- **Sternenteich** (Sternwolke): Darin spiegelt sich der Himmel. Abends leuchten Sterne, Antippen spielt einen Ton der Pentatonik.
- **Pusteblumen** (Blütenwolke): Beim Hineinlaufen fliegen die Schirmchen. Der **Papierdrache** am Pfahl ist reine Kulisse und tanzt im Wind.
- **Wolkenbett** (Kuschelwolke): Beim Einschlafen sagt es „Gute Nacht, Sterne“, und die Sterne am Regenbogendach gehen an. Höchstens 4 s.

### Rundfahrt „Flug“: die Glitzerblase
Der Ballon gehört in Reisewege schon zur Lavawelt (Glutballon), und Reisewege verspricht je Welt eine neue Art zu reisen. Deshalb fliegt hier etwas, das es noch nicht gibt: eine **große schillernde Seifenblase** mit einem runden Sitz darin. Sie fühlt sich ganz anders an als der Drache: langsam, schaukelnd, durchsichtig, mit Ausblick in alle Richtungen. (Frage 4: Wer lieber den Ballon will, nimmt ihn, dann braucht die Lava ein anderes Fahrzeug.)
- Die Hülle schillert in `RAINBOW_SOFT`, rundum geschlossen wie ein Korb, kein offenes Boot. Abends glimmt der Sitz warm.
- **Schleife** (`LoopSpec`) mit einem Halt am Blasensteg (−5, 25) auf der Kuschelwolke. Ein Blasenring aus Wolkenbausch „pustet“ die Blase bei jeder Fahrt neu. Davor liegen die **Zahlensteine 1–4** als Wolkenbällchen, wie bei Funkel.
- **Strecke:** Ellipse um die Himmelsmitte (0, 31) mit etwa 11 × 10 Feldern Radius, die Höhe im Bild schwebt zwischen z 4 und z 8. Eine Runde dauert **25–38 s** ([250, 380] Takte), wie die Schneeraupe: Rundfahrten sind bewusst länger als Fahrten, die irgendwohin bringen. Zusätzliche Zeit liegt an den Höhepunkten.
- **Drei Höhepunkte:**
  1. im Aufwind hoch, mit Blick auf die Sternwolke
  2. durch einen Regenbogenring über der Mitte, dabei schillert die Blase stärker
  3. tief an der Hüpfwolke vorbei, wo die Tiere winken; vom Drachenkissen winkt der Drache und pustet Glitzer
- Am Ende setzt die Blase sanft auf, macht ein weiches „plopp“ und wird am Ring neu gepustet. Sie platzt nie mit dem Kind darin.
- Die Glitzerblase steht seit #96 (Aufgabe 11 der Lava-Welt) vom ersten Besuch an am Ring, samt Zahlensteinen, wie die Raupe (bis dahin ab dem zweiten Besuch, gezählt in `packs.wolken.gast` und `packs.eis.gast`). Bei reduzierter Bewegung fährt sie ruckweise, ohne Schillern und Funken.
- **Fahrzeuge der Welt:** genau eines zur Lichtung (Drache) und eines innerhalb (Glitzerblase), wie Spec 64 verlangt. Kennungen in `RideId`: `'wolken'` (Drache) und `'blase'`. Trampolin, Rutsche und Trage-Wölkchen sind Spielgeräte.

---

## E) Der Glitzerdrache

- **Name:** Den Namen tauft das Kind, wie in Reisewege vorgesehen. Bis dahin heißt er „Glitzi“. Vorschläge: Glitzi, Schimmer, Flausch, Sternchen. „Funkel“ ist schon vergeben. (Frage 6)
- **Größe:** etwa 1,3-mal so groß wie die Figur, damit sie darauf sitzen kann.
- **Quader-Aufbau:**
  - runder Körper 10×8×12 Voxel mit abgerundeten Kanten
  - Kopf 7×6×6 mit kurzer runder Schnauze 4×3×2
  - zwei große Augen mit weißem Lichtpunkt, rosa Wangen, ein Lächeln, **keine Zähne**
  - zwei runde Hornknubbel
  - Flügel 2 × (8×1×6), an einer Kante angelenkt, sie schwingen beim Fliegen
  - auf dem Rücken sechs **runde Regenbogenknubbel** statt Zacken
  - kurzer Schwanz aus drei kleiner werdenden Quadern mit Glitzerbausch
  - vier Stummelbeine
  - Sattelmulde aus Wolkenbauschen mit Lehne und zwei Griffen
- **Farben:**
  - Körper Mint #8fe0c4, Bauch Vanille #ffe9a8 mit drei Sternen in Hellgelb #fff6c2 (halo)
  - Flügel Rosa #f6c1d1 mit Glitzerpunkten #fff6c2
  - Knubbel aus `RAINBOW_SOFT`
  - Augen #2b3a52, Wangen #f7a8c4
  - Sattel #ffffff mit Goldsaum #ffd45a (Aktionsgold), der bis zur ersten Fahrt pulsiert; danach wird der Saum Vanille
  - Im Flug rieselt eine Glitzerspur hinter ihm, ohne Spur bei reduzierter Bewegung.
- **Glitzer:** zuerst nur über `halo` an kompakten Teilen und über Funkelpartikel. Ein 13. Muster `glitzer` aus der vorhandenen `sparkle`-Funktion (skins.ts:97) ist eine Option für später (Frage 8).
- **Ton:** Flügel-Fwupp plus Triller G5–A5–C6, gegen die anderen Signale auf Eindeutigkeit getestet. Das Glitzerfeuer ist ein aufsteigendes Glockenarpeggio. Alles C-Pentatonik, nichts lauter als die Tiere.
- **Verhalten:** Er ist freundlich, führt nie weit und steht nie im Weg. Er niest Glitzer, wenn man ihn weckt. Bei Sonnenregen kuschelt er sich unters Regenbogendach. Schläft das Kind, schläft er mit, nie im Flug.
- **Rolle:** Bote (bringt das Kind hin), Schlüssel (sein Glitzerfeuer öffnet das Tor) und danach Fahrzeug (Pendel Lichtung ↔ Ankunftswolke). In der Leiste wird er nicht gezählt.
- **Klangsteine**, wortgleich in Code und Doku:
  - **Am Wolkentor, Fassung „zu“:** der heutige Text, unverändert: „Hinter diesem Tor geht es hinauf bis zu den Wolken. … Wenn du größer bist, darfst du mit ihm fliegen.“
  - **Am Wolkentor, Fassung „offen“** (kommt mit dem Pendel, also mit Lieferung 4): „Hinter diesem Tor geht es hinauf bis zu den Wolken. Die sind dort so dick und weich, dass man darauf hüpfen kann wie auf einem Trampolin. Jetzt bist du groß genug: Der kleine Drache hat dich hinaufgetragen, und du darfst mit ihm fliegen, so oft du willst.“
  - **`CLOUD_STONE` am Wolkenbett** (wie `CAVE_STONE` mit `hoehle-offen`): „Hier oben schlafen die Wolken. Wenn du müde bist, deckt dich das Wolkenbett zu, und die Sterne sagen Gute Nacht.“
- **Kleine Szenen zum Mitsprechen:** „Hatschi! sagt die Wolke.“ „Der Drache pustet Glitzer – pfffff!“ „Halt dich gut fest!“

---

## F) Was am Code anders wird, in Schritten

Jede Lieferung bekommt ein eigenes Issue, einen Branch und einen PR (Gate ist seit 05.12.2026 die Pipeline des PR, #123; bis dahin `gates:ci` vor dem Push). Alles hinter dem Schalter **`WOLKEN_LIVE`** (Muster des früheren `BAHN_LIVE`): Ist er aus, bleibt die Welt des Kindes unverändert (`opens: 'never'`, kein `wolken` in der Hüllenrechnung). Sichtbar ist es über `?entwickler=wolken` und die Prüf-Stände. **Freigeschaltet wird für das Kind mit Lieferung 4**, mit einem kleineren ersten Teil der Welt.

0. **Vorab: Budget-Entscheid und Spike.**
   - Precache-Grenze: Heute 802,2 von 834 KiB. Nach der Regel in scripts/verify-pwa.ts:32-36 (unter 3 % Luft: gemessener Wert plus 10 %, mit Begründung) wird sie je Lieferung neu gesetzt. Die geplante Zahl wird vorab festgehalten: Wolkenpaket realistisch 50–70 KB (Eis 100,9 KB, Höhle 88,4 KB), Precache damit etwa 900 KiB.
   - Spike Fahr-Engine: `flight` (Start am Bett, Ziel Bucht, `z(pos)` im Bild, Aussteigen nur an Start und Ziel, Stehen der Figur unter dem Drachen), `ferry` für die Trage-Wölkchen, Bytes im Paket der Fahrzeuge (heute 10,0 von 11,0 KB).
1. **Grundriss** (nur hinter dem Schalter):
   - `wolken` in `REGION_IDS`, `REGIONS` (mit `room`, vor `hoehle`, aber ohne Schalter nicht in der Hüllenrechnung), `HOMES`, `LOADERS` und `PackId`. Paket `src/scripts/games/worlds/wolken/index.ts` als einziger Einstieg, nur per `import()`.
   - Ankunft und Kuschelwolke, Brücke A, Wolkenbett, `CLOUD_STONE`, Wiese, Tröge, Gieß-Wölkchen; neue Deko-Arten in `Cell`, Einträge in `SOURCES`/`BOWLS`
   - Bodenart `rainbow` (Atlas, Fingerabdruck neu gesetzt), `RAINBOW_SOFT`, Rand-Antwort für `cloud`, `MOOD_LIGHT.wolken`
   - Neuer Eintrag „Welt-Paket Wolken“ in scripts/verify-bundles.ts mit Chunks für 2D und 3D und Startgrenze
   - Browser-Test „Spiel: Welt Wolken wird gezeichnet“ in 2D und 3D
2. **Erster Teil der Welt:** Hüpf- und Blütenwolke, Brücken B und C, Regenbogenbusch. Die vier Arten Wolkenalpaka, Flamingo, Ara, Einhornfohlen mit `outline`. Die Schleife der Glitzerblase ist als `lane` freigehalten.
3. **Drache und Tor zu Fuß** (hinter dem Schalter):
   - `allMet(s)`, `wolkenWanted(s)` in `Packs`, `missing` über alle offenen Gegenden mit Drachen-Umriss auf der Torplatte
   - `GATES.wolken.opens = { key: 'drache', after: 'hoehle' }` hinter `WOLKEN_LIVE`
   - Bote `drache` (`HeraldRules.step`: bei `allMet` beim Einschlafen `faellig` mit `bett`, bei `wake` am `guest`-Platz dieser Gegend), Ausnahme von der Weltgrenze, Sternschnuppe, `late` → schläft bis `dawn`, Folgen zu Fuß
   - Glitzerfeuer über `WorldRules.ritual` an den vorhandenen Phasen von `mitwachsen-gate-wolken.ts`, 2D-Postkarte, `RAINBOW` → `RAINBOW_SOFT`
   - `RideId` um `'wolken'` erweitert, `packs.fahrt.wolken = { stage, bett, schlaeft? }`. Kein Versionswechsel (`VERSION` bleibt 5). Test: Alte Stände ohne Eintrag gelten wie „noch nicht da“, ein kaputter Eintrag fällt weg.
   - Prüf-Stände `&drache=1`, `&bett=…`, `&abend=1`
4. **Flug, Pendel und Freischaltung:**
   - `flight` mit den drei Strecken (Lichtung, Gletschertal, Grotte)
   - Drache als Pendel Lichtung (Hügel am Portalstein) ↔ Ankunftswolke, Halte an Schneebett und Grottenbett entfallen nach der Öffnung, Portal-Partner am Wolkenbett
   - Klangstein „offen“, Lichterkette der Wegsteine, Prüf-Stand `&tor=1`
   - **`WOLKEN_LIVE` an.** In diesem PR: Messung der Grotten-Lagen über `seedsFor`, Figur beim Laden auf gültiges Feld, Bahn-Tests (Streckenlängen, `LONG_RIDE`) erneut
   - `docs/todo.md` ändern: Wolken als vierte Welt, Otter danach neu gekettet
5. **Zweiter Teil der Welt:** Regenbogenberg, Sternwolke, Brücken D und E, Trage-Wölkchen (`ferry`), Pfau, Regenbogenfalter, Wolkenkätzchen, Sternkäfer, Ankunft „Neue Freunde sind da“.
6. **Spielgeräte und Festfahrt:** Trampolin, Regenbogenrutsche (`SlideSpec`), Glitzerbrunnen, Sternenteich, Pusteblumen, alle als Sight; Festfahrt des Drachen.
7. **Glitzerblase** (`RideId` `'blase'`, `LoopSpec`) mit Zahlensteinen, seit #96 ab dem ersten Besuch (zuvor ab dem zweiten, `packs.wolken.gast`).
8. **Sonnenregen, Stimmen** (`public/games/mitwachsen/stimme/<id>.m4a`), kleine Szenen.

Je Lieferung werden Kern-, Fahrzeug-, Wolkenpaket- und Precache-Budget gemessen und im PR aufgeschrieben.

**Folgen für andere Entwürfe:**
- **Spec mitwachsen.md:** Sitzen auf dem Drachen, Bote nach dem Schlafen, Flug über fremde Ringteile beim ersten Flug, Ausnahme von der Weltgrenze für den Drachen, „getroffen“ statt „voll“ als Bedingung, Gold-Regel für die Wolkenwelt
- **Reisewege:** Wolken als vierte Welt, umnummerieren; Gondel entfällt; Bote nach dem Schlafen
- **Torplatte:** Bedingung des Wolkentors ist der Glitzerdrache statt der Wolkenbrücke
- **Wasserwelt-Entwurf und docs/todo.md:121:** Der Otter kommt nach der Wolkenwelt
- **Rundfahrten:** Die Wolkenwelt fliegt mit der Glitzerblase, nicht mit dem Drachen

### Risiken
- **Precache und Wolkenpaket:** realistisch 50–70 KB. Die Grenze wird nach der dokumentierten Regel mit Begründung angehoben, die Zahl steht vorab fest (Schritt 0). Die Inseln werden aus wenigen Kreisen generiert, die Riesenwolke liegt schon im 3D-Teil.
- **Paket der Fahrzeuge:** 10,0 von 11,0 KB. `flight`, `ferry`, Pendel und Glitzerblase müssen klein bleiben, sonst wird die Grenze nach Regel neu gesetzt.
- **Kernbudget:** 194,5 von 203,4 KB. `allMet`, `wolkenWanted`, neue Deko-Arten und Einträge in `SOURCES`/`BOWLS` liegen im Kern und sind klein. Drache, Strecken und Ritual liegen im Paket.
- **Fahrt über `sky` und fremde Gegenden:** Deshalb steht der Spike vor Lieferung 3.
- **Grotten-Lage** durch Einreihen vor `hoehle`: erst mit der Freischaltung, gemessen.
- **Minecraft-Nähe beim Reiten:** abgefangen durch Sattelmulde, keine Zügel, kein Lenken, rund, pastellig, zahnlos.
- **Durchsichtige Blase in 2D/3D:** Bildzeit auf dem iPad prüfen. Notfalls eine undurchsichtige Hülle mit schillerndem Rand.

### Tests
- **Welt** über `worldOf`/`bareOf` und `seedsFor`:
  - Jede Insel mit Tieren ist vom Bett und vom Tor zu Fuß erreichbar (Breitensuche, Stufen ≤ 1), in jeder Ausbaustufe.
  - Niemand steht auf `sky`, auch nicht bei Druck während Flug, Trage-Wölkchen oder Blase.
  - Die Blasen-`lane` bleibt frei.
  - Ohne `WOLKEN_LIVE` behalten Grotte, Gletschertal und andere Landschaften ihren Fingerabdruck.
  - Kein Aktionsgold an Tieren und Deko der Wolkenwelt.
- **Drache:**
  - erscheint nur bei `allMet`, nur nach `wake`, am Bett der aktuellen Gegend (alle drei Betten)
  - Wolkenpaket ist beim Einschlafen in allen drei Betten geladen (`wolkenWanted`)
  - bei `late` schlafend bis `dawn`
  - erscheint nicht, wenn vorher geschlafen wird
  - folgt zu Fuß vom Grottenbett bis zur Bucht, nie auf Torplatte oder Gleis
  - `missing` am Wolkentor: erst fehlende Art (Lichtung, Eis, Höhle), dann Drachen-Umriss
- **Strecken:** Alle drei `flight`-Strecken enden in der Bucht, dauern 15–20 s und liegen nie in einer festen Zelle. Eine Runde der Glitzerblase liegt in [250, 380] Takten.
- **Ritual und Text:** keine Zeitgrenze, mit reduzierter Bewegung sofort offen. Klangstein-Texte wortgleich. Signale eindeutig. Sight je Spielzeug.
- **Spielstand:** `RideId` `'wolken'` und `'blase'`, `packs.fahrt.wolken`, `packs.wolken.gast`; alte Stände ohne Eintrag, kaputte Einträge fallen weg; kein Versionswechsel.
- **Entwickler:** Prüf-Stände in mitwachsen-dev.test.ts, Browser-Test in 2D und 3D.

---

## G) Entscheidungen des Vaters (28.11.2026)

0. **Getroffen genügt**, wie immer: Das Tier ist dann in der Leiste abgehakt (`s.met`).
1. **Wolken vor Wasser.** Der Otter kommt danach.
2. **Zur „ins Bett“-Zeit kommt der Drache schlafend** und wacht erst am nächsten Spieltag auf.
3. **Sitzen im Sattel** auf dem Drachen, so wie gewünscht (Ausnahme von „nie auf Tieren“).
4. **Rundfahrt: Glitzerblase.**
5. **Tierliste wie oben**, erster Teil: Wolkenalpaka, Flamingo, Ara, Einhornfohlen.
6. **Name: Glitzi.**
7. bis 9. nicht beantwortet, daher nach Empfehlung: Lage vor der Höhle nach Messung, zuerst nur Leuchten (`halo`) statt eines neuen Musters, keine Eltern-Abkürzung.

Tracking: #29, Lieferungen 0–8: #20–#28.

---

## Budget-Entscheid (Lieferung 0, 28.11.2026)

Gemessen auf main (e9327eb) mit `npm run build` und `npm run verify`; KB wie in der Ausgabe der Gates (1024 Bytes).

| Grenze | gemessen | Grenze | Luft | angehoben ab (unter 3 % Luft) |
|---|---|---|---|---|
| Kern (Spielseite, `scripts/verify-bundles.ts`) | 195,4 KB (200 063 B) | 203,4 KB | 3,9 % | über 197,3 KB |
| Welt-Paket Fahrzeuge (`scripts/verify-bundles.ts`) | 10,6 KB (10 895 B) | 11,0 KB | 3,3 % | über 10,67 KB (10 926 B), also schon ab etwa +30 B |
| Vorab gespeichert ohne Three.js (`PRECACHE_BUDGET`, `scripts/verify-pwa.ts`) | 803,9 KiB | 834,0 KiB | 3,6 % | über 809,0 KiB |

Zum Vergleich: 3D-Ansicht 95,9 von 105,1 KB, Three.js 517,7 von 544,0 KB, Eis 91,7 von 100,9 KB, Höhle 85,5 von 88,4 KB, Bahn 55,2 von 60,8 KB, Grubenbahn 24,2 von 25,3 KB, vom Kern nachgeladen 7,9 von 8,2 KB.

Regel (CLAUDE.md „Grenzen mit Luft statt Tretmühle“, `scripts/verify-pwa.ts`, `scripts/verify-bundles.ts`): angehoben wird erst, wenn weniger als 3 % Luft bleiben, dann auf gemessen + 10 %, mit einem Satz Begründung in der Commit-Nachricht. **Lieferung 0 ändert keine Grenze**: Sie bringt nichts in ein Bundle (der Baustein `src/lib/games/flight.ts` ist noch nirgends importiert).

Geplant, jeweils erst in der Lieferung, die es braucht:

- **Vorab gespeichert:** Lieferung 1 bringt das Wolkenpaket mit dem Grundriss (geschätzt 15–25 KiB samt 3D-Teil), damit etwa 820–830 KiB: unter 3 % Luft, neue Grenze gemessen + 10 %, erwartet 900–915 KiB. Die ganze Welt bis Lieferung 8 (Paket 50–70 KB im Bundle-Gate, davon etwa 45–60 KiB eigene Dateien im Precache) landet bei etwa 855–875 KiB; wird die Luft dann wieder knapp (ab etwa 880 KiB), einmal nachsetzen, erwartet um 950 KiB. Die Größenordnung des Plans („etwa 900 KiB“) bleibt.
- **Kern:** 1,9 KB bis zur Schwelle. In den Kern kommen `wolken` in `REGIONS`/`HOMES`/`LOADERS`/`PackId`, die Kacheln `rainbow`, die Rand-Antwort für `cloud`, `MOOD_LIGHT.wolken`, `SOURCES`/`BOWLS`, `allMet`, `wolkenWanted`, `missing` über alle Gegenden und die Wächter aus dem Spike (≤ 0,1 KB). Geschätzt 2–3 KB über die Lieferungen 1 und 3: einmal anheben, erwartet um 217 KB.
- **Fahrzeuge:** im Spike gemessen (unten): `air`, `oneway` und `ferry` zusammen +329 B, 11 224 B. Lieferung 4 (`air`, `oneway`, etwa +60 B, dann 2,7 % Luft) hebt an, erwartet 11,8 KB; Lieferung 5 (`ferry`, etwa +270 B) bleibt darunter (etwa 11,0 von 11,8 KB). Pendel des Drachen und Glitzerblase brauchen in der Engine nichts Neues.
- **Welt-Paket Wolken:** neue Zeile in `scripts/verify-bundles.ts` mit Lieferung 1 (`welt-wolken`, `welt-wolken-3d`), Startgrenze gemessen + 10 %, danach dieselbe Regel. Ziel 50–70 KB. `flight.ts` (minifiziert 684 B) und die Strecken des Drachen landen hier, nicht im Paket der Fahrzeuge.

Je Lieferung stehen Kern, Fahrzeuge, Wolkenpaket und Precache im PR.

---

## Spike: Fahr-Engine (Lieferung 0, 28.11.2026)

Frage: Wie passen der erste Flug des Drachen (`flight`) und die Trage-Wölkchen (`ferry`) am kleinsten in die Fahr-Engine? Untersucht: `worlds/fahrt/mitwachsen-ride.ts` (Engine), `mitwachsen-rider.ts` (Typen), `mitwachsen-ride-kit.ts` (`stopsOf`, `parked`, `cellOf`), `mitwachsen-ride-save.ts` (`packs.fahrt`), `src/data/games/mitwachsen-rides.ts` (`RIDES`), die Fahrzeuge Schlitten, Höhlenbahn, Funkel, Schneeraupe und Rodel (`worlds/eis/mitwachsen-tube.ts`) und was der Kern während einer Fahrt mit der Lage der Figur tut.

**Ergebnis:** Beides passt ohne neue Phase der Engine. `flight` ist keine eigene Art in `RIDES`, sondern eine Strecke mit zwei Merkmalen (`RideRoute.air`, `RideRoute.oneway`), die das Wolkenpaket für das Fahrzeug `'wolken'` liefert, solange das Tor zu ist. `ferry` ist eine vierte Art von `RideSpec` (`FerrySpec`): wie der Rodel immer da und ohne Spielstand, aber in beide Richtungen und herbeirufbar. Gemessen am eingebauten und wieder entfernten Prototyp: +329 B im Paket der Fahrzeuge, Kern unverändert.

### Was die Engine schon kann

- `Vehicle.route(world, s)` sieht `s.packs`. Die Strecke darf also vom Bett abhängen, an dem der Drache liegt. Dass sie die Figur nicht sieht, schadet nicht. Gecacht wird je Welt und Bett (`WeakMap<World, Map<RegionId, RideRoute>>`); `stopsOf` cacht je Strecken-Objekt, das bleibt so stabil.
- **Aussteigen nur an Start und Ziel** ist schon die Regel jeder Fahrt: Ein Pfeil weg steigt nur in den ersten 2 s am Start aus (`inside`, Phase `seated`, nur mit `canStep`), danach ist jeder Druck ein Winken; am Ziel steigt die Figur nach `ALIGHT` aus (`alight`, Wunschfelder über `Vehicle.exit`). Auf `sky` steigt nie jemand aus, `standHeight` ist dort null: „Ohne Fahrt steht die Figur nie auf `sky`“ hält ohne neue Regel, auch bei Druck während Flug, Trage-Wölkchen oder Blase.
- **Höhe nur im Bild, keine Ausnahme in `standHeight`:** Während jeder Fahrt steht die Figur logisch auf dem Feld der Strecke (`go` setzt `s.player`), gezeichnet wird sie im Sitz des Fahrzeugkörpers (`seatOf` in `mitwachsen-ride-view.ts`; 2D und 3D lassen die Figur bei `state.ride` aus, die Kamera folgt dem Sitz samt `z`). Der Körper des Drachen trägt einfach `z = Boden + flightZ(…)`.
- **Neu laden mitten im Flug** ist harmlos: `ride` wird nie gespeichert, `initialState` weckt immer in einem Bett (`wakeRealm`), der Drache liegt dann wieder am Bett (Plan A, „Neu laden“).
- Wechsel der Gegend unterwegs meldet `go` schon (`realm`, Glocke), auch über mehrere Gegenden. Die 3D-Kamera dreht während einer Fahrt nie zur Torfront (`mitwachsen-turn-3d.ts`, Spec „Kamera dreht nicht“). `sightStep` ruft während einer Fahrt nicht.
- **Folgende Tiere:** Beim Flug folgt niemand (`sleep` schickt sie heim). Beim Trage-Wölkchen reicht der Trick des Rodels: Die Warteplätze eines Halts liegen am anderen Ende (`seats.home` am Ziel, `seats.out` am Start), dann warten die Tiere schon drüben, und das Bild lässt sie auf Mini-Wölkchen hinüberschweben. Steigt das Kind in den 2 s wieder aus, warten sie drüben auf der Bank (`bench`), bis es nachkommt oder schläft.

### Entwurf `flight` (Herold in Lieferung 3, Flug in Lieferung 4)

Eine Kennung `'wolken'` für den Drachen, ein `ShuttleSpec` in `RIDES` (`out: 'bereit'`, Wimpel für die Festfahrt). Vor der Öffnung liefert `route` den Flug, danach das Pendel (Hügel am Portalstein ↔ Drachenkissen).

```ts
// mitwachsen-rider.ts, RideRoute
air?: true; // fliegt: hält nie vor Tieren, sperrt seine Felder nicht für umherlaufende Tiere, kein Tunnel
oneway?: true; // steht nur am Start (`home`) und fährt nur hin (`home` → `out`)

// worlds/wolken/mitwachsen-flight.ts (Paket der Wolkenwelt)
export function flightRoute(world: World, bett: RegionId): RideRoute; // je Welt und Bett einmal
//   path = flightPath([gast, …über, landung], hover) aus src/lib/games/flight.ts
//   stops = { home: gast, out: landung }, shed = [], seats = { home: [], out: [] }, air, oneway
export const drache: Vehicle = {
  spec: WOLKEN_SPEC,
  route: (world, s) => /* Tor zu, nicht `gefahren`: */ flightRoute(world, bettOf(s.packs)), // Tor offen: das Pendel
  exit: (s, world) => /* Reihe 3 der Bucht neben der Platte: plateRow(g, ±BESIDE), mitwachsen-bay.ts */ [],
  feast: () => false, // der erste Flug ist kein Fest (die Festfahrt kommt mit Lieferung 6)
  landed: (s) => void (s.packs = withRidden(s.packs, 'wolken')), // danach Herold in der Bucht
};
```

In der Engine (im Prototyp gemessen):

- `go`: `const [block] = c.r.air ? [] : ahead(…)` – vor Tieren auf den Feldern darunter hält ein Flug nicht.
- `blocks`: `a.mode === 'wander' && !r.air && r.on.has(k)` – sonst sperrte die Flugstrecke quer über die Lichtung die Tiere.
- `parked` (`mitwachsen-ride-kit.ts`): `if (r.loop || spec.slide || r.oneway) return home ? at.home : undefined` – sonst stünde der Drache beim Bett der Lichtung (beide Enden in derselben Gegend) über `docked` an der Bucht.
- Tunnel: nichts, die Flugstrecke hat kein `dark`.

Wegpunkte aus Weltdaten, ohne Import anderer Pakete (Bett und Gast-Platz aus `world.homes`, Gänge und Buchten aus `world.gates`, `bay`/`plateRow`/`BESIDE` aus `mitwachsen-bay.ts`):

| Bett | Wegpunkte |
|---|---|
| Lichtung | Gast-Platz (mit `hover`: 2 s senkrecht) → vor der Bucht des Wolkentors, von außen → Landung |
| Gletschertal | Gast-Platz → Mündung des Eis-Gangs → Bucht des Eistors → vor der Bucht des Wolkentors → Landung |
| Grotte | Gast-Platz (mit `hover`: Aufzug) → vor der Bucht des Wolkentors → Landung |

`hover` wird so gewählt, dass bei der Geschwindigkeit der Fahrt etwa 2 s vergehen; das Tempo kommt aus `pace`, `rideTicks` hält es in `ticks` [150, 200] (15–20 s). Höhe im Bild: `flightZ(ride.pos, len, { from, top: flightTop(Höhen unter der Strecke), to, rise, sink })`.

Herold und Fahrzeug teilen sich den Drachen: Bei Stufe `faellig` (abends mit `schlaeft`) zeichnet ihn der Herold schlafend am Bett. Hineinlaufen weckt ihn und setzt `bereit` (goldener Sattel). Erst dann steht das Fahrzeug am Halt (`parked` ab `bereit`), und ein neuer Druck oder Antippen steigt ein. Nach der Landung `gefahren`: `route` liefert bis zur Öffnung nichts, der Herold übernimmt in der Bucht; ab `offen` liefert `route` das Pendel.

### Entwurf `ferry` (Lieferung 5)

```ts
// src/data/games/mitwachsen-rides.ts
export type FerrySpec = RideBase & {
  ferry: true;
  loop?: undefined;
  slide?: undefined;
  pennant?: undefined;
  out?: undefined;
};
export type RideSpec = ShuttleSpec | LoopSpec | SlideSpec | FerrySpec;
// RideId um zwei Kennungen, etwa 'trage-berg' (T1) und 'trage-bluete' (T2); ticks [40, 50] (4–5 s)
```

In der Engine:

- Immer da, ohne Eintrag in `packs.fahrt` (wie `slide`): in `tick`, `parked` und `blocks` jeweils `slide || ferry`.
- `parked`: am Ende, an dem es zuletzt ankam (`docked`, sonst `home`), wenn die Figur in seiner Gegend ist.
- Herbeirufen: Steht die Figur höchstens `TAP_REACH` (4) Felder vom leeren Halt, schwebt es leer hinüber: `docked` wechselt, Ereignis `appear` mit `from`. In den Regeln steht es sofort da, so sitzt das Kind nie auf der falschen Seite fest; das Bild lässt es in `COME` Takten hinüberschweben.
- Einsteigen, 2 s zum Aussteigen, Winken, Aussteigen nach 1 s: wie jedes Fahrzeug. Kein Gold im Bild; `haltSight` lockt wie überall.
- Strecke `flightPath([Rand, Rand])` mit `air`, Höhe im Bild `flightZ` (5 → 6 bzw. 3 → 6, flacher Bogen).

### Bytes

- **Paket der Fahrzeuge:** Prototyp mit `air`, `oneway` und `ferry` samt Herbeirufen eingebaut, gebaut, gemessen und wieder entfernt: 10 895 → 11 224 B (+329 B). `air` und `oneway` allein geschätzt +60 B.
- **Kern:** im Prototyp unverändert (200 063 B); dazu die Wächter unter „Risiken“, geschätzt ≤ 0,1 KB.
- **Wolkenpaket:** `src/lib/games/flight.ts` minifiziert 684 B; Strecken des Drachen samt Wegpunkten geschätzt 1 KB; Körper und Bild des Drachen 3–5 KB (Modell in `src/data/games/worlds/wolken/`).

### Risiken

- **„Noch nicht“ und Plattenspielzeug unter dem Flug:** `ripe` (`mitwachsen-guide.ts`) zählt `still` seit dem letzten Druck, nicht seit dem letzten Feldwechsel. Überfliegt der Drache die Torplatte eines geschlossenen Tors, zeigte es „noch nicht“, und `plateToy` ließe die Platte einsinken. Abhilfe im Kern: `!s.ride` in `ripe` (deckt `hint` und `nope`), `plateToy` bekommt `sleeping || ride`. Dazu als Invariante der Strecken: kein Feld ist eine Torplatte (Test über `seedsFor`).
- **Portale erwachen im Vorbeiflug** (`wakePortals` nach Nähe): wohl gewollt, das Kind war ja dort; sonst `!s.ride`. Entscheiden in Lieferung 4.
- **Reihenfolge in 2D:** Körper werden nach ihrer Reihe gezeichnet (`mitwachsen-render.ts`, `rides.get(y)`); hoch über der Landschaft verdeckten Bäume weiter vorn den Drachen. Abhilfe: Merkmal `RideBody.aloft`, nach allen Reihen gezeichnet, klein im Kern.
- **`bett` im Spielstand:** `rideOf` behält je Fahrzeug nur `stage`, `schlaeft` und `gefahren`; `bett` fiele beim ersten Lesen weg (Berichtigung unten).
- **3D beim Flug:** Über Felsring und fremde Gegenden baut die 3D-Ansicht Stücke nach. Der Drache fliegt mit 3–5 Feldern je s langsamer als der Zug (8). `scripts/measure-ride.ts` vor der Freischaltung auch für den Flug laufen lassen; ein Browser-Test des Flugs gehört ins Projekt `3d` nur, wenn er das Zeichnen prüft.
- **Budget der Fahrzeuge:** Lieferung 4 hebt nach Regel an (Budget-Entscheid).

### Berichtigungen am Plan

- A „Nach dem Schlafen“ und F Schritt 3: `bett` steht nicht in `packs.fahrt.wolken`, sondern im eigenen Eintrag des Wolkenpakets, `packs.wolken.bett` (neben `gast`, das Paket migriert ihn selbst). `packs.fahrt.wolken` bleibt `{ stage, schlaeft?, gefahren? }`.
- A „Der erste Flug“ (a): Statt einer eigenen Fahrart im Paket der Fahrzeuge eine Strecke mit `air` und `oneway`, gebaut im Wolkenpaket; die Engine lernt nur die zwei Merkmale.
- A „Der erste Flug“ (c): Keine Ausnahme in `standHeight` nötig (oben).
- Den Schalter `BAHN_LIVE` gibt es nicht mehr (entfernt mit acf81f0). `WOLKEN_LIVE` folgt seinem früheren Muster in einer neuen `src/data/games/mitwachsen-live.ts`.

### Baustein aus dem Spike

`src/lib/games/flight.ts`, rein, generisch, getestet (`flight.test.ts`), noch nirgends importiert und darum in keinem Bundle: `flightPath(points, hover)` Feldweg durch Wegpunkte (jedes Feld neben dem vorigen, dicht an der geraden Linie, senkrechter Aufstieg als wiederholtes erstes Feld), `flightTop(heights)` Reisehöhe `CLEAR` = 2 über dem höchsten Feld, `flightZ(pos, len, { from, top, to, rise, sink })` steigen, Bogen (`ARC` = 1), sinken. Für Drache, Trage-Wölkchen und Glitzerblase.

---

## Lieferung 1: Grundriss (Issue #21, 28.11.2026)

Gebaut, alles hinter `WOLKEN_LIVE` (aus; Blick hinein mit `/?entwickler=wolken`, die Figur wacht im Wolkenbett auf):

- **Schalter** `src/data/games/mitwachsen-live.ts` (`WOLKEN_LIVE`, `wolkenOn`, `tryWolken`). `wolken` steht in `REGION_IDS`/`REGIONS` vor `hoehle`, mit `room` und `live: 'wolken'`; `roomOf(region)` liefert ohne Schalter nichts, also keine Hülle, keine Klippe hinter dem Wolkentor, und ein geladenes Paket baut nichts (`behind`). `HOMES.wolken`, `LOADERS.wolken`, `PackId` (aus `RegionId`). Ein Fingerabdruck, gemessen vor dieser Lieferung, hält die Welt des Kindes fest (`mitwachsen-wolken-live.test.ts`, Seeds 1 und 42 mit Eis und Grotte, 7 ohne Pakete).
- **Paket** `src/scripts/games/worlds/wolken/` (`index.ts`, `mitwachsen-wolken.ts`, `mitwachsen-wolken-look.ts`, `view-2d.ts`, `view-3d.ts`), Daten in `src/data/games/worlds/wolken/mitwachsen-wolken.ts` (`WOLKEN`, `WOLKEN_ROOM`, `WOLKEN_COLORS`): Wolkensteg vom Gang zur Ankunftswolke, Ankunftswolke und Kuschelwolke mit festem Wolkenwulst, Brücke A (`bridgeCells`, Band quer in sechs Farben), Himmel `sky` dazwischen, Zuhause (Wolkenbett, Wiese mit Wolkenklee, Wolkentrog, Wolkenschale, Regenbogendach, Gieß-Wölkchen, Klangstein `wolkenbett` mit eigener Geschichte „Am Wolkenbett“, `CLOUD_STONE`). Was man nicht erreicht, wird Wulst.
- **Kern**: Boden `rainbow` (Atlas: eine Kachel, 2D: Band je Feld in `Cell.color`, Karte), Deko `cloudtrough`, `cloudbowl`, `raincloud`, `rainbowroof`, `cloudclover`; `BOWLS.cloudtrough = 'berries'`, Gieß-Wölkchen füllt den Eimer, Wolkenschale nimmt ihn, beide zeigen voll/leer (`SHOWS_FULL`); Rand-Antwort `cloud` (Wulst und Himmel, „boing“, Wölkchen); `moodLight('wolken')` (hell, pastell, nur mit Schalter); `CLOUD_BED`; `Kessel.portal` ist optional.
- **Tests**: Fingerabdruck ohne Schalter, Grundriss, alles vom Bett zu Fuß erreichbar (auch zurück bis vor das Tor), niemand steht auf `sky`, jeder Wulst antwortet, kein Aktionsgold und kein `halo` an Deko, Sammeln am Gieß-Wölkchen, Rand `cloud`, Paket nie von selbst, Entwickler-Schalter; Browser-Test „Spiel: Welt wolken wird gezeichnet, ohne Fehler“ in 2D und 3D.

Gemessen (Build dieser Lieferung): Kern 197,0 von 203,4 KB (3,1 % Luft, nicht angehoben), Fahrzeuge 10,6 von 11,0 KB (unverändert), Welt-Paket Wolken 8,2 KB samt 3D-Teil (Startgrenze 9,1 KB), vorab gespeichert ohne Three.js 814,2 KiB (unter 3 % Luft, Grenze nach Regel auf 896 KiB).

**Abweichungen vom Plan** (bewusst):

- `room` ist `{ rx: 30, ry: 37, gap: 2 }` statt `{ rx: 53, ry: 69 }`: Der Plan nennt die Fläche „48 × 64, u −24..24, v 0..64“, die Grotte rechnet aber mit Halbachsen. Alle sechs Inseln liegen in u ±23, v 0..63, also reichen Halbachsen 25 × 32 plus 5 Himmel. Kleiner heißt: Die Grotte rückt mit der Freischaltung weniger weit.
- `rainbow` hat **eine** Kachel statt zwei: Als 24. Kachel bleibt der Atlas sechs Reihen hoch und die UV aller anderen Kacheln gleich; nur der Atlas-Fingerabdruck ist neu gesetzt. In 2D trägt jedes Feld sein Band als Farbe.
- Die Gegend hat noch kein Portal (`Kessel.portal` optional); der Platz des Klangsteins des Tors auf der Ankunftswolke ist reserviert (`WOLKEN.gateStone`), der Stein selbst kommt mit Lieferung 4 (`openStory('wolken')` gibt es noch nicht).
- Das Wolkenbett hat einen Rahmen aus Wolkenbausch, die Steppdecke ist noch die gewohnte (keine Pastellstreifen).
- Der Wolkensteg ist lang (etwa 20–30 Felder): `straightCentre` legt die Mitte mindestens `ry` hinter das Ende des Gangs.

**Für Lieferung 2** (erster Teil der Welt):

- Inseln und Brücken sind Daten: `WOLKEN.isles` (Mitte, Radius, Höhe) und `WOLKEN.bridges`; `bridgeCells` legt Höhe vorn die der ersten, ab der Mitte die der zweiten Insel. Für den Buckel von B und den Bogen 2→3→2 von C braucht es eine Höhe je Fortschritt (Stufen höchstens 1). Die Blütenwolke „Höhe 2 (Rand 3)“ braucht einen Randring höher als den Boden.
- Die Schleife der Glitzerblase um (0, 31) jetzt als `Cell.lane` freihalten (wie die Grotte für Funkel), Test „Blasen-`lane` bleibt frei“.
- Tiere: Arten in einer Kern-Datei wie `mitwachsen-hoehle.ts` (Name, Ton, Gangart), `REGIONS.wolken.animals` daraus, Modelle samt `outline` im Paket (`models`, `outlines`), Wohnorte je Insel (`findSpawns` bekommt heute leere Arten). Wohnplätze (`spots`) sind heute Wolkenboden außerhalb der Wiese, ohne Brücken und Steg.
- `SOURCES.rainbowbush = 'pick'` im Kern; der Wolkentrog nimmt schon Beeren.
- Die Funken beim Einziehen (`SPARKS.wolken`) gibt es schon.
- Tests bauen Wolkenwelten mit eingeschaltetem Schalter selbst (`wolkenWorld` in `worlds/wolken/mitwachsen-wolken.test.ts`), nicht über `worldOf`: dessen Zwischenspeicher kennt den Schalter nicht.
- Für Lieferung 4: `HOMES.wolken.portalRing` ist 9, der Boden der Kuschelwolke reicht nur bis 8 vom Bett; der Portal-Partner braucht eine größere Kuschelwolke oder einen kleineren Ring.

## Lieferung 2: Erster Teil der Welt (Issue #22, 28.11.2026)

Gebaut, weiter alles hinter `WOLKEN_LIVE` (aus; Blick hinein mit `/?entwickler=wolken`). Für das Kind ändert sich nichts: Ohne Schalter gibt es keine Wolkenwelt und damit keine Wohnorte ihrer Tiere; der Fingerabdruck in `mitwachsen-wolken-live.test.ts` ist unverändert.

- **Inseln und Brücken** (Daten in `WOLKEN`): Hüpfwolke (14, 19, r 7, Höhe 1), Blütenwolke (−15, 42, r 8, Boden 2, innerster Ring am Wulst 3, `Isle.rim`, `floorH`). `bridgeCells(a, b, { top, shift })` legt die Höhe je Fortschritt von Boden zu Boden: ohne `top` vorn die erste, ab der Mitte die zweite Insel; mit `top` liegt das mittlere Stück (`WOLKEN.peak` = 0,4) auf dieser Höhe. Brücke B eben 1 mit Buckel 2, Brücke C Bogen 2 → 3 → 2.
- **Regenbogenbusch** `rainbowbush` (vier auf der Blütenwolke, `WOLKEN.bushes`): `SOURCES.rainbowbush = 'pick'` im Kern, Beeren in den Korb, in den Wolkentrog, Nachwachsen wie am Beerenbusch. Bild: Laub, sechs Beeren in `RAINBOW_SOFT`, zwei Glitzerpunkte mit `halo` in Vanille; gepflückt nur Laub.
- **Schleife der Glitzerblase** `WOLKEN.lane` (`lanePath`, aus `flightPath` in `src/lib/games/flight.ts`): geschlossener Feldweg um (0, 31), Felder bleiben Himmel mit `Cell.lane` (`ride: 'blase'`, `part: 'open'`, `at` ab dem Feld nächst (−5, 25)). `RideId` kennt `'blase'` schon (nur der Typ).
- **Tiere**: `WOLKEN_SPECIES` (Kern, `src/data/games/mitwachsen-wolken.ts`: Name, Ton, Gangart) → `REGIONS.wolken.animals`, `SPECIES`, `SpeciesId`. Modelle in `src/data/games/worlds/wolken/mitwachsen-wolken-models.ts` (`WOLKEN_MODELS` Grundform = `outlines`, `WOLKEN_FINE_MODELS` = `models`). Wohnorte je Insel (`WOLKEN.animals`, `spawnsOf`: `findSpawns` je Insel mit den Wohnplätzen ihres Bodens; der erste Flamingo an der Pfütze des Gieß-Wölkchens). Leiste und „getroffen“ wie überall.
- **Tests** (`worlds/wolken/mitwachsen-wolken.test.ts`, Welten über `wolkenWorld`): Brücken mit Stufen ≤ 1 auch zum Inselboden, Gipfel nie am Ende; je Seed keine Brücke und kein Inselboden wird Wulst, jede Insel zu drei Vierteln erreichbar, Rand der Blütenwolke 3, Büsche fest auf ihr; Schleife geschlossen, Himmel, markiert, kein Tier darauf; alle 16 Tiere auf eigenen erreichbaren Feldern ihrer Insel; jedes Tier lässt sich treffen und folgt; Leiste; Feinheit der Modelle (Zusatzteile in der Hülle, berühren, stecken in nichts); kein Aktionsgold, `halo` nur kompakt in Vanille-Tönen. Dazu „am Regenbogenbusch pflückt die Figur …“ (`mitwachsen-state.test.ts`) und der Browser-Test „Spiel: Welt wolken wird gezeichnet“ (Hüpf- und Blütenwolke, 2D und 3D). Lokal über die Seeds 1–300 grün (in Stücken zu 50, sonst reicht der Speicher eines Workers nicht).

Gemessen (Build dieser Lieferung): Kern 197,8 KB (unter 3 % Luft, Grenze nach Regel auf 217,6 KB), Fahrzeuge 10,6 von 11,0 KB (unverändert), Welt-Paket Wolken 13,2 KB samt 3D-Teil (über der Grenze, nach Regel auf 14,6 KB), vorab gespeichert ohne Three.js 820,2 von 896 KiB.

**Abweichungen vom Plan** (bewusst):

- Die Schleife der Glitzerblase hat Halbachsen 7 × 8 statt etwa 11 × 10: So groß schnitte sie Kuschel- und Blütenwolke und die künftige Brücke D (quer ≈ 10). Eine Runde ist damit etwa 50 Felder lang; die Dauer von 25–38 s muss Lieferung 7 über das Tempo erreichen.
- Brücke C liegt fünf Felder außen neben der Linie der Mitten (`shift: -5`): Das Zuhause liegt im Raster der Karte (Regenbogendach immer nördlich vom Bett), die Inseln im Raster des Gangs. Zeigt „vom Tor weg“ nach Norden, landete C sonst hinter der Rückwand des Dachs und wurde Wulst.
- Brücke B ist etwa 8 Felder lang wie im Plan, Brücke C etwa 11 (Plan: 12; die Radien der Inseln und die Verschiebung bestimmen es).
- Pusteblumen und Papierdrache der Blütenwolke und das Trampolin der Hüpfwolke kommen mit Lieferung 6 (Spielgeräte), wie im Plan.

**Für Lieferung 3** (Drache und Tor zu Fuß):

- `allMet(s)` darf die Wolkenwelt nicht mitzählen: Ihre vier Arten stehen jetzt fest in `REGIONS`, sie sind „getroffen“-fähig, sobald es die Welt gibt. Gezählt werden die offenen Gegenden vor ihr (Lichtung, Eis, Höhle); sonst kommt der Drache nie.
- Alles, was auf die Kuschelwolke kommt (`guest`, Drachenkissen, Portal-Partner), liegt im Raster der Karte, die Inseln und Brücken im Raster des Gangs: in allen vier Lagen des Gangs prüfen (die Seed-Tests über 40 Seeds treffen alle Lagen). Was man nicht erreicht, wird stillschweigend Wulst; die neuen Tests „keine Brücke und kein Inselboden wird Wulst“ fangen das.
- Der Blasensteg (−5, 25) liegt außerhalb des Bodens der Kuschelwolke (Abstand 9,4 zur Mitte, Radius 9): Er braucht einen eigenen Steg vom Rand; die Schleife beginnt dort (`at` 0).
- Die übrigen drei Tiere je Art wohnen zuerst auf ihrer Insel, laufen aber ab dem nächsten Morgen wie überall durch die ganze Gegend (`SCATTER.wolken`, nur das erste bleibt nah an seinem Wohnort, `haunt` 4).
- Kernbudget hat wieder 10 % Luft (217,6 KB), das Wolkenpaket 10 % (14,6 KB); Lieferung 3 bringt den Drachen ins Paket und wird die Grenze des Pakets nach Regel wieder anheben.

## Lieferung 3: Glitzi und Wolkentor zu Fuß (Issue #23, 28.11.2026)

Gebaut, weiter alles hinter `WOLKEN_LIVE` (aus). Für das Kind ändert sich nichts: Ohne Schalter hat das Wolkentor keinen Schlüssel (`opens` ist ein Getter: `'never'`, mit Schalter `{ key: 'drache', after: 'hoehle' }`), das Paket kommt nie von selbst, der Fingerabdruck in `mitwachsen-wolken-live.test.ts` ist unverändert. Zu sehen mit `/?entwickler=wolken&drache=1` (dazu `&bett=eis|hoehle`, `&abend=1`).

- **Kern**: `unmet`/`allMet` in `mitwachsen-guide.ts` (erste nicht getroffene Art der erreichten Gegenden in der Reihe Lichtung, Eis, Höhle; die Wolkenwelt zählt nie), `wolkenWanted` in `mitwachsen-pack.ts` (in `Packs`, `Need.met`), `ripe` mit `!ride` (kein „noch nicht“ während einer Fahrt), Torplatte sinkt im Fahrzeug nicht ein (`plateToy` bekommt `sleeping || ride`), mehrere Rituale nebeneinander (`hooksOf`; das Hau-ruck prüft jetzt sein Tor), `heraldOf(s, species)` (Tok-Stellen der Bahn und des Hau-rucks fragen nach Tok, nicht nach irgendeinem Boten), Tok antwortet in `heraldFx` nur auf eigene Ereignisse. `RideId` um `'wolken'`, Art `drache` (Glitzi) in `WOLKEN_BEINGS` (kein Tier der Leiste). Riesenwolke mit `RAINBOW_SOFT`. 2D-Postkarte des Wolkentors: Regenbogen Band für Band und Glitzi neben der Platte, solange das Tor aufgeht.
- **Paket** `worlds/wolken/`: `mitwachsen-drache.ts` (Bote, `rules.herald`), `mitwachsen-glitzer.ts` (Glitzerfeuer, `rules.ritual`, Zustand in `State.heave` mit Tor `wolken`), `mitwachsen-drache-look.ts` (Töne, Funken, `lacks`, `ajar`), `mitwachsen-wolken-save.ts` (`packs.wolken.bett`), Modell `src/data/games/worlds/wolken/mitwachsen-drache-model.ts` (fein: Lack, Stoff, drei leuchtende Bauchsterne; Aktionsgold nur am Sattel). `dawn: wakeRides`.
- **Spielstand**: `packs.fahrt.wolken = { stage, schlaeft? }` (`faellig` beim Einschlafen, `bereit` nach dem Wecken, `offen` mit dem Glitzerfeuer), `packs.wolken.bett`. Kein `VERSION`-Wechsel; alte Stände ohne Eintrag: noch nicht da; kaputte Einträge fallen weg (Test).
- **Tests**: `worlds/wolken/mitwachsen-drache.test.ts` (Bedingung, alle drei Betten, Abend und `dawn`, anderes Bett und Laden, Wolkenkissen an jedem Bett je Seed, zu Fuß vom Grottenbett bis in die Bucht des Wolkentors je Seed ohne Teleport und ohne auf Platte oder Gleis stehen zu bleiben, Glitzerfeuer, „noch nicht“, Öffnungsgrad, Töne, Spielstand), `mitwachsen-dev.test.ts`, Browser-Test „Spiel: Glitzi liegt am Bett und wacht auf“ (2D und 3D). Lokal über die Seeds 1–300 grün (in Stücken zu 50); Seeds 18 und 287 zeigten Fehler beim Folgen und stehen jetzt in `REGRESSION_SEEDS`. Damit lag `test:deep` in gates:ci bei 229 s (Grenze 220 s): Es läuft seitdem in zwei Teilen (`test:deep:1`, `test:deep:2`, je eigene Grenze, in der Pipeline zwei Jobs), alle Seeds bleiben.

Gemessen (Build dieser Lieferung): Kern 199,0 von 217,6 KB (nicht angehoben), Fahrzeuge 10,6 von 11,0 KB (unverändert), Welt-Paket Wolken 26,0 KB samt 3D-Teil (über der Grenze 14,6 KB, nach Regel auf 28,6 KB), vom Kern nachgeladen 8,2 KB (8416 B, über 8,2 KB: nach Regel auf 9,1 KB, die Postkarte), vorab gespeichert ohne Three.js 830,8 von 896 KiB.

**Abweichungen vom Plan** (bewusst):

- Der Platz des Gasts steht nicht als `guest` in `HOMES`, sondern im Paket (`GUEST` = [3, −1] relativ zum Bett, im Raster der Karte; besetzt das nächste freie Feld höchstens 4 vom Bett in derselben Gegend): Ein neues Feld in `HOMES` änderte den Fingerabdruck der Betten der Welt des Kindes.
- `missing` (Eistor) bleibt, wie es war; was dem Wolkentor fehlt, sagt der Haken `View2D.lacks` des Pakets (erste nicht getroffene Art, dann Glitzi). Der Umriss ist der goldene Umriss der Art aus `hint-look` (ohne Mond).
- Glitzi erscheint erst beim Aufwachen am Bett (beim Einschlafen nur die Sternschnuppe als Ton und Funkeln an seinem Platz, `appear`); die Sternschnuppe zieht noch nicht als Bild über den Himmel.
- Er liegt „eingerollt“ als schlafender Bote (Zzz) im stehenden Modell; Sattelsaum und Griffe sind fest golden (Aktionsgold), sie pulsieren noch nicht. Bei reduzierter Bewegung springt nur das Bild (Tor erst beim Öffnen offen); die Regeln laufen gleich (etwa 3,5 s nach dem Vorspiel).
- Zu Fuß bleibt er nie auf Torplatte, Gleis oder Plattform stehen, flattert aber darüber hinweg (sonst schnitten Gleise und Plattformen ihm den Weg ab); im engen Durchgang tauscht er mit einem Tier, läuft die Figur in ihn, tauscht er mit ihr. Steht die Figur mitten in einem Einschnitt oder auf einem Damm des Gleises, schwebt er bei ihr.
- Nach dem Glitzerfeuer fliegt er durch das Tor und ist als Bote fertig (Stufe `offen`); als Pendel kommt er mit Lieferung 4 wieder.

**Für Lieferung 4** (Flug, Torplatte, Glitzerfeuer, Freischaltung):

- Herold und Fahrzeug teilen sich Glitzi: Ab `bereit` folgt er heute zu Fuß (`follow` in `mitwachsen-drache.ts`). Kommt der Flug, steht das Fahrzeug `'wolken'` ab `bereit` am Kissen (`parked`); der Herold muss ihn dann nicht mehr als Wesen zeigen, solange das Fahrzeug ihn zeichnet (sonst zwei Drachen). `dracheReady` sagt, wann er wach bereitsteht.
- Das Glitzerfeuer startet, sobald die Figur 0,4 s still auf der Platte steht und Glitzi `bereit` ist, wo er auch ist (`land` setzt ihn neben die Platte). Nach der Landung des Flugs in Reihe 3 der Bucht greift das genauso; danach setzt es Stufe `offen` (nicht `gefahren`): Ab `offen` liefert `route` das Pendel.
- Der Drache verschwindet nach dem Öffnen (`board`): Das Pendel muss ihn ab `offen` an seinem Halt zeigen. `dracheStep` nimmt ihn bei offenem Tor aus der Welt.
- 2D-Postkarte zeichnet Glitzi aus `SPECIES.drache.parts`, solange `0 < open < 1` (Glitzerfeuer, `glitterAjar` liefert 0,01 bis zum Niesen).
- `sleepIn` überschreibt `bett` bei jedem Einschlafen, solange das Tor zu ist; nach der Öffnung gibt es kein `bett` mehr zu pflegen.
- Gleise des Zugs schneiden Wege: Wer am Boden folgt, braucht „über ein Gleis hinweg“; für den Flug (`air`) sperrt die Strecke ohnehin nichts.
- Mit eingeschaltetem Schalter liegt die Grotte für manche Seeds sehr weit weg (Seed 221: Höhlenbett bei y ≈ 717); die Messung der Grotten-Lagen (Teil F, Schritt 4) muss das zeigen. Seed 221 bringt in `mitwachsen-line.test.ts` (Strecke des Zugs) und `mitwachsen-glow.test.ts` (Grenze im Gang) schon ohne Schalter Fehler, darum steht er nicht in `REGRESSION_SEEDS`; das gehört geprüft, bevor die Grotte mit der Freischaltung rückt.
- Album und Karte zeigen den ersten Boten (`heraldOf` ohne Art): Mit Glitzi auf der Lichtung ist das er; liegt Tok im Lokschuppen, kommt es auf die Reihe an. Bei Bedarf in Lieferung 4 nach Gegend wählen.

## Lieferung 4: Flug, Pendel und Freischaltung (Issue #24, 28.11.2026)

Gebaut und **für das Kind freigeschaltet** (`WOLKEN_LIVE` an, der Schalter selbst bleibt bis zu einer Aufräumarbeit wie bei `BAHN_LIVE`). So kommt das Kind in die Wolkenwelt: alle Tiere von Lichtung, Eis und Höhle treffen → schlafen gehen (irgendein Bett, Sternschnuppe) → morgens liegt Glitzi am Bett, hineinlaufen weckt ihn → er liegt mit goldenem Sattel auf seinem Kissen, hineinlaufen oder antippen → Flug zur Bucht des Wolkentors → auf die Torplatte, still stehen → Glitzerfeuer, das Tor geht auf → durch den Gang auf die Ankunftswolke, danach jederzeit mit dem Pendel.

- **Seed 221 vorab** (eigener Commit): Ohne Schalter lag die Verlängerung des Höhlengangs quer am Felsring zum Land hin offen (die Wand zum Ring fiel weg, wo der Ring schon endete): `glow`-Test. Mit Schalter fand `siteOf` keine Lage mit einer Ecke und wich 600 Felder ohne Boden aus. Jetzt: Wand auch dort, zwei Ecken als letzte Möglichkeit (`zigzag`), die Suche merkt sich freie Strecken (für Seed 221 von 3,6 s auf 0,06 s). Die Bahn fährt nie mehr als 10 % über ihrem Tempo (`LONG` in `rideTicks`): Nur eine noch längere Linie dauert länger als 20 s (Seed 221). Seed 221 steht in `REGRESSION_SEEDS`.
- **Grotten-Lage** (Frage 7, „vor der Höhle nach Messung“): über Seeds 1 bis 900 liegt die Grotte mit der Wolkenwelt in 119 Seeds anders (Abstand Tor–Höhlenbett bis 77 Felder mehr, höchstens 186 statt 136; Seed 221 um zwei Ecken, 230 statt 717). Entschieden: vor der Höhle, wie empfohlen. `packAt` zählt außerhalb jedes Lands nur Tore ohne Land als nächstes Tor (sonst fiele etwa in Seed 20 ein Stück Grotte an das Eistor).
- **Glitzi fliegt** (`worlds/wolken/mitwachsen-flight.ts`, `rules.vehicle`, `RIDES` `'wolken'`, Bild `mitwachsen-flight-look.ts`): erster Flug vom Kissen am Bett zur Bucht (`flightRoute`, je Welt und Bett; vom Lichtungs- und Höhlenbett erst 8 Felder senkrecht, aus dem Gletschertal durch seinen Gang, nie über eine Torplatte), Landung neben der Platte, danach Bote (`landed`, `gefahren`). Fahr-Engine: `RideRoute.air`, `oneway`. Pendel ab `offen` (`pendelRoute`): Kissen am Wolken-Portalstein (`lichtungStop`) ↔ Kissen auf der Ankunftswolke (`CUSHION`); die Halte an Schneebett und Grottenbett gibt es dann nicht.
- **Eine Stelle entscheidet, wer Glitzi zeigt** (`saddled` in `mitwachsen-drache.ts`): Fahrzeug, solange er wach und bereit mit Sattel auf dem Kissen liegt, fliegt oder (ab `offen`) Pendel ist; sonst der Bote als Wesen. Weiter als `STAY` = 5 vom Kissen steht er auf und folgt, zurück auf `BACK` = 3 legt er sich wieder hin; wartend pustet er alle 20 s (`wait`). Beim Schlafen liegt er als Wesen am neuen Bett.
- **Klangstein** `wolken-offen` auf der Ankunftswolke (Text wortgleich aus Teil E), vor dem offenen Tor dieselbe Fassung (`told`). **Portal** `wolkenhimmel`: Ankunftswolke (0, 8) und eine Ausbuchtung der Kuschelwolke (`WOLKEN.nook`, Radius 4) 9 Felder vom Bett, quer zum Gang auf der Seite, die nicht hinter dem Regenbogendach liegt. **Lichterkette** der Wegsteine läuft beim Öffnen wie an jedem Tor (Ereignis `gate`). **Prüf-Stand** `?entwickler=wolken&tor=1`.
- **Alte Spielstände**: keine Migration, kein `VERSION`-Wechsel; die Figur wacht immer in einem Bett auf (Test mit alten Positionen); wer schon alle Tiere getroffen hat, bekommt Glitzi beim nächsten Einschlafen (das Paket kommt über `wolkenWanted`). Fingerabdruck der Welt des Kindes bewusst neu gesetzt (`mitwachsen-wolken-live.test.ts`).

Gemessen (Build dieser Lieferung): Kern 199,3 von 217,6 KB (nicht angehoben), Fahrzeuge 10,7 KB (unter 3 % Luft, nach Regel auf 11,8 KB), Welt-Paket Wolken 32,0 KB samt 3D-Teil (über der Grenze 28,6 KB, nach Regel auf 35,2 KB), vom Kern nachgeladen 8,2 von 9,1 KB, vorab gespeichert ohne Three.js 838,6 von 896 KiB.

**Abweichungen vom Plan** (bewusst):

- Flugdauer: Die Flüge aus Gletschertal und Grotte sind 250–290 Felder lang (Schritte im Raster); in 15–20 s wären das bis 14 Felder je s. Glitzi hat darum ein Tempo (`pace` 1): kurze Flüge dauern 15 s, lange bis gut 25 s, nie mehr als 11 Felder je s. Aus der Grotte fliegt er nicht durch ihren (womöglich langen, gebogenen) Gang, sondern senkrecht hinauf und über die Felsen zur Tür.
- Kein Flügelschlag, keine Glitzerspur im Flug, die Sternschnuppe weiter nur als Ton und Funkeln; der Goldsaum pulsiert nicht.
- Wolkenkissen liegen nur an den Halten des Pendels (am Bett liegt er auf dem Boden wie in Lieferung 3).
- Seed 221 (zwei Ecken): Das Gleis wechselt im Gang einmal die Seite, der Weg zu Fuß kreuzt es dort (Ausnahme `TWO_CORNERS` in zwei Tests, offen in docs/todo.md).
- Portale erwachen im Vorbeiflug (`wakePortals`): gewollt, das Kind war dort.
- Album und Karte: unverändert (erster Bote), siehe unten für #33.

**Für #33** (Glitzi bleibt als Begleiter):

- Nach dem Glitzerfeuer entfernen nur `glowing` in mitwachsen-glitzer.ts (Ereignis `board`) und `dracheStep` (ab `offen`) das Wesen; beides ist eine Zeile und gehört ersetzt durch die neue Stufe. `saddled` ist die eine Stelle für „wer zeigt ihn“: Ab `offen` liefert sie heute immer das Fahrzeug (Pendel); für „am Bett liegend = Pendel, folgend = Begleiter“ dort entscheiden, und `drache.route` (mitwachsen-flight.ts) liefert das Pendel nur, wenn `saddled` es sagt.
- Das Pendel steht über `parked` an den Halten der Gegend der Figur (Lichtung: Kissen am Portalstein, Wolkenwelt: Ankunftswolke). Liegt Glitzi künftig am Bett der zuletzt beschlafenen Welt, braucht das Pendel einen Halt dort oder er fliegt zum Halt; `cushionOf(world, realm)` liefert das Kissen je Bett, `away` und `STAY`/`BACK` die Regel fürs Aufstehen.
- `follow`, `catchUp`, `fieldTo`, `near`, `hop` sind unverändert und für jede Welt geeignet (Weltgrenze, nie auf Platte/Gleis/Portal). Im Flug sitzt die Figur im Fahrzeug, der Bote ruht (`s.ride?.id === 'wolken'`); bei anderen Fahrzeugen folgt er heute wie in Lieferung 3 (#33: nebenher fliegen, im Tunnel am Halt warten).
- `heraldOf` ohne Art (Album, Karte) nimmt weiter den ersten Boten; mit Glitzi überall nach Gegend wählen.

## Nachtrag: Glitzi bleibt als Begleiter (Issue #33, 28.11.2026)

Entschieden vom Vater am 28.11.2026 (Fragen 10–16, Hub-Artefakt, Seite „Wolkenwelt öffnen“, Abschnitt „Nachtrag“): Nach dem Glitzerfeuer bleibt Glitzi, in jeder Welt, am Bett, in dem zuletzt geschlafen wurde (10); am Morgen schläft er und muss neu angetippt werden (11); in Fahrzeugen fliegt er nebenher und landet am Halt, im Tunnel (Bahn, Funkel) wartet er am Halt (12; seit #74 fährt er im Zug mit und steigt mit aus, nur bei Funkels Runde wartet er); wach und folgend führt er zu Neuem statt des Funkelfreunds (13); die Sternschnuppe bekommt ein Bild; er ist kein Tier und nicht in der Leiste; nur ein Glitzi (am Bett liegend das Fahrzeug, folgend Begleiter ohne Sattel).

**Gebaut** (`worlds/wolken/mitwachsen-drache.ts`, `mitwachsen-flight.ts`, `mitwachsen-flight-look.ts`, Kern-Haken in `mitwachsen-sight.ts`, `mitwachsen-free.ts`, Ansichten):

- **Stufe des Begleiters** `buddy` = gespeichert `offen` (später `fest`): kein neuer Wert im Spielstand, keine Migration, kein `VERSION`-Wechsel; ein Stand aus Lieferung 4 ist damit schon Begleiter (Test in jedem Bett). Die zwei Stellen, die ihn früher entfernten (`glowing` in mitwachsen-glitzer.ts, `dracheStep` ab `offen`), führen jetzt in `buddyStep`.
- **Bett**: `packs.wolken.bett` wird bei jedem Einschlafen überschrieben (auch am Wolkenbett), nach dem Laden auf das Bett gesetzt, in dem die Figur aufwacht. Dort liegt er schlafend (`nap`), bis man ihn weckt (`wake`, ohne neue Stufe).
- **Fahrzeug am Bett** (`saddled`, eine Stelle für beide Phasen): wach und höchstens `STAY` vom Kissen; der Flug `buddyRoute` ist nur hin: vom Lichtungsbett wie der erste Flug neben die Torplatte und durch Tür und Gang auf das Kissen der Ankunftswolke; aus Gletschertal und Grotte der erste Flug selbst bis neben die Torplatte; vom Wolkenbett durch Gang und Tür bis neben die Platte. Danach steht er als Begleiter neben der Figur. Das alte Pendel am Wolken-Portalstein (`pendelRoute`, `lichtungStop`) gibt es nicht mehr.
- **Folgen** wie in Lieferung 3, ohne Sattel (`solo`, Modell `DRACHE_BARE` über `solos`), zurück am Kissen (`BACK`) wieder das Fahrzeug.
- **Andere Fahrzeuge**: nebenher in der Luft (`Animal.aloft`: auf dem Feld der Figur, besetzt kein Feld, `occupied`, Hineinlaufen und die Fahr-Engine übergehen ihn; der Kern zeichnet ihn nicht, das Paket zeichnet ihn neben dem Fahrzeug), danach landet er auf einem freien Feld bei ihr. Tunnel (`RideSpec.tunnel`: `hoehle`, `grube`): er wartet am Halt (`bench`), bis sie höchstens `LOST` Felder weg in derselben Gegend ist.
- **Hinführen**: `quiet` zählt einen Begleiter (`Animal.buddy`) nie; folgt er wach, trägt der Freund `by` und Glitzi fliegt an sein Feld voraus (Glitzerpuff beim Beginn), der Funkelfreund bleibt fort. Gleiche Ziele, Versuche und Ruhe wie bisher; kein Text, kein Gold. Kein neues `PackEvent`, darum kein neuer Eintrag in `SIGHT_OF`.
- **Bild**: Flügelschlag (`FLAP`, feste Bilder) und Glitzerspur im Flug und in der Luft, bei reduzierter Bewegung ruhig und ohne Spur; Wolkenkissen unter ihm an jedem Halt; Sternschnuppe zieht in 2 s (`STAR_TICKS`) von rechts oben auf seinen Platz, bei reduzierter Bewegung nur ein ruhiger Stern.
- **Leiste und Karte**: `heraldOf` ohne Art nimmt nie einen Begleiter (so steht Tok in der Leiste, wenn er da ist); antippen lassen sich alle Boten.

Gemessen (Build dieses PR): Kern 199,6 von 217,6 KB, Fahrzeuge 10,7 von 11,8 KB, Welt-Paket Wolken 35,8 KB samt 3D-Teil (über der Grenze 35,2 KB, nach Regel auf 39,4 KB), vom Kern nachgeladen 8,2 von 9,1 KB, vorab gespeichert ohne Three.js 842,7 von 896 KiB. Seeds 1–300 lokal in Stücken zu 50: an jedem Bett (auch am Wolkenbett) ein Kissen und ein Flug höchstens 30 s, ein Stand aus Lieferung 4 liegt in jedem Bett schlafend.

**Abweichungen** (bewusst):

- Die „neue Stufe“ ist eine Stufe des Verhaltens, kein neuer Wert in `packs.fahrt.wolken`: So gehen Stände aus Lieferung 4 ohne Migration über, und ältere Fassungen der App lesen den Stand weiter.
- Aus Gletschertal und Grotte fliegt er nur bis neben die Torplatte des Wolkentors (Weg bis zur Ankunftswolke bis 500 Felder, gut 45 s); durch das offene Tor geht es zu Fuß, er folgt.
- Nebenher fliegt er im Bild, in den Regeln steht er auf dem Feld der Figur (ohne es zu besetzen); landen heißt: das nächste freie Feld nahe der Stelle, an der er war.
- Er führt auf dem Feld des Funkelfreunds (vorne auf ihrem Weg), nicht auf einem eigenen Weg; der Klang des Funkelfreunds bleibt, dazu sein Glitzerpuff.

**Für #25** (zweiter Teil der Welt):

- Neue Inseln, Brücken und Trage-Wölkchen: Glitzi folgt zu Fuß über alles, worauf man stehen kann (`canStep`), nie auf Platte, Gleis oder Plattform; ein Trage-Wölkchen (`ferry`) ist ein Fahrzeug ohne Tunnel, er fliegt also nebenher. Soll er dort warten, braucht der Eintrag in `RIDES` `tunnel: true` (oder ein eigenes Merkmal).
- Spielgeräte und Sehenswürdigkeiten der neuen Inseln führt er von selbst (über `WorldPack.sights` und `SIGHT_OF`), sobald sie eingetragen sind.
- Ein neues Bett der Wolkenwelt gibt es nicht; liegt das Wolkenbett anders, gilt `GUEST`/`BEDSIDE` und der Seed-Test „an jedem Bett ein Kissen und ein Flug“ (`mitwachsen-begleiter.test.ts`).
- Flugzeiten: Die Wolkenwelt liegt je Seed weit hinter dem Tor (Lichtungsbett bis Ankunftswolke bis 324 Felder, knapp 30 s). Wird sie größer oder rückt sie weiter weg, wird der Flug vom Lichtungsbett zu lang; dann wie aus Gletschertal und Grotte nur bis zur Torplatte fliegen oder das Tempo nach Messung in 3D anheben.
- `Animal.aloft` und `Animal.buddy` sind allgemein: Ein weiterer Begleiter (etwa der Otter) kann sie nutzen.

## Lieferung 5: Zweiter Teil der Welt (Issue #25, 29.11.2026)

Gebaut und gleich **live für das Kind** (die Wolkenwelt ist seit Lieferung 4 freigeschaltet; kein Entwicklerschalter, kein `VERSION`-Wechsel, keine Migration).

- **Regenbogenberg** (14, 44, Radius 8): Ringe um den Gipfel (14, 49), Höhe 5 am Gipfel, je 2 Felder eine Stufe tiefer bis 1 (`Isle.peak`, `floorH`; der Wulst so hoch wie der Hang innen). **Brücke D** von der Hüpfwolke an der Innenseite (quer 10, `shift: -4`, 1 → 2 → 1, ein Feld neben der Schleife der Glitzerblase), **Brücke E** von der Blütenwolke (quer bei etwa 46, `shift: -3`, 2 → 3 → 2; `Bridge.ends` gibt die Höhe am Hang an).
- **Sternwolke** (0, 57, Radius 6, Höhe 6): nur mit den Trage-Wölkchen erreichbar (der Generator rechnet die Erreichbarkeit vom Bett und von ihren Halten), niemand wohnt dort, sie ist leer bis auf die beiden Halte.
- **Trage-Wölkchen** (`worlds/wolken/mitwachsen-ferry.ts`, Bild `mitwachsen-ferry-look.ts`, Modell `src/data/games/worlds/wolken/mitwachsen-ferry-model.ts`): `RideSpec.ferry` mit `RIDES` `'trage-berg'` (T1, Gipfel → Sternwolke) und `'trage-bluete'` (T2, Nordrand der Blütenwolke → Sternwolke), in `rules.more`. Fahr-Engine: immer da (wie der Rodelreifen), steht an `docked` (sonst `home`), schwebt vom leeren Halt herbei (`appear` mit `from`, in den Regeln sofort), `blocks` wie beim Rodelreifen; in `parked` die kleinen Helfer `always`/`alone`. Folgende Tiere warten schon drüben (Warteplätze am anderen Ende), im Bild auf Mini-Wölkchen; Glitzi fliegt nebenher (kein `tunnel`). Halte als Sehenswürdigkeiten (`haltSight`).
- **Vier neue Arten** (`WOLKEN_NEW`, hinter den ersten vier in der Leiste): Pfau (Hüpfwolke, Rad in `RAINBOW_SOFT`, sieben Augen mit `halo` in Hellgelb), Regenbogenfalter (Blütenwolke), Wolkenkätzchen und Sternkäfer (Regenbogenberg). **„Neue Freunde sind da“** (`mitwachsen-freunde.ts`): Sehenswürdigkeit `wolken:freunde` am Brückenkopf von D, Ruf mit den Stimmen der vier Neuen (`PackEvent` `friends`, nur als Ruf, in `SIGHT_OF`), Glitzi bzw. der Funkelfreund fliegt hin; gefunden, sobald eines der Neuen getroffen ist. Kein Text, kein Gold.
- **Tests**: `mitwachsen-wolken.test.ts` (Berg, Sternwolke, Brückenköpfe, acht Arten, Erreichbarkeit mit den Trage-Wölkchen), `mitwachsen-ferry.test.ts` (Strecken je Seed, hin und zurück ohne Stehen auf dem Himmel auch bei Druck, Aussteigen in 2 s, herbeirufen, folgende Tiere, Glitzi, neue Freunde, Bild und Töne), `mitwachsen-sight.test.ts` (jetzt mit dem Wolkenpaket und `rules.more`), Browser-Tests „Spiel: Welt wolken wird gezeichnet“ (acht Arten) und „Spiel: Trage-Wölkchen trägt die Figur vom Gipfel auf die Sternwolke“ (2D und 3D). Fingerabdruck der Welt mit Wolkenwelt bewusst neu gesetzt (ohne ihr Paket unverändert). Lokal über die Seeds 1–300 grün (in Stücken zu 50); Seed 233 zeigte einen Fehler im Test-Helfer (Tier stand neben dem Halt) und steht jetzt in `REGRESSION_SEEDS`.

Gemessen (Build dieses PR): Kern 200,5 von 217,6 KB, Fahrzeuge 11,1 von 11,8 KB, Welt-Paket Wolken 43,0 KB samt 3D-Teil (über der Grenze 39,4 KB, nach Regel auf 47,3 KB), vom Kern nachgeladen 8,2 von 9,1 KB, vorab gespeichert ohne Three.js 851,0 von 896 KiB. Die Lage der Wolkenwelt (`room`) ist unverändert, damit auch die Flugzeiten vom Lichtungsbett (höchstens knapp 30 s) und die Lage der Grotte.

**Abweichungen** (bewusst):

- Sternwolke Radius 6 um (0, 57) statt Radius 5 um (0, 58): Platz für Brunnen, Teich (#26) und Sternchenpfad (#35), ohne `room` zu ändern.
- T2 beginnt bei (−12, 48) statt (−10, 47), damit es nicht über den Brückenkopf von E fliegt.
- Ein Trage-Wölkchen merkt nach der ersten Fahrt `offen` in `packs.fahrt` (wie der Rodelreifen; der Spike sah keinen Eintrag vor): sonst lockte sein Halt für immer.
- Der Berg ist Wolke mit Stufen; die Regenbogenfarben bekommt er mit der Rutsche (#26). Der Pfau schlägt das Rad noch nicht auf; die Mini-Wölkchen stehen unter den wartenden Tieren drüben, sie gleiten nicht hinüber.

**Für #34** (Brückenschalter):

- Alle fünf Brücken stehen in `WOLKEN.bridges`, `from` ist immer die Seite zum Bett (A, B von der Ankunftswolke, C von der Kuschelwolke, D von der Hüpfwolke, E von der Blütenwolke). `bridgeHead(b)` (mitwachsen-wolken.ts) liefert den Brückenkopf [quer, vom Tor weg] an `from`; der Test „an jedem Brückenkopf liegt freier Boden“ sichert je Seed ein freies, erreichbares Wolkenfeld daneben (dort passt der Schalter). Ins Feld umrechnen mit `wolkenField(world)` (mitwachsen-ferry.ts) oder `placeOf(seed).at`.
- Die Felder einer Brücke liefert `bridgeCells(a, b, bridge)` samt Band (0 … 5) und Höhe; blass/angeschaltet kann am Feld (`Cell.color`) oder im Bild hängen. Der Regenbogenberg hat keinen Boden `rainbow`, nur Brücken haben ihn.
- Brücke A als erstes Ziel: Sehenswürdigkeiten werden nach Abstand vom Bett geordnet; `wolken:freunde` liegt an D, also weiter weg als A.

**Für #35** (Sternchen 1–9): Die Sternwolke ist leer (Boden Höhe 6, etwa 80 Felder); belegt sind nur die Halte (4, 57) und (−4, 56) [quer, vom Tor weg] samt Warteplätzen daneben. Ein Pfad 1–9 passt etwa als Bogen über ihre Nordhälfte.

## Nachtrag: Brückenschalter und klingende Regenbogenbrücken (Issue #34, 29.11.2026)

Entschieden vom Vater am 28.11.2026 (Hub-Artefakt, Seite „Wolkenwelt öffnen“, Abschnitt „Nachtrag“): Alle Regenbogenbrücken sind vor dem Anschalten **blass, aber begehbar** (Frage 14); der Schalter ist ein kleiner Regenbogen-Kristall auf einem Wolkensockel am Brückenkopf (Seite zum Bett hin) mit goldenem Rand, der danach verschwindet; Hineinlaufen lässt den Regenbogen Farbe für Farbe über die Brücke laufen, mit Tonleiter; sie bleibt an und ist gespeichert; danach klingt jeder Farbstreifen beim Betreten (wie Eiszapfen und Säulen); Brücke A an der Ankunftswolke ist das erste Ziel des Hinführens in der Wolkenwelt; Farben weiter `RAINBOW_SOFT`, kein Rot.

Gebaut und gleich **live für das Kind** (kein Entwicklerschalter, kein `VERSION`-Wechsel, keine Migration):

- **Schalter** (`rainbowswitch`, fest, `note` = Brücke 0 = A … 4 = E): `switchSpots(b)` in `mitwachsen-wolken.ts` nennt die Plätze am Brückenkopf `bridgeHead(b)` auf der Insel `from`, der erste freie gewinnt (Wolkenboden ohne Ding, nicht im Garten, auf keiner Plattform): ein Feld zurück auf die Insel, sonst auf Höhe des Kopfs oder zwei zurück, je zwei bis drei Felder quer neben der mittleren Spur. So steht er wie ein Pfeiler neben der Mündung und versperrt keine Spur. Gesetzt vor der Suche, was man erreicht (dort wohnt kein Tier). Jedes Feld einer Brücke trägt ihre Nummer ebenfalls in `note`.
- **Blass** ist nur Bild: ein Schleier je Feld in der blassen Farbe seines Bands (`veilBoxes` über den Haken `rails`; der Kern fragt jetzt auch auf Boden `rainbow` nach Gleis, `railed`). In 3D baut die Ansicht die Stücke neu, wenn eine Brücke angeht (`stamp`).
- **Anschalten** (`worlds/wolken/mitwachsen-bruecken.ts`, `rules.bump`): Ereignis `bridge`, gleich gespeichert in `packs.wolken.bruecken` (`a` … `e`, `litOf`/`withLit` in `mitwachsen-wolken-save.ts`, `bett` bleibt), die Figur bleibt stehen. Der Regenbogen läuft Band für Band (`SWEEP`: je Band 3 Takte später, jedes Band in 8 Takten vom Kopf zum anderen Ende, zusammen 2,3 s; `sweepsOf` merkt je Welt, was beim ersten Blick schon an war), als Körper über den noch blassen Feldern samt Glanz an der Front (`sweepBodies`); Tonleiter C5 D5 E5 G5 A5 C6 im selben Takt, dazu Funken am Kristall. Reduzierte Bewegung: gleich ganz an, die Töne bleiben.
- **Glockenspiel**: Betritt die Figur ein Feld einer angeschalteten Brücke, klingt sein Band (Ereignis `stripe`, C5 … C6, ein paar Funken); blasse Brücken sind still, Tiere klingen nicht.
- **Hinführen**: fünf Sehenswürdigkeiten `wolken:bruecke-a` … `-e` (gefunden heißt angeschaltet, `done`; `SIGHT_OF.bridge` und `.stripe` sind `null` mit Grund). Mit `Sight.first` (Vorrang, aus #41/#43 für Glitzi am Bett) kommt der Schalter von A in der Wolkenwelt vor allem anderen dran, auch vor dem Klangstein am Wolkenbett und vor „Neue Freunde sind da“ an D. Gold gibt es nur am Rand des noch nicht gedrückten Schalters, nie beim Hinführen.
- **Tests**: `worlds/wolken/mitwachsen-bruecken.test.ts` (Lage je Seed, Spielstand, Anschalten und Glockenspiel, Hinführen mit A zuerst, Bild, Töne), `mitwachsen-sight.test.ts` (`first`), Browser-Test „Spiel: Brückenschalter schaltet Brücke A an, der Regenbogen läuft über sie“ (2D und 3D). Fingerabdruck der Welt mit Wolkenwelt bewusst neu gesetzt (ohne ihr Paket unverändert). Lokal über die Seeds 1–300 grün (alle Tests der Wolkenwelt, in Stücken zu 50).

Laufzeit: Der Job „Unit-Tests mit Abdeckung“ brauchte mit diesem PR auf dem Runner 612 s von 660 s (auf main zuvor bis 579 s). Statt die Frist anzuheben, läuft er seitdem in drei Teilen (`test:cov:1` bis `test:cov:3`, Schnitte `COV_CUTS` in vitest.config.ts, die Wolkenwelt im eigenen Teil), die Abdeckung wird im Job `coverage-merge` zusammengeführt und dort gegen die Schwellen geprüft.

Gemessen (Build dieses PR): Kern 201,3 von 217,6 KB, 3D-Ansicht 96,0 von 105,1 KB, Fahrzeuge 11,1 von 11,8 KB (unverändert), Welt-Paket Wolken 47,7 KB samt 3D-Teil (vor dem Rebase auf #43 47,4 KB, über der Grenze 47,3 KB, nach Regel auf 52,1 KB), vom Kern nachgeladen 8,2 von 9,1 KB, vorab gespeichert ohne Three.js 856,4 von 896 KiB (nach dem Rebase auf #43 gemessen).

**Abweichungen** (bewusst):

- Der Brückenkopf von C liegt so nah am Garten des Wolkenbetts, dass ein Feld zurück auf der Insel nur Wiese ist; sein Schalter steht darum auf Höhe des Kopfs neben der Mündung (die Reihenfolge der Plätze in `switchSpots`).
- Ein schon angeschalteter Schalter antwortet beim Hineinlaufen nur mit dem gewohnten Anstoßen (kein zweites Anschalten, keine zweite Tonleiter).
- In 3D zeigt jedes Feld einer angeschalteten Brücke wie bisher alle sechs Bänder der Kachel `rainbow`; der Schleier der blassen Brücke ist je Feld einfarbig (blasse Streifen quer zur Brücke).

**Für #35** (Sternchen 1–9):

- Neue Spielsachen der Wolkenwelt werden Sehenswürdigkeiten wie die Schalter; soll eine vor den Brückenschaltern drankommen, braucht sie ebenfalls `first` (es gilt dann der Abstand vom Bett unter allen mit `first`, bei Gleichstand die Kennung). Brücke A bleibt sonst das erste Ziel, bis sie an ist.
- Ein Pfad aus Feldern kann wie die Brücken eine Nummer in `Cell.note` tragen; Bild nach Spielstand geht in 2D über `decos` bzw. `rails` mit `at.packs`, in 3D zusätzlich über `stamp` (sonst bleibt das alte Stück stehen).
- Der laufende Regenbogen zeigt das Muster für eine Belohnung, die nach dem Spielstand angeht: `sweepsOf` (je Welt der erste Blick als Grundlage, dann je neuer Eintrag ein Startakt) und Körper über dem Boden, solange sie läuft.
- Die Sternwolke ist weiter leer; die Schalter liegen nur auf Ankunfts-, Kuschel-, Hüpf- und Blütenwolke.

## Nachtrag: Wolkenschafe bauen und Sternchen 1–9 (Issue #35, 29.11.2026)

Entschieden vom Vater am 28.11.2026 (Fragen 10–16, Hub-Artefakt, Seite „Wolkenwelt öffnen“, Abschnitt „Nachtrag“): **Bauen, was bleibt** (Frage 15): auf der Hüpfwolke drei Wolkenhaufen, dreimal hineinlaufen gibt ein Wolkenschaf, das bleibt und blökt, gespeichert in `packs.wolken` wie der Schneemann; **Zahlen**: ein Pfad aus Sternchen 1–9 auf der Sternwolke, jedes klingt im Vorbeilaufen und zeigt seine Ziffer, wie Zahlen-Fähnchen und -Kristalle, nichts gespeichert. Damit hat die Wolkenwelt das Trio Bauen/Anschalten (#34)/Zahlen wie Eis und Höhle. Sehenswürdigkeiten kommen mit dem Ding selbst.

Gebaut und gleich **live für das Kind** (kein Entwicklerschalter, kein `VERSION`-Wechsel, keine Migration):

- **Wolkenhaufen** (`cloudheap`, fest, `note` = Nummer 0 … 2) in `worlds/wolken/mitwachsen-schafe.ts`, Bild und Ton in `mitwachsen-schafe-look.ts`: Plätze `WOLKEN.heaps` relativ zur Mitte der Hüpfwolke ([4, −2], [5, 1], [3, 4], auf ihrer Außenseite, fern der Brückenköpfe von B und D, der Plätze von Ara und Pfau und der Mitte), ist einer belegt, das nächste freie Feld daneben (`placeFlock`, gesetzt nach den Schaltern und vor der Suche, was man erreicht: dort wohnt kein Tier). Jedes Hineinlaufen: Ereignis `sheep` mit Stufe 1 … 3 (Wollbauch, Beinchen, Kopf), die Figur bleibt stehen und hüpft, die Tiere ringsum schauen zu, weiches Ploppen; bei Stufe 3 steht das Wolkenschaf und blökt. Danach blökt es bei jedem Hineinlaufen (`bleat`) und ab und zu leise von selbst, wenn die Figur bis 5 Felder nah ist (höchstens alle 11 s, über `View2D.ambient`, `bleatAmbient`).
- **Spielstand** `packs.wolken.schafe`: Stufe je Haufen als Liste (`heapsOf`, `heapAt`, `withHeap` in `mitwachsen-wolken-save.ts`); alte Stände ohne Eintrag sind lauter Haufen, kaputte Stufen zählen als 0, `bett` und `bruecken` bleiben. In 3D baut die Ansicht die Stücke neu, wenn ein Haufen wächst (`stamp` = Brücken und Haufen).
- **Sternchen** (`numstar`, flach und begehbar, `note` = 1 … 9): Plätze `WOLKEN.stars` relativ zur Mitte der Sternwolke, ein Bogen über ihre hintere Hälfte (vom Tor weg) von [−3, 2] über [0, 4] bis [3, 2], jedes Sternchen neben dem nächsten, mindestens zwei Felder fern beider Halte und nie auf den Strecken der Trage-Wölkchen; die vordere Hälfte samt Mitte bleibt frei. Jedes trägt seine Ziffer obenauf (Pixel-Ziffern aus `DIGITS`). Betritt die Figur eines, klingt es mit zwei hellen Tönen, höher mit der Zahl (C5 … G6, Ereignis `numstar`, Funken), und solange sie darauf steht, schwebt seine Ziffer groß über ihr (Körper `wolken:ziffer`, `starBodies`). Nichts gespeichert.
- **Hinführen**: `wolken:wolkenhaufen` (der nächste Haufen, der noch kein Schaf ist; gefunden mit dem ersten Wachsen, auf der Karte danach alle Haufen) und `wolken:sternchen` (gefunden mit dem ersten Klang). Die Sternchen locken erst, wenn die Figur auf der Sternwolke steht (`ready`, `onStarCloud`): Über den Himmel führt kein Weg, dorthin führen die Halte der Trage-Wölkchen. `SIGHT_OF.sheep`/`numstar` nennen die beiden, `bleat` ist `null`. Kein `first`: Brücke A bleibt erstes Ziel. Kein Text, kein Gold.
- **Kern**: nur die Deko-Arten in `mitwachsen-cell.ts`, die drei Ereignisse in `PackEvent`, `SIGHT_OF` und `PACK_TYPES` und Funken und Sichern in `larmic-mitwachsen.ts` (`cloudy`).
- **Tests**: `worlds/wolken/mitwachsen-schafe.test.ts` (Lage je Seed, Spielstand, Bauen und Blöken, Klang und Ziffer je Sternchen, Hinführen, Bild und Töne, Blöken in der Nähe), Browser-Test „Spiel: Wolkenhaufen wird zum Wolkenschaf, ein Sternchen zeigt seine Ziffer“ (2D und 3D). Fingerabdruck der Welt mit Wolkenwelt bewusst neu gesetzt (ohne ihr Paket unverändert). Lokal über die Seeds 1–300 grün (in Stücken zu 50).

Gemessen (Build dieses PR): Kern 201,5 von 217,6 KB, 3D-Ansicht 96,0 von 105,1 KB, Fahrzeuge 11,1 von 11,8 KB (unverändert), Welt-Paket Wolken 53,7 KB samt 3D-Teil (vor der Ziffer über der Figur 53,6 KB, über der Grenze 52,1 KB, nach Regel auf 59,0 KB), vom Kern nachgeladen 8,2 von 9,1 KB, vorab gespeichert ohne Three.js 862,0 von 896 KiB.

**Abweichungen** (bewusst):

- Die Sternchen klingen beim Betreten, nicht schon in der Nähe wie die Fähnchen: Sie liegen als Pfad Feld an Feld, in der Nähe klängen immer mehrere zugleich.
- Das Trampolin des Plans (Hüpfwolke, Teil D) ist nicht gebaut; die Mitte der Hüpfwolke bleibt dafür frei.

**Für #26** (Spielorte):

- Auf der Sternwolke ist die vordere Hälfte (vom Tor weg ≤ 57) samt Mitte frei für Glitzerbrunnen und Sternenteich; belegt sind die Halte (4, 57) und (−4, 56) samt Warteplätzen und die Sternchen auf [−3 … 3, 59 … 61] (Mitte (0, 57) plus `WOLKEN.stars`). Wer dort etwas Festes baut, setzt es vor der Suche, was man erreicht, und hält die Sternchen und den Weg zwischen beiden Halten frei (der Test der Sternchen prüft, dass beide Halte und jedes Sternchen vom Halt aus erreichbar bleiben).
- Den Boden der Sternwolke umschließt ihr Wulst (`region: 'border'`): `cellsOf` aus dem Bett kommt dort nie hin. Sehenswürdigkeiten auf der Sternwolke rechnen ihre Felder direkt aus `wolkenField` (wie `starsIn`) und locken am besten erst dort (`ready` mit `onStarCloud`).
- Auf der Hüpfwolke liegen die drei Haufen auf der Außenseite; die Mitte (3 × 3) ist frei für das Trampolin. Neue Spielorte mit Stufen nach dem Spielstand: 2D über `decos` mit `at.packs`, 3D zusätzlich über `stamp` (in view-3d.ts aneinandergehängt).
- Die Wolkenwelt-Dinge stehen jetzt in drei Testdateien mit eigenem Bild (`mitwachsen-wolken.test.ts` schließt `rainbowswitch`, `cloudheap`, `numstar` aus seiner allgemeinen Prüfung aus); neue Dinge mit eigenem Bild ebenso dort ausnehmen und eigens prüfen.

## Lieferung 6: Spielorte und Festfahrt (Issue #26, 29.11.2026)

Gebaut und gleich **live für das Kind** (kein Entwicklerschalter, kein `VERSION`-Wechsel, keine Migration; einzig neuer gespeicherter Wert: Stufe `fest` für Glitzi nach der Festfahrt, für den Begleiter gleich `offen`, und `offen` der Rutsche nach ihrer ersten Fahrt, beides vorhandene Stufen).

- **Trampolin** (`trampoline`, 3 × 3 in der freien Mitte der Hüpfwolke, begehbar): jeder Schritt darauf federt (Ereignis `bounce`), „boing“ und ein Ton der Folge C–D–E–G–A (nach 1,5 s Pause von vorn), die Figur und alle Tiere bis 4 Felder hüpfen mit (Ara und Pfau wohnen dort), keine Punkte.
- **Regenbogenrutsche** (`RIDES` `'rutsche'`, `RideSpec.slide` wie der Rodelreifen, `rules.more`): Bahn aus Regenbogenboden (ohne `note`, also ohne Schleier und Glockenspiel der Brücken) neben dem Gipfel in einer Dreiviertel-Spirale um ihn bergab bis zum Südfuß nahe Brücke D; damit **trägt der Regenbogenberg seine Regenbogenfarben**. Rosa Wolkenpolster oben, Landekissen unten, etwa 6 s (Tempo 0,4), Glitzer am Ziel, Tiere warten unten.
- **Glitzerbrunnen** (`fountain`) und **Sternenteich** (`starpond`, 2 × 2) in der vorderen Hälfte der Sternwolke, fest: Hineinlaufen spielt fünf Töne bzw. einen Glockenton der Pentatonik je Feld, es glitzert. Halte, der Weg zwischen ihnen und die Sternchen bleiben frei und erreichbar (Test).
- **Pusteblumen** (`dandelion`, fünf auf der Blütenwolke, begehbar): Betreten lässt die Schirmchen fliegen (Funken, luftiger Ton).
- **Sehenswürdigkeiten**: `wolken:trampolin`, `wolken:pusteblumen`, `halt:rutsche`, `wolken:brunnen`, `wolken:teich` (die zwei letzten erst auf der Sternwolke, `ready`); kein `first`, Brücke A bleibt erstes Ziel; kein Gold.
- **Festfahrt** (`feastDue`, `feastRoute` in mitwachsen-flight.ts, Bild `mitwachsen-fest-look.ts`): erster Heimflug vom Wolkenbett bei Stufe `offen` mit voller Wolken-Leiste (`full`: von jeder Art eines zu Hause): Schleife über die Lichtung vor dem Wolkentor, Tiere winken (Fahr-Engine), am Ziel Stufe `fest`, alle Fahrzeuge, die das Kind kennt, tuten nacheinander (höchstens 6 s), ein großer Regenbogen wächst Band für Band über der Figur (reduzierte Bewegung: gleich ganz), dann der erste Stern, 9 s lang.
- **Kern**: nur die vier Deko-Arten, die vier Ereignisse in `PackEvent`/`SIGHT_OF`/`PACK_TYPES` und Glitzern und Mithüpfen in `larmic-mitwachsen.ts` (`cloudy`); Wohnplätze der Tiere schließen Felder mit Ding aus (Trampolin, Pusteblume).
- **Tests**: `worlds/wolken/mitwachsen-spielorte.test.ts`, Browser-Test „Spiel: Trampolin federt, die Rutsche trägt die Figur hinab“ (2D und 3D); Fingerabdruck der Welt mit Wolkenwelt bewusst neu gesetzt. Lokal über die Seeds 1–300 grün (alle Tests der Wolkenwelt mit Seeds, in Stücken zu 50).

**Abweichungen** (bewusst):

- Das Trampolin federt bei jedem Schritt auf ihm (nicht bei jedem Druck im Stehen), die Figur hüpft mit dem gewohnten Hüpfer, nicht bis z 3.
- Die Rutsche beginnt zwei Felder neben dem Gipfel (Höhe 4), weil auf dem Gipfel der Halt von T1 steht; „Spirale“ ist eine Dreiviertelrunde, denn hinter dem Gipfel liegen nur zwei Felder Berg. Kein Gold am Polster (wie die Trage-Wölkchen).
- Der Sternenteich klingt beim Hineinlaufen statt beim Antippen (Antippen gibt es nur für Fahrzeuge und Boten); seine Sterne leuchten immer, nicht erst abends. Der Papierdrache am Pfahl (reine Kulisse) fehlt noch.
- Der Pfau schlägt sein Rad noch nicht auf (nicht Teil von #26).

**Für den Umbau „größere Inseln, weniger Übergänge“**: Alle Spielorte hängen an ihrer Insel (`WOLKEN.trampoline` relativ zur Hüpfwolke, `fountain`/`pond` relativ zur Sternwolke, `dandelions` relativ zur Blütenwolke, `slide` relativ zum Gipfel `berg.peak.at`); Code und Tests rechnen nur über `WOLKEN.isles`. Fest an Koordinaten hängen noch: die Wegpunkte der Rutsche passen zur Form des Bergs (Radius 8, Gipfel 5 Felder hinter der Mitte, je 2 Felder eine Stufe; der Test „nie bergauf“ fängt eine falsche Form), der Teich liegt in der vorderen Hälfte der Sternwolke neben dem Halt von T2 (Radius 6), dazu die älteren Stellen: Halte der Trage-Wölkchen (`WOLKEN.ferries` absolut ab der Mündung), Schleife der Glitzerblase (`WOLKEN.lane` absolut), Wohnorte (`WOLKEN.animals`, relativ), Brücken (`shift`, `ends`), `nook`, `portal`, `gateStone`, `CUSHION` (Ankunftswolke, absolut) und `room` (Halbachsen 25 × 32).

**Für #27** (Glitzerblase):

- Die Fahr-Engine kennt jetzt neben Rodelreifen und Trage-Wölkchen auch die Rutsche in `rules.more` der Wolkenwelt (`[...FERRIES, slide]`); die Blase kommt als weiteres Fahrzeug dazu (Test in `mitwachsen-ferry.test.ts` prüft nur den Anfang der Liste).
- Die Schleife `WOLKEN.lane` ist unberührt; keiner der Spielorte liegt auf ihr (`free` schließt `Cell.lane` aus). Der Blasensteg (−5, 25) und die Zahlensteine 1–4 brauchen Platz am Rand der Kuschelwolke: Trampolin, Rutsche, Brunnen, Teich und Pusteblumen liegen auf Hüpf-, Berg-, Stern- und Blütenwolke.
- Die Festfahrt zeigt, wie ein Fest ohne Spielstand im Bild nachklingt (`feastFx` merkt Ort und Takt, `feastBodies` zeichnet danach); für das „plopp“ und neu Pusten der Blase taugt dasselbe Muster.
- Sehenswürdigkeit der Blase über `haltSight` wie die Rutsche; Brücke A bleibt erstes Ziel (kein `first`).
- Tempo: Die Rutsche fährt mit 0,4 Feldern je Takt; die Blase braucht für 25–38 s auf rund 50 Feldern etwa 0,15–0,2 (`pace`) oder Runden über `Vehicle.laps`.

## Nachtrag: Umbau U1–U8 „größere Inseln, weniger Übergänge“ (Tracking #29, Spike U1 #45, 29.11.2026)

Nach dem Spieltest des Vaters (Rückmeldung 29.11.2026, Hub-Artefakt, Seite „Wolkenwelt öffnen“, Abschnitt „Nachtrag vom 29.11.“). **Entschieden** vom Vater: `room` bleibt; vier große Flächen mit 2–3 Brücken statt sechs Inseln mit 5, die Trage-Wölkchen bleiben; Glitzi fliegt von Bett zu Bett und dafür schneller (bis ≈ 15 Felder/s, kein Flug über ~30 s); Schalter nur an den verbliebenen Brücken, erstes Ziel B; Glitzi übernimmt das Bett, an dem man mit ihm ankommt (**Abweichung** von Entscheidung 10, Nachtrag #33, auf Wunsch des Vaters); Füllung ≈ 8 Dinge je 100 Felder, Tiere bleiben 32; der lange Steg wird gekürzt; der Umbau kommt vor #27/#28.

Die Wolkenwelt ist für das Kind live: Jede Lieferung ist ein eigener Pull Request, kein Spielstand geht kaputt, kein `VERSION`-Wechsel, keine Migration. **Gemessen in U1** (dieser Abschnitt): Wo ein gemessener Wert vom Plan vom 29.11. abweicht, gilt der gemessene; die Abweichung steht dabei. Werkzeuge: `worlds/wolken/mitwachsen-wolken-plan.test.ts` (Skizze in [quer, vom Tor weg] aus `groundAt`, `bridgeCells`, `lanePath`, gegen eine gebaute Welt geprüft; Regeln, Bezug `TODAY`, Entwurf `DRAFT`), `worlds/wolken/mitwachsen-wolken-messung.test.ts` (Messung über Seeds, nur mit `MITWACHSEN_MEASURE`, kein Gate), `scripts/measure-ride.ts` (3D).

### Lieferungen

| | Issue | Inhalt | braucht |
|---|---|---|---|
| U1 | #45 | Spike: Grenzen, Werte, V1/V2, Naht `groundAt` (im Spiel ohne Änderung) | – |
| U2 | #46 | Brücken mit fester `id` (Spielstand, `note`, Sehenswürdigkeiten, `first`), im Spiel ohne Änderung | U1 |
| U3 | #47 | Glitzi fliegt von Bett zu Bett, Bett-Regel, kein Rückflug aus Versehen, `pace` | U1 |
| U4 | #48 | langer Steg kürzen | U1 |
| U5 | #49 | Layout V2 (A und E fallen weg) und flache Füllung (`WOLKEN.fill`) | U2 |
| U6 | #50 | Plätze: Schalter an B, C, D, Wolkenhaufen, Gedränge am Tor, Ausbuchtung, Gieß-Wölkchen | U5 |
| U7 | #51 | Höhe und Himmel: Türmchen (nur mit Budget), treibende Wölkchen, Lieblingsorte | U5 |
| U8 | #52 | Glitzi fliegt aus Eis-Tal und Grotte bis zum Wolkenbett (gebaut, Umbau abgeschlossen) | U3, U4 |

### Grenzen (gemessen, als Test)

- **Schleife der Glitzerblase** (`WOLKEN.lane` bleibt, wie sie ist): Harte Grenze ist, dass jedes ihrer 60 Felder Himmel bleibt und `Cell.lane` trägt (Test „jedes Feld der Schleife ist Himmel …“). **Abweichung vom Plan:** Die Hülle rx 9 × ry 10 („Abstand ≥ 2“) gilt heute nicht: Wulst der Kuschelwolke (am Blasensteg) und Geländer von Brücke D liegen schon heute direkt neben der Schleife (Abstand 1, `laneGap`). Für das neue Layout gilt Abstand ≥ 2 zu Boden, Wulst, Brücke und Geländer; der Entwurf hält 2,0 (Blütenwolke), 2,24 (Kuschel-, Hüpfwolke), 3,6 (Berg). Der Blasensteg (#27) braucht darum ein kurzes Stück Steg (≈ 3 Felder) von der Bettwolke an die Schleife oder einen anderen `lane.start`; die Schleife selbst bleibt.
- **Zusammenhang:** Böden zweier Inseln überlappen bei Mittenabstand < r1 + r2 − 2 (Plan). Auf dem Raster gemessen (Radien 6–10, alle Winkel): ab r1 + r2 − 1 nie eine Fläche; knapp darunter verbinden sie sich nur über Hälse von 1–4 Feldern. **Eine Fläche** heißt darum: Naht (Sehne der Böden) ≥ 7 Felder; dann immer verbunden (Test). Für r 7 + 9 heißt das Mittenabstand ≤ 12, für r 8 + 9 ≤ 13,4.
- **Naht** (`groundAt`, schon in U1 gebaut): Wo Inseln überlappen, gilt der höchste Boden (`max(floorH)`), nicht die zuletzt gebaute Insel; Wulst nur, wo keine Insel Boden hat. Heute überlappen nur Ausbuchtung und Kuschelwolke auf gleicher Höhe, darum ist die Welt gleich geblieben (Hashes der Seeds 1–12 in allen vier Lagen, Fingerabdruck `9b358805`). Test: Stufe ≤ 1 zwischen benachbarten Böden, kein Wulst mit Boden auf zwei gegenüberliegenden Seiten (`seamFaults`). Ein einzelner Wulst-Zacken am äußeren Rand der Naht (Taille) bleibt erlaubt.
- **Fläche:** Alle Böden, Wülste und Brücken liegen in `WOLKEN.shape` (25 × 32, ohne die Reihe der Mündung); die Ausbuchtung darf wie heute in den Rand aus Himmel ragen (heute bis 0,89 von `OUTER`).
- **Ausbuchtung und Gieß-Wölkchen:** Plattformen des Portals und Gieß-Wölkchen liegen in allen vier Lagen nie auf dem kürzesten Weg Mündung → Bett (Test auf gebauten Welten, Seeds 1–40, die Stichprobe deckt alle vier Lagen). Für den Entwurf gemessen in `DRAFT` (Test): **Abweichung vom Plan** „Ausbuchtung fest außen“: In den Lagen Ost und West zeigt „außen“ (−quer) im Raster der Karte nach Norden, hinter das Regenbogendach; die heutige Ausweichstelle „innen“ läge im Entwurf auf der Bettwolke vier Felder neben dem Portal am Tor. Regel für U6: außen (Mitte Bett −9 quer, −2), sonst zum Tor hin (Mitte Bett −9 vom Tor weg), je nachdem, was nicht nördlich des Betts liegt; beides 9 vom Bett, ≥ 4 vom Weg, ≥ 6 vom Portal am Tor, ≥ 2 von der Schleife. Gieß-Wölkchen: die Seite, die weiter von der Ankunftswolke **und vom Brückenkopf C** liegt (heute nur Ankunft; in Lage Nord läge es sonst 1,4 Felder neben dem Kopf von C); so ≥ 4 vom Weg.
- **Gedränge am Tor** (U6): In Lage Süd (Gang nach Süden) liegt die Ecke der Rückwand des Dachs (−6, 8) ein Feld neben der geraden Linie Mündung → Bett. U6 misst den Streifen von 2 Feldern am echten kürzesten Weg (`stepsTo`), nicht an der Linie, und nimmt die Rückwand des Dachs aus.

### Layout: Entscheidung V2 (gemessen)

| Insel | heute | Entwurf U5 (V2) |
|---|---|---|
| ankunft | (0, 6) r 6 h 1 | (0, 7) r 7 h 1 |
| kuschel | (−13, 20) r 9 h 2 | (−9, 14) r 9 h 2 (Naht mit der Ankunft 8,0, Mittenabstand 11,4) |
| huepf | (14, 19) r 7 h 1 | (15, 21) r 8 h 1 |
| blueten | (−15, 42) r 8 h 2, Rand 3 | (−16, 34) r 8 h 2, Rand 3 |
| berg | (14, 44) r 8, Gipfel (14, 49) | unverändert |
| stern | (0, 57) r 6 h 6 | unverändert |

Brücken: **B** ankunft → huepf (`top` 2), **C** kuschel → blueten (`top` 3, `shift` −5 wegen des Dachs), **D** huepf → berg (`top` 2, ohne `shift`); **A** und **E** fallen weg. Längen von Boden zu Boden (`span`): heute A 6,1, B 8,1, C 10,9, D 14,8, E 16,4; Entwurf B 7,5, C 10,0, D 9,0 – keine länger als heute.

**V2 statt V1, begründet:** V1 (Hüpf- und Bergwolke eine Fläche, ohne D) geht mit allen Grenzen nur mit der Hüpfwolke bei (16, 30) r 8 und einem Berg mit Radius 9 eins näher (14, 43); dann ist **B 15,0 Felder** lang (heute 8,1; länger als D heute), der Weg Bett → Hüpfwolke 45 statt 35 Schritte, und Berg, Gipfel, Rutsche, Halt von T1 und „Neue Freunde“ an D müssten rücken. Mit Abstand 2 zur Schleife und dem Berg von heute bräuchte V1 sogar 18,4. V2 hält beide Brücken unter 10, lässt Berg, Rutsche und Sternwolke, wie sie sind, und legt das Trampolin näher ans Bett. V2 hat 3 Brücken (im Rahmen „2–3“) und fünf Flächen (Bettwolke, Hüpf, Berg, Blüten, Stern) statt vier: **Abweichung** von „vier große Flächen“, so im Plan als V2 vorgesehen.

**Abweichungen beim Layout:** Blütenwolke und Berg bleiben bei Radius 8: Mit 9 liegt der Berg außerhalb der Fläche (1,02), die Blütenwolke in keiner Lage (−18 … −11, 34 … 44) zugleich in der Fläche und 2 fern der Schleife (Test). Die Welt wird bei den Inseln größer, beim Begehbaren kaum: Inselboden heute 730, Entwurf 793 Felder (+9 %); Brückenfelder 171 → 84. Begehbar sind heute 975–990 Felder (samt Steg, Ausbuchtung, Garten), im Entwurf geschätzt ≈ 955 (Plan: 1000–1050).

Wege zu Fuß (Skizze, Schritte): Mündung → Bett 32 → **22** (gebaut heute 31 oder 33, je nach Lage); Bett → Hüpfwolke 46 → **35**; Bett → Gipfel 66 → **62**; Bett → Blütenwolke 30 → **31**. Übergänge: Bett → Hüpf 2 → 1, → Berg 3 → 2, → Blüten 1, → Stern 2 + Trage-Wölkchen.

Was in U5 mitwandert: Bett, Tröge, Dach, Gieß-Wölkchen, `GUEST` über `kuschel.at`; Spielorte relativ (Trampolin, Rutsche, Brunnen, Teich, Pusteblumen) bleiben gültig; `portal` (0, 8), `gateStone` (3, 4) und `CUSHION` (−3, 4) liegen auf der neuen Ankunftswolke (Abstand ≤ 4,2 zur Mitte). **T2** beginnt heute bei (−12, 48), das liegt nicht mehr auf der Blütenwolke: neu an ihrem Nordrand (etwa (−13, 40), Rand-Höhe 3), Strecke zur Sternwolke prüfen. `WOLKEN.animals` (relativ), `heaps` (relativ zur Hüpfwolke, in U6 gegen den Kopf von D prüfen, ≈ 4 Felder) bleiben.

### Glitzi: Tempo `pace` 1,2 (gemessen, Seeds 1–900)

Flugzeit wie `rideTicks` (höchstens 10 % über dem Tempo, ≤ 300 Takte = 30 s):

| Strecke (Felder) | Median | 95 % | max | `pace` 1 | 1,1 | **1,2** |
|---|---|---|---|---|---|---|
| Lichtungsbett → Ankunftswolke (bis U3) | 141 (vor U4 143) | 162 (291) | 186 (324) | 18,6 s | 16,9 s | **15,5 s** |
| Lichtungsbett → Wolkenbett heute (U3) | 165 (167) | 186 (316) | 216 (354), Seed 48 | 20,0 s | 19,6 s | **18,0 s** (vor U4 26,9 s), 12,0 Felder/s |
| Wolkenbett → Lichtungsbett (U3) | 157 (159) | 178 | 208 (346), Seed 48 | 20,0 s | 18,9 s | **17,3 s** (26,3 s) |
| Lichtungsbett → Wolkenbett Entwurf (U5) | 155 (157) | 176 (306) | 206 (344) | 20,0 s | 18,7 s | **17,2 s** (26,1 s) |
| Festfahrt Wolkenbett → Lichtungsbett (U3) | 205 (207) | 226 | 256 (394), Seed 48 | 23,3 s | 21,2 s | **20,0 s** (29,9 s) |
| Gletschertal → Wolkenbett (durch die Tür, U8 gebaut) | 252 (272) | 320 (333) | 346 (363), Seed 107 | 17 Seeds > 30 s | 28,6 s | **26,3 s** |
| Grotte → Wolkenbett (über die Felsen zur Tür, Gang, U8 gebaut) | 265 (270) | 335 (433) | 392 (520), Seed 657 | 66 > 30 s | 3 > 30 s | **29,7 s**, keiner > 30 s (vor U4 82) |
| Gletschertal → Wolkenbett gerade (U8, ohne Nebel) | 249 | 319 | 346, Seed 107 | | | **26,3 s** |
| Grotte → Wolkenbett gerade (U8, ohne Nebel) | 259 | 333 | 372, Seed 48 | | | **28,2 s** |

Zahlen seit U4 (#48, Steg gekürzt, Seeds 1–900, `mitwachsen-wolken-messung.test.ts`), in Klammern vor U4. Zum heutigen Wolkenbett (vor U5): Gletschertal bis 356 Felder (27,0 s), Grotte bis 402 (Seed 657, 30,5 s, als einziger Seed über 30 s; vor U4 bis 530).

- **Entscheidung `pace` 1,2** (Plan: 1,1, Rückfall 1,2): Mit 1,1 läge der längste Flug zum Wolkenbett bei 29,3 s, der aus dem Gletschertal genau bei 30,0 s, ohne Luft für ein besetztes Kissen. 1,2 gibt 13,2 Felder/s (unter ≈ 15) und reicht für U3 und U8. **3D** (`SPEEDS=0,10,12,13,15 taskset -c 0,1 node scripts/measure-ride.ts`, Zug auf 2 CPUs, Software-WebGL): bis 15 Felder/s keine Löcher, Bilder wie im Stand (24,8–25,5 je s, Median 33 ms), 30 Stücke gebaut zu 1,4–1,6 ms. Den Flug selbst prüft U3 im Browser-Test in 2D und 3D.
- Regressions-Seeds für U3: **48** (Steg 184, längster Flug), **6** und **147** (die nächsten); seit U4 dazu **273** (drittlängster Flug nach dem Kürzen).
- **U8 erst nach U4:** Vor dem Kürzen des Stegs war der Flug aus der Grotte bis 520 Felder lang, in 82 Seeds über 30 s (bei 15 Felder/s noch in 33). Nach U4 gemessen (Tabelle): Grotte → Wolkenbett Entwurf bis 392 (mit 1,2 keiner über 30 s), Gletschertal bis 346, Lichtungsbett → Wolkenbett bis 216 (Schätzung aus U1: 390, 344, 176; der Steg ist in den gerückten Seeds nicht 9, sondern bis 49 lang, dazu der Weg quer).
- **Langer Steg** (U4): vor U4 vom Ende des Gangs bis zur Mündung Median 9, 85 % 11, 95 % 158, höchstens 184 (Seed 48; 147: 175, 39 und 6: 174); 128 von 900 Seeds (14,2 %) ≥ 110. Nach Lage: Süd 45, Nord 33, West 27, Ost 23. Weg Tür → Mündung zu Fuß bis 202. **Seit U4:** zu Fuß Median 9, 85 % 11, 95 % 32, höchstens **49** (Seed 5; 123: 48, 48: 46); keiner ≥ 110; Tür → Mündung Median 27, 95 % 51, höchstens **67** (Seed 123; 48: 65). Dieselben 128 Seeds rücken neben den Gang (Süd 45, Nord 33, West 27, Ost 23), quer bis 42 Felder; alle anderen bleiben, wie sie waren.

### Füllung (gemessen, Seeds 1, 2, 3, 7)

Gezählt: Felder mit Ding (ohne Wulst) je 100 begehbare Felder der Gegend; „Kulisse“ nur, was reine Zierde ist (Wolkenklee, Eisblumen, Schneewehen, Bäume, Glitzer, Kiesel, Tundra, Kristalle; Höhle entsprechend).

| | begehbar | alle Dinge je 100 | Kulisse je 100 |
|---|---|---|---|
| Wolkenwelt heute | 975–990 | 6,8–7,3 (Spielorte, Sternchen, Schalter, Zuhause) | 1,2–1,7 (nur Klee) |
| Eis-Tal | 8450–8520 | 9,4–9,9 | 8,6–9,2 |
| Höhle | 8090–8350 | 12,9–13,4 | ≈ 12 |

- **Abweichung vom Plan:** „8 je 100“ heißt **Kulisse** je 100 begehbare Felder (wie im Eis-Tal), nicht alle Dinge: Mit allen Dingen läge die Wolkenwelt seit #26/#35 schon bei 7. Ziel U5 (flach) ≥ 7, U7 8 Kulisse je 100: bei ≈ 955 begehbaren Feldern ≈ 67 bzw. 76 Felder, davon Klee ≈ 15, also **≈ 52–61 neue** (Plan: ≈ 75).
- **Sperrliste** (`WOLKEN.fill`, gesetzt vor der Suche, was man erreicht): Garten (Wiese samt Dach, Radius 6,5 ums Bett), Brückenköpfe samt Schalterplätzen (Radius 2,5), beide Plattformen des Portals (3 × 3), Klangstein des Tors und Kissen (Radius 1), Trampolin samt Rand (Radius 2,5 um die Mitte der Hüpfwolke), Bahn der Rutsche, Halte und Warteplätze der Trage-Wölkchen (Radius 1,5), die Sternwolke ganz (Sterne, Teich, Brunnen; dort höchstens flacher Sternstaub), `GUEST`, Schleife (ohnehin Himmel). Am Weg Mündung → Bett → Köpfe von B und C (2 Felder) nur Flaches, Begehbares. Im Entwurf gemessen: von 793 Feldern Inselboden gesperrt 277, nur flach 50, frei für Festes 466 (Ankunft 77, Kuschel 50, Hüpf 116, Blüten 145, Berg 136).
- Farben Vanille/Hellgelb, nie Aktionsgold (Test `goldish`), nur vorhandene Arten oder Umfärbungen; Türmchen nur mit Budget und nicht auf der Bettwolke.

### Brücken-Kennungen (U2)

`Bridge.id` in `WOLKEN.bridges`: heute `a` … `e`; nach U5 bleiben **`b`, `c`, `d`** (V2), `a` und `e` fallen weg. `BRIDGE_IDS` bleibt `a` … `e` zum Lesen alter Stände; `note` an Feldern und Schalter ist die Stelle in `BRIDGE_IDS` (B 1, C 2, D 3), so klingt jede Brücke weiter wie bisher. Gespeicherte `a`/`e` fallen beim nächsten `withLit` still heraus; `wolken:bruecke-a`/`-e` stehen auf der Karte nicht als „fehlt“. `first` wird `b` (Abweichung von #34, entschieden).

### Hinweise je Lieferung

- **U2 (#46), gebaut:** `BRIDGE_IDS` und `BridgeId` stehen jetzt in `data/games/worlds/wolken/mitwachsen-wolken.ts` (die Spielstand-Datei reicht sie weiter), jede Brücke in `WOLKEN.bridges` trägt `id`. `noteOf(id)` (Stelle in `BRIDGE_IDS`) ist die Nummer an Feldern und Schalter (`bridge(...)`, `switches`), `spansOf` ist nach dieser Nummer geordnet (leer für Brücken, die es nicht gibt). `litOf`/`withLit` lesen nur Brücken aus `LIVE_BRIDGES` (= Kennungen in `WOLKEN.bridges`): Nach U5 zeigt ein gespeichertes `a`/`e` nichts an und fällt beim nächsten Anschalten still heraus. Die Sehenswürdigkeiten entstehen aus `WOLKEN.bridges` (`bridgeSights`), `first` hat die **erste Brücke der Liste**: heute A, in U5 nach dem Streichen von A von selbst B (U5 lässt B vorn; der Test „erstes Ziel“ in `mitwachsen-bruecken.test.ts` mit A wird dort auf B gestellt, der Test mit nur B, C, D zeigt es schon). „Neue Freunde“ sucht D über `id`. Im Spiel ändert sich nichts. Tests in `mitwachsen-bruecken.test.ts`, „Feste Kennungen der Brücken (#46)“.
- **Für U3 (#47, Glitzi von Bett zu Bett):** U2 fasst Flug, Bett und `packs.wolken.bett` nicht an; `withLit` und `withBett` lassen jeweils die anderen Felder in `packs.wolken` stehen. Ein Ziel über eine Brücke gibt es nicht (Glitzi fliegt), die Schalter-Sehenswürdigkeiten bleiben `first` (heute A an der Ankunftswolke): Wer im Flugtest Hinführ-Ziele prüft, nimmt `BRIDGE_SIGHTS.find((x) => x.first)` statt `bruecke-a` fest, dann überlebt der Test U5. Brücke A und das heutige Wolkenbett stehen bis U5, wie sie sind.
- **U3 (#47):** `pace` 1,2; Ziel `cushionOf(world, 'wolken')`, `feastRoute` endet wie der normale Flug; Seeds 48, 6, 147 in die Regressions-Seeds; vor U5 fliegt er zum heutigen Wolkenbett (bis 354 Felder).
- **U3 (#47), gebaut:** `buddyRoute` fliegt von Kissen zu Kissen (`cushionOf(world, 'lichtung')` ↔ `cushionOf(world, 'wolken')`, Betten des Pendels `SHUTTLE` in `mitwachsen-drache.ts`): hin wie bisher vor die Bucht, neben die Platte, durch Tür und Gang (`gateAt(w, 0/deep, u)`); zurück Gang rückwärts, `land`, `front`, Kissen, Ersatzweg über das Lichtungsbett. `CUSHION` ist weg; `wolkenAt` bleibt (Trage-Wölkchen, Messung). Die Festfahrt endet nach ihrer Schleife ebenso am Kissen am Lichtungsbett. `landed`: erst `drache.route`, dann `withBett(ziel)` nur bei `buddy` und Ziel an einem Kissen (`bedOfStop`); Glitzi steht dann als Wesen mit `Animal.landed` auf dem Kissen und legt sich erst mit Sattel hin, wenn die Figur einmal weiter als `BACK` weg war (kein Rückflug aus Versehen, auch nicht per Antippen); die Figur steigt zur Seite des Betts ab (`Vehicle.exit`, `exitsAt`). Bett-Regel zu Fuß (`arrive`): nur Lichtung und Wolkenwelt. Gemessen (Seeds 1–900, `pace` 1,2, `mitwachsen-wolken-messung.test.ts`): Lichtungsbett → Wolkenbett Median 167 / max 354 Felder (Seed 48) = 15,0 / 26,9 s; zurück Median 159 / max 346 = 15,0 / 26,3 s; **Festfahrt Median 207 / max 394 = 17,2 / 29,9 s** (Seed 48; die Schleife kostet ≈ 48 Felder); kein Flug über 30 s. Die vier Lagen des Gangs: Süd 248, Nord 257, West 196, Ost 199 Seeds. Regressions-Seeds 48, 6, 147 stehen als `FLIGHT_SEEDS` in `mitwachsen-flight.test.ts` (nicht in `REGRESSION_SEEDS`: dort liefen sie in jedem Eigenschafts-Test aller Pakete mit).
- **Für U4 (#48, Steg kürzen):** Die Festfahrt liegt mit 29,9 s (Seed 48, 394 Felder) an der Grenze von 30 s; jeder Flug von und zur Wolkenwelt läuft durch den ganzen Gang samt Steg, darum macht U4 alle Flüge kürzer (nach der Schätzung aus U1 Lichtungsbett → Wolkenbett bis ≈ 176 Felder). Danach mit `MITWACHSEN_MEASURE` neu messen und die Zahlen hier ersetzen; der Test „Glitzi fliegt: Strecken“ prüft die 30 s je Seed samt Festfahrt. Die Strecken rechnen sich aus `gateAt(w, w.deep, u)` und den Kissen, ein kürzerer Gang braucht im Flug nichts Neues. Bleiben die Seeds 48, 6, 147 die längsten, bleiben sie in `FLIGHT_SEEDS`, sonst die neuen weitesten anhängen (nie streichen).
- **Für U8 (#52, Flug aus Eis-Tal und Grotte):** `buildBuddy` gibt für `eis`/`hoehle` noch `flightRoute` zurück (bis neben die Platte); `bedOfStop` liefert dafür nichts, also kein Bettwechsel, kein `landed`. Für U8: Ziel `cushionOf(world, 'wolken')`, Bett-Regel dort durch Aufnahme in `SHUTTLE` (zu Fuß) bzw. über `bedOfStop` (geflogen) erweitern, Rückflug zum Startbett klären. Heute (vor U4) wäre die Grotte → Wolkenbett bis 530 Felder (Seed 48), in 95 Seeds über 30 s; das Gletschertal bis 373 (28,3 s).
- **U4 (#48), gebaut – Ursache:** `straightCentre` schiebt die Welt gerade hinter dem Gang hinaus, bis ihre ganze Hülle frei ist. In allen langen Seeds steht das Wolkentor gleich neben dem Eistor und zeigt in dieselbe Richtung (die Tore stehen auf derselben Seite der Lichtung, `out` gleich, 34–44 Felder quer); die Hülle des Gletschertals (49 + 2 quer, 85 + 2 lang) liegt daneben, die Wolkenwelt kam erst hinter ihrem Ende frei (109–178 Felder hinaus; dazwischen gibt es nichts: 0–7 oder ≥ 109). Dabei lief der alte Steg (geprüft war nur der Rand der Hülle, nicht der Streifen bis dorthin) in diesen Seeds **mitten durch das Gletschertal**: Seine Felder samt Wulst überschrieben einen Streifen des Tals (Seeds 48, 123, 147, 6, 39, 5, 273 gemessen); auch das ist mit U4 weg.
- **U4 (#48), gebaut – Lösung:** Liegt die Welt gerade dahinter mehr als `LONG_STEG` = 20 Felder weit draußen, rückt sie quer neben den Gang (`Region.aside` = 6, nur die Wolkenwelt; `asideOf` in `mitwachsen-behind.ts`): die Lage mit dem kürzesten Steg (geradeaus + quer, höchstens 80 quer), Hülle frei in ihrem Platz (Felsring, Ausgänge, Eis-Welt), ganze Fläche und Steg samt Wulst fern dessen, was die Grotte belegt (`takenAfter` in `mitwachsen-world.ts`: `siteOf` + `footprintOf`, die Grotte so, wie sie ohne die gerückte Lage liegt). `room` bleibt; spätere Welten halten weiter die Hülle gerade hinter dem Gang frei (`roomOf`), **die Grotte rückt nie** (Fingerabdrücke ohne Wolkenpaket gleich: 926f2695, 20ee5a17 und neu 48 d57d6421, 123 d230b8f8, vor U4 gemessen; ebenso gleich 5, 6, 16, 39, 87, 147, 193, 273, 350, 625). Der Steg biegt einmal (`stegOf`): geradeaus bis zur Ecke so spät wie möglich, quer vor der Welt, das letzte Stück gerade in die Mündung; Wulst ringsum auch schräg, neben dem Ende des Gangs nur, wo der Felsring schon endet. Die Lage reicht der Kern dem Paket über `Gang.aside` (`movedGang`); `placeWolken` legt `at` um `side` versetzt. `mitwachsen-site.ts` liegt dafür im Kern (Kern +5,6 KB, Höhlen-Paket −3,2 KB). Das Land der Wolkenwelt (`landOf`) ist die alte Hülle samt Streifen **und** die neue samt Steg: Wer auf dem alten Steg oder an der alten Stelle gespeichert hat, wacht im Wolkenbett auf; wo der alte Steg durch das Gletschertal lief, gehört die Stelle zum Tal und die Figur wacht im Schneebett auf (die Position setzt nie die Figur, sie wählt nur das Bett, `wakeRealm`). Ohne Wolkenpaket hält der Spielstand die Position wie bisher (`holds`). Kein Spielstand-Feld, keine Migration, kein `VERSION`.
- **U4 (#48), Tests:** `mitwachsen-wolken-steg.test.ts` (im Kern, nicht im dritten Teil des tiefen Laufs): Seeds 48, 123, 147, 273, 6, 39, 5, 4 (gerückt, alle vier Lagen) und 7, 3, 1, 2 (gerade, je Lage), im tiefen Lauf dazu 1–40: Steg ≤ 50 zu Fuß hin und zurück, von dort keine Landschaft, Grotte gleich und ≥ 4 fern, Land ohne Paket, alte Positionen. `mitwachsen-behind.test.ts` „Welt neben dem Gang“, Browser-Test „der Steg zur Wolkenwelt biegt einmal und ist kurz“ (Seed 48 über `crypto`, 2D und 3D: von der Mündung bis ans Ende des Gangs Schritt für Schritt, Wulst an der Ecke). `FLIGHT_SEEDS` 48, 6, 147, **273**.
- **Für U5 (#49, Layout V2 + Füllung, fünf Flächen, vom Vater bestätigt):** Die Welt kann jetzt quer versetzt liegen: Alles über `at(u, o)` (also relativ zur Welt) wandert mit; wer im Raster des Gangs rechnet (`gang.at(u, …)` mit u = 0 als Mitte der Welt, `gangCell`), muss `place.side` beachten. Die Mündung bleibt `at(0, 1)`, das Querstück des Stegs liegt vor der Mündung (o ≤ 0) außerhalb der Inseln; eine größere Ankunftswolke (V2: (0, 7) r 7) reicht mit ihrem Wulst bis o = 0 – der Steg wird dort Boden (wie heute bei r 6), aber Plattformen, Klangstein und Gieß-Wölkchen sollen nicht auf o ≤ 1 rücken. `WOLKEN.shape`, `margin` und `room` nicht ändern (sonst passen Lage, Land und `Region.aside` = `margin` + 1 nicht mehr; ein Test hält es). Die Sperrliste der Füllung braucht den Steg nicht (er liegt außerhalb der Inseln), wohl aber die Mündung. In den gerückten Seeds liegt die Welt nah an der Eis-Welt und manchmal an einem fremden Gang: Die Hülle hält 2 Felder Abstand, die Füllung bleibt in `WOLKEN.shape`.
- **Für U8 (#52, Flug aus Gletschertal und Grotte bis zum Wolkenbett):** Mit dem kürzeren Steg gemessen (Tabelle): Grotte → Wolkenbett Entwurf bis 392 Felder (Seed 657) = 29,7 s bei `pace` 1,2, kein Seed über 30 s; zum heutigen Bett bis 402 (30,5 s, nur Seed 657) – darum U8 nach U5 oder mit einer Grenze von 30 s im Test prüfen. Gletschertal bis 346 (26,3 s). Die Messung (`hoehle-entwurf`, `eis-entwurf`) schätzt den Flug als Weg durch den Gang bis zur Mündung und dann gerade zum Kissen; in den gerückten Seeds liegt das Kissen quer neben dem Gang, der gerade Flug geht dann über den Felsring neben dem Steg (wie heute `buddyRoute` vom Gang-Ende zum Kissen). Regressions-Seeds dafür: 657, 48, 186 (Grotte), 107 (Gletschertal).
- **U5 (#49):** Werte aus `DRAFT` übernehmen, dann zeigen die Tests in `mitwachsen-wolken-plan.test.ts` auf `WOLKEN` (der Bezug `TODAY` bleibt); `groundAt` ist schon da. T2 neu setzen.
- **U5 (#49), gebaut:** `WOLKEN` trägt die Werte von V2 (ankunft (0, 7) r 7, kuschel (−9, 14) r 9, huepf (15, 21) r 8, blueten (−16, 34) r 8, berg und stern wie vorher), Brücken **B, C, D** (D ohne `shift`), T2 neu bei (−13, 40). Bett, Tröge, Dach, Gieß-Wölkchen, `GUEST`, Kissen und damit Glitzis Flugziele wandern mit `kuschel.at`; `first` ist von selbst B. Gespeicherte `a`/`e` zeigen nichts und fallen beim nächsten Anschalten heraus; alte Positionen auf jetzt leerem Himmel (alte Blütenwolke, alte Brücke E) wachen wie bisher im Wolkenbett auf (Test). Die Tests in `mitwachsen-wolken-plan.test.ts` prüfen jetzt `WOLKEN` (`V2` eingefroren, `TODAY` = vor U5). **Wege** gebaut: Mündung → Bett zu Fuß Median 21, höchstens 23 Schritte (vorher 31/33); Skizze Bett → Hüpfwolke 46 → 35, → Gipfel 66 → 62, → Blütenwolke 30 → 31. **Übergänge** ab dem Bett: Hüpf 2 → 1, Berg 3 → 2, Blüten 1 → 1, Stern 2 + T2 → 1 + T2 (über C) bzw. 2 + T1. **Füllung** `WOLKEN.fill` in `worlds/wolken/mitwachsen-wolken-fill.ts`: Wolkenblumen (`cloudflower`, Pastell je Insel, `WOLKEN_COLORS.blooms`), Sternstaub (`stardust`, Sternwolke und Berg ab Höhe 3), Sternlaternen (`starlantern`, fest, Vanille/Hellgelb, kein `halo`); Kästchen 3 × 3 in gewürfelter Reihenfolge, bis 52 Felder gefüllt sind (eine feste Zahl statt `none`: so schwankt die Dichte kaum), Laternen vor der Suche, Flaches ganz zuletzt. Gemessen (Seeds 1–200): **Kulisse 7,2–9,3 je 100** begehbare Felder (Median 8,2; begehbar 882–938), neue Felder 57–60, Laternen 5–6 (Plan 6–8: am Kopf von C liegt auf der anderen Seite der Garten, am Portal ist in den Lagen Ost/West zwischen beiden Plattformen kein Platz). **Flüge** (Seeds 1–900, `pace` 1,2): Lichtungsbett → Wolkenbett Median 155 / max 206 Felder = 15,0 / 17,2 s (Seed 48), zurück 147 / 198 = 15,0 / 16,5 s, Festfahrt 195 / 246 = 16,2 / 20,0 s; keiner über 30 s. Die längsten: 48, 6, 273, **123** (191, neu in `FLIGHT_SEEDS`), 147 (179). Budget Welt-Paket Wolken 67,9 KB (vorher 64,2) → Grenze nach Regel 74,7 KB; Kern unverändert 207,7 KB.
- **Für U6 (#50), Plätze:** (1) **Ausbuchtung**: `nookAt` wählt heute noch „außen (−18, 12), sonst innen (0, 12)“; in den Lagen Ost/West liegt sie damit auf der Ankunftswolke als kleiner Hügel (Höhe 2) **vier Felder vor dem Portal am Tor** (0, 8) – die Regel aus U1 (außen, sonst (−9, 5) zum Tor hin, ≥ 6 vom Portal) einbauen; dabei rückt die Laterne „hinter dem Portal“ (`fill.lanterns` `at` (0, 10)) frei. (2) **Schalter** stehen an B, C, D über `switchSpots`; an C liegt gegenüber der Garten, darum dort keine Laterne. Wer Schalterplätze ändert: Laternen nehmen das erste freie Feld der übrigen `switchSpots` ohne festes Ding daneben, die Füllung hält 2,5 Felder um beide Brückenköpfe frei. (3) **Wolkenhaufen** (`heaps` relativ zur Hüpfwolke, Radius 1,5 frei) gegen den Kopf von D (≈ 4 Felder) prüfen. (4) **Gedränge am Tor**: Laternen und Füllung machen keinen Weg Mündung → Bett → Köpfe länger (Test „die Laternen machen keinen Weg länger“); den Streifen am echten kürzesten Weg misst #50. (5) Die Sperrliste der Füllung (`fill.keep`) liest Portal, Klangstein, Brückenköpfe, Trampolin, Rutsche und Halte aus `WOLKEN`: Wer einen Platz verschiebt, bekommt die Sperre mit; Plätze außerhalb der Liste (neue Dinge) vor `adornWolken` setzen oder eintragen. `WOLKEN.shape`, `margin`, `room` bleiben.
- **U6 (#50):** Ausbuchtung, Gieß-Wölkchen und Gedränge wie oben; Schalter an B, C, D.
- **U6 (#50), gebaut:** **Ausbuchtung** (`nookAt`) nach der Regel aus U1: außen (−18, 12), sonst zum Tor hin (−9, 5); gebaut in den Lagen Süd und Nord außen wie bisher, in Ost und West zum Tor hin (bis U6 (0, 12), vier Felder vor dem Portal am Tor); 9 vom Bett, 9,5 vom Portal am Tor, Plattform auf o 4–6. **Gieß-Wölkchen** (`rainAt(at, bed)`): die Seite fern von Mitte der Ankunftswolke **und** Kopf von C; gebaut Süd (−15, 11) wie bisher, Nord (−3, 17) (bis U6 (−15, 17), 1,4 neben dem Kopf von C), Ost/West (−12, 8) (bis U6 (−12, 20), 2,2 neben dem Schalter von C; jetzt 3,2 neben der Mitte der Ausbuchtung, wie in Lage Süd seit jeher 3,2). Mit ihm zieht der erste Flamingo um (er wohnt an der Pfütze). **Laternen:** die hinter dem Portal am Tor (0, 10) lag in allen Lagen ein Feld neben dem Weg vom Bett zum Kopf von B (Gedränge) und steht jetzt neben dem Portal auf der Seite des Klangsteins (`at` (3, 7)); neu eine am anderen Ende von D (am Fuß des Bergs, (12, 38)). Gemessen (Seeds 1–300, alle vier Lagen, 44 davon neben dem Gang): **7 Laternen** in jeder Welt (vorher 5–6), **Kulisse 7,6–10,0 je 100** begehbare Felder (Median 8,5; Fenster wie der Test, o 0–69, quer ±30; begehbar 866–901). **Schalter** an B, C, D auf ihren `switchSpots`, erstes Ziel B (Test). **Wolkenhaufen** geprüft und geblieben (Spielstände `schafe` zählen über die Stelle, gewachsene Schafe bleiben stehen): jeder ≥ 4 von jedem Brückenkopf (der dritte (18, 25) 4,2 vom Kopf von D, 2,2 von dessen Schalter, zwischen beiden ein freies Feld), nie neben Schalter oder Laterne, frei von der Mitte des Trampolins. **Gedränge am Tor** (Test „Plätze (U6 #50)“, Seeds 1–40 und die gerückten 48, 123, 147, 273, 6, 39, 5, 4): je Strecke Mündung → Bett, Bett → Köpfe von B, C, D ein echter kürzester Weg zu Fuß (von den kürzesten der nächste an der geraden Linie, so läuft das Kind); zwei Felder darum (auch schräg) steht auf der Bettwolke (Ankunft, Kuschelwolke, Ausbuchtung) nichts Festes außer Wulst, Bett, Garten (das Zuhause ist das Ziel: Tröge, Klangstein am Bett, Rückwand des Dachs – darunter die Ecke in Lage Süd und in Ost/West die Rückwand am Weg zu C) und den Schaltern der Brücken am Weg (sie stehen wie Pfeiler neben dem Weg auf ihre Brücke, der von B auch auf dem Weg zu D). Plattformen sind flach und begehbar. Nichts Festes, keine Plattform, kein Klangstein auf o ≤ 1. Bett, Kissen und damit Glitzis Flüge bleiben, wie sie waren (nicht neu gemessen). Fingerabdruck Seed 1 mit Wolkenwelt `b2284fa8` (vorher `905dc578`). Browser-Test „Plätze der Wolkenwelt“ (Seed 7, Lage Ost, 2D und 3D): Ausbuchtung zum Tor hin, Weg Mündung → Bett zu Fuß, gezeichnet an Ausbuchtung und Gieß-Wölkchen.
- **Für U7 (#51, Höhe und Himmel):** (1) **Türmchen** nie auf der Bettwolke und nie in den Streifen des Tests „Gedränge am Tor“ (der prüft heute nur die Bettwolke; auf Hüpfwolke und Berg gilt „die Laternen machen keinen Weg länger“ – Türmchen dort genauso prüfen, ein Turm ist fest). Feste neue Dinge wie die Laternen vor der Suche setzen (`placeLanterns` ist das Muster: erstes freies Feld, ringsum nichts Festes, keine Plattform), sonst in `fill.keep` eintragen; die flache Füllung zählt ihre 52 Felder danach, jedes feste Ding hebt die Kulisse um gut 0,1 je 100. (2) **Plätze, die frei bleiben:** Ausbuchtung je Lage (−18, 12) bzw. (−9, 5) mit Plattform 3 × 3, Gieß-Wölkchen (−15, 11) / (−3, 17) / (−12, 8), Laternen (5, 8), (13, 27), (9, 18), (−17, 29), (12, 38), (3, 7), Blasensteg (−6, 21) bzw. (−4, 20) in Lage Nord, Schalter (3, 12), (−14, 19), (17, 27), Haufen (19, 19), (20, 22), (18, 25). (3) **Treibende Wölkchen** liegen im Himmel: nicht auf der Schleife (`Cell.lane`), nicht über der Mündung/dem Steg (o ≤ 1) und nicht in der Hülle der Schleife (≥ 2). (4) **Lieblingsorte der Tiere:** Wohnorte sind keine Felder, aber ein Lieblingsort am Weg macht Gedränge – nicht in den Streifen um die Wege, nie auf Plattform, Schalter oder Laterne; der Flamingo wohnt seit U6 je Lage woanders (an der Pfütze), in Ost/West nahe der Ausbuchtung.
- **U7 (#51):** Berg bleibt r 8, Türmchen nicht auf der Bettwolke; Ziel Kulisse 8 je 100.
- **U7 (#51), gebaut:** **Wolkentürmchen** (`cloudtower`, fest, nur Zierde; `placeTowers` in `worlds/wolken/mitwachsen-wolken-fill.ts`, `WOLKEN.towers`): bis 12 je Welt, höchstens 4 je Insel auf Hüpfwolke, Blütenwolke und Berg (nie Bettwolke, nie Sternwolke), 4 voneinander, nach den Laternen vor der Suche gesetzt, frei an der Sperrliste, ringsum nichts Festes, keine Plattform, kein Regenbogenboden; nie im Streifen von zwei Feldern um die **Wege des Kinds** (`legsOf`/`waysOf`: Mündung → Bett, Bett → Köpfe von B, C, D und neu über die Inseln: anderes Ende von B → Kopf von D, anderes Ende von D → Gipfel/Halt T1, anderes Ende von C → Halt T2; je ein kürzester Weg, von den kürzesten der nächste an der Linie, wie der Test „Gedränge am Tor“). Gemessen (Seeds 1–300, alle vier Lagen): 10–12 Türmchen (12 in 204, 11 in 94, 10 in 2 Welten). **Abweichung vom Plan** „Ziel 8 je 100“: Jedes Türmchen nimmt der flachen Füllung ein Feld (`count` − Türmchen), sonst läge die Kulisse bei ≈ 10 (heute schon Median 8,5); so **Kulisse 7,6–10,2 je 100** begehbare Felder (Median 8,6; begehbar 854–889, vorher 866–901: Türmchen sind fest). Test: Kulisse 7–10,5, Laternen und Türmchen machen keinen Weg länger (auch über die Inseln). **Treibende Wölkchen** (`worlds/wolken/mitwachsen-himmel.ts`, `WOLKEN.drift`, Modell `DRIFT` neben den Mini-Wölkchen, Körper über `View2D.bodies`): 6–8 je Welt (der Seed wählt; gemessen 6: 89, 7: 94, 8: 117 von 300), ±1,5 Felder hin und her im Raster der Karte, z 0,3, ohne Fleck; jedes Feld der Spur Himmel mit zwei Feldern Himmel ringsum, ≥ 2 von jedem Feld der Schleife, ab o = 4 (nie über Mündung und Steg), 7 voneinander; nur solange die Figur in der Wolkenwelt ist. Still bei reduzierter Bewegung und „Kamera bewegen: aus“: neu `RideAt.calm` (Kern, an der Spielfläche `data-calm`, sonst aus dem Speicher wie die 3D-Ansicht). **Lieblingsorte** (`worlds/wolken/mitwachsen-wolken-haunts.ts`, `WOLKEN.animals` mit `near`, Muster `HAUNTS` der Eis-Welt): erstes Tier je Art am nächsten Feld seines Themas, dort am nächsten Wohnplatz außerhalb der Wege-Streifen (Alpaka am Trog, Flamingo an der Pfütze, Ara/Pfau am Trampolin, Fohlen/Falter an den Büschen, Kätzchen/Käfer am Hang ab Höhe 3, `WOLKEN.slope`); gemessen alle ≤ 4 vom Thema (so weit hält `haunt`). **Abweichung:** „Flamingo am Teich“ heißt die Pfütze des Gieß-Wölkchens (wie bisher, je Lage woanders), denn auf der Sternwolke mit dem Sternenteich wohnt niemand. Tests „Höhe und Himmel (U7 #51)“ (Seeds 1–40 und die gerückten 48, 123, 147, 273, 6, 39, 5, 4; lokal 1–300 in Stücken zu 50 grün), Fingerabdruck Seed 1 `be091313` (vorher `b2284fa8`), Browser-Test „Höhe und Himmel der Wolkenwelt“ (Seed 7, 2D und 3D: neben einem Türmchen, Wölkchen treiben, still bei reduzierter Bewegung und `data-calm`). Budget: Wolken-Paket 72,2 KB (vorher 68,0) von 74,7 (3,3 % Luft, nicht angehoben), Kern 207,9 KB (vorher 207,7). Kein Spielstand, kein `VERSION`, keine Migration.
- **Für U8 (#52, Flug aus Eis-Tal und Grotte):** U7 fasst Flug, Kissen, Bett und Gang nicht an; die Zahlen der Flüge oben gelten weiter. Türmchen stehen nie auf der Bettwolke, also nie am Kissen oder an der Landung; die Wölkchen sind nur Bild (kein Feld, kein Hindernis) und liegen tief (z 0,3), Glitzi fliegt darüber. Wer im Flug etwas nur fürs Auge bewegt, nimmt `RideAt.calm` wie `reduced`. Ändert #52 Wege in der Welt (etwa einen neuen Landeplatz), gehört der Weg in `legsOf` (Füllung) und in `legsOf` des Tests, dann bleiben Türmchen und Lieblingsorte davon weg.
- **Für #27 (Glitzerblase):** Die Wölkchen halten ≥ 2 Felder von jedem Feld der Schleife und zwei Felder von allem, worauf man steht; ihre Spuren rechnen sich aus der gebauten Welt (`driftTracks`), ein neuer Blasensteg schiebt sie von selbst weg. Innerhalb der Schleife können Wölkchen treiben (≥ 2 von ihr): Soll die Blase dort frei durchs Bild, die Mitte der Schleife in `driftTracks` ausnehmen. Der Blasensteg kommt von der Kuschelwolke (Bettwolke, dort nie ein Türmchen); einen Weg Bett → Blasensteg in `legsOf` aufnehmen, dann hält der Streifen auch Lieblingsorte fern.
- **U8 (#52):** nach U4 (gebaut); mit `pace` 1,2 zum Wolkenbett des Entwurfs gemessen kein Flug über 30 s (Grotte bis 29,7 s).
- **U8 (#52), gebaut:** Als Begleiter fliegt Glitzi jetzt auch **aus Gletschertal und Grotte bis auf sein Kissen am Wolkenbett** (`buddyRoute(world, bett, straight)` in `mitwachsen-flight.ts`), landet dort wie im Pendel (`landed`, Absteigen zur Seite des Betts, kein Rückflug aus Versehen) und übernimmt das Wolkenbett; von dort geht das Pendel zur Lichtung weiter (kein Flug zurück ins Gletschertal oder in die Grotte: der Plan sieht ihn nicht vor). **Weg (a)** gerade über die Felsen vom Kissen bis an die Tür des Wolkentors, dann durch den Gang (`mitwachsen-flight-way.ts`: `legOf` das gerade Stück, `clear` prüft jedes Feld: erkundet, zu einer offenen Gegend gehörend – `Cell.biome` bzw. die Gegend hinter ihrem Tor muss in `openGates` stehen, so nie über Land hinter einem geschlossenen Tor wie Sand-, Wasser-, Lava-, Pilzwelt –, keine Torplatte). Den Nebel sehen die Regeln nur in `HeraldRules.step`: Dort entscheidet Glitzi am Boden (`decide` in `buddyStep`), die Strecke liest die Entscheidung (`glides`); im Flug kehrt `dracheStep` früh zurück, die Entscheidung bleibt, die Strecke wechselt nie unterwegs (Test). Sonst **wie heute durch die Tür seiner Welt** (Wegpunkte des ersten Flugs, dann Tür und Gang des Wolkentors), Ersatzweg über das Lichtungsbett. **Rückfall**: Geht auch das nicht (eine Torplatte im Weg; in den Seeds 1–900 nie), fliegt er aufs Kissen am Lichtungsbett und liegt dort gleich wieder mit Sattel (kein `landed`), ein Druck fliegt weiter. **Nebel**: Fliegt die Figur mit Glitzi, lichtet die Ansicht über Erkundetem nichts (`liftAt` in `mitwachsen-fog.ts`, aufgerufen in `lift`), nur wo er noch über Nebel fliegt (wie zu Fuß; Körper im Nebel zeichnet die Ansicht nicht, sonst wären beide unsichtbar) – so deckt der gerade Weg nichts auf (Test mit dem Felsring); das gilt für jeden seiner Flüge. **Bett-Regel zu Fuß** (`SHUTTLE`) gilt jetzt an jedem Bett: Kommt die Figur mit ihm ans Kissen am Schneebett oder Höhlenbett, übernimmt er es und fliegt von dort. **Gemessen** (Seeds 1–900, `pace` 1,2, Tabelle oben, `mitwachsen-wolken-messung.test.ts` mit `eis-gang`/`hoehle-gang`/`-gerade`/`-frei`): durch die Tür Gletschertal Median 252 / max 346 Felder (Seed 107) = 20,0 / 26,3 s, Grotte Median 265 / max 392 (Seed 657) = 20,1 / **29,7 s**; gerade nie länger (Gletschertal max 346, Grotte max 372 = 28,2 s), ohne Nebel ginge er gerade in 556 (Gletschertal) bzw. 547 (Grotte) von 900 Seeds, sonst liegt eine Torplatte oder Land hinter einem geschlossenen Tor im Weg; kein Flug über 30 s, 13,2 Felder/s; die 30-s-Grenze blieb, wie sie war. Lagen 1–900: Nord 257, Süd 248, Ost 199, West 196. Regressions-Seeds `AFAR_SEEDS` in `mitwachsen-flight.test.ts` (eigene Liste, nicht in `REGRESSION_SEEDS`): 657, 48, 186, 107 (#48), dazu 588 (Gletschertal 345), 62 (Grotte 358, Süd), 26 (Grotte 352, West), 313 (Gletschertal 335, Nord), alle vier Lagen. Tests: „Glitzi fliegt aus Gletschertal und Grotte bis zum Wolkenbett (#52)“, „Glitzi fliegt: Strecken“ (auch gerade, ≤ 30 s, je Seed samt `AFAR_SEEDS`), Browser-Test „Spiel: Glitzi fliegt aus der Grotte bis zum Wolkenbett“ (2D und 3D). Kein neuer Wert im Spielstand, kein `VERSION`-Wechsel; Tunnel, Fahrzeuge (er fliegt nebenher, wartet im Tunnel) und Festfahrt unverändert. Budget: Wolken-Paket 73,2 von 74,7 KB (+1,0 KB), Kern 207,9 von 217,6 KB, Höhle 83,6 von 88,4 KB (unverändert). **Damit ist der Umbau U1–U8 abgeschlossen.**
- **Für #27 (Glitzerblase), nach U8:** (1) Glitzis Flüge enden alle am Kissen neben dem Wolkenbett (`cushionOf(world, 'wolken')`, `GUEST` am Bett der Kuschelwolke) und kommen durch den Gang; der Blasensteg und ein Halt der Blase dürfen nicht auf diesem Kissen, den Feldern zum Absteigen (`exitsAt`, um das Kissen zum Bett hin) oder dem Weg Mündung → Bett liegen. (2) Ist die Blase ein weiteres Fahrzeug, fliegt Glitzi als Begleiter nebenher (`alongside`, `aloft`) und landet danach bei der Figur; soll die Blase ihn mitnehmen oder er am Halt warten, `RideSpec.tunnel` bzw. eine eigene Regel – heute wartet er nur bei Tunnel-Fahrzeugen. (3) Fährt die Blase in der Luft über Nebel, gilt `liftAt` nur für Glitzi (`ride.id === 'wolken'`); für die Blase die Regel dort erweitern, wenn sie nichts aufdecken soll. (4) Budget: Das Wolken-Paket hat nach U8 nur noch 1,5 KB Luft (73,2 von 74,7 KB): Code der Blase erst kürzen, dann nach der dokumentierten Regel anheben. (5) Flugzeiten bleiben unter 30 s, die Grotte mit 29,7 s am knappsten; wer Gang, Steg, Kissen oder `pace` ändert, misst mit `MITWACHSEN_MEASURE` neu.

Budgets in U1 (Build dieses PR) und Laufzeiten: siehe Pull Request zu #45; Budgets und Laufzeiten je Lieferung im jeweiligen Pull Request, zuletzt U8 (#52).

## Lieferung 7: Glitzerblase (Issue #27, 30.11.2026)

Gebaut und für das Kind live (kein Schalter mehr nötig: Die Wolkenwelt ist seit Lieferung 4 freigeschaltet, der Hinweis auf `WOLKEN_LIVE` im Issue ist überholt). Kein Spielstand geht kaputt, kein `VERSION`-Wechsel, keine Migration.

- **Was das Kind erlebt:** Ab dem zweiten Besuch (seit #96 ab dem ersten) der Wolkenwelt steht am Rand der Bettwolke eine große schillernde Seifenblase über einem Blasenring aus Wolkenbausch; ihr Halt ruft leise, Glitzi (oder der Funkelfreund) führt hin. Hineinlaufen oder antippen: „blubb“, nach 2 s hebt sie ab, schwebt über Wulst und Himmel auf die Schleife um die Himmelsmitte, zur Sternwolke hin höher, an der Hüpfwolke tief vorbei, am Westrand durch einen Regenbogenring (dort schillert sie stärker), und nach gut 23 s (seit #76, vorher 35 s) setzt sie am Ring auf; die Figur steigt aus, „plopp“, Glitzer, und am Ring wird sie neu gepustet (sie platzt nie mit dem Kind darin). Daneben liegt ein kleiner Pfad aus drei Zahlensteinen (Wolkenbällchen mit Ziffer 1–3, seit #76 ohne die 4, begehbar): Betreten wählt so viele Runden, mit so vielen Tönen, die Ziffer schwebt groß über der Figur; nach der ersten Fahrt locken die Steine (seit #96 vom ersten Besuch an, wie der Halt). Glitzi fliegt als Begleiter nebenher.
- **Code:** `worlds/wolken/mitwachsen-blase.ts` (`placeBlase`, `blaseRoute`, `blase`, `blaseBump`, `STONES_SIGHT`; `lanePath` ist dorthin umgezogen, `mitwachsen-wolken.ts` reicht es weiter), Bild und Ton `mitwachsen-blase-look.ts`; `RIDES` `'blase'` (`LoopSpec`, `ticks` [250, 380], `pace` 0,2, Signal G5 → C6 → E6, Farbe Lavendel); Kern: Deko-Arten `bubblering`, `cloudstone`, Ereignis `cloudstone` (in `SIGHT_OF` als `wolken:zahlensteine`, in `PACK_TYPES` und bei den Wolken-Ereignissen mit Glitzern). Daten `WOLKEN.blase` (Ring, Steine, Höhen im Bild).
- **Entscheidungen und Abweichungen:**
  - **Kein Steg.** Der Ring liegt auf dem Rand der Bettwolke bei (−5, 20), fünf Felder vor dem Anfang der Schleife (−5, 25); die Blase fliegt (`RideRoute.air`) über Wulst und Himmel hinüber. Ein Steg (Plan: „≈ 3 Felder“) hätte Boden, Wulst und Abstände zur Schleife geändert und brächte nichts: Ausgestiegen wird nur am Ring. Der Platz liegt in allen vier Lagen auf freiem, erreichbarem Boden (in Lage Nord ist der Rand hinter dem Regenbogendach Wulst; die Ecke (−5 … −3, 18 … 20) ist in allen Lagen frei), fern von Garten, Kissen samt Absteigefeldern und dem Weg Mündung → Bett (Test, lokal Seeds 1–300 in Stücken zu 50).
  - **Nur Zahlensteine 1 bis 3** (seit #76): die 4 bei (−3, 18) entfällt, vier Runden waren zu lang (wie an Funkel; eine 4 aus einem laufenden Spiel von davor fährt drei). Fingerabdruck Seed 1 mit Wolkenwelt `a0748c0b` (vorher `b67b72a7`).
  - **Zahlensteine begehbar** (flache Wolkenbällchen wie die Sternchen), nicht fest wie bei Funkel: In der engen Ecke stellten feste Steine den Weg zu. Eigenes Ereignis `cloudstone` statt `lapstone`, sonst fände ein Wolken-Stein Funkels Sehenswürdigkeit.
  - **Gast ohne zweiten Besuch** (seit #96 überholt: Die Blase steht für alle vom ersten Besuch an da, `packs.wolken.gast` liest niemand mehr): Wer schon vor #27 in der Wolkenwelt war (eine Brücke an, ein Wolkenhaufen gewachsen oder `packs.wolken.bett` = `wolken`), zählt gleich als Gast, beim ersten Schritt steht die Blase da und ruft. Sonst wie die Schneeraupe; dazu zählt ein Schritt von draußen hinein als Wiederkommen (falls das Paket draußen nicht geladen war und den Schritt hinaus nicht sah).
  - **Glitzi fliegt nebenher** (kein `tunnel`): Hoch in der Luft ist das Kind nicht allein, er winkt mit, und gelandet ist er gleich wieder bei ihm (oder er führt gleich zu den Zahlensteinen). Warten am Halt wäre nur für Tunnel nötig (dort sieht man ihn ohnehin nicht).
  - **Nebel:** Die Blase bleibt über der Wolkenwelt; was sie aufdeckt, erreicht das Kind auch so. `liftAt` bleibt nur für Glitzi.
  - **Höhe im Bild** gut 3 bis 6,5 über dem Himmel statt 4 bis 8 (Plan): höher schwebte sie in 2D unter den oberen Rand (die Kamera folgt dem Sitz nur in der Fläche).
  - **Tempo:** 70 Felder mit `pace` 0,2 = 350 Takte (35 s; seit #76 `pace` 0,3, gut 23 s, `ticks` [200, 300]), in allen Lagen gleich (die Schleife und der Ring liegen fest in [quer, vom Tor weg]); keine Änderung an Gang, Steg, Kissen oder Glitzis `pace`, seine Flugzeiten bleiben (Grotte 29,7 s).
- **Füllung und Welt:** Der Weg Bett → Ring steht in `legsOf` (Füllung und Test), der Ring in der Sperrliste (`fill.keep.halt`); die Laterne am Ring stand in Lage Nord auf dem Platz von Zahlenstein 1 und nimmt jetzt das nächste freie Feld daneben. Fingerabdruck Seed 1 mit Wolkenwelt `73138385` (vorher `be091313`). Die Wölkchen am Himmel rechnen sich weiter aus der gebauten Welt (unverändert: Ring und Steine liegen auf Boden).
- **Budget:** Welt-Paket Wolken 79,4 KB (vorher 73,2 von 74,7, 2 % Luft): Blase samt Bild ≈ 6 KB, gekürzt (Ziffern teilen sich die Sternchen und Zahlensteine), dann nach der Regel (unter 3 % Luft) auf gemessen + 10 % = 87,3 KB. Fahrzeuge 11,1 von 11,8 KB (die Engine konnte schon Schleife, Flug und Runden), Kern 208,1 von 217,6 KB.
- **Tests:** `mitwachsen-blase.test.ts`, Browser-Test „Spiel: Glitzerblase fliegt eine Runde um die Himmelsmitte, ohne Fehler“ (2D und 3D).

### Hinweise für #28 (Sonnenregen, Stimmen, kleine Szenen)

- **Budget:** Das Wolken-Paket hat nach #27 wieder 10 % Luft (79,4 von 87,3 KB); Stimmen liegen als `.m4a` in `public/` und zählen nicht zum Paket, wohl aber zum Vorab-Speicher (`PRECACHE_BUDGET`, siehe PR) – erst messen, dann nach Regel anheben.
- **Sonnenregen und Regenbogen:** Der Himmel ist schon belebt (treibende Wölkchen, Regenbogenring der Blase am Westrand der Schleife, Blase bis 6,5 hoch). Wetter im Bild nicht über den Ring legen; was nur Bild ist, steht bei reduzierter Bewegung und `RideAt.calm` still (wie Schillern und Schaukeln der Blase). Glitzi kuschelt sich bei Sonnenregen unters Regenbogendach: Das Dach steht nördlich vom Bett, Ring und Zahlensteine liegen an der Ecke zur Schleife (in Lage Nord direkt neben der Rückwand) – nichts davon zustellen.
- **Kleine Szenen** („Hatschi! sagt die Wolke“ u. a.): Ein Fest ohne Spielstand klingt im Bild nach über `State.alighted` (so wird die Blase neu gepustet) oder das Muster `feastFx`. Neue Ereignisse brauchen einen Eintrag in `SIGHT_OF` und `PACK_TYPES`; die Ziffer über der Figur (`starBodies`) gilt jetzt für Sternchen und Zahlensteine.
- **Stimmen** zu Fahrzeugen: Die Glitzerblase hat ihr Signal G5 → C6 → E6 und „blubb“/„plopp“; eine Stimme beim ersten Einsteigen gehört in `blaseFx` (`board`), nie lauter als die Tiere.
- **Besuche:** ~~`packs.wolken.gast` (1, 2) zählt jetzt die Besuche der Wolkenwelt; wer etwas „ab dem zweiten Besuch“ braucht, liest `visitsOf`.~~ Seit #96 (Lava-Welt, Aufgabe 11) gibt es kein „ab dem zweiten Besuch“ mehr: Ist eine Welt offen, ist alles nutzbar; `visitsOf` ist entfernt.

## Lieferung 8: Sonnenregen, Stimmen, kleine Szenen (Issue #28, 30.11.2026)

Gebaut und gleich für das Kind live (die Wolkenwelt ist seit Lieferung 4 freigeschaltet, der Hinweis auf `WOLKEN_LIVE` im Issue ist überholt). Kein Spielstand geht kaputt, kein `VERSION`-Wechsel, keine Migration, kein neuer gespeicherter Wert.

- **Was das Kind erlebt:**
  - **Sonnenregen:** Ab und zu (etwa jeder vierte 5-Minuten-Abschnitt, nie der erste des Tages) kündigt ein leises „tipp-tipp“ einen kurzen Sonnenregen an: 45 s lang fallen rings um die Figur Tropfen, jeder dritte funkelt in der Sonne; der Himmel bleibt hell, nie grau, nie Gewitter. Die Tiere der Wiese laufen unter das Regenbogendach und danach zurück an ihre Plätze. Zum Ende niest das Gieß-Wölkchen („Hatschi!“, ein kleiner Glitzerpuff), und über ihm wächst Band für Band ein kleiner Regenbogen in den Pastellbändern, eine Minute lang, mit sechs leisen Tönen hinauf.
  - **„Gute Nacht, Sterne“:** Schläft die Figur im Wolkenbett, gehen über dem Regenbogendach nacheinander fünf Sterne an, und das Bett singt nach dem Schlaflied fünf leise Töne wie die Silben.
  - **„Halt dich gut fest!“:** Beim ersten Einsteigen in die Glitzerblase klingen nach dem „blubb“ vier leise Töne wie die Silben.
- **Code:** Wetter im Kern (`mitwachsen-weather.ts`: Wetterreihe `wolken` mit `shower`, `SHOWER`, `BOW`, `WeatherLook.shower`/`.bow`, `sheltering`; zusammen 0,3 KB), Bild und Ton im Paket (`worlds/wolken/mitwachsen-regen-look.ts`: `regenBodies` über `View2D.bodies` in 2D und 3D, `ShowerSound` über `ambient`, `starsNight` über `goodNight`), „Halt dich gut fest!“ in `blaseFx` (`board`, solange nicht `ridden`), Stimmen `VOICES` (`src/data/games/worlds/wolken/mitwachsen-wolken-stimmen.ts`) über `RideFx.voice` und `Sfx.say`.
- **Wie die anderen Welten:** Wie die Eis-Welt hat die Wolkenwelt jetzt ihre eigene Wetterreihe (bisher lief dort die der Lichtung mit grauen Wolken und Regen), ihr Unterstand nimmt die Tiere auf wie Riesenpilz und Iglu, und das Bild kommt aus ihrem Paket. Stimmen entstehen im ganzen Spiel nur als Aufnahmen des Vaters (`public/games/mitwachsen/stimme/<id>.m4a`, Klangsteine, docs/games/mitwachsen.md „Aufnahmen einbauen“); es gibt kein TTS-Skript und bisher keine einzige Aufnahme. Die Wolkenwelt folgt dem: erst der Ton, später die Stimme.
- **Budget:** Kern 208,5 von 217,6 KB (vorher 208,2), Welt-Paket Wolken 83,4 von 87,3 KB (vorher 79,4; 4,5 % Luft, keine Anhebung nach der Regel), Fahrzeuge 11,1 von 11,8 KB, vorab gespeichert ohne Three.js 895,5 von 958 KiB (vorher 891,1). Stimmen zählen erst, wenn es sie gibt: Eine Aufnahme von gut 1 s (AAC, mono) braucht etwa 10–20 KiB im Vorab-Speicher; drei Sätze passen in die heutige Luft (62 KiB).
- **Tests:** `worlds/wolken/mitwachsen-regen.test.ts` (Wetterreihe, Lage in allen vier Lagen samt quer versetzter Welten, Tropfen nie an der Strecke der Blase, Bild bei reduzierter Bewegung und `calm`, Tiere unter dem Dach, Töne, Szenen, Stimmen und Sätze wortgleich hier), Browser-Test „Spiel: Sonnenregen und kleiner Regenbogen in der Wolkenwelt, ohne Fehler“ (2D und 3D).

**Abweichungen** (bewusst):

- **Glitzi kuschelt sich nicht unters Regenbogendach.** Sein Kissen ist der Halt des Fahrzeugs (`cushionOf`, Ziel jedes Flugs; die Flugdauer-Grenze von 30 s ist mit der Grotte bei 29,7 s ausgereizt), und folgend bleibt er höchstens `FOLLOW` Felder hinter der Figur. Ein Platz unter dem Dach nur für den Regen hätte Kissen, Flüge oder das Folgen geändert; das Dach gehört bei Regen den Tieren der Wiese. Er liegt ohnehin zwei Felder vor dem Dach.
- **Keine Brise mit Papierdrachen:** Den Papierdrachen am Pfahl gibt es nicht (offen seit #26); die leichte Brise der Wolkenwelt gab es schon (`windAt`).
- **Der kleine Regenbogen steht über dem Gieß-Wölkchen**, nicht am Himmel: So bleibt der Himmel mit dem Regenbogenring der Blase frei, und der Sonnenregen kommt sichtbar „aus dem Gieß-Wölkchen-Himmel“. In Lage Nord liegt neben dem Gieß-Wölkchen ein Zahlenstein (flach am Boden), Blasenring und Strecke der Blase sind mindestens 3 Felder weg (Test).
- **Stimmen nur an drei Stellen** mit Platz für eine Aufnahme (`festhalten`, `pusten`, `hatschi`, alle über `RideFx`); „Gute Nacht, Sterne“ und das Niesen des Gieß-Wölkchens sind Sätze zum Mitsprechen ohne Aufnahme (ihre Töne kommen über `goodNight` und `ambient`, die keine Aufnahmen kennen).

## Abschluss der Wolkenwelt (Tracking #29)

Alle Lieferungen 0–8 und der Umbau U1–U8 sind gebaut und für das Kind live: Glitzi kommt nach dem Schlafen, das Glitzerfeuer öffnet das Wolkentor, Glitzi fliegt als Begleiter von Bett zu Bett, vier große Wolkenflächen mit Brücken und Trage-Wölkchen, acht Arten zu je vier Tieren, Brückenschalter, Wolkenschafe und Sternchen, Trampolin, Rutsche, Brunnen, Teich, Pusteblumen, Festfahrt, Glitzerblase mit Zahlensteinen, Sonnenregen mit kleinem Regenbogen und die kleinen Szenen.

**Sätze zum Mitsprechen und Einsprechen** (wortgleich in `src/data/games/worlds/wolken/mitwachsen-wolken-saetze.ts`; Aufnahme als `public/games/mitwachsen/stimme/wolken-<id>.m4a`, dann in `VOICES` eintragen):

- `festhalten`, beim ersten Einsteigen in die Glitzerblase: „Halt dich gut fest!“
- `pusten`, wenn Glitzi am Wolkentor Glitzerfeuer pustet: „Der Drache pustet Glitzer – pfffff!“
- `hatschi`, wenn die Riesenwolke im Glitzerfeuer niest: „Hatschi! sagt die Wolke.“
- `niesen` (ohne Aufnahme), wenn das Gieß-Wölkchen nach dem Sonnenregen niest: „Hatschi! Jetzt kommt der Regenbogen.“
- `sterne` (ohne Aufnahme), beim Einschlafen im Wolkenbett: „Gute Nacht, Sterne.“

**Bewusst offen:**

- **Aufnahmen des Vaters:** keine Stimme ist eingesprochen, weder für die Klangsteine der Wolkenwelt (`wolken`, `wolken-offen`, `wolkenbett`) noch für die Sätze oben. Alles spielt ohne sie (Melodie bzw. Töne).
- ~~Papierdrache am Pfahl (Kulisse) und das Rad des Pfaus (#26).~~ Gebaut mit #71 (unten).
- Glitzi unter dem Regenbogendach bei Sonnenregen (siehe Abweichungen von Lieferung 8).
- Ein eigenes Muster `glitzer` (Frage 8): Es bleibt beim Leuchten (`halo`).
- **Nebenbefund für später:** Die Grotte hat keine eigene Wetterreihe; dort gilt im Kern die der Lichtung (`kindOf` ohne Fall für `hoehle`), so fällt in 2D auch in der Grotte Regen, und ihre Tiere gehen dann unter das Dach am Höhlenbett. Nicht Teil von #28, gehört in ein eigenes Issue. Erledigt mit #67: Die Grotte hat jetzt eigenes Wetter, nämlich keins (stille Höhlenluft), ihre Tiere bleiben an ihren Plätzen.

**Für #65 (Fliegen und Schweben glatt statt im 90°-Treppenmuster):**

- **Woher die Treppe kommt:** `flightPath` (`src/lib/games/flight.ts`) baut jeden Flugweg aus Feldern, je genau ein Schritt in x oder y (wie zu Fuß); die Fahr-Engine fährt Feld für Feld (`RideRoute.path`, `ride.pos`). Alle drei Bilder gleiten nur linear von Feld `i` zu `i + 1` (`a + (b − a) · f`), so folgt die Bildposition jeder Stufe. Die Höhe im Bild kommt aus `flightZ` über dem Fortschritt und ist schon glatt.
- **Glitzi im Flug:** `along` in `worlds/wolken/mitwachsen-flight-look.ts` (Position, Höhe), Blickrichtung `heading` (nächstes andere Feld, `dirTo`, also nur vier Richtungen); `flightBodies` setzt den Körper. Nebenher und voraus: `aloft` ebenda (Lage aus `Animal.x/y` von `alongside`/`lead` in `mitwachsen-drache.ts`, das Bild gleitet). Strecken: `flightRoute`/`buddyRoute`/`feastRoute` in `mitwachsen-flight.ts`, Wege durch Tür und Gang in `mitwachsen-flight-way.ts`.
- **Trage-Wölkchen:** `ferryBodies` in `mitwachsen-ferry-look.ts` (Position wie oben, `dir` fest vom Feld zum Ziel, `heading(a, end)`), Strecke `flightPath([home, out])` in `mitwachsen-ferry.ts`.
- **Glitzerblase:** `flying` in `mitwachsen-blase-look.ts` (Position, `dir` je Feldschritt mit `dirTo`, Höhe aus `trackOf`), Strecke `blaseRoute`/`lanePath` in `mitwachsen-blase.ts` (die Ellipse wird über `flightPath` zu Feldern).
- **Grenzen:** Die Regeln brauchen die Felder (Nebel lichten, niemand auf `sky`, Aussteigen nur an Halten, Takte je Runde); glätten lässt sich nur das Bild (etwa ein gleitender Mittelwert über einige Felder oder eine Kurve durch die Wegpunkte), ohne `path`, Tempo `pace` und Flugdauern zu ändern. `dir` ist ein `Dir` mit vier Werten (`src/lib/games/front.ts`); wer schräg schauen will, braucht im Bild einen Winkel statt `dir` (2D zeichnet Modelle nur in vier Richtungen, `drawModel`). Die Tropfen des Sonnenregens meiden die Felder der Blasen-Strecke (`dry` in `mitwachsen-regen-look.ts`); wird die Blase im Bild außerhalb ihrer Felder gezeichnet, `DRY` prüfen.

## Glatt fliegen (Issue #65, 30.11.2026), gebaut

Wunsch des Vaters nach dem Spieltest: Fliegen und Schweben wirkten ruckelig (Treppe aus Feldern, 90°-Drehungen). **Nur das Bild wird glatt**, die Felder der Strecke und alle Regeln bleiben (Nebel, Landung, `exitsAt`, Bett-Regel, Flugdauern, 30-s-Grenze, Grotte 29,7 s). Kein Spielstand geht kaputt, kein `VERSION`-Wechsel, keine Migration.

- **Was das Kind merkt:** Glitzi (jeder Flug samt Gletschertal, Grotte und Festfahrt), die Trage-Wölkchen und die Glitzerblase gleiten auf einer weichen Kurve schräg über den Himmel statt die Treppe entlang. In 3D dreht sich Glitzi stufenlos in Flugrichtung und neigt sich leicht in die Kurve (er „rutscht“ nicht seitlich, der Kurs folgt der Bewegung); die Blase fliegt mitten durch den Regenbogenring, der quer zu ihrem Kurs steht. In 2D wechselt die Blickrichtung nur, wenn die Strecke wirklich abbiegt (kein Hin und Her auf schrägen Stücken). Als Begleiter nebenher oder voraus folgt Glitzis Kurs der gezeichneten Bewegung, sanft nachgeführt.
- **Code:** generisch in `src/lib/games/flight.ts`: `smoothAt` (Mittel über zwei Felder, dann ±`REACH` = 1,5; an den Enden punktgespiegelt fortgesetzt, so liegen Start und Ziel genau auf ihren Feldern), `courses`/`yawAt` (Kurs der glatten Bewegung, höchstens `SWING` = 60° je Feld: Wo eine Strecke umkehrt – Festfahrt, einzelne gerade Flüge aus der Grotte –, wendet er in drei Feldern statt umzuspringen), `bankAt` (Neigung bis `BANK` = 0,35), `faces`/`faceFrom` (2D, Hysterese `HYST` = 20° jenseits der Diagonale). Im Paket `worlds/wolken/mitwachsen-glide.ts` (`glide`, `wayOf`: Weg in Fahrtrichtung, je Weg einmal gerechnet), genutzt von `along`/`aloft` (Glitzi), `ferryBodies`, `flying`/`hoopBody` (Blase). Kern: `RideBody.yaw`/`.bank` (nur 3D, sonst `dir`), `mitwachsen-3d.ts` dreht danach (Reihenfolge YXZ: erst Kurs, dann um die Längsachse neigen).
- **Reduzierte Bewegung und `calm`:** bei reduzierter Bewegung wie bisher in Sprüngen auf den Feldern, ohne Kurs; bei „Kamera bewegen: aus“ glatt, aber ohne Neigung.
- **Bleiben, wie sie sind:** Zug, Schlitten, Raupe, Rodel und Rutsche. Die Rutsche läuft zwar über `flightPath`, ihr Polster liegt aber auf den Feldern des Bergs (Höhe je Feld); glatt neben der Bahn schwebte oder versänke es.
- **Gemessen 3D** (`FLY=1 taskset -c 0,1 node scripts/measure-ride.ts`, neu: Glitzis Flug Grotte → Wolkenbett, Seed 1, Software-WebGL, 2 CPUs): vorher 30,6 / 30,0 Bilder je s, render 0,94 / 0,96 ms; nachher 29,8 / 30,6, render 1,00 / 0,96 ms; im Stand 39 je s; keine Löcher. Keine Verschlechterung.
- **Budget:** Welt-Paket Wolken 85,8 von 87,3 KB (vorher 83,4; 1,7 % Luft, keine Anhebung nach der Regel), Kern 208,5 von 217,6 KB (unverändert), 3D-Ansicht 96,1 von 105,1 KB.
- **Tests:** `src/lib/games/flight.test.ts` „Flugstrecke: glattes Bild“ (Abstand < 1 Feld, Start/Ende genau, ohne Sprünge, Kurs ohne 90°-Sprünge, höchstens `SWING` je Feld auch an Kehren, Neigung, 2D-Hysterese), `worlds/wolken/mitwachsen-glide.test.ts` (alle Strecken der Flieger je Seed samt den längsten Flügen und den Kehren 42, 221), Browser-Test „Spiel: Glitzi fliegt aus der Grotte bis zum Wolkenbett“ prüft jetzt auch: schräg zwischen den Feldern, in 3D Drehung nach `yaw`, nicht nur in 90°-Schritten (2D und 3D).

## Papierdrache und Rad des Pfaus (Issue #71, 30.11.2026), gebaut

Offen seit #26, jetzt für das Kind live. Kein Spielstand geht kaputt, kein `VERSION`-Wechsel, keine Migration, kein neuer gespeicherter Wert.

- **Was das Kind sieht:** Auf der Blütenwolke steht ein Holzpfahl mit Spule; hoch darüber tanzt an seiner Schnur ein Papierdrache in den Pastellbändern, das Schwänzchen mit Schleifen wackelt. Hüpft das Kind auf dem Trampolin, bleibt der Pfau in der Nähe stehen und schaut zur Kamera; hört es auf, schlägt er sein Rad auf: neun Federn im Bogen mit leuchtenden Augen, dazu ein Rascheln und leise sein Akkord C–E–G, drei Sekunden lang. Hüpft es weiter, klappt er es zu und hüpft mit.
- **Code:** `placeKite` (`worlds/wolken/mitwachsen-wolken-fill.ts`, Wunschplatz `WOLKEN.kite`), Deko-Art `kitepole` (Kern: nur der Typ), Bild `kitePole`/`kiteBodies` in `mitwachsen-himmel.ts`; Rad: `fanning`/`FAN` in `mitwachsen-spielorte.ts` (am Sprung in `playBump`), `fanBodies`/`fanAmbient`/`FAN_SCORE` in `mitwachsen-spielorte-look.ts`. `Ruled.animals` kennt jetzt `id` und `aloft` (nur Typ).
- **Lage:** Der Pfahl ist frei wie ein Türmchen (Sperrliste, Streifen an den Wegen, ringsum nichts Festes, kein Regenbogenboden), also nie an Laterne, Schalter, Haufen, Ring oder Schleife; gesetzt vor den Türmchen. Er nimmt der flachen Füllung ein Feld, die Kulisse bleibt im Bereich 7–10,5 je 100 (Test). Fingerabdruck Seed 1 mit Wolkenwelt `b67b72a7` (vorher `73138385`).
- **Abweichungen:**
  - **Keine Brise aus dem Wetter:** Der Drache tanzt in seinem eigenen sanften Takt. `windAt` kennt nur der Kern (Wolkenwelt: Wind 0 im Wetterbild); dafür hätte der Kern dem Paket den Wind reichen müssen (Kern 95,8 %).
  - **Rad am Trampolin, nicht beim Treffen:** Das Treffen (`sing`) ist ein Ereignis des Kerns, das kein Paket sieht. Am Trampolin (Lieblingsort) geht es ganz im Paket: Der Sprung ist eine Regel des Pakets.
  - **Zur Kamera statt zur Figur:** Von der Seite sähe man das Rad in 2D nur als Strich; der Pfau dreht sich nach Süden, das Rad zeigt immer zur Kamera.
  - **Keine Sehenswürdigkeit:** Der Drache ist Kulisse; zum Trampolin führt schon `wolken:trampolin`, dort kündigt das Rad sich mit seinem Ton an.
- **Budget:** erst gekürzt (geteilte Helfer `key` aus `mitwachsen-ride-kit.ts` statt neun Kopien, `bare` einmal statt dreimal, Inselplätze `spotsOn` für Türmchen und Drachen: −0,5 KB), dann nach der Regel (unter 3 % Luft) auf gemessen + 10 %: Welt-Paket Wolken 88,0 von 96,8 KB (vorher 85,8 von 87,3), Kern 208,6 von 217,6 KB, vorab gespeichert ohne Three.js 900,2 von 958 KiB.
- **Tests:** `worlds/wolken/mitwachsen-papierdrache.test.ts`, Lage in `mitwachsen-wolken.test.ts` („Höhe und Himmel“, „Füllung“; alle vier Lagen samt quer versetzter Welten), Browser-Test „Spiel: Trampolin federt, Pfau schlägt sein Rad, die Rutsche trägt die Figur hinab“ (2D und 3D, erweitert statt neu).

## Glitzi setzt sich am Bett sofort hin (Issue #73, 30.11.2026), gebaut

Steht die Figur mit ihm an einem Bett (höchstens `BACK` von Kissen oder Bett, `atBed`), liegt er gleich mit Sattel auf dem Kissen und man kann sofort losfliegen, in allen Welten mit Bett, 2D und 3D. Morgens wacht er mit ihr auf (`rise`), nach der Landung bleibt kein `Animal.landed` mehr (das Feld ist weg, es wurde nie gespeichert), zu Fuß zählt auch das Bett. Schutz gegen Versehen wie bei jedem Fahrzeug: gehaltener Pfeil steigt nie ein, ein Pfeil in den ersten 2 s steigt wieder ab; dazu steigt Antippen in den ersten 3 s nach dem Aussteigen nicht ein (`RideSpec.tapCalm`, er stupst nur an), ein neuer Pfeil sofort. Spezifikation: docs/specs/mitwachsen.md.
