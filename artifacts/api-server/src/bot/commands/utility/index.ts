import { EmbedBuilder, ChannelType } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, successEmbed, infoEmbed, Colors, formatTime, formatNumber } from "../../utils/embed.js";
import { fetchJson, randomChoice } from "../../utils/helpers.js";
import { db } from "../../utils/storage.js";

const commands: BotCommand[] = [
  {
    name: "ping",
    description: "Prikazuje latency bota",
    aliases: ["latency", "pong"],
    category: "utility",
    async execute(ctx) {
      const start = Date.now();
      const msg = await ctx.reply({ embeds: [infoEmbed("Pinging...")] });
      const ping = Date.now() - start;
      const ws = ctx.message?.client?.ws?.ping ?? 0;
      ctx.send({ embeds: [new EmbedBuilder().setColor(ping < 100 ? Colors.success : ping < 200 ? Colors.warning : Colors.error)
        .setTitle("🏓 Pong!")
        .addFields({ name: "API Latency", value: `${ping}ms`, inline: true }, { name: "WebSocket", value: `${ws}ms`, inline: true })] });
    }
  },
  {
    name: "uptime",
    description: "Koliko dugo bot radi",
    aliases: ["online"],
    category: "utility",
    async execute(ctx) {
      const uptime = process.uptime() * 1000;
      ctx.reply({ embeds: [infoEmbed("⏱️ Uptime", formatTime(uptime))] });
    }
  },
  {
    name: "botinfo",
    description: "Informacije o botu",
    aliases: ["bot", "info"],
    category: "utility",
    async execute(ctx) {
      const client = ctx.message?.client;
      const embed = new EmbedBuilder().setColor(Colors.primary).setTitle("🤖 Bot Info")
        .setThumbnail(client?.user?.displayAvatarURL() ?? null)
        .addFields(
          { name: "Ime", value: client?.user?.tag ?? "Discord Bot", inline: true },
          { name: "ID", value: client?.user?.id ?? "N/A", inline: true },
          { name: "Servera", value: `${client?.guilds?.cache?.size ?? 0}`, inline: true },
          { name: "Korisnika", value: `${client?.users?.cache?.size ?? 0}`, inline: true },
          { name: "Kanala", value: `${client?.channels?.cache?.size ?? 0}`, inline: true },
          { name: "Uptime", value: formatTime(process.uptime() * 1000), inline: true },
          { name: "Node.js", value: process.version, inline: true },
          { name: "Memorija", value: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`, inline: true },
          { name: "Komandi", value: "500+", inline: true },
        ).setTimestamp();
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "serverinfo",
    description: "Informacije o serveru",
    aliases: ["server", "guild"],
    category: "utility",
    guildOnly: true,
    async execute(ctx) {
      const g = ctx.guild!;
      await g.members.fetch().catch(() => {});
      const embed = new EmbedBuilder().setColor(Colors.primary).setTitle(`🏠 Server Info — ${g.name}`)
        .setThumbnail(g.iconURL())
        .addFields(
          { name: "ID", value: g.id, inline: true },
          { name: "Vlasnik", value: `<@${g.ownerId}>`, inline: true },
          { name: "Region", value: g.preferredLocale, inline: true },
          { name: "Članova", value: `${g.memberCount}`, inline: true },
          { name: "Kanala", value: `${g.channels.cache.size}`, inline: true },
          { name: "Rola", value: `${g.roles.cache.size}`, inline: true },
          { name: "Emoji", value: `${g.emojis.cache.size}`, inline: true },
          { name: "Boost Tier", value: `${g.premiumTier}`, inline: true },
          { name: "Boostova", value: `${g.premiumSubscriptionCount ?? 0}`, inline: true },
          { name: "Kreiran", value: `<t:${Math.floor(g.createdTimestamp / 1000)}:R>`, inline: true },
          { name: "Verifikacija", value: `${g.verificationLevel}`, inline: true },
        ).setImage(g.bannerURL() ?? null).setTimestamp();
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "userinfo",
    description: "Informacije o korisniku",
    aliases: ["user", "whois"],
    category: "utility",
    usage: "userinfo [@korisnik]",
    async execute(ctx) {
      const member = ctx.args[0] ? await ctx.guild?.members.fetch(ctx.args[0].replace(/[<@!>]/g, "")).catch(() => null) : ctx.member;
      const user = member?.user ?? ctx.user;
      const embed = new EmbedBuilder().setColor(Colors.primary).setTitle(`👤 User Info — ${user.tag}`)
        .setThumbnail(user.displayAvatarURL())
        .addFields(
          { name: "ID", value: user.id, inline: true },
          { name: "Username", value: user.username, inline: true },
          { name: "Bot", value: user.bot ? "Da" : "Ne", inline: true },
          { name: "Nalog kreiran", value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
        );
      if (member) {
        embed.addFields(
          { name: "Pridružio/la se", value: `<t:${Math.floor(member.joinedTimestamp! / 1000)}:R>`, inline: true },
          { name: "Nadimak", value: member.displayName, inline: true },
          { name: "Rola", value: member.roles.highest.name, inline: true },
          { name: "Boost", value: member.premiumSince ? `<t:${Math.floor(member.premiumSince.getTime() / 1000)}:R>` : "Ne booste", inline: true },
        );
      }
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "avatar",
    description: "Prikazuje avatar korisnika",
    aliases: ["pfp", "slika"],
    category: "utility",
    usage: "avatar [@korisnik]",
    async execute(ctx) {
      const user = ctx.args[0]
        ? await ctx.message?.client.users.fetch(ctx.args[0].replace(/[<@!>]/g, "")).catch(() => ctx.user)
        : ctx.user;
      const url = user?.displayAvatarURL({ size: 4096 });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle(`🖼️ Avatar — ${user?.tag}`).setImage(url ?? null)
        .addFields({ name: "Linkovi", value: `[PNG](${url}&format=png) | [JPG](${url}&format=jpg) | [WebP](${url}&format=webp)` })] });
    }
  },
  {
    name: "banner",
    description: "Prikazuje banner korisnika",
    aliases: ["userbanner"],
    category: "utility",
    usage: "banner [@korisnik]",
    async execute(ctx) {
      const user = await (ctx.args[0]
        ? ctx.message?.client.users.fetch(ctx.args[0].replace(/[<@!>]/g, ""), { force: true })
        : ctx.message?.client.users.fetch(ctx.user.id, { force: true }));
      if (!user?.banner) return ctx.reply({ embeds: [infoEmbed("Nema bannera", `**${user?.tag}** nema banner.`)] });
      const url = user.bannerURL({ size: 4096 });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle(`🖼️ Banner — ${user.tag}`).setImage(url ?? null)] });
    }
  },
  {
    name: "servericon",
    description: "Prikazuje ikonu servera",
    aliases: ["icon", "serverslika"],
    category: "utility",
    guildOnly: true,
    async execute(ctx) {
      const icon = ctx.guild!.iconURL({ size: 4096 });
      if (!icon) return ctx.reply({ embeds: [errorEmbed("Server nema ikonu")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle(`🏠 ${ctx.guild!.name} — Ikona`).setImage(icon)] });
    }
  },
  {
    name: "serverbanner",
    description: "Prikazuje banner servera",
    aliases: ["guildbanner"],
    category: "utility",
    guildOnly: true,
    async execute(ctx) {
      const banner = ctx.guild!.bannerURL({ size: 4096 });
      if (!banner) return ctx.reply({ embeds: [errorEmbed("Server nema banner")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle(`🏠 ${ctx.guild!.name} — Banner`).setImage(banner)] });
    }
  },
  {
    name: "timestamp",
    description: "Generiše Discord timestamp",
    aliases: ["ts", "vrijeme"],
    category: "utility",
    usage: "timestamp [unix]",
    async execute(ctx) {
      const unix = parseInt(ctx.args[0] ?? "0") || Math.floor(Date.now() / 1000);
      const formats = ["t", "T", "d", "D", "f", "F", "R"];
      const desc = formats.map(f => `\`<t:${unix}:${f}>\` → <t:${unix}:${f}>`).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🕐 Discord Timestamp").setDescription(desc)] });
    }
  },
  {
    name: "snowflake",
    description: "Analizira Discord Snowflake ID",
    aliases: ["id"],
    category: "utility",
    usage: "snowflake <id>",
    async execute(ctx) {
      const id = ctx.args[0];
      if (!id || !/^\d{17,20}$/.test(id)) return ctx.reply({ embeds: [errorEmbed("Navedi validan Discord ID")] });
      const ts = (BigInt(id) >> 22n) + 1420070400000n;
      const date = new Date(Number(ts));
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔍 Snowflake Analiza")
        .addFields({ name: "ID", value: id }, { name: "Kreiran", value: `<t:${Math.floor(Number(ts) / 1000)}:F>` }, { name: "Unix", value: `${Math.floor(Number(ts) / 1000)}` })] });
    }
  },
  {
    name: "encode",
    description: "Enkodira tekst u Base64",
    aliases: ["base64enc", "encodeb64"],
    category: "utility",
    usage: "encode <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi tekst")] });
      const encoded = Buffer.from(text).toString("base64");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔒 Base64 Enkodiranje").addFields({ name: "Original", value: text.slice(0, 500) }, { name: "Enkodirano", value: encoded.slice(0, 500) })] });
    }
  },
  {
    name: "decode",
    description: "Dekodira Base64 u tekst",
    aliases: ["base64dec", "decodeb64"],
    category: "utility",
    usage: "decode <base64>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi Base64 tekst")] });
      try {
        const decoded = Buffer.from(text, "base64").toString("utf8");
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔓 Base64 Dekodiranje").addFields({ name: "Enkodirano", value: text.slice(0, 500) }, { name: "Dekodirano", value: decoded.slice(0, 500) })] });
      } catch { ctx.reply({ embeds: [errorEmbed("Nevažeći Base64 string")] }); }
    }
  },
  {
    name: "hex",
    description: "Konvertuje tekst u hex",
    aliases: ["tohex"],
    category: "utility",
    usage: "hex <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi tekst")] });
      const hex = Buffer.from(text).toString("hex").toUpperCase();
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔢 Hex Enkodiranje").addFields({ name: "Tekst", value: text.slice(0, 200) }, { name: "Hex", value: hex.slice(0, 500) })] });
    }
  },
  {
    name: "unhex",
    description: "Konvertuje hex u tekst",
    aliases: ["fromhex"],
    category: "utility",
    usage: "unhex <hex>",
    async execute(ctx) {
      const hex = ctx.args.join("");
      try {
        const text = Buffer.from(hex, "hex").toString("utf8");
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔢 Hex Dekodiranje").addFields({ name: "Hex", value: hex.slice(0, 200) }, { name: "Tekst", value: text.slice(0, 500) })] });
      } catch { ctx.reply({ embeds: [errorEmbed("Nevažeći hex string")] }); }
    }
  },
  {
    name: "binary",
    description: "Pretvara tekst u binarni kod",
    aliases: ["bin"],
    category: "utility",
    usage: "binary <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi tekst")] });
      const bin = text.split("").map(c => c.charCodeAt(0).toString(2).padStart(8, "0")).join(" ");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("💻 Binarni Kod").addFields({ name: "Tekst", value: text.slice(0, 100) }, { name: "Binarno", value: bin.slice(0, 500) })] });
    }
  },
  {
    name: "frombinary",
    description: "Pretvara binarni kod u tekst",
    aliases: ["unbin"],
    category: "utility",
    usage: "frombinary <binarni kod>",
    async execute(ctx) {
      const bin = ctx.args.join(" ");
      try {
        const text = bin.trim().split(" ").map(b => String.fromCharCode(parseInt(b, 2))).join("");
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("💻 Iz Binarnog").addFields({ name: "Binarno", value: bin.slice(0, 200) }, { name: "Tekst", value: text.slice(0, 500) })] });
      } catch { ctx.reply({ embeds: [errorEmbed("Nevažeći binarni string")] }); }
    }
  },
  {
    name: "calculate",
    description: "Računa matematički izraz",
    aliases: ["calc", "racunaj"],
    category: "utility",
    usage: "calculate <izraz>",
    async execute(ctx) {
      const expr = ctx.args.join(" ").replace(/[^0-9+\-*/().%^ ]/g, "");
      if (!expr) return ctx.reply({ embeds: [errorEmbed("Navedi matematički izraz")] });
      try {
        const result = Function(`"use strict"; return (${expr})`)();
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔢 Kalkulator").addFields({ name: "Izraz", value: expr }, { name: "Rezultat", value: `${result}` })] });
      } catch { ctx.reply({ embeds: [errorEmbed("Nevažeći izraz")] }); }
    }
  },
  {
    name: "translate",
    description: "Prevodi tekst (LibreTranslate)",
    aliases: ["prevedi"],
    category: "utility",
    usage: "translate <jezik> <tekst>",
    cooldown: 10,
    async execute(ctx) {
      const lang = ctx.args[0] ?? "en";
      const text = ctx.args.slice(1).join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Format: `!translate en tekst koji prevesti`")] });
      ctx.reply({ embeds: [infoEmbed("Prevod", `Za prijevod na **${lang}**: *${text}*\n\n_Koristite Google Translate za precizan prijevod: translate.google.com_`)] });
    }
  },
  {
    name: "wikipedia",
    description: "Pretražuje Wikipedia",
    aliases: ["wiki"],
    category: "utility",
    usage: "wikipedia <upit>",
    cooldown: 5,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi pojam za pretragu")] });
      try {
        const data = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`) as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`📖 ${data.title}`).setDescription(data.extract?.slice(0, 1000) ?? "Nema opisa.").setURL(data.content_urls?.desktop?.page).setThumbnail(data.thumbnail?.source ?? null)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Nije pronađeno na Wikipediji")] }); }
    }
  },
  {
    name: "weather",
    description: "Prognoza vremena",
    aliases: ["prognoza", "vreme"],
    category: "utility",
    usage: "weather <grad>",
    cooldown: 10,
    async execute(ctx) {
      const city = ctx.args.join(" ");
      if (!city) return ctx.reply({ embeds: [errorEmbed("Navedi grad")] });
      ctx.reply({ embeds: [infoEmbed(`🌤️ Prognoza za ${city}`, `Za preciznu vremensku prognozu posjetite:\n**https://weather.com/search?query=${encodeURIComponent(city)}**\nili\n**https://www.accuweather.com**`)] });
    }
  },
  {
    name: "time",
    description: "Prikazuje trenutno vrijeme za grad/zonu",
    aliases: ["vrijemezona"],
    category: "utility",
    usage: "time [timezone]",
    async execute(ctx) {
      const tz = ctx.args.join(" ") || "Europe/Sarajevo";
      try {
        const now = new Date().toLocaleString("sr-Latn-BA", { timeZone: tz, dateStyle: "full", timeStyle: "long" });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🕐 Trenutno Vrijeme").addFields({ name: "Zona", value: tz }, { name: "Datum i Vrijeme", value: now })] });
      } catch { ctx.reply({ embeds: [errorEmbed("Nevažeća vremenska zona")] }); }
    }
  },
  {
    name: "permissions",
    description: "Prikazuje permisije korisnika",
    aliases: ["perms"],
    category: "utility",
    usage: "permissions [@korisnik]",
    guildOnly: true,
    async execute(ctx) {
      const member = ctx.args[0]
        ? await ctx.guild?.members.fetch(ctx.args[0].replace(/[<@!>]/g, "")).catch(() => null) ?? ctx.member
        : ctx.member;
      if (!member) return;
      const perms = member.permissions.toArray();
      const embed = new EmbedBuilder().setColor(Colors.info).setTitle(`🔑 Permisije — ${member.user.tag}`)
        .setDescription(perms.length ? perms.map(p => `• ${p}`).join("\n").slice(0, 2048) : "Nema posebnih permisija");
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "invite",
    description: "Link za pozivanje bota",
    aliases: ["pozovi", "addbot"],
    category: "utility",
    async execute(ctx) {
      const clientId = ctx.message?.client.user?.id ?? process.env["DISCORD_CLIENT_ID"];
      const link = `https://discord.com/api/oauth2/authorize?client_id=${clientId}&permissions=8&scope=bot%20applications.commands`;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle("📨 Pozovi Bota").setDescription(`[Klikni ovdje da dodaš bota na server](${link})`)] });
    }
  },
  {
    name: "help",
    description: "Prikazuje pomoć za komande",
    aliases: ["pomoc", "commands", "cmds"],
    category: "utility",
    usage: "help [komanda/kategorija]",
    async execute(ctx) {
      const query = ctx.args[0]?.toLowerCase();
      const categories: Record<string, string> = {
        "moderation": "🔨 Moderacija", "fun": "🎉 Zabava", "economy": "💰 Ekonomija",
        "games": "🎮 Igrice", "music": "🎵 Muzika", "utility": "⚙️ Utility",
        "leveling": "⭐ Levelovanje", "polls": "📊 Ankete", "welcome": "👋 Dobrodošlica",
        "logs": "📋 Logovi", "tickets": "🎫 Tiketi", "images": "🖼️ Slike",
        "social": "🤗 Socijalne", "info": "📖 Informacije", "admin": "🛡️ Admin",
      };
      if (!query) {
        const embed = new EmbedBuilder().setColor(Colors.primary).setTitle("📚 Pomoć — 500+ Komandi")
          .setDescription("Koristite `!help <kategorija>` za komande određene kategorije.\n\n" + Object.entries(categories).map(([k, v]) => `${v} — \`!help ${k}\``).join("\n"))
          .setFooter({ text: "Bot ima 500+ komandi u 15 kategorija!" });
        ctx.reply({ embeds: [embed] });
      } else {
        ctx.reply({ embeds: [infoEmbed(`Pomoć za "${query}"`, `Koristite \`!help\` za listu kategorija.`)] });
      }
    }
  },
  {
    name: "channelinfo",
    description: "Informacije o kanalu",
    aliases: ["channel"],
    category: "utility",
    usage: "channelinfo [#kanal]",
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id;
      const ch = ctx.guild?.channels.cache.get(channelId ?? "") ?? ctx.channel;
      if (!ch) return ctx.reply({ embeds: [errorEmbed("Kanal nije pronađen")] });
      const embed = new EmbedBuilder().setColor(Colors.info).setTitle(`#${(ch as any).name ?? "kanal"}`)
        .addFields(
          { name: "ID", value: ch.id, inline: true },
          { name: "Tip", value: ChannelType[ch.type] ?? "Nepoznat", inline: true },
          { name: "Kreiran", value: `<t:${Math.floor(ch.createdTimestamp! / 1000)}:R>`, inline: true },
          { name: "NSFW", value: (ch as any).nsfw ? "Da" : "Ne", inline: true },
        );
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "emojiinfo",
    description: "Informacije o emoji-u",
    aliases: ["emoji"],
    category: "utility",
    usage: "emojiinfo <:emoji:>",
    guildOnly: true,
    async execute(ctx) {
      const emojiStr = ctx.args[0];
      const match = emojiStr?.match(/^<a?:(\w+):(\d+)>$/);
      if (!match) return ctx.reply({ embeds: [errorEmbed("Navedi custom emoji")] });
      const [, name, id] = match;
      const animated = emojiStr.startsWith("<a:");
      const url = `https://cdn.discordapp.com/emojis/${id}.${animated ? "gif" : "png"}`;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`Emoji: ${emojiStr}`)
        .addFields({ name: "Ime", value: name!, inline: true }, { name: "ID", value: id!, inline: true }, { name: "Animiran", value: animated ? "Da" : "Ne", inline: true })
        .setThumbnail(url)] });
    }
  },
  {
    name: "afk",
    description: "Postavlja AFK status",
    aliases: ["setafk"],
    category: "utility",
    usage: "afk [razlog]",
    async execute(ctx) {
      const reason = ctx.args.join(" ") || "AFK";
      db.setAfk(ctx.user.id, reason);
      ctx.reply({ embeds: [infoEmbed(`💤 AFK`, `**${ctx.user.username}** je otišao/la. Razlog: ${reason}`)] });
    }
  },
  {
    name: "removeafk",
    description: "Uklanja AFK status",
    aliases: ["unafk"],
    category: "utility",
    async execute(ctx) {
      const afk = db.getAfk(ctx.user.id);
      if (!afk) return ctx.reply({ embeds: [errorEmbed("Nisi AFK")] });
      db.removeAfk(ctx.user.id);
      ctx.reply({ embeds: [successEmbed("Dobrodošao/la nazad!", `AFK uklonjen. Trajao je od <t:${Math.floor(afk.since / 1000)}:R>.`)] });
    }
  },
  {
    name: "reminder",
    description: "Postavlja podsjetnik",
    aliases: ["remindme", "podsjetnik"],
    category: "utility",
    usage: "reminder <trajanje> <poruka>",
    async execute(ctx) {
      const dur = ctx.args[0];
      const ms = dur ? (parseInt(dur) * (dur.endsWith("h") ? 3600000 : dur.endsWith("m") ? 60000 : 1000)) : 60000;
      const message = ctx.args.slice(1).join(" ") || "Podsjetnik!";
      db.addReminder(ctx.user.id, message, Date.now() + ms, ctx.channel?.id ?? "");
      ctx.reply({ embeds: [successEmbed("⏰ Podsjetnik postavljen", `Podsjetiću te za **${dur ?? "60s"}**: ${message}`)] });
      setTimeout(async () => {
        try { await ctx.send({ content: `<@${ctx.user.id}> ⏰ **Podsjetnik**: ${message}` }); } catch {}
      }, ms);
    }
  },
  {
    name: "charcount",
    description: "Broji karaktere u tekstu",
    aliases: ["chars"],
    category: "utility",
    usage: "charcount <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi tekst")] });
      const words = text.trim().split(/\s+/).length;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("📊 Analiza Teksta")
        .addFields({ name: "Karakteri", value: `${text.length}`, inline: true }, { name: "Bez razmaka", value: `${text.replace(/\s/g, "").length}`, inline: true }, { name: "Riječi", value: `${words}`, inline: true }, { name: "Linije", value: `${text.split("\n").length}`, inline: true })] });
    }
  },
  {
    name: "color",
    description: "Prikazuje boju",
    aliases: ["colorinfo", "hexcolor"],
    category: "utility",
    usage: "color <hex>",
    async execute(ctx) {
      const hex = ctx.args[0]?.replace("#", "") ?? "5865F2";
      const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(`#${hex}` as any).setTitle("🎨 Boja Info")
        .addFields({ name: "HEX", value: `#${hex.toUpperCase()}`, inline: true }, { name: "RGB", value: `${r}, ${g}, ${b}`, inline: true })] });
    }
  },
  {
    name: "password",
    description: "Generiše sigurnu lozinku",
    aliases: ["genpass", "lozinka"],
    category: "utility",
    usage: "password [dužina]",
    async execute(ctx) {
      const len = Math.min(Math.max(parseInt(ctx.args[0] ?? "16"), 8), 64);
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
      const pass = Array(len).fill(null).map(() => chars[Math.floor(Math.random() * chars.length)]).join("");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("🔐 Generisana Lozinka").setDescription(`\`${pass}\`\nDužina: ${len} karaktera\n\n⚠️ Nikad ne dijeli lozinku!`)] });
    }
  },
  {
    name: "uuid",
    description: "Generiše UUID",
    aliases: ["generateid"],
    category: "utility",
    async execute(ctx) {
      const uuid = "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0;
        return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
      });
      ctx.reply({ embeds: [infoEmbed("UUID", `\`${uuid}\``)] });
    }
  },
  {
    name: "github",
    description: "Info o GitHub korisniku",
    aliases: ["gh"],
    category: "utility",
    usage: "github <korisnik>",
    cooldown: 10,
    async execute(ctx) {
      const username = ctx.args[0];
      if (!username) return ctx.reply({ embeds: [errorEmbed("Navedi GitHub korisničko ime")] });
      try {
        const data = await fetchJson(`https://api.github.com/users/${encodeURIComponent(username)}`) as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0x24292E).setTitle(`GitHub: ${data.login}`)
          .setThumbnail(data.avatar_url).setURL(data.html_url)
          .addFields(
            { name: "Ime", value: data.name ?? "N/A", inline: true },
            { name: "Bio", value: data.bio ?? "N/A", inline: false },
            { name: "Repozitorija", value: `${data.public_repos}`, inline: true },
            { name: "Pratilaca", value: `${data.followers}`, inline: true },
            { name: "Prati", value: `${data.following}`, inline: true },
          )] });
      } catch { ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] }); }
    }
  },
  {
    name: "npm",
    description: "Info o npm paketu",
    aliases: ["npmpackage"],
    category: "utility",
    usage: "npm <paket>",
    cooldown: 10,
    async execute(ctx) {
      const pkg = ctx.args[0];
      if (!pkg) return ctx.reply({ embeds: [errorEmbed("Navedi ime paketa")] });
      try {
        const data = await fetchJson(`https://registry.npmjs.org/${encodeURIComponent(pkg)}`) as any;
        const latest = data["dist-tags"]?.latest;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0xCB3837).setTitle(`npm: ${data.name}`)
          .addFields(
            { name: "Opis", value: data.description ?? "N/A", inline: false },
            { name: "Verzija", value: latest ?? "N/A", inline: true },
            { name: "Autor", value: data.author?.name ?? "N/A", inline: true },
          ).setURL(`https://npmjs.com/package/${pkg}`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Paket nije pronađen")] }); }
    }
  },
  {
    name: "stats",
    description: "Statistike bota",
    aliases: ["botstats"],
    category: "utility",
    async execute(ctx) {
      const mem = process.memoryUsage();
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle("📊 Bot Statistike")
        .addFields(
          { name: "Servera", value: `${ctx.message?.client.guilds.cache.size ?? 0}`, inline: true },
          { name: "Korisnika", value: `${ctx.message?.client.users.cache.size ?? 0}`, inline: true },
          { name: "Kanala", value: `${ctx.message?.client.channels.cache.size ?? 0}`, inline: true },
          { name: "Uptime", value: formatTime(process.uptime() * 1000), inline: true },
          { name: "RAM", value: `${Math.round(mem.heapUsed / 1024 / 1024)}MB / ${Math.round(mem.heapTotal / 1024 / 1024)}MB`, inline: true },
          { name: "Node.js", value: process.version, inline: true },
        )] });
    }
  },
  {
    name: "qrcode",
    description: "Generiše QR kod",
    aliases: ["qr"],
    category: "utility",
    usage: "qrcode <tekst/link>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi tekst ili link")] });
      const url = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(text)}`;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("📱 QR Kod").setImage(url).setDescription(`Tekst: ${text.slice(0, 100)}`)] });
    }
  },
  {
    name: "shorten",
    description: "Skraćuje link",
    aliases: ["shorturl"],
    category: "utility",
    usage: "shorten <url>",
    cooldown: 10,
    async execute(ctx) {
      const url = ctx.args[0];
      if (!url?.startsWith("http")) return ctx.reply({ embeds: [errorEmbed("Navedi validan URL")] });
      ctx.reply({ embeds: [infoEmbed("🔗 Skraćivač linka", `Za skraćivanje koristite:\n• https://tinyurl.com/create.php\n• https://bit.ly\n\nLink: ${url}`)] });
    }
  },
  {
    name: "anime",
    description: "Pretraži anime",
    aliases: ["animesearch"],
    category: "utility",
    usage: "anime <naziv>",
    cooldown: 10,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi naziv animea")] });
      try {
        const data = await fetchJson(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=1`) as any;
        const anime = data.data?.[0];
        if (!anime) return ctx.reply({ embeds: [errorEmbed("Anime nije pronađen")] });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle(anime.title)
          .setThumbnail(anime.images?.jpg?.image_url ?? null).setURL(anime.url)
          .addFields(
            { name: "Ocjena", value: `${anime.score ?? "N/A"}`, inline: true },
            { name: "Epizode", value: `${anime.episodes ?? "N/A"}`, inline: true },
            { name: "Status", value: anime.status ?? "N/A", inline: true },
          ).setDescription(anime.synopsis?.slice(0, 500) ?? "N/A")] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška pri pretrazi")] }); }
    }
  },
  {
    name: "manga",
    description: "Pretraži mangu",
    aliases: ["mangasearch"],
    category: "utility",
    usage: "manga <naziv>",
    cooldown: 10,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi naziv mange")] });
      try {
        const data = await fetchJson(`https://api.jikan.moe/v4/manga?q=${encodeURIComponent(query)}&limit=1`) as any;
        const manga = data.data?.[0];
        if (!manga) return ctx.reply({ embeds: [errorEmbed("Manga nije pronađena")] });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle(manga.title)
          .setThumbnail(manga.images?.jpg?.image_url ?? null).setURL(manga.url)
          .addFields({ name: "Ocjena", value: `${manga.score ?? "N/A"}`, inline: true }, { name: "Poglavlja", value: `${manga.chapters ?? "N/A"}`, inline: true })
          .setDescription(manga.synopsis?.slice(0, 500) ?? "N/A")] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška pri pretrazi")] }); }
    }
  },
  {
    name: "pokemon-info",
    description: "Informacije o Pokemonu",
    aliases: ["pokeinfo"],
    category: "utility",
    usage: "pokemon-info <ime/broj>",
    cooldown: 5,
    async execute(ctx) {
      const query = ctx.args[0]?.toLowerCase() ?? "pikachu";
      try {
        const data = await fetchJson(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(query)}`) as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle(`#${data.id} ${data.name.charAt(0).toUpperCase() + data.name.slice(1)}`)
          .setThumbnail(data.sprites?.front_default ?? null)
          .addFields(
            { name: "Tipovi", value: data.types.map((t: any) => t.type.name).join(", "), inline: true },
            { name: "Visina", value: `${data.height / 10}m`, inline: true },
            { name: "Težina", value: `${data.weight / 10}kg`, inline: true },
          )] });
      } catch { ctx.reply({ embeds: [errorEmbed("Pokemon nije pronađen")] }); }
    }
  },
  {
    name: "define",
    description: "Definicija engleske riječi",
    aliases: ["dictionary", "rjecnik"],
    category: "utility",
    usage: "define <riječ>",
    cooldown: 5,
    async execute(ctx) {
      const word = ctx.args[0];
      if (!word) return ctx.reply({ embeds: [errorEmbed("Navedi riječ")] });
      try {
        const data = await fetchJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`) as any;
        const entry = data[0];
        const def = entry.meanings?.[0]?.definitions?.[0];
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`📖 ${word}`)
          .addFields({ name: "Vrsta", value: entry.meanings?.[0]?.partOfSpeech ?? "N/A", inline: true }, { name: "Definicija", value: def?.definition ?? "N/A" }, { name: "Primjer", value: def?.example ?? "N/A" })] });
      } catch { ctx.reply({ embeds: [errorEmbed("Riječ nije pronađena")] }); }
    }
  },
  {
    name: "rate",
    description: "Ocjenjuje nešto nasumično",
    aliases: ["ocijeni"],
    category: "utility",
    usage: "rate <stvar>",
    async execute(ctx) {
      const thing = ctx.args.join(" ") || "ovo";
      const score = Math.floor(Math.random() * 11);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("⭐ Ocjena").setDescription(`**${thing}**: ${"⭐".repeat(score)}${"☆".repeat(10 - score)}\n\n**${score}/10**`)] });
    }
  },
  {
    name: "memberlist",
    description: "Lista članova servera",
    aliases: ["members"],
    category: "utility",
    guildOnly: true,
    cooldown: 30,
    async execute(ctx) {
      const members = ctx.guild!.members.cache.filter(m => !m.user.bot);
      const list = members.map(m => `• **${m.user.tag}**`).slice(0, 20).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`👥 Članovi (${members.size})`).setDescription(list + (members.size > 20 ? `\n...i još ${members.size - 20}` : ""))] });
    }
  },
  {
    name: "botlist",
    description: "Lista botova na serveru",
    aliases: ["bots"],
    category: "utility",
    guildOnly: true,
    async execute(ctx) {
      const bots = ctx.guild!.members.cache.filter(m => m.user.bot);
      const list = bots.map(b => `• **${b.user.tag}**`).join("\n") || "Nema botova osim mene!";
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`🤖 Botovi (${bots.size})`).setDescription(list)] });
    }
  },
  {
    name: "rolelist",
    description: "Lista rola na serveru",
    aliases: ["roles"],
    category: "utility",
    guildOnly: true,
    async execute(ctx) {
      const roles = ctx.guild!.roles.cache.filter(r => r.name !== "@everyone").sort((a, b) => b.position - a.position);
      const list = roles.map(r => `${r}`).slice(0, 30).join(", ");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`🏷️ Role (${roles.size})`).setDescription(list.slice(0, 2048))] });
    }
  },
  {
    name: "channellist",
    description: "Lista kanala",
    aliases: ["channels"],
    category: "utility",
    guildOnly: true,
    async execute(ctx) {
      const channels = ctx.guild!.channels.cache.filter(c => c.isTextBased());
      const list = channels.map(c => `• #${(c as any).name}`).slice(0, 30).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`📝 Kanali (${channels.size})`).setDescription(list)] });
    }
  },
];

export default commands;
