---
name: minecraft-fabric
description: Fabric-Mods für Minecraft Java entwickeln, Stand 26.4 mit den offiziellen Mojang-Namen und Java 25. Laden bei fabric.mod.json, Fabric API, Loom, Yarn-Umstellung, Mixins, ModInitializer, eigenen Items, Blöcken, Netzwerkpaketen, Datengenerierung oder Client-Rendering unter Fabric.
---

# Fabric-Mods

Stand: **Minecraft 26.4.1**, **Java 25**, Fabric API `0.170.0+26.4.1`, Loom 1.19. Doku: https://docs.fabricmc.net

## Das Wichtigste zuerst

Seit **26.1 ist Minecraft nicht mehr verschleiert**. Damit ist fast jede ältere Anleitung überholt:

| Früher (bis 1.21.11) | Ab 26.1 |
|---|---|
| Plugin `fabric-loom` | `net.fabricmc.fabric-loom` |
| `mappings "net.fabricmc:yarn:…"` | Zeile entfällt, es gelten die Mojang-Namen |
| `modImplementation` | `implementation` |
| `remapJar` | `jar` |
| `.accesswidener` | `.classtweaker` |
| `World`, `Text`, `ItemGroup`, `PlayerEntity` | `Level`, `Component`, `CreativeModeTab`, `Player` |
| `ServerWorld`, `ServerPlayerEntity` | `ServerLevel`, `ServerPlayer` |
| `Registries`, `RegistryKey` | `BuiltInRegistries`, `ResourceKey` |

`Identifier` heißt es jetzt auch bei Mojang (vorher `ResourceLocation`). Für ältere Versionen nachfragen, welche Zielversion gilt, denn dort weichen Namen und Build ab.

## Projekt

Am besten mit dem Generator auf https://fabricmc.net/develop/template/ beginnen.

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

- Gemeinsamer Code liegt in `src/main`, reiner Client-Code in `src/client`. So fällt schon beim Bauen auf, wenn der Server Client-Klassen lädt.
- Aufgaben: `./gradlew runClient`, `runServer`, `runDatagen`, `build`, `genSources` (Minecraft-Quelltext in der IDE).

## Einstieg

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

Die leere Methode `initialize()` sorgt dafür, dass die Klasse geladen und damit registriert wird.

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

Ohne `setId(key)` stürzt das Spiel beim Start ab. Das gilt für Items **und** Blöcke seit 1.21.2.

Dateien dazu unter `src/main/resources/assets/mymod/`:

| Datei | Inhalt |
|---|---|
| `items/ruby.json` | `{"model": {"type": "minecraft:model", "model": "mymod:item/ruby"}}` |
| `models/item/ruby.json` | `{"parent": "minecraft:item/generated", "textures": {"layer0": "mymod:item/ruby"}}` |
| `textures/item/ruby.png` | 16 × 16 Pixel |
| `lang/de_de.json`, `lang/en_us.json` | `{"item.mymod.ruby": "Rubin"}` |

Fehlt `items/<id>.json`, erscheint das lila-schwarze Muster, auch wenn das Modell stimmt.

## Blöcke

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

`SoundType` heißt ab 26.4 `BlockSoundSets` (Paket `net.minecraft.world.level.block.sounds`).

Ein Block braucht außerdem: `blockstates/<id>.json`, `models/block/<id>.json`, `items/<id>.json`, eine Loot-Table `data/mymod/loot_table/blocks/<id>.json` (sonst fällt nichts) und einen Eintrag in `data/minecraft/tags/block/mineable/pickaxe.json`.

- Zustände: `IntegerProperty`, `BooleanProperty`, `EnumProperty`, dazu `createBlockStateDefinition` überschreiben und den Standard setzen.
- Daten oder Ticks: `BlockEntity` mit `FabricBlockEntityTypeBuilder`. Nach Änderungen `setChanged()`.

## Dateien erzeugen statt schreiben

