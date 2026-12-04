# Orbit Manager 2.0 – lokal starten

## Voraussetzungen
- Node.js 22 oder neuer
- npm
- Git

## Start
1. Repository klonen und in den Entwicklungsbranch wechseln:
   ```bash
   git clone https://github.com/nicolasb-wq/Orbit-Manager.git
   cd Orbit-Manager
   git switch feature/orbit-manager-2.0-foundation
   ```
2. Abhängigkeiten installieren:
   ```bash
   npm install
   ```
3. Entwicklungsserver starten:
   ```bash
   npm run dev
   ```
4. Die von Vite angezeigte lokale Adresse öffnen und dort `/orbit-manager-2.html` aufrufen.

## Prüfen
```bash
npm test
npm run build
npm run preview
```

Der 2.0-Prototyp läuft unter einer eigenen HTML-Einstiegsseite. `index.html` bleibt der bisherige Spielstand und Einstiegspunkt. Die 2.0-Seite lädt nur `data.js` und `physics.js` als Legacy-Berechnungsgrundlage; sie startet nicht die alte App-Oberfläche.

## Aktueller Prototypumfang
- 2D-Basisansicht mit prozedural gezeichneten Hangars und Sternenhimmel.
- Wechsel zwischen Basis und Konstruktion.
- Bauteile im Katalog auswählen und per Klick frei auf der Editorfläche platzieren.
- Masse, Treibstoff, Schub, TWR, ideales Delta-v und Teilekosten berechnen.
- Bauplan lokal im Browser speichern.

## Noch nicht umgesetzt
- Snap-/Verbindungspunkte und strukturelle Verbindungsvalidierung.
- Verschieben bereits platzierter Teile, Rotation, Spiegelung und Symmetrie.
- Mehrstufige Baugruppen-/Stufenzuordnung und Undo/Redo-Verlauf.
- Vollständige Migration des Legacy-Katalogs und bestehender Spielstände.
- Neue Flugphysik und spielbare Missionen aus dem 2.0-Editor.

Die Kennzahl Delta-v ist im aktuellen Editor eine idealisierte Einzelstufenabschätzung ohne Gravitations- und Luftwiderstandsverluste. Sie ist noch keine Missionsfreigabe.
