---
name: minecraft-skript
description: Skript (SkriptLang) und das Addon SkBee für Minecraft-Paper-Server, Stand Skript 2.17 und SkBee 3.26. Laden, sobald eine .sk-Datei geschrieben, geändert oder repariert wird oder es um Skript-Events, Befehle mit Subcommands und Vorschlägen, Variablen, Funktionen, GUIs, NBT, Item-Komponenten, Text-Komponenten, Dialoge, Fastboards, Bounds, Rezepte oder andere SkBee-Syntax geht.
---

# Skript + SkBee

Stand: **Skript 2.17.2**, **SkBee 3.26.0**, Minecraft 26.x (Paper), Java 25.

Trainingswissen über Skript ist meist veraltet oder mit Syntax anderer Addons (SkQuery, Skellett, skript-gui, SkRayFall) vermischt. Deshalb gilt:

1. **Keine Syntax erfinden.** Skript liest sich wie Englisch, akzeptiert aber nur registrierte Muster. Steht eine Zeile weder hier noch in den Referenzen, in der Doku nachsehen (siehe unten).
2. **Zuerst Skript selbst, dann SkBee.** Vieles, wofür früher ein Addon nötig war, kann Skript heute allein (Tabelle unten).
3. **Benötigte Addons nennen.** Nutzt ein Skript SkBee-Syntax, das als Kommentar in die erste Zeile schreiben.
4. Nach Server- und Skript-Version fragen, wenn sie unklar ist und die Syntax davon abhängt.

## Referenzen

| Datei | Inhalt |
|---|---|
| [references/skript.md](references/skript.md) | Befehle, Subcommands, Vorschläge, Listen, Schleifen, Funktionen, Text, GUIs, Items, Bossbars, Partikel, Displays, Experimente |
| [references/skbee-items-nbt.md](references/skbee-items-nbt.md) | NBT, Item-Komponenten, Attribute, Rezepte |
| [references/skbee-ui.md](references/skbee-ui.md) | Text-Komponenten, Klick/Hover, Dialoge, Fastboard, Teams und Objectives |
| [references/skbee-world.md](references/skbee-world.md) | Bounds, Tasks, Switch, Raytrace, Welten, Strukturen, Chunks, Events |

## Grundgerüst

```
# Benötigt: Skript 2.17+
options:
	prefix: <gray>[<gold>Shop<gray>]

variables:
	{coins::%uuid of player%} = 0

function addCoins(p: offline player, amount: integer) :: integer:
	add {_amount} to {coins::%uuid of {_p}%}
	return {coins::%uuid of {_p}%}

command /coins [<player>]:
	description: Zeigt den Kontostand
	usage: /coins [Spieler]
	permission: shop.coins
	executable by: players
	trigger:
		set {_target} to arg-1 ? player
		send "{@prefix} <white>%{_target}% hat %{coins::%uuid of {_target}%}% Coins"

on join:
	set join message to "<green>+ <white>%player%"
```

## Regeln, die am häufigsten verletzt werden

- **Einrückung:** pro Datei nur Tabs *oder* nur Leerzeichen, jede Ebene gleich weit. Hinter jedem Abschnittskopf steht `:`.
- **Struktur:** Auf oberster Ebene stehen nur Strukturen (`on …:`, `command …:`, `function …:`, `options:`, `variables:`, `aliases:`, `every …:`, `using …`). Effekte gehören hinein, nie daneben.
- **Variablen:**
  - `{_lokal}` gilt nur im aktuellen Trigger. `{global}` bleibt über Neustarts erhalten.
  - `{liste::*}` ist die ganze Liste, `{liste::%key%}` ein Eintrag. Ein einzelner `:` hat keine Wirkung.
  - Spielerdaten immer unter `%uuid of player%` ablegen, nie unter `%player%`: der Name kann sich ändern.
  - Für flüchtige globale Werte `{-name}` nutzen. Sie werden nie auf die Platte geschrieben und sind nach einem Neustart weg.