Rezepte, Loot-Tables, Tags, Modelle und Sprachdateien mit `DataGeneratorEntrypoint` erzeugen:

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

Danach `./gradlew runDatagen`. Ergebnisse landen in `src/main/generated` und gehören ins Repository.

## Events und Befehle

```java
AttackBlockCallback.EVENT.register((player, level, hand, pos, direction) -> {
    if (level.isClientSide() || player.isSpectator()) return InteractionResult.PASS;
    return InteractionResult.PASS; // SUCCESS bricht ab und zeigt die Bewegung, FAIL bricht ab
});

ServerTickEvents.END_SERVER_TICK.register(server -> { });

CommandRegistrationCallback.EVENT.register((dispatcher, buildContext, selection) ->
    dispatcher.register(Commands.literal("ruby").executes(ctx -> {
        ctx.getSource().sendSuccess(() -> Component.literal("Rubin!"), false);
        return 1;
    })));
```

Eigene Daten an Items hängt man als `DataComponentType` an, an Entities, Chunks und Welten über die Data Attachment API.

## Netzwerk

```java
public record UseRubyPayload(BlockPos pos, int power) implements CustomPacketPayload {
    public static final Type<UseRubyPayload> TYPE = new Type<>(MyMod.id("use_ruby"));
    public static final StreamCodec<RegistryFriendlyByteBuf, UseRubyPayload> CODEC = StreamCodec.composite(
        BlockPos.STREAM_CODEC, UseRubyPayload::pos,
        ByteBufCodecs.VAR_INT, UseRubyPayload::power,
        UseRubyPayload::new);

    @Override public Type<UseRubyPayload> type() { return TYPE; }
}

// main, für beide Seiten
PayloadTypeRegistry.serverboundPlay().register(UseRubyPayload.TYPE, UseRubyPayload.CODEC);
ServerPlayNetworking.registerGlobalReceiver(UseRubyPayload.TYPE, (payload, context) -> {
    ServerPlayer player = context.player();
    if (payload.power() < 0 || payload.power() > 10) return;
    if (payload.pos().distToCenterSqr(player.position()) > 64) return;
    // ausführen
});

// client
ClientPlayNetworking.send(new UseRubyPayload(pos, 3));
```

Pakettypen in `main` registrieren, damit beide Seiten sie kennen. Der Server prüft **jeden** Wert: Reichweite, Bereich, Besitz. Richtung Client: `clientboundPlay()` und `ServerPlayNetworking.send(player, payload)`.

## Mixins

Nur, wenn es kein Event gibt.

```java
@Mixin(ServerPlayer.class)
public abstract class ServerPlayerMixin {
    @Inject(method = "die", at = @At("HEAD"))
    private void mymod$onDeath(DamageSource source, CallbackInfo ci) {
        MyMod.LOGGER.info("{} gestorben", ((ServerPlayer) (Object) this).getScoreboardName());
    }
}
```

- Eigene Methoden mit `modid$` beginnen lassen. `@Overwrite` und `@Redirect` vermeiden, weil sie mit anderen Mods kollidieren. Besser `@WrapOperation` und `@ModifyExpressionValue` aus MixinExtras, das im Loader enthalten ist.
- Private Felder: `@Accessor`, private Methoden: `@Invoker`.
- Klasse in `mymod.mixins.json` eintragen, Client-Mixins unter `"client"`.

## Häufige Fehler

| Symptom | Ursache |
|---|---|
| Absturz „Item id not set“ | `properties.setId(key)` fehlt |
| `NoClassDefFoundError` nur auf dem Server | Client-Klasse in `src/main` benutzt |
| Lila-schwarze Textur | Pfad falsch oder `items/<id>.json` fehlt |
| Code läuft doppelt | Prüfung `level.isClientSide()` fehlt |
| Mod baut nach Update nicht | Primer lesen: https://docs.neoforged.net/primer/ und den Fabric-Blog zur Version |
