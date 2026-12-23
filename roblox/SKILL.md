---
name: roblox
description: Roblox-Spiele mit Luau entwickeln, Stand Ende 2026. Laden bei Roblox Studio, Luau-Code, RemoteEvents, DataStores, ModuleScripts, RunContext, TweenService, Humanoid, GUIs, Rojo, Wally, Anti-Exploit, Matchmaking oder Monetarisierung.
---

# Roblox und Luau

Doku: https://create.roblox.com/docs, Sprache: https://luau.org

## Grundsätze

1. **Der Server entscheidet.** Der Client gehört dem Spieler und kann alles fälschen.
2. **`task` statt alter Globals:** `task.wait`, `task.spawn`, `task.delay`, `task.defer`. `wait`, `spawn` und `delay` sind veraltet.
3. **Typen einschalten:** `--!strict` in die erste Zeile.
4. **Wenige Skripte, viele Module:** ein Einstieg für den Server, einer für den Client.

## Aufbau

| Ort | Inhalt | Sichtbar für |
|---|---|---|
| `ServerScriptService` | Server-Skript und Server-Module | Server |
| `ServerStorage` | Vorlagen, Karten | Server |
| `ReplicatedStorage` | gemeinsame Module, Remotes, Client-Skript mit `RunContext = Client` | beide |
| `StarterGui` | Oberflächen, werden in `PlayerGui` kopiert | Client |
| `StarterPlayerScripts` | Alternative für Client-Skripte | Client |
| `Workspace` | sichtbare Welt | beide |

Alles in `ReplicatedStorage` kann ein Angreifer lesen. Geheimes gehört in `ServerStorage` oder `ServerScriptService`.

```luau
--!strict
-- ServerScriptService/Main (Script)
local services = script.Parent.Services
local modules = {}

for _, module in services:GetChildren() do
	if module:IsA("ModuleScript") then
		table.insert(modules, require(module) :: any)
	end
end

for _, module in modules do
	if module.start then
		task.spawn(module.start)
	end
end
```

## Luau

```luau
--!strict
export type Item = {
	id: string,
	price: number,
	tags: { string }?,
}

type Result<T> = { ok: true, value: T } | { ok: false, error: string }

local function find(items: { Item }, id: string): Item?
	for _, item in items do -- pairs/ipairs sind unnötig
		if item.id == id then
			return item
		end
	end
	return nil
end

local function describe(item: Item): string
	local label = if item.price > 100 then "teuer" else "günstig"
	return `{item.id} kostet {item.price} ({label})`
end

local total = 0
total += 5
```

- Neu in der Sprache: `const NAME = 5` für unveränderliche Bindungen, `if local x = f() then`, `export function` in Modulen, nur lesbare Felder `{ read name: string }`. `const` ist in der Roblox-Doku beschrieben. Bei den übrigen in Studio kurz testen, ob sie schon freigeschaltet sind.
- Tabellen: `table.clone` (flach), `table.freeze`, `table.find`, `table.insert`, `#liste`. Eine Liste hat keine Lücken.
- Fehler abfangen: `local ok, result = pcall(function() return risky() end)`.
- `==` vergleicht Tabellen nach Identität, nicht nach Inhalt.

### Klassen

```luau
local Counter = {}
Counter.__index = Counter

export type Counter = setmetatable<{ value: number }, typeof(Counter)>

function Counter.new(start: number): Counter
	return setmetatable({ value = start }, Counter)
end

function Counter.add(self: Counter, amount: number)
	self.value += amount
end

return Counter
```

## Client und Server

```luau
-- Server
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local buyItem = ReplicatedStorage.Remotes.BuyItem :: RemoteEvent
local lastCall: { [Player]: number } = {}

buyItem.OnServerEvent:Connect(function(player: Player, itemId: unknown)
	if typeof(itemId) ~= "string" then return end

	local now = os.clock()
	if now - (lastCall[player] or 0) < 0.2 then return end
	lastCall[player] = now

	local item = Shop.items[itemId]
	if not item then return end
	if not Wallet.trySpend(player, item.price) then return end
	Inventory.add(player, item.id)
end)

game:GetService("Players").PlayerRemoving:Connect(function(player)
	lastCall[player] = nil
end)
```

