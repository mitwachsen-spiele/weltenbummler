# Pyramide: Messen auf Jonas' Tablet

Anleitung für den Vater (#234 P11). Die Konzeptseite sagt: „Wohlbefinden, Bildrate und Raus-Zeit erst als erledigt melden, wenn sie auf dem Gerät gemessen sind.“ Im Container zeichnet nur Software-WebGL, die Zahlen von dort sagen über das Tablet wenig. Darum misst du auf dem Tablet, und Jonas spielt dabei.

**Wichtig:** Mit den Entwickler-Schaltern in der Adresse speichert das Spiel nichts. Jonas' Welt bleibt, wie sie ist. Danach das Spiel einmal **ohne** Schalter neu öffnen. Seit dem 26.12.2026 ist die Pyramide freigeschaltet (`PYRAMIDE_LIVE` an). Hinein kommt Jonas aber erst mit Stufe 4, die du im Menü für Eltern stellst (Abschnitt 6); mit Stufe 3 bleibt die Tür zu, und die Messung geht ganz ohne seine Welt.

Dauer: etwa 20 Minuten, davon 10 bis 15 Minuten Spielen.

## 1. Vorbereiten

- Tablet laden, Helligkeit wie sonst, alle anderen Apps schließen.
- Wenn möglich am selben Ort und zur selben Tageszeit wie sonst spielen (ruhig, nicht kurz vor dem Schlafen).
- Zettel und Stift für deine Beobachtungen (Abschnitt 4).

## 2. Test-Gang (wie in P0, etwa 2 Minuten)

1. Im Browser des Tablets öffnen: `https://weltenbummler.mitwachsen-spiele.de/?entwickler=pyramide`
2. Im Eltern-Feld des Test-Gangs **„Alle messen“** tippen und etwa 75 Sekunden nichts anfassen. Die Figur läuft selbst durch alle 16 Einstellungen.
3. **„Ergebnis kopieren“** tippen und den Text in einen Kommentar an #234 einfügen (oder per Nachricht schicken).

## 3. Die echte Pyramide (etwa 15 Minuten)

1. Öffnen: `https://weltenbummler.mitwachsen-spiele.de/?entwickler=sand&innen=1&messen=1`
   Jonas wacht in der Bettkammer der Pyramide auf. Unten links steht eine kleine dunkle Leiste mit „Messen (15 s)“ und „Ergebnis kopieren“. In der oberen Zeile steht laufend, wo die Figur ist, welche Ansicht gilt und wie viele Bilder je Sekunde gerade gezeichnet werden.
2. Jonas spielen lassen. Je Stelle einmal **„Messen (15 s)“** tippen, während er läuft und dreht. Seine Tipper zählen für die Verzögerung der Eingabe, also ruhig weiterspielen lassen:
   - in der **Halle** (gleich nach dem Aufwachen),
   - im **Irrgarten** (Treppe hinauf, gern im blauen Flügel und am Geheimgang),
   - in der **Grabkammer** (beim Pharao).
3. **Raus-Knopf:** Mindestens dreimal, von verschiedenen Etagen, den goldenen Raus-Knopf oben rechts tippen (oder Jonas tippen lassen). Jedes Tippen misst die Leiste von selbst: vom Tippen, bis Jonas draußen steht und das warme Abblenden (knapp eine halbe Sekunde) vorbei ist, das Bild also wieder klar ist. So lange wartet Jonas wirklich. Danach durch die Tür wieder hinein.
4. Wenn das Bild ruckelt: Im Menü der Eltern (Zahnrad) **„Feine Wände drinnen: aus“** stellen und an derselben Stelle noch einmal „Messen“ tippen. So sehen wir, ob der Rückfall reicht.
5. Wenn du magst, auch einmal **„Kamera bewegen: aus“** (die Ansicht von oben) und messen.
6. **„Ergebnis kopieren“** tippen und den Text an #234 schicken. Jede Messung steht in einer Zeile mit Ort, Ansicht, Wänden, Bildern je Sekunde, Bildzeit, Eingabe und den Raus-Zeiten. Klappt das Kopieren nicht, zeigt die Leiste den Text an; dann ein Bildschirmfoto schicken.

## 4. Jonas zuschauen

Das kann nur das Tablet zeigen, nicht der Container. Bitte kurz notieren:

- **Wohlbefinden:** Reibt er sich die Augen, wird ihm schwindelig, mag er nach ein paar Minuten nicht mehr? (Die Konzeptseite nennt Übelkeit als größte Sorge der Ansicht über die Schulter.)
- **Drehen:** Versteht er die Pfeile (vor, links und rechts eine Vierteldrehung, zurück umdrehen)?
- **Grusel:** Wie geht er mit den Mumien um, dem Dunkel, dem Pharao? Lacht er, zögert er, will er raus?
- **Raus:** Findet er den goldenen Knopf allein, wenn er hinaus will?
- **Geschichte:** Nimmt er eine Sonnenkugel vom Skarabäus mit, findet er den Spiegel (Glitzi zeigt den Weg), freut ihn der Geheimgang?

## 5. Was wir mit den Zahlen machen

| Messwert | Gut | Was dann |
| --- | --- | --- |
| Bilder je Sekunde über der Schulter | ab etwa 30, gleichmäßig | sonst „Feine Wände drinnen: aus“ als Rückfall, notfalls die Ansicht von oben |
| Bildzeit 95 % | unter etwa 50 ms | sonst ruckelt das Drehen sichtbar |
| Verzögerung der Eingabe | unter etwa 100 ms | sonst wirken die Pfeile träge |
| Raus-Knopf bis draußen (mit Abblenden) | unter 1000 ms (Plan) | sonst ist das ein Fehler, den wir sofort beheben |

Unter etwa 30 Bildern je Sekunde gibt es keine Ich-Sicht (Entscheidung vom 23.12.2026). Freigeschaltet ist die Pyramide seit dem 26.12.2026 (deine Entscheidung vor der Messung); zeigt die Messung etwas, bessern wir nach.

## 6. Stufe 4 für Jonas stellen

1. Im Spiel oben das Zahnrad tippen (Menü für Eltern), zum Abschnitt „Spielstufe für diese Welt“.
2. Das Feld **„ab 4“** tippen. Es öffnet sich die Sperre: den Knopf **„Halten“** 3 Sekunden gedrückt halten, bis der Ring voll ist, dann die kleine Rechenaufgabe lösen und **„Einstellen“** tippen. Die Stufe gilt nur für diese Welt (je Kind).
3. Die Tür wacht nicht sofort auf, sondern beim nächsten Einschlafen in irgendeinem Bett, wenn vor der Pyramide alle sechs Feuerschalen brennen. Am Morgen bringt Glitzi Jonas einmal vor die Tür, und ein kleiner weißer Stern im Eingang zeigt, dass sie wach ist.
4. Zurück auf **„ab 3“** geht mit einem Tippen, ohne Sperre. Die Tür schläft dann sofort wieder; was Jonas drinnen geschafft hat, bleibt.
