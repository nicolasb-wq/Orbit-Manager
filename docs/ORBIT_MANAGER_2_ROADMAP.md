# Orbit Manager 2.0 – Produkt- und Entwicklungsplan

**Status:** Verbindliche Produktleitlinie  
**Branch:** `feature/orbit-manager-2.0-foundation`  
**Stand:** 04.12.2026

## 1. Produktvision

Orbit Manager 2.0 ist eine detaillierte 2D-Raumfahrt-Unternehmenssimulation. Der Spieler gründet und entwickelt ein Raumfahrtunternehmen, konstruiert modulare Raketen und Raumschiffe, organisiert Personal und Produktion und führt eigene Fahrzeuge in Missionen.

**Leitversprechen:** Was der Spieler konstruiert, wird als Fahrzeug sichtbar, kann hergestellt, gestartet, gesteuert, gewartet und wiederverwendet werden.

## 2. Verbindliche Designentscheidungen

| Bereich | Entscheidung |
|---|---|
| Grafik | Detaillierte, hochwertige 2D-Grafik; keine Pixel-Art und keine 3D-Pflicht |
| Perspektive | Hybrid aus mehreren klar getrennten 2D-Ansichten |
| Simulation | Ausgewogene Mischung aus nachvollziehbarer Technik und zugänglichem Management |
| Konstruktion | Modularer, visueller Editor mit frei platzierbaren und verbindbaren Bauteilen |
| Spielstruktur | Langfristige Unternehmenskarriere mit Missionen, Forschung, Personal und Produktion |
| Plattform | Browser/Desktop zuerst; responsive Oberfläche, keine native App als Voraussetzung |
| Bestehendes Spiel | Inkrementelle Migration; funktionierende Systeme nur nach Prüfung ersetzen |

## 3. Spielansichten

1. **Raumfahrtbasis – seitliche 2D-Ansicht:** Gebäude, Werkhallen, Startplätze, Fahrzeuge und sichtbare Mitarbeiter. Kamera mit Pan/Zoom; Bereiche können erweitert werden.
2. **Konstruktionseditor – technische Seitenansicht:** Raster, Zoom, Drag-and-drop, Drehen, Verbindungspunkte, Symmetrie, Stufen und Bauteilinspektor.
3. **Flugansicht – seitliche 2D-Ansicht:** Start, Aufstieg, Stufentrennung, Flug, Landung und lokale Umgebung.
4. **Orbit-/Systemkarte – abstrakte 2D-Kartenansicht:** Planeten, Monde, Umlaufbahnen, Raumfahrzeuge, Transferbahnen und Missionsziele. Keine 3D-Kamera.
5. **Managementoberflächen:** Personal, Forschung, Verträge, Lager, Produktion und Finanzen als klare, gut lesbare UI-Panels.

## 4. Kern-Spielschleife

1. Markt, Verträge und Forschungsziele prüfen.
2. Fahrzeug und Missionsprofil planen.
3. Rakete/Raumschiff im Editor konstruieren.
4. Bauteile und Rohstoffe beschaffen.
5. Mitarbeiter und Produktionsplätze zuweisen.
6. Fahrzeug montieren, prüfen und freigeben.
7. Mission starten und in 2D durchführen.
8. Auftrag erfüllen, Daten und Belohnungen erhalten.
9. Fahrzeug bergen, warten, wiederverwenden oder verbessern.
10. Unternehmen, Basis, Technologie und Personal ausbauen.

## 5. Funktionsumfang

### 5.1 Konstruktion und Fahrzeuge

- Modulares Bauteilsystem mit eindeutigen Anschluss-/Befestigungspunkten.
- Freie Platzierung, Verschieben, Drehen, Spiegeln und Löschen.
- Symmetrie-Modi (2/4/6/8-fach, soweit geometrisch sinnvoll).
- Hierarchische Baugruppen und wiederverwendbare Subassemblies.
- Raketenstufen, Trennmechanismen, Booster und Nutzlastverkleidungen.
- Fahrzeugtypen: Trägerraketen, Raumkapseln, Shuttles, Orbiter, Landefähren, Satelliten, Frachtfahrzeuge, Rover und Stationsmodule.
- Validierung vor Bau und Start: Verbindungen, Schwerpunkt, Schub, Treibstoff, Strom, Steuerung, Stabilität und Missionsanforderungen.
- Technische Kennzahlen: Masse, Schub, TWR, Delta-v, Treibstoff, Energie, Kosten, Zuverlässigkeit und Nutzlast.
- Lackierung, Farbvarianten, Beschriftung und Bauplanbibliothek.

