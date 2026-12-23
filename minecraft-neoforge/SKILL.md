---
name: minecraft-neoforge
description: Develop NeoForge mods for Minecraft Java, current as of 26.4 and Java 25. Load when working with neoforge.mods.toml, ModDevGradle, @Mod, DeferredRegister, mod bus and game bus, capabilities, data attachments, ModConfigSpec, payload networking, data generation or when migrating from Forge to NeoForge.
---

# NeoForge mods

As of: **Minecraft 26.4**, NeoForge `26.4.0.34-beta`, ModDevGradle 2.0.151, **Java 25**. Docs: https://docs.neoforged.net

- NeoForge is not MinecraftForge. Packages are named `net.neoforged.*`, not `net.minecraftforge.*`.
- Minecraft classes use the Mojang names (`Level`, `Component`, `Identifier`).
- NeoForge versions follow Minecraft: `26.4.0.x` belongs to 26.4, `21.1.x` to 1.21.1.
- When changing versions, read the primer: https://docs.neoforged.net/primer/

## Project

Use the template from https://neoforged.net/mod-generator/.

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

`src/main/resources/META-INF/neoforge.mods.toml` (not `mods.toml`):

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

Tasks: `./gradlew runClient`, `runServer`, `runData`, `build`.

## Entry point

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

Only access client-only classes from the class with `dist = Dist.CLIENT`, otherwise the server crashes.

## Two buses

| Bus | Access | Events |
|---|---|---|
| Mod bus | Constructor parameter `modBus` | Lifecycle: registration, networking, renderers, `BuildCreativeModeTabContentsEvent`, `GatherDataEvent` |
| Game bus | `NeoForge.EVENT_BUS` | Gameplay: ticks, players, blocks, commands |

```java
@EventBusSubscriber(modid = MyMod.MODID)
public final class GameEvents {
    @SubscribeEvent
    static void onCommands(RegisterCommandsEvent event) {
        event.getDispatcher().register(Commands.literal("ruby").executes(ctx -> {
            ctx.getSource().sendSuccess(() -> Component.literal("Ruby!"), false);
            return 1;
        }));
    }

    @SubscribeEvent
    static void addToTab(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey() == CreativeModeTabs.INGREDIENTS) event.accept(ModItems.RUBY);
    }
}
```

`@EventBusSubscriber` assigns each event to the correct bus by itself. The methods must be `static`. Cancellable events: `event.setCanceled(true)`.

## Registration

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

- These helpers set the ID in the properties themselves. With `register(name, id -> …)` you must call `setId(ResourceKey.create(…))`.
- The result is a holder: get the value with `.get()` only after registration, never in static fields.
- Other types: `DeferredRegister.create(Registries.SOUND_EVENT, MODID)`.

Assets as in any mod from 1.21.4: `assets/mymod/items/<id>.json`, `models/…`, `textures/…`, `blockstates/…`, `lang/…`. Data: `data/mymod/loot_table/blocks/…`, `recipe/…`, tags.

## Data generation

```java
@SubscribeEvent
static void gatherData(GatherDataEvent.Client event) {
    event.createProvider(ModModelProvider::new);
    event.createProvider(ModRecipeProvider.Runner::new);
}
```

The `data` run writes to `src/generated/resources`. Add that folder as a resource source.

## Custom data

| Where | With |
|---|---|
| Item | `DataComponentType` via `DeferredRegister.createDataComponents(Registries.DATA_COMPONENT_TYPE, MODID)` |
| Entity, chunk, level, BlockEntity | Data attachment |
| Whole world | `SavedData` |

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

Write a mutable object in an attachment back with `setData` after every change, otherwise it is not saved.

**Capabilities** expose behavior to other mods (items, energy, fluids): register them in `RegisterCapabilitiesEvent`, query them with `level.getCapability(Capabilities.Item.BLOCK, pos, side)`. The result can be `null`.

## Networking

```java
static void register(RegisterPayloadHandlersEvent event) {
    event.registrar("1").playToServer(UseRubyPayload.TYPE, UseRubyPayload.CODEC, (payload, context) -> {
        if (!(context.player() instanceof ServerPlayer player)) return;
        if (payload.pos().distToCenterSqr(player.position()) > 64) return;
        // execute
    });
}
```

- The payload is a record with `CustomPacketPayload`, `Type` and `StreamCodec`.
- Sending: `ClientPacketDistributor.sendToServer(payload)`, `PacketDistributor.sendToPlayer(player, payload)`, `sendToPlayersTrackingEntity(…)`.
- Handlers for the client belong in `RegisterClientPayloadHandlersEvent` so that the server does not load client classes.
- Handlers run on the main thread. Always validate values from the client.

## Configuration

```java
public final class Config {
    private static final ModConfigSpec.Builder BUILDER = new ModConfigSpec.Builder();
    public static final ModConfigSpec.IntValue MAX_MANA = BUILDER
        .comment("Maximum mana").defineInRange("maxMana", 100, 1, 10_000);
    static final ModConfigSpec SPEC = BUILDER.build();
}
```

| Type | Previously | Effect |
|---|---|---|
| `SYNCED` | `SERVER` | the server decides, synced to clients |
| `LOCAL` | `COMMON` | each side has its own, not synced |
| `CLIENT` | same | client only |
| `STARTUP` | same | read immediately on registration |

In 26.4, `SERVER` and `COMMON` no longer exist, even though the official docs still mention them. Read values with `.get()` only after loading.

## Sides

- `level.isClientSide()` checks the **logical** side. Run game logic only when it is `false`.
- `FMLEnvironment.getDist()` returns the **physical** side. A single-player client contains a logical server.

## Migrating from Forge

| Forge | NeoForge |
|---|---|
| `net.minecraftforge` | `net.neoforged` |
| `mods.toml` | `neoforge.mods.toml` |
| `MinecraftForge.EVENT_BUS` | `NeoForge.EVENT_BUS` |
| `FMLJavaModLoadingContext.get()` | Constructor parameter |
| `RegistryObject` | `DeferredHolder`, `DeferredItem`, `DeferredBlock` |
| Capability provider with `LazyOptional` | Data attachments for data, new capabilities without `LazyOptional` |
| `SimpleChannel` | `RegisterPayloadHandlersEvent` |

## Mixins

Same as in Fabric, declared via `[[mixins]]` in the TOML. First check whether there is an event. Private members are opened by an access transformer in `META-INF/accesstransformer.cfg`.
