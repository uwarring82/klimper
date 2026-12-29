# Klimper

Eine deutschsprachige Schreibmaschine für Geschichten, mit beweglichem Wagen und eigenem Bücherregal.

<img src="public/favicon.svg" width="72" alt="Schreibmaschine">

## Ausprobieren

[**Schreibmaschine öffnen**](https://uwarring82.github.io/klimper/) · [Lokale Ausgabe herunterladen](https://github.com/uwarring82/klimper/raw/main/Klimper.html)

**Klimper 0.6.0** · Auf Handy und Computer passen in der Schreibmaschine 66 Anschläge in eine Zeile. Mit jedem Zeilenvorschub wächst die beschriebene Vorderseite des A4-Blatts vor der Walze und die sichtbare Rückseite dahinter wird kürzer. Die Tinte bleibt beim Zurückfahren auf dem Papier. Diktierte Wörter erscheinen Anschlag für Anschlag.

| Ausgabe | Was beim Neuladen passiert |
| --- | --- |
| GitHub Pages | Das Blatt und das Regal sind wieder leer. Texte, Einbände und Einstellungen bleiben ausschließlich im Arbeitsspeicher der Seite. |
| `Klimper.html` | Wenn der Browser lokalen Speicher erlaubt, öffnet sich im selben Profil am selben Speicherort die letzte Geschichte. Diese Ausgabe funktioniert auch ohne Netzwerk. |

Die öffentliche Seite kommt ohne Konto aus. Wer eine Geschichte behalten möchte, wählt vor dem Schließen **Datei sichern** (auf dem Handy das Downloadsymbol). Für automatisches Speichern die HTML-Datei herunterladen und im Browser öffnen.

- **Schreiben** – Auf das Papier tippen oder direkt mit der Tastatur beginnen. Ein Klick auf das Gehäuse zeigt die Maschinentasten, der linke Hebel beginnt eine neue Zeile. Den Hebel anklicken, antippen oder nach rechts ziehen. Fährt der Griff aus dem sichtbaren Bereich, bleibt links eine kleine Rücklauftaste erreichbar.
- **Korrigieren** – Rücktaste und Entf bewegen den Wagen um eine Stelle zurück oder vor. Auch die Pfeiltasten oder ein Tipp aufs Blatt bringen dich an eine frühere Stelle. Ein Minus druckt über den Buchstaben. Ein ganzes Wort markieren und einmal Minus tippen streicht alle Buchstaben des Wortes durch. Ein anderer Buchstabe druckt als zusätzlicher Abdruck darüber. Die Leertaste lässt vorhandene Tinte stehen.
- **Diktieren** – Auf das Papier tippen und in der Systemtastatur die Diktierfunktion starten. Klimper verarbeitet den bestätigten Text. Jedes Zeichen löst einen einzelnen Anschlag aus. Der Lautsprecher schaltet den Ton um. Längere Eingaben und eingefügten Text kann man mit „Sofort fertig“ zu Ende schreiben lassen. Die Spracherkennung übernimmt das Betriebssystem. Klimper selbst fordert keinen Mikrofonzugriff an.
- **Glocke** – Sieben Stellen vor dem rechten Rand ertönt ein einzelnes Klingeln. Der Wagen kehrt beim automatischen Umbruch und bei Enter zurück.
- **Buch binden** – Unter „Bücherregal“ auf „Buch gestalten“ tippen, eine Geschichte auswählen, den Titel eintragen und den Einband entwerfen. Zur Wahl stehen acht Farben, sechs Illustrationen, drei Schriften und drei Rahmen.
- **Lesen** – Ein Buch aufschlagen und mit den Seitentasten oder durch Wischen blättern. „Weiterschreiben“ führt zurück zur selben Geschichte. „Aus dem Regal nehmen“ entfernt nur den Einband.
- **Sichern** – „Meine Texte“ enthält alle aktiven Blätter. Das Archiv ist umkehrbar. Unter „Mehr“ stehen in allen Ausgaben auch beide Dateiformate und der Druck zur Wahl.

## Zwei Fassungen aus demselben Blatt

- **Textdatei (.txt)** – UTF-8 mit den geschriebenen Absätzen. Die Lesefassung lässt durchgestrichene Zeichen weg und übernimmt bei übereinander getippten Buchstaben den letzten. Gewöhnliche Bindestriche bleiben erhalten. Diese Lesefassung erscheint auch im aufgeschlagenen Buch.
- **Schreibmaschinenblatt (.pdf)** – Dasselbe A4-Raster wie in der Schreibmaschine mit 66 Spalten und bis zu 39 Zeilen je Seite. Das Papier zeigt die einzelnen Abdrücke und alle Überdrucke. Die Buchstaben werden aus der eingebetteten Schrift mit 600 dpi gerendert. Das Schriftbild ist dadurch unabhängig von den Schriften auf dem Zielgerät. Für durchsuchbaren Text dient die TXT-Datei.

Beide Dateien entstehen direkt auf dem Gerät. Auf GitHub Pages bleibt das Blatt nur bis zum Schließen oder Neuladen im Tab. Downloads löst ausschließlich die schreibende Person aus.

## Welche Maschine ist das Vorbild?

Klimper orientiert sich am Papiereinzug und am metrischen Pica-Schreibschritt der **Paillard Hermes 3000/58**. Das Werkstatthandbuch nennt unter anderem 2,50 mm pro Anschlag und 4,24 mm für einen einfachen DIN-Zeilenschritt. Die Zahl der Stellen hängt von den eingestellten Rändern ab.

Für Klimper wählen wir auf DIN A4 (210 × 297 mm) links und rechts je 22,5 mm Rand. Damit bleiben 165 mm für **66 Anschläge einschließlich Leerzeichen**. Bei anderthalbfachem Vorschub (6,36 mm) und mindestens 22 mm Rand oben und unten passen **39 Zeilen** aufs Blatt. Wagenrücklauf am Zeilenende und Blattwechsel erfolgen in Klimper automatisch. Die eingebettete Courier Prime mit 12 pt im PDF nähert das historische Schriftbild an. Die Vergrößerung unter „Mehr“ ändert nur die Bildschirmansicht.

Für die Darstellung läuft das Blatt im Modell in einem Halbkreis um eine Walze mit angenommenen 31,5 mm Durchmesser. Sobald die hintere Blattkante die Walze erreicht, verschwindet sie im Einzug. Beim Zurückdrehen erscheint sie wieder.

## Wie schlägt Klimper an?

47 Typenhebel schwingen um feste Drehachsen zu einem gemeinsamen Druckpunkt. Das zweifarbige Band hebt sich, der Buchstabe trifft auf das Papier und der Wagen rückt weiter. Jeder Hebel hat eine geringfügige eigene Justierung. Farbe und Stärke des Abdrucks sowie die Mechanikgeräusche ändern sich mit dem Anschlag. Das Modell ist eine Annäherung an eine mechanische Schreibmaschine.

Unter **Mehr → Anschlag** stehen „Sanft“, „Normal“ und „Kräftig“ zur Wahl. Beim Tippen auf die abgebildeten Tasten fließen die Druckwerte eines geeigneten Stifts oder Touchscreens ein. Klimper prüft die Streuung mehrerer Anschläge für Stift und Finger getrennt. Bei konstanten oder kaum veränderlichen Werten verwendet es die Simulation. Normale Tastaturen und viele Touchscreens liefern keine Kraftinformation. Dann simuliert Klimper kleine Schwankungen um die gewählte Stärke. Die lokale und die kontogebundene Ausgabe merken sich pro Zeichen eine Farbstufe und eine zufällige Variante für kleine Abweichungen. Beim Übertippen bleibt der erste Abdruck erhalten. Die zusätzlichen Anschläge werden mit ihrer Schreibposition vermerkt. Druckmesswerte und Anschlagzeiten werden weder dauerhaft gespeichert noch übertragen.

Die feste Justierung des Typenhebels beeinflusst die Lage stärker als die Streuung einzelner Anschläge. Beide Zeichen auf einer Taste teilen sich die seitliche Justierung. Die Maschine wartet beim Zusammensetzen von Text auf die Bestätigung der Systemtastatur. Vorschläge treffen noch nicht auf das Papier.

## Wo liegen die Geschichten?

Für die öffentliche Demo ersetzt der Build die gesamte Speicherlogik durch `app/volatile.ts`. Es gibt keinen Zugriff auf Browserspeicher oder die Synchronisierung. Nur `docs/` wird über GitHub Pages veröffentlicht. Beim Seitenabruf erhält GitHub die üblichen Verbindungsdaten. Beide eigenständigen Ausgaben binden Bilder, Schriften und Töne direkt ein. Ihre Content Security Policy unterbindet ausgehende Datenverbindungen und Formularübermittlungen.

Die heruntergeladene Datei `Klimper.html` speichert lokal im Browser. Das Repository erhält keine Geschichten, Einbände oder Namen aus der App. Die Datei enthält ausschließlich das Programm. Browserprofile, andere Geräte und andere Installationsorte haben jeweils ihren eigenen Speicher.

Der Browser kann den lokalen Speicher löschen oder für lokale Dateien einschränken. Bei einem Speicherfehler bietet Klimper den Download an. Wichtige Geschichten zusätzlich als Textdatei sichern. Beim Aktualisieren die HTML-Datei am selben Ort und unter demselben Namen ersetzen. Der Textdownload enthält den Text, ohne Einband.

**iPhone und iPad** können eine geladene HTML-Datei als Vorschau öffnen. Ob dort JavaScript und lokale Speicherung funktionieren, wurde auf diesen Geräten noch nicht geprüft. Das Verhalten von [`localStorage` unter `file:`](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage#description) ist nicht einheitlich festgelegt. Vor einer längeren Geschichte einen Probesatz schreiben, schließen und am selben Ort erneut öffnen. Die öffentliche HTTPS-Demo speichert nur auf ausdrücklichen Wunsch als TXT oder PDF. Die Browserprobe simuliert die Übergabe eines Diktats. Das Zusammenspiel mit der echten iOS-Diktierfunktion und die Audiowiedergabe auf dem Gerät sind noch zu prüfen.

## Entwickeln

Mit Node.js 24 und npm im Projektordner ausführen.

```sh
npm ci
npm run check
npm test
npm run build
```

Der letzte Befehl erzeugt `Klimper.html` und die öffentliche Demo unter `docs/index.html`. GitHub Pages verwendet den Ordner `/docs` im Branch `main`. Beide erzeugten Dateien bei einer Änderung aktualisieren. Die Tests prüfen unter anderem den Wagenweg, den Glockenanschlag, den Vorschub, das Speichern bei Verbindungsabbrüchen und konkurrierende Änderungen an Einbänden.

| Bestandteil | Aufgabe |
| --- | --- |
| `app/Desk.tsx` und `app/Machine.tsx` | Schreiben mit physischer Tastatur oder Bildschirmtasten |
| `app/writer.ts` und `app/typing.ts` | Eingabeereignisse, Diktat und zeitliche Folge der Anschläge |
| `app/overstrike.ts` | Rückschritt, Mehrfachanschläge und Lesefassung |
| `app/pageExport.ts` und `app/pdf.ts` | PDF-Ausgabe mit gerenderten Schriftzeichen |
| `app/Typebar.tsx` | Projektion der Hebelbewegung und Farbbandführung |
| `app/impression.ts` und `app/ribbon.ts` | Farbstufen, Versatz und Darstellung auf Papier und im Druck |
| `app/carriage.ts` und `app/mechanics.ts` | Gemessene Zeilenumbrüche, Wagenweg und Randwarnung |
| `app/paper.ts` | Gemeinsames A4-Raster für Schreibmaschine und PDF, Blattposition vor und hinter der Walze |
| `app/Books.tsx` und `app/Motif.tsx` | Regal, Umschlaggestaltung und Seitenansicht |
| `app/shelf.ts` | Lokales Speichern, Konfliktkopien und optionale Synchronisierung |
| `public/klang.js` | Synthetische Tastengeräusche, Wagenrücklauf und Glocke |
| `server/` | Referenz für eine getrennte, authentifizierte Serverfassung |

### Mechanik und Zugänglichkeit

Der Wagen wandert auf allen Bildschirmgrößen um eine Zeichenbreite pro Anschlag. Bei wenig Platz kann ein Teil des Blattes aus dem Sichtfeld fahren. „Blatt vergrößern“ zeigt den Text zum Lesen und Positionieren ohne seitlichen Wagenweg. Die App fügt für automatische Umbrüche keine zusätzlichen Zeilenumbrüche in den Text ein. Das vergrößerte Blatt, die Systemtastatur und die Bewegungseinstellung des Betriebssystems erlauben ruhiges Schreiben.

### Serverseitige Variante

Die optionale Referenz in `server/` zeigt die getrennte, kontogebundene Ablage mit Revisionsprüfung. Sie ist vom lokalen Build und dessen Typprüfung ausgenommen. Sie setzt einen vertrauenswürdigen Dienst für die Anmeldung, die serverseitige Nutzeridentität, eine D1-Datenbank sowie Vinext, Drizzle und Zod voraus. Die Identitätsheader dürfen nur von einer vorgeschalteten, vertrauenswürdigen Anmeldeschicht gesetzt werden. Ein direkt erreichbarer Server darf keine vom Browser gelieferten Identitätsheader übernehmen. Die drei SQL-Dateien sind nacheinander anzuwenden. Der optionale Textwert `ink` nimmt Farbstufen, Varianten und ab 0.5.0 bei Bedarf eine weitere, durch Doppelpunkt abgetrennte JSON-Liste von Überdrucken auf. Ein Eintrag besteht aus der UTF-16-Position und den zusätzlich dort angeschlagenen Zeichen. Ältere Spuren bleiben lesbar. Vor dem Wechsel offene Fenster mit älteren Versionen schließen, da sie die Überdrucke nicht erhalten. Vor einem Update der angemeldeten Ausgabe zuerst die API-Validierung aktualisieren. Bei HTTP 401 oder 403 pausiert der Abgleich. Nach Neuladen und Anmeldung mit demselben Konto können noch ausstehende Änderungen übertragen werden. Es sind weder Zugangsdaten noch eine produktive Datenbank enthalten.

Für die Browserprobe den Projektordner lokal mit `python3 -m http.server 8080 --bind 127.0.0.1` bereitstellen. Unter `/tests/browser.html` läuft die Probe bei 390 Pixel Breite, mit `?wide` bei 1180 Pixel. Sie misst beim Kontakt die Lage der Schriftzeichen, prüft die Klangereignisse, den Hebel, das Übertippen, beide Dateiausgaben, den Blattwechsel bis zum dritten Blatt und die Rückkehr zur ersten Seite. Das [Prüfprotokoll für 0.4.0](REVIEW.md) dokumentiert einen früheren Stand.

## Lizenz

Der eigene Quellcode steht unter der [MIT-Lizenz](LICENSE). Die Lizenz bezieht sich auf das Programm. Die Rechte an den geschriebenen Geschichten bleiben bei ihren Verfasserinnen und Verfassern. Für mitgelieferte Komponenten gelten deren eigene Lizenzen.

Die Bilder `public/maschine.webp` und `public/tisch.webp` wurden für Klimper mit einem Bildgenerator erstellt. Für die beiden Bilddateien wird hier keine gesonderte Lizenz erteilt. Die öffentliche Serverreferenz enthält eigene, auf die benötigten Funktionen beschränkte Adapter für die Identität und die Datenbank. Für Plattformdienste und externe Vorlagen gilt keine Lizenzzusage dieses Repositories.

## Quellen

- [Hermes 3000/58, Werkstatthandbuch, S. 2](https://machineaecrire.ch/wp-content/uploads/2021/11/reglages_3000_58.pdf#page=2) zu Schreibschritt und Zeilenabstand, [deutsche Gebrauchsanweisung](https://sommeregger.name/typewriters/files/Hermes3000Media_manual_deutsch.pdf#page=3) zu Papiereinzug, Rücktaste und Zeilenschalthebel. Die [englische Gebrauchsanweisung](https://site.xavier.edu/polt/typewriters/Hermes3000.pdf#page=13) beschreibt die Glocke und die Randsperre. Der angenommene Walzendurchmesser stammt aus dem [Typewriter Atlas](https://typewriteratlas.com/machines/hermes-3000).
- [Ames, Royal Portables, S. 42](https://site.xavier.edu/polt/typewriters/AmesVol2-RoyalPortables.pdf#page=20) zur synchronen Führung des Farbbands und [S. 48](https://site.xavier.edu/polt/typewriters/AmesVol2-RoyalPortables.pdf#page=26) zur Mechanik der Typenhebel. Die Abmessungen von Klimper sind an die Abbildung angepasst.
- [IBM Wheelwriter 3, Bedienungsanleitung](https://publications.lexmark.com/publications/pdfs/2007/typewriters/Wheelwriter-3-Sys-2000.pdf) zu Pica, Elite und Zeilenvorschub.
- [PointerEvent.pressure](https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent/pressure) und [KeyboardEvent](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent) zu den verfügbaren Eingabedaten.


Courier Prime einschließlich Latin Extended stammt aus [Fontsource 6.0.0](https://www.npmjs.com/package/@fontsource/courier-prime/v/6.0.0) und steht unter der [SIL Open Font License](public/fonts/courier-prime.LICENSE.txt). Die Buchmotive sind eigenständige SVG-Illustrationen. Die Schriftlizenzen stehen unter `public/fonts/`. Die Lizenzhinweise für React und Lucide sind in der HTML-Datei enthalten.
