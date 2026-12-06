# „Alles zu?“-Karte

Eine Dashboard-Karte für Home Assistant für den einen Blick vor dem Weggehen oder Schlafengehen: **Sind alle Türen, Fenster, Tore und Schlösser zu?** Die Karte findet sie von selbst, sagt in Grün „Alles zu“ oder nennt, was offen ist und seit wann.

*English: [README.md](README.md)* · Website: [worldgate.de](https://worldgate.de/home-assistant/)

![Drei Stellen sind offen: Sie stehen mit der Dauer oben, alles Übrige folgt als kleine Marken](docs/card-de.png)

## Wozu?

Eine Liste mit zwanzig Fensterkontakten beantwortet die Frage „Ist alles zu?“ erst nach zwanzig Zeilen. Und jeder neue Kontakt muss von Hand ins Dashboard. Diese Karte dreht das um: oben die eine Antwort, darunter die Ausnahmen, die ganze Liste nur als Kleingedrucktes. Neue Kontakte erscheinen von selbst.

## Was sie zeigt

**Die Antwort**

- Grün mit Haken: **Alles zu**.
- Rot mit Warnzeichen: **3 offen**.
- Darunter, wie viele Stellen geprüft wurden und wie viele davon gerade nichts melden.

**Was offen ist**

- Eine Zeile je offener Tür, offenem Fenster oder Tor und je Schloss, das nicht abgeschlossen ist – mit der Dauer. Das Jüngste steht oben.
- Die Dauer läuft mit: „gerade eben“, „seit 12 min“, „seit 3 h“, „seit 2 Tagen“.

**Alles im Überblick**

- Alle Türen, Fenster, Tore und Schlösser als kleine Marken, nach Art sortiert: grün, wenn zu, rot, wenn offen, grau mit Fragezeichen, wenn das Gerät nichts meldet.
- Diese Liste lässt sich abschalten; dann zeigt die Karte nur die Antwort und was offen ist.

![Alles zu: ein grüner Haken und die Liste dessen, was geprüft wurde](docs/card-closed-de.png)

Die Karte zeigt nur an. Ein Tipp auf eine Zeile oder Marke öffnet den gewohnten Dialog von Home Assistant mit dem Verlauf; die Karte selbst schließt nichts ab oder auf und öffnet oder schließt nichts.

Außerdem: Deutsch und Englisch, je nach Sprache in Home Assistant. Ein Einstellungsdialog – YAML ist nicht nötig.

## Was die Karte findet

Ohne jede Einstellung nimmt die Karte alles, was Home Assistant selbst als Tür, Fenster, Tor oder Schloss führt:

| Art | Entitäten | Gilt als offen |
|---|---|---|
| Türen | `binary_sensor` mit Geräteklasse `door`; `cover` mit Geräteklasse `door` | Sensor `on`; Cover alles außer `closed` |
| Fenster | `binary_sensor` mit Geräteklasse `window` oder `opening`; `cover` mit Geräteklasse `window` | Sensor `on`; Cover alles außer `closed` |
| Tore | `binary_sensor` mit Geräteklasse `garage_door`; `cover` mit Geräteklasse `garage` oder `gate` | Sensor `on`; Cover alles außer `closed` |
| Schlösser | jede `lock`-Entität; `binary_sensor` mit Geräteklasse `lock` | Schloss alles außer `locked` oder `locking`; Sensor `on` |

Weggelassen werden ausgeblendete Entitäten und solche, die Home Assistant unter Konfiguration oder Diagnose führt.

Fehlt ein Sensor in der Karte, hat er meist noch keine Geräteklasse. Die steht in den Einstellungen der Entität unter „Anzeigen als“.

## Einbau

### Marketplace (ab Home Assistant 2026.11) oder HACS

[![Im Marketplace öffnen](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=orohde&repository=alleszu-card&category=plugin)

1. **Einstellungen → Marketplace** öffnen (ältere Fassungen: HACS).
2. **Per Link hinzufügen** wählen (HACS: *Benutzerdefinierte Repositories*) und `orohde/alleszu-card` eintragen, Typ *Dashboard*.
3. **Alles zu? Card** installieren und den Browser neu laden.

### Von Hand

1. `alleszu-card.js` nach `/config/www/` kopieren.
2. Unter **Einstellungen → Dashboards → Ressourcen** die Adresse `/local/alleszu-card.js?v=1` als *JavaScript-Modul* eintragen.
3. Nach jeder Aktualisierung die Zahl hinter `?v=` erhöhen, sonst behält der Browser die alte Datei bis zu einem Monat.

Danach die Karte **Alles zu?** ins Dashboard setzen. Sie läuft sofort; der Dialog wird nur gebraucht, um etwas wegzulassen oder dazuzunehmen.

## Konfiguration

Alles lässt sich im Dialog einstellen. Als YAML:

```yaml
type: custom:alleszu-card
```

Das ist eine vollständige Konfiguration. Mit allem, was sich einstellen lässt:

```yaml
type: custom:alleszu-card
title: Vor dem Weggehen
label: aussenhaut                    # nur Entitäten oder Geräte mit diesem Etikett
exclude:                             # weglassen
  - binary_sensor.kleiderschrank_tuer
include:                             # zusätzlich aufnehmen
  - binary_sensor.briefkasten_klappe
locks: true                          # Schlösser mit anzeigen
show_all: true                       # alles als Marken auflisten
colors:
  ok: "#43a047"
  open: "#e53935"
  unknown: "#8a8a8a"
```

### Alle Einstellungen

| Einstellung | Vorgabe | Bedeutung |
|---|---|---|
| `title` | – | Kleine Überschrift über der Antwort |
| `label` | – | Nur Entitäten nehmen, die dieses Etikett selbst oder über ihr Gerät tragen; ein Etikett oder eine Liste. Leer: alles, was die Karte findet |
| `exclude` | `[]` | Entitäten, die wegbleiben sollen, etwa eine Schranktür oder die Türkontakte eines Autos |
| `include` | `[]` | Entitäten, die dazugehören, obwohl die Karte sie nicht fände. Ohne passende Geräteklasse stehen sie bei den Türen |
| `locks` | `true` | Schlösser mit anzeigen |
| `show_all` | `true` | Alle Geräte als Marken darunter auflisten |
| `colors` | siehe oben | `ok`, `open`, `unknown` |

## Ein paar ehrliche Anmerkungen

- Ein Gerät, das `unavailable` oder `unknown` meldet, gilt nicht als offen. Es wird eigens gezählt („1 ohne Meldung“) und grau gezeigt, und das runde Zeichen oben wird grau mit Fragezeichen, solange nichts offen ist. „Alles zu“ mit grauem Zeichen heißt also: Nichts meldet offen, aber nicht alles meldet.
- „Seit 3 h“ ist die Zeit seit der letzten Änderung des Zustands. Nach einem Neustart von Home Assistant oder einem kurzen Verbindungsverlust kann sie neu beginnen.
- Ein Cover, das gerade öffnet oder schließt, gilt als offen, bis es `closed` meldet.
- Ein Schloss, das eine Blockade meldet, gilt als nicht abgeschlossen.
- Die Karte weiß nicht, welche Fenster offen sein sollen. Ein absichtlich gekipptes Fenster steht da wie jedes andere; wen das stört, setzt es unter `exclude`.
- Etiketten werden von der Entität und von ihrem Gerät gelesen, nicht vom Bereich.

## Hinweise

- Die Karte folgt den Zuständen sofort und zählt die Dauer einmal je Minute weiter.
- Neue Kontakte und Schlösser erscheinen ohne Neuladen.
- Sie hat keine Abhängigkeiten und braucht keinen Build: eine einzige JavaScript-Datei.

## Lizenz

MIT.
