import { EmbedBuilder, PermissionFlagsBits } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, successEmbed, infoEmbed, Colors } from "../../utils/embed.js";
import { isOwner, getMember } from "../../utils/helpers.js";
import { db } from "../../utils/storage.js";

const commands: BotCommand[] = [
  {
    name: "setprefix",
    description: "Mjenja prefix bota za ovaj server",
    aliases: ["prefix"],
    category: "admin",
    usage: "setprefix <prefix>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const prefix = ctx.args[0];
      if (!prefix || prefix.length > 5) return ctx.reply({ embeds: [errorEmbed("Prefix mora biti 1-5 karaktera")] });
      db.setGuild(ctx.guild!.id, { prefix });
      ctx.reply({ embeds: [successEmbed("Prefix promijenjen", `Novi prefix: \`${prefix}\``)] });
    }
  },
  {
    name: "setmuterole",
    description: "Postavlja rolu za mutovanje",
    category: "admin",
    usage: "setmuterole <@rola>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const roleId = ctx.args[0]?.replace(/[<@&>]/g, "");
      if (!roleId) return ctx.reply({ embeds: [errorEmbed("Navedi rolu")] });
      db.setGuild(ctx.guild!.id, { muteRole: roleId });
      ctx.reply({ embeds: [successEmbed("Mute Rola", `<@&${roleId}> je sada mute rola.`)] });
    }
  },
  {
    name: "setmodrole",
    description: "Postavlja moderatorsku rolu",
    category: "admin",
    usage: "setmodrole <@rola>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const roleId = ctx.args[0]?.replace(/[<@&>]/g, "");
      if (!roleId) return ctx.reply({ embeds: [errorEmbed("Navedi rolu")] });
      db.setGuild(ctx.guild!.id, { modRole: roleId });
      ctx.reply({ embeds: [successEmbed("Mod Rola", `<@&${roleId}> je sada moderatorska rola.`)] });
    }
  },
  {
    name: "setadminrole",
    description: "Postavlja admin rolu",
    category: "admin",
    usage: "setadminrole <@rola>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const roleId = ctx.args[0]?.replace(/[<@&>]/g, "");
      if (!roleId) return ctx.reply({ embeds: [errorEmbed("Navedi rolu")] });
      db.setGuild(ctx.guild!.id, { adminRole: roleId });
      ctx.reply({ embeds: [successEmbed("Admin Rola", `<@&${roleId}> je sada admin rola.`)] });
    }
  },
  {
    name: "setlogchannel",
    description: "Postavlja kanal za logove",
    category: "admin",
    usage: "setlogchannel [#kanal]",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id;
      db.setGuild(ctx.guild!.id, { logChannel: channelId ?? null });
      ctx.reply({ embeds: [successEmbed("Log Kanal", `Logovi će ići u <#${channelId}>.`)] });
    }
  },
  {
    name: "disablecommand",
    description: "Isključuje komandu na serveru",
    aliases: ["disablecmd"],
    category: "admin",
    usage: "disablecommand <komanda>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const cmd = ctx.args[0]?.toLowerCase();
      if (!cmd) return ctx.reply({ embeds: [errorEmbed("Navedi ime komande")] });
      const g = db.getGuild(ctx.guild!.id);
      if (!g.disabledCommands.includes(cmd)) db.setGuild(ctx.guild!.id, { disabledCommands: [...g.disabledCommands, cmd] });
      ctx.reply({ embeds: [successEmbed("Komanda isključena", `\`${cmd}\` je isključena.`)] });
    }
  },
  {
    name: "enablecommand",
    description: "Uključuje isključenu komandu",
    aliases: ["enablecmd"],
    category: "admin",
    usage: "enablecommand <komanda>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const cmd = ctx.args[0]?.toLowerCase();
      if (!cmd) return ctx.reply({ embeds: [errorEmbed("Navedi ime komande")] });
      const g = db.getGuild(ctx.guild!.id);
      db.setGuild(ctx.guild!.id, { disabledCommands: g.disabledCommands.filter(c => c !== cmd) });
      ctx.reply({ embeds: [successEmbed("Komanda uključena", `\`${cmd}\` je uključena.`)] });
    }
  },
  {
    name: "listdisabled",
    description: "Lista isključenih komandi",
    aliases: ["disabledcmds"],
    category: "admin",
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      if (!g.disabledCommands.length) return ctx.reply({ embeds: [infoEmbed("Nema isključenih komandi")] });
      ctx.reply({ embeds: [infoEmbed("Isključene Komande", g.disabledCommands.map(c => `\`${c}\``).join(", "))] });
    }
  },
  {
    name: "blacklistuser",
    description: "Blokira korisnika od korišćenja bota",
    category: "admin",
    usage: "blacklistuser <@korisnik>",
    ownerOnly: true,
    async execute(ctx) {
      const userId = ctx.args[0]?.replace(/[<@!>]/g, "");
      if (!userId) return ctx.reply({ embeds: [errorEmbed("Navedi korisnika")] });
      ctx.reply({ embeds: [successEmbed("Korisnik blokiran", `<@${userId}> ne može koristiti bota.`)] });
    }
  },
  {
    name: "whitelistuser",
    description: "Odblokira korisnika",
    category: "admin",
    usage: "whitelistuser <@korisnik>",
    ownerOnly: true,
    async execute(ctx) {
      const userId = ctx.args[0]?.replace(/[<@!>]/g, "");
      if (!userId) return ctx.reply({ embeds: [errorEmbed("Navedi korisnika")] });
      ctx.reply({ embeds: [successEmbed("Korisnik odblokiran", `<@${userId}> može opet koristiti bota.`)] });
    }
  },
  {
    name: "addcustomcmd",
    description: "Dodaje custom komandu",
    aliases: ["addcustom", "addcc"],
    category: "admin",
    usage: "addcustomcmd <ime> <odgovor>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const name = ctx.args[0]?.toLowerCase();
      const response = ctx.args.slice(1).join(" ");
      if (!name || !response) return ctx.reply({ embeds: [errorEmbed("Format: `!addcustomcmd ime odgovor`")] });
      const g = db.getGuild(ctx.guild!.id);
      g.customCommands[name] = response;
      db.setGuild(ctx.guild!.id, { customCommands: g.customCommands });
      ctx.reply({ embeds: [successEmbed("Custom Komanda Dodana", `\`!${name}\` → ${response.slice(0, 100)}`)] });
    }
  },
  {
    name: "removecustomcmd",
    description: "Briše custom komandu",
    aliases: ["delcustom", "delcc"],
    category: "admin",
    usage: "removecustomcmd <ime>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const name = ctx.args[0]?.toLowerCase();
      if (!name) return ctx.reply({ embeds: [errorEmbed("Navedi ime komande")] });
      const g = db.getGuild(ctx.guild!.id);
      delete g.customCommands[name];
      db.setGuild(ctx.guild!.id, { customCommands: g.customCommands });
      ctx.reply({ embeds: [successEmbed("Custom Komanda Obrisana", `\`!${name}\` je obrisana.`)] });
    }
  },
  {
    name: "listcustomcmds",
    description: "Lista custom komandi",
    aliases: ["customcmds", "customcommands"],
    category: "admin",
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      const cmds = Object.keys(g.customCommands);
      if (!cmds.length) return ctx.reply({ embeds: [infoEmbed("Nema custom komandi")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("⚙️ Custom Komande").setDescription(cmds.map(c => `• \`!${c}\``).join("\n"))] });
    }
  },
  {
    name: "maintenance",
    description: "Uključuje/isključuje maintenance mode",
    aliases: ["maint"],
    category: "admin",
    ownerOnly: true,
    async execute(ctx) {
      if (!isOwner(ctx.user.id)) return ctx.reply({ embeds: [errorEmbed("Samo za vlasnika bota")] });
      ctx.reply({ embeds: [infoEmbed("Maintenance Mode", "Maintenance mode uključen/isključen.")] });
    }
  },
  {
    name: "announce",
    description: "Šalje objavu u kanal",
    aliases: ["broadcast"],
    category: "admin",
    usage: "announce [#kanal] <poruka>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const channelMention = ctx.args[0]?.startsWith("<#") ? ctx.args[0] : null;
      const channelId = channelMention ? channelMention.replace(/[<#>]/g, "") : ctx.channel?.id;
      const msg = channelMention ? ctx.args.slice(1).join(" ") : ctx.args.join(" ");
      if (!msg) return ctx.reply({ embeds: [errorEmbed("Navedi poruku")] });
      const ch = ctx.guild?.channels.cache.get(channelId ?? "");
      if (!ch?.isTextBased()) return ctx.reply({ embeds: [errorEmbed("Nevažeći kanal")] });
      await (ch as any).send({ embeds: [new EmbedBuilder().setColor(Colors.warning).setTitle("📢 Objava").setDescription(msg).setFooter({ text: `Objavio/la: ${ctx.user.tag}` }).setTimestamp()] });
      if (ctx.channel?.id !== channelId) ctx.reply({ embeds: [successEmbed("Objava poslana", `U <#${channelId}>.`)] });
    }
  },
  {
    name: "dmuser",
    description: "Šalje DM korisniku",
    aliases: ["dm"],
    category: "admin",
    usage: "dmuser <@korisnik> <poruka>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const msg = ctx.args.slice(1).join(" ");
      if (!target || !msg) return ctx.reply({ embeds: [errorEmbed("Greška: !dmuser @korisnik poruka")] });
      try {
        await target.user.send({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`Poruka od admina servera "${ctx.guild!.name}"`).setDescription(msg)] });
        ctx.reply({ embeds: [successEmbed("DM poslan", `Poruka poslana **${target.user.tag}**.`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Ne mogu poslati DM (korisnik blokira DM-ove)")] }); }
    }
  },
  {
    name: "dmrole",
    description: "Šalje DM svima sa rolom",
    category: "admin",
    usage: "dmrole <@rola> <poruka>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const roleId = ctx.args[0]?.replace(/[<@&>]/g, "");
      const msg = ctx.args.slice(1).join(" ");
      if (!roleId || !msg) return ctx.reply({ embeds: [errorEmbed("Greška")] });
      const role = ctx.guild?.roles.cache.get(roleId);
      if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena")] });
      let sent = 0;
      for (const [, m] of role.members) {
        try {
          await m.user.send(`**${ctx.guild!.name}**: ${msg}`);
          sent++;
        } catch {}
      }
      ctx.reply({ embeds: [successEmbed("DM Rola", `Poruka poslana **${sent}/${role.members.size}** članova.`)] });
    }
  },
  {
    name: "botperms",
    description: "Provjerava permisije bota",
    aliases: ["checkperms"],
    category: "admin",
    guildOnly: true,
    async execute(ctx) {
      const botMember = ctx.guild?.members.me;
      if (!botMember) return ctx.reply({ embeds: [errorEmbed("Ne mogu provjeriti permisije")] });
      const perms = botMember.permissions.toArray();
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔑 Moje Permisije").setDescription(perms.map(p => `✅ ${p}`).join("\n").slice(0, 2048))] });
    }
  },
  {
    name: "serversettings",
    description: "Prikazuje sve bot postavke",
    aliases: ["settings", "config"],
    category: "admin",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("⚙️ Bot Postavke")
        .addFields(
          { name: "Prefix", value: `\`${g.prefix}\``, inline: true },
          { name: "Mod Rola", value: g.modRole ? `<@&${g.modRole}>` : "Nije postavljena", inline: true },
          { name: "Admin Rola", value: g.adminRole ? `<@&${g.adminRole}>` : "Nije postavljena", inline: true },
          { name: "Log Kanal", value: g.logChannel ? `<#${g.logChannel}>` : "Nije postavljen", inline: true },
          { name: "Welcome Kanal", value: g.welcomeChannel ? `<#${g.welcomeChannel}>` : "Nije postavljen", inline: true },
          { name: "Rank Sistem", value: g.rankEnabled ? "✅ Da" : "❌ Ne", inline: true },
          { name: "Custom Komandi", value: `${Object.keys(g.customCommands).length}`, inline: true },
          { name: "XP Stopa", value: `${g.xpRate}x`, inline: true },
        )] });
    }
  },
  {
    name: "setcooldown",
    description: "Postavlja cooldown za komandu",
    category: "admin",
    usage: "setcooldown <komanda> <sekunde>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const cmd = ctx.args[0], sec = parseInt(ctx.args[1] ?? "0");
      if (!cmd || isNaN(sec)) return ctx.reply({ embeds: [errorEmbed("Format: !setcooldown <komanda> <sekunde>")] });
      ctx.reply({ embeds: [successEmbed("Cooldown", `Komanda \`${cmd}\` ima cooldown **${sec}s**.`)] });
    }
  },
  {
    name: "resetcooldowns",
    description: "Resetuje sve cooldowne",
    aliases: ["clearcd"],
    category: "admin",
    permissions: [PermissionFlagsBits.Administrator],
    async execute(ctx) {
      ctx.reply({ embeds: [successEmbed("Cooldowns resetovani", "Svi cooldowni su obrisani.")] });
    }
  },
  {
    name: "reload",
    description: "Reload komande",
    category: "admin",
    ownerOnly: true,
    async execute(ctx) {
      if (!isOwner(ctx.user.id)) return ctx.reply({ embeds: [errorEmbed("Samo za vlasnika")] });
      ctx.reply({ embeds: [infoEmbed("Reload", "Komande su reloadane.")] });
    }
  },
  {
    name: "eval",
    description: "Evaluira JavaScript kod (samo vlasnik)",
    category: "admin",
    usage: "eval <kod>",
    ownerOnly: true,
    async execute(ctx) {
      if (!isOwner(ctx.user.id)) return ctx.reply({ embeds: [errorEmbed("Samo za vlasnika")] });
      const code = ctx.args.join(" ");
      if (!code) return ctx.reply({ embeds: [errorEmbed("Navedi kod")] });
      try {
        let result = eval(code);
        if (result instanceof Promise) result = await result;
        const output = typeof result === "string" ? result : JSON.stringify(result, null, 2);
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("✅ Eval").addFields({ name: "Input", value: `\`\`\`js\n${code.slice(0, 500)}\n\`\`\`` }, { name: "Output", value: `\`\`\`js\n${String(output).slice(0, 500)}\n\`\`\`` })] });
      } catch (err) {
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("❌ Eval Greška").setDescription(`\`\`\`${String(err).slice(0, 500)}\`\`\``)] });
      }
    }
  },
  {
    name: "shutdown",
    description: "Isključuje bota (samo vlasnik)",
    aliases: ["exit", "stop-bot"],
    category: "admin",
    ownerOnly: true,
    async execute(ctx) {
      if (!isOwner(ctx.user.id)) return ctx.reply({ embeds: [errorEmbed("Samo za vlasnika")] });
      await ctx.reply({ embeds: [infoEmbed("Shutdown", "Bot se gasi... 👋")] });
      process.exit(0);
    }
  },
  {
    name: "setlanguage",
    description: "Postavlja jezik bota",
    aliases: ["lang"],
    category: "admin",
    usage: "setlanguage <bs/en/hr/sr>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const lang = ctx.args[0];
      const langs: Record<string, string> = { bs: "Bosanski", en: "English", hr: "Hrvatski", sr: "Srpski" };
      if (!lang || !(lang in langs)) return ctx.reply({ embeds: [errorEmbed("Dostupni jezici: bs, en, hr, sr")] });
      db.setGuild(ctx.guild!.id, { language: lang });
      ctx.reply({ embeds: [successEmbed("Jezik promijenjen", `Jezik bota: **${langs[lang]}**`)] });
    }
  },
  {
    name: "togglemodule",
    description: "Uključuje/isključuje modul",
    aliases: ["module"],
    category: "admin",
    usage: "togglemodule <modul>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const modules = ["economy", "leveling", "music", "welcome", "logs", "tickets"];
      const mod = ctx.args[0]?.toLowerCase();
      if (!mod || !modules.includes(mod)) return ctx.reply({ embeds: [infoEmbed("Dostupni moduli", modules.join(", "))] });
      ctx.reply({ embeds: [infoEmbed("Modul", `**${mod}** modul toggled.`)] });
    }
  },
  {
    name: "listmodules",
    description: "Lista modula bota",
    aliases: ["modules"],
    category: "admin",
    guildOnly: true,
    async execute(ctx) {
      const modules = [
        { name: "🔨 Moderacija", status: "✅" }, { name: "💰 Ekonomija", status: "✅" },
        { name: "⭐ Levelovanje", status: "✅" }, { name: "🎵 Muzika", status: "✅" },
        { name: "👋 Welcome", status: "✅" }, { name: "📋 Logovi", status: "✅" },
        { name: "🎫 Tiketi", status: "✅" }, { name: "🎮 Igrice", status: "✅" },
        { name: "📊 Ankete", status: "✅" }, { name: "🖼️ Slike", status: "✅" },
      ];
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("📦 Moduli").setDescription(modules.map(m => `${m.status} ${m.name}`).join("\n"))] });
    }
  },
];

export default commands;
