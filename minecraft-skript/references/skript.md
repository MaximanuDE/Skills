# Skript 2.17: Syntax im Detail

## Befehle

Seit 2.17 nutzt Skript das Brigadier-System von Minecraft. Der Client prüft und färbt Argumente live.

```
command /home:
	aliases: /h
	description: Verwaltet deine Homes
	permission: homes.use
	executable by: players

	subcommand set <name: text>:
		trigger:
			set {homes::%uuid of player%::%{_name}%} to location of player
			send "<green>Home %{_name}% gesetzt"

	subcommand <name: text>:
		suggestions:
			set suggestions for the text argument to indices of {homes::%uuid of player%::*}
		trigger:
			if {homes::%uuid of player%::%{_name}%} is not set:
				fail the command execution with the error message "Dieses Home gibt es nicht."
			teleport player to {homes::%uuid of player%::%{_name}%}
```

| Baustein | Bedeutung |
|---|---|
| `<text>`, `<player>`, `<integer>` | Pflichtargument, Zugriff mit `arg-1`, `text argument`, `player argument` |
| `[<text>]` | freiwillig, vor Gebrauch mit `arg-1 is set` prüfen |
| `<name: text>` | benannt, verfügbar als `{_name}` |
| `<x: number between 1 and 10>` | Bereich, auch `above 5` und `below 5`, nur bei einzelnen Zahlen |
| `<players>` | Mehrzahl, Zugriff als Liste |
| `[<integer = 1>]` | freiwillig mit Vorgabewert |
| `(add\|remove)` | Wahl, Zugriff mit `the choice argument` oder `choice arg-1` |

- Einträge: `aliases`, `description`, `usage`, `prefix`, `permission`, `executable by` (`players`, `operators`, `console`, `blocks`), `cooldown`, `cooldown message`, `cooldown bypass`, `cooldown storage`, `suggestions`, `trigger`, `subcommand …`, `subcommands …` (Gruppe ohne eigenen `trigger`).
- `aliases`, `description` und `prefix` gibt es nur beim Hauptbefehl. Ein Unterbefehl darf nicht mehr Absender erlauben als sein Elternbefehl.
- **`permission message` ist veraltet:** Befehle ohne Berechtigung bekommt der Client gar nicht mehr angezeigt.
- Diese Texte stehen **ohne Anführungszeichen**: `cooldown message: Warte noch %remaining time%.`
- `sender` ist, wer den Befehl schickt, `executor`, in wessen Namen er läuft (`/execute as`).
- Vorschläge je Argument: `set arg-1's suggestions to "a" and "b"`, `add "c" to the suggestions for the text argument`. Mit `current input` und bereits gesetzten Argumenten lassen sie sich abhängig machen. `disable filtering for the text argument's suggestions` zeigt sie ungefiltert.
- Text ohne Anführungszeichen erlaubt Minecraft nur mit `A-Z 0-9 _ - . +`. Umlaute und Ähnliches brauchen in der Eingabe `"…"` oder `enable lenient text arguments: true` in `config.sk`.

Befehle ausführen: `make player execute command "/spawn"`, `execute console command "/say hi"`.

## Events

```
on right click on a chest:
on break of diamond ore:
on damage of a player:
	attacker is a player
	set damage to damage * 0.5
on death of a zombie:
	clear drops
	add 1 diamond to drops
on inventory click:
on region enter:            # nur mit Regions-Plugin
every 5 minutes:
at 18:00:                   # Minecraft-Zeit in allen Welten
on load:
on unload:
on any chat with priority lowest:   # auch abgebrochene Events
```

Werte: `player`, `event-block`, `event-entity`, `event-item`, `attacker`, `victim`, `clicked block`, `event-location`. `past event-block` und `future event-block` liefern den Zustand davor und danach, sofern das Event ihn kennt.

## Bedingungen

```
if all:
	player is sneaking
	player's tool is a diamond sword
then:
	send "Bereit"
else if any:
	player is op
	player has permission "x.y"
then:
	send "Darf trotzdem"
else:
	send "Nein"

chance of 25%
set {_x} to {_a} ? "Vorgabe"                       # Vorgabe, wenn nicht gesetzt
set {_y} to "ja" if player is op, else "nein"
```

## Listen und Schleifen

