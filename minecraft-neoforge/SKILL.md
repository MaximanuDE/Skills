---
name: minecraft-neoforge
description: NeoForge-Mods für Minecraft Java entwickeln, Stand 26.4 und Java 25. Laden bei neoforge.mods.toml, ModDevGradle, @Mod, DeferredRegister, Mod-Bus und Game-Bus, Capabilities, Data Attachments, ModConfigSpec, Payload-Netzwerk, Datengenerierung oder beim Umstieg von Forge auf NeoForge.
---

# NeoForge-Mods

Stand: **Minecraft 26.4**, NeoForge `26.4.0.34-beta`, ModDevGradle 2.0.151, **Java 25**. Doku: https://docs.neoforged.net

- NeoForge ist nicht MinecraftForge. Pakete heißen `net.neoforged.*`, nicht `net.minecraftforge.*`.
- Minecraft-Klassen tragen die Mojang-Namen (`Level`, `Component`, `Identifier`).
- NeoForge-Versionen folgen Minecraft: `26.4.0.x` gehört zu 26.4, `21.1.x` zu 1.21.1.
- Beim Versionswechsel den Primer lesen: https://docs.neoforged.net/primer/

## Projekt

Vorlage von https://neoforged.net/mod-generator/ nehmen.

```groovy
plugins {
    id 'java-library'
    id 'net.neoforged.moddev' version '2.0.151'
}

java.toolchain.languageVersion = JavaLanguageVersion.of(25)

neoForge {
    version = project.neo_version
    runs {
        client { client() }
        server { server(); programArgument '--nogui' }
        data   { clientData() }
    }
    mods {
        "${mod_id}" { sourceSet(sourceSets.main) }
    }
}
```

`src/main/resources/META-INF/neoforge.mods.toml` (nicht `mods.toml`):

```toml
license = "MIT"

[[mods]]
modId = "mymod"
version = "${mod_version}"
displayName = "My Mod"

[[mixins]]
config = "mymod.mixins.json"

[[dependencies.mymod]]
modId = "neoforge"
type = "required"
versionRange = "[26.4,)"
ordering = "NONE"
side = "BOTH"
```

Aufgaben: `./gradlew runClient`, `runServer`, `runData`, `build`.

## Einstieg

```java
@Mod(MyMod.MODID)
public class MyMod {
    public static final String MODID = "mymod";

    public MyMod(IEventBus modBus, ModContainer container) {
        ModBlocks.BLOCKS.register(modBus);
        ModItems.ITEMS.register(modBus);
        ModAttachments.TYPES.register(modBus);
        modBus.addListener(ModNetworking::register);
        container.registerConfig(ModConfig.Type.SYNCED, Config.SPEC);
    }
}

@Mod(value = MyMod.MODID, dist = Dist.CLIENT)
public class MyModClient {
    public MyModClient(ModContainer container) {
        container.registerExtensionPoint(IConfigScreenFactory.class, ConfigurationScreen::new);
    }
}
```

Reine Client-Klassen nur aus der Klasse mit `dist = Dist.CLIENT` heraus ansprechen, sonst stürzt der Server ab.

## Zwei Busse

| Bus | Zugriff | Events |
|---|---|---|
| Mod-Bus | Konstruktor-Parameter `modBus` | Lebenszyklus: Registrierung, Netzwerk, Renderer, `BuildCreativeModeTabContentsEvent`, `GatherDataEvent` |
| Game-Bus | `NeoForge.EVENT_BUS` | Spiel: Ticks, Spieler, Blöcke, Befehle |

```java
@EventBusSubscriber(modid = MyMod.MODID)
public final class GameEvents {
    @SubscribeEvent
    static void onCommands(RegisterCommandsEvent event) {
        event.getDispatcher().register(Commands.literal("ruby").executes(ctx -> {
            ctx.getSource().sendSuccess(() -> Component.literal("Rubin!"), false);
            return 1;
        }));
    }

    @SubscribeEvent
    static void addToTab(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey() == CreativeModeTabs.INGREDIENTS) event.accept(ModItems.RUBY);
    }
}
```

`@EventBusSubscriber` ordnet jedes Event selbst dem richtigen Bus zu. Die Methoden müssen `static` sein. Abbrechbare Events: `event.setCanceled(true)`.

## Registrieren

```java
public final class ModBlocks {
    public static final DeferredRegister.Blocks BLOCKS = DeferredRegister.createBlocks(MyMod.MODID);
    public static final DeferredBlock<Block> RUBY_BLOCK = BLOCKS.registerSimpleBlock("ruby_block",
        p -> p.strength(5f, 6f).requiresCorrectToolForDrops());
}

public final class ModItems {
    public static final DeferredRegister.Items ITEMS = DeferredRegister.createItems(MyMod.MODID);
    public static final DeferredItem<Item> RUBY = ITEMS.registerSimpleItem("ruby", p -> p.stacksTo(16));
    public static final DeferredItem<BlockItem> RUBY_BLOCK = ITEMS.registerSimpleBlockItem("ruby_block", ModBlocks.RUBY_BLOCK);
    public static final DeferredItem<WandItem> WAND = ITEMS.registerItem("wand", WandItem::new, p -> p.durability(200));
}
```

