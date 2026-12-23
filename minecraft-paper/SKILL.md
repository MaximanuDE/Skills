---
name: minecraft-paper
description: Paper-Plugins für Minecraft-Server in Java oder Kotlin entwickeln, Stand Minecraft 26.4 und Java 25. Laden bei plugin.yml, paper-plugin.yml, JavaPlugin, Bukkit, Spigot, Folia, Brigadier-Befehlen, Adventure und MiniMessage, Events, Schedulern, PersistentDataContainer, Data Components, Inventar-GUIs, paperweight oder run-paper.
---

# Paper-Plugins

Stand: **Minecraft 26.4.1**, **Java 25**. Doku: https://docs.papermc.io, Javadoc: https://jd.papermc.io/paper/

## Versionen

- Seit 2026 zählt Minecraft nach Jahr: nach 1.21.11 kamen 26.1, 26.2, 26.3, 26.4. Eine Version „1.22“ gibt es nicht.
- API-Version ab 26.1: `26.4.1.build.+`. Bis 1.21.11: `1.21.11-R0.1-SNAPSHOT`.
- Ab 26.1 ist Java 25 Pflicht, ab 1.20.5 Java 21.
- Paper entwickelt sich eigenständig neben Spigot. Neue Paper-API gibt es auf Spigot nicht. Fragen, falls das Plugin auch dort laufen soll.

## Projekt

`build.gradle.kts`:

```kotlin
plugins {
    java
    id("xyz.jpenilla.run-paper") version "3.2.0" // Testserver: ./gradlew runServer
}

group = "net.example"
version = "1.0.0"

repositories {
    mavenCentral()
    maven("https://repo.papermc.io/repository/maven-public/")
}

dependencies {
    compileOnly("io.papermc.paper:paper-api:26.4.1.build.+")
}

java.toolchain.languageVersion = JavaLanguageVersion.of(25)

tasks {
    processResources {
        val props = mapOf("version" to version)
        inputs.properties(props)
        filesMatching("plugin.yml") { expand(props) }
    }
    runServer { minecraftVersion("26.4.1") }
}
```

`src/main/resources/plugin.yml`:

```yaml
name: Homes
version: ${version}
main: net.example.homes.HomesPlugin
api-version: '26.4'
description: Speichert Homes
softdepend: [Vault]
libraries:
  - com.zaxxer:HikariCP:7.1.0
permissions:
  homes.use:
    default: true
```

- `libraries` lädt Abhängigkeiten von Maven Central zur Laufzeit. Andernfalls mit dem Shadow-Plugin einpacken **und umbenennen** (`relocate`).
- `paper-plugin.yml` ist die neuere, noch experimentelle Alternative mit `bootstrapper`, `loader` und getrennten Classloadern. Nötig nur für Registry-Änderungen beim Start, etwa eigene Verzauberungen. Abhängigkeiten stehen dort unter `dependencies.server.<Name>` mit `load: BEFORE|AFTER|OMIT`, `required` und `join-classpath`. Ein Feld `commands` gibt es nicht.

## Hauptklasse

```java
public final class HomesPlugin extends JavaPlugin {
    @Override
    public void onEnable() {
        saveDefaultConfig();
        var homes = new HomeService(this);
        getServer().getPluginManager().registerEvents(new HomeListener(), this);
        getLifecycleManager().registerEventHandler(LifecycleEvents.COMMANDS,
            event -> event.registrar().register(HomeCommand.create(homes), "Teleportiert zum Home", List.of("h")));
    }

    @Override
    public void onDisable() {
        // offene Daten sichern, Verbindungen schließen
    }
}
```

Abhängigkeiten über den Konstruktor weiterreichen statt über ein statisches `getInstance()`. `/reload` nicht unterstützen: Server neu starten.

## Befehle (Brigadier)

