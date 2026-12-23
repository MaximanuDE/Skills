---
name: minecraft-paper
description: Develop Paper plugins for Minecraft servers in Java or Kotlin, current as of Minecraft 26.4 and Java 25. Load when working with plugin.yml, paper-plugin.yml, JavaPlugin, Bukkit, Spigot, Folia, Brigadier commands, Adventure and MiniMessage, events, schedulers, PersistentDataContainer, data components, inventory GUIs, paperweight or run-paper.
---

# Paper plugins

As of: **Minecraft 26.4.1**, **Java 25**. Docs: https://docs.papermc.io, Javadoc: https://jd.papermc.io/paper/

## Versions

- Since 2026, Minecraft versions are numbered by year: 1.21.11 was followed by 26.1, 26.2, 26.3, 26.4. There is no version "1.22".
- API version from 26.1: `26.4.1.build.+`. Up to 1.21.11: `1.21.11-R0.1-SNAPSHOT`.
- Java 25 is required from 26.1, Java 21 from 1.20.5.
- Paper is developed independently of Spigot. New Paper API does not exist on Spigot. Ask if the plugin should also run there.

## Project

`build.gradle.kts`:

```kotlin
plugins {
    java
    id("xyz.jpenilla.run-paper") version "3.2.0" // Test server: ./gradlew runServer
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
description: Stores homes
softdepend: [Vault]
libraries:
  - com.zaxxer:HikariCP:7.1.0
permissions:
  homes.use:
    default: true
```

- `libraries` loads dependencies from Maven Central at runtime. Otherwise bundle them with the Shadow plugin **and relocate them** (`relocate`).
- `paper-plugin.yml` is the newer, still experimental alternative with `bootstrapper`, `loader` and separate classloaders. It is only needed for registry changes at startup, such as custom enchantments. Dependencies go under `dependencies.server.<Name>` with `load: BEFORE|AFTER|OMIT`, `required` and `join-classpath`. There is no `commands` field.

## Main class

```java
public final class HomesPlugin extends JavaPlugin {
    @Override
    public void onEnable() {
        saveDefaultConfig();
        var homes = new HomeService(this);
        getServer().getPluginManager().registerEvents(new HomeListener(), this);
        getLifecycleManager().registerEventHandler(LifecycleEvents.COMMANDS,
            event -> event.registrar().register(HomeCommand.create(homes), "Teleports to a home", List.of("h")));
    }

    @Override
    public void onDisable() {
        // save pending data, close connections
    }
}
```

Pass dependencies through the constructor instead of using a static `getInstance()`. Do not support `/reload`: restart the server.

## Commands (Brigadier)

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
                        player.sendRichMessage("<green>Home saved");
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
                .executes(ctx -> { /* teleport */ return Command.SINGLE_SUCCESS; }))
            .build();
    }
}
```

- `getSender()` sent the command, `getExecutor()` executes it (`/execute as`).
- Minecraft types via `ArgumentTypes`: `player()`, `players()`, `entity()`, `blockPosition()`, `itemStack()`, `world()`, `component()`, `key()`, `time()`. Selectors return a resolver:

```java
var targets = ctx.getArgument("targets", PlayerSelectorArgumentResolver.class).resolve(ctx.getSource());
```

- Simple commands: implement `BasicCommand` and register it in `onEnable` with `registerCommand("spawn", new SpawnCommand())`.
- Commands registered this way do **not** go in `plugin.yml`. `getCommand("x").setExecutor(…)` is the old way.

## Events

```java
public final class HomeListener implements Listener {
    @EventHandler(priority = EventPriority.HIGH, ignoreCancelled = true)
    public void onBreak(BlockBreakEvent event) {
        if (!event.getPlayer().hasPermission("build")) event.setCancelled(true);
    }
}
```

- Order: `LOWEST` → `HIGHEST` → `MONITOR`. In `MONITOR`, only observe and change nothing.
- `PlayerInteractEvent` fires for both hands: check `event.getHand() == EquipmentSlot.HAND`.
- `PlayerMoveEvent` fires constantly. Exit early with `event.hasChangedBlock()`.
- `AsyncChatEvent` and `AsyncPlayerPreLoginEvent` do **not** run on the main thread.
- Custom event: extend `Event`, add a `HandlerList` with a static `getHandlerList()`, fire it with `callEvent()`.

## Text (Adventure)

Never use `ChatColor`, `§` or `String` variants such as `setDisplayName`.

```java
player.sendMessage(Component.text("Hello ", NamedTextColor.GREEN).append(player.displayName()));
player.sendRichMessage("<gold>Welcome <name>", Placeholder.component("name", player.displayName()));
player.showTitle(Title.title(Component.text("Go!"), Component.empty()));
player.sendActionBar(MiniMessage.miniMessage().deserialize("<gradient:red:gold>Combo"));

