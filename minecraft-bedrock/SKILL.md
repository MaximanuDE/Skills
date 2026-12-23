---
name: minecraft-bedrock
description: Add-ons für die Minecraft Bedrock Edition entwickeln, Stand 1.26.70 und Script API 2.12. Laden bei Behavior Pack, Resource Pack, manifest.json mit format_version, @minecraft/server, @minecraft/server-ui, eigenen Items, Blöcken und Entities als JSON, Custom Components, Molang oder .mcaddon.
---

# Bedrock-Add-ons

Stand: **Bedrock 1.26.70**, `@minecraft/server` **2.12.0**, `@minecraft/server-ui` **2.4.0**. Doku: https://learn.microsoft.com/minecraft/creator/

Bedrock ist nicht Java: Datapack-Formate, Java-Befehle und Bukkit gelten hier nicht. Die Script API 2.x ist stabil und braucht **keinen** experimentellen Schalter; nur Versionen mit `-beta` verlangen „Beta APIs“.

## Aufbau

```
behavior_pack/                resource_pack/
├── manifest.json             ├── manifest.json
├── pack_icon.png             ├── blocks.json
├── scripts/main.js           ├── textures/item_texture.json
├── items/*.json              ├── textures/terrain_texture.json
├── blocks/*.json             ├── textures/items/*.png
├── entities/*.json           ├── entity/*.json
├── recipes/*.json            ├── models/entity/*.geo.json
├── loot_tables/              ├── animations/
├── spawn_rules/              ├── render_controllers/
└── functions/*.mcfunction    └── texts/de_DE.lang
```

Zum Entwickeln in `com.mojang/development_behavior_packs` und `development_resource_packs` legen. Beide Ordner zusammen gezippt mit der Endung `.mcaddon` ergeben die Datei zum Weitergeben.

`behavior_pack/manifest.json`:

```json
{
  "format_version": 2,
  "header": {
    "name": "Mein Add-on",
    "description": "Beispiel",
    "uuid": "00000000-0000-4000-8000-000000000001",
    "version": [1, 0, 0],
    "min_engine_version": [1, 26, 70]
  },
  "modules": [
    {"type": "data", "uuid": "00000000-0000-4000-8000-000000000002", "version": [1, 0, 0]},
    {"type": "script", "language": "javascript", "entry": "scripts/main.js", "uuid": "00000000-0000-4000-8000-000000000003", "version": [1, 0, 0]}
  ],
  "dependencies": [
    {"module_name": "@minecraft/server", "version": "2.12.0"},
    {"module_name": "@minecraft/server-ui", "version": "2.4.0"},
    {"uuid": "00000000-0000-4000-8000-000000000011", "version": [1, 0, 0]}
  ]
}
```

Jede UUID neu erzeugen, keine doppelt verwenden. Die letzte Abhängigkeit verweist auf die Header-UUID des Resource Packs, dessen Modul den Typ `resources` hat.

## TypeScript

```bash
npm i -D typescript @minecraft/server@2.12.0 @minecraft/server-ui@2.4.0
```

Die Pakete enthalten nur Typen. Ihre Version muss zum Manifest passen. Nach JavaScript übersetzen oder bündeln, der Einstieg bleibt `scripts/main.js`.

## Script API

### Reihenfolge beim Start

```ts
import {
  CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus, Player, system, world,
} from "@minecraft/server";

system.beforeEvents.startup.subscribe((event) => {
  // Nur hier: Komponenten und Befehle anmelden. Die Welt existiert noch nicht.
  event.itemComponentRegistry.registerCustomComponent("mypack:heal", {
    onConsume(use, { params }) {
      const { amount } = params as { amount: number };
      const health = use.source.getComponent("minecraft:health");
      health?.setCurrentValue(Math.min(health.effectiveMax, health.currentValue + amount));
    },
  });

  event.customCommandRegistry.registerCommand(
    {
      name: "mypack:coins",
      description: "Zeigt oder setzt Coins",
      permissionLevel: CommandPermissionLevel.Any,
      optionalParameters: [{ name: "amount", type: CustomCommandParamType.Integer }],
    },
    (origin, amount?: number) => {
      const player = origin.sourceEntity;
      if (!(player instanceof Player)) return { status: CustomCommandStatus.Failure, message: "Nur für Spieler" };
      system.run(() => {
        if (amount !== undefined) player.setDynamicProperty("mypack:coins", amount);
        player.sendMessage(`Coins: ${player.getDynamicProperty("mypack:coins") ?? 0}`);
      });
      return { status: CustomCommandStatus.Success };
    },
  );
});

world.afterEvents.worldLoad.subscribe(() => {
  world.sendMessage("Add-on geladen");
});
```

Seit 2.0 läuft das Skript **vor** dem Laden der Welt. Auf oberster Ebene darf man Events abonnieren, aber nicht `world.getDimension(…)`, `getAllPlayers()` oder Dynamic Properties benutzen.

### Vorher und nachher

- `world.beforeEvents.*` kann mit `event.cancel = true` abbrechen, ist aber schreibgeschützt. Änderungen an der Welt in `system.run(() => …)` packen. Dasselbe gilt in Befehls-Callbacks.
- `world.afterEvents.*` darf alles ändern, aber nichts mehr verhindern.

```ts
world.beforeEvents.playerBreakBlock.subscribe((event) => {
  if (event.block.typeId !== "minecraft:diamond_ore") return;
  event.cancel = true;
  const { player } = event;
  system.run(() => player.sendMessage("Hier nicht abbauen"));
});
```

### Zeit