```java
public final class HomeCommand {
    static LiteralCommandNode<CommandSourceStack> create(HomeService homes) {
        return Commands.literal("home")
            .requires(source -> source.getSender().hasPermission("homes.use"))
            .then(Commands.literal("set")
                .then(Commands.argument("name", StringArgumentType.word())
                    .executes(ctx -> {
                        if (!(ctx.getSource().getExecutor() instanceof Player player)) return 0;
                        homes.set(player, StringArgumentType.getString(ctx, "name"));
                        player.sendRichMessage("<green>Home gespeichert");
                        return Command.SINGLE_SUCCESS;
                    })))
            .then(Commands.argument("name", StringArgumentType.word())
                .suggests((ctx, builder) -> {
                    if (ctx.getSource().getExecutor() instanceof Player player) {
                        homes.names(player).stream()
                            .filter(n -> n.startsWith(builder.getRemainingLowerCase()))
                            .forEach(builder::suggest);
                    }
                    return builder.buildFuture();
                })
                .executes(ctx -> { /* teleportieren */ return Command.SINGLE_SUCCESS; }))
            .build();
    }
}
```

- `getSender()` hat den Befehl geschickt, `getExecutor()` führt ihn aus (`/execute as`).
- Minecraft-Typen über `ArgumentTypes`: `player()`, `players()`, `entity()`, `blockPosition()`, `itemStack()`, `world()`, `component()`, `key()`, `time()`. Selektoren liefern einen Resolver:

```java
var targets = ctx.getArgument("targets", PlayerSelectorArgumentResolver.class).resolve(ctx.getSource());
```

- Einfache Befehle: `BasicCommand` implementieren und in `onEnable` mit `registerCommand("spawn", new SpawnCommand())` anmelden.
- So registrierte Befehle stehen **nicht** in `plugin.yml`. `getCommand("x").setExecutor(…)` ist der alte Weg.

## Events

```java
public final class HomeListener implements Listener {
    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onBreak(BlockBreakEvent event) {
        if (!event.getPlayer().hasPermission("build")) event.setCancelled(true);
    }
}
```

- Reihenfolge: `LOWEST` → `HIGHEST` → `MONITOR`. In `MONITOR` nur beobachten, nichts ändern.
- `PlayerInteractEvent` kommt für beide Hände: `event.getHand() == EquipmentSlot.HAND` prüfen.
- `PlayerMoveEvent` feuert ständig. Mit `event.hasChangedBlock()` früh aussteigen.
- `AsyncChatEvent` und `AsyncPlayerPreLoginEvent` laufen **nicht** auf dem Hauptthread.
- Eigenes Event: von `Event` ableiten, `HandlerList` samt statischem `getHandlerList()`, auslösen mit `callEvent()`.

## Text (Adventure)

Nie `ChatColor`, `§` oder `String`-Varianten wie `setDisplayName` verwenden.

```java
player.sendMessage(Component.text("Hallo ", NamedTextColor.GREEN).append(player.displayName()));
player.sendRichMessage("<gold>Willkommen <name>", Placeholder.component("name", player.displayName()));
player.showTitle(Title.title(Component.text("Los!"), Component.empty()));
player.sendActionBar(MiniMessage.miniMessage().deserialize("<gradient:red:gold>Combo"));

@EventHandler
public void onChat(AsyncChatEvent event) {
    event.renderer(ChatRenderer.viewerUnaware((source, name, message) ->
        Component.textOfChildren(name, Component.text(": ", NamedTextColor.GRAY), message)));
}
```

Eingaben von Spielern immer mit `Placeholder.unparsed(…)` einsetzen, sonst schleusen sie Tags ein. Reiner Text: `PlainTextComponentSerializer.plainText().serialize(component)`.

## Items

```java
static final NamespacedKey ID = new NamespacedKey("homes", "item_id");

ItemStack item = ItemStack.of(Material.DIAMOND_SWORD);
item.setData(DataComponentTypes.ITEM_NAME, Component.text("Klinge", NamedTextColor.RED));
item.setData(DataComponentTypes.LORE, ItemLore.lore(List.of(Component.text("Scharf"))));
item.setData(DataComponentTypes.ITEM_MODEL, Key.key("homes", "blade"));
item.setData(DataComponentTypes.MAX_STACK_SIZE, 1);
item.unsetData(DataComponentTypes.TOOL);
item.editPersistentDataContainer(pdc -> pdc.set(ID, PersistentDataType.STRING, "blade"));

boolean isBlade = "blade".equals(item.getPersistentDataContainer().get(ID, PersistentDataType.STRING));
```