**Designregel:** Raketen und Raumschiffe teilen sich die Bauteil-/Konstruktionsgrundlage, aber nicht pauschal dieselben Anforderungen. Raumfahrzeuge erhalten je nach Mission zusätzliche Systeme wie Energieversorgung, Kommunikation, Steuerung, Lebenserhaltung und Docking.

### 5.2 Flug und Weltraum

- Eigenständige, deterministische Simulationsschicht, getrennt von Darstellung und Eingabe.
- 2D-Flug mit Schub, Masseänderung, Treibstoffverbrauch, Gravitation, Luftwiderstand und aerodynamischer Belastung.
- Steuerung, Stabilisierung, Stufentrennung, Nutzlastfreigabe und Bergung.
- Orbitdarstellung und vereinfachte, nachvollziehbare Orbitalmechanik.
- Spätere Ausbaustufen: Rendezvous, Docking, Stationsbau, Mond-/Marsmissionen, Landung, Rover und Außenmissionen.
- Zeitsteuerung mit Pause und Zeitbeschleunigung, sofern die Simulationsstabilität gewährleistet ist.
- Missionen müssen aus Fahrzeugdaten und Zielen berechnet werden; keine reine Abfolge vorgegebener Animationen.

### 5.3 Personal

Individuelle Mitarbeiter statt bloßer Zähler:

- Identität, Name, Porträt/Avatar, Rolle, Fähigkeiten, Erfahrung und Gehalt.
- Abteilungen: Konstruktion, Produktion, Forschung, Flugkontrolle, Wartung, Verwaltung und Astronautenkorps.
- Aufgaben- und Projektzuweisung mit Qualifikationsanforderungen.
- Ausbildung, Erfahrung, Motivation, Arbeitsbelastung und Verfügbarkeit.
- Mitarbeiter beeinflussen Qualität, Durchlaufzeit, Kosten und Risiko nachvollziehbar.
- Keine zufälligen Strafereignisse ohne erklärbare Ursache oder Gegenmaßnahme.

### 5.4 Basis und Produktion

- Sichtbare 2D-Basis mit ausbaubaren Gebäuden und Anlagen.
- Montagehallen, Komponentenfertigung, Forschung, Kontrollzentrum, Trainingszentrum, Lager, Hangars, Wartung, Startkomplexe und Landebahn.
- Produktionsaufträge mit Stückliste, Materialbedarf, Personalbedarf, Dauer und Kosten.
- Lagerbestände, Lieferzeiten und Reparatur-/Wartungszustände.
- Gebäudestufen erweitern Kapazität und schalten Funktionen frei.

### 5.5 Wirtschaft und Karriere

- Verträge mit klaren Zielen, Fristen, Risiken und Belohnungen.
- Kunden aus Forschung, Behörden, Kommunikation, Industrie und Tourismus.
- Ausschreibungen und langfristige Liefer-/Transportverträge.
- Betriebskosten, Gehälter, Material, Wartung, Forschung und Investitionen.
- Forschung schaltet Teile, Verfahren und Fähigkeiten frei.
- Konkurrenz und Technologiewettlauf erst nach stabiler Kernwirtschaft.

## 6. Entwicklungsphasen und Abnahmekriterien

### Phase 0 – Fundament und Bestandsaufnahme
- Code-/Dateninventar, Abhängigkeiten und Einstiegspunkte dokumentieren.
- Spielstandformat und bestehende Spielmechaniken absichern.
- Architektur, Ordnerstruktur, Build- und Teststrategie festlegen.
- Keine bestehende Funktion entfernen, bevor Ersatz und Migration geprüft sind.

**Abnahme:** reproduzierbarer Start, dokumentierte Architekturentscheidungen, gesicherte Legacy-Baseline.

### Phase 1 – 2D-Rendering- und Szenenfundament
- TypeScript-/Vite-Projektstruktur schrittweise einführen.
- Phaser als 2D-Rendering-/Szenenlayer integrieren.
- Szenenwechsel, Kamera, Input, Asset-Laden und UI-Overlay.
- Erste hochwertige Basis-Testszene mit Platzhaltergrafik und Animation.

**Abnahme:** Basis-Szene läuft stabil im Browser; UI bleibt zugänglich; keine 3D-Abhängigkeit.

