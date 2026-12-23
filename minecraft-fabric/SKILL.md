---
name: minecraft-fabric
description: Develop Fabric mods for Minecraft Java, current as of 26.4 with the official Mojang names and Java 25. Load when working with fabric.mod.json, Fabric API, Loom, migration from Yarn, mixins, ModInitializer, custom items, blocks, network packets, data generation or client rendering on Fabric.
---

# Fabric mods

As of: **Minecraft 26.4.1**, **Java 25**, Fabric API `0.170.0+26.4.1`, Loom 1.19. Docs: https://docs.fabricmc.net

## The most important thing first

Since **26.1, Minecraft is no longer obfuscated**. This makes almost every older guide outdated:

| Before (up to 1.21.11) | From 26.1 |
|---|---|
| Plugin `fabric-loom` | `net.fabricmc.fabric-loom` |
| `mappings "net.fabricmc:yarn:…"` | line removed, the Mojang names apply |
| `modImplementation` | `implementation` |
| `remapJar` | `jar` |
| `.accesswidener` | `.classtweaker` |
| `World`, `Text`, `ItemGroup`, `PlayerEntity` | `Level`, `Component`, `CreativeModeTab`, `Player` |
| `ServerWorld`, `ServerPlayerEntity` | `ServerLevel`, `ServerPlayer` |
| `Registries`, `RegistryKey` | `BuiltInRegistries`, `ResourceKey` |

`Identifier` is now also the name Mojang uses (previously `ResourceLocation`). For older versions, ask which target version applies, because names and build differ there.

## Project

It is best to start with the generator at https://fabricmc.net/develop/template/.

```groovy
plugins {
    id 'net.fabricmc.fabric-loom' version "${loom_version}"
}

loom {
    splitEnvironmentSourceSets()
    mods {
        "mymod" {
            sourceSet sourceSets.main
            sourceSet sourceSets.client
        }
    }
}

fabricApi {
    configureDataGeneration { client = true }
}

dependencies {
    minecraft "com.mojang:minecraft:${project.minecraft_version}"
    implementation "net.fabricmc:fabric-loader:${project.loader_version}"
    implementation "net.fabricmc.fabric-api:fabric-api:${project.fabric_api_version}"
}

tasks.withType(JavaCompile).configureEach { it.options.release = 25 }
```

`src/main/resources/fabric.mod.json`:

```json
{
  "schemaVersion": 1,
  "id": "mymod",
  "version": "${version}",
  "name": "My Mod",
  "environment": "*",
  "entrypoints": {
    "main": ["net.example.mymod.MyMod"],
    "client": ["net.example.mymod.client.MyModClient"],
    "fabric-datagen": ["net.example.mymod.client.MyModDataGenerator"]
  },
  "mixins": ["mymod.mixins.json"],
  "depends": {
    "fabricloader": ">=0.20.0",
    "minecraft": "~26.4",
    "java": ">=25",
    "fabric-api": "*"
  }
}
```

- Shared code goes in `src/main`, client-only code in `src/client`. That way the build already reveals when the server loads client classes.
- Tasks: `./gradlew runClient`, `runServer`, `runDatagen`, `build`, `genSources` (Minecraft source code in the IDE).

## Entry point

```java
public class MyMod implements ModInitializer {
    public static final String MOD_ID = "mymod";
    public static final Logger LOGGER = LoggerFactory.getLogger(MOD_ID);

    public static Identifier id(String path) {
        return Identifier.fromNamespaceAndPath(MOD_ID, path);
    }

    @Override
    public void onInitialize() {
        ModBlocks.initialize();
        ModItems.initialize();
        ModNetworking.initialize();
    }
}
```

The empty `initialize()` method makes sure the class is loaded and its content therefore registered.

## Items

```java
public final class ModItems {
    public static final Item RUBY = register("ruby", Item::new, new Item.Properties());

    private static <T extends Item> T register(String name, Function<Item.Properties, T> factory, Item.Properties properties) {
        ResourceKey<Item> key = ResourceKey.create(Registries.ITEM, MyMod.id(name));
        return Registry.register(BuiltInRegistries.ITEM, key, factory.apply(properties.setId(key)));
    }

    public static void initialize() {
        CreativeModeTabEvents.modifyOutputEvent(CreativeModeTabs.INGREDIENTS)
            .register(output -> output.accept(RUBY));
    }
}
```

Without `setId(key)` the game crashes at startup. This applies to items **and** blocks since 1.21.2.

Matching files under `src/main/resources/assets/mymod/`:

| File | Content |
|---|---|
| `items/ruby.json` | `{"model": {"type": "minecraft:model", "model": "mymod:item/ruby"}}` |
| `models/item/ruby.json` | `{"parent": "minecraft:item/generated", "textures": {"layer0": "mymod:item/ruby"}}` |
| `textures/item/ruby.png` | 16 × 16 pixels |
| `lang/de_de.json`, `lang/en_us.json` | `{"item.mymod.ruby": "Ruby"}` |

If `items/<id>.json` is missing, the purple and black pattern appears even if the model is correct.

## Blocks

