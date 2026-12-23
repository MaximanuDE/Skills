package net.example.mymod;
import net.minecraft.core.*;import net.minecraft.core.registries.*;import net.minecraft.resources.*;import net.minecraft.world.item.*;import net.minecraft.world.level.block.*;import net.minecraft.world.level.block.state.BlockBehaviour;import net.minecraft.server.level.*;import net.minecraft.network.codec.*;import net.minecraft.network.*;import net.minecraft.network.chat.Component;import net.minecraft.network.protocol.common.custom.CustomPacketPayload;import net.minecraft.commands.*;import net.minecraft.world.*;import net.minecraft.world.damagesource.DamageSource;import java.util.function.*;import org.slf4j.*;
import io.netty.buffer.*;
public record UseRubyPayload(BlockPos pos, int power) implements CustomPacketPayload {
    public static final Type<UseRubyPayload> TYPE = new Type<>(Identifier.fromNamespaceAndPath("mymod","use_ruby"));
    public static final StreamCodec<RegistryFriendlyByteBuf, UseRubyPayload> CODEC = StreamCodec.composite(
        BlockPos.STREAM_CODEC, UseRubyPayload::pos,
        ByteBufCodecs.VAR_INT, UseRubyPayload::power,
        UseRubyPayload::new);

    @Override public Type<UseRubyPayload> type() { return TYPE; }
}