```
add player to {queue::*}
remove player from {queue::*}
if {queue::*} contains player:
size of {queue::*}
first 3 elements of {top::*}
random element of {queue::*}
indices of {coins::*}
sort {_n::*} in descending order
set {_top::*} to sorted indices of {coins::*} in descending order

for {_i}, {_uuid} in {_top::*}:
	{_i} parsed as integer <= 10
	send "%{_i}%. %{coins::%{_uuid}%}%"

loop 5 times:
	send "%loop-number%"
```

Ohne Schleife, mit `input` für das jeweilige Element:

```
set {_staff::*} to all players where [player input has permission "staff"]
transform {_n::*} using input * 2
set {_names::*} to {_players::*} transformed using ["%input%"]
set {_sum} to {_n::*} reduced with [reduced value + input]
filter {_n::*} to match any:
	input < 5
	input > 10
all players except player
recursive {data::*}
```

## Funktionen

```
function heal(p: player, amount: number = 10):
	heal {_p} by {_amount} / 2

local function apple(n: integer) :: item:
	return {_n} of apple
```

- `local` begrenzt die Funktion auf die Datei. Listen gehen mit Mehrzahl: `function total(n: numbers) :: number:`, darin `{_n::*}`.
- Kein `wait` vor einem `return`: der Aufrufer wartet nicht.

## Text

- Seit 2.15 versteht Skript MiniMessage: `<red>`, `<#ff8800>`, `<bold>`, `<gradient:red:gold>…</gradient>`, `<rainbow>`, `<reset>`. Alte Codes (`&c`) gehen weiter; in neuem Code Tags benutzen.
- Automatisch wirken nur **sichere** Tags (Farben, Stile). Klick- und Hover-Tags brauchen `formatted`:

```
send formatted "<click:run_command:'/spawn'><hover:show_text:'Zum Spawn'>[Spawn]" to player
```

- Texte von Spielern nie mit `formatted` ausgeben. `uncolored {_s}` und `unformatted {_s}` entfernen Tags, `raw "…"` gibt sie unverändert aus.

```
send title "<gold>Level up" with subtitle "Stufe %{_lvl}%" to player for 3 seconds with fade in 5 ticks and fade out 5 ticks
send action bar "<yellow>%health of player% HP" to player
replace all "a" with "b" in {_s}
set {_s} to "Hallo [name]" where "[name]" is replaced with "%player%"
set {_parts::*} to split {_s} at ","
set {_s} to join {_parts::*} with ", "
uppercase {_s}
length of {_s}
```

## GUI

```
command /menu:
	executable by: players
	trigger:
		set {_gui} to a new chest inventory with 3 rows named "<dark_gray>Menü"
		set slot 13 of {_gui} to diamond named "<aqua>Belohnung" with lore "<gray>Klick mich"
		set {-menu::%uuid of player%} to {_gui}
		open {_gui} to player

on inventory click:
	event-inventory is {-menu::%uuid of player%}
	cancel event
	if index of event-slot is 13:
		give player 1 diamond
		close player's inventory

on inventory close:
	delete {-menu::%uuid of player%}
```

GUIs über das Inventar-Objekt erkennen, nicht über den Titel: den kann ein Spieler mit einem Amboss nachahmen. Plätze zählen ab 0.

## Items

```
set {_i} to diamond sword of sharpness 5 and unbreaking 3 named "<red>Klinge" with lore "Zeile 1" and "Zeile 2"
set {_i} to {_i} with item flags hide enchants and hide attributes
set {_i} to {_i} with model "mypack:blade"
set custom model data of {_i} to 3
set {_i} to unbreakable {_i}
set persistent data tag "mypack:id" of {_i} to "blade"
if persistent data tag "mypack:id" of player's tool is "blade":
```

Eigene Items über Persistent Data erkennen, nie über Name oder Lore.
`skull of player` liefert einen Kopf.

## Entities, Displays, Partikel

```
spawn a zombie at location of player:
	set max health of entity to 40
	set health of entity to 40
	set display name of entity to "<red>Boss"

spawn a text display at location of player:
	set text of entity to "<yellow>Willkommen"
	set billboard of entity to center
	set display scale of entity to vector(2, 2, 2)

apply speed 2 to player for 30 seconds
apply (potion effect of slowness 3 for 10 seconds) to player
draw 20 red dust particles at player
draw 5 flame particles with an offset of vector(0.5, 0.5, 0.5) at player
play sound "entity.player.levelup" at volume 1 at pitch 1.2 to player
push player upwards at speed 1
```

