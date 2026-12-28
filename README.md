# Klimper

Eine deutschsprachige Schreibmaschine für Geschichten, mit beweglichem Wagen und eigenem Bücherregal.

<img src="public/favicon.svg" width="72" alt="Schreibmaschine">

## Ausprobieren

[**Klimper.html**](Klimper.html) herunterladen und in einem aktuellen Browser öffnen. Auf dem Computer kann die Datei direkt aus dem Dateimanager gestartet werden. Alle Schriften, Bilder und Geräusche sind enthalten. Die lokale Ausgabe funktioniert ohne Konto und ohne Netzwerk.

- **Schreiben** – Auf das Papier tippen oder direkt mit der Tastatur beginnen. Ein Klick auf das Gehäuse zeigt die Maschinentasten, der linke Hebel beginnt eine neue Zeile.
- **Glocke** – Einige Zeichen vor dem rechten Rand ertönt ein einzelnes Klingeln. Der Wagen kehrt beim automatischen Umbruch und bei Enter zurück. Der Lautsprecher schaltet den Ton um.
- **Buch binden** – Unter „Bücherregal“ auf „Buch gestalten“ tippen, eine Geschichte auswählen, den Titel eintragen und den Einband entwerfen. Zur Wahl stehen acht Farben, sechs Illustrationen, drei Schriften und drei Rahmen.
- **Lesen** – Ein Buch aufschlagen und mit den Seitentasten oder durch Wischen blättern. „Weiterschreiben“ führt zurück zur selben Geschichte. „Aus dem Regal nehmen“ entfernt nur den Einband.
- **Sichern** – „Meine Texte“ enthält alle aktiven Blätter. Das Archiv ist umkehrbar. Im Menü lassen sich einzelne Texte drucken und als UTF-8-Datei herunterladen.

## Wo liegen die Geschichten?

Die hier enthaltene HTML-Ausgabe speichert lokal im Browser. Sie enthält eine Netzwerksperre für ausgehende Datenverbindungen. Das Repository erhält keine Geschichten, Einbände oder Namen aus der App. Die Datei enthält ausschließlich das Programm. Browserprofile, andere Geräte und andere Installationsorte haben jeweils ihren eigenen Speicher.

Der Browser kann den lokalen Speicher löschen oder für lokale Dateien einschränken. Bei einem Speicherfehler bietet Klimper den Download an. Wichtige Geschichten zusätzlich als Textdatei sichern. Beim Aktualisieren die HTML-Datei am selben Ort und unter demselben Namen ersetzen. Der Textdownload enthält den Text, ohne Einband.

## Entwickeln

Mit Node.js 24 und npm im Projektordner ausführen.

```sh
npm ci
npm run check
npm test
npm run build
```

Der letzte Befehl erzeugt die eigenständige Datei `Klimper.html`. Die Tests prüfen unter anderem den Wagenweg, den Glockenanschlag, den Vorschub, das Speichern bei Verbindungsabbrüchen und konkurrierende Änderungen an Einbänden.

| Bestandteil | Aufgabe |
| --- | --- |
| `app/Desk.tsx` und `app/Machine.tsx` | Schreiben mit physischer Tastatur oder Bildschirmtasten |
| `app/carriage.ts` und `app/mechanics.ts` | Gemessene Zeilenumbrüche, Wagenweg und Randwarnung |
| `app/Books.tsx` und `app/Motif.tsx` | Regal, Umschlaggestaltung und Seitenansicht |
| `app/shelf.ts` | Lokales Speichern, Konfliktkopien und optionale Synchronisierung |
| `public/klang.js` | Synthetische Tastengeräusche, Wagenrücklauf und Glocke |
| `server/` | Referenz für eine getrennte, authentifizierte Serverfassung |

### Mechanik und Zugänglichkeit

Auf großen Bildschirmen wandert der Wagen um eine Zeichenbreite pro Anschlag. Bei wenig Platz wird der Weg verkürzt, damit das gesamte Blatt lesbar bleibt. Die Glocke reagiert auf die tatsächliche Zeilenbreite. Auf kurzen Zeilen liegt der Warnpunkt dichter am Rand. Die App fügt für automatische Umbrüche keine zusätzlichen Zeilenumbrüche in den Text ein. Das vergrößerte Blatt, die Systemtastatur und die Bewegungseinstellung des Betriebssystems erlauben ruhiges Schreiben.

### Serverseitige Variante

Die öffentliche Ausgabe verwendet ausschließlich die lokale Speicherung. Die optionale Referenz in `server/` zeigt die getrennte, kontogebundene Ablage mit Revisionsprüfung. Sie ist vom lokalen Build und dessen Typprüfung ausgenommen. Sie setzt einen vertrauenswürdigen Dienst für die Anmeldung, die serverseitige Nutzeridentität, eine D1-Datenbank sowie Vinext, Drizzle und Zod voraus. Die Identitätsheader dürfen nur von einer vorgeschalteten, vertrauenswürdigen Anmeldeschicht gesetzt werden. Ein direkt erreichbarer Server darf keine vom Browser gelieferten Identitätsheader übernehmen. Die beiden SQL-Dateien sind nacheinander anzuwenden. Es sind weder Zugangsdaten noch eine produktive Datenbank enthalten.

### Quellen

Die beiden Bilder der Maschine und des Schreibtischs wurden für Klimper mit einem Bildgenerator erstellt. Die Buchmotive sind eigenständige SVG-Illustrationen. Die Schriftlizenzen stehen unter `public/fonts/`. Die Lizenzhinweise für React und Lucide sind in der HTML-Datei enthalten.