- `setData` setzt, `unsetData` entfernt auch den Standard des Materials, `resetData` stellt ihn her.
- `getItemMeta()` liefert eine Kopie. Nur mit `item.editMeta(meta -> …)` ändern.
- Eigene Items am PDC erkennen, nie an Name oder Lore.
- PDC gibt es auch an Entities, Chunks, Welten und Tile-Entities. Bei Letzteren danach `state.update()`.

## Inventar-GUI

Über einen eigenen `InventoryHolder` erkennen, nicht über den Titel:

```java
public final class ShopMenu implements InventoryHolder {
    private final Inventory inventory;

    ShopMenu(Plugin plugin) {
        inventory = plugin.getServer().createInventory(this, 27, Component.text("Shop"));
        inventory.setItem(13, ItemStack.of(Material.EMERALD));
    }

    @Override public Inventory getInventory() { return inventory; }
}

@EventHandler
public void onClick(InventoryClickEvent event) {
    if (!(event.getInventory().getHolder(false) instanceof ShopMenu)) return;
    event.setCancelled(true);
    if (event.getRawSlot() == 13) { /* kaufen */ }
}
```

Auch `InventoryDragEvent` abbrechen. Im Klick-Event ein Inventar nur einen Tick später öffnen oder schließen.
Echte Amboss- oder Werkbankfenster: `MenuType.ANVIL.builder().title(…).build(player).open()`.

## Zeit und Threads

20 Ticks sind eine Sekunde, ein Tick hat 50 ms.

```java
var scheduler = getServer().getScheduler();
scheduler.runTaskLater(this, () -> player.sendMessage(Component.text("Hi")), 20);
scheduler.runTaskTimer(this, task -> { if (done()) task.cancel(); }, 0, 20);

UUID id = player.getUniqueId();
scheduler.runTaskAsynchronously(this, () -> {
    var data = database.load(id);                       // Datei, Datenbank, HTTP
    scheduler.runTask(this, () -> apply(id, data));     // Welt, Spieler, Inventar
});
```

- Auf dem Hauptthread nie auf Datei, Datenbank oder Netz warten. Außerhalb des Hauptthreads nie Welt oder Entities anfassen.
- Chunks: `world.getChunkAtAsync(…)`, Teleport: `player.teleportAsync(…)`.
- Spieler nie als `Player` in Maps halten, sondern als `UUID`, und bei `PlayerQuitEvent` aufräumen.

### Folia

Folia hat keinen Hauptthread. Diese Scheduler funktionieren auf Paper und Folia:

| Scheduler | Wofür |
|---|---|
| `entity.getScheduler()` | alles an einer Entity |
| `server.getRegionScheduler()` | Blöcke an einem Ort |
| `server.getGlobalRegionScheduler()` | Zeit, Wetter, Allgemeines |
| `server.getAsyncScheduler()` | Ein- und Ausgabe |

In `plugin.yml` `folia-supported: true` setzen, erst wenn wirklich alles umgestellt ist.

## Konfiguration und Daten

- `getConfig().getInt("max-homes", 3)`, neu laden mit `reloadConfig()`. Werte einmal in ein Record einlesen statt überall abzufragen.
- Kleine Daten: YAML in `getDataFolder()`. Viele Spieler: SQLite oder MariaDB mit HikariCP und `PreparedStatement`.

## Weitere API

- Registries: `RegistryAccess.registryAccess().getRegistry(RegistryKey.ENCHANTMENT)`.
- Rezepte: `ShapedRecipe` mit `NamespacedKey`, dann `server.addRecipe(recipe)`.
- Displays: `world.spawn(loc, TextDisplay.class, d -> d.text(Component.text("Hi")))`. Alles vor dem Sichtbarwerden im Lambda setzen.
- Interne Klassen (NMS): Gradle-Plugin `io.papermc.paperweight.userdev` mit `paperweight.paperDevBundle("26.4.1.build.+")` statt `paper-api`. Bricht bei jeder Version, also nur, wenn die API nicht reicht.

## Prüfliste

- [ ] Kein `ChatColor`, kein `§`, kein `new ItemStack(…)` ohne Grund
- [ ] Kein Blockieren auf dem Hauptthread
- [ ] Rechte bei jedem Befehl, Eingaben geprüft
- [ ] Alles in `onDisable` aufgeräumt
- [ ] Mit `./gradlew runServer` gestartet und das Log ohne Fehler
