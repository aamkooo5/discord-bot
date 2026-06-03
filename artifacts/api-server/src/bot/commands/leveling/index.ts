import { EmbedBuilder, PermissionFlagsBits } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, successEmbed, infoEmbed, Colors, formatNumber, progressBar } from "../../utils/embed.js";
import { getMember } from "../../utils/helpers.js";
import { db } from "../../utils/storage.js";

const commands: BotCommand[] = [
  {
    name: "rank",
    description: "Prikazuje tvoj rank/level",
    aliases: ["level", "xp", "exp"],
    category: "leveling",
    usage: "rank [@korisnik]",
    cooldown: 5,
    async execute(ctx) {
      const target = ctx.args[0] ? await getMember(ctx.guild!, ctx.args[0]) : ctx.member;
      const u = db.getUser(target?.id ?? ctx.user.id);
      const xpNeeded = (u.level + 1) * 100;
      const bar = progressBar(u.xp, xpNeeded, 15);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.xp).setTitle(`⭐ Rank — ${target?.user.tag ?? ctx.user.tag}`)
        .setThumbnail(target?.user.displayAvatarURL() ?? ctx.user.displayAvatarURL())
        .addFields(
          { name: "Level", value: `**${u.level}**`, inline: true },
          { name: "XP", value: `${formatNumber(u.xp)} / ${formatNumber(xpNeeded)}`, inline: true },
          { name: "Napredak", value: `${bar} ${Math.floor((u.xp / xpNeeded) * 100)}%`, inline: false },
        )] });
    }
  },
  {
    name: "xpleaderboard",
    description: "Ljestvica po XP/levelu",
    aliases: ["xplb", "lvllb", "levelboard"],
    category: "leveling",
    cooldown: 30,
    async execute(ctx) {
      const top = db.getLeaderboard(ctx.guild?.id ?? "");
      const list = top.map((e, i) => {
        const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `**${i + 1}.**`;
        return `${medal} <@${e.userId}> — Level **${e.data.level}** | **${formatNumber(e.data.xp)} XP**`;
      }).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.xp).setTitle("⭐ XP Ljestvica").setDescription(list || "Nema podataka")] });
    }
  },
  {
    name: "setxp",
    description: "Postavlja XP korisniku",
    category: "leveling",
    usage: "setxp <@korisnik> <xp>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const xp = parseInt(ctx.args[1] ?? "0");
      if (!target || isNaN(xp)) return ctx.reply({ embeds: [errorEmbed("Greška u parametrima")] });
      db.setUser(target.id, { xp });
      ctx.reply({ embeds: [successEmbed("XP postavljen", `**${target.user.tag}**: ${formatNumber(xp)} XP`)] });
    }
  },
  {
    name: "addxp",
    description: "Dodaje XP korisniku",
    category: "leveling",
    usage: "addxp <@korisnik> <xp>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const xp = parseInt(ctx.args[1] ?? "0");
      if (!target || isNaN(xp)) return ctx.reply({ embeds: [errorEmbed("Greška u parametrima")] });
      const result = db.addXp(target.id, xp);
      ctx.reply({ embeds: [successEmbed("XP dodan", `**${target.user.tag}**: +${formatNumber(xp)} XP${result.leveled ? ` → Level ${result.newLevel}!` : ""}`)] });
    }
  },
  {
    name: "removexp",
    description: "Uklanja XP od korisnika",
    category: "leveling",
    usage: "removexp <@korisnik> <xp>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const xp = parseInt(ctx.args[1] ?? "0");
      if (!target || isNaN(xp)) return ctx.reply({ embeds: [errorEmbed("Greška")] });
      const u = db.getUser(target.id);
      db.setUser(target.id, { xp: Math.max(0, u.xp - xp) });
      ctx.reply({ embeds: [successEmbed("XP uklonjen", `**${target.user.tag}**: -${formatNumber(xp)} XP`)] });
    }
  },
  {
    name: "resetxp",
    description: "Resetuje XP korisnika",
    category: "leveling",
    usage: "resetxp <@korisnik>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      db.setUser(target.id, { xp: 0, level: 0 });
      ctx.reply({ embeds: [successEmbed("XP resetovan", `**${target.user.tag}**`)] });
    }
  },
  {
    name: "setlevel",
    description: "Postavlja level korisniku",
    category: "leveling",
    usage: "setlevel <@korisnik> <level>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const level = parseInt(ctx.args[1] ?? "0");
      if (!target || isNaN(level)) return ctx.reply({ embeds: [errorEmbed("Greška")] });
      db.setUser(target.id, { level });
      ctx.reply({ embeds: [successEmbed("Level postavljen", `**${target.user.tag}**: Level ${level}`)] });
    }
  },
  {
    name: "addlevel",
    description: "Dodaje levele korisniku",
    category: "leveling",
    usage: "addlevel <@korisnik> <leveli>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const levels = parseInt(ctx.args[1] ?? "1");
      if (!target || isNaN(levels)) return ctx.reply({ embeds: [errorEmbed("Greška")] });
      const u = db.getUser(target.id);
      db.setUser(target.id, { level: u.level + levels });
      ctx.reply({ embeds: [successEmbed("Level dodan", `**${target.user.tag}**: +${levels} levela → Level ${u.level + levels}`)] });
    }
  },
  {
    name: "removelevel",
    description: "Uklanja levele od korisnika",
    category: "leveling",
    usage: "removelevel <@korisnik> <leveli>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const levels = parseInt(ctx.args[1] ?? "1");
      if (!target || isNaN(levels)) return ctx.reply({ embeds: [errorEmbed("Greška")] });
      const u = db.getUser(target.id);
      db.setUser(target.id, { level: Math.max(0, u.level - levels) });
      ctx.reply({ embeds: [successEmbed("Level uklonjen", `**${target.user.tag}**: -${levels} levela`)] });
    }
  },
  {
    name: "resetlevel",
    description: "Resetuje level i XP korisnika",
    category: "leveling",
    usage: "resetlevel <@korisnik>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      db.setUser(target.id, { level: 0, xp: 0 });
      ctx.reply({ embeds: [successEmbed("Level resetovan", `**${target.user.tag}**: Level 0, 0 XP`)] });
    }
  },
  {
    name: "setrankchannel",
    description: "Postavlja kanal za rank-up poruke",
    category: "leveling",
    usage: "setrankchannel [#kanal]",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id;
      db.setGuild(ctx.guild!.id, { rankChannel: channelId ?? null });
      ctx.reply({ embeds: [successEmbed("Rank Kanal", `Rank-up poruke će ići u <#${channelId}>.`)] });
    }
  },
  {
    name: "togglerank",
    description: "Uključuje/isključuje rank sistem",
    category: "leveling",
    usage: "togglerank",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      db.setGuild(ctx.guild!.id, { rankEnabled: !g.rankEnabled });
      ctx.reply({ embeds: [infoEmbed("Rank Sistem", g.rankEnabled ? "Rank sistem **isključen**." : "Rank sistem **uključen**.")] });
    }
  },
  {
    name: "xprate",
    description: "Prikazuje ili postavlja stopu XP-a",
    aliases: ["setxprate"],
    category: "leveling",
    usage: "xprate [multiplikator]",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      if (!ctx.args[0]) {
        const g = db.getGuild(ctx.guild!.id);
        return ctx.reply({ embeds: [infoEmbed("XP Stopa", `Trenutna XP stopa: **${g.xpRate}x**`)] });
      }
      const rate = parseFloat(ctx.args[0]);
      if (isNaN(rate) || rate < 0.1 || rate > 10) return ctx.reply({ embeds: [errorEmbed("Stopa mora biti između 0.1 i 10")] });
      db.setGuild(ctx.guild!.id, { xpRate: rate });
      ctx.reply({ embeds: [successEmbed("XP Stopa", `Nova XP stopa: **${rate}x**`)] });
    }
  },
  {
    name: "ignorechannel",
    description: "Ignorira kanal za XP",
    aliases: ["noxpchannel"],
    category: "leveling",
    usage: "ignorechannel [#kanal]",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id ?? "";
      const g = db.getGuild(ctx.guild!.id);
      if (g.xpIgnoreChannels.includes(channelId)) {
        db.setGuild(ctx.guild!.id, { xpIgnoreChannels: g.xpIgnoreChannels.filter(c => c !== channelId) });
        ctx.reply({ embeds: [successEmbed("Kanal odblokiran", `<#${channelId}> sada daje XP.`)] });
      } else {
        db.setGuild(ctx.guild!.id, { xpIgnoreChannels: [...g.xpIgnoreChannels, channelId] });
        ctx.reply({ embeds: [successEmbed("Kanal ignorisan", `<#${channelId}> više ne daje XP.`)] });
      }
    }
  },
  {
    name: "ignorerole",
    description: "Ignorira rolu za XP",
    aliases: ["noxprole"],
    category: "leveling",
    usage: "ignorerole <@rola>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const roleId = ctx.args[0]?.replace(/[<@&>]/g, "");
      if (!roleId) return ctx.reply({ embeds: [errorEmbed("Navedi rolu")] });
      const g = db.getGuild(ctx.guild!.id);
      if (g.xpIgnoreRoles.includes(roleId)) {
        db.setGuild(ctx.guild!.id, { xpIgnoreRoles: g.xpIgnoreRoles.filter(r => r !== roleId) });
        ctx.reply({ embeds: [successEmbed("Rola odblokirana", `<@&${roleId}> sada dobija XP.`)] });
      } else {
        db.setGuild(ctx.guild!.id, { xpIgnoreRoles: [...g.xpIgnoreRoles, roleId] });
        ctx.reply({ embeds: [successEmbed("Rola ignorisana", `<@&${roleId}> više ne dobija XP.`)] });
      }
    }
  },
  {
    name: "setrankrole",
    description: "Postavlja rolu za određeni level",
    aliases: ["levelrole"],
    category: "leveling",
    usage: "setrankrole <level> <@rola>",
    permissions: [PermissionFlagsBits.ManageRoles],
    guildOnly: true,
    async execute(ctx) {
      const level = parseInt(ctx.args[0] ?? "0");
      const roleId = ctx.args[1]?.replace(/[<@&>]/g, "");
      if (isNaN(level) || !roleId) return ctx.reply({ embeds: [errorEmbed("Greška: !setrankrole <level> <@rola>")] });
      const g = db.getGuild(ctx.guild!.id);
      g.levelRoles[level] = roleId;
      db.setGuild(ctx.guild!.id, { levelRoles: g.levelRoles });
      ctx.reply({ embeds: [successEmbed("Rank Rola", `Level **${level}** → <@&${roleId}>`)] });
    }
  },
  {
    name: "viewlevelroles",
    description: "Prikazuje level role",
    aliases: ["levelroles"],
    category: "leveling",
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      const entries = Object.entries(g.levelRoles);
      if (!entries.length) return ctx.reply({ embeds: [infoEmbed("Nema level rola", "Postavi sa `!setrankrole`")] });
      const list = entries.sort(([a], [b]) => parseInt(a) - parseInt(b)).map(([l, r]) => `Level **${l}** → <@&${r}>`).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.xp).setTitle("⭐ Level Role").setDescription(list)] });
    }
  },
  {
    name: "transferxp",
    description: "Prenosi XP na drugog korisnika",
    category: "leveling",
    usage: "transferxp <@korisnik> <xp>",
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const xp = parseInt(ctx.args[1] ?? "0");
      if (!target || isNaN(xp) || xp <= 0) return ctx.reply({ embeds: [errorEmbed("Greška")] });
      const u = db.getUser(ctx.user.id);
      if (xp > u.xp) return ctx.reply({ embeds: [errorEmbed("Nemaš dovoljno XP")] });
      db.setUser(ctx.user.id, { xp: u.xp - xp });
      db.addXp(target.id, xp);
      ctx.reply({ embeds: [successEmbed("XP prenesen", `Prenio/la si **${formatNumber(xp)} XP** na **${target.user.tag}**.`)] });
    }
  },
  {
    name: "doubexp",
    description: "Aktivira 2x XP na 1 sat",
    aliases: ["2xxp", "xpboost"],
    category: "leveling",
    usage: "doubexp",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      db.setGuild(ctx.guild!.id, { xpRate: g.xpRate * 2 });
      ctx.reply({ embeds: [successEmbed("2x XP Aktiviran!", "Sve XP poruke vrijede duplo sljedeći sat!")] });
      setTimeout(() => {
        db.setGuild(ctx.guild!.id, { xpRate: g.xpRate });
        ctx.send({ embeds: [infoEmbed("XP Boost završen", "XP stopa vraćena na normalu.")] });
      }, 3600000);
    }
  },
  {
    name: "myxp",
    description: "Prikazuje detaljan XP pregled",
    aliases: ["xpdetails"],
    category: "leveling",
    cooldown: 5,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const xpForNext = (u.level + 1) * 100;
      const totalXp = u.level * 100 + u.xp;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.xp).setTitle(`📊 Detalji XP — ${ctx.user.tag}`)
        .addFields(
          { name: "Trenutni Level", value: `**${u.level}**`, inline: true },
          { name: "XP u levelu", value: `${u.xp}/${xpForNext}`, inline: true },
          { name: "Ukupni XP", value: `${formatNumber(totalXp)}`, inline: true },
          { name: "XP do sljedećeg levela", value: `${xpForNext - u.xp}`, inline: true },
        )] });
    }
  },
  {
    name: "serverxptop",
    description: "Top 10 po XP za server",
    aliases: ["topxp"],
    category: "leveling",
    cooldown: 30,
    async execute(ctx) {
      const top = db.getLeaderboard(ctx.guild?.id ?? "").slice(0, 10);
      const list = top.map((e, i) => `**${i + 1}.** <@${e.userId}> — Lvl **${e.data.level}** | **${e.data.xp} XP**`).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.xp).setTitle("🏆 Top 10 XP").setDescription(list || "Nema podataka")] });
    }
  },
  {
    name: "ranknotify",
    description: "Uključuje/isključuje level-up notifikacije",
    aliases: ["togglenotify"],
    category: "leveling",
    async execute(ctx) {
      ctx.reply({ embeds: [infoEmbed("Rank Notifikacije", "Notifikacije su uvijek uključene. Bot automatski javlja kad leveluješ!")] });
    }
  },
  {
    name: "prestige",
    description: "Resetuje level i osvaja Prestige titulu",
    aliases: ["rebirth"],
    category: "leveling",
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      if (u.level < 50) return ctx.reply({ embeds: [errorEmbed("Treba Level 50 za Prestige")] });
      db.setUser(ctx.user.id, { level: 0, xp: 0 });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFFD700).setTitle("✨ PRESTIGE!")
        .setDescription(`**${ctx.user.username}** je dostigao/la Prestige!\nLevel resetovan, ali titula Prestige je zaslužena! 🏆`)] });
    }
  },
  {
    name: "xptoday",
    description: "XP zarađen danas",
    aliases: ["dailyxp"],
    category: "leveling",
    cooldown: 10,
    async execute(ctx) {
      ctx.reply({ embeds: [infoEmbed("📊 Dnevni XP", "Svaka poruka donosi 10-25 XP. Nastavi chattovati da leveluješ!")] });
    }
  },
];

export default commands;
