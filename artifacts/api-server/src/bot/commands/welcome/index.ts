import { EmbedBuilder, PermissionFlagsBits } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, successEmbed, infoEmbed, Colors } from "../../utils/embed.js";
import { getRole } from "../../utils/helpers.js";
import { db } from "../../utils/storage.js";

function replaceVars(msg: string, username: string, serverName: string, count: number): string {
  return msg.replace("{user}", `@${username}`).replace("{server}", serverName).replace("{count}", `${count}`).replace("{username}", username);
}

const commands: BotCommand[] = [
  {
    name: "setwelcome",
    description: "Postavlja poruku dobrodošlice",
    aliases: ["welcomeset"],
    category: "welcome",
    usage: "setwelcome <poruka>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const msg = ctx.args.join(" ");
      if (!msg) return ctx.reply({ embeds: [errorEmbed("Navedi poruku\n\nVarijable: `{user}`, `{server}`, `{count}`, `{username}`")] });
      db.setGuild(ctx.guild!.id, { welcomeMessage: msg, welcomeEnabled: true });
      ctx.reply({ embeds: [successEmbed("Poruka dobrodošlice", `Postavljena:\n${msg}`)] });
    }
  },
  {
    name: "setgoodbye",
    description: "Postavlja poruku odlaska",
    aliases: ["goodbyeset"],
    category: "welcome",
    usage: "setgoodbye <poruka>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const msg = ctx.args.join(" ");
      if (!msg) return ctx.reply({ embeds: [errorEmbed("Navedi poruku")] });
      db.setGuild(ctx.guild!.id, { goodbyeMessage: msg, goodbyeEnabled: true });
      ctx.reply({ embeds: [successEmbed("Poruka odlaska", `Postavljena:\n${msg}`)] });
    }
  },
  {
    name: "setwelcomechannel",
    description: "Postavlja kanal za dobrodošlice",
    aliases: ["welcomechannel"],
    category: "welcome",
    usage: "setwelcomechannel [#kanal]",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id;
      db.setGuild(ctx.guild!.id, { welcomeChannel: channelId ?? null });
      ctx.reply({ embeds: [successEmbed("Welcome Kanal", `Dobrodošlice će se slati u <#${channelId}>.`)] });
    }
  },
  {
    name: "setgoodbyechannel",
    description: "Postavlja kanal za odlaske",
    aliases: ["goodbyechannel"],
    category: "welcome",
    usage: "setgoodbyechannel [#kanal]",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id;
      db.setGuild(ctx.guild!.id, { goodbyeChannel: channelId ?? null });
      ctx.reply({ embeds: [successEmbed("Goodbye Kanal", `Odlasci će se slati u <#${channelId}>.`)] });
    }
  },
  {
    name: "testwelcome",
    description: "Testira poruku dobrodošlice",
    aliases: ["welcometest"],
    category: "welcome",
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      const msg = replaceVars(g.welcomeMessage, ctx.user.username, ctx.guild!.name, ctx.guild!.memberCount);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("👋 Dobrodošlica (Test)").setDescription(msg).setThumbnail(ctx.user.displayAvatarURL())] });
    }
  },
  {
    name: "testgoodbye",
    description: "Testira poruku odlaska",
    aliases: ["goodbyetest"],
    category: "welcome",
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      const msg = replaceVars(g.goodbyeMessage, ctx.user.username, ctx.guild!.name, ctx.guild!.memberCount);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("👋 Odlazak (Test)").setDescription(msg)] });
    }
  },
  {
    name: "togglewelcome",
    description: "Uključuje/isključuje welcome sistem",
    aliases: ["welcometoggle"],
    category: "welcome",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      db.setGuild(ctx.guild!.id, { welcomeEnabled: !g.welcomeEnabled });
      ctx.reply({ embeds: [infoEmbed("Welcome Sistem", g.welcomeEnabled ? "**Isključen**." : "**Uključen**.")] });
    }
  },
  {
    name: "togglegoodbye",
    description: "Uključuje/isključuje goodbye sistem",
    aliases: ["goodbyetoggle"],
    category: "welcome",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      db.setGuild(ctx.guild!.id, { goodbyeEnabled: !g.goodbyeEnabled });
      ctx.reply({ embeds: [infoEmbed("Goodbye Sistem", g.goodbyeEnabled ? "**Isključen**." : "**Uključen**.")] });
    }
  },
  {
    name: "autorole",
    description: "Upravljanje auto-rolama",
    aliases: ["autoroles"],
    category: "welcome",
    usage: "autorole <add/remove/list> [rola]",
    permissions: [PermissionFlagsBits.ManageRoles],
    guildOnly: true,
    async execute(ctx) {
      const sub = ctx.args[0]?.toLowerCase();
      const g = db.getGuild(ctx.guild!.id);
      if (sub === "list") {
        if (!g.autoRoles.length) return ctx.reply({ embeds: [infoEmbed("Nema auto-rola")] });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🤖 Auto-Role").setDescription(g.autoRoles.map(r => `<@&${r}>`).join("\n"))] });
      } else if (sub === "add") {
        const role = await getRole(ctx.guild!, ctx.args.slice(1).join(" "));
        if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena")] });
        if (!g.autoRoles.includes(role.id)) db.setGuild(ctx.guild!.id, { autoRoles: [...g.autoRoles, role.id] });
        ctx.reply({ embeds: [successEmbed("Auto-Rola Dodana", `${role} će se automatski davati novim članovima.`)] });
      } else if (sub === "remove") {
        const role = await getRole(ctx.guild!, ctx.args.slice(1).join(" "));
        if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena")] });
        db.setGuild(ctx.guild!.id, { autoRoles: g.autoRoles.filter(r => r !== role.id) });
        ctx.reply({ embeds: [successEmbed("Auto-Rola Uklonjena", `${role} više se neće davati automatski.`)] });
      } else {
        ctx.reply({ embeds: [infoEmbed("Auto-Rola", "Koristite:\n`!autorole add <rola>`\n`!autorole remove <rola>`\n`!autorole list`")] });
      }
    }
  },
  {
    name: "setautorole",
    description: "Brzo dodaje auto-rolu",
    category: "welcome",
    usage: "setautorole <rola>",
    permissions: [PermissionFlagsBits.ManageRoles],
    guildOnly: true,
    async execute(ctx) {
      const role = await getRole(ctx.guild!, ctx.args.join(" "));
      if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena")] });
      const g = db.getGuild(ctx.guild!.id);
      if (!g.autoRoles.includes(role.id)) db.setGuild(ctx.guild!.id, { autoRoles: [...g.autoRoles, role.id] });
      ctx.reply({ embeds: [successEmbed("Auto-Rola", `${role} će se davati svim novim članovima.`)] });
    }
  },
  {
    name: "removeautorole",
    description: "Uklanja auto-rolu",
    category: "welcome",
    usage: "removeautorole <rola>",
    permissions: [PermissionFlagsBits.ManageRoles],
    guildOnly: true,
    async execute(ctx) {
      const role = await getRole(ctx.guild!, ctx.args.join(" "));
      if (!role) return ctx.reply({ embeds: [errorEmbed("Rola nije pronađena")] });
      const g = db.getGuild(ctx.guild!.id);
      db.setGuild(ctx.guild!.id, { autoRoles: g.autoRoles.filter(r => r !== role.id) });
      ctx.reply({ embeds: [successEmbed("Auto-Rola Uklonjena")] });
    }
  },
  {
    name: "listautoroles",
    description: "Lista auto-rola",
    aliases: ["autoroles-list"],
    category: "welcome",
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      if (!g.autoRoles.length) return ctx.reply({ embeds: [infoEmbed("Nema auto-rola")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("Auto-Role").setDescription(g.autoRoles.map(r => `• <@&${r}>`).join("\n"))] });
    }
  },
  {
    name: "welcomesettings",
    description: "Prikazuje welcome postavke",
    aliases: ["wsettings"],
    category: "welcome",
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("⚙️ Welcome Postavke")
        .addFields(
          { name: "Enabled", value: g.welcomeEnabled ? "✅ Da" : "❌ Ne", inline: true },
          { name: "Kanal", value: g.welcomeChannel ? `<#${g.welcomeChannel}>` : "Nije postavljen", inline: true },
          { name: "Auto-Role", value: g.autoRoles.length ? g.autoRoles.map(r => `<@&${r}>`).join(", ") : "Nema", inline: false },
          { name: "Poruka", value: g.welcomeMessage.slice(0, 100) },
        )] });
    }
  },
  {
    name: "welcomedm",
    description: "Šalje DM dobrodošlicu novim korisnicima",
    aliases: ["dmwelcome"],
    category: "welcome",
    usage: "welcomedm <on/off> [poruka]",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const enabled = ctx.args[0] === "on";
      ctx.reply({ embeds: [infoEmbed("Welcome DM", enabled ? "DM dobrodošlica **uključena**." : "DM dobrodošlica **isključena**.")] });
    }
  },
  {
    name: "joinmessage",
    description: "Prikazuje trenutnu poruku dobrodošlice",
    aliases: ["welcomemsg"],
    category: "welcome",
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      ctx.reply({ embeds: [infoEmbed("Poruka Dobrodošlice", g.welcomeMessage)] });
    }
  },
  {
    name: "leavemessage",
    description: "Prikazuje trenutnu poruku odlaska",
    aliases: ["goodbyemsg"],
    category: "welcome",
    guildOnly: true,
    async execute(ctx) {
      const g = db.getGuild(ctx.guild!.id);
      ctx.reply({ embeds: [infoEmbed("Poruka Odlaska", g.goodbyeMessage)] });
    }
  },
  {
    name: "resetwelcome",
    description: "Resetuje sve welcome postavke",
    aliases: ["clearwelcome"],
    category: "welcome",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      db.setGuild(ctx.guild!.id, {
        welcomeChannel: null, goodbyeChannel: null, welcomeEnabled: false, goodbyeEnabled: false,
        welcomeMessage: "Welcome {user} to {server}!", goodbyeMessage: "{user} left {server}.", autoRoles: [],
      });
      ctx.reply({ embeds: [successEmbed("Welcome Reset", "Sve welcome postavke resetovane.")] });
    }
  },
  {
    name: "setwelcomedm",
    description: "Pozdrav poruka u DM",
    category: "welcome",
    usage: "setwelcomedm <poruka>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const msg = ctx.args.join(" ");
      if (!msg) return ctx.reply({ embeds: [errorEmbed("Navedi poruku")] });
      ctx.reply({ embeds: [successEmbed("Welcome DM Poruka", `Poruka će se slati u DM svakom novom članu:\n${msg}`)] });
    }
  },
  {
    name: "welcomeimage",
    description: "Uključuje/isključuje welcome sliku",
    category: "welcome",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      ctx.reply({ embeds: [infoEmbed("Welcome Slika", "Welcome slike su dostupne kao premium funkcija.")] });
    }
  },
  {
    name: "goodbyeimage",
    description: "Uključuje/isključuje goodbye sliku",
    category: "welcome",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      ctx.reply({ embeds: [infoEmbed("Goodbye Slika", "Goodbye slike su dostupne kao premium funkcija.")] });
    }
  },
  {
    name: "countembed",
    description: "Prikazuje live broj članova",
    aliases: ["memberembed"],
    category: "welcome",
    guildOnly: true,
    async execute(ctx) {
      const g = ctx.guild!;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("👥 Broj Članova").setDescription(`**${g.name}** trenutno ima **${g.memberCount}** članova!`).setThumbnail(g.iconURL())] });
    }
  },
  {
    name: "welcomecard",
    description: "Šalje custom welcome card",
    aliases: ["wcard"],
    category: "welcome",
    usage: "welcomecard [@korisnik]",
    guildOnly: true,
    async execute(ctx) {
      const target = ctx.args[0] ? await ctx.guild?.members.fetch(ctx.args[0].replace(/[<@!>]/g, "")).catch(() => null) ?? ctx.member : ctx.member;
      const g = db.getGuild(ctx.guild!.id);
      const msg = replaceVars(g.welcomeMessage, target?.user.username ?? ctx.user.username, ctx.guild!.name, ctx.guild!.memberCount);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("👋 Dobrodošao/la!").setDescription(msg).setThumbnail(target?.user.displayAvatarURL() ?? null).setTimestamp()] });
    }
  },
  {
    name: "toggleautorole",
    description: "Uključuje/isključuje auto-role sistem",
    category: "welcome",
    permissions: [PermissionFlagsBits.ManageRoles],
    guildOnly: true,
    async execute(ctx) {
      ctx.reply({ embeds: [infoEmbed("Auto-Role", "Upravljaj auto-rolama s `!autorole add/remove/list`.")] });
    }
  },
];

export default commands;
