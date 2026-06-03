import { EmbedBuilder } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, successEmbed, infoEmbed, Colors, formatNumber, progressBar } from "../../utils/embed.js";
import { getMember, randomInt, randomChoice, SHOP_ITEMS } from "../../utils/helpers.js";
import { db } from "../../utils/storage.js";

const JOB_RESPONSES = [
  "radio/la kao dostavljač/ica i zaradio/la", "radio/la kao programer/ka i zaradio/la",
  "radio/la kao konobar/ica i zaradio/la", "radio/la kao vozač/ica i zaradio/la",
  "bio/la youtuber i zaradio/la", "radio/la kao doktor/ica i zaradio/la",
  "radio/la kao učitelj/ica i zaradio/la", "radio/la kao glumac/ica i zaradio/la",
];

const CRIME_RESPONSES = [
  "ukrao/la novčanik i zaradio/la", "prodavao/la tajne i zaradio/la",
  "hakovao/la ATM i zaradio/la", "ukrao/la kotač s auta i zaradio/la",
];

const CRIME_FAIL = [
  "uhvaćen/a pri krađi i izgubio/la", "policija te uhvatila i platio/la kaznu",
  "ostavio/la dokaze na licu mjesta i izgubio/la",
];

const commands: BotCommand[] = [
  {
    name: "balance",
    description: "Prikazuje stanje novčanika",
    aliases: ["bal", "novac", "wallet"],
    category: "economy",
    usage: "balance [@korisnik]",
    cooldown: 3,
    async execute(ctx) {
      const target = ctx.args[0] ? await getMember(ctx.guild!, ctx.args[0]) : ctx.member;
      const u = db.getUser(target?.id ?? ctx.user.id);
      const total = u.wallet + u.bank;
      const embed = new EmbedBuilder().setColor(Colors.economy).setTitle(`💰 Novčanik — ${target?.user.tag ?? ctx.user.tag}`)
        .addFields(
          { name: "👛 Novčanik", value: `${formatNumber(u.wallet)} 🪙`, inline: true },
          { name: "🏦 Banka", value: `${formatNumber(u.bank)} 🪙`, inline: true },
          { name: "💎 Ukupno", value: `${formatNumber(total)} 🪙`, inline: true },
        );
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "deposit",
    description: "Polaže novac u banku",
    aliases: ["dep", "polozi"],
    category: "economy",
    usage: "deposit <iznos/sve>",
    cooldown: 5,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const amount = ctx.args[0] === "sve" || ctx.args[0] === "all" ? u.wallet : parseInt(ctx.args[0] ?? "0");
      if (isNaN(amount) || amount <= 0) return ctx.reply({ embeds: [errorEmbed("Navedi pozitivan iznos")] });
      if (amount > u.wallet) return ctx.reply({ embeds: [errorEmbed("Nemaš dovoljno u novčaniku")] });
      db.setUser(ctx.user.id, { wallet: u.wallet - amount, bank: u.bank + amount });
      ctx.reply({ embeds: [successEmbed("Depozit", `Položio/la si **${formatNumber(amount)} 🪙** u banku.`)] });
    }
  },
  {
    name: "withdraw",
    description: "Podiže novac iz banke",
    aliases: ["with", "podigne"],
    category: "economy",
    usage: "withdraw <iznos/sve>",
    cooldown: 5,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const amount = ctx.args[0] === "sve" || ctx.args[0] === "all" ? u.bank : parseInt(ctx.args[0] ?? "0");
      if (isNaN(amount) || amount <= 0) return ctx.reply({ embeds: [errorEmbed("Navedi pozitivan iznos")] });
      if (amount > u.bank) return ctx.reply({ embeds: [errorEmbed("Nemaš dovoljno u banci")] });
      db.setUser(ctx.user.id, { wallet: u.wallet + amount, bank: u.bank - amount });
      ctx.reply({ embeds: [successEmbed("Podizanje", `Podigao/la si **${formatNumber(amount)} 🪙** iz banke.`)] });
    }
  },
  {
    name: "transfer",
    description: "Šalje novac korisniku",
    aliases: ["posalji", "give"],
    category: "economy",
    usage: "transfer <@korisnik> <iznos>",
    cooldown: 10,
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const amount = parseInt(ctx.args[1] ?? "0");
      if (!target || target.user.bot) return ctx.reply({ embeds: [errorEmbed("Nevažeći korisnik")] });
      if (isNaN(amount) || amount <= 0) return ctx.reply({ embeds: [errorEmbed("Navedi pozitivan iznos")] });
      const u = db.getUser(ctx.user.id);
      if (amount > u.wallet) return ctx.reply({ embeds: [errorEmbed("Nemaš dovoljno novca")] });
      db.setUser(ctx.user.id, { wallet: u.wallet - amount });
      const t = db.getUser(target.id);
      db.setUser(target.id, { wallet: t.wallet + amount });
      ctx.reply({ embeds: [successEmbed("Transfer", `Poslao/la si **${formatNumber(amount)} 🪙** korisniku **${target.user.tag}**.`)] });
    }
  },
  {
    name: "daily",
    description: "Dnevna nagrada",
    aliases: ["dnacna", "reward"],
    category: "economy",
    usage: "daily",
    cooldown: 3,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const cooldown = 86400000;
      const remaining = u.lastDaily + cooldown - Date.now();
      if (remaining > 0) {
        const h = Math.floor(remaining / 3600000);
        const m = Math.floor((remaining % 3600000) / 60000);
        return ctx.reply({ embeds: [errorEmbed("Daily već pokupljeno", `Sljedeći daily za **${h}h ${m}m**.`)] });
      }
      const amount = randomInt(200, 500);
      db.setUser(ctx.user.id, { wallet: u.wallet + amount, lastDaily: Date.now() });
      ctx.reply({ embeds: [successEmbed("Daily Nagrada 🌅", `Dobio/la si **${formatNumber(amount)} 🪙**!\nUkupno: **${formatNumber(u.wallet + amount)} 🪙**`)] });
    }
  },
  {
    name: "weekly",
    description: "Sedmična nagrada",
    aliases: ["sedmicna"],
    category: "economy",
    usage: "weekly",
    cooldown: 3,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const cooldown = 604800000;
      const remaining = u.lastWeekly + cooldown - Date.now();
      if (remaining > 0) {
        const d = Math.floor(remaining / 86400000);
        const h = Math.floor((remaining % 86400000) / 3600000);
        return ctx.reply({ embeds: [errorEmbed("Weekly već pokupljeno", `Sljedeći weekly za **${d}d ${h}h**.`)] });
      }
      const amount = randomInt(1500, 3000);
      db.setUser(ctx.user.id, { wallet: u.wallet + amount, lastWeekly: Date.now() });
      ctx.reply({ embeds: [successEmbed("Weekly Nagrada 📅", `Dobio/la si **${formatNumber(amount)} 🪙**!`)] });
    }
  },
  {
    name: "monthly",
    description: "Mjesečna nagrada",
    aliases: ["mjesecna"],
    category: "economy",
    usage: "monthly",
    cooldown: 3,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const cooldown = 2592000000;
      const remaining = u.lastMonthly + cooldown - Date.now();
      if (remaining > 0) {
        const d = Math.floor(remaining / 86400000);
        return ctx.reply({ embeds: [errorEmbed("Monthly već pokupljeno", `Sljedeći monthly za **${d}d**.`)] });
      }
      const amount = randomInt(8000, 15000);
      db.setUser(ctx.user.id, { wallet: u.wallet + amount, lastMonthly: Date.now() });
      ctx.reply({ embeds: [successEmbed("Monthly Nagrada 🗓️", `Dobio/la si **${formatNumber(amount)} 🪙**!`)] });
    }
  },
  {
    name: "hourly",
    description: "Satna nagrada",
    aliases: ["satna"],
    category: "economy",
    cooldown: 3,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const cooldown = 3600000;
      const remaining = (u.lastWork - 3600000) + cooldown - Date.now();
      if (remaining > 60000) {
        const m = Math.floor(remaining / 60000);
        return ctx.reply({ embeds: [errorEmbed("Hourly već pokupljeno", `Sljedeći hourly za **${m}m**.`)] });
      }
      const amount = randomInt(50, 150);
      db.setUser(ctx.user.id, { wallet: u.wallet + amount });
      ctx.reply({ embeds: [successEmbed("Hourly 🕐", `Dobio/la si **${formatNumber(amount)} 🪙**!`)] });
    }
  },
  {
    name: "work",
    description: "Ide na posao",
    aliases: ["radi"],
    category: "economy",
    usage: "work",
    cooldown: 3,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const cooldown = 3600000;
      const remaining = u.lastWork + cooldown - Date.now();
      if (remaining > 0) {
        const m = Math.floor(remaining / 60000);
        return ctx.reply({ embeds: [errorEmbed("Već si radio/la", `Možeš raditi opet za **${m}min**.`)] });
      }
      const amount = randomInt(150, 400);
      const job = randomChoice(JOB_RESPONSES);
      db.setUser(ctx.user.id, { wallet: u.wallet + amount, lastWork: Date.now() });
      ctx.reply({ embeds: [successEmbed("Posao 💼", `**${ctx.user.username}** je ${job} **${formatNumber(amount)} 🪙**!`)] });
    }
  },
  {
    name: "crime",
    description: "Pokušava zločin",
    aliases: ["kriminal"],
    category: "economy",
    usage: "crime",
    cooldown: 3,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const cooldown = 7200000;
      const remaining = u.lastCrime + cooldown - Date.now();
      if (remaining > 0) {
        const m = Math.floor(remaining / 60000);
        return ctx.reply({ embeds: [errorEmbed("Previše rizično", `Čekaj **${m}min** za sljedeći zločin.`)] });
      }
      const success = Math.random() > 0.4;
      const amount = randomInt(100, 800);
      db.setUser(ctx.user.id, { lastCrime: Date.now() });
      if (success) {
        db.setUser(ctx.user.id, { wallet: u.wallet + amount });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.economy).setTitle("🦹 Zločin uspješan!").setDescription(`Ti si ${randomChoice(CRIME_RESPONSES)} **${formatNumber(amount)} 🪙**!`)] });
      } else {
        const fine = Math.min(randomInt(50, 300), u.wallet);
        db.setUser(ctx.user.id, { wallet: u.wallet - fine });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("👮 Uhvaćen/a!").setDescription(`Ti si ${randomChoice(CRIME_FAIL)} **${formatNumber(fine)} 🪙**!`)] });
      }
    }
  },
  {
    name: "hunt",
    description: "Ide u lov",
    aliases: ["lov"],
    category: "economy",
    cooldown: 3,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const cooldown = 14400000;
      const remaining = u.lastHunt + cooldown - Date.now();
      if (remaining > 0) {
        const h = Math.floor(remaining / 3600000);
        const m = Math.floor((remaining % 3600000) / 60000);
        return ctx.reply({ embeds: [errorEmbed("Umoran/na od lova", `Sljedeći lov za **${h}h ${m}m**.`)] });
      }
      const animals = [
        { name: "Zec 🐇", amount: randomInt(50, 150) },
        { name: "Srna 🦌", amount: randomInt(100, 300) },
        { name: "Vepar 🐗", amount: randomInt(200, 500) },
        { name: "Medvjed 🐻", amount: randomInt(400, 1000) },
        { name: "Ništa 😔", amount: 0 },
      ];
      const hasRifle = u.inventory.includes("Hunting Rifle");
      const animal = Math.random() > (hasRifle ? 0.1 : 0.2) ? randomChoice(animals.slice(0, -1)) : animals[animals.length - 1]!;
      db.setUser(ctx.user.id, { wallet: u.wallet + animal.amount, lastHunt: Date.now() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x8B4513).setTitle("🏹 Lov")
        .setDescription(animal.amount > 0 ? `Ulovio/la si **${animal.name}** i zaradio/la **${formatNumber(animal.amount)} 🪙**!` : "Ništa nisi ulovio/la danas.")] });
    }
  },
  {
    name: "fish",
    description: "Ide na ribolov",
    aliases: ["ribari"],
    category: "economy",
    cooldown: 3,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const cooldown = 7200000;
      const remaining = u.lastFish + cooldown - Date.now();
      if (remaining > 0) {
        const h = Math.floor(remaining / 3600000);
        return ctx.reply({ embeds: [errorEmbed("Riba bježi", `Ribari opet za **${h}h**.`)] });
      }
      const fish = [
        { name: "Šaran 🐟", amount: randomInt(30, 100) },
        { name: "Som 🐠", amount: randomInt(80, 200) },
        { name: "Šaran zlatni 🐡", amount: randomInt(200, 500) },
        { name: "Hobotnica 🐙", amount: randomInt(300, 800) },
        { name: "Trofejni Smuđ 🏆", amount: randomInt(500, 1500) },
        { name: "Stara čizma 👢", amount: 0 },
      ];
      const hasRod = u.inventory.includes("Fishing Rod");
      const caught = Math.random() > (hasRod ? 0.05 : 0.15) ? randomChoice(fish.slice(0, -1)) : fish[fish.length - 1]!;
      db.setUser(ctx.user.id, { wallet: u.wallet + caught.amount, lastFish: Date.now() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x4169E1).setTitle("🎣 Ribolov")
        .setDescription(caught.amount > 0 ? `Ulovio/la si **${caught.name}** i zaradio/la **${formatNumber(caught.amount)} 🪙**!` : "Jedino si ulovio/la **staru čizmu**.")] });
    }
  },
  {
    name: "mine",
    description: "Ide u rudnik",
    aliases: ["kopaj"],
    category: "economy",
    cooldown: 3,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const cooldown = 10800000;
      const remaining = u.lastMine + cooldown - Date.now();
      if (remaining > 0) {
        const h = Math.floor(remaining / 3600000);
        return ctx.reply({ embeds: [errorEmbed("Rudnik zatvoren", `Kopaj opet za **${h}h**.`)] });
      }
      const minerals = [
        { name: "Ugalj ⬛", amount: randomInt(50, 150) },
        { name: "Gvožđe 🔘", amount: randomInt(100, 250) },
        { name: "Zlato 💛", amount: randomInt(200, 500) },
        { name: "Dijamant 💎", amount: randomInt(500, 2000) },
        { name: "Kamen 🪨", amount: 0 },
      ];
      const hasPickaxe = u.inventory.includes("Pickaxe");
      const mineral = Math.random() > (hasPickaxe ? 0.05 : 0.1) ? randomChoice(minerals.slice(0, -1)) : minerals[minerals.length - 1]!;
      db.setUser(ctx.user.id, { wallet: u.wallet + mineral.amount, lastMine: Date.now() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x808080).setTitle("⛏️ Rudnik")
        .setDescription(mineral.amount > 0 ? `Iskopao/la si **${mineral.name}** vrijedno **${formatNumber(mineral.amount)} 🪙**!` : "Iskopao/la si samo kamenje.")] });
    }
  },
  {
    name: "beg",
    description: "Prosi za novac",
    aliases: ["prosi"],
    category: "economy",
    cooldown: 30,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      const success = Math.random() > 0.4;
      if (success) {
        const amount = randomInt(1, 50);
        db.setUser(ctx.user.id, { wallet: u.wallet + amount });
        ctx.reply({ embeds: [infoEmbed("🙏 Prošenje", `Dobio/la si **${amount} 🪙** od prolaznika.`)] });
      } else {
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("🙏 Prošenje").setDescription("Niko ti nije dao ništa. Pokušaj raditi!")] });
      }
    }
  },
  {
    name: "rob",
    description: "Pokušava ukrasti novac od korisnika",
    aliases: ["ukradi", "steal"],
    category: "economy",
    usage: "rob <@korisnik>",
    cooldown: 60,
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target || target.user.id === ctx.user.id || target.user.bot) return ctx.reply({ embeds: [errorEmbed("Nevažeći cilj")] });
      const thief = db.getUser(ctx.user.id);
      const victim = db.getUser(target.id);
      if (victim.wallet < 100) return ctx.reply({ embeds: [errorEmbed("Žrtva nema dovoljno novca")] });
      const hasShield = victim.inventory.includes("Shield");
      const success = Math.random() > (hasShield ? 0.7 : 0.45);
      if (success) {
        const stolen = Math.min(Math.floor(victim.wallet * 0.3), victim.wallet);
        db.setUser(target.id, { wallet: victim.wallet - stolen });
        db.setUser(ctx.user.id, { wallet: thief.wallet + stolen });
        ctx.reply({ embeds: [successEmbed("🦹 Krađa uspješna!", `Ukrao/la si **${formatNumber(stolen)} 🪙** od **${target.user.tag}**!`)] });
      } else {
        const fine = Math.min(randomInt(100, 400), thief.wallet);
        db.setUser(ctx.user.id, { wallet: thief.wallet - fine });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("👮 Uhvaćen/a!").setDescription(`Platio/la si kaznu od **${formatNumber(fine)} 🪙**!`)] });
      }
    }
  },
  {
    name: "shop",
    description: "Prikazuje prodavnicu",
    aliases: ["prodavnica", "store"],
    category: "economy",
    async execute(ctx) {
      const list = SHOP_ITEMS.map((item, i) => `**${i + 1}.** ${item.name} — **${formatNumber(item.price)} 🪙**\n> ${item.description}`).join("\n\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.economy).setTitle("🛒 Prodavnica").setDescription(list).setFooter({ text: "Kupi sa !buy <ime predmeta>" })] });
    }
  },
  {
    name: "buy",
    description: "Kupuje predmet iz prodavnice",
    aliases: ["kupi"],
    category: "economy",
    usage: "buy <ime predmeta>",
    cooldown: 5,
    async execute(ctx) {
      const itemName = ctx.args.join(" ");
      const item = SHOP_ITEMS.find(i => i.name.toLowerCase() === itemName.toLowerCase());
      if (!item) return ctx.reply({ embeds: [errorEmbed("Predmet nije pronađen", "Pogledaj `!shop` za dostupne predmete.")] });
      const u = db.getUser(ctx.user.id);
      if (u.wallet < item.price) return ctx.reply({ embeds: [errorEmbed("Nemaš dovoljno novca", `Treba: ${formatNumber(item.price)} 🪙 | Imaš: ${formatNumber(u.wallet)} 🪙`)] });
      if (u.inventory.includes(item.name)) return ctx.reply({ embeds: [errorEmbed("Već imaš ovaj predmet")] });
      db.setUser(ctx.user.id, { wallet: u.wallet - item.price, inventory: [...u.inventory, item.name] });
      if (item.name === "Mystery Box") {
        const bonus = randomInt(500, 10000);
        db.setUser(ctx.user.id, { wallet: u.wallet - item.price + bonus });
        ctx.reply({ embeds: [successEmbed("Mystery Box!", `Otvorio/la si kutiju i pronašao/la **${formatNumber(bonus)} 🪙**!`)] });
      } else {
        ctx.reply({ embeds: [successEmbed("Kupovina uspješna", `Kupio/la si **${item.name}** za **${formatNumber(item.price)} 🪙**!`)] });
      }
    }
  },
  {
    name: "sell",
    description: "Prodaje predmet",
    aliases: ["prodaj"],
    category: "economy",
    usage: "sell <ime predmeta>",
    cooldown: 5,
    async execute(ctx) {
      const itemName = ctx.args.join(" ");
      const item = SHOP_ITEMS.find(i => i.name.toLowerCase() === itemName.toLowerCase());
      if (!item) return ctx.reply({ embeds: [errorEmbed("Predmet nije pronađen")] });
      const u = db.getUser(ctx.user.id);
      if (!u.inventory.includes(item.name)) return ctx.reply({ embeds: [errorEmbed("Nemaš ovaj predmet")] });
      const sellPrice = Math.floor(item.price * 0.6);
      db.setUser(ctx.user.id, { wallet: u.wallet + sellPrice, inventory: u.inventory.filter(i => i !== item.name) });
      ctx.reply({ embeds: [successEmbed("Prodaja", `Prodao/la si **${item.name}** za **${formatNumber(sellPrice)} 🪙**.`)] });
    }
  },
  {
    name: "inventory",
    description: "Prikazuje inventar",
    aliases: ["inv", "inventar"],
    category: "economy",
    usage: "inventory [@korisnik]",
    cooldown: 5,
    async execute(ctx) {
      const target = ctx.args[0] ? await getMember(ctx.guild!, ctx.args[0]) : ctx.member;
      const u = db.getUser(target?.id ?? ctx.user.id);
      if (!u.inventory.length) return ctx.reply({ embeds: [infoEmbed("Prazan inventar", "Kupi predmete sa `!shop`!")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.economy).setTitle(`🎒 Inventar — ${target?.user.tag ?? ctx.user.tag}`).setDescription(u.inventory.map(i => `• ${i}`).join("\n"))] });
    }
  },
  {
    name: "richest",
    description: "Lista najbogatijih korisnika",
    aliases: ["topbogatih", "balancetop"],
    category: "economy",
    cooldown: 30,
    async execute(ctx) {
      const top = db.getRichLeaderboard();
      const list = top.map((e, i) => `**${i + 1}.** <@${e.userId}> — **${formatNumber(e.data.wallet + e.data.bank)} 🪙**`).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.economy).setTitle("💰 Najbogatiji").setDescription(list || "Nema podataka")] });
    }
  },
  {
    name: "profile",
    description: "Prikazuje profil korisnika",
    aliases: ["profil", "me"],
    category: "economy",
    usage: "profile [@korisnik]",
    cooldown: 5,
    async execute(ctx) {
      const target = ctx.args[0] ? await getMember(ctx.guild!, ctx.args[0]) : ctx.member;
      const u = db.getUser(target?.id ?? ctx.user.id);
      const xpNeeded = (u.level + 1) * 100;
      const embed = new EmbedBuilder().setColor(Colors.economy).setTitle(`👤 Profil — ${target?.user.tag ?? ctx.user.tag}`)
        .setThumbnail(target?.user.displayAvatarURL() ?? ctx.user.displayAvatarURL())
        .addFields(
          { name: "💰 Novčanik", value: `${formatNumber(u.wallet)} 🪙`, inline: true },
          { name: "🏦 Banka", value: `${formatNumber(u.bank)} 🪙`, inline: true },
          { name: "⭐ Level", value: `${u.level}`, inline: true },
          { name: "📊 XP", value: `${u.xp}/${xpNeeded}\n${progressBar(u.xp, xpNeeded)}`, inline: false },
          { name: "🎒 Predmeta", value: `${u.inventory.length}`, inline: true },
          { name: "⚠️ Upozorenja", value: `${u.warnings.length}`, inline: true },
        );
      ctx.reply({ embeds: [embed] });
    }
  },
  {
    name: "slots",
    description: "Igra slot mašinu",
    aliases: ["slot", "jednorukirudar"],
    category: "economy",
    usage: "slots <ulozak>",
    cooldown: 10,
    async execute(ctx) {
      const bet = parseInt(ctx.args[0] ?? "50");
      if (isNaN(bet) || bet < 10) return ctx.reply({ embeds: [errorEmbed("Minimalni ulog je 10 🪙")] });
      const u = db.getUser(ctx.user.id);
      if (bet > u.wallet) return ctx.reply({ embeds: [errorEmbed("Nemaš dovoljno novca")] });
      const symbols = ["🍒", "🍋", "🍊", "🍇", "⭐", "💎", "7️⃣"];
      const reels = [randomChoice(symbols), randomChoice(symbols), randomChoice(symbols)];
      let multiplier = 0;
      let message = "Gubitak! 😔";
      if (reels[0] === reels[1] && reels[1] === reels[2]) {
        multiplier = reels[0] === "💎" ? 10 : reels[0] === "7️⃣" ? 7 : 3;
        message = multiplier >= 7 ? "🎰 JACKPOT!!! 🎰" : "🎉 Tri ista! Pobijedio/la si!";
      } else if (reels[0] === reels[1] || reels[1] === reels[2]) {
        multiplier = 1.5;
        message = "Dva ista! Mali dobitak! 🤏";
      }
      const gain = Math.floor(bet * multiplier) - (multiplier === 0 ? bet : 0);
      db.setUser(ctx.user.id, { wallet: u.wallet + gain });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(multiplier > 0 ? Colors.success : Colors.error)
        .setTitle("🎰 Slot Mašina").setDescription(`${reels.join(" | ")}\n\n${message}`)
        .addFields({ name: "Ulog", value: `${formatNumber(bet)} 🪙`, inline: true }, { name: gain >= 0 ? "Dobitak" : "Gubitak", value: `${formatNumber(Math.abs(gain))} 🪙`, inline: true }, { name: "Novo stanje", value: `${formatNumber(u.wallet + gain)} 🪙`, inline: true })] });
    }
  },
  {
    name: "blackjack",
    description: "Igra Blackjack",
    aliases: ["bj", "21"],
    category: "economy",
    usage: "blackjack <ulog>",
    cooldown: 10,
    async execute(ctx) {
      const bet = parseInt(ctx.args[0] ?? "50");
      if (isNaN(bet) || bet < 10) return ctx.reply({ embeds: [errorEmbed("Minimalni ulog je 10 🪙")] });
      const u = db.getUser(ctx.user.id);
      if (bet > u.wallet) return ctx.reply({ embeds: [errorEmbed("Nemaš dovoljno novca")] });
      const cards = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
      const val = (c: string) => c === "A" ? 11 : ["J", "Q", "K"].includes(c) ? 10 : parseInt(c);
      const playerCards = [randomChoice(cards), randomChoice(cards)];
      const dealerCards = [randomChoice(cards), randomChoice(cards)];
      const playerTotal = playerCards.reduce((a, c) => a + val(c), 0);
      const dealerTotal = dealerCards.reduce((a, c) => a + val(c), 0);
      let result = "Igraš";
      let gain = 0;
      if (playerTotal === 21) { gain = bet; result = "🎉 Blackjack! Pobijedio/la si!"; }
      else if (dealerTotal === 21) { gain = -bet; result = "💔 Dealer ima Blackjack!"; }
      else if (playerTotal > 21) { gain = -bet; result = "💥 Prekoračio/la si 21!"; }
      else if (dealerTotal > 21 || playerTotal > dealerTotal) { gain = bet; result = "✅ Pobjeda!"; }
      else if (playerTotal === dealerTotal) { gain = 0; result = "🤝 Nerješeno!"; }
      else { gain = -bet; result = "❌ Poraz!"; }
      db.setUser(ctx.user.id, { wallet: u.wallet + gain });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(gain > 0 ? Colors.success : gain < 0 ? Colors.error : Colors.info)
        .setTitle("🃏 Blackjack")
        .addFields(
          { name: "Tvoje karte", value: `${playerCards.join(", ")} (${playerTotal})`, inline: true },
          { name: "Dealerove karte", value: `${dealerCards.join(", ")} (${dealerTotal})`, inline: true },
          { name: "Rezultat", value: result, inline: false },
          { name: gain >= 0 ? "Dobitak" : "Gubitak", value: `${formatNumber(Math.abs(gain))} 🪙`, inline: true },
        )] });
    }
  },
  {
    name: "roulette",
    description: "Igra ruleta",
    aliases: ["rulet"],
    category: "economy",
    usage: "roulette <ulog> <crvena/crna/zelena/broj>",
    cooldown: 10,
    async execute(ctx) {
      const bet = parseInt(ctx.args[0] ?? "50");
      if (isNaN(bet) || bet < 10) return ctx.reply({ embeds: [errorEmbed("Minimalni ulog je 10 🪙")] });
      const u = db.getUser(ctx.user.id);
      if (bet > u.wallet) return ctx.reply({ embeds: [errorEmbed("Nemaš dovoljno novca")] });
      const choice = ctx.args[1]?.toLowerCase();
      if (!choice) return ctx.reply({ embeds: [errorEmbed("Izaberi: crvena, crna, zelena, ili broj (0-36)")] });
      const spin = randomInt(0, 36);
      const reds = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
      const isRed = reds.includes(spin);
      const isBlack = spin !== 0 && !isRed;
      let gain = -bet;
      let won = false;
      if (choice === "crvena" && isRed) { gain = bet; won = true; }
      else if (choice === "crna" && isBlack) { gain = bet; won = true; }
      else if (choice === "zelena" && spin === 0) { gain = bet * 17; won = true; }
      else if (!isNaN(parseInt(choice)) && parseInt(choice) === spin) { gain = bet * 35; won = true; }
      db.setUser(ctx.user.id, { wallet: u.wallet + gain });
      const spinColor = spin === 0 ? "🟢" : isRed ? "🔴" : "⚫";
      ctx.reply({ embeds: [new EmbedBuilder().setColor(won ? Colors.success : Colors.error)
        .setTitle("🎡 Ruleta").setDescription(`Kuglica stala na: **${spinColor} ${spin}**\n\n${won ? `🎉 Pobijedio/la si **${formatNumber(Math.abs(gain))} 🪙**!` : `💔 Izgubio/la si **${formatNumber(bet)} 🪙**!`}`)] });
    }
  },
  {
    name: "scratch",
    description: "Grebačka lutrija",
    aliases: ["grebi", "loto"],
    category: "economy",
    usage: "scratch",
    cooldown: 60,
    async execute(ctx) {
      const price = 25;
      const u = db.getUser(ctx.user.id);
      if (u.wallet < price) return ctx.reply({ embeds: [errorEmbed(`Treba ${price} 🪙 za grebačku`)] });
      db.setUser(ctx.user.id, { wallet: u.wallet - price });
      const symbols = ["🍒", "⭐", "💎", "🎰", "💰"];
      const card = Array(9).fill(null).map(() => randomChoice(symbols));
      const counts: Record<string, number> = {};
      card.forEach(s => counts[s] = (counts[s] ?? 0) + 1);
      const maxSame = Math.max(...Object.values(counts));
      let prize = 0;
      if (maxSame >= 3) {
        const sym = Object.entries(counts).find(([,v]) => v >= 3)?.[0];
        prize = sym === "💎" ? 5000 : sym === "⭐" ? 1000 : sym === "💰" ? 500 : 100;
      } else if (maxSame === 2) { prize = 50; }
      db.setUser(ctx.user.id, { wallet: u.wallet - price + prize });
      const display = [card.slice(0,3).join(" "), card.slice(3,6).join(" "), card.slice(6,9).join(" ")].join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(prize > 0 ? Colors.success : Colors.error)
        .setTitle("🎫 Grebačka").setDescription(`\`\`\`\n${display}\n\`\`\`\n${prize > 0 ? `🎉 Dobitak: **${formatNumber(prize)} 🪙**!` : "💔 Nema dobitka ovaj put."}`)] });
    }
  },
  {
    name: "lottery",
    description: "Učestvuj u lotariji",
    aliases: ["lutrija"],
    category: "economy",
    cooldown: 5,
    async execute(ctx) {
      const price = 100;
      const u = db.getUser(ctx.user.id);
      if (u.wallet < price) return ctx.reply({ embeds: [errorEmbed(`Treba ${price} 🪙 za lutriju`)] });
      db.setUser(ctx.user.id, { wallet: u.wallet - price });
      const win = Math.random() < 0.05;
      if (win) {
        const prize = randomInt(5000, 50000);
        db.setUser(ctx.user.id, { wallet: u.wallet - price + prize });
        ctx.reply({ embeds: [successEmbed("🎰 Jackpot!", `Dobio/la si lutriju! Nagrada: **${formatNumber(prize)} 🪙**!`)] });
      } else {
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("🎟️ Lutrija").setDescription("Nisi sretan/na ovaj put. Pokušaj ponovo!")] });
      }
    }
  },
  {
    name: "coinbet",
    description: "Okladi se na izbačaj novčića",
    aliases: ["flipbet"],
    category: "economy",
    usage: "coinbet <ulog> <glava/pismo>",
    cooldown: 5,
    async execute(ctx) {
      const bet = parseInt(ctx.args[0] ?? "50");
      const choice = ctx.args[1]?.toLowerCase();
      if (isNaN(bet) || bet < 10) return ctx.reply({ embeds: [errorEmbed("Minimalni ulog 10 🪙")] });
      if (!["glava", "pismo"].includes(choice ?? "")) return ctx.reply({ embeds: [errorEmbed("Izaberi glava ili pismo")] });
      const u = db.getUser(ctx.user.id);
      if (bet > u.wallet) return ctx.reply({ embeds: [errorEmbed("Nemaš dovoljno novca")] });
      const result = Math.random() > 0.5 ? "glava" : "pismo";
      const won = choice === result;
      db.setUser(ctx.user.id, { wallet: u.wallet + (won ? bet : -bet) });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(won ? Colors.success : Colors.error)
        .setTitle("🪙 Opklada na novčić").setDescription(`Palo: **${result}**\nTi si izabrao/la: **${choice}**\n\n${won ? `🎉 Pobijedio/la si **${formatNumber(bet)} 🪙**!` : `💔 Izgubio/la si **${formatNumber(bet)} 🪙**!`}`)] });
    }
  },
  {
    name: "invest",
    description: "Investira novac (rizično)",
    aliases: ["investiraj"],
    category: "economy",
    usage: "invest <iznos>",
    cooldown: 60,
    async execute(ctx) {
      const amount = parseInt(ctx.args[0] ?? "0");
      if (isNaN(amount) || amount < 100) return ctx.reply({ embeds: [errorEmbed("Minimalna investicija 100 🪙")] });
      const u = db.getUser(ctx.user.id);
      if (amount > u.bank) return ctx.reply({ embeds: [errorEmbed("Investiraj iz banke")] });
      db.setUser(ctx.user.id, { bank: u.bank - amount });
      const outcome = Math.random();
      setTimeout(() => {
        const u2 = db.getUser(ctx.user.id);
        let result = 0, msg = "";
        if (outcome > 0.7) { result = Math.floor(amount * (1 + Math.random())); msg = `🚀 Investicija uspješna! Zaradio/la si **${formatNumber(result - amount)} 🪙** profita!`; }
        else if (outcome > 0.3) { result = Math.floor(amount * 0.9); msg = `📊 Mala promjena. Vratio/la si **${formatNumber(result)} 🪙**.`; }
        else { result = Math.floor(amount * 0.4); msg = `📉 Loša investicija. Ostalo ti **${formatNumber(result)} 🪙**.`; }
        db.setUser(ctx.user.id, { bank: u2.bank + result });
        ctx.send({ embeds: [new EmbedBuilder().setColor(result > amount ? Colors.success : Colors.error).setTitle("📈 Investicija rezultati").setDescription(msg)] });
      }, 30000);
      ctx.reply({ embeds: [infoEmbed("Investicija pokrenuta", `Investirao/la si **${formatNumber(amount)} 🪙**. Rezultati za 30 sekundi...`)] });
    }
  },
  {
    name: "gift",
    description: "Šalje predmet korisniku",
    aliases: ["poklon"],
    category: "economy",
    usage: "gift <@korisnik> <predmet>",
    cooldown: 60,
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target || target.user.bot) return ctx.reply({ embeds: [errorEmbed("Nevažeći korisnik")] });
      const itemName = ctx.args.slice(1).join(" ");
      const u = db.getUser(ctx.user.id);
      if (!u.inventory.includes(itemName)) return ctx.reply({ embeds: [errorEmbed("Nemaš taj predmet")] });
      const t = db.getUser(target.id);
      db.setUser(ctx.user.id, { inventory: u.inventory.filter(i => i !== itemName) });
      db.setUser(target.id, { inventory: [...t.inventory, itemName] });
      ctx.reply({ embeds: [successEmbed("Poklon", `Poslao/la si **${itemName}** korisniku **${target.user.tag}**!`)] });
    }
  },
  {
    name: "economyleaderboard",
    description: "Ljestvica po novcu",
    aliases: ["econlb", "moneyboard"],
    category: "economy",
    cooldown: 30,
    async execute(ctx) {
      const top = db.getRichLeaderboard();
      const list = top.map((e, i) => {
        const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `**${i + 1}.**`;
        return `${medal} <@${e.userId}> — ${formatNumber(e.data.wallet + e.data.bank)} 🪙`;
      }).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.economy).setTitle("💰 Top 10 Najbogatijih").setDescription(list || "Nema podataka")] });
    }
  },
  {
    name: "prestige",
    description: "Resetuje level i dobija prestige nagradu",
    aliases: ["prestiz"],
    category: "economy",
    cooldown: 5,
    async execute(ctx) {
      const u = db.getUser(ctx.user.id);
      if (u.level < 50) return ctx.reply({ embeds: [errorEmbed("Treba level 50 za prestige")] });
      const bonus = 10000;
      db.setUser(ctx.user.id, { level: 0, xp: 0, wallet: u.wallet + bonus });
      ctx.reply({ embeds: [successEmbed("🌟 Prestige!", `Dostigao/la si PRESTIGE! Resetovani su level i XP, a dobio/la si **${formatNumber(bonus)} 🪙** bonusa!`)] });
    }
  },
  {
    name: "addmoney",
    description: "Admin: Dodaje novac korisniku",
    aliases: ["addcoins"],
    category: "economy",
    usage: "addmoney <@korisnik> <iznos>",
    ownerOnly: true,
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const amount = parseInt(ctx.args[1] ?? "0");
      if (!target || isNaN(amount)) return ctx.reply({ embeds: [errorEmbed("Greška u parametrima")] });
      const u = db.getUser(target.id);
      db.setUser(target.id, { wallet: u.wallet + amount });
      ctx.reply({ embeds: [successEmbed("Novac dodan", `Dodan **${formatNumber(amount)} 🪙** korisniku **${target.user.tag}**.`)] });
    }
  },
  {
    name: "removemoney",
    description: "Admin: Uklanja novac korisniku",
    aliases: ["removecoins"],
    category: "economy",
    usage: "removemoney <@korisnik> <iznos>",
    ownerOnly: true,
    guildOnly: true,
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const amount = parseInt(ctx.args[1] ?? "0");
      if (!target || isNaN(amount)) return ctx.reply({ embeds: [errorEmbed("Greška u parametrima")] });
      const u = db.getUser(target.id);
      db.setUser(target.id, { wallet: Math.max(0, u.wallet - amount) });
      ctx.reply({ embeds: [successEmbed("Novac uklonjen", `Uklonjen **${formatNumber(amount)} 🪙** od **${target.user.tag}**.`)] });
    }
  },
  {
    name: "setmoney",
    description: "Admin: Postavlja novac korisniku",
    ownerOnly: true,
    guildOnly: true,
    category: "economy",
    usage: "setmoney <@korisnik> <iznos>",
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      const amount = parseInt(ctx.args[1] ?? "0");
      if (!target || isNaN(amount)) return ctx.reply({ embeds: [errorEmbed("Greška")] });
      db.setUser(target.id, { wallet: amount });
      ctx.reply({ embeds: [successEmbed("Novac postavljen", `**${target.user.tag}**: ${formatNumber(amount)} 🪙`)] });
    }
  },
  {
    name: "reseteconomy",
    description: "Admin: Resetuje ekonomiju korisnika",
    ownerOnly: true,
    guildOnly: true,
    category: "economy",
    async execute(ctx) {
      const target = await getMember(ctx.guild!, ctx.args[0] ?? "");
      if (!target) return ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] });
      db.setUser(target.id, { wallet: 0, bank: 500, inventory: [] });
      ctx.reply({ embeds: [successEmbed("Ekonomija resetovana", `**${target.user.tag}**`)] });
    }
  },
];

export default commands;
