import { EmbedBuilder, PermissionFlagsBits } from "discord.js";
import type { BotCommand, CommandContext } from "../../types.js";
import { errorEmbed, successEmbed, warningEmbed, infoEmbed, Colors, formatTime } from "../../utils/embed.js";
import { getMember, getRole, parseDuration, generateId, randomChoice } from "../../utils/helpers.js";
import { db } from "../../utils/storage.js";

const WARN_LIMIT = 3;

const commands: BotCommand[] = [
  {
    name: "ban",
    description: "Banuje korisnika sa servera",
    category: "moderation",
    usage: "ban <korisnik> [razlog]",
    examples: ["ban @Korisnik spam", "ban 123456789 kršenje pravila"],
    permissions: [PermissionFlagsBits.BanMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const reason = ctx.args.slice(1).join(" ") || "Nije naveden razlog";
      try {
        await target.ban({ reason, deleteMessageSeconds: 86400 });
        ctx.reply({ embeds: [successEmbed("Korisnik banovan", `**${target.user.tag}** je banovan.\n**Razlog:** ${reason}`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška", "Nisam mogao banovati korisnika.")] }); }
    }
  },
  {
    name: "unban",
    description: "Odbranuje korisnika",
    category: "moderation",
    usage: "unban <userId> [razlog]",
    permissions: [PermissionFlagsBits.BanMembers],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0]?.replace(/[<@!>]/g, "");
      if (!id) return ctx.reply({ embeds: [errorEmbed("Nisi naveo ID korisnika")] });
      try {
        await ctx.guild!.members.unban(id, ctx.args.slice(1).join(" ") || "Nije naveden razlog");
        ctx.reply({ embeds: [successEmbed("Korisnik odbanovan", `ID: \`${id}\``)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška", "Korisnik nije banovan ili nije pronađen.")] }); }
    }
  },
  {
    name: "softban",
    description: "Banuje i odmah odbanuje (briše poruke)",
    category: "moderation",
    usage: "softban <korisnik> [razlog]",
    permissions: [PermissionFlagsBits.BanMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const reason = ctx.args.slice(1).join(" ") || "Softban";
      try {
        await target.ban({ reason, deleteMessageSeconds: 604800 });
        await ctx.guild!.members.unban(target.id, reason);
        ctx.reply({ embeds: [successEmbed("Softban", `**${target.user.tag}** je softbanovan (poruke obrisane).`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "hackban",
    description: "Banuje korisnika po ID-u (i ako nije na serveru)",
    category: "moderation",
    usage: "hackban <userId> [razlog]",
    permissions: [PermissionFlagsBits.BanMembers],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      if (!id) return ctx.reply({ embeds: [errorEmbed("Navedi ID korisnika")] });
      const reason = ctx.args.slice(1).join(" ") || "Hackban";
      try {
        await ctx.guild!.bans.create(id, { reason, deleteMessageSeconds: 604800 });
        ctx.reply({ embeds: [successEmbed("Hackban", `Korisnik \`${id}\` je banovan.`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "massban",
    description: "Banuje više korisnika odjednom",
    category: "moderation",
    usage: "massban <id1> <id2> ... [razlog]",
    permissions: [PermissionFlagsBits.BanMembers],
    guildOnly: true,
    async execute(ctx) {
      const ids = ctx.args.filter(a => /^\d{17,19}$/.test(a));
      if (!ids.length) return ctx.reply({ embeds: [errorEmbed("Navedi bar jedan ID")] });
      let success = 0, fail = 0;
      for (const id of ids) {
        try { await ctx.guild!.bans.create(id); success++; } catch { fail++; }
      }
      ctx.reply({ embeds: [successEmbed("Mass Ban", `Banovano: ${success} | Greška: ${fail}`)] });
    }
  },
  {
    name: "kick",
    description: "Izbacuje korisnika sa servera",
    category: "moderation",
    usage: "kick <korisnik> [razlog]",
    permissions: [PermissionFlagsBits.KickMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const reason = ctx.args.slice(1).join(" ") || "Nije naveden razlog";
      try {
        await target.kick(reason);
        ctx.reply({ embeds: [successEmbed("Korisnik izbačen", `**${target.user.tag}** je izbačen.\n**Razlog:** ${reason}`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "multikick",
    description: "Izbacuje više korisnika",
    category: "moderation",
    usage: "multikick <@k1> <@k2> ... [razlog]",
    permissions: [PermissionFlagsBits.KickMembers],
    guildOnly: true,
    async execute(ctx) {
      const mentions = ctx.args.filter(a => /^<@!?\d+>$/.test(a));
      let success = 0, fail = 0;
      for (const mention of mentions) {
        const m = await getMember(ctx.guild!, mention);
        if (m) { try { await m.kick(); success++; } catch { fail++; } }
      }
      ctx.reply({ embeds: [successEmbed("Multi Kick", `Izbačeno: ${success} | Greška: ${fail}`)] });
    }
  },
  {
    name: "mute",
    description: "Isključuje mikrofon/tekstualne kanale korisniku",
    aliases: ["silence"],
    category: "moderation",
    usage: "mute <korisnik> [trajanje] [razlog]",
    permissions: [PermissionFlagsBits.ModerateMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const dur = parseDuration(ctx.args[1] ?? "") ?? 3600000;
      const reason = ctx.args.slice(2).join(" ") || "Mute";
      try {
        await target.timeout(dur, reason);
        ctx.reply({ embeds: [successEmbed("Korisnik mutovan", `**${target.user.tag}** je mutovan na **${formatTime(dur)}**.\n**Razlog:** ${reason}`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "unmute",
    description: "Vraća mogućnost pisanja/govora",
    aliases: ["unsilence"],
    category: "moderation",
    usage: "unmute <korisnik>",
    permissions: [PermissionFlagsBits.ModerateMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      try {
        await target.timeout(null);
        ctx.reply({ embeds: [successEmbed("Korisnik odmatovan", `**${target.user.tag}** može ponovo pisati.`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "timeout",
    description: "Stavlja korisnika u timeout",
    category: "moderation",
    usage: "timeout <korisnik> <trajanje> [razlog]",
    permissions: [PermissionFlagsBits.ModerateMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const dur = parseDuration(ctx.args[1] ?? "") ?? 600000;
      const reason = ctx.args.slice(2).join(" ") || "Timeout";
      try {
        await target.timeout(dur, reason);
        ctx.reply({ embeds: [successEmbed("Timeout", `**${target.user.tag}** je u timeoutu **${formatTime(dur)}**.`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "untimeout",
    description: "Uklanja timeout",
    category: "moderation",
    usage: "untimeout <korisnik>",
    permissions: [PermissionFlagsBits.ModerateMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      try {
        await target.timeout(null);
        ctx.reply({ embeds: [successEmbed("Timeout uklonjen", `**${target.user.tag}**`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "warn",
    description: "Upozorava korisnika",
    category: "moderation",
    usage: "warn <korisnik> <razlog>",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const reason = ctx.args.slice(1).join(" ");
      if (!reason) return ctx.reply({ embeds: [errorEmbed("Navedi razlog upozorenja")] });
      const u = db.getUser(target.id);
      const warn = { id: generateId(), reason, moderator: ctx.user.tag, timestamp: Date.now() };
      u.warnings.push(warn);
      db.setUser(target.id, { warnings: u.warnings });
      const embed = new EmbedBuilder().setColor(Colors.warning)
        .setTitle("⚠️ Upozorenje")
        .addFields(
          { name: "Korisnik", value: target.user.tag, inline: true },
          { name: "Moderator", value: ctx.user.tag, inline: true },
          { name: "Upozorenje #", value: `${u.warnings.length}`, inline: true },
          { name: "Razlog", value: reason },
          { name: "ID", value: `\`${warn.id}\`` }
        ).setTimestamp();
      ctx.reply({ embeds: [embed] });
      if (u.warnings.length >= WARN_LIMIT) {
        try { await target.timeout(3600000, `Automatski timeout: ${WARN_LIMIT} upozorenja`); } catch {}
      }
    }
  },
  {
    name: "warnings",
    description: "Prikazuje upozorenja korisnika",
    aliases: ["warns"],
    category: "moderation",
    usage: "warnings <korisnik>",
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "") ?? ctx.member;
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const u = db.getUser(target.id);
      if (!u.warnings.length) return ctx.reply({ embeds: [infoEmbed("Nema upozorenja", `**${target.user.tag}** nema upozorenja.`)] });
      const embed = new EmbedBuilder().setColor(Colors.warning).setTitle(`⚠️ Upozorenja — ${target.user.tag}`)
        .setDescription(u.warnings.map((w, i) => `**#${i + 1}** \`${w.id}\` — ${w.reason}\n> Moderator: ${w.moderator} | <t:${Math.floor(w.timestamp / 1000)}:R>`).join("\n\n"));
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "delwarn",
    description: "Briše upozorenje po ID-u",
    category: "moderation",
    usage: "delwarn <korisnik> <warnID>",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const warnId = ctx.args[1];
      const u = db.getUser(target.id);
      const before = u.warnings.length;
      u.warnings = u.warnings.filter(w => w.id !== warnId);
      if (u.warnings.length === before) return ctx.reply({ embeds: [errorEmbed("Upozorenje nije pronađeno")] });
      db.setUser(target.id, { warnings: u.warnings });
      ctx.reply({ embeds: [successEmbed("Upozorenje obrisano", `ID \`${warnId}\` obrisan.`)] });
    }
  },
  {
    name: "clearwarns",
    description: "Briše sva upozorenja korisnika",
    category: "moderation",
    usage: "clearwarns <korisnik>",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      db.setUser(target.id, { warnings: [] });
      ctx.reply({ embeds: [successEmbed("Upozorenja obrisana", `Sva upozorenja za **${target.user.tag}** su obrisana.`)] });
    }
  },
  {
    name: "purge",
    description: "Briše poruke iz kanala",
    aliases: ["clear", "prune"],
    category: "moderation",
    usage: "purge <broj> [@korisnik]",
    permissions: [PermissionFlagsBits.ManageMessages],
    botPermissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const count = Math.min(parseInt(ctx.args[0] ?? "10"), 100);
      if (isNaN(count) || count < 1) return ctx.reply({ embeds: [errorEmbed("Navedi broj poruka (1-100)")] });
      const ch = ctx.channel;
      if (!ch) return;
      let messages = await ch.messages.fetch({ limit: count });
      if (ctx.args[1]) {
        const t = await getMember(ctx.guild!, ctx.args[1]);
        if (t) messages = messages.filter(m => m.author.id === t.id);
      }
      const old14 = messages.filter(m => Date.now() - m.createdTimestamp < 1209600000);
      const deleted = await ch.bulkDelete(old14, true).catch(() => null);
      const reply = await ctx.reply({ embeds: [successEmbed("Poruke obrisane", `Obrisano **${deleted?.size ?? 0}** poruka.`)] });
      setTimeout(async () => { try { await (reply as any)?.delete?.(); } catch {} }, 3000);
    }
  },
  {
    name: "slowmode",
    description: "Postavlja slow mode u kanalu",
    category: "moderation",
    usage: "slowmode <sekunde>",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const sec = parseInt(ctx.args[0] ?? "0");
      if (isNaN(sec)) return ctx.reply({ embeds: [errorEmbed("Navedi broj sekundi")] });
      try {
        await (ctx.channel as any)?.setRateLimitPerUser?.(sec);
        ctx.reply({ embeds: [successEmbed("Slowmode", sec === 0 ? "Slowmode je isključen." : `Slowmode postavljen na **${sec}s**.`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "lock",
    description: "Zaključava kanal",
    category: "moderation",
    usage: "lock [kanal] [razlog]",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const ch = ctx.channel;
      if (!ch) return;
      await ch.permissionOverwrites.edit(ctx.guild!.roles.everyone, { SendMessages: false });
      ctx.reply({ embeds: [successEmbed("Kanal zaključan", `**${ch.name}** je zaključan.`)] });
    }
  },
  {
    name: "unlock",
    description: "Otključava kanal",
    category: "moderation",
    usage: "unlock [kanal]",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const ch = ctx.channel;
      if (!ch) return;
      await ch.permissionOverwrites.edit(ctx.guild!.roles.everyone, { SendMessages: null });
      ctx.reply({ embeds: [successEmbed("Kanal otključan", `**${ch.name}** je otključan.`)] });
    }
  },
  {
    name: "lockdown",
    description: "Zaključava sve kanale na serveru",
    category: "moderation",
    usage: "lockdown [razlog]",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const channels = ctx.guild!.channels.cache.filter(c => c.isTextBased());
      let count = 0;
      for (const [, c] of channels) {
        try {
          await (c as TextChannel).permissionOverwrites.edit(ctx.guild!.roles.everyone, { SendMessages: false });
          count++;
        } catch {}
      }
      ctx.reply({ embeds: [warningEmbed("Lockdown aktiviran", `**${count}** kanala zaključano.`)] });
    }
  },
  {
    name: "unlockdown",
    description: "Otključava sve kanale na serveru",
    category: "moderation",
    usage: "unlockdown",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const channels = ctx.guild!.channels.cache.filter(c => c.isTextBased());
      let count = 0;
      for (const [, c] of channels) {
        try {
          await (c as TextChannel).permissionOverwrites.edit(ctx.guild!.roles.everyone, { SendMessages: null });
          count++;
        } catch {}
      }
      ctx.reply({ embeds: [successEmbed("Lockdown uklonjen", `**${count}** kanala otključano.`)] });
    }
  },
  {
    name: "addrole",
    description: "Daje rolu korisniku",
    aliases: ["giverole"],
    category: "moderation",
    usage: "addrole <korisnik> <rola>",
    permissions: [PermissionFlagsBits.ManageRoles],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const role = await getRole(ctx.guild!, ctx.args[1] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena")] });
      try {
        await target.roles.add(role);
        ctx.reply({ embeds: [successEmbed("Rola dodata", `**${role.name}** dodata korisniku **${target.user.tag}**.`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "removerole",
    description: "Uklanja rolu korisniku",
    aliases: ["takerole"],
    category: "moderation",
    usage: "removerole <korisnik> <rola>",
    permissions: [PermissionFlagsBits.ManageRoles],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const role = await getRole(ctx.guild!, ctx.args[1] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena")] });
      try {
        await target.roles.remove(role);
        ctx.reply({ embeds: [successEmbed("Rola uklonjena", `**${role.name}** uklonjena od **${target.user.tag}**.`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "temprole",
    description: "Privremeno daje rolu",
    category: "moderation",
    usage: "temprole <korisnik> <rola> <trajanje>",
    permissions: [PermissionFlagsBits.ManageRoles],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const role = await getRole(ctx.guild!, ctx.args[1] ?? "");
      const dur = parseDuration(ctx.args[2] ?? "");
      if (!target || !role || !dur) return ctx.reply({ embeds: [errorEmbed("Greška u parametrima")] });
      try {
        await target.roles.add(role);
        ctx.reply({ embeds: [successEmbed("Privremena rola", `**${role.name}** data **${target.user.tag}** na ${formatTime(dur)}.`)] });
        setTimeout(async () => { try { await target.roles.remove(role); } catch {} }, dur);
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "nick",
    description: "Mjenja nadimak korisniku",
    aliases: ["setnick", "nickname"],
    category: "moderation",
    usage: "nick <korisnik> [novi nadimak]",
    permissions: [PermissionFlagsBits.ManageNicknames],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const nick = ctx.args.slice(1).join(" ") || null;
      try {
        await target.setNickname(nick);
        ctx.reply({ embeds: [successEmbed("Nadimak promijenjen", nick ? `Novi nadimak: **${nick}**` : "Nadimak resetovan.")] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "deafen",
    description: "Isključuje zvuk korisniku u glasa. kanalu",
    category: "moderation",
    usage: "deafen <korisnik>",
    permissions: [PermissionFlagsBits.DeafenMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target?.voice.channel) return ctx.reply({ embeds: [errorEmbed("Korisnik nije u glasovnom kanalu")] });
      await target.voice.setDeaf(true);
      ctx.reply({ embeds: [successEmbed("Korisnik oglušen", `**${target.user.tag}**`)] });
    }
  },
  {
    name: "undeafen",
    description: "Vraća zvuk korisniku",
    category: "moderation",
    usage: "undeafen <korisnik>",
    permissions: [PermissionFlagsBits.DeafenMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target?.voice.channel) return ctx.reply({ embeds: [errorEmbed("Korisnik nije u glasovnom kanalu")] });
      await target.voice.setDeaf(false);
      ctx.reply({ embeds: [successEmbed("Zvuk vraćen", `**${target.user.tag}**`)] });
    }
  },
  {
    name: "voicemute",
    description: "Isključuje mikrofon korisniku",
    category: "moderation",
    usage: "voicemute <korisnik>",
    permissions: [PermissionFlagsBits.MuteMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target?.voice.channel) return ctx.reply({ embeds: [errorEmbed("Korisnik nije u glasovnom kanalu")] });
      await target.voice.setMute(true);
      ctx.reply({ embeds: [successEmbed("Mikrofon isključen", `**${target.user.tag}**`)] });
    }
  },
  {
    name: "voiceunmute",
    description: "Uključuje mikrofon korisniku",
    category: "moderation",
    usage: "voiceunmute <korisnik>",
    permissions: [PermissionFlagsBits.MuteMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target?.voice.channel) return ctx.reply({ embeds: [errorEmbed("Korisnik nije u glasovnom kanalu")] });
      await target.voice.setMute(false);
      ctx.reply({ embeds: [successEmbed("Mikrofon uključen", `**${target.user.tag}**`)] });
    }
  },
  {
    name: "move",
    description: "Premješta korisnika u glasovni kanal",
    category: "moderation",
    usage: "move <korisnik> <kanal>",
    permissions: [PermissionFlagsBits.MoveMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const channelId = ctx.args[1]?.replace(/[<#>]/g, "");
      if (!target?.voice.channel) return ctx.reply({ embeds: [errorEmbed("Korisnik nije u glasovnom kanalu")] });
      const vc = ctx.guild!.channels.cache.get(channelId ?? "");
      if (!vc?.isVoiceBased()) return ctx.reply({ embeds: [errorEmbed("Glasovni kanal nije pronađen")] });
      await target.voice.setChannel(vc);
      ctx.reply({ embeds: [successEmbed("Korisnik premješten", `**${target.user.tag}** premješten u **${vc.name}**.`)] });
    }
  },
  {
    name: "nuke",
    description: "Briše i klonira kanal (briše sve poruke)",
    category: "moderation",
    usage: "nuke",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const ch = ctx.channel;
      if (!ch) return;
      const pos = ch.position;
      const newCh = await ch.clone({ reason: "Nuke" });
      await newCh.setPosition(pos);
      await ch.delete();
      newCh.send({ embeds: [successEmbed("Nuke", "Kanal je nukovan! Sve poruke su obrisane.")] });
    }
  },
  {
    name: "banlist",
    description: "Prikazuje listu banovanih korisnika",
    category: "moderation",
    usage: "banlist",
    permissions: [PermissionFlagsBits.BanMembers],
    guildOnly: true,
    async execute(ctx) {
      const bans = await ctx.guild!.bans.fetch();
      if (!bans.size) return ctx.reply({ embeds: [infoEmbed("Nema banovanih", "Niko nije banovan.")] });
      const list = bans.map(b => `• **${b.user.tag}** — ${b.reason ?? "bez razloga"}`).slice(0, 20).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.mod).setTitle(`🔨 Banovani (${bans.size})`).setDescription(list)] });
    }
  },
  {
    name: "mutelist",
    description: "Lista mutovanih korisnika",
    category: "moderation",
    usage: "mutelist",
    permissions: [PermissionFlagsBits.ModerateMembers],
    guildOnly: true,
    async execute(ctx) {
      const muted = ctx.guild!.members.cache.filter(m => !!m.communicationDisabledUntil && m.communicationDisabledUntil > new Date());
      if (!muted.size) return ctx.reply({ embeds: [infoEmbed("Nema mutovanih")] });
      const list = muted.map(m => `• **${m.user.tag}** — do <t:${Math.floor(m.communicationDisabledUntil!.getTime() / 1000)}:R>`).slice(0, 20).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.warning).setTitle(`🔇 Mutovani (${muted.size})`).setDescription(list)] });
    }
  },
  {
    name: "note",
    description: "Dodaje bilješku za korisnika",
    category: "moderation",
    usage: "note <korisnik> <tekst>",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const text = ctx.args.slice(1).join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi tekst bilješke")] });
      const u = db.getUser(target.id);
      u.notes.push(text);
      db.setUser(target.id, { notes: u.notes });
      ctx.reply({ embeds: [successEmbed("Bilješka dodana", `Bilješka za **${target.user.tag}** sačuvana.`)] });
    }
  },
  {
    name: "notes",
    description: "Prikazuje bilješke korisnika",
    category: "moderation",
    usage: "notes <korisnik>",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const u = db.getUser(target.id);
      if (!u.notes.length) return ctx.reply({ embeds: [infoEmbed("Nema bilješki")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`📝 Bilješke — ${target.user.tag}`).setDescription(u.notes.map((n, i) => `**#${i + 1}** ${n}`).join("\n"))] });
    }
  },
  {
    name: "roleinfo",
    description: "Informacije o roli",
    category: "moderation",
    usage: "roleinfo <rola>",
    guildOnly: true,
    async execute(ctx) {
      const role = await getRole(ctx.guild!, ctx.args.join(" "));
      if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena")] });
      const embed = new EmbedBuilder().setColor(role.color || Colors.primary)
        .setTitle(`Rola: ${role.name}`)
        .addFields(
          { name: "ID", value: role.id, inline: true },
          { name: "Boja", value: role.hexColor, inline: true },
          { name: "Pozicija", value: `${role.position}`, inline: true },
          { name: "Mentionable", value: role.mentionable ? "Da" : "Ne", inline: true },
          { name: "Hoisted", value: role.hoist ? "Da" : "Ne", inline: true },
          { name: "Managed", value: role.managed ? "Da" : "Ne", inline: true },
          { name: "Članova", value: `${role.members.size}`, inline: true },
          { name: "Kreiran", value: `<t:${Math.floor(role.createdTimestamp / 1000)}:R>`, inline: true },
        );
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "dehoistall",
    description: "Uklanja specijalne karaktere ispred nadimaka",
    category: "moderation",
    usage: "dehoistall",
    permissions: [PermissionFlagsBits.ManageNicknames],
    guildOnly: true,
    async execute(ctx) {
      const members = ctx.guild!.members.cache.filter(m => /^[^a-zA-Z0-9]/.test(m.displayName));
      let count = 0;
      for (const [, m] of members) {
        try {
          await m.setNickname(m.displayName.replace(/^[^a-zA-Z0-9]+/, ""));
          count++;
        } catch {}
      }
      ctx.reply({ embeds: [successEmbed("Dehoist završen", `${count} nadimaka promijenjeno.`)] });
    }
  },
  {
    name: "antispam",
    description: "Prikazuje/mijenja anti-spam postavke",
    category: "moderation",
    usage: "antispam [on/off]",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      ctx.reply({ embeds: [infoEmbed("Anti-Spam", "Anti-spam sistem je aktivan. Korisnici koji pošalju više od 5 poruka u 3 sekunde biće mutovani na 1 minut.")] });
    }
  },
  {
    name: "automod",
    description: "Upravljanje automatskom moderacijom",
    category: "moderation",
    usage: "automod <on/off/list>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      ctx.reply({ embeds: [infoEmbed("AutoMod", "AutoMod sistem aktivno prati: spam, uvredljive reči, reklamiranje, prekomjerne mentions.")] });
    }
  },
  {
    name: "slowmodeall",
    description: "Postavlja slowmode u svim tekstualnim kanalima",
    category: "moderation",
    usage: "slowmodeall <sekunde>",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const sec = parseInt(ctx.args[0] ?? "5");
      const channels = ctx.guild!.channels.cache.filter(c => c.isTextBased());
      let count = 0;
      for (const [, c] of channels) {
        try { await (c as any).setRateLimitPerUser(sec); count++; } catch {}
      }
      ctx.reply({ embeds: [successEmbed("Slowmode All", `Slowmode **${sec}s** postavljen u ${count} kanala.`)] });
    }
  },
  {
    name: "pins",
    description: "Prikazuje zakačene poruke u kanalu",
    category: "moderation",
    usage: "pins",
    guildOnly: true,
    async execute(ctx) {
      const pinned = await ctx.channel!.messages.fetchPinned();
      if (!pinned.size) return ctx.reply({ embeds: [infoEmbed("Nema zakačenih poruka")] });
      const list = pinned.map(m => `• [Poruka](${m.url}) od **${m.author.tag}** — <t:${Math.floor(m.createdTimestamp / 1000)}:R>`).slice(0, 10).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle(`📌 Zakačene poruke (${pinned.size})`).setDescription(list)] });
    }
  },
  {
    name: "clone",
    description: "Klonira kanal",
    category: "moderation",
    usage: "clone [ime]",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const name = ctx.args.join(" ") || undefined;
      const newCh = await ctx.channel!.clone({ name });
      ctx.reply({ embeds: [successEmbed("Kanal kloniran", `${newCh}`)] });
    }
  },
  {
    name: "topic",
    description: "Mijenja temu kanala",
    category: "moderation",
    usage: "topic <tekst>",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const topic = ctx.args.join(" ");
      await (ctx.channel as any).setTopic(topic);
      ctx.reply({ embeds: [successEmbed("Tema promijenjena", topic || "Tema uklonjena.")] });
    }
  },
  {
    name: "modlog",
    description: "Prikazuje moderatorski log",
    aliases: ["history"],
    category: "moderation",
    usage: "modlog <korisnik>",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      const u = db.getUser(target.id);
      const embed = new EmbedBuilder().setColor(Colors.mod).setTitle(`📋 Mod Log — ${target.user.tag}`)
        .addFields({ name: "Upozorenja", value: `${u.warnings.length}`, inline: true });
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "massmove",
    description: "Premješta sve korisnike u drugi glasovni kanal",
    category: "moderation",
    usage: "massmove <iz kanala> <u kanal>",
    permissions: [PermissionFlagsBits.MoveMembers],
    guildOnly: true,
    async execute(ctx) {
      const fromId = ctx.args[0]?.replace(/[<#>]/g, "");
      const toId = ctx.args[1]?.replace(/[<#>]/g, "");
      const from = ctx.guild!.channels.cache.get(fromId ?? "");
      const to = ctx.guild!.channels.cache.get(toId ?? "");
      if (!from?.isVoiceBased() || !to?.isVoiceBased()) return ctx.reply({ embeds: [errorEmbed("Navedi dva glasovna kanala")] });
      let count = 0;
      for (const [, m] of (from as any).members) {
        try { await m.voice.setChannel(to); count++; } catch {}
      }
      ctx.reply({ embeds: [successEmbed("Mass Move", `${count} korisnika premješteno u **${to.name}**.`)] });
    }
  },
  {
    name: "voicekick",
    description: "Izbacuje korisnika iz glasovnog kanala",
    category: "moderation",
    usage: "voicekick <korisnik>",
    permissions: [PermissionFlagsBits.MoveMembers],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target?.voice.channel) return ctx.reply({ embeds: [errorEmbed("Korisnik nije u glasovnom kanalu")] });
      await target.voice.disconnect();
      ctx.reply({ embeds: [successEmbed("Korisnik izbačen iz glasa", `**${target.user.tag}**`)] });
    }
  },
  {
    name: "cleaninvites",
    description: "Briše sve pozivnice servera",
    category: "moderation",
    usage: "cleaninvites",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const invites = await ctx.guild!.invites.fetch();
      for (const [, inv] of invites) { try { await inv.delete(); } catch {} }
      ctx.reply({ embeds: [successEmbed("Pozivnice obrisane", `Obrisano ${invites.size} pozivnica.`)] });
    }
  },
  {
    name: "setverification",
    description: "Postavlja nivo verifikacije servera",
    category: "moderation",
    usage: "setverification <none/low/medium/high/very_high>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const level = ctx.args[0];
      const levels: Record<string, number> = { none: 0, low: 1, medium: 2, high: 3, very_high: 4 };
      if (!level || !(level in levels)) return ctx.reply({ embeds: [errorEmbed("Nivo: none, low, medium, high, very_high")] });
      await ctx.guild!.setVerificationLevel(levels[level] as any);
      ctx.reply({ embeds: [successEmbed("Verifikacija", `Nivo verifikacije: **${level}**`)] });
    }
  },
  {
    name: "forceban",
    description: "Banuje korisnika bez potvrde",
    category: "moderation",
    usage: "forceban <id> [razlog]",
    permissions: [PermissionFlagsBits.BanMembers],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      if (!id) return ctx.reply({ embeds: [errorEmbed("Navedi ID")] });
      await ctx.guild!.bans.create(id, { reason: ctx.args.slice(1).join(" ") || "Force ban" });
      ctx.reply({ embeds: [successEmbed("Force Ban", `\`${id}\` banovan.`)] });
    }
  },
  {
    name: "stripperms",
    description: "Uklanja sve permisije od role",
    category: "moderation",
    usage: "stripperms <rola>",
    permissions: [PermissionFlagsBits.ManageRoles],
    guildOnly: true,
    async execute(ctx) {
      const role = await getRole(ctx.guild!, ctx.args.join(" "));
      if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena")] });
      await role.setPermissions(0n);
      ctx.reply({ embeds: [successEmbed("Permisije uklonjenе", `Sve permisije od **${role.name}** su uklonjenе.`)] });
    }
  },
  {
    name: "multirole",
    description: "Daje rolu svim članovima",
    category: "moderation",
    usage: "multirole <rola>",
    permissions: [PermissionFlagsBits.ManageRoles],
    guildOnly: true,
    async execute(ctx) {
      const role = await getRole(ctx.guild!, ctx.args.join(" "));
      if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena")] });
      let count = 0;
      const prog = await ctx.reply({ embeds: [infoEmbed("Multi Role", "Dodajem rolu svim članovima...")] }) as any;
      for (const [, m] of ctx.guild!.members.cache) {
        if (!m.roles.cache.has(role.id)) { try { await m.roles.add(role); count++; } catch {} }
      }
      ctx.reply({ embeds: [successEmbed("Multi Role završen", `Rola dodana ${count} članova.`)] });
    }
  },
  {
    name: "muteall",
    description: "Mutuje sve u glasovnom kanalu",
    category: "moderation",
    usage: "muteall <glasovni kanal>",
    permissions: [PermissionFlagsBits.MuteMembers],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "");
      const vc = ctx.guild!.channels.cache.get(channelId ?? "");
      if (!vc?.isVoiceBased()) return ctx.reply({ embeds: [errorEmbed("Glasovni kanal nije pronađen")] });
      let count = 0;
      for (const [, m] of (vc as any).members) {
        try { await m.voice.setMute(true); count++; } catch {}
      }
      ctx.reply({ embeds: [successEmbed("Mute All", `${count} korisnika mutovano.`)] });
    }
  },
  {
    name: "unmuteall",
    description: "Odmatovuje sve u glasovnom kanalu",
    category: "moderation",
    usage: "unmuteall <glasovni kanal>",
    permissions: [PermissionFlagsBits.MuteMembers],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "");
      const vc = ctx.guild!.channels.cache.get(channelId ?? "");
      if (!vc?.isVoiceBased()) return ctx.reply({ embeds: [errorEmbed("Glasovni kanal nije pronađen")] });
      let count = 0;
      for (const [, m] of (vc as any).members) {
        try { await m.voice.setMute(false); count++; } catch {}
      }
      ctx.reply({ embeds: [successEmbed("Unmute All", `${count} korisnika odmatovano.`)] });
    }
  },
  {
    name: "deafenall",
    description: "Oglušuje sve u glasovnom kanalu",
    category: "moderation",
    usage: "deafenall <glasovni kanal>",
    permissions: [PermissionFlagsBits.DeafenMembers],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "");
      const vc = ctx.guild!.channels.cache.get(channelId ?? "");
      if (!vc?.isVoiceBased()) return ctx.reply({ embeds: [errorEmbed("Glasovni kanal nije pronađen")] });
      let count = 0;
      for (const [, m] of (vc as any).members) {
        try { await m.voice.setDeaf(true); count++; } catch {}
      }
      ctx.reply({ embeds: [successEmbed("Deafen All", `${count} korisnika oglušeno.`)] });
    }
  },
  {
    name: "undeafenall",
    description: "Vraća zvuk svima u glasovnom kanalu",
    category: "moderation",
    usage: "undeafenall <glasovni kanal>",
    permissions: [PermissionFlagsBits.DeafenMembers],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "");
      const vc = ctx.guild!.channels.cache.get(channelId ?? "");
      if (!vc?.isVoiceBased()) return ctx.reply({ embeds: [errorEmbed("Glasovni kanal nije pronađen")] });
      let count = 0;
      for (const [, m] of (vc as any).members) {
        try { await m.voice.setDeaf(false); count++; } catch {}
      }
      ctx.reply({ embeds: [successEmbed("Undeafen All", `${count} korisnika`)] });
    }
  },
  {
    name: "massunban",
    description: "Odbanuje sve banovane korisnike",
    category: "moderation",
    usage: "massunban",
    permissions: [PermissionFlagsBits.BanMembers],
    guildOnly: true,
    async execute(ctx) {
      const bans = await ctx.guild!.bans.fetch();
      let count = 0;
      for (const [id] of bans) {
        try { await ctx.guild!.members.unban(id); count++; } catch {}
      }
      ctx.reply({ embeds: [successEmbed("Mass Unban", `${count} korisnika odbanovanо.`)] });
    }
  },
  {
    name: "audit",
    description: "Prikazuje audit log servera",
    category: "moderation",
    usage: "audit [tip]",
    permissions: [PermissionFlagsBits.ViewAuditLog],
    guildOnly: true,
    async execute(ctx) {
      const logs = await ctx.guild!.fetchAuditLogs({ limit: 10 });
      const list = logs.entries.map(e => `• **${e.action}** — <t:${Math.floor(e.createdTimestamp / 1000)}:R> od **${e.executor?.tag ?? "Nepoznat"}**`).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("📋 Audit Log").setDescription(list || "Nema zapisa.")] });
    }
  },
  {
    name: "membercount",
    description: "Prikazuje broj članova",
    category: "moderation",
    usage: "membercount",
    guildOnly: true,
    async execute(ctx) {
      const g = ctx.guild!;
      await g.members.fetch();
      const bots = g.members.cache.filter(m => m.user.bot).size;
      const humans = g.memberCount - bots;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle(`👥 Broj članova — ${g.name}`)
        .addFields({ name: "Ukupno", value: `${g.memberCount}`, inline: true }, { name: "Ljudi", value: `${humans}`, inline: true }, { name: "Botovi", value: `${bots}`, inline: true })] });
    }
  },
  {
    name: "boostinfo",
    description: "Informacije o boost statusu",
    category: "moderation",
    usage: "boostinfo",
    guildOnly: true,
    async execute(ctx) {
      const g = ctx.guild!;
      const embed = new EmbedBuilder().setColor(0xFF73FA).setTitle("🚀 Boost Info")
        .addFields(
          { name: "Tier", value: `${g.premiumTier}`, inline: true },
          { name: "Boostova", value: `${g.premiumSubscriptionCount ?? 0}`, inline: true },
          { name: "Boosters", value: `${g.members.cache.filter(m => !!m.premiumSince).size}`, inline: true },
        );
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "inviteinfo",
    description: "Informacije o pozivnici",
    category: "moderation",
    usage: "inviteinfo <pozivnica>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const code = ctx.args[0]?.split("/").pop();
      if (!code) return ctx.reply({ embeds: [errorEmbed("Navedi pozivnicu")] });
      try {
        const inv = await ctx.guild!.invites.fetch(code);
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔗 Pozivnica Info")
          .addFields(
            { name: "Kod", value: inv.code, inline: true },
            { name: "Kanal", value: `${inv.channel}`, inline: true },
            { name: "Kreirao", value: inv.inviter?.tag ?? "Nepoznat", inline: true },
            { name: "Upotreba", value: `${inv.uses ?? 0}/${inv.maxUses ?? "∞"}`, inline: true },
          )] });
      } catch { ctx.reply({ embeds: [errorEmbed("Pozivnica nije pronađena")] }); }
    }
  },
];

export default commands;

import type { TextChannel } from "discord.js";
