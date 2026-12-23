# SkBee: Text, Dialoge, Fastboard, Scoreboard

## Text-Komponenten

Für einfache farbige Texte reicht Skript selbst. SkBee braucht man, wenn eine Komponente als Objekt bearbeitet wird: Hover mit Item, Callbacks, Übersetzungen, Tastennamen.

```
set {_t} to mini message from "<gold>[Teleport]"
add hover event showing "<gray>Klicken" to {_t}
add click event to run command "/spawn" to {_t}
send component {_t} to player

set {_t} to text component from "Item zeigen"
set hover event of {_t} to hover event showing player's tool
```

- In `mini message from "…"` wird `#` verdoppelt: `"<##ff8800>Orange"`.
- Weitere Quellen: `translate component of player's tool`, `keybind component of "key.jump"`, `json component from "…"`.
- Klick-Aktionen: `click event to run command "/x"`, `to suggest command "/x "`, `to open url "https://…"`, `to copy "x" to clipboard`.
- Zusammenfügen: `merge components {_m::*} joined with mini message from "<gray>, "`.
- Platzhalter sicher einsetzen: `mini message from "Hallo <name>" with resolver("name", {_t})`. So kann Spielertext keine Tags einschleusen.

Code ausführen, wenn ein Spieler klickt, ohne eigenen Befehl:

```
set {_t} to mini message from "<green>[Annehmen]"
create callback for {_t} with 1 use and with a duration of 30 seconds:
	send "Angenommen" to player
send component {_t} to player
```

Komponenten an anderen Stellen: `component item name of {_item}`, `component custom name of {_item}`, `component lore of {_item}`, `component entity name of {_e}`, `component player list header of player`, `component join message`, `send actionbar component {_t} to player`, `send title component {_a} with subtitle {_b} to player for 3 seconds`.

## Dialoge (Minecraft 1.21.6+)

Echte Eingabefenster, ersetzen Ambosse, Schilder und Chat-Abfragen. Vier Arten:

| Befehl | Zweck | Knöpfe |
|---|---|---|
| `open notice dialog to player:` | Hinweis | `action:` (einer, Vorgabe „OK“) |
| `open confirmation dialog to player:` | Ja/Nein | `actions:` mit genau zwei |
| `open multi action dialog to player:` | Formular oder Menü | `actions:` beliebig, `columns`, `exit_action:` |
| `open dialog list dialog to player:` | Liste anderer Dialoge | `dialogs`, `button_width`, `columns`, `exit_action:` |

Gemeinsame Einträge: `title` (nötig), `external_title`, `body:`, `inputs:`, `can_close_with_escape`, `after_action` (`"close"`, `"none"`, `"wait_for_response"`).

```
command /feedback:
	executable by: players
	trigger:
		open multi action dialog to player:
			title: "Feedback"
			body:
				add plain message body:
					contents: mini message from "<gray>Was können wir verbessern?"
					width: 250
			inputs:
				add text input:
					key: "message"
					label: "Nachricht"
					max_length: 200
					multiline_max_lines: 5
					multiline_height: 80
				add number range input:
					key: "stars"
					label: "Sterne"
					start: 1
					end: 5
					step: 1
				add boolean input:
					key: "contact"
					label: "Darf man dich ansprechen?"
					initial: true
				add single option input:
					key: "topic"
					label: "Thema"
					options:
						add options entry:
							id: "bug"
							display: "Fehler"
							initial: true
						add options entry:
							id: "idea"
							display: "Idee"
			actions:
				add dynamic action button:
					label: "Absenden"
					tooltip: "Schickt das Formular ab"
					id: "mypack:feedback"
			exit_action:
				add static action button:
					label: "Abbrechen"

on custom click:
	if event-namespacedkey = "mypack:feedback":
		set {_msg} to string tag "message" of event-nbt
		send "Danke: %{_msg}%" to player
```

| Knopf | Wirkung |
|---|---|
| `add static action button:` | `action:` ist ein Klick-Event, z. B. `click event to open url "…"` |
| `add dynamic action button:` | löst `on custom click` mit `id` und allen Eingaben als NBT aus, `additions` gibt eigenes NBT mit |
| `add dynamic run command action button:` | `template: "/msg $(name) $(text)"`, Eingaben werden über ihren `key` eingesetzt |
| `add callback action button:` | `trigger:` direkt darunter |

- Eingaben kommen vom Client: Länge, Zahlenbereich und Rechte in `on custom click` erneut prüfen.
- `key` darf nur Buchstaben, Ziffern und `_` enthalten.
- Dialoge, die im Datapack stehen, öffnet `open dialog with id "mypack:rules" to player`. Schließen mit `close dialogs of player`.
- Vor dem Beitritt zeigen: in `on async player connection configure:` öffnen und dort mit `sleep thread for 1 tick` warten, bis geantwortet wurde.

## Fastboard (Seitenleiste)

Flackerfrei und pro Spieler. `scoreboard` statt `fastboard` ist veraltet.

```
function board(p: player):
	set title of {_p}'s fastboard to "<gold><bold>Mein Server"
	set line 3 of {_p}'s fastboard to "<gray>Coins: <white>%{coins::%uuid of {_p}%}%"
	set line 2 of {_p}'s fastboard to " "
	set line 1 of {_p}'s fastboard to "<yellow>play.example.net"

on join:
	board(player)

every 1 second:
	loop all players:
		board(loop-player)
```

- Zeilen 1 bis 15. Nur geänderte Zeilen neu setzen spart Pakete.
- Ab 1.20.4 rechts ein eigener Wert: `set line 1 of fastboard of player to "Coins:" and "<gold>250"`.
- `toggle fastboard of player off`, `clear fastboard of player`, `if fastboard of player is on:`, Zeile entfernen mit `delete line 2 of player's fastboard`.

## Teams

Farbe und Präfix über dem Kopf und in der Tab-Liste:

```
on load:
	set {-team::admin} to create new team:
		id: "admin"
		display_name: "Admins"
		prefix: "<red>[Admin] "
		color: red
		collision_rule: never

on join:
	if player has permission "team.admin":
		add player to {-team::admin}
```

- Einzeln: `set team prefix of team of player to "[VIP] "`, `set team color of {_team} to blue`, `set team option name tag visibility of {_team} to never`.
- Teams direkt mit `add … to {_team}` füllen. Das Ändern von `team entries` ist veraltet.

## Objectives

```
set {_obj} to objective with id "kills" with criteria "dummy" named "Kills"
set display slot of {_obj} to player_list
set score of player for {_obj} to 10
set number format of {_obj} to "<gold>Top"
set scoreboard of player to a new scoreboard
```
