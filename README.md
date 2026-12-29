# Klimper

Eine deutschsprachige Schreibmaschine für Geschichten, mit beweglichem Wagen und eigenem Bücherregal.

<img src="public/favicon.svg" width="72" alt="Schreibmaschine">

## Ausprobieren

[Prüfprotokoll für 0.4.0-rc.1](REVIEW.md) · [Bisheriger Stand 0.3.1](https://github.com/uwarring82/klimper/tree/97243af0115e75cbf318becc4262a644060ba7a8)

Die folgenden Links führen zur veröffentlichten Fassung. Zum Testen eines anderen Branches dessen eigene Datei `Klimper.html` herunterladen. Für eine Probe ohne Speichern die Datei `docs/index.html` aus demselben Branch öffnen.

[**Schreibmaschine öffnen**](https://uwarring82.github.io/klimper/) · [Lokale Ausgabe herunterladen](https://github.com/uwarring82/klimper/raw/main/Klimper.html)

| Ausgabe | Was beim Neuladen passiert |
| --- | --- |
| GitHub Pages | Das Blatt und das Regal sind wieder leer. Texte, Einbände und Einstellungen bleiben ausschließlich im Arbeitsspeicher der Seite. |
| `Klimper.html` | Wenn der Browser lokalen Speicher erlaubt, öffnet sich im selben Profil am selben Speicherort die letzte Geschichte. Diese Ausgabe funktioniert auch ohne Netzwerk. |

Die öffentliche Seite kommt ohne Konto aus. Wer eine Geschichte behalten möchte, kann sie vor dem Schließen kopieren oder drucken. Für automatisches Speichern die HTML-Datei herunterladen und im Browser öffnen.

- **Schreiben** – Auf das Papier tippen oder direkt mit der Tastatur beginnen. Ein Klick auf das Gehäuse zeigt die Maschinentasten, der linke Hebel beginnt eine neue Zeile.
- **Glocke** – Einige Zeichen vor dem rechten Rand ertönt ein einzelnes Klingeln. Der Wagen kehrt beim automatischen Umbruch und bei Enter zurück. Der Lautsprecher schaltet den Ton um.
- **Buch binden** – Unter „Bücherregal“ auf „Buch gestalten“ tippen, eine Geschichte auswählen, den Titel eintragen und den Einband entwerfen. Zur Wahl stehen acht Farben, sechs Illustrationen, drei Schriften und drei Rahmen.
- **Lesen** – Ein Buch aufschlagen und mit den Seitentasten oder durch Wischen blättern. „Weiterschreiben“ führt zurück zur selben Geschichte. „Aus dem Regal nehmen“ entfernt nur den Einband.
- **Sichern** – „Meine Texte“ enthält alle aktiven Blätter. Das Archiv ist umkehrbar. Im Menü lassen sich einzelne Texte drucken und in der lokalen Ausgabe auch als UTF-8-Datei herunterladen.

## Wie schlägt Klimper an?

Die Schrift entspricht dem klassischen **Pica-Raster**. Zehn Anschläge füllen einen Zoll, also 2,54 mm pro Buchstabe. Die eingebettete Courier Prime ist auf 12 pt mit 0,6 em Vorschub eingestellt. Zum Lesen und Korrigieren wird mit anderthalbfachem Zeilenabstand geschrieben. Die Bildschirmgröße lässt sich unter „Mehr“ ändern. Auf A4 bleiben es 12 pt bei 100 % Druckmaßstab. Die tatsächliche Größe auf dem Bildschirm hängt von Gerät und Zoom ab.

47 Typenhebel schwingen um feste Drehachsen zu einem gemeinsamen Druckpunkt. Das zweifarbige Band hebt sich, der Buchstabe trifft auf das Papier und der Wagen rückt weiter. Jeder Hebel hat eine geringfügige eigene Justierung. Farbe und Stärke des Abdrucks sowie die Mechanikgeräusche ändern sich mit dem Anschlag. Das Modell ist eine Annäherung an eine mechanische Schreibmaschine.

Unter **Mehr → Anschlag** stehen „Sanft“, „Normal“ und „Kräftig“ zur Wahl. Beim Tippen auf die abgebildeten Tasten fließen die Druckwerte eines geeigneten Stifts oder Touchscreens ein. Klimper prüft die Streuung mehrerer Anschläge für Stift und Finger getrennt. Bei konstanten oder kaum veränderlichen Werten verwendet es die Simulation. Normale Tastaturen und viele Touchscreens liefern keine Kraftinformation. Dann simuliert Klimper kleine Schwankungen um die gewählte Stärke. Die lokale und die kontogebundene Ausgabe merken sich pro Zeichen eine Farbstufe und eine zufällige Variante für kleine Abweichungen. So behalten vorhandene Buchstaben beim Einfügen oder Löschen davor ihre individuellen Abdrücke. Druckmesswerte und Anschlagzeiten werden weder dauerhaft gespeichert noch übertragen.

Die feste Justierung des Typenhebels beeinflusst die Lage stärker als die Streuung einzelner Anschläge. Beide Zeichen auf einer Taste teilen sich die seitliche Justierung. Bei zusammengesetzter Eingabe entscheidet die tatsächliche Änderung am Text, ob ein neuer Buchstabe angeschlagen wird. Die wiederholte Bestätigung desselben Wortes löst keinen weiteren Anschlag aus.

## Wo liegen die Geschichten?

Für die öffentliche Demo ersetzt der Build die gesamte Speicherlogik durch `app/volatile.ts`. Es gibt keinen Zugriff auf Browserspeicher oder die Synchronisierung. Nur `docs/` wird über GitHub Pages veröffentlicht. Beim Seitenabruf erhält GitHub die üblichen Verbindungsdaten. Beide eigenständigen Ausgaben binden Bilder, Schriften und Töne direkt ein. Ihre Content Security Policy unterbindet ausgehende Datenverbindungen und Formularübermittlungen.

Die heruntergeladene Datei `Klimper.html` speichert lokal im Browser. Das Repository erhält keine Geschichten, Einbände oder Namen aus der App. Die Datei enthält ausschließlich das Programm. Browserprofile, andere Geräte und andere Installationsorte haben jeweils ihren eigenen Speicher.

Der Browser kann den lokalen Speicher löschen oder für lokale Dateien einschränken. Bei einem Speicherfehler bietet Klimper den Download an. Wichtige Geschichten zusätzlich als Textdatei sichern. Beim Aktualisieren die HTML-Datei am selben Ort und unter demselben Namen ersetzen. Der Textdownload enthält den Text, ohne Einband.

**iPhone und iPad** können eine geladene HTML-Datei als Vorschau öffnen. Ob dort JavaScript und lokale Speicherung funktionieren, wurde auf diesen Geräten noch nicht geprüft. Das Verhalten von [`localStorage` unter `file:`](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage#description) ist nicht einheitlich festgelegt. Vor einer längeren Geschichte einen Probesatz schreiben, schließen und am selben Ort erneut öffnen. Die öffentliche HTTPS-Demo hat grundsätzlich keine Speicherfunktion.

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
| `app/Typebar.tsx` | Projektion der Hebelbewegung und Farbbandführung |
| `app/impression.ts` und `app/ribbon.ts` | Farbstufen, Versatz und Darstellung auf Papier und im Druck |
| `app/carriage.ts` und `app/mechanics.ts` | Gemessene Zeilenumbrüche, Wagenweg und Randwarnung |
| `app/Books.tsx` und `app/Motif.tsx` | Regal, Umschlaggestaltung und Seitenansicht |
| `app/shelf.ts` | Lokales Speichern, Konfliktkopien und optionale Synchronisierung |
| `public/klang.js` | Synthetische Tastengeräusche, Wagenrücklauf und Glocke |
| `server/` | Referenz für eine getrennte, authentifizierte Serverfassung |

### Mechanik und Zugänglichkeit

Auf großen Bildschirmen wandert der Wagen um eine Zeichenbreite pro Anschlag. Bei wenig Platz wird der Weg verkürzt, damit das gesamte Blatt lesbar bleibt. Die Glocke reagiert auf die tatsächliche Zeilenbreite. Auf kurzen Zeilen liegt der Warnpunkt dichter am Rand. Die App fügt für automatische Umbrüche keine zusätzlichen Zeilenumbrüche in den Text ein. Das vergrößerte Blatt, die Systemtastatur und die Bewegungseinstellung des Betriebssystems erlauben ruhiges Schreiben.

### Serverseitige Variante

Die optionale Referenz in `server/` zeigt die getrennte, kontogebundene Ablage mit Revisionsprüfung. Sie ist vom lokalen Build und dessen Typprüfung ausgenommen. Sie setzt einen vertrauenswürdigen Dienst für die Anmeldung, die serverseitige Nutzeridentität, eine D1-Datenbank sowie Vinext, Drizzle und Zod voraus. Die Identitätsheader dürfen nur von einer vorgeschalteten, vertrauenswürdigen Anmeldeschicht gesetzt werden. Ein direkt erreichbarer Server darf keine vom Browser gelieferten Identitätsheader übernehmen. Die drei SQL-Dateien sind nacheinander anzuwenden. Der optionale Textwert `ink` nimmt auch die neue Abfolge aus Farbstufen und Varianten auf. Vor einem Update der angemeldeten Ausgabe zuerst die API-Validierung aktualisieren. Bei HTTP 401 oder 403 pausiert der Abgleich. Nach Neuladen und Anmeldung mit demselben Konto können noch ausstehende Änderungen übertragen werden. Es sind weder Zugangsdaten noch eine produktive Datenbank enthalten.

## Lizenz

Der eigene Quellcode steht unter der [MIT-Lizenz](LICENSE). Die Lizenz bezieht sich auf das Programm. Die Rechte an den geschriebenen Geschichten bleiben bei ihren Verfasserinnen und Verfassern. Für mitgelieferte Komponenten gelten deren eigene Lizenzen.

Die Bilder `public/maschine.webp` und `public/tisch.webp` wurden für Klimper mit einem Bildgenerator erstellt. Für die beiden Bilddateien wird hier keine gesonderte Lizenz erteilt. Die öffentliche Serverreferenz enthält eigene, auf die benötigten Funktionen beschränkte Adapter für die Identität und die Datenbank. Für Plattformdienste und externe Vorlagen gilt keine Lizenzzusage dieses Repositories.

## Quellen

- [Ames, Royal Portables, S. 42](https://site.xavier.edu/polt/typewriters/AmesVol2-RoyalPortables.pdf#page=20) zur synchronen Führung des Farbbands und [S. 48](https://site.xavier.edu/polt/typewriters/AmesVol2-RoyalPortables.pdf#page=26) zur Mechanik der Typenhebel. Die Abmessungen von Klimper sind an die Abbildung angepasst.
- [IBM Wheelwriter 3, Bedienungsanleitung](https://publications.lexmark.com/publications/pdfs/2007/typewriters/Wheelwriter-3-Sys-2000.pdf) zu Pica, Elite und Zeilenvorschub.
- [PointerEvent.pressure](https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent/pressure) und [KeyboardEvent](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent) zu den verfügbaren Eingabedaten.


Courier Prime einschließlich Latin Extended stammt aus [Fontsource 6.0.0](https://www.npmjs.com/package/@fontsource/courier-prime/v/6.0.0) und steht unter der [SIL Open Font License](public/fonts/courier-prime.LICENSE.txt). Die Buchmotive sind eigenständige SVG-Illustrationen. Die Schriftlizenzen stehen unter `public/fonts/`. Die Lizenzhinweise für React und Lucide sind in der HTML-Datei enthalten.
