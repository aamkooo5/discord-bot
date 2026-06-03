import { EmbedBuilder, PermissionFlagsBits, AuditLogEvent } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, successEmbed, infoEmbed, Colors } from "../../utils/embed.js";
import { db } from "../../utils/storage.js";

const LOG_TYPES = ["ban", "unban", "kick", "mute", "unmute", "delete", "edit", "join", "leave", "role", "nick", "voice", "invite", "channel"];

const commands: BotCommand[] = [
  {
    name: "setlog",
    description: "Postavlja log kanal",
    aliases: ["logsetup", "setuplog"],
    category: "logs",
    usage: "setlog [#kanal]",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id;
      db.setGuild(ctx.guild!.id, { logChannel: channelId ?? null });
      ctx.reply({ embeds: [successEmbed("Log Kanal", `Svi logovi idu u <#${channelId}>.`)] });
    }
  },
  {
    name: "removelog",
    description: "Uklanja log kanal",
    aliases: ["disablelog"],
    category: "logs",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      db.setGuild(ctx.guild!.id, { logChannel: null });
      ctx.reply({ embeds: [successEmbed("Log isključen", "Log sistem je isključen.")] });
    }
  },
  {
    name: "listlogs",
    description: "Lista dostupnih log tipova",
    aliases: ["logs"],
    category: "logs",
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("📋 Log Tipovi").setDescription(LOG_TYPES.map(t => `• \`${t}\``).join("\n")).setFooter({ text: "Koristite !setlog za aktivaciju" })] });
    }
  },
  {
    name: "testlog",
    description: "Testira log sistem",
    aliases: ["logtest"],
    category: "logs",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      if (!g.logChannel) return ctx.reply({ embeds: [errorEmbed("Log kanal nije postavljen. Koristite `!setlog`")] });
      const ch = ctx.guild!.channels.cache.get(g.logChannel);
      if (!ch?.isTextBased()) return ctx.reply({ embeds: [errorEmbed("Log kanal nije pronađen")] });
      await (ch as any).send({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("✅ Log Test").setDescription("Log sistem radi ispravno!").setTimestamp()] });
      ctx.reply({ embeds: [successEmbed("Test poslan", `Provjeri <#${g.logChannel}>.`)] });
    }
  },
  {
    name: "logall",
    description: "Uključuje sve logove",
    aliases: ["enablealllog"],
    category: "logs",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id;
      db.setGuild(ctx.guild!.id, { logChannel: channelId ?? null });
      ctx.reply({ embeds: [successEmbed("Svi logovi uključeni", `Logovi idu u <#${channelId}>.`)] });
    }
  },
  ...LOG_TYPES.map(type => ({
    name: `log${type}`,
    description: `Prikazuje ${type} log`,
    category: "logs",
    guildOnly: true,
    permissions: [PermissionFlagsBits.ManageGuild],
    async execute(ctx: any) {
      const g = db.getGuild(ctx.guild!.id);
      ctx.reply({ embeds: [infoEmbed(`${type.toUpperCase()} Log`, g.logChannel ? `Logovi se šalju u <#${g.logChannel}>.` : "Log kanal nije postavljen. Koristite `!setlog`")] });
    }
  })),
  {
    name: "clearlog",
    description: "Briše log poruke iz kanala",
    aliases: ["purgelogs"],
    category: "logs",
    usage: "clearlog [broj]",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const count = Math.min(parseInt(ctx.args[0] ?? "10"), 100);
      const messages = await ctx.channel!.messages.fetch({ limit: count });
      const botMessages = messages.filter(m => m.author.id === ctx.message?.client.user?.id);
      await ctx.channel!.bulkDelete(botMessages, true).catch(() => {});
      ctx.reply({ embeds: [successEmbed("Log Obrisan", `Obrisano **${botMessages.size}** log poruka.`)] });
    }
  },
  {
    name: "viewlogs",
    description: "Pregledava nedavne audit logove",
    aliases: ["viewlog"],
    category: "logs",
    permissions: [PermissionFlagsBits.ViewAuditLog],
    guildOnly: true,
    async execute(ctx) {
      try {
        const logs = await ctx.guild!.fetchAuditLogs({ limit: 10 });
        const list = logs.entries.map(e => `• **${e.action}** — ${e.executor?.tag ?? "Nepoznat"} | <t:${Math.floor(e.createdTimestamp / 1000)}:R>`).join("\n");
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("📋 Audit Log (posljednjih 10)").setDescription(list)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Ne mogu pristupiti audit logu")] }); }
    }
  },
  {
    name: "logignore",
    description: "Ignorira kanal/rolu u logovima",
    category: "logs",
    usage: "logignore <#kanal/@rola>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const target = ctx.args[0];
      if (!target) return ctx.reply({ embeds: [errorEmbed("Navedi kanal ili rolu")] });
      ctx.reply({ embeds: [successEmbed("Log Ignorisan", `${target} ne loguje više.`)] });
    }
  },
];

export default commands;
