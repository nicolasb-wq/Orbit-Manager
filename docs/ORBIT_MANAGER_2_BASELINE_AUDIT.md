# Orbit Manager 2.0 – Technische Bestandsaufnahme (Baseline)

**Geprüfter Referenzstand:** `main` bei Commit `70e1e3b9671d2c735404c2cbe318bc61f46870c3`  
**Arbeitsbranch:** `feature/orbit-manager-2.0-foundation`  
**Prüfdatum:** 04.12.2026

## 1. Repository-Bestand

Der Root enthält aktuell sechs Dateien:

- `index.html`
- `styles.css`
- `app.js`
- `data.js`
- `physics.js`
- `launch.js`

Es ist derzeit keine `package.json`, kein Vite-/TypeScript-Setup und keine Testkonfiguration im Root vorhanden. Die Anwendung ist damit aktuell eine direkt im Browser geladene HTML/CSS/JavaScript-Anwendung.

## 2. Bestehende Spielsysteme – bestätigte Ausgangsbasis

### Oberfläche und Szenen
- Die Oberfläche ist ein DOM-basiertes Dashboard mit Navigationsbereichen.
- Es gibt eine Basis-/Managementansicht, Auftragsbereich, VAB/Konstruktionsbereich und Start-/Flugbereich.
- Der VAB und die Flugansicht verwenden bereits getrennte Canvas-Elemente (`vabCanvas`, `flightCanvas`).
- Die neue Basisansicht kann daher zunächst parallel zum bestehenden Dashboard entstehen.

### Spielzustand und Speichern
- `defaultGame()` initialisiert einen Spielzustand mit `version: 1`.
- Gespeichert wird ein JSON-Snapshot in `localStorage`.
- Flüchtige `prep`-/`launch`-Daten werden beim regulären Speichern ausgeschlossen.
- Laden führt einen Merge mit dem Default-Spielzustand durch und korrigiert teilweise alte/fehlende Designfelder.
- Export und Import als JSON existieren bereits.
- Das genaue Symbol `SAVE_KEY` muss vor der Implementierung der Migration lokalisiert werden; es ist in den geprüften Ausschnitten referenziert, aber noch nicht abschließend zugeordnet.

### Konstruktion und Bauteildaten
- `data.js` enthält den Bauteilkatalog (im Quellkommentar als 63 Bauteile bezeichnet) und weitere Spieldaten.
- Ein Design besteht derzeit aus Stufen mit jeweils einer Teileliste.
- Baupläne können gespeichert, importiert und exportiert werden.
- Die Oberfläche besitzt bereits ein VAB-Canvas, Stufenleiste, Bauteilkatalog, Kennzahlen und Prüfhinweise.
- Das bestehende Stufen-/Listenmodell ist ein wertvoller Datenbestand, aber kein Ersatz für das geplante freie 2D-Verbindungssystem.

### Physik
- `physics.js` berechnet unter anderem Stufenmassen, effektiven spezifischen Impuls, Delta-v nach Ziolkowski, TWR und Brennzeiten.
- Es gibt Validierungsregeln für Start-TWR, Masse und Missions-Delta-v.
- Bauteildaten nutzen laut Quellkommentar Masse in Tonnen, Schub in kN, Isp in Sekunden und Abmessungen in Metern.
- Vor einer Migration müssen Einheiten und Umrechnungen explizit geprüft werden; intern wird für die neue Simulation SI empfohlen.

### Flug
- `launch.js` enthält eine eigenständige `LaunchSim`-Klasse.
- Die Animation wird über `requestAnimationFrame` aktualisiert.
- Es existieren HUD, Schubsteuerung, Stufentrennung, Flugphasen, Orbitziel und Landungs-/Missionsauswertung.
- Das ist eine brauchbare Legacy-Fluggrundlage. Vor Übernahme müssen Zeitschritt, Einheiten, numerische Stabilität und Kopplung an die Darstellung getestet werden.

### Personal
- Astronauten sind bereits einzelne Datensätze im Spielzustand.
- Bodeningenieure werden derzeit als Zahl (`GAME.engineers`) geführt.
- Ingenieure beeinflussen Bauzeit und laufende Kosten; individuelle Profile und Aufgabenverteilung sind noch nicht vorhanden.

## 3. Konsequenzen für Orbit Manager 2.0

1. **Kein Big-Bang-Rewrite:** Bestehendes Spiel bleibt als Legacy-Referenz lauffähig.
2. **Physik zuerst absichern:** Bestehende Kennzahlen und Referenzfahrzeuge werden durch Tests fixiert, bevor der Editor sie nutzt.
3. **Fahrzeugmodell erweitern:** Die bisherigen Stufen-/Teilelisten werden in ein versioniertes Blueprint-Modell mit Part-Instanzen und expliziten Verbindungen überführt.
4. **Canvas schrittweise ersetzen/ergänzen:** Phaser-Szenen werden parallel aufgebaut; DOM bleibt für Verwaltungsoberflächen.
5. **Save-Migration separat:** Legacy-JSON wird erkannt, validiert, gesichert und in ein neues versioniertes Schema migriert.
6. **Personalmodell erweitern:** Bestehende Astronautendaten werden migriert; Bodeningenieur-Zähler wird nicht unkontrolliert in erfundene Einzelpersonen umgewandelt. Für neue Spielstände wird ein neues Mitarbeiterprofilmodell verwendet.

## 4. Noch vor der ersten Laufzeitmigration zu klären

- Fundstelle und exakter Wert von `SAVE_KEY`.
- Exakte Einbindung/Reihenfolge der Skripte in `index.html`.
- Vollständige Form der Bauteilobjekte und Designinstanzen.
- Tatsächliche Einheiten aller Formeln und Grenzwerte in `physics.js` und `launch.js`.
- Referenzspielstand und Referenzbauplan für Migrationstests.
- Verhalten der Anwendung bei beschädigtem oder unbekanntem Save-Schema.

## 5. Nächster konkreter Umsetzungsschritt

Die nächste Codeänderung soll ausschließlich die Toolchain und einen minimalen, parallel startbaren TypeScript-/Phaser-Einstieg ergänzen. Sie darf den bisherigen Startpfad und Spielstand nicht verändern. Danach werden Tests für die Legacy-Physik ergänzt, bevor der neue Editor gebaut wird.