Jedes Remote prüft: **Typ, Bereich, Besitz, Entfernung, Häufigkeit**. Der Client schickt Absichten („kaufe X“), nie Ergebnisse („ich habe 500 Münzen“).

- Zahlen auf NaN prüfen: `n ~= n`. NaN rutscht durch `<` und `>`.
- `RemoteFunction` nur vom Client zum Server. `InvokeClient` kann den Server für immer warten lassen.
- `UnreliableRemoteEvent` für häufige, verzichtbare Daten wie Effekte.
- `Instance`-Argumente können `nil` oder fremde Objekte sein.
- Teile, deren **Network Owner** der Client ist, kann er frei bewegen. Wichtige Teile mit `part:SetNetworkOwner(nil)` beim Server halten.
- Neu: `Workspace.AuthorityMode = Server` lässt den Server Bewegung und Physik bestimmen, der Client sagt nur vorher. Simulationscode läuft dann in `RunService:BindToSimulation`. Der Modus schaltet weitere Einstellungen um (Streaming, Deferred Signals, feste Simulation), deshalb am Projektanfang entscheiden.

Bei **Deferred Signals** laufen Handler erst am Ende des Abschnitts. Nicht darauf bauen, dass ein Handler sofort nach `:Fire()` fertig ist.

## Daten speichern

```luau
--!strict
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local store = DataStoreService:GetDataStore("PlayerData_v1")

type Data = { coins: number }
local sessions: { [Player]: Data } = {}

local function retry<T>(fn: () -> T): (boolean, T | string)
	local lastError = ""
	for attempt = 1, 5 do
		local ok, result = pcall(fn)
		if ok then
			return true, result
		end
		lastError = tostring(result)
		task.wait(2 ^ attempt * (0.5 + math.random() / 2))
	end
	return false, lastError
end

local function load(player: Player)
	local ok, result = retry(function()
		return store:GetAsync(`player_{player.UserId}`)
	end)
	if not ok then
		player:Kick("Daten konnten nicht geladen werden. Bitte später erneut versuchen.")
		return
	end
	sessions[player] = (result or { coins = 0 }) :: Data
end

local function save(player: Player)
	local data = sessions[player]
	if not data then return end
	retry(function()
		return store:UpdateAsync(`player_{player.UserId}`, function()
			return data
		end)
	end)
end

Players.PlayerAdded:Connect(load)
for _, player in Players:GetPlayers() do
	task.spawn(load, player)
end

Players.PlayerRemoving:Connect(function(player)
	save(player)
	sessions[player] = nil
end)

game:BindToClose(function()
	local open = 0
	for player in sessions do
		open += 1
		task.spawn(function()
			save(player)
			open -= 1
		end)
	end
	while open > 0 do
		task.wait()
	end
end)
```

- **Schlägt das Laden fehl, nie mit Startwerten weiterspielen**: sonst überschreibt das Speichern den echten Stand.
- Zwei Server können denselben Spieler kurz gleichzeitig haben. Für ernsthafte Spiele eine Bibliothek mit Sitzungssperre nehmen, z. B. ProfileStore.
- Zusätzlich alle paar Minuten speichern, pro Spieler zeitlich versetzt.
- `UserId` als Schlüssel, nie den Namen. Bei Änderungen am Aufbau eine Versionsnummer mitspeichern.

| Grenze | Wert |
|---|---|
| Name, Schlüssel, Scope | je 50 Zeichen |
| Wert pro Schlüssel | 4.194.304 Zeichen |
| Lesen pro Minute (ganzes Spiel) | 300 + 40 je Spieler |
| Schreiben pro Minute (ganzes Spiel) | 300 + 20 je Spieler |
| Durchsatz je Schlüssel | 25 MB lesen, 4 MB schreiben pro Minute |
| Speicher | 500 MB + 1 MB je Spieler, der je da war |