`system.runTimeout(fn, 20)`, `system.runInterval(fn, 20)`, `system.clearRun(id)`, `await system.waitTicks(20)`. 20 Ticks sind eine Sekunde. Lange Arbeit als Generator mit `system.runJob` über Ticks verteilen, sonst bricht der Watchdog ab.

### Speichern

`setDynamicProperty` an `world`, Spielern, Entities und nicht stapelbaren Items. Werte: Zahl, Boolean, Text, Vektor. Objekte als JSON-Text. Schlüssel mit eigenem Präfix.

### Oft falsch gemacht

- `entity.isValid` ist eine Eigenschaft, keine Methode. Vor Zugriffen nach einer Wartezeit prüfen.
- `runCommandAsync` gibt es nicht mehr, `runCommand` arbeitet sofort. Meist ist die passende API-Methode besser.
- `applyKnockback({ x, z }, verticalStrength)` nimmt einen Vektor.
- `getBlock()` liefert `undefined`, wenn der Chunk nicht geladen ist.
- Kein `fetch`, kein Dateizugriff, kein Node.js. HTTP nur über `@minecraft/server-net` auf dem Dedicated Server.
- `itemStack` ist eine Kopie: nach Änderungen mit `container.setItem(slot, item)` zurückschreiben.

### Oberflächen

```ts
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";

export async function openMenu(player: Player) {
  const result = await new ActionFormData()
    .title("Menü").body("Was möchtest du?")
    .button("Teleport", "textures/items/ender_pearl")
    .button("Einstellungen")
    .show(player);
  if (result.canceled) return;
  if (result.selection === 1) await openSettings(player);
}

async function openSettings(player: Player) {
  const result = await new ModalFormData()
    .title("Einstellungen")
    .textField("Name", "Alex")
    .slider("Lautstärke", 0, 10, { defaultValue: 5, valueStep: 1 })
    .toggle("Musik", { defaultValue: true })
    .submitButton("Speichern")
    .show(player);
  if (result.canceled || !result.formValues) return;
  const [name, volume, music] = result.formValues;
}
```

- Ist noch ein Chat offen, endet `show` mit `cancelationReason` `UserBusy`. Dann kurz warten und erneut versuchen.
- `CustomForm` und `MessageBox` können ihre Inhalte live ändern: Werte als `ObservableString`, `ObservableNumber` oder `ObservableBoolean` übergeben.

## Items

```json
{
  "format_version": "1.26.50",
  "minecraft:item": {
    "description": {"identifier": "mypack:apple_pie", "menu_category": {"category": "nature"}},
    "components": {
      "minecraft:icon": "mypack_apple_pie",
      "minecraft:display_name": {"value": "item.mypack:apple_pie"},
      "minecraft:max_stack_size": 16,
      "minecraft:food": {"nutrition": 6, "saturation_modifier": 0.6, "can_always_eat": true},
      "minecraft:use_modifiers": {"use_duration": 1.6, "movement_modifier": 0.35},
      "minecraft:use_animation": "eat",
      "mypack:heal": {"amount": 4}
    }
  }
}
```

- Eigene Komponenten stehen direkt unter `components`, ihre Werte kommen im zweiten Parameter als `params` an. Der alte Block `minecraft:custom_components` ist veraltet.
- Bild in `textures/item_texture.json`: `{"resource_pack_name": "mypack", "texture_name": "atlas.items", "texture_data": {"mypack_apple_pie": {"textures": "textures/items/apple_pie"}}}`.
- Name in `texts/de_DE.lang`: `item.mypack:apple_pie=Apfelkuchen`.

## Blöcke

```json
{
  "format_version": "1.26.50",
  "minecraft:block": {
    "description": {
      "identifier": "mypack:lamp",
      "menu_category": {"category": "construction"},
      "states": {"mypack:lit": [false, true]}
    },
    "components": {
      "minecraft:destructible_by_mining": {"seconds_to_destroy": 1.5},
      "minecraft:geometry": "minecraft:geometry.full_block",
      "minecraft:material_instances": {"*": {"texture": "mypack_lamp"}},
      "mypack:toggle": {}
    },
    "permutations": [
      {"condition": "q.block_state('mypack:lit') == true", "components": {"minecraft:light_emission": 15}}
    ]
  }
}
```

Im Skript: `block.setPermutation(block.permutation.withState("mypack:lit", true))`. Callbacks für Blöcke: `onPlace`, `onPlayerInteract`, `onPlayerBreak`, `onStepOn`, `onTick` (mit `minecraft:tick`), `onRandomTick`, `beforeOnPlayerPlace`, `onRedstoneUpdate`.

## Entities

- Verhalten im Behavior Pack (`minecraft:entity`): `description`, `component_groups`, `components`, `events`. Aussehen im Resource Pack (`minecraft:client_entity`).
- `component_groups` an- und abschalten mit Events (`add`, `remove`), im Skript `entity.triggerEvent("mypack:rage")`.
- KI besteht aus `minecraft:behavior.*`. Kleinere `priority` gewinnt.
- Ab `format_version` 1.26.50 prüft das Spiel Entities streng: Unbekannte Felder sind Fehler statt stiller Warnungen.

## Fehler suchen

- Content Log in den Einstellungen unter „Creator“ einschalten. Dort stehen JSON- und Skriptfehler.
- `/reload` lädt Skripte und Funktionen neu. Neue Items, Blöcke und Entities brauchen einen Neustart der Welt.
- Beim Weitergeben `version` im Manifest erhöhen, sonst behalten Geräte die alte Fassung.
- Vorlagen von Mojang: https://github.com/Mojang/bedrock-samples
