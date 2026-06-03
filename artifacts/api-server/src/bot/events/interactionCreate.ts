import type { Interaction } from "discord.js";
import type { BotCommand, CommandContext } from "../types.js";
import { db } from "../utils/storage.js";

export async function onInteractionCreate(
  interaction: Interaction,
  commands: Map<string, BotCommand>
) {
  if (!interaction.isChatInputCommand()) return;

  const commandName = interaction.commandName;
  const command = commands.get(commandName);

  if (!command) {
    await interaction.reply({ content: "❌ Komanda nije pronađena.", ephemeral: true }).catch(() => {});
    return;
  }

  // Check disabled
  if (interaction.guild) {
    const guildData = db.getGuild(interaction.guild.id);
    if (guildData.disabledCommands.includes(command.name)) {
      await interaction.reply({ content: "❌ Ova komanda je isključena.", ephemeral: true }).catch(() => {});
      return;
    }
  }

  // Guild only
  if (command.guildOnly && !interaction.guild) {
    await interaction.reply({ content: "❌ Samo na serveru.", ephemeral: true }).catch(() => {});
    return;
  }

  // Cooldown
  if (command.cooldown) {
    const remaining = db.checkCooldown(command.name, interaction.user.id, command.cooldown);
    if (remaining > 0) {
      await interaction.reply({ content: `⏳ Čekaj **${remaining}s**.`, ephemeral: true }).catch(() => {});
      return;
    }
  }

  // Build args from options
  const args: string[] = [];
  for (const opt of interaction.options.data) {
    args.push(String(opt.value ?? ""));
  }

  const ctx: CommandContext = {
    type: "slash",
    interaction,
    args,
    guild: interaction.guild,
    channel: interaction.channel?.isTextBased() ? interaction.channel as any : null,
    member: interaction.member as any,
    user: interaction.user,
    reply: async (options) => {
      if (interaction.replied || interaction.deferred) {
        await interaction.editReply(options as any).catch(() => {});
      } else {
        await interaction.reply(options as any).catch(() => {});
      }
    },
    send: async (options) => {
      if (interaction.channel?.isTextBased()) {
        return (interaction.channel as any).send(options).catch(() => {});
      }
    },
  };

  try {
    await command.execute(ctx);
  } catch (err) {
    console.error(`Slash error ${command.name}:`, err);
    if (!interaction.replied) {
      await interaction.reply({ content: "❌ Greška.", ephemeral: true }).catch(() => {});
    }
  }
}
