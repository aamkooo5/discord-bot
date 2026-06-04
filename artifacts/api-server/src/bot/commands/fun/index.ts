import { EmbedBuilder } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, infoEmbed, Colors, randomColor } from "../../utils/embed.js";
import { randomChoice, randomInt, fetchJson, capitalize, shuffle } from "../../utils/helpers.js";

const EIGHTBALL_RESPONSES = [
  "Definitivno da! 🎱", "Sve znakovi pokazuju da. ✅", "Bez sumnje. 💯", "Da. 👍",
  "Izgleda da da. 🟢", "Vjerovatno. 🤔", "Koncentracija mi je zamagljena. ❓",
  "Pokušaj ponovo. 🔄", "Bolje ne pitati sada. ⏳", "Teško reći. 🤷",
  "Ne. 👎", "Moje glasanje je NE. ❌", "Izglezuje da ne. 🔴", "Sumnjam u to. 😒",
  "Definitivno ne. 🚫"
];

const JOKES = [
  "Zašto naučnici ne vjeruju atomima? Jer oni prave sve! 😄",
  "Kako nazisvaju svemirsku tortu? Zvjezdana! 🎂",
  "Zašto je škola zabavna? Jer se uči! Ha ha... ne. 📚",
  "Imam vic o papiru. Nevjerovatan je. 📄",
  "Zašto je kompjuter hladan? Jer ima ventilator! 💨",
  "Šta kaže nula osmici? Lijepo nakit imaš! ⭕",
  "Zašto pizze ne mogu igrati fudbal? Jer su uvijek zaokružene! 🍕",
  "Šta radi programer kad mu je hladno? Zatvori Windows! 💻",
  "Zašto je matematika tužna? Jer ima previše problema. ➕",
  "Zašto pingvini ne lete? Jer su preskupe karte! 🐧",
];

const DAD_JOKES = [
  "Porudžbina mi je bila gotova za 5 minuta. Čekam već 10. Dad: Donesi mi kišobran, vani će padati kiša.",
  "Tata, imam glad. Zdravo Glad, ja sam Tata!",
  "Zašto tata nikad ne izgubi na kartama? Jer uvijek ima skriveni adut — mene!",
  "Tata, možeš li mi napraviti sendvič? Magic! Sad si sendvič!",
  "Tata, kaže mi tvoj pješak da si lud. Pas? Jesi siguran? Ne znam, čini mi se..",
];

const ROASTS = [
  "Pogledaš u ogledalo, ogledalo se sažali i pokaže bolju verziju.",
  "Tvoj IQ je kao temperatura u frižideru, i to na minimumu.",
  "Kad bi me tvoJ mozak bio GPS, zaglavio bih na parkingu.",
  "Znam da kažeš da si pun ideja, ali ja vidim samo prazni prostor.",
  "Čak ni spellcheck ne može ti pomoći u životu.",
];

const COMPLIMENTS = [
  "Ti si kao sunce — svjetliš svačiji dan! ☀️",
  "Tvoja dobrota inspirira ljude oko tebe. 💙",
  "Si nevjerovatan/na i ne zaboravi to nikad! ⭐",
  "Tvoja kreativnost nema granica! 🎨",
  "Svako je sretan što te poznaje! 🤗",
];

const PICKUPS = [
  "Da li si WiFi? Jer ja osjećam konekciju između nas. 📶",
  "Da li si Google Maps? Jer sam izgubljen u tvojim očima. 🗺️",
  "Da li si magnet? Jer me privlačiš. 🧲",
  "Jesi li umoran/na? Jer trčiš kroz moje misli cijeli dan. 💭",
  "Da li radiš u pekari? Jer si bun koji ima punjena leđa (hun). 🍞",
];

const FORTUNES = [
  "Danas ćeš sresti nekoga ko će promijeniti tvoj pogled na svijet.",
  "Veliki uspjeh te čeka, ali strpljenje je ključ.",
  "Tvoj naporan rad će biti nagrađen uskoro.",
  "Pazi na prijatelje koji se smješe ali rade iza leđa.",
  "Novi početak se bliži — prihvati ga hrabro.",
  "Sreća te prati danas, iskoristi je mudro.",
];

const HOROSCOPES: Record<string, string> = {
  ovan: "Mars ti daje energiju danas. Idealno za akciju! ♈",
  bik: "Venera ti donosi ljubav i finansijsku stabilnost. ♉",
  blizanci: "Komunikacija je tvoja snaga danas. ♊",
  rak: "Porodica i dom su prioritet. Emocije su jake. ♋",
  lav: "Sunce te osijeva! Sjaj i isticaj se. ♌",
  djevica: "Detalji su tvoj saveznik. Budi pedantan/na. ♍",
  vaga: "Ravnoteža u odnosima je ključna danas. ♎",
  škorpija: "Intuicija je jaka. Slušaj unutrašnji glas. ♏",
  strijelac: "Avantura zove! Ne propuštaj prilike. ♐",
  jarac: "Strpljenje i disciplina vode do uspjeha. ♑",
  vodolija: "Inovacija i originalnost su tvoje prednosti. ♒",
  ribe: "Snovi su jasni — analiziraj ih pažljivo. ♓",
};

const TRIVIA_QUESTIONS = [
  { q: "Koji je glavni grad Francuske?", a: "pariz", options: ["London", "Pariz", "Berlin", "Rim"] },
  { q: "Koliko planeta ima Sunčev sistem?", a: "8", options: ["7", "8", "9", "10"] },
  { q: "Koja je najbrža kopnena životinja?", a: "gepard", options: ["Lav", "Gepard", "Antilopа", "Konj"] },
  { q: "Ko je napisao Romeo i Julija?", a: "šekspir", options: ["Šekspir", "Dikens", "Tolstoj", "Bodler"] },
  { q: "Koliko igrača ima fudbalska ekipa?", a: "11", options: ["9", "10", "11", "12"] },
];