### Phase 2 – Konstruktionseditor (erster großer Spielprototyp)
- Bauteildefinitionen und Anschlussgeometrie.
- Editor-Kamera, Raster, Auswahl, Drag-and-drop, Drehen, Verbinden und Undo/Redo.
- Erste Rakete aus mindestens Rumpf/Tank, Triebwerk, Spitze, Kapsel und Booster.
- Live-Berechnung der Kernwerte und Bauvalidierung.
- Bauplan speichern/laden.

**Abnahme:** Spieler baut eine funktionsfähige Rakete ohne fest vorgegebene Bauteilreihenfolge und kann sie speichern.

### Phase 3 – Flug-Vertical-Slice
- Editor-Fahrzeug in Simulation übergeben.
- Start, Schubsteuerung, Treibstoffverbrauch, Stufentrennung und Flugbahn.
- Sichtbare Flammen, Rauch, Kamera-Verfolgung und Missionsauswertung.
- Simulationstests für Kernformeln und reproduzierbare Zustände.

**Abnahme:** Ein selbst konstruiertes Fahrzeug startet und fliegt; technische Werte wirken sich sichtbar aus.

### Phase 4 – Unternehmensbasis und Personal
- Sichtbare Basis mit ersten Gebäuden und Belegungs-/Ausbauzuständen.
- Mitarbeiterprofile, Abteilungen, Einstellung und Zuweisung.
- Produktionsauftrag und Montagezeit mit Personal-/Gebäudeeinfluss.

**Abnahme:** Ein Fahrzeug wird durch einen nachvollziehbaren Produktionsablauf hergestellt; Personal hat konkrete Wirkung.

### Phase 5 – Orbit, Raumfahrzeuge und Missionen
- Orbit-/Systemkarte, Satelliten und Nutzlastmissionen.
- Raumkapsel, Orbiter und Frachtfahrzeug.
- Strom, Kommunikation, Steuerung und erste Docking-/Rendezvousmechanik.

**Abnahme:** Mindestens eine Mission jenseits des suborbitalen Fluges ist spielbar.

### Phase 6 – Wirtschaft, Forschung und Karriere
- Kunden-/Vertragssystem, Materialwirtschaft, Forschung und Langzeitprogression.
- Erweiterte Gebäude und Produktionsketten.
- Balancing, Tutorials und verständliche Rückmeldungen.

**Abnahme:** Mehrere sinnvolle Karrierepfade und ein langfristig spielbarer Fortschrittsloop.

### Phase 7 – Content, Polishing und Release
- Zusätzliche Planeten, Bauteile, Missionen und Ereignisse.
- Grafik-/Audio-Polish, Barrierearmut, Performance, Fehlerbehandlung.
- Export/Import, Backup, Spielstandmigration und Release-Checkliste.

## 7. Nicht-Ziele für die erste Ausbaustufe

- Keine 3D-Welt oder 3D-Fahrzeugkamera.
- Kein Multiplayer.
- Kein komplexes Echtzeit-Wirtschaftsmodell mit Tausenden Agenten.
- Kein vollständiges N-Körper-Sonnensystem in der ersten spielbaren Version.
- Keine kosmetischen Details auf Kosten von Konstruktion, Flug und Management.
- Keine kostenpflichtigen Laufzeitdienste als zwingende Voraussetzung.

## 8. Qualitätsprinzipien

- Jede wichtige Aktion muss sichtbares und verständliches Feedback liefern.
- Physik/Simulation darf nicht von Bildrate oder Rendercode abhängen.
- Daten (Bauteile, Missionen, Technologien) werden deklarativ und versioniert gehalten.
- Spielstände erhalten Schema-Versionen und explizite Migrationen.
- UI, Rendering, Domänenlogik und Persistenz bleiben getrennt.
- Neue Systeme bekommen Tests für kritische Regeln und Fehlerfälle.
- Grafikassets müssen eine dokumentierte Lizenz und Herkunft haben.
- Performance-Ziel: flüssige Darstellung auf typischen Desktop-Browsern; adaptive Qualität bei schwächerer Hardware.

## 9. Definition of Done

Eine Funktion gilt erst als fertig, wenn:
- sie im Spiel erreichbar und verständlich ist,
- Erfolg und Fehlerfälle behandelt werden,
- Spielstände korrekt gespeichert und geladen werden,
- keine bestehende Kernfunktion unbeabsichtigt kaputtgeht,
- relevante Tests und manuelle Prüfschritte bestanden sind,
- Grafik/Assets in den festgelegten Stil passen,
- die Dokumentation aktualisiert wurde.
