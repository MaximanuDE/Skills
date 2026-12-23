# SkBee: Text, Dialogs, Fastboard, Scoreboard

## Text components

For simple colored text, Skript itself is enough. SkBee is needed when a component is edited as an object: hover with an item, callbacks, translations, key names.

```
set {_t} to mini message from "<gold>[Teleport]"
add hover event showing "<gray>Click" to {_t}
add click event to run command "/spawn" to {_t}
send component {_t} to player

set {_t} to text component from "Show item"
set hover event of {_t} to hover event showing player's tool
```

- In `mini message from "…"`, `#` is doubled: `"<##ff8800>Orange"`.
- Other sources: `translate component of player's tool`, `keybind component of "key.jump"`, `json component from "…"`.
- Click actions: `click event to run command "/x"`, `to suggest command "/x "`, `to open url "https://…"`, `to copy "x" to clipboard`.
- Joining: `merge components {_m::*} joined with mini message from "<gray>, "`.
- Inserting placeholders safely: `mini message from "Hello <name>" with resolver("name", {_t})`. This way player text cannot inject tags.

Running code when a player clicks, without a dedicated command:

```
set {_t} to mini message from "<green>[Accept]"
create callback for {_t} with 1 use and with a duration of 30 seconds:
	send "Accepted" to player
send component {_t} to player
```

Components in other places: `component item name of {_item}`, `component custom name of {_item}`, `component lore of {_item}`, `component entity name of {_e}`, `component player list header of player`, `component join message`, `send actionbar component {_t} to player`, `send title component {_a} with subtitle {_b} to player for 3 seconds`.

## Dialogs (Minecraft 1.21.6+)

Real input windows that replace anvils, signs and chat prompts. Four kinds:

| Command | Purpose | Buttons |
|---|---|---|
| `open notice dialog to player:` | Notice | `action:` (one, default "OK") |
| `open confirmation dialog to player:` | Yes/no | `actions:` with exactly two |
| `open multi action dialog to player:` | Form or menu | `actions:` any number, `columns`, `exit_action:` |
| `open dialog list dialog to player:` | List of other dialogs | `dialogs`, `button_width`, `columns`, `exit_action:` |

Shared entries: `title` (required), `external_title`, `body:`, `inputs:`, `can_close_with_escape`, `after_action` (`"close"`, `"none"`, `"wait_for_response"`).

```
command /feedback:
	executable by: players
	trigger:
		open multi action dialog to player:
			title: "Feedback"
			body:
				add plain message body:
					contents: mini message from "<gray>What can we improve?"
					width: 250
			inputs:
				add text input:
					key: "message"
					label: "Message"
					max_length: 200
					multiline_max_lines: 5
					multiline_height: 80
				add number range input:
					key: "stars"
					label: "Stars"
					start: 1
					end: 5
					step: 1
				add boolean input:
					key: "contact"
					label: "May we contact you?"
					initial: true
				add single option input:
					key: "topic"
					label: "Topic"
					options:
						add options entry:
							id: "bug"
							display: "Bug"
							initial: true
						add options entry:
							id: "idea"
							display: "Idea"
			actions:
				add dynamic action button:
					label: "Submit"
					tooltip: "Submits the form"
					id: "mypack:feedback"
			exit_action:
				add static action button:
					label: "Cancel"

on custom click:
	if event-namespacedkey = "mypack:feedback":
		set {_msg} to string tag "message" of event-nbt
		send "Thanks: %{_msg}%" to player
```

| Button | Effect |
|---|---|
| `add static action button:` | `action:` is a click event, e.g. `click event to open url "…"` |
| `add dynamic action button:` | triggers `on custom click` with the `id` and all inputs as NBT, `additions` passes along custom NBT |
| `add dynamic run command action button:` | `template: "/msg $(name) $(text)"`, inputs are inserted by their `key` |
| `add callback action button:` | `trigger:` directly below it |

- Inputs come from the client: check length, number range and permissions again in `on custom click`.
- `key` may only contain letters, digits and `_`.
- Dialogs defined in a datapack are opened with `open dialog with id "mypack:rules" to player`. Close with `close dialogs of player`.
- Showing one before joining: open it in `on async player connection configure:` and wait there with `sleep thread for 1 tick` until there is an answer.

## Fastboard (sidebar)

Flicker-free and per player. `scoreboard` instead of `fastboard` is deprecated.

```
function board(p: player):
	set title of {_p}'s fastboard to "<gold><bold>My Server"
	set line 3 of {_p}'s fastboard to "<gray>Coins: <white>%{coins::%uuid of {_p}%}%"
	set line 2 of {_p}'s fastboard to " "
	set line 1 of {_p}'s fastboard to "<yellow>play.example.net"

on join:
	board(player)

every 1 second:
	loop all players:
		board(loop-player)
```

- Lines 1 to 15. Only setting changed lines again saves packets.
- From 1.20.4, a separate value on the right: `set line 1 of fastboard of player to "Coins:" and "<gold>250"`.
- `toggle fastboard of player off`, `clear fastboard of player`, `if fastboard of player is on:`, remove a line with `delete line 2 of player's fastboard`.

## Teams

Color and prefix above the head and in the tab list:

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

- Individually: `set team prefix of team of player to "[VIP] "`, `set team color of {_team} to blue`, `set team option name tag visibility of {_team} to never`.
- Fill teams directly with `add … to {_team}`. Changing `team entries` is deprecated.

## Objectives

```
set {_obj} to objective with id "kills" with criteria "dummy" named "Kills"
set display slot of {_obj} to player_list
set score of player for {_obj} to 10
set number format of {_obj} to "<gold>Top"
set scoreboard of player to a new scoreboard
```