@EventHandler
public void onChat(AsyncChatEvent event) {
    event.renderer(ChatRenderer.viewerUnaware((source, name, message) ->
        Component.textOfChildren(name, Component.text(": ", NamedTextColor.GRAY), message)));
}
```

Always insert player input with `Placeholder.unparsed(…)`, otherwise players can inject tags. Plain text: `PlainTextComponentSerializer.plainText().serialize(component)`.

## Items

```java
static final NamespacedKey ID = new NamespacedKey("homes", "item_id");

ItemStack item = ItemStack.of(Material.DIAMOND_SWORD);
item.setData(DataComponentTypes.ITEM_NAME, Component.text("Blade", NamedTextColor.RED));
item.setData(DataComponentTypes.LORE, ItemLore.lore(List.of(Component.text("Sharp"))));
item.setData(DataComponentTypes.ITEM_MODEL, Key.key("homes", "blade"));
item.setData(DataComponentTypes.MAX_STACK_SIZE, 1);
item.unsetData(DataComponentTypes.TOOL);
item.editPersistentDataContainer(pdc -> pdc.set(ID, PersistentDataType.STRING, "blade"));

boolean isBlade = "blade".equals(item.getPersistentDataContainer().get(ID, PersistentDataType.STRING));
```

- `setData` sets a value, `unsetData` also removes the material's default, `resetData` restores it.
- `getItemMeta()` returns a copy. Only modify it with `item.editMeta(meta -> …)`.
- Identify custom items by PDC, never by name or lore.
- PDC is also available on entities, chunks, worlds and tile entities. For the latter, call `state.update()` afterwards.

## Inventory GUI

Identify it by a custom `InventoryHolder`, not by its title:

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
    if (event.getRawSlot() == 13) { /* buy */ }
}
```

Cancel `InventoryDragEvent` as well. From the click event, open or close an inventory only one tick later.
Real anvil or crafting table windows: `MenuType.ANVIL.builder().title(…).build(player).open()`.

## Time and threads

20 ticks are one second, one tick is 50 ms.

```java
var scheduler = getServer().getScheduler();
scheduler.runTaskLater(this, () -> player.sendMessage(Component.text("Hi")), 20);
scheduler.runTaskTimer(this, task -> { if (done()) task.cancel(); }, 0, 20);

UUID id = player.getUniqueId();
scheduler.runTaskAsynchronously(this, () -> {
    var data = database.load(id);                       // file, database, HTTP
    scheduler.runTask(this, () -> apply(id, data));     // world, player, inventory
});
```

- Never wait for files, databases or the network on the main thread. Never touch the world or entities off the main thread.
- Chunks: `world.getChunkAtAsync(…)`, teleport: `player.teleportAsync(…)`.
- Never keep players in maps as `Player`, use `UUID` instead, and clean up on `PlayerQuitEvent`.

### Folia

Folia has no main thread. These schedulers work on both Paper and Folia:

| Scheduler | Used for |
|---|---|
| `entity.getScheduler()` | anything on an entity |
| `server.getRegionScheduler()` | blocks at a location |
| `server.getGlobalRegionScheduler()` | time, weather, general tasks |
| `server.getAsyncScheduler()` | input and output |

Set `folia-supported: true` in `plugin.yml` only once everything has really been converted.

## Configuration and data

- `getConfig().getInt("max-homes", 3)`, reload with `reloadConfig()`. Read values once into a record instead of querying them everywhere.
- Small data: YAML in `getDataFolder()`. Many players: SQLite or MariaDB with HikariCP and `PreparedStatement`.

## More API

- Registries: `RegistryAccess.registryAccess().getRegistry(RegistryKey.ENCHANTMENT)`.
- Recipes: `ShapedRecipe` with `NamespacedKey`, then `server.addRecipe(recipe)`.
- Displays: `world.spawn(loc, TextDisplay.class, d -> d.text(Component.text("Hi")))`. Set everything in the lambda, before the entity becomes visible.
- Internal classes (NMS): Gradle plugin `io.papermc.paperweight.userdev` with `paperweight.paperDevBundle("26.4.1.build.+")` instead of `paper-api`. It breaks with every version, so use it only when the API is not enough.

## Checklist

- [ ] No `ChatColor`, no `§`, no `new ItemStack(…)` without a reason
- [ ] No blocking on the main thread
- [ ] Permissions on every command, input validated
- [ ] Everything cleaned up in `onDisable`
- [ ] Started with `./gradlew runServer` and the log shows no errors