```java
public static final Block RUBY_BLOCK = register("ruby_block", Block::new,
    BlockBehaviour.Properties.of().strength(5f, 6f).requiresCorrectToolForDrops().sound(BlockSoundSets.METAL));

private static Block register(String name, Function<BlockBehaviour.Properties, Block> factory, BlockBehaviour.Properties properties) {
    ResourceKey<Block> blockKey = ResourceKey.create(Registries.BLOCK, MyMod.id(name));
    Block block = Registry.register(BuiltInRegistries.BLOCK, blockKey, factory.apply(properties.setId(blockKey)));

    ResourceKey<Item> itemKey = ResourceKey.create(Registries.ITEM, MyMod.id(name));
    Registry.register(BuiltInRegistries.ITEM, itemKey,
        new BlockItem(block, new Item.Properties().useBlockDescriptionPrefix().setId(itemKey)));
    return block;
}
```

`SoundType` is called `BlockSoundSets` from 26.4 (package `net.minecraft.world.level.block.sounds`).

A block also needs: `blockstates/<id>.json`, `models/block/<id>.json`, `items/<id>.json`, a loot table `data/mymod/loot_table/blocks/<id>.json` (otherwise nothing drops) and an entry in `data/minecraft/tags/block/mineable/pickaxe.json`.

- States: `IntegerProperty`, `BooleanProperty`, `EnumProperty`; also override `createBlockStateDefinition` and set the default.
- Data or ticks: `BlockEntity` with `FabricBlockEntityTypeBuilder`. Call `setChanged()` after changes.

## Generate files instead of writing them

Generate recipes, loot tables, tags, models and language files with `DataGeneratorEntrypoint`:

```java
public class MyModDataGenerator implements DataGeneratorEntrypoint {
    @Override
    public void onInitializeDataGenerator(FabricDataGenerator generator) {
        var pack = generator.createPack();
        pack.addProvider(ModModelProvider::new);
        pack.addProvider(ModLootTableProvider::new);
        pack.addProvider(ModRecipeProvider::new);
    }
}
```

Then run `./gradlew runDatagen`. The results end up in `src/main/generated` and belong in the repository.

## Events and commands

```java
AttackBlockCallback.EVENT.register((player, level, hand, pos, direction) -> {
    if (level.isClientSide() || player.isSpectator()) return InteractionResult.PASS;
    return InteractionResult.PASS; // SUCCESS cancels and shows the swing, FAIL cancels
});

ServerTickEvents.END_SERVER_TICK.register(server -> { });

CommandRegistrationCallback.EVENT.register((dispatcher, buildContext, selection) ->
    dispatcher.register(Commands.literal("ruby").executes(ctx -> {
        ctx.getSource().sendSuccess(() -> Component.literal("Ruby!"), false);
        return 1;
    })));
```

Attach custom data to items as a `DataComponentType`, and to entities, chunks and levels via the Data Attachment API.

## Networking

```java
public record UseRubyPayload(BlockPos pos, int power) implements CustomPacketPayload {
    public static final Type<UseRubyPayload> TYPE = new Type<>(MyMod.id("use_ruby"));
    public static final StreamCodec<RegistryFriendlyByteBuf, UseRubyPayload> CODEC = StreamCodec.composite(
        BlockPos.STREAM_CODEC, UseRubyPayload::pos,
        ByteBufCodecs.VAR_INT, UseRubyPayload::power,
        UseRubyPayload::new);

    @Override public Type<UseRubyPayload> type() { return TYPE; }
}

// main, for both sides
PayloadTypeRegistry.serverboundPlay().register(UseRubyPayload.TYPE, UseRubyPayload.CODEC);
ServerPlayNetworking.registerGlobalReceiver(UseRubyPayload.TYPE, (payload, context) -> {
    ServerPlayer player = context.player();
    if (payload.power() < 0 || payload.power() > 10) return;
    if (payload.pos().distToCenterSqr(player.position()) > 64) return;
    // execute
});

// client
ClientPlayNetworking.send(new UseRubyPayload(pos, 3));
```

Register payload types in `main` so that both sides know them. The server checks **every** value: reach, range, ownership. Towards the client: `clientboundPlay()` and `ServerPlayNetworking.send(player, payload)`.

## Mixins

Only when there is no event for it.

```java
@Mixin(ServerPlayer.class)
public abstract class ServerPlayerMixin {
    @Inject(method = "die", at = @At("HEAD"))
    private void mymod$onDeath(DamageSource source, CallbackInfo ci) {
        MyMod.LOGGER.info("{} died", ((ServerPlayer) (Object) this).getScoreboardName());
    }
}
```

- Prefix your own methods with `modid$`. Avoid `@Overwrite` and `@Redirect` because they conflict with other mods. Prefer `@WrapOperation` and `@ModifyExpressionValue` from MixinExtras, which is included in the loader.
- Private fields: `@Accessor`, private methods: `@Invoker`.
- Add the class to `mymod.mixins.json`, client mixins under `"client"`.

## Common errors

| Symptom | Cause |
|---|---|
| Crash "Item id not set" | `properties.setId(key)` is missing |
| `NoClassDefFoundError` only on the server | Client class used in `src/main` |
| Purple and black texture | Wrong path or `items/<id>.json` is missing |
| Code runs twice | `level.isClientSide()` check is missing |
| Mod does not build after an update | Read the primer: https://docs.neoforged.net/primer/ and the Fabric blog post for the version |
