import { Client, ChatInputCommandInteraction, TextChannel, GuildMember } from "discord.js";
import type { BotCommand, CommandContext } from "../types.js";
import { db } from "../utils/storage.js";
import { errorEmbed, warningEmbed } from "../utils/embed.js";
import { isOwner } from "../utils/helpers.js";

const cooldownMap = new Map<string, number>();

export default function interactionCreateEvent(
  client: Client,
  commands: Map<string, BotCommand>
) {
  client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const command = commands.get(interaction.commandName);
    if (!command) return;

    const guildData = interaction.guild ? db.getGuild(interaction.guild.id) : null;

    if (guildData?.maintenance && !isOwner(interaction.user.id)) {
      await interaction.reply({ embeds: [errorEmbed("Bot je trenutno u načinu održavanja.")], ephemeral: true });
      return;
    }

    if (guildData?.disabledCommands?.includes(command.name)) {
      await interaction.reply({ embeds: [errorEmbed("Ova komanda je onemogućena na ovom serveru.")], ephemeral: true });
      return;
    }

    if (command.guildOnly && !interaction.guild) {
      await interaction.reply({ embeds: [errorEmbed("Ova komanda se može koristiti samo na serveru!")], ephemeral: true });
      return;
    }

    if (command.ownerOnly && !isOwner(interaction.user.id)) {
      await interaction.reply({ embeds: [errorEmbed("Ova komanda je dostupna samo vlasnicima bota!")], ephemeral: true });
      return;
    }

    if (command.permissions?.length && interaction.guild) {
      const member = interaction.member as GuildMember;
      const missing = command.permissions.filter((p) => !member.permissions.has(p));
      if (missing.length) {
        await interaction.reply({ embeds: [errorEmbed(`Nedostaju ti dozvole: ${missing.join(", ")}`)], ephemeral: true });
        return;
      }
    }

    const cooldownKey = `${interaction.user.id}:${command.name}`;
    const now = Date.now();
    const cooldownMs = (command.cooldown ?? 3) * 1000;
    const lastUsed = cooldownMap.get(cooldownKey) ?? 0;
    if (lastUsed && now - lastUsed < cooldownMs) {
      const remaining = ((cooldownMs - (now - lastUsed)) / 1000).toFixed(1);
      await interaction.reply({ embeds: [warningEmbed(`⏱️ Čekaj još **${remaining}s** prije ponovne upotrebe!`)], ephemeral: true });
      return;
    }
    cooldownMap.set(cooldownKey, now);

    const ctx: CommandContext = {
      type: "slash",
      interaction: interaction as ChatInputCommandInteraction,
      args: [],
      guild: interaction.guild,
      channel: interaction.channel?.isTextBased() ? (interaction.channel as TextChannel) : null,
      member: interaction.member as GuildMember | null,
      user: interaction.user,
      reply: async (options) => {
        if (interaction.replied || interaction.deferred) {
          await interaction.editReply(options as any).catch(() => {});
        } else {
          await interaction.reply(options as any).catch(() => {});
        }
      },
      send: async (options) => {
        if (interaction.channel && "send" in interaction.channel) {
          return (interaction.channel as TextChannel).send(options as any).catch(() => {}) as any;
        }
      },
    };

    try {
      await command.execute(ctx);
    } catch (err) {
      console.error(`[SLASH ERROR] ${command.name}:`, err);
      const errEmbed = errorEmbed("Desila se greška pri izvršavanju komande.");
      if (interaction.replied || interaction.deferred) {
        await interaction.editReply({ embeds: [errEmbed] }).catch(() => {});
      } else {
        await interaction.reply({ embeds: [errEmbed], ephemeral: true }).catch(() => {});
      }
    }
  });
}
