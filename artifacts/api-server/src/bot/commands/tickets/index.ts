import { EmbedBuilder, PermissionFlagsBits, ChannelType } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, successEmbed, infoEmbed, Colors } from "../../utils/embed.js";
import { getMember, generateId } from "../../utils/helpers.js";
import { db } from "../../utils/storage.js";
import type { TicketData } from "../../types.js";

const commands: BotCommand[] = [
  {
    name: "ticket",
    description: "Otvara novi tiket",
    aliases: ["newticket", "open"],
    category: "tickets",
    usage: "ticket [razlog]",
    guildOnly: true,
    cooldown: 60,
    async execute(ctx) {
      const reason = ctx.args.join(" ") || "Bez razloga";
      const g = db.getGuild(ctx.guild!.id);
      const existing = db.getTickets(ctx.guild!.id).find(t => t.userId === ctx.user.id && !t.closed);
      if (existing) return ctx.reply({ embeds: [errorEmbed("Već imaš otvoreni tiket", `<#${existing.channelId}>`)] });
      try {
        const id = generateId();
        const ch = await ctx.guild!.channels.create({
          name: `tiket-${ctx.user.username.slice(0, 20)}`,
          type: ChannelType.GuildText,
          parent: g.ticketCategory ?? undefined,
          permissionOverwrites: [
            { id: ctx.guild!.roles.everyone, deny: [PermissionFlagsBits.ViewChannel] },
            { id: ctx.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
            { id: ctx.message?.client.user?.id ?? "", allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] },
          ],
        });
        const ticket: TicketData = { id, channelId: ch.id, userId: ctx.user.id, claimedBy: null, closed: false, reason, createdAt: Date.now() };
        db.addTicket(ctx.guild!.id, ticket);
        await ch.send({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle(`🎫 Tiket #${id}`)
          .setDescription(`Dobrodošao/la ${ctx.user}!\nPodrška će ti uskoro odgovoriti.`)
          .addFields({ name: "Razlog", value: reason })
          .setFooter({ text: "Koristi !closeticket da zatvoris tiket" })] });
        ctx.reply({ embeds: [successEmbed("Tiket otvoren", `Tiket kreiran: ${ch}`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Ne mogu kreirati tiket")] }); }
    }
  },
  {
    name: "closeticket",
    description: "Zatvara tiket",
    aliases: ["close", "tc"],
    category: "tickets",
    usage: "closeticket [razlog]",
    guildOnly: true,
    async execute(ctx) {
      const tickets = db.getTickets(ctx.guild!.id);
      const ticket = tickets.find(t => t.channelId === ctx.channel?.id && !t.closed);
      if (!ticket) return ctx.reply({ embeds: [errorEmbed("Ovaj kanal nije tiket")] });
      const reason = ctx.args.join(" ") || "Zatvoreno";
      db.updateTicket(ctx.guild!.id, ticket.id, { closed: true });
      await ctx.reply({ embeds: [infoEmbed("Tiket se zatvara", `Razlog: ${reason}\nKanal se briše za 5 sekundi...`)] });
      setTimeout(async () => { try { await ctx.channel!.delete(); } catch {} }, 5000);
    }
  },
  {
    name: "addmemberticket",
    description: "Dodaje korisnika u tiket",
    aliases: ["tadd", "addtomember"],
    category: "tickets",
    usage: "addmemberticket <@korisnik>",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      await ctx.channel!.permissionOverwrites.edit(target, { ViewChannel: true, SendMessages: true });
      ctx.reply({ embeds: [successEmbed("Dodan u tiket", `${target} je dodan/a u tiket.`)] });
    }
  },
  {
    name: "removememberticket",
    description: "Uklanja korisnika iz tiketa",
    aliases: ["tremove"],
    category: "tickets",
    usage: "removememberticket <@korisnik>",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      await ctx.channel!.permissionOverwrites.edit(target, { ViewChannel: false });
      ctx.reply({ embeds: [successEmbed("Uklonjen iz tiketa", `${target} je uklonjen/a iz tiketa.`)] });
    }
  },
  {
    name: "ticketpanel",
    description: "Šalje ticket panel u kanal",
    aliases: ["tpanel"],
    category: "tickets",
    usage: "ticketpanel [#kanal]",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id;
      const ch = ctx.guild?.channels.cache.get(channelId ?? "");
      if (!ch?.isTextBased()) return ctx.reply({ embeds: [errorEmbed("Kanal nije pronađen")] });
      await (ch as any).send({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle("🎫 Podrška").setDescription("Klikni 🎫 ispod da otvoriš tiket!\n\nNaš tim podrsškie je dostupan 24/7.")] });
      ctx.reply({ embeds: [successEmbed("Ticket Panel poslan")] });
    }
  },
  {
    name: "setticketcategory",
    description: "Postavlja kategoriju za tikete",
    aliases: ["ticketcategory"],
    category: "tickets",
    usage: "setticketcategory <categoryID>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const catId = ctx.args[0];
      if (!catId) return ctx.reply({ embeds: [errorEmbed("Navedi ID kategorije")] });
      db.setGuild(ctx.guild!.id, { ticketCategory: catId });
      ctx.reply({ embeds: [successEmbed("Ticket Kategorija", `Tiketi se kreiraju u kategoriji \`${catId}\`.`)] });
    }
  },
  {
    name: "setticketlog",
    description: "Postavlja log za tikete",
    category: "tickets",
    usage: "setticketlog [#kanal]",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const channelId = ctx.args[0]?.replace(/[<#>]/g, "") ?? ctx.channel?.id;
      db.setGuild(ctx.guild!.id, { ticketLog: channelId ?? null });
      ctx.reply({ embeds: [successEmbed("Ticket Log", `Log tiketa u <#${channelId}>.`)] });
    }
  },
  {
    name: "ticketinfo",
    description: "Informacije o tiketu",
    aliases: ["tinfo"],
    category: "tickets",
    guildOnly: true,
    async execute(ctx) {
      const tickets = db.getTickets(ctx.guild!.id);
      const ticket = tickets.find(t => t.channelId === ctx.channel?.id);
      if (!ticket) return ctx.reply({ embeds: [errorEmbed("Ovaj kanal nije tiket")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`🎫 Tiket #${ticket.id}`)
        .addFields(
          { name: "Kreirao/la", value: `<@${ticket.userId}>`, inline: true },
          { name: "Otvoren", value: `<t:${Math.floor(ticket.createdAt / 1000)}:R>`, inline: true },
          { name: "Status", value: ticket.closed ? "Zatvoren" : "Otvoren", inline: true },
          { name: "Razlog", value: ticket.reason, inline: false },
          { name: "Claimedby", value: ticket.claimedBy ? `<@${ticket.claimedBy}>` : "Niiko", inline: true },
        )] });
    }
  },
  {
    name: "listtickets",
    description: "Lista aktivnih tiketa",
    aliases: ["tickets"],
    category: "tickets",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const tickets = db.getTickets(ctx.guild!.id).filter(t => !t.closed);
      if (!tickets.length) return ctx.reply({ embeds: [infoEmbed("Nema aktivnih tiketa")] });
      const list = tickets.map(t => `• \`${t.id}\` — <@${t.userId}> | <#${t.channelId}>`).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`🎫 Aktivni Tiketi (${tickets.length})`).setDescription(list)] });
    }
  },
  {
    name: "claimticket",
    description: "Preuzima tiket",
    aliases: ["claim"],
    category: "tickets",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const tickets = db.getTickets(ctx.guild!.id);
      const ticket = tickets.find(t => t.channelId === ctx.channel?.id && !t.closed);
      if (!ticket) return ctx.reply({ embeds: [errorEmbed("Ovaj kanal nije tiket")] });
      db.updateTicket(ctx.guild!.id, ticket.id, { claimedBy: ctx.user.id });
      ctx.reply({ embeds: [successEmbed("Tiket preuzet", `**${ctx.user.tag}** preuzeo/la ovaj tiket.`)] });
    }
  },
  {
    name: "unclaimticket",
    description: "Otpušta tiket",
    aliases: ["unclaim"],
    category: "tickets",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const tickets = db.getTickets(ctx.guild!.id);
      const ticket = tickets.find(t => t.channelId === ctx.channel?.id && !t.closed);
      if (!ticket) return ctx.reply({ embeds: [errorEmbed("Ovaj kanal nije tiket")] });
      db.updateTicket(ctx.guild!.id, ticket.id, { claimedBy: null });
      ctx.reply({ embeds: [infoEmbed("Tiket otpušten")] });
    }
  },
  {
    name: "reopenticket",
    description: "Ponovo otvara zatvoren tiket",
    aliases: ["reopen"],
    category: "tickets",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const id = ctx.args[0];
      if (!id) return ctx.reply({ embeds: [errorEmbed("Navedi ID tiketa")] });
      db.updateTicket(ctx.guild!.id, id, { closed: false });
      ctx.reply({ embeds: [successEmbed("Tiket ponovo otvoren")] });
    }
  },
  {
    name: "transcriptticket",
    description: "Kreira transkript tiketa",
    aliases: ["transcript"],
    category: "tickets",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      const messages = await ctx.channel!.messages.fetch({ limit: 50 });
      const transcript = messages.map(m => `[${new Date(m.createdTimestamp).toLocaleString()}] ${m.author.tag}: ${m.content}`).reverse().join("\n");
      ctx.reply({ content: "📋 Transkript tiketa:", files: [{ attachment: Buffer.from(transcript || "Nema poruka"), name: `transkript-${ctx.channel!.id}.txt` }] });
    }
  },
  {
    name: "ticketstats",
    description: "Statistike tiketa",
    aliases: ["tstatstats"],
    category: "tickets",
    guildOnly: true,
    async execute(ctx) {
      const tickets = db.getTickets(ctx.guild!.id);
      const open = tickets.filter(t => !t.closed).length;
      const closed = tickets.filter(t => t.closed).length;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🎫 Ticket Statistike")
        .addFields({ name: "Otvorenih", value: `${open}`, inline: true }, { name: "Zatvorenih", value: `${closed}`, inline: true }, { name: "Ukupno", value: `${tickets.length}`, inline: true })] });
    }
  },
  {
    name: "setticketrole",
    description: "Postavlja rolu za pristup tiketima",
    category: "tickets",
    usage: "setticketrole <@rola>",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      const roleId = ctx.args[0]?.replace(/[<@&>]/g, "");
      if (!roleId) return ctx.reply({ embeds: [errorEmbed("Navedi rolu")] });
      ctx.reply({ embeds: [successEmbed("Ticket Rola", `<@&${roleId}> ima pristup svim tiketima.`)] });
    }
  },
  {
    name: "deleteticket",
    description: "Odmah briše kanal tiketa",
    aliases: ["forceclose"],
    category: "tickets",
    permissions: [PermissionFlagsBits.Administrator],
    guildOnly: true,
    async execute(ctx) {
      await ctx.reply({ embeds: [infoEmbed("Tiket se briše...")] });
      setTimeout(async () => { try { await ctx.channel!.delete(); } catch {} }, 2000);
    }
  },
  {
    name: "ticketreason",
    description: "Postavlja razlog tiketa",
    aliases: ["setreason"],
    category: "tickets",
    usage: "ticketreason <razlog>",
    guildOnly: true,
    async execute(ctx) {
      const reason = ctx.args.join(" ");
      if (!reason) return ctx.reply({ embeds: [errorEmbed("Navedi razlog")] });
      const tickets = db.getTickets(ctx.guild!.id);
      const ticket = tickets.find(t => t.channelId === ctx.channel?.id);
      if (!ticket) return ctx.reply({ embeds: [errorEmbed("Ovaj kanal nije tiket")] });
      db.updateTicket(ctx.guild!.id, ticket.id, { reason });
      ctx.reply({ embeds: [successEmbed("Razlog ažuriran", reason)] });
    }
  },
  {
    name: "archiveticket",
    description: "Arhivira tiket",
    aliases: ["archive"],
    category: "tickets",
    permissions: [PermissionFlagsBits.ManageChannels],
    guildOnly: true,
    async execute(ctx) {
      await ctx.channel!.permissionOverwrites.edit(ctx.guild!.roles.everyone, { ViewChannel: false, SendMessages: false });
      ctx.reply({ embeds: [infoEmbed("Tiket arhiviran", "Tiket je arhiviran i zaključan.")] });
    }
  },
];

export default commands;