- Diese Helfer setzen die ID in den Properties selbst. Bei `register(name, id -> …)` muss man `setId(ResourceKey.create(…))` aufrufen.
- Ergebnis ist ein Halter: Wert erst nach der Registrierung mit `.get()` holen, nie in statischen Feldern.
- Andere Typen: `DeferredRegister.create(Registries.SOUND_EVENT, MODID)`.

Assets wie bei jeder Mod ab 1.21.4: `assets/mymod/items/<id>.json`, `models/…`, `textures/…`, `blockstates/…`, `lang/…`. Daten: `data/mymod/loot_table/blocks/…`, `recipe/…`, Tags.

## Datengenerierung

```java
@SubscribeEvent
static void gatherData(GatherDataEvent.Client event) {
    event.createProvider(ModModelProvider::new);
    event.createProvider(ModRecipeProvider.Runner::new);
}
```

Der Lauf `data` schreibt nach `src/generated/resources`. Den Ordner als Resource-Quelle eintragen.

## Eigene Daten

| Wo | Womit |
|---|---|
| Item | `DataComponentType` über `DeferredRegister.createDataComponents(Registries.DATA_COMPONENT_TYPE, MODID)` |
| Entity, Chunk, Level, BlockEntity | Data Attachment |
| Ganze Welt | `SavedData` |

```java
public static final DeferredRegister<AttachmentType<?>> TYPES =
    DeferredRegister.create(NeoForgeRegistries.Keys.ATTACHMENT_TYPES, MyMod.MODID);

public static final Supplier<AttachmentType<Integer>> MANA = TYPES.register("mana", () ->
    AttachmentType.builder(() -> 0)
        .serialize(Codec.INT.fieldOf("mana"))
        .copyOnDeath()
        .sync(ByteBufCodecs.VAR_INT)
        .build());

int mana = player.getData(MANA);
player.setData(MANA, mana + 1);
```

Ein veränderliches Objekt im Attachment nach jeder Änderung mit `setData` zurückschreiben, sonst wird nicht gespeichert.

**Capabilities** stellen Verhalten für andere Mods bereit (Items, Energie, Flüssigkeit): in `RegisterCapabilitiesEvent` anmelden, abfragen mit `level.getCapability(Capabilities.Item.BLOCK, pos, side)`. Das Ergebnis kann `null` sein.

## Netzwerk

```java
static void register(RegisterPayloadHandlersEvent event) {
    event.registrar("1").playToServer(UseRubyPayload.TYPE, UseRubyPayload.CODEC, (payload, context) -> {
        if (!(context.player() instanceof ServerPlayer player)) return;
        if (payload.pos().distToCenterSqr(player.position()) > 64) return;
        // ausführen
    });
}
```

- Das Payload ist ein Record mit `CustomPacketPayload`, `Type` und `StreamCodec`.
- Senden: `ClientPacketDistributor.sendToServer(payload)`, `PacketDistributor.sendToPlayer(player, payload)`, `sendToPlayersTrackingEntity(…)`.
- Handler für den Client gehören in `RegisterClientPayloadHandlersEvent`, damit der Server keine Client-Klassen lädt.
- Handler laufen auf dem Hauptthread. Werte vom Client immer prüfen.

## Konfiguration

```java
public final class Config {
    private static final ModConfigSpec.Builder BUILDER = new ModConfigSpec.Builder();
    public static final ModConfigSpec.IntValue MAX_MANA = BUILDER
        .comment("Höchstes Mana").defineInRange("maxMana", 100, 1, 10_000);
    static final ModConfigSpec SPEC = BUILDER.build();
}
```

| Typ | früher | Wirkung |
|---|---|---|
| `SYNCED` | `SERVER` | Server bestimmt, wird an Clients übertragen |
| `LOCAL` | `COMMON` | jede Seite für sich, nicht übertragen |
| `CLIENT` | gleich | nur Client |
| `STARTUP` | gleich | sofort bei der Anmeldung gelesen |

In 26.4 gibt es `SERVER` und `COMMON` nicht mehr, auch wenn die offizielle Doku sie noch nennt. Werte erst nach dem Laden mit `.get()` lesen.

## Seiten

- `level.isClientSide()` prüft die **logische** Seite. Spiellogik nur, wenn `false`.
- `FMLEnvironment.getDist()` nennt die **physische** Seite. Ein Einzelspieler-Client enthält einen logischen Server.

## Umstieg von Forge

| Forge | NeoForge |
|---|---|
| `net.minecraftforge` | `net.neoforged` |
| `mods.toml` | `neoforge.mods.toml` |
| `MinecraftForge.EVENT_BUS` | `NeoForge.EVENT_BUS` |
| `FMLJavaModLoadingContext.get()` | Konstruktor-Parameter |
| `RegistryObject` | `DeferredHolder`, `DeferredItem`, `DeferredBlock` |
| Capability-Provider mit `LazyOptional` | Data Attachments für Daten, neue Capabilities ohne `LazyOptional` |
| `SimpleChannel` | `RegisterPayloadHandlersEvent` |

## Mixins

Wie bei Fabric, eingetragen über `[[mixins]]` in der TOML. Vorher prüfen, ob es ein Event gibt. Private Mitglieder öffnet ein Access Transformer in `META-INF/accesstransformer.cfg`.