const WORD_SCRAMBLES = [
  { word: "discord", hint: "Chat platforma" },
  { word: "programiranje", hint: "Pisanje koda" },
  { word: "kompjuter", hint: "Elektronski uređaj" },
  { word: "muzika", hint: "Zvuk i harmonija" },
  { word: "internet", hint: "Globalna mreža" },
];

const ongoingGames = new Map<string, { type: string; data: unknown }>();

const commands: BotCommand[] = [
  {
    name: "8ball",
    description: "Čarobna kugla odgovara na tvoje pitanje",
    aliases: ["eightball", "magic8"],
    category: "fun",
    usage: "8ball <pitanje>",
    examples: ["8ball Da li će sutra biti lijepo?"],
    cooldown: 3,
    async execute(ctx) {
      if (!ctx.args.length) return ctx.reply({ embeds: [errorEmbed("Postavi pitanje!")] });
      const q = ctx.args.join(" ");
      const ans = randomChoice(EIGHTBALL_RESPONSES);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x36393F).setTitle("🎱 Čarobna Kugla")
        .addFields({ name: "❓ Pitanje", value: q }, { name: "🎱 Odgovor", value: ans })] });
    }
  },
  {
    name: "coinflip",
    description: "Baca novčić",
    aliases: ["flip", "coin"],
    category: "fun",
    cooldown: 2,
    async execute(ctx) {
      const result = Math.random() > 0.5 ? "🪙 Glava!" : "🪙 Pismo!";
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("Bacanje novčića").setDescription(result)] });
    }
  },
  {
    name: "dice",
    description: "Baca kockicu",
    aliases: ["roll", "kockica"],
    category: "fun",
    usage: "dice [strane]",
    cooldown: 2,
    async execute(ctx) {
      const sides = Math.max(2, Math.min(parseInt(ctx.args[0] ?? "6") || 6, 1000));
      const result = randomInt(1, sides);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle(`🎲 Kockica (D${sides})`).setDescription(`Palo je: **${result}**`)] });
    }
  },
  {
    name: "rps",
    description: "Kamen, papir, makaze",
    aliases: ["kpm"],
    category: "fun",
    usage: "rps <kamen/papir/makaze>",
    cooldown: 3,
    async execute(ctx) {
      const choices = ["kamen", "papir", "makaze"];
      const emojis: Record<string, string> = { kamen: "🪨", papir: "📄", makaze: "✂️" };
      const userChoice = ctx.args[0]?.toLowerCase();
      if (!choices.includes(userChoice ?? "")) return ctx.reply({ embeds: [errorEmbed("Izaberi: kamen, papir ili makaze")] });
      const botChoice = randomChoice(choices);
      let result = "Nerješeno! 🤝";
      if ((userChoice === "kamen" && botChoice === "makaze") || (userChoice === "papir" && botChoice === "kamen") || (userChoice === "makaze" && botChoice === "papir")) result = "Pobijedio/la si! 🏆";
      else if (userChoice !== botChoice) result = "Izgubio/la si! 😔";
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("Kamen, Papir, Makaze")
        .addFields({ name: "Ti", value: `${emojis[userChoice!]} ${userChoice}`, inline: true }, { name: "Bot", value: `${emojis[botChoice]!} ${botChoice}`, inline: true }, { name: "Rezultat", value: result })] });
    }
  },
  {
    name: "wyr",
    description: "Da li bi radije...",
    aliases: ["wouldyourather", "wolisbi"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const questions = [
        ["Letio/la ili bio/bila nevidljiv/a?", "Imao/la super snagu ili super brzinu?"],
        ["Živio/la 100 godina u prošlosti ili 100 u budućnosti?", "Bio/la najinteligentnija ili najsretnija osoba?"],
        ["Uvijek bio/la gladan/na ili uvijek žedan/na?", "Nikad ne koristio/la internet ili nikad ne gledao/la TV?"],
      ];
      const pair = randomChoice(questions);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🤔 Da li bi radije...")
        .addFields({ name: "🅰️ Opcija A", value: pair[0]!, inline: false }, { name: "🅱️ Opcija B", value: pair[1]!, inline: false })
        .setFooter({ text: "Odgovori u chat-u!" })] });
    }
  },
  {
    name: "neverhaveiever",
    description: "Nikad nisam...",
    aliases: ["nevereveri", "nikadnisam"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const statements = [
        "Nikad nisam pao/pala s bicikla u javnosti.",
        "Nikad nisam slučajno poslao/la poruku pogrešnoj osobi.",
        "Nikad nisam bio/la u inostranstvu.",
        "Nikad nisam probao/la hranu s poda.",
        "Nikad nisam slagao/la o svojoj dobi.",
      ];
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🤞 Nikad Nisam...").setDescription(randomChoice(statements))] });
    }
  },
  {
    name: "truth",
    description: "Istina ili laž — dobija pitanje za istinu",
    aliases: ["istina"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const truths = [
        "Šta je tvoja najveća tajna?", "Ko ti se sviđa?", "Koji je tvoj najveći strah?",
        "Šta je najgluplja stvar koju si uradio/la?", "Kad si zadnji/a put plakao/la?",
        "Koje je tvoje najveće žaljenje?", "Šta misliš o osobi na tvojoj desnoj strani?",
      ];
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x00BFFF).setTitle("😇 Istina").setDescription(randomChoice(truths))] });
    }
  },
  {
    name: "dare",
    description: "Istina ili laž — dobija zadatak",
    aliases: ["zadatak"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const dares = [
        "Napiši pjesmu o osobi do tebe u 30 sekundi.",
        "Imitiraj životinju dok ostali ne pogode koju.",
        "Reci kompliment svakom članu grupe.",
        "Pjevaj prvu strofu omiljene pjesme.",
        "Reci 10 zemalja bez stanke.",
        "Uradi 10 sklekova odmah.",
      ];
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFF4500).setTitle("😈 Zadatak").setDescription(randomChoice(dares))] });
    }
  },
  {
    name: "joke",
    description: "Slučajan vic",
    aliases: ["vic", "smijeh"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://official-joke-api.appspot.com/random_joke") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("😄 Vic").setDescription(`${data.setup}\n\n||${data.punchline}||`)] });
      } catch {
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("😄 Vic").setDescription(randomChoice(JOKES))] });
      }
    }
  },
  {
    name: "dadjoke",
    description: "Tatinski vic",
    aliases: ["taticvic"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://icanhazdadjoke.com/") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFFA500).setTitle("👨 Tatinski Vic").setDescription(data.joke)] });
      } catch {
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFFA500).setTitle("👨 Tatinski Vic").setDescription(randomChoice(DAD_JOKES))] });
      }
    }
  },
  {
    name: "roast",
    description: "Ispeče korisnika",
    aliases: ["soza", "ispeci"],
    category: "fun",
    usage: "roast [@korisnik]",
    cooldown: 10,
    async execute(ctx) {
      const target = ctx.args[0] ? `<@${ctx.args[0].replace(/[<@!>]/g, "")}>` : ctx.user.toString();
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFF4500).setTitle("🔥 Roast!").setDescription(`${target}: ${randomChoice(ROASTS)}`)] });
    }
  },
  {
    name: "compliment",
    description: "Daje kompliment korisniku",
    aliases: ["pohvali"],
    category: "fun",
    usage: "compliment [@korisnik]",
    cooldown: 5,
    async execute(ctx) {
      const target = ctx.args[0] ? `<@${ctx.args[0].replace(/[<@!>]/g, "")}>` : ctx.user.toString();
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("💝 Kompliment").setDescription(`${target}: ${randomChoice(COMPLIMENTS)}`)] });
    }
  },
  {
    name: "pickup",
    description: "Slučajna uvodna rečenica",
    aliases: ["flirt"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("💘 Uvodna Rečenica").setDescription(randomChoice(PICKUPS))] });
    }
  },
  {
    name: "fortune",
    description: "Predviđanje sudbine",
    aliases: ["sudbina"],
    category: "fun",
    cooldown: 10,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x9B59B6).setTitle("🔮 Predviđanje").setDescription(randomChoice(FORTUNES))] });
    }
  },
  {
    name: "horoscope",
    description: "Dnevni horoskop",
    aliases: ["horoskop"],
    category: "fun",
    usage: "horoscope <znak>",
    cooldown: 60,
    async execute(ctx) {
      const sign = ctx.args[0]?.toLowerCase();
      if (!sign || !(sign in HOROSCOPES)) {
        return ctx.reply({ embeds: [infoEmbed("Dostupni znaci", Object.keys(HOROSCOPES).join(", "))] });
      }
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x9B59B6).setTitle(`♊ Horoskop — ${capitalize(sign)}`).setDescription(HOROSCOPES[sign]!)] });
    }
  },
  {
    name: "reverse",
    description: "Obrće tekst",
    aliases: ["obrnuto"],
    category: "fun",
    usage: "reverse <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi tekst")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🔃 Obrnuto").setDescription(text.split("").reverse().join(""))] });
    }
  },
  {
    name: "mock",
    description: "SpOnZoR mOkInG tEkSt",
    aliases: ["spongebob"],
    category: "fun",
    usage: "mock <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi tekst")] });
      const mocked = text.split("").map((c, i) => i % 2 === 0 ? c.toLowerCase() : c.toUpperCase()).join("");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🧽 SpOnZoR mOkInG").setDescription(mocked)] });
    }
  },
  {
    name: "owoify",
    description: "Pwevodi tekst na owo jezik",
    aliases: ["owo"],
    category: "fun",
    usage: "owoify <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ")
        .replace(/r/g, "w").replace(/R/g, "W").replace(/l/g, "w").replace(/L/g, "W")
        .replace(/no/g, "nu").replace(/No/g, "Nu")
        .replace(/!/g, " owo!");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("OwO Tekst").setDescription(text || "navedi tekst owo!")] });
    }
  },
  {
    name: "uwu",
    description: "UwU tekst",
    category: "fun",
    usage: "uwu <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ").replace(/r/g, "w").replace(/l/g, "w").replace(/th/g, "d") + " UwU";
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("UwU").setDescription(text || "navedi tekst UwU")] });
    }
  },
  {
    name: "aesthetic",
    description: "Pretvara tekst u estetski",
    category: "fun",
    usage: "aesthetic <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ").split("").map(c => c === " " ? "　" : String.fromCharCode(c.charCodeAt(0) + 65248)).join("");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("Ａｅｓｔｈｅｔｉｃ").setDescription(text || "navedi tekst")] });
    }
  },
  {
    name: "vaporwave",
    description: "Ｖａｐｏｒｗａｖｅ tekst",
    category: "fun",
    usage: "vaporwave <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ").split("").map(c => c === " " ? "　" : c.charCodeAt(0) > 32 && c.charCodeAt(0) < 127 ? String.fromCharCode(c.charCodeAt(0) + 65248) : c).join("");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFF6FCF).setTitle("Ｖ Ａ Ｐ Ｏ Ｒ Ｗ Ａ Ｖ Ｅ").setDescription(text || "navedi tekst")] });
    }
  },
  {
    name: "leet",
    description: "1337 sp34k tekst",
    category: "fun",
    usage: "leet <tekst>",
    async execute(ctx) {
      const map: Record<string, string> = { a: "4", e: "3", i: "1", o: "0", s: "5", t: "7", l: "1", g: "9" };
      const text = ctx.args.join(" ").toLowerCase().split("").map(c => map[c] ?? c).join("");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("1337 5P34K").setDescription(text || "navedi tekst")] });
    }
  },
  {
    name: "pirate",
    description: "Ahoy! Pretvara tekst u piratski",
    category: "fun",
    usage: "pirate <tekst>",
    async execute(ctx) {
      const words = { "you": "ye", "my": "me", "the": "th'", "is": "be", "are": "be", "hello": "ahoy", "friend": "matey" };
      let text = ctx.args.join(" ").toLowerCase();
      for (const [k, v] of Object.entries(words)) text = text.replace(new RegExp(`\\b${k}\\b`, "g"), v);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x8B4513).setTitle("🏴‍☠️ Piratski Govor").setDescription(text + " Arr!") ] });
    }
  },
  {
    name: "clap",
    description: "Dodaje pljesak između riječi",
    category: "fun",
    usage: "clap <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" 👏 ");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("👏 Pljesak").setDescription(text || "👏 navedi 👏 tekst 👏")] });
    }
  },
  {
    name: "emojify",
    description: "Pretvara tekst u emoji slova",
    category: "fun",
    usage: "emojify <tekst>",
    async execute(ctx) {
      const map: Record<string, string> = { a: "🇦", b: "🇧", c: "🇨", d: "🇩", e: "🇪", f: "🇫", g: "🇬", h: "🇭", i: "🇮", j: "🇯", k: "🇰", l: "🇱", m: "🇲", n: "🇳", o: "🇴", p: "🇵", q: "🇶", r: "🇷", s: "🇸", t: "🇹", u: "🇺", v: "🇻", w: "🇼", x: "🇽", y: "🇾", z: "🇿", " ": "  " };
      const text = ctx.args.join(" ").toLowerCase().split("").map(c => map[c] ?? c).join(" ");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("Emoji Tekst").setDescription(text.slice(0, 1024) || "navedi tekst")] });
    }
  },
  {
    name: "say",
    description: "Bot ponavlja poruku",
    aliases: ["echo", "repeat"],
    category: "fun",
    usage: "say <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi tekst")] });
      if (ctx.message) ctx.message.delete().catch(() => {});
      ctx.send(text);
    }
  },
  {
    name: "embed",
    description: "Šalje poruku u embed-u",
    category: "fun",
    usage: "embed <naslov> | <opis>",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      const [title, ...descParts] = text.split("|");
      const description = descParts.join("|").trim();
      ctx.reply({ embeds: [new EmbedBuilder().setColor(randomColor()).setTitle(title?.trim() || "Embed").setDescription(description || null)] });
    }
  },
  {
    name: "poll",
    description: "Kreira brzu anketu",
    aliases: ["anketa"],
    category: "fun",
    usage: "poll <pitanje>",
    async execute(ctx) {
      const question = ctx.args.join(" ");
      if (!question) return ctx.reply({ embeds: [errorEmbed("Navedi pitanje")] });
      const msg = await ctx.send({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle("📊 Glasanje").setDescription(question).setFooter({ text: "Glasaj thumbs up/down" })] });
      if (msg && "react" in msg) {
        await (msg as any).react("👍");
        await (msg as any).react("👎");
      }
    }
  },
  {
    name: "quickpoll",
    description: "Brza anketa sa više opcija",
    category: "fun",
    usage: "quickpoll <pitanje> | <opcija1> | <opcija2> ...",
    async execute(ctx) {
      const text = ctx.args.join(" ");
      const [question, ...options] = text.split("|").map(s => s.trim());
      if (!question || options.length < 2) return ctx.reply({ embeds: [errorEmbed("Format: `quickpoll pitanje | opcija1 | opcija2`")] });
      const emojis = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];
      const desc = options.slice(0, 10).map((opt, i) => `${emojis[i]} ${opt}`).join("\n");
      const msg = await ctx.send({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle(`📊 ${question}`).setDescription(desc)] });
      if (msg && "react" in msg) {
        for (let i = 0; i < Math.min(options.length, 10); i++) {
          await (msg as any).react(emojis[i]!).catch(() => {});
        }
      }
    }
  },
  {
    name: "ship",
    description: "Mjeri ljubavnu kompatibilnost",
    aliases: ["ljubav", "lovemeter"],
    category: "fun",
    usage: "ship <osoba1> <osoba2>",
    cooldown: 5,
    async execute(ctx) {
      const [p1, p2] = [ctx.args[0] ?? "Ti", ctx.args[1] ?? "Sudbina"];
      const percent = randomInt(0, 100);
      let emoji = "💔";
      if (percent > 75) emoji = "💖";
      else if (percent > 50) emoji = "❤️";
      else if (percent > 25) emoji = "💛";
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle(`💘 Ship-ovanje`)
        .setDescription(`**${p1}** ❤️ **${p2}**\n\n${emoji} Kompatibilnost: **${percent}%**`)] });
    }
  },
  {
    name: "ratename",
    description: "Ocjenjuje ime",
    category: "fun",
    usage: "ratename <ime>",
    async execute(ctx) {
      const name = ctx.args.join(" ") || ctx.user.displayName;
      const score = (name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 11);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("Ocjenjivanje Imena").setDescription(`**${name}**: ${"⭐".repeat(score)}${"☆".repeat(10 - score)} (${score}/10)`)] });
    }
  },
  {
    name: "rateiq",
    description: "Mjeri IQ",
    aliases: ["iq"],
    category: "fun",
    usage: "rateiq [@korisnik]",
    async execute(ctx) {
      const target = ctx.args[0] ? `<@${ctx.args[0].replace(/[<@!>]/g, "")}>` : ctx.user.toString();
      const iq = randomInt(50, 200);
      let comment = "";
      if (iq > 160) comment = "🧠 Genijalac!";
      else if (iq > 120) comment = "💡 Iznad prosjeka";
      else if (iq > 90) comment = "📊 Prosjek";
      else comment = "🥴 Ispod prosjeka";
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🧠 IQ Test").setDescription(`${target} ima IQ: **${iq}** — ${comment}`)] });
    }
  },
  {
    name: "ratelove",
    description: "Mjeri koliko si ljubavan/na",
    aliases: ["loverate"],
    category: "fun",
    usage: "ratelove [@korisnik]",
    async execute(ctx) {
      const target = ctx.args[0] ? `<@${ctx.args[0].replace(/[<@!>]/g, "")}>` : ctx.user.toString();
      const score = randomInt(0, 100);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("💕 Love Rate").setDescription(`${target} je **${score}%** ljubavan/na! ${"❤️".repeat(Math.floor(score / 20))}`)] });
    }
  },
  {
    name: "zodiac",
    description: "Saznaj zodijak znak za datum",
    aliases: ["zodijak"],
    category: "fun",
    usage: "zodiac <dan> <mesec>",
    async execute(ctx) {
      const day = parseInt(ctx.args[0] ?? "1");
      const month = parseInt(ctx.args[1] ?? "1");
      const signs: [number, number, string][] = [
        [21, 1, "Vodolija ♒"], [19, 2, "Vodolija ♒"], [20, 3, "Ribe ♓"], [20, 4, "Ovan ♈"],
        [20, 5, "Bik ♉"], [21, 6, "Blizanci ♊"], [22, 7, "Rak ♋"], [22, 8, "Lav ♌"],
        [22, 9, "Djevica ♍"], [22, 10, "Vaga ♎"], [21, 11, "Škorpija ♏"], [21, 12, "Strijelac ♐"],
        [31, 12, "Jarac ♑"],
      ];
      const sign = signs.find(s => month < s[1] || (month === s[1] && day <= s[0])) ?? signs[signs.length - 1]!;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x9B59B6).setTitle("Zodijak Znak").setDescription(`Tvoj znak je: **${sign[2]}**`)] });
    }
  },
  {
    name: "tarot",
    description: "Slučajna tarot karta",
    category: "fun",
    cooldown: 30,
    async execute(ctx) {
      const cards = [
        "🌟 Luđak — Novi početak, avantura", "☀️ Sunce — Sreća i uspjeh",
        "🌙 Mjesec — Tajne i intuicija", "⭐ Zvijezda — Nada i inspiracija",
        "❤️ Ljubavnici — Ljubav i odabir", "💀 Smrt — Transformacija i promjena",
        "⚖️ Pravda — Ravnoteža i istina", "🎺 Pravorijek — Buđenje i obnova",
        "🏰 Kula — Iznenadna promjena", "🌍 Svijet — Kompletnost i postignuće",
      ];
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x4B0082).setTitle("🃏 Tarot Karta").setDescription(randomChoice(cards))] });
    }
  },
  {
    name: "affirmation",
    description: "Dnevna afirmacija",
    aliases: ["afirmacija"],
    category: "fun",
    cooldown: 30,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://www.affirmations.dev/") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("✨ Afirmacija").setDescription(data.affirmation)] });
      } catch {
        const affirmations = [
          "Ti si sposoban/na i vrijedan/na svega najboljeg!",
          "Svaki dan je nova šansa za rast.",
          "Tvoja dobrota čini svijet boljim mjestom.",
        ];
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("✨ Afirmacija").setDescription(randomChoice(affirmations))] });
      }
    }
  },
  {
    name: "riddle",
    description: "Postavi zagonetku",
    aliases: ["zagonetka"],
    category: "fun",
    cooldown: 10,
    async execute(ctx) {
      const riddles = [
        { q: "Imam oči ali ne vidim, imam uši ali ne čujem. Ko sam ja?", a: "||Slika||" },
        { q: "Što brže trčim, to kraće budem. Ko sam ja?", a: "||Vrijeme||" },
        { q: "Imam ruke ali ne mogu hvatati. Ko sam ja?", a: "||Sat||" },
        { q: "Svako me ima, ali niko to ne može dijeliti. Ko sam ja?", a: "||Ime||" },
        { q: "Čim me probiješ, više nisam od koristi. Ko sam ja?", a: "||Šutnja||" },
      ];
      const r = randomChoice(riddles);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x9B59B6).setTitle("🧩 Zagonetka").setDescription(`${r.q}\n\n${r.a}`)] });
    }
  },
  {
    name: "fact",
    description: "Slučajna činjenica",
    aliases: ["cinjenica"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://uselessfacts.jsph.pl/random.json?language=en") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔍 Zanimljiva Činjenica").setDescription(data.text)] });
      } catch {
        const facts = [
          "Oktopusi imaju tri srca.", "Med nikad ne pored.",
          "Banane su tehnički bobice.", "Leptiri okuse nogama.",
        ];
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔍 Zanimljiva Činjenica").setDescription(randomChoice(facts))] });
      }
    }
  },
  {
    name: "catfact",
    description: "Činjenica o mačkama",
    aliases: ["mackacinjenica"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://catfact.ninja/fact") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐱 Mačja Činjenica").setDescription(data.fact)] });
      } catch {
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐱 Mačja Činjenica").setDescription("Mačke provode 70% života spavajući!")] });
      }
    }
  },
  {
    name: "dogfact",
    description: "Činjenica o psima",
    aliases: ["pascinjenica"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://dogapi.dog/api/v2/facts") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐶 Pasja Činjenica").setDescription(data.data[0].attributes.body)] });
      } catch {
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐶 Pasja Činjenica").setDescription("Psi mogu prepoznati emocije na licima!")] });
      }
    }
  },
  {
    name: "numberfact",
    description: "Zanimljiva činjenica o broju",
    aliases: ["brojcinjenica"],
    category: "fun",
    usage: "numberfact [broj]",
    cooldown: 5,
    async execute(ctx) {
      const num = ctx.args[0] ?? "random";
      try {
        const data = await fetchJson(`http://numbersapi.com/${num}/trivia?json`) as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`🔢 Činjenica o broju ${num === "random" ? data.number : num}`).setDescription(data.text)] });
      } catch {
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔢 Numerička Činjenica").setDescription("42 je odgovor na sve.")] });
      }
    }
  },
  {
    name: "quote",
    description: "Slučajni citat",
    aliases: ["citat", "inspire"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://zenquotes.io/api/random") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0x9B59B6).setTitle("💭 Citat").setDescription(`*"${data[0].q}"*\n\n— **${data[0].a}**`)] });
      } catch {
        const quotes = [
          { q: "Uspjeh nije konačan, neuspjeh nije koban — hrabrost da nastaviš je ono što broji.", a: "Winston Churchill" },
          { q: "Jedini limit naša je imaginacija.", a: "Walt Disney" },
        ];
        const q = randomChoice(quotes);
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0x9B59B6).setTitle("💭 Citat").setDescription(`*"${q.q}"*\n\n— **${q.a}**`)] });
      }
    }
  },
  {
    name: "urban",
    description: "Traži definiciju na Urban Dictionary",
    aliases: ["ud"],
    category: "fun",
    usage: "urban <termin>",
    cooldown: 5,
    async execute(ctx) {
      const term = ctx.args.join(" ");
      if (!term) return ctx.reply({ embeds: [errorEmbed("Navedi termin")] });
      try {
        const data = await fetchJson(`https://api.urbandictionary.com/v0/define?term=${encodeURIComponent(term)}`) as any;
        const def = data.list[0];
        if (!def) return ctx.reply({ embeds: [errorEmbed("Termin nije pronađen")] });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle(`📖 ${def.word}`)
          .setDescription(def.definition.slice(0, 1000))
          .addFields({ name: "Primjer", value: def.example?.slice(0, 500) || "Nema primjera" })
          .setURL(def.permalink)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška pri pretrazi")] }); }
    }
  },
  {
    name: "anagram",
    description: "Igra anagrama — pogodi promiješanu riječ",
    category: "fun",
    cooldown: 10,
    async execute(ctx) {
      const { word, hint } = randomChoice(WORD_SCRAMBLES);
      const scrambled = shuffle(word.split("")).join("");
      ongoingGames.set(ctx.channel!.id, { type: "anagram", data: { answer: word, startedBy: ctx.user.id } });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🔤 Anagram").setDescription(`Promiješana riječ: **${scrambled}**\n💡 Hint: ${hint}\n\n_Odgovori u chat-u!_`).setFooter({ text: "Imaš 30 sekundi" })] });
      setTimeout(() => {
        if (ongoingGames.get(ctx.channel!.id)?.type === "anagram") {
          ongoingGames.delete(ctx.channel!.id);
          ctx.send({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("⏰ Vrijeme isteklo").setDescription(`Odgovor je bio: **${word}**`)] });
        }
      }, 30000);
    }
  },
  {
    name: "scramble",
    description: "Pogodi promiješanu riječ",
    aliases: ["wordscramble"],
    category: "fun",
    cooldown: 10,
    async execute(ctx) {
      const { word, hint } = randomChoice(WORD_SCRAMBLES);
      const scrambled = shuffle(word.split("")).join("");
      ongoingGames.set(ctx.channel!.id, { type: "scramble", data: { answer: word } });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🔀 Promiješaj Slova").setDescription(`Slova: **${scrambled.split("").join(" ")}**\n💡 Hint: ${hint}`)] });
    }
  },
  {
    name: "random",
    description: "Slučajan broj između dva broja",
    aliases: ["randbroj"],
    category: "fun",
    usage: "random <min> <max>",
    async execute(ctx) {
      const min = parseInt(ctx.args[0] ?? "1");
      const max = parseInt(ctx.args[1] ?? "100");
      if (isNaN(min) || isNaN(max)) return ctx.reply({ embeds: [errorEmbed("Navedi dva broja")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🎲 Slučajan Broj").setDescription(`Između **${min}** i **${max}**: **${randomInt(min, max)}**`)] });
    }
  },
  {
    name: "randomcolor",
    description: "Generiše slučajnu boju",
    aliases: ["color", "boja"],
    category: "fun",
    async execute(ctx) {
      const hex = `#${Math.floor(Math.random() * 0xFFFFFF).toString(16).padStart(6, "0").toUpperCase()}`;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(hex as any).setTitle("🎨 Slučajna Boja").setDescription(`HEX: \`${hex}\``)] });
    }
  },
  {
    name: "meme",
    description: "Slučajni meme",
    aliases: ["mem"],
    category: "fun",
    cooldown: 10,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://meme-api.com/gimme") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle(data.title).setImage(data.url).setURL(data.postLink).setFooter({ text: `r/${data.subreddit} | 👍 ${data.ups}` })] });
      } catch { ctx.reply({ embeds: [errorEmbed("Nije moguće učitati meme")] }); }
    }
  },
  {
    name: "cat",
    description: "Slučajna slika mačke",
    aliases: ["macka"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://api.thecatapi.com/v1/images/search") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐱 Mačka!").setImage(data[0].url)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Mačka se sakrila")] }); }
    }
  },
  {
    name: "dog",
    description: "Slučajna slika psa",
    aliases: ["pas"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://dog.ceo/api/breeds/image/random") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐶 Pas!").setImage(data.message)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Pas je odšetao")] }); }
    }
  },
  {
    name: "fox",
    description: "Slučajna slika lisice",
    aliases: ["lisica"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://randomfox.ca/floof/") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🦊 Lisica!").setImage(data.image)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Lisica je utekla")] }); }
    }
  },
  {
    name: "panda",
    description: "Slučajna slika pande",
    aliases: ["panda"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐼 Panda!").setImage("https://i.imgur.com/oRkFMYG.jpg")] });
    }
  },
  {
    name: "bird",
    description: "Slučajna slika ptice",
    aliases: ["ptica"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://shibe.online/api/birds") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐦 Ptica!").setImage(data[0])] });
      } catch { ctx.reply({ embeds: [errorEmbed("Ptica je odletjela")] }); }
    }
  },
  {
    name: "duck",
    description: "Slučajna slika patke",
    aliases: ["patka"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://random-d.uk/api/random") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🦆 Patka!").setImage(data.url)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Patka je otplovila")] }); }
    }
  },
  {
    name: "bunny",
    description: "Slučajna slika zeca",
    aliases: ["zec"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://api.bunnies.io/v2/loop/random/?media=gif,png") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐰 Zec!").setImage(data.media.gif)] });
      } catch { ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐰 Zec!").setDescription("Hop hop!")] }); }
    }
  },
  {
    name: "shiba",
    description: "Slučajna slika Shiba psa",
    aliases: ["doge"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://shibe.online/api/shibes") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🐕 Shiba!").setImage(data[0])] });
      } catch { ctx.reply({ embeds: [errorEmbed("Doge se sakrila")] }); }
    }
  },
  {
    name: "space",
    description: "Slučajna svemirska slika (NASA APOD)",
    aliases: ["nasa", "svemir"],
    category: "fun",
    cooldown: 30,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x000080).setTitle("🌌 Svemir").setDescription("Svemirska slika dana — posjetite nasa.gov/apod za dnevnu sliku!").setImage("https://apod.nasa.gov/apod/image/2401/TrifidNebula_Raquin_960.jpg")] });
    }
  },
  {
    name: "ascii",
    description: "Pretvara tekst u ASCII art",
    category: "fun",
    usage: "ascii <tekst>",
    async execute(ctx) {
      const text = ctx.args.join(" ") || "Discord";
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("ASCII Art").setDescription("```\n" + text.toUpperCase() + "\n```\n*(Puni ASCII art zahtijeva figlet biblioteku)*")] });
    }
  },
  {
    name: "encrypt",
    description: "Enkriptuje tekst (Caesar cipher)",
    aliases: ["sifra"],
    category: "fun",
    usage: "encrypt <pomak> <tekst>",
    async execute(ctx) {
      const shift = parseInt(ctx.args[0] ?? "13") % 26;
      const text = ctx.args.slice(1).join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi pomak i tekst")] });
      const encrypted = text.split("").map(c => {
        if (c.match(/[a-z]/)) return String.fromCharCode(((c.charCodeAt(0) - 97 + shift) % 26) + 97);
        if (c.match(/[A-Z]/)) return String.fromCharCode(((c.charCodeAt(0) - 65 + shift) % 26) + 65);
        return c;
      }).join("");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🔐 Caesar Cipher").addFields({ name: "Original", value: text }, { name: "Enkriptovano", value: encrypted })] });
    }
  },
  {
    name: "tictactoe",
    description: "Igraj Iks-Oks protiv bota",
    aliases: ["xo"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("❌⭕ Iks-Oks").setDescription("Igra za 2 igrača! Koristite `!ttt <pozicija>` da odigrate potez (1-9).\n\n```\n1 | 2 | 3\n---------\n4 | 5 | 6\n---------\n7 | 8 | 9\n```")] });
    }
  },
  {
    name: "connect4",
    description: "Igra Spoji Četiri",
    aliases: ["spojicetiri"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🔴🟡 Spoji Četiri").setDescription("Klasična igra Spoji Četiri! Za dva igrača. Koristite `!c4 <kolona>` da bacite žeton.")] });
    }
  },
  {
    name: "akinator",
    description: "Pogodi koji lik misliš",
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x9B59B6).setTitle("🧞 Akinator").setDescription("Pomisli na lik — stvaran ili izmišljen. Reci mi: Da li je to živa osoba? (da/ne)")] });
    }
  },
  {
    name: "mathquiz",
    description: "Matematički kviz",
    aliases: ["matema"],
    category: "fun",
    cooldown: 10,
    async execute(ctx) {
      const a = randomInt(1, 100), b = randomInt(1, 100);
      const op = randomChoice(["+", "-", "*"]);
      const q = `${a} ${op} ${b}`;
      const ans = eval(q) as number;
      ongoingGames.set(ctx.channel!.id, { type: "math", data: { answer: ans.toString() } });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("➕ Matematički Kviz").setDescription(`Koliko je **${q}**?\n\n_Odgovori u chat-u! Imaš 30 sekundi._`)] });
      setTimeout(() => {
        if (ongoingGames.get(ctx.channel!.id)?.type === "math") {
          ongoingGames.delete(ctx.channel!.id);
          ctx.send({ embeds: [infoEmbed("Vremee isteklo", `Odgovor je bio: **${ans}**`)] });
        }
      }, 30000);
    }
  },
  {
    name: "howgay",
    description: "Koliko si gay?",
    aliases: ["gay", "gayrate"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const target = ctx.args[0] ? `<@${ctx.args[0].replace(/[<@!>]/g, "")}>` : ctx.user.toString();
      const percent = randomInt(0, 100);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("🏳️‍🌈 Gay Meter").setDescription(`${target} je **${percent}%** gay! 🏳️‍🌈`)] });
    }
  },
  {
    name: "howhorny",
    description: "Ocjenjuje...",
    aliases: ["horny"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const target = ctx.args[0] ? `<@${ctx.args[0].replace(/[<@!>]/g, "")}>` : ctx.user.toString();
      const percent = randomInt(0, 100);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🌡️ Mjerač").setDescription(`${target}: **${percent}%** 🔥`)] });
    }
  },
  {
    name: "simp",
    description: "Simp ocjena",
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const target = ctx.args[0] ? `<@${ctx.args[0].replace(/[<@!>]/g, "")}>` : ctx.user.toString();
      const percent = randomInt(0, 100);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("😩 Simp Ocjena").setDescription(`${target} je **${percent}%** simp!`)] });
    }
  },
  {
    name: "sus",
    description: "Sus ocjena",
    aliases: ["amogus"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const target = ctx.args[0] ? `<@${ctx.args[0].replace(/[<@!>]/g, "")}>` : ctx.user.toString();
      const percent = randomInt(0, 100);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("📮 Sus Ocjena").setDescription(`${target} je **${percent}%** sus! 📮`)] });
    }
  },
  {
    name: "rps2",
    description: "Kamen papir makaze sa emoji reakcijama",
    aliases: ["rpsgame"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const msg = await ctx.send({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("Kamen Papir Makaze").setDescription("Reaguj: 🪨 Kamen | 📄 Papir | ✂️ Makaze")] });
      if (msg && "react" in msg) {
        await (msg as any).react("🪨");
        await (msg as any).react("📄");
        await (msg as any).react("✂️");
      }
    }
  },
  {
    name: "emojiquiz",
    description: "Pogodi film/pjesmu iz emoji-a",
    aliases: ["emojimovie"],
    category: "fun",
    cooldown: 10,
    async execute(ctx) {
      const puzzles = [
        { emoji: "🦁👑", answer: "Kralj Lavova" },
        { emoji: "🕷️🧑", answer: "Spider-Man" },
        { emoji: "🧊❄️👑", answer: "Frozen" },
        { emoji: "🚀🤠", answer: "Toy Story" },
        { emoji: "🐠🔍", answer: "Finding Nemo" },
      ];
      const p = randomChoice(puzzles);
      ongoingGames.set(ctx.channel!.id, { type: "emojiquiz", data: { answer: p.answer.toLowerCase() } });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🎬 Emoji Quiz").setDescription(`Koji film/serija je: **${p.emoji}**?\n\n_Odgovori u chat-u!_`)] });
    }
  },
  {
    name: "trivia",
    description: "Trivia pitanje",
    aliases: ["kviz"],
    category: "fun",
    cooldown: 10,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://opentdb.com/api.php?amount=1&type=multiple") as any;
        const q = data.results[0];
        const options = shuffle([q.correct_answer, ...q.incorrect_answers]);
        const emojis = ["🅰️", "🅱️", "🇨", "🇩"];
        const desc = options.map((opt: string, i: number) => `${emojis[i]} ${opt}`).join("\n");
        ongoingGames.set(ctx.channel!.id, { type: "trivia", data: { answer: q.correct_answer.toLowerCase() } });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🎯 Trivia")
          .setDescription(`**${q.question.replace(/&quot;/g, '"').replace(/&#039;/g, "'")}**\n\n${desc}`)
          .setFooter({ text: `Kategorija: ${q.category} | Težina: ${q.difficulty}` })] });
      } catch {
        const q = randomChoice(TRIVIA_QUESTIONS);
        const desc = q.options.map((opt, i) => `${["🅰️","🅱️","🇨","🇩"][i]} ${opt}`).join("\n");
        ongoingGames.set(ctx.channel!.id, { type: "trivia", data: { answer: q.a } });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🎯 Trivia").setDescription(`**${q.q}**\n\n${desc}`)] });
      }
    }
  },
  {
    name: "number",
    description: "Pogodi moj broj (1-100)",
    aliases: ["pogadjanje"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const num = randomInt(1, 100);
      ongoingGames.set(ctx.channel!.id, { type: "number", data: { answer: num, attempts: 0 } });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🔢 Pogodi Broj").setDescription("Pomislio/la sam broj između **1** i **100**. Pogodi koji!\n\n_Unesi broj u chat!_")] });
    }
  },
  {
    name: "wordchain",
    description: "Igra lančić riječi",
    aliases: ["lancic"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🔗 Lančić Riječi").setDescription("Svaka sljedeća riječ mora počinjati zadnjim slovom prethodne!\n\nPočinjemo sa: **DISCORD**")] });
    }
  },
  {
    name: "hangman",
    description: "Igra vješala",
    aliases: ["vesala", "hangman"],
    category: "fun",
    cooldown: 5,
    async execute(ctx) {
      const { word, hint } = randomChoice(WORD_SCRAMBLES);
      const display = word.split("").map(() => "_").join(" ");
      ongoingGames.set(ctx.channel!.id, {
        type: "hangman",
        data: { word, display: display.split(" "), guessed: [] as string[], wrong: 0 }
      });
      const stages = ["```\n  +---+\n  |   |\n      |\n      |\n      |\n      |\n=========```", "```\n  +---+\n  |   |\n  O   |\n      |\n      |\n      |\n=========```"];
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🪢 Vješala").setDescription(`${stages[0]}\nRiječ: **${display}**\n💡 Hint: ${hint}\n\n_Slovo po slovo! Piši slovo u chat._`)] });
    }
  },
];

export { ongoingGames };
export default commands;