- **Ausdrücke im Text** stehen zwischen `%…%`. Ein echtes Prozentzeichen ist `%%`, ein Anführungszeichen `""`.
- **`wait`** pausiert nur den laufenden Trigger. Danach ist das Event vorbei: `cancel event` und Änderungen an Event-Werten müssen **vor** dem `wait` stehen. Nach dem Warten prüfen, ob der Spieler noch online ist.
- **Bedingungen** als eigene Zeile (`player has permission "x"`) verlassen den aktuellen Abschnitt, wenn sie falsch sind: auf oberster Ebene endet der Trigger, in einer Schleife kommt das nächste Element, in einem `if` geht es dahinter weiter. `if …:` steuert nur den eigenen Block.
- **Vergleiche:** `is`, `is not`, `is set`, `>`, `>=`, `is between 1 and 5`. `=` geht auch.
- **`loop all players:`** und dann `loop-player` oder `loop-value`. Verschachtelt `loop-value-1`, `loop-value-2` oder besser `for {_p} in all players:`.
- **Schleifen über Zeit:** `every 1 second:` läuft global. Pro Spieler wiederholt laufende `while`-Schleifen brauchen ein `wait` und eine Abbruchbedingung wie `player is online`.
- **Abbrüche:** `stop` beendet den Trigger, `exit loop` nur die Schleife, `continue` springt weiter, `return` liefert den Funktionswert.

## Was Skript inzwischen selbst kann

| Aufgabe | Skript-Syntax | seit |
|---|---|---|
| Daten auf Items, Entities, Blöcken | `set persistent data tag "ns:key" of {_item} to 5` | 2.15 |
| Action Bar, Titel an alle Empfänger | `send action bar "…" to player` | 2.15 |
| MiniMessage-Text (`<gradient:…>`, `<rainbow>`) | direkt im Text | 2.15 |
| Bossbars | `set {_bar} to a red boss bar with title "…"` | 2.16 |
| Verzögerter Abschnitt | `wait 3 seconds:` mit Block darunter | 2.16 |
| Leinen, Skull-Texturen, Tab-Priorität | siehe Doku | 2.16 |
| Subcommands, Vorschläge, Wahl-Argumente | siehe Referenz | 2.17 |
| Item-Modell | `set item model of {_item} to "ns:id"` | 2.17 |
| `for`-Schleifen ohne Experiment | `for {_i}, {_v} in {liste::*}:` | 2.14 |
| Potion-Effekte als Objekt, Partikel mit Daten | siehe Referenz | 2.14 |

SkBee braucht man weiterhin für NBT, die meisten Item-Komponenten, Dialoge, Fastboards, Bounds, eigene Rezepte, Welterzeugung, Raytracing und Teams.

## SkBee einrichten

- Läuft nur auf Paper (oder Forks) und unterstützt die jeweils neuesten drei Skript- und Minecraft-Hauptversionen.
- In `plugins/SkBee/config.yml` lassen sich Element-Gruppen einzeln abschalten. Wird gültige SkBee-Syntax nicht erkannt, dort zuerst nachsehen.
- Veraltet: `… property of …` (Properties), `scoreboard of player` für Zeilen (jetzt `fastboard`), `structure "x"` (jetzt `structure template`), Bound-Koordinaten (jetzt Bound-Locations).

## Arbeiten und Fehler suchen

- Skripte liegen in `plugins/Skript/scripts/`. Dateien, deren Name mit `-` beginnt, sind deaktiviert.
- `/sk reload <datei>` lädt neu, `/sk reload scripts` alle. `/sk info` zeigt Versionen und Addons.
- `auto reload` als oberste Zeile lädt die Datei bei jeder Speicherung neu (nur zur Entwicklung).
- `Can't understand this condition/effect`: Syntax falsch, Addon fehlt oder ist zu alt.
- `can't be … in this event`: der Event-Wert existiert dort nicht.
- Bedingtes Laden, wenn ein Addon fehlen darf: `parse if plugin "SkBee" is enabled:`.
- Zum Eingrenzen `broadcast "%{_x}%"`. `<none>` heißt: nicht gesetzt.

## Nachschlagen

- Skript-Doku: https://docs.skriptlang.org (maschinenlesbar: `/docs.json`)
- SkBee-Wiki: https://github.com/ShaneBeee/SkBee/wiki
- Alle Addons durchsuchbar: https://skripthub.net/docs/ (Angaben zur Version beachten)