In Skript ist die Herzanzahl halbiert: `health of player` 10 bedeutet volle 20 HP.

## Bossbar

```
set {_bar} to a new keyed red boss bar with key "mypack:event" titled "<red>Drache"
set progress of {_bar} to 50%
add player to viewers of {_bar}
wait 10 seconds
remove player from viewers of {_bar}

set title of boss bar with key "mypack:event" to "Phase 2"
```

## Schadensquelle

```
damage player by 5 using a custom damage source:
	set the damage type to magic
	set the causing entity to {_attacker}
```

## Experimente

Je Datei ganz oben einschalten:

| Zeile | Zweck | Status |
|---|---|---|
| `using type hints` | Typfehler bei lokalen Variablen schon beim Laden | experimentell |
| `using error catching` | `catch runtime errors:` und `last caught runtime errors` | experimentell |
| `using queues` | `a queue of …`, Entnahme mit `first element of` | experimentell |
| `using reflection` | Skripte und Funktionen als Objekte, `run {_f} with arguments …` | stabil |
| `using equippable components` | Skripts eigene Equippable-Syntax | experimentell |

`for`-Schleifen und Schadensquellen sind normale Syntax und brauchen kein `using`.

## Leistung

- Globale Werte, die ständig wechseln (Cooldowns, Positionen), als `{-…}` halten: die werden nicht gespeichert.
- `loop all blocks in radius 20` umfasst über 30.000 Blöcke. Radius klein halten oder über Ticks verteilen.
- `every tick` vermeiden. Meist reicht ein Event oder `every 5 ticks`.
- Cooldown über Datum statt Countdown: `set {-cd::%uuid of player%} to now`, später `difference between {-cd::%uuid of player%} and now < 5 seconds`.

## Event-Übersicht

| Bereich | Events (nach `on`) |
|---|---|
| Spieler | `connect`, `join`, `first join`, `quit`, `kick`, `respawn`, `chat`, `command "/x"`, `jump`, `toggle sneak`, `toggle sprint`, `toggle flight`, `gamemode change`, `world change`, `level change`, `tool change`, `swap hand items`, `consume`, `resource pack response` |
| Blöcke | `break of …`, `place of …`, `click on …`, `block damage`, `physics`, `grow of …`, `burn`, `ignition`, `fade`, `form`, `spread`, `redstone`, `piston extend`, `pressure plate`, `sign change`, `harvest of …` |
| Items | `drop of …`, `pickup of …`, `craft of …`, `preparing craft of …`, `enchant`, `anvil prepare`, `item damage`, `item mend`, `smelt of …`, `brewing complete` |
| Inventar | `inventory open`, `inventory close`, `inventory click`, `inventory drag`, `inventory item move`, `inventory slot change` |
| Entities | `spawn of …`, `death of …`, `damage of … by …`, `heal of …`, `target`, `tame`, `breed`, `transform`, `shoot`, `projectile hit`, `teleport`, `mount`, `dismount`, `leash`, `entity potion effect` |
| Welt und Server | `load`, `unload`, `server start`, `server list ping`, `weather change`, `chunk load`, `chunk generate`, `world load`, `portal`, `explode`, `lightning strike`, `loot generate` |
| Zeit | `every 10 seconds`, `at 6:00`, `at 20:15 in real time` (alle drei ohne `on`) |

`on join` kommt, wenn der Spieler schon in der Welt ist. Zum Abweisen `on connect` nutzen.

## Eingebaute Funktionen

- Rechnen: `round`, `floor`, `ceil`, `abs`, `mod`, `sqrt`, `root`, `log`, `ln`, `exp`, `min`, `max`, `sum`, `mean`, `median`, `product`, `clamp(x, min, max)`, `sin`, `cos`, `tan`, `atan2`, `isNaN`
- Erzeugen: `location(x, y, z, world, yaw, pitch)`, `vector(x, y, z)`, `world("name")`, `player("name")`, `offlineplayer("name")`, `entity(uuid)`, `uuid("…")`, `date(2026, 1, 31)`, `rgb(r, g, b)`, `quaternion(…)`, `axisAngle(…)`
- Text: `concat(…)`, `formatNumber(1234.5)`, `toBase(255, 16)`, `fromBase("ff", 16)`

Winkelfunktionen rechnen in Grad. Zufall: `a random integer between 1 and 6`, `a random number between 0 and 1`.
