import { EmbedBuilder, PermissionFlagsBits } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, successEmbed, infoEmbed, Colors } from "../../utils/embed.js";
import { generateId, randomChoice } from "../../utils/helpers.js";
import { db } from "../../utils/storage.js";
import type { GiveawayData } from "../../types.js";

const REACTIONS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

const commands: BotCommand[] = [
  {
    name: "createpoll",
    description: "Kreira detaljnu anketu",
    aliases: ["makepoll", "newpoll"],
    category: "polls",
    usage: "createpoll <pitanje> | <opcija1> | <opcija2> ...",
    guildOnly: true,
    async execute(ctx) {
      const text = ctx.args.join(" ");
      const [question, ...options] = text.split("|").map(s => s.trim());
      if (!question || options.length < 2) return ctx.reply({ embeds: [errorEmbed("Format: `!createpoll pitanje | opcija1 | opcija2`")] });
      const votes: Record<number, string[]> = {};
      options.forEach((_, i) => votes[i] = []);
      const id = generateId();
      const desc = options.slice(0, 10).map((opt, i) => `${REACTIONS[i]} ${opt}`).join("\n");
      const msg = await ctx.send({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle(`📊 ${question}`).setDescription(desc).setFooter({ text: `ID: ${id} | Glasaj s reakcijama ispod!` })] });
      if (msg && "react" in msg) {
        for (let i = 0; i < Math.min(options.length, 10); i++) await (msg as any).react(REACTIONS[i]!).catch(() => {});
        db.setPoll(id, { id, question, options, votes, channelId: ctx.channel!.id, messageId: (msg as any).id, createdBy: ctx.user.id, endsAt: null, ended: false });
      }
      ctx.reply({ embeds: [successEmbed("Anketa kreirana", `ID: \`${id}\``)] });
    }
  },
  {
    name: "endpoll",
    description: "Završava anketu i prikazuje rezultate",
    aliases: ["closepoll"],
    category: "polls",
    usage: "endpoll <pollID>",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      if (!id) return ctx.reply({ embeds: [errorEmbed("Navedi ID ankete")] });
      const poll = db.getPoll(id);
      if (!poll) return ctx.reply({ embeds: [errorEmbed("Anketa nije pronađena")] });
      poll.ended = true;
      db.setPoll(id, poll);
      const results = poll.options.map((opt, i) => `${REACTIONS[i]} **${opt}**: ${poll.votes[i]?.length ?? 0} glasova`).join("\n");
      const total = Object.values(poll.votes).reduce((a, v) => a + v.length, 0);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle(`📊 Rezultati — ${poll.question}`).setDescription(results).setFooter({ text: `Ukupno glasova: ${total}` })] });
    }
  },
  {
    name: "pollresults",
    description: "Prikazuje trenutne rezultate ankete",
    aliases: ["presults"],
    category: "polls",
    usage: "pollresults <pollID>",
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      if (!id) return ctx.reply({ embeds: [errorEmbed("Navedi ID ankete")] });
      const poll = db.getPoll(id);
      if (!poll) return ctx.reply({ embeds: [errorEmbed("Anketa nije pronađena")] });
      const results = poll.options.map((opt, i) => `${REACTIONS[i]} **${opt}**: ${poll.votes[i]?.length ?? 0} glasova`).join("\n");
      const total = Object.values(poll.votes).reduce((a, v) => a + v.length, 0);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`📊 Anketa — ${poll.question}`).setDescription(results).setFooter({ text: `Ukupno glasova: ${total}` })] });
    }
  },
  {
    name: "delpoll",
    description: "Briše anketu",
    aliases: ["deletepoll"],
    category: "polls",
    usage: "delpoll <pollID>",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      if (!id) return ctx.reply({ embeds: [errorEmbed("Navedi ID ankete")] });
      if (!db.getPoll(id)) return ctx.reply({ embeds: [errorEmbed("Anketa nije pronađena")] });
      db.deletePoll(id);
      ctx.reply({ embeds: [successEmbed("Anketa obrisana", `Anketa \`${id}\` je obrisana.`)] });
    }
  },
  {
    name: "listpolls",
    description: "Lista aktivnih anketa",
    aliases: ["polls"],
    category: "polls",
    guildOnly: true,
    async execute(ctx) {
      const allPolls = db.getAllPolls().filter(p => !p.ended && p.channelId === ctx.channel?.id);
      if (!allPolls.length) return ctx.reply({ embeds: [infoEmbed("Nema aktivnih anketa")] });
      const list = allPolls.map(p => `• \`${p.id}\` — **${p.question}**`).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("📊 Aktivne Ankete").setDescription(list)] });
    }
  },
  {
    name: "giveaway",
    description: "Kreira nagradnu igru",
    aliases: ["gaw"],
    category: "polls",
    usage: "giveaway <trajanje> <pobjednika> <nagrada>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const dur = ctx.args[0];
      const winners = parseInt(ctx.args[1] ?? "1");
      const prize = ctx.args.slice(2).join(" ");
      if (!dur || !prize) return ctx.reply({ embeds: [errorEmbed("Format: `!giveaway 1h 1 iPhone 15`")] });
      const ms = (parseInt(dur) * (dur.endsWith("h") ? 3600000 : dur.endsWith("m") ? 60000 : 86400000)) || 3600000;
      const id = generateId();
      const endTime = Date.now() + ms;
      const embed = new EmbedBuilder().setColor(0xFF73FA).setTitle("🎉 NAGRADNA IGRA!").setDescription(`**Nagrada**: ${prize}\n**Pobjednika**: ${winners}\n**Završava**: <t:${Math.floor(endTime / 1000)}:R>\n**Domaćin**: ${ctx.user.tag}\n\nReaguj 🎉 da učestvuješ!`).setTimestamp(endTime).setFooter({ text: `ID: ${id}` });
      const msg = await ctx.send({ embeds: [embed] });
      if (msg && "react" in msg) {
        await (msg as any).react("🎉").catch(() => {});
        const giveaway: GiveawayData = { id, channelId: ctx.channel!.id, messageId: (msg as any).id, prize, winnersCount: winners, endTime, hostedBy: ctx.user.tag, entries: [], ended: false, paused: false };
        db.setGiveaway(id, giveaway);
        ctx.reply({ embeds: [successEmbed("Nagradna igra kreirana", `ID: \`${id}\``)] });
        setTimeout(async () => {
          const gaw = db.getGiveaway(id);
          if (!gaw || gaw.ended) return;
          gaw.ended = true;
          db.setGiveaway(id, gaw);
          if (!gaw.entries.length) { ctx.send({ embeds: [infoEmbed("🎉 Nagradna igra završena", `**${prize}** — Nema učesnika!`)] }); return; }
          const winnerIds = gaw.entries.sort(() => Math.random() - 0.5).slice(0, winners);
          ctx.send({ embeds: [new EmbedBuilder().setColor(0xFFD700).setTitle("🎉 Pobjednici!").setDescription(`Nagrada: **${prize}**\n\nPobjednici: ${winnerIds.map(id => `<@${id}>`).join(", ")}\n\n🎊 Čestitamo!`)] });
        }, ms);
      }
    }
  },
  {
    name: "endgiveaway",
    description: "Završava nagradnu igru",
    aliases: ["endgaw"],
    category: "polls",
    usage: "endgiveaway <giveawayID>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      if (!id) return ctx.reply({ embeds: [errorEmbed("Navedi ID nagradne igre")] });
      const gaw = db.getGiveaway(id);
      if (!gaw) return ctx.reply({ embeds: [errorEmbed("Nagradna igra nije pronađena")] });
      gaw.ended = true;
      db.setGiveaway(id, gaw);
      if (!gaw.entries.length) { ctx.reply({ embeds: [infoEmbed("Završeno", "Nema učesnika.")] }); return; }
      const winnerIds = gaw.entries.sort(() => Math.random() - 0.5).slice(0, gaw.winnersCount);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFFD700).setTitle("🎉 Pobjednici!").setDescription(`Nagrada: **${gaw.prize}**\nPobjednici: ${winnerIds.map(id => `<@${id}>`).join(", ")}`)] });
    }
  },
  {
    name: "rerollgiveaway",
    description: "Ponovo izvlači pobjednike",
    aliases: ["reroll"],
    category: "polls",
    usage: "rerollgiveaway <giveawayID>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      const gaw = db.getGiveaway(id);
      if (!gaw?.ended) return ctx.reply({ embeds: [errorEmbed("Nagradna igra nije pronađena ili nije završena")] });
      const winnerIds = gaw.entries.sort(() => Math.random() - 0.5).slice(0, gaw.winnersCount);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFFD700).setTitle("🎲 Novi Pobjednici!").setDescription(`Nagrada: **${gaw.prize}**\nNovi pobjednici: ${winnerIds.map(id => `<@${id}>`).join(", ")}`)] });
    }
  },
  {
    name: "deletegiveaway",
    description: "Briše nagradnu igru",
    aliases: ["delgaw"],
    category: "polls",
    usage: "deletegiveaway <giveawayID>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      if (!id || !db.getGiveaway(id)) return ctx.reply({ embeds: [errorEmbed("Nagradna igra nije pronađena")] });
      db.deleteGiveaway(id);
      ctx.reply({ embeds: [successEmbed("Nagradna igra obrisana")] });
    }
  },
  {
    name: "listgiveaways",
    description: "Lista aktivnih nagradnih igara",
    aliases: ["giveaways"],
    category: "polls",
    guildOnly: true,
    async execute(ctx) {
      const active = db.getAllGiveaways().filter(g => !g.ended);
      if (!active.length) return ctx.reply({ embeds: [infoEmbed("Nema aktivnih nagradnih igara")] });
      const list = active.map(g => `• \`${g.id}\` — **${g.prize}** | Završava: <t:${Math.floor(g.endTime / 1000)}:R>`).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFF73FA).setTitle("🎉 Aktivne Nagradne Igre").setDescription(list)] });
    }
  },
  {
    name: "pausegiveaway",
    description: "Pauzira nagradnu igru",
    aliases: ["pausegaw"],
    category: "polls",
    usage: "pausegiveaway <giveawayID>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      const gaw = db.getGiveaway(id);
      if (!gaw) return ctx.reply({ embeds: [errorEmbed("Nagradna igra nije pronađena")] });
      gaw.paused = true;
      db.setGiveaway(id, gaw);
      ctx.reply({ embeds: [infoEmbed("Nagradna igra pauzovana", `\`${id}\``)] });
    }
  },
  {
    name: "resumegiveaway",
    description: "Nastavlja nagradnu igru",
    aliases: ["resumegaw"],
    category: "polls",
    usage: "resumegiveaway <giveawayID>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      const gaw = db.getGiveaway(id);
      if (!gaw) return ctx.reply({ embeds: [errorEmbed("Nagradna igra nije pronađena")] });
      gaw.paused = false;
      db.setGiveaway(id, gaw);
      ctx.reply({ embeds: [successEmbed("Nagradna igra nastavlja", `\`${id}\``)] });
    }
  },
  {
    name: "giveawayinfo",
    description: "Informacije o nagradnoj igri",
    aliases: ["gawinfo"],
    category: "polls",
    usage: "giveawayinfo <giveawayID>",
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      const gaw = db.getGiveaway(id);
      if (!gaw) return ctx.reply({ embeds: [errorEmbed("Nagradna igra nije pronađena")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFF73FA).setTitle(`🎉 Nagradna Igra — ${gaw.prize}`)
        .addFields(
          { name: "ID", value: gaw.id, inline: true },
          { name: "Pobjednika", value: `${gaw.winnersCount}`, inline: true },
          { name: "Domaćin", value: gaw.hostedBy, inline: true },
          { name: "Završava", value: `<t:${Math.floor(gaw.endTime / 1000)}:R>`, inline: true },
          { name: "Učesnika", value: `${gaw.entries.length}`, inline: true },
          { name: "Status", value: gaw.ended ? "Završena" : gaw.paused ? "Pauzovana" : "Aktivna", inline: true },
        )] });
    }
  },
  {
    name: "suggest",
    description: "Šalje prijedlog na glasanje",
    aliases: ["prijedlog"],
    category: "polls",
    usage: "suggest <tekst>",
    cooldown: 30,
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi prijedlog")] });
      const g = db.getGuild(ctx.guild?.id ?? "");
      const channelId = g.logChannel ?? ctx.channel?.id;
      const channel = ctx.guild?.channels.cache.get(channelId ?? "");
      const target = channel || ctx.channel;
      if (!target) return;
      const msg = await (target as any).send({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("💡 Novi Prijedlog").setDescription(text).addFields({ name: "Predložio/la", value: ctx.user.tag })] });
      if (msg) {
        await (msg as any).react("✅").catch(() => {});
        await (msg as any).react("❌").catch(() => {});
      }
      if (ctx.channel?.id !== channelId) ctx.reply({ embeds: [successEmbed("Prijedlog poslan")] });
    }
  },
  {
    name: "vote",
    description: "Kreira glasanje Da/Ne",
    aliases: ["yesno"],
    category: "polls",
    usage: "vote <pitanje>",
    async execute(ctx) {
      const question = ctx.args.join(" ");
      if (!question) return ctx.reply({ embeds: [errorEmbed("Navedi pitanje")] });
      const msg = await ctx.send({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle("🗳️ Glasanje").setDescription(question)] });
      if (msg && "react" in msg) {
        await (msg as any).react("✅").catch(() => {});
        await (msg as any).react("❌").catch(() => {});
      }
    }
  },
  {
    name: "straw",
    description: "Kreira Strawpoll anketu",
    aliases: ["strawpoll"],
    category: "polls",
    usage: "straw <pitanje> | <opcija1> | <opcija2>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      const [question, ...options] = text.split("|").map(s => s.trim());
      if (!question || options.length < 2) return ctx.reply({ embeds: [errorEmbed("Navedi pitanje i opcije")] });
      const url = `https://strawpoll.com/create?title=${encodeURIComponent(question!)}&${options.map(o => `option=${encodeURIComponent(o)}`).join("&")}`;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle("📊 Strawpoll").setDescription(`Anketa: **${question}**\n\n[Otvori Strawpoll](${url})`)] });
    }
  },
  {
    name: "addentry",
    description: "Dodaje korisnika u nagradnu igru",
    aliases: ["enter"],
    category: "polls",
    usage: "addentry <giveawayID> [@korisnik]",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      const userId = ctx.args[1]?.replace(/[<@!>]/g, "") ?? ctx.user.id;
      const gaw = db.getGiveaway(id);
      if (!gaw) return ctx.reply({ embeds: [errorEmbed("Nagradna igra nije pronađena")] });
      if (!gaw.entries.includes(userId)) gaw.entries.push(userId);
      db.setGiveaway(id, gaw);
      ctx.reply({ embeds: [successEmbed("Dodan u nagradnu igru", `<@${userId}> ima ${gaw.entries.filter(e => e === userId).length} ulaz(a).`)] });
    }
  },
  {
    name: "removeentry",
    description: "Uklanja ulaz iz nagradne igre",
    category: "polls",
    usage: "removeentry <giveawayID> <@korisnik>",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      const userId = ctx.args[1]?.replace(/[<@!>]/g, "");
      const gaw = db.getGiveaway(id);
      if (!gaw || !userId) return ctx.reply({ embeds: [errorEmbed("Greška")] });
      gaw.entries = gaw.entries.filter(e => e !== userId);
      db.setGiveaway(id, gaw);
      ctx.reply({ embeds: [successEmbed("Ulaz uklonjen")] });
    }
  },
  {
    name: "viewentries",
    description: "Lista učesnika nagradne igre",
    category: "polls",
    usage: "viewentries <giveawayID>",
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      const gaw = db.getGiveaway(id);
      if (!gaw) return ctx.reply({ embeds: [errorEmbed("Nagradna igra nije pronađena")] });
      const list = gaw.entries.slice(0, 20).map(e => `• <@${e}>`).join("\n") || "Nema učesnika";
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFF73FA).setTitle(`Učesnici — ${gaw.prize} (${gaw.entries.length})`).setDescription(list)] });
    }
  },
  {
    name: "suggest-channel",
    description: "Postavlja kanal za prijedloge",
    aliases: ["setchannel-suggest"],
    category: "polls",
    usage: "suggest-channel [#kanal]",
    permissions: [PermissionFlagsBits.ManageGuild],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id;
      db.setGuild(ctx.guild!.id, { logChannel: channelId ?? null });
      ctx.reply({ embeds: [successEmbed("Prijedlog kanal", `Prijedlozi će ići u <#${channelId}>.`)] });
    }
  },
  {
    name: "approve",
    description: "Odobrava prijedlog",
    aliases: ["odobri"],
    category: "polls",
    usage: "approve <messageID> [razlog]",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const reason = ctx.args.slice(1).join(" ") || "Odobreno";
      ctx.reply({ embeds: [successEmbed("✅ Odobreno", reason)] });
    }
  },
  {
    name: "deny",
    description: "Odbija prijedlog",
    aliases: ["odbij"],
    category: "polls",
    usage: "deny <messageID> [razlog]",
    permissions: [PermissionFlagsBits.ManageMessages],
    guildOnly: true,
    async execute(ctx) {
      const reason = ctx.args.slice(1).join(" ") || "Odbijeno";
      ctx.reply({ embeds: [errorEmbed("❌ Odbijeno", reason)] });
    }
  },
];

export default commands;
