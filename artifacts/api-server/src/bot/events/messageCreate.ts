import { Client, Message, TextChannel, GuildMember } from "discord.js";
import type { BotCommand, CommandContext } from "../types.js";
import { db } from "../utils/storage.js";
import { errorEmbed, warningEmbed } from "../utils/embed.js";
import { isOwner } from "../utils/helpers.js";

const DEFAULT_PREFIX = "!";
const cooldownMap = new Map<string, number>();

export default function messageCreateEvent(
  client: Client,
  commands: Map<string, BotCommand>
) {
  client.on("messageCreate", async (message: Message) => {
    if (message.author.bot || !message.content) return;

    // ─── XP Leveling ────────────────────────────────────────────────────────
    if (message.guild) {
      const guildData = db.getGuild(message.guild.id);
      if (guildData.rankEnabled && !guildData.xpIgnoreChannels.includes(message.channelId)) {
        const roleIgnored = message.member?.roles.cache.some((r) => guildData.xpIgnoreRoles.includes(r.id)) ?? false;
        if (!roleIgnored) {
          const userData = db.getUser(`${message.guild.id}:${message.author.id}`);
          userData.xp += Math.floor(Math.random() * 10 * guildData.xpRate) + 5;
          const xpForNextLevel = 5 * (userData.level + 1) * (userData.level + 1) + 50 * (userData.level + 1) + 100;
          if (userData.xp >= xpForNextLevel) {
            userData.level++;
            userData.xp = 0;
            if (guildData.rankChannel) {
              const rankCh = message.guild.channels.cache.get(guildData.rankChannel) as TextChannel | undefined;
              rankCh?.send({ content: `🎉 Čestitamo ${message.author}! Dostigao si nivo **${userData.level}**!` }).catch(() => {});
            }
            const roleId = guildData.levelRoles[userData.level];
            if (roleId) message.member?.roles.add(roleId).catch(() => {});
          }
        }
      }
    }

    // ─── Prefix detection ────────────────────────────────────────────────────
    const guildData = message.guild ? db.getGuild(message.guild.id) : null;
    const prefix = guildData?.prefix ?? DEFAULT_PREFIX;

    if (!message.content.startsWith(prefix)) return;
    if (guildData?.maintenance && !isOwner(message.author.id)) return;

    const args = message.content.slice(prefix.length).trim().split(/\s+/);
    const commandName = args.shift()?.toLowerCase();
    if (!commandName) return;

    // Custom commands (guild)
    if (message.guild && guildData?.customCommands?.[commandName]) {
      await (message.channel as TextChannel).send(guildData.customCommands[commandName]).catch(() => {});
      return;
    }

    // Resolve command by name or alias
    const command =
      commands.get(commandName) ??
      [...commands.values()].find((c) => c.aliases?.includes(commandName));

    if (!command) return;

    // Disabled commands
    if (guildData?.disabledCommands?.includes(command.name)) return;

    // Guild only
    if (command.guildOnly && !message.guild) {
      await message.reply({ embeds: [errorEmbed("Ova komanda se može koristiti samo na serveru!")] });
      return;
    }

    // Owner only
    if (command.ownerOnly && !isOwner(message.author.id)) {
      await message.reply({ embeds: [errorEmbed("Ova komanda je dostupna samo vlasnicima bota!")] });
      return;
    }

    // Permissions check
    if (command.permissions?.length && message.guild) {
      const member = message.member as GuildMember;
      const missing = command.permissions.filter((p) => !member.permissions.has(p));
      if (missing.length) {
        await message.reply({ embeds: [errorEmbed(`Nedostaju ti dozvole: ${missing.join(", ")}`)] });
        return;
      }
    }

    // Bot permissions check
    if (command.botPermissions?.length && message.guild) {
      const botMember = message.guild.members.me;
      if (botMember) {
        const missing = command.botPermissions.filter((p) => !botMember.permissions.has(p));
        if (missing.length) {
          await message.reply({ embeds: [errorEmbed(`Botu nedostaju dozvole: ${missing.join(", ")}`)] });
          return;
        }
      }
    }

    // Cooldown check
    const cooldownKey = `${message.author.id}:${command.name}`;
    const now = Date.now();
    const cooldownMs = (command.cooldown ?? 3) * 1000;
    const lastUsed = cooldownMap.get(cooldownKey) ?? 0;
    if (lastUsed && now - lastUsed < cooldownMs) {
      const remaining = ((cooldownMs - (now - lastUsed)) / 1000).toFixed(1);
      await message.reply({ embeds: [warningEmbed(`⏱️ Čekaj još **${remaining}s** prije ponovne upotrebe!`)] });
      return;
    }
    cooldownMap.set(cooldownKey, now);

    // Build context
    const ctx: CommandContext = {
      type: "prefix",
      message,
      args,
      guild: message.guild,
      channel: message.channel.isTextBased() ? (message.channel as TextChannel) : null,
      member: message.member as GuildMember | null,
      user: message.author,
      reply: async (options) => {
        await message.reply(options as any).catch(() => {});
      },
      send: async (options) => {
        if ("send" in message.channel) {
          return (message.channel as TextChannel).send(options as any).catch(() => {}) as any;
        }
      },
    };

    try {
      await command.execute(ctx);
    } catch (err) {
      console.error(`[CMD ERROR] ${command.name}:`, err);
      await message.reply({ embeds: [errorEmbed("Desila se greška pri izvršavanju komande.")] }).catch(() => {});
    }
  });
}
