import {
  EmbedBuilder,
  version as djsVersion,
  PermissionsBitField,
  SlashCommandBuilder,
  ActivityType,
} from "discord.js";
import type { BotCommand } from "../../types.js";
import { Colors, errorEmbed, infoEmbed, baseEmbed, formatTime, formatNumber, progressBar } from "../../utils/embed.js";
import { randomInt } from "../../utils/helpers.js";
import { db } from "../../utils/storage.js";
import os from "os";

const commands: BotCommand[] = [
  // ─── BOT INFO ───────────────────────────────────────────────────────────────
  {
    name: "botinfo",
    description: "Prikaži informacije o botu",
    aliases: ["bot", "about"],
    category: "info",
    execute: async (ctx) => {
      const client = ctx.message?.client ?? ctx.interaction?.client;
      if (!client) return;
      const guilds = client.guilds.cache.size;
      const users = client.guilds.cache.reduce((a, g) => a + g.memberCount, 0);
      const channels = client.channels.cache.size;
      const uptime = client.uptime ?? 0;
      const embed = new EmbedBuilder()
        .setTitle("🤖 Informacije o Botu")
        .setColor(Colors.primary)
        .setThumbnail(client.user?.displayAvatarURL() ?? null)
        .addFields(
          { name: "📛 Ime", value: client.user?.tag ?? "Nepoznato", inline: true },
          { name: "🆔 ID", value: client.user?.id ?? "Nepoznato", inline: true },
          { name: "🏠 Serveri", value: formatNumber(guilds), inline: true },
          { name: "👥 Korisnici", value: formatNumber(users), inline: true },
          { name: "📺 Kanali", value: formatNumber(channels), inline: true },
          { name: "⏱️ Uptime", value: formatTime(uptime), inline: true },
          { name: "📚 discord.js", value: `v${djsVersion}`, inline: true },
          { name: "🟢 Node.js", value: process.version, inline: true },
          { name: "💾 RAM", value: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`, inline: true }
        )
        .setFooter({ text: "Razvijen s ❤️" })
        .setTimestamp();
      await ctx.reply({ embeds: [embed] });
    },
    slashData: new SlashCommandBuilder().setName("botinfo").setDescription("Prikaži informacije o botu"),
  },
  // ─── PING ────────────────────────────────────────────────────────────────────
  {
    name: "ping",
    description: "Provjeri latenciju bota",
    aliases: ["latency", "pong"],
    category: "info",
    execute: async (ctx) => {
      const client = ctx.message?.client ?? ctx.interaction?.client;
      if (!client) return;
      const ws = client.ws.ping;
      const embed = new EmbedBuilder()
        .setTitle("🏓 Pong!")
        .setColor(ws < 100 ? Colors.success : ws < 200 ? Colors.warning : Colors.error)
        .addFields(
          { name: "📡 WebSocket", value: `${ws}ms`, inline: true },
          { name: "🤖 Status", value: ws < 100 ? "🟢 Odličan" : ws < 200 ? "🟡 Dobar" : "🔴 Loš", inline: true }
        );
      await ctx.reply({ embeds: [embed] });
    },
    slashData: new SlashCommandBuilder().setName("ping").setDescription("Provjeri latenciju bota"),
  },
  // ─── SERVERINFO ──────────────────────────────────────────────────────────────
  {
    name: "serverinfo",
    description: "Prikaži informacije o serveru",
    aliases: ["si", "guildinfo", "guild"],
    category: "info",
    guildOnly: true,
    execute: async (ctx) => {
      const guild = ctx.guild;
      if (!guild) return ctx.reply({ embeds: [errorEmbed("Ova komanda se može koristiti samo na serveru!")] });
      await guild.fetch();
      const owner = await guild.fetchOwner().catch(() => null);
      const bots = guild.members.cache.filter((m) => m.user.bot).size;
      const humans = guild.memberCount - bots;
      const textChannels = guild.channels.cache.filter((c) => c.isTextBased()).size;
      const voiceChannels = guild.channels.cache.filter((c) => c.isVoiceBased()).size;
      const roles = guild.roles.cache.size - 1;
      const emojis = guild.emojis.cache.size;
      const boosts = guild.premiumSubscriptionCount ?? 0;
      const boostTier = guild.premiumTier;
      const verificationLevel = ["Bez", "Niska", "Srednja", "Visoka", "Najveća"][guild.verificationLevel] ?? "Nepoznato";
      const created = Math.floor(guild.createdTimestamp / 1000);
      const embed = new EmbedBuilder()
        .setTitle(`🏠 ${guild.name}`)
        .setColor(Colors.primary)
        .setThumbnail(guild.iconURL() ?? null)
        .addFields(
          { name: "👑 Vlasnik", value: owner?.user.tag ?? "Nepoznato", inline: true },
          { name: "🆔 ID", value: guild.id, inline: true },
          { name: "📅 Kreiran", value: `<t:${created}:F>`, inline: true },
          { name: "👥 Korisnici", value: `👤 ${formatNumber(humans)} | 🤖 ${formatNumber(bots)}`, inline: true },
          { name: "📺 Kanali", value: `💬 ${textChannels} | 🔊 ${voiceChannels}`, inline: true },
          { name: "🎭 Role", value: formatNumber(roles), inline: true },
          { name: "😀 Emojiji", value: formatNumber(emojis), inline: true },
          { name: "🚀 Boostovi", value: `${boosts} (Tier ${boostTier})`, inline: true },
          { name: "🔒 Verifikacija", value: verificationLevel, inline: true },
          { name: "🌍 Region", value: guild.preferredLocale, inline: true },
        );
      if (guild.bannerURL()) embed.setImage(guild.bannerURL({ size: 1024 }));
      await ctx.reply({ embeds: [embed] });
    },
    slashData: new SlashCommandBuilder().setName("serverinfo").setDescription("Prikaži informacije o serveru"),
  },
  // ─── USERINFO ────────────────────────────────────────────────────────────────
  {
    name: "userinfo",
    description: "Prikaži informacije o korisniku",
    aliases: ["ui", "whois", "user"],
    category: "info",
    usage: "[@korisnik]",
    execute: async (ctx) => {
      let target = ctx.member;
      if (ctx.args[0]) {
        const mention = ctx.args[0].replace(/[<@!>]/g, "");
        target = ctx.guild?.members.cache.get(mention) ?? ctx.guild?.members.cache.find((m) => m.user.username.toLowerCase() === ctx.args[0].toLowerCase()) ?? ctx.member;
      }
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen!")] });
      const user = target.user;
      const joined = Math.floor(target.joinedTimestamp! / 1000);
      const created = Math.floor(user.createdTimestamp / 1000);
      const topRole = target.roles.highest.id !== ctx.guild?.id ? target.roles.highest : null;
      const roles = target.roles.cache.filter((r) => r.id !== ctx.guild?.id).map((r) => `<@&${r.id}>`).slice(0, 10).join(", ") || "Nema";
      const perms = target.permissions.toArray().slice(0, 5).map((p) => `\`${p}\``).join(", ") || "Nema";
      const embed = new EmbedBuilder()
        .setTitle(`👤 ${user.tag}`)
        .setColor(Colors.primary)
        .setThumbnail(user.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: "🆔 ID", value: user.id, inline: true },
          { name: "🤖 Bot", value: user.bot ? "Da" : "Ne", inline: true },
          { name: "📅 Nalog kreiran", value: `<t:${created}:R>`, inline: true },
          { name: "📥 Pridružen serveru", value: `<t:${joined}:R>`, inline: true },
          { name: "🎭 Najveća rola", value: topRole ? `<@&${topRole.id}>` : "Nema", inline: true },
          { name: "🎖️ Role", value: roles, inline: false },
          { name: "🔑 Dozvole", value: perms, inline: false },
        );
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── AVATAR ──────────────────────────────────────────────────────────────────
  {
    name: "avatar",
    description: "Prikaži avatar korisnika",
    aliases: ["av", "pfp", "icon"],
    category: "info",
    usage: "[@korisnik]",
    execute: async (ctx) => {
      let target = ctx.member?.user ?? ctx.user;
      if (ctx.args[0]) {
        const mention = ctx.args[0].replace(/[<@!>]/g, "");
        const found = ctx.guild?.members.cache.get(mention) ?? ctx.guild?.members.cache.find((m) => m.user.username.toLowerCase() === ctx.args[0].toLowerCase());
        if (found) target = found.user;
      }
      const embed = new EmbedBuilder()
        .setTitle(`🖼️ Avatar — ${target.tag}`)
        .setColor(Colors.primary)
        .setImage(target.displayAvatarURL({ size: 4096 }))
        .addFields(
          { name: "🔗 Linkovi", value: `[PNG](${target.displayAvatarURL({ extension: "png", size: 4096 })}) | [JPG](${target.displayAvatarURL({ extension: "jpg", size: 4096 })}) | [WEBP](${target.displayAvatarURL({ extension: "webp", size: 4096 })})`, inline: false }
        );
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── BANNER ──────────────────────────────────────────────────────────────────
  {
    name: "banner",
    description: "Prikaži banner korisnika",
    aliases: ["userbanner"],
    category: "info",
    usage: "[@korisnik]",
    execute: async (ctx) => {
      const client = ctx.message?.client ?? ctx.interaction?.client;
      if (!client) return;
      let userId = ctx.user.id;
      if (ctx.args[0]) {
        const mention = ctx.args[0].replace(/[<@!>]/g, "");
        userId = mention;
      }
      const user = await client.users.fetch(userId, { force: true }).catch(() => null);
      if (!user) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen!")] });
      const bannerURL = user.bannerURL({ size: 4096 });
      if (!bannerURL) return ctx.reply({ embeds: [infoEmbed("Ovaj korisnik nema banner.")] });
      const embed = new EmbedBuilder()
        .setTitle(`🎨 Banner — ${user.tag}`)
        .setColor(Colors.primary)
        .setImage(bannerURL);
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── ROLEINFO ────────────────────────────────────────────────────────────────
  {
    name: "roleinfo",
    description: "Prikaži informacije o roli",
    aliases: ["ri", "role"],
    category: "info",
    guildOnly: true,
    usage: "<@rola | ID>",
    execute: async (ctx) => {
      if (!ctx.guild) return;
      const input = ctx.args[0]?.replace(/[<@&>]/g, "");
      if (!input) return ctx.reply({ embeds: [errorEmbed("Navedi rolu!")] });
      const role = ctx.guild.roles.cache.get(input) ?? ctx.guild.roles.cache.find((r) => r.name.toLowerCase() === ctx.args.join(" ").toLowerCase());
      if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena!")] });
      const perms = role.permissions.toArray().slice(0, 8).map((p) => `\`${p}\``).join(", ") || "Nema";
      const created = Math.floor(role.createdTimestamp / 1000);
      const embed = new EmbedBuilder()
        .setTitle(`🎭 ${role.name}`)
        .setColor(role.color || Colors.primary)
        .addFields(
          { name: "🆔 ID", value: role.id, inline: true },
          { name: "🎨 Boja", value: role.hexColor, inline: true },
          { name: "📊 Pozicija", value: String(role.position), inline: true },
          { name: "👥 Članova", value: formatNumber(role.members.size), inline: true },
          { name: "🔼 Hoist", value: role.hoist ? "Da" : "Ne", inline: true },
          { name: "💬 Mentionable", value: role.mentionable ? "Da" : "Ne", inline: true },
          { name: "📅 Kreirana", value: `<t:${created}:F>`, inline: true },
          { name: "🤖 Managed", value: role.managed ? "Da" : "Ne", inline: true },
          { name: "🔑 Dozvole", value: perms, inline: false },
        );
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── CHANNELINFO ─────────────────────────────────────────────────────────────
  {
    name: "channelinfo",
    description: "Prikaži informacije o kanalu",
    aliases: ["ci", "channel"],
    category: "info",
    guildOnly: true,
    execute: async (ctx) => {
      const channel = ctx.channel;
      if (!channel) return;
      const created = Math.floor(channel.createdTimestamp! / 1000);
      const embed = new EmbedBuilder()
        .setTitle(`📺 #${channel.name}`)
        .setColor(Colors.primary)
        .addFields(
          { name: "🆔 ID", value: channel.id, inline: true },
          { name: "📂 Tip", value: String(channel.type), inline: true },
          { name: "📅 Kreiran", value: `<t:${created}:F>`, inline: true },
        );
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── MEMBERCOUNT ─────────────────────────────────────────────────────────────
  {
    name: "membercount",
    description: "Broj članova na serveru",
    aliases: ["members", "mc"],
    category: "info",
    guildOnly: true,
    execute: async (ctx) => {
      const guild = ctx.guild;
      if (!guild) return;
      const total = guild.memberCount;
      const bots = guild.members.cache.filter((m) => m.user.bot).size;
      const humans = total - bots;
      const embed = new EmbedBuilder()
        .setTitle(`👥 Broj članova — ${guild.name}`)
        .setColor(Colors.primary)
        .addFields(
          { name: "👤 Ukupno", value: formatNumber(total), inline: true },
          { name: "🧑 Ljudi", value: formatNumber(humans), inline: true },
          { name: "🤖 Botovi", value: formatNumber(bots), inline: true }
        );
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── UPTIME ──────────────────────────────────────────────────────────────────
  {
    name: "uptime",
    description: "Prikaži uptime bota",
    aliases: ["up"],
    category: "info",
    execute: async (ctx) => {
      const client = ctx.message?.client ?? ctx.interaction?.client;
      if (!client) return;
      const ms = client.uptime ?? 0;
      await ctx.reply({ embeds: [infoEmbed(`⏱️ **Uptime:** ${formatTime(ms)}`)] });
    },
  },
  // ─── STATS ───────────────────────────────────────────────────────────────────
  {
    name: "stats",
    description: "Statistike bota",
    aliases: ["statistics", "status"],
    category: "info",
    execute: async (ctx) => {
      const client = ctx.message?.client ?? ctx.interaction?.client;
      if (!client) return;
      const mem = process.memoryUsage();
      const cpuLoad = os.loadavg()[0].toFixed(2);
      const embed = new EmbedBuilder()
        .setTitle("📊 Statistike Bota")
        .setColor(Colors.primary)
        .addFields(
          { name: "🏠 Serveri", value: formatNumber(client.guilds.cache.size), inline: true },
          { name: "👥 Korisnici", value: formatNumber(client.guilds.cache.reduce((a, g) => a + g.memberCount, 0)), inline: true },
          { name: "📺 Kanali", value: formatNumber(client.channels.cache.size), inline: true },
          { name: "⏱️ Uptime", value: formatTime(client.uptime ?? 0), inline: true },
          { name: "💾 RAM (Heap)", value: `${Math.round(mem.heapUsed / 1024 / 1024)}/${Math.round(mem.heapTotal / 1024 / 1024)} MB`, inline: true },
          { name: "📟 RSS", value: `${Math.round(mem.rss / 1024 / 1024)} MB`, inline: true },
          { name: "💻 CPU Load", value: `${cpuLoad}%`, inline: true },
          { name: "🟢 Node.js", value: process.version, inline: true },
          { name: "📚 discord.js", value: `v${djsVersion}`, inline: true },
        )
        .setTimestamp();
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── HELP ────────────────────────────────────────────────────────────────────
  {
    name: "help",
    description: "Prikaži listu komandi",
    aliases: ["h", "commands", "cmds"],
    category: "info",
    usage: "[komanda | kategorija]",
    execute: async (ctx) => {
      const client = ctx.message?.client ?? ctx.interaction?.client;
      if (!client) return;
      const guildData = ctx.guild ? db.getGuild(ctx.guild.id) : null;
      const prefix = guildData?.prefix ?? "!";
      const arg = ctx.args[0]?.toLowerCase();

      // Get all commands from client
      const allCommands = (client as any).botCommands as Map<string, BotCommand> | undefined;
      if (!allCommands) return ctx.reply({ embeds: [errorEmbed("Komande nisu učitane!")] });

      if (!arg) {
        const categories = new Map<string, BotCommand[]>();
        for (const cmd of allCommands.values()) {
          if (!categories.has(cmd.category)) categories.set(cmd.category, []);
          categories.get(cmd.category)!.push(cmd);
        }
        const categoryIcons: Record<string, string> = {
          moderation: "🔨", fun: "🎉", economy: "💰", games: "🎮", music: "🎵",
          utility: "🔧", leveling: "⭐", polls: "📊", welcome: "👋", logs: "📋",
          tickets: "🎫", images: "🖼️", social: "💬", info: "ℹ️", admin: "⚙️",
        };
        const embed = new EmbedBuilder()
          .setTitle("📚 Lista Komandi")
          .setColor(Colors.primary)
          .setDescription(`Koristite \`${prefix}help <komanda>\` za više info.\n\`${prefix}help <kategorija>\` za listu komandi.`)
          .setThumbnail(client.user?.displayAvatarURL() ?? null);
        for (const [cat, cmds] of categories) {
          const icon = categoryIcons[cat] ?? "📌";
          embed.addFields({ name: `${icon} ${cat.charAt(0).toUpperCase() + cat.slice(1)} (${cmds.length})`, value: `\`${cmds.slice(0, 6).map(c => c.name).join("`, `")}\`${cmds.length > 6 ? ` +${cmds.length - 6}` : ""}`, inline: true });
        }
        return ctx.reply({ embeds: [embed] });
      }

      // Look up specific command
      const cmd = allCommands.get(arg) ?? [...allCommands.values()].find((c) => c.aliases?.includes(arg));
      if (cmd) {
        const embed = new EmbedBuilder()
          .setTitle(`❓ ${prefix}${cmd.name}`)
          .setColor(Colors.primary)
          .setDescription(cmd.description)
          .addFields(
            { name: "📂 Kategorija", value: cmd.category, inline: true },
            { name: "⏱️ Cooldown", value: `${cmd.cooldown ?? 3}s`, inline: true },
            { name: "🔒 Guild only", value: cmd.guildOnly ? "Da" : "Ne", inline: true },
          );
        if (cmd.aliases?.length) embed.addFields({ name: "🔄 Aliasi", value: cmd.aliases.map((a) => `\`${a}\``).join(", "), inline: false });
        if (cmd.usage) embed.addFields({ name: "📖 Upotreba", value: `\`${prefix}${cmd.name} ${cmd.usage}\``, inline: false });
        if (cmd.examples?.length) embed.addFields({ name: "💡 Primjeri", value: cmd.examples.map((e) => `\`${prefix}${e}\``).join("\n"), inline: false });
        return ctx.reply({ embeds: [embed] });
      }

      // Category listing
      const catCmds = [...allCommands.values()].filter((c) => c.category === arg);
      if (catCmds.length) {
        const embed = new EmbedBuilder()
          .setTitle(`📂 Kategorija: ${arg}`)
          .setColor(Colors.primary)
          .setDescription(catCmds.map((c) => `\`${c.name}\` — ${c.description}`).join("\n").slice(0, 4096));
        return ctx.reply({ embeds: [embed] });
      }

      await ctx.reply({ embeds: [errorEmbed(`Komanda ili kategorija \`${arg}\` nije pronađena.`)] });
    },
    slashData: new SlashCommandBuilder()
      .setName("help")
      .setDescription("Prikaži listu komandi")
      .addStringOption((o) => o.setName("komanda").setDescription("Naziv komande ili kategorije").setRequired(false)) as unknown as SlashCommandBuilder,
  },
  // ─── INVITE ──────────────────────────────────────────────────────────────────
  {
    name: "invite",
    description: "Dobij link za pozivanje bota",
    aliases: ["inv"],
    category: "info",
    execute: async (ctx) => {
      const client = ctx.message?.client ?? ctx.interaction?.client;
      if (!client) return;
      const link = `https://discord.com/api/oauth2/authorize?client_id=${client.user?.id}&permissions=8&scope=bot%20applications.commands`;
      const embed = new EmbedBuilder()
        .setTitle("📨 Pozovi Bota")
        .setColor(Colors.primary)
        .setDescription(`[Klikni ovdje da pozoveš bota!](${link})`)
        .setThumbnail(client.user?.displayAvatarURL() ?? null);
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── PREFIX ──────────────────────────────────────────────────────────────────
  {
    name: "prefix",
    description: "Prikaži trenutni prefix bota",
    aliases: ["getprefix"],
    category: "info",
    guildOnly: true,
    execute: async (ctx) => {
      const guildData = ctx.guild ? db.getGuild(ctx.guild.id) : null;
      const prefix = guildData?.prefix ?? "!";
      await ctx.reply({ embeds: [infoEmbed(`📌 Trenutni prefix: \`${prefix}\``)] });
    },
  },
  // ─── BOOSTS ──────────────────────────────────────────────────────────────────
  {
    name: "boosts",
    description: "Prikaži boostere servera",
    aliases: ["boosters", "nitro"],
    category: "info",
    guildOnly: true,
    execute: async (ctx) => {
      const guild = ctx.guild;
      if (!guild) return;
      const boosters = guild.members.cache.filter((m) => m.premiumSince);
      if (!boosters.size) return ctx.reply({ embeds: [infoEmbed("Nema boosteera na ovom serveru.")] });
      const embed = new EmbedBuilder()
        .setTitle(`🚀 Boosteri — ${guild.name}`)
        .setColor(0xff73fa)
        .setDescription(boosters.map((m) => `${m.user.tag} — <t:${Math.floor(m.premiumSinceTimestamp! / 1000)}:R>`).join("\n").slice(0, 4096));
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── PERMISSIONS ─────────────────────────────────────────────────────────────
  {
    name: "permissions",
    description: "Prikaži dozvole člana",
    aliases: ["perms", "perm"],
    category: "info",
    guildOnly: true,
    usage: "[@korisnik]",
    execute: async (ctx) => {
      let target = ctx.member;
      if (ctx.args[0]) {
        const mention = ctx.args[0].replace(/[<@!>]/g, "");
        target = ctx.guild?.members.cache.get(mention) ?? target;
      }
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen!")] });
      const perms = target.permissions.toArray().map((p) => `✅ \`${p}\``).join("\n") || "Nema dozvola";
      const embed = new EmbedBuilder()
        .setTitle(`🔑 Dozvole — ${target.user.tag}`)
        .setColor(Colors.primary)
        .setDescription(perms.slice(0, 4096));
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── EMOJIS ──────────────────────────────────────────────────────────────────
  {
    name: "emojis",
    description: "Prikaži emojije servera",
    aliases: ["emoji", "emojilist"],
    category: "info",
    guildOnly: true,
    execute: async (ctx) => {
      const guild = ctx.guild;
      if (!guild) return;
      const emojis = guild.emojis.cache;
      if (!emojis.size) return ctx.reply({ embeds: [infoEmbed("Nema custom emojija na ovom serveru.")] });
      const list = emojis.map((e) => `<${e.animated ? "a" : ""}:${e.name}:${e.id}>`).join(" ").slice(0, 4096);
      const embed = new EmbedBuilder()
        .setTitle(`😀 Emojiji — ${guild.name} (${emojis.size})`)
        .setColor(Colors.primary)
        .setDescription(list);
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── ROLES ───────────────────────────────────────────────────────────────────
  {
    name: "roles",
    description: "Prikaži role servera",
    aliases: ["rolelist", "allroles"],
    category: "info",
    guildOnly: true,
    execute: async (ctx) => {
      const guild = ctx.guild;
      if (!guild) return;
      const roles = guild.roles.cache
        .filter((r) => r.id !== guild.id)
        .sort((a, b) => b.position - a.position)
        .map((r) => `<@&${r.id}>`)
        .join(", ")
        .slice(0, 4096);
      const embed = new EmbedBuilder()
        .setTitle(`🎭 Role — ${guild.name} (${guild.roles.cache.size - 1})`)
        .setColor(Colors.primary)
        .setDescription(roles || "Nema rola");
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── BOTS ────────────────────────────────────────────────────────────────────
  {
    name: "bots",
    description: "Prikaži botove na serveru",
    aliases: ["botlist"],
    category: "info",
    guildOnly: true,
    execute: async (ctx) => {
      const guild = ctx.guild;
      if (!guild) return;
      const bots = guild.members.cache.filter((m) => m.user.bot);
      const embed = new EmbedBuilder()
        .setTitle(`🤖 Botovi — ${guild.name} (${bots.size})`)
        .setColor(Colors.primary)
        .setDescription(bots.map((m) => `• ${m.user.tag}`).join("\n").slice(0, 4096) || "Nema botova");
      await ctx.reply({ embeds: [embed] });
    },
  },
  // ─── ID ──────────────────────────────────────────────────────────────────────
  {
    name: "id",
    description: "Prikaži ID korisnika/rola/kanala",
    aliases: ["snowflake"],
    category: "info",
    execute: async (ctx) => {
      const mentions = ctx.message?.mentions;
      const ids: string[] = [];
      if (mentions?.users.size) ids.push(...mentions.users.map((u) => `👤 **${u.tag}**: \`${u.id}\``));
      if (mentions?.roles.size) ids.push(...mentions.roles.map((r) => `🎭 **${r.name}**: \`${r.id}\``));
      if (mentions?.channels.size) ids.push(...mentions.channels.map((c) => `📺 **${(c as any).name}**: \`${c.id}\``));
      if (!ids.length) ids.push(`👤 **${ctx.user.tag}**: \`${ctx.user.id}\``);
      await ctx.reply({ embeds: [infoEmbed(ids.join("\n"))] });
    },
  },
  // ─── CREATED ─────────────────────────────────────────────────────────────────
  {
    name: "created",
    description: "Kada je nalog kreiran",
    aliases: ["accountage", "age"],
    category: "info",
    usage: "[@korisnik]",
    execute: async (ctx) => {
      let target = ctx.user;
      if (ctx.args[0]) {
        const mention = ctx.args[0].replace(/[<@!>]/g, "");
        const found = ctx.guild?.members.cache.get(mention);
        if (found) target = found.user;
      }
      const created = Math.floor(target.createdTimestamp / 1000);
      await ctx.reply({ embeds: [infoEmbed(`📅 **${target.tag}** — nalog kreiran: <t:${created}:F> (<t:${created}:R>)`)] });
    },
  },
  // ─── JOINED ──────────────────────────────────────────────────────────────────
  {
    name: "joined",
    description: "Kada se korisnik pridružio serveru",
    aliases: ["joindate", "join"],
    category: "info",
    guildOnly: true,
    usage: "[@korisnik]",
    execute: async (ctx) => {
      let target = ctx.member;
      if (ctx.args[0]) {
        const mention = ctx.args[0].replace(/[<@!>]/g, "");
        target = ctx.guild?.members.cache.get(mention) ?? target;
      }
      if (!target?.joinedTimestamp) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen!")] });
      const joined = Math.floor(target.joinedTimestamp / 1000);
      await ctx.reply({ embeds: [infoEmbed(`📅 **${target.user.tag}** se pridružio: <t:${joined}:F> (<t:${joined}:R>)`)] });
    },
  },
  // ─── SHARDS ──────────────────────────────────────────────────────────────────
  {
    name: "shards",
    description: "Informacije o shardovima",
    aliases: ["shard"],
    category: "info",
    execute: async (ctx) => {
      const client = ctx.message?.client ?? ctx.interaction?.client;
      if (!client) return;
      const shardId = client.shard?.ids[0] ?? 0;
      const totalShards = client.shard?.count ?? 1;
      const guildShard = ctx.guild ? Number(BigInt(ctx.guild.id) >> 22n) % totalShards : null;
      await ctx.reply({ embeds: [infoEmbed(`🔀 **Shard:** ${shardId + 1}/${totalShards}\n🏠 **Guild shard:** ${guildShard !== null ? guildShard : "N/A"}`)] });
    },
  },
];

export default commands;