`UpdateAsync` zählt als Lesen **und** Schreiben. Kurzlebiges wie Warteschlangen gehört in `MemoryStoreService`, Nachrichten zwischen Servern in `MessagingService`. Bestenlisten: `GetOrderedDataStore`, nur ganze Zahlen.

## Verkauf

- Developer Products werden **nur** in `MarketplaceService.ProcessReceipt` gutgeschrieben. Kauf mit `PurchaseId` speichern und erst nach erfolgreichem Speichern `PurchaseGranted` zurückgeben, sonst `NotProcessedYet`.
- `ProcessReceipt` darf nur an einer Stelle gesetzt werden.
- Game Passes: `UserOwnsGamePassAsync` auf dem Server, in `pcall`.

## Welt, Bewegung, Oberfläche

```luau
local TweenService = game:GetService("TweenService")
TweenService:Create(door, TweenInfo.new(0.5, Enum.EasingStyle.Quad), { CFrame = door.CFrame * CFrame.new(0, 8, 0) }):Play()

local params = RaycastParams.new()
params.FilterType = Enum.RaycastFilterType.Exclude
params.FilterDescendantsInstances = { character }
local hit = workspace:Raycast(origin, direction.Unit * 100, params)
```

- Ganze Modelle mit `model:PivotTo(cframe)` bewegen.
- `workspace:GetPartBoundsInBox` und `Raycast` sind verlässlicher als `Touched`. Bei `Touched` den Spieler über `Players:GetPlayerFromCharacter(hit.Parent)` finden und einen Cooldown setzen.
- Eingaben: Input Action System (`InputAction`, `InputBinding`) für Tastatur, Gamepad und Touch zugleich.
- Mit **StreamingEnabled** fehlen beim Client ferne Teile. Im Client `WaitForChild` mit Zeitgrenze oder `CollectionService`-Tags verwenden, statt Pfade fest anzunehmen.
- UI-Größen mit `Scale` und `UIAspectRatioConstraint`, `UIListLayout` zum Anordnen. Auf Handygrößen testen.
- Text von Spielern immer mit `TextService:FilterStringAsync` filtern, bevor andere ihn sehen. Das ist Pflicht.

## Leistung und Aufräumen

- Verbindungen lösen: `connection:Disconnect()` oder Objekt mit `:Destroy()` entfernen. Spielerbezogene Tabellen in `PlayerRemoving` leeren.
- Kein `while true do task.wait() end` für etwas, das ein Event oder `GetPropertyChangedSignal` meldet.
- Alle Eigenschaften setzen, `Parent` zuletzt.
- Vor dem Optimieren mit dem MicroProfiler (Strg+F6) messen. Rechenlast: `--!native` oder Parallel Luau mit Actors.

## Entwickeln außerhalb von Studio

| Werkzeug | Zweck |
|---|---|
| Rojo 7.7 | Dateien mit Studio abgleichen, `rojo serve` |
| Rokit | Werkzeugversionen pro Projekt |
| Wally | Pakete |
| StyLua, Selene | Formatieren, Prüfen |
| Lune, Lute | Luau außerhalb von Roblox ausführen |

`default.project.json`:

```json
{
  "name": "MyGame",
  "tree": {
    "$className": "DataModel",
    "ServerScriptService": {"Server": {"$path": "src/server"}},
    "ReplicatedStorage": {"Shared": {"$path": "src/shared"}},
    "StarterPlayer": {"StarterPlayerScripts": {"Client": {"$path": "src/client"}}}
  }
}
```

Dateinamen: `x.server.luau` wird ein Script, `x.client.luau` ein LocalScript, `x.luau` ein ModuleScript, `init.luau` macht aus dem Ordner selbst ein Modul.
