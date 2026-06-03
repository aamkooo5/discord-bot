import { EmbedBuilder } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, successEmbed, infoEmbed, Colors } from "../../utils/embed.js";
import { randomInt, randomChoice, shuffle } from "../../utils/helpers.js";
import { db } from "../../utils/storage.js";

const activeGames = new Map<string, unknown>();

const POKEMON = ["Pikachu", "Charmander", "Bulbasaur", "Squirtle", "Mewtwo", "Eevee", "Gengar", "Snorlax", "Jigglypuff", "Meowth"];
const CAPITALS: Record<string, string> = {
  "Bosna i Hercegovina": "Sarajevo", "Srbija": "Beograd", "Hrvatska": "Zagreb",
  "Slovenija": "Ljubljana", "Crna Gora": "Podgorica", "Sjeverna Makedonija": "Skoplje",
  "Albanija": "Tirana", "Bugarska": "Sofija", "Rumunija": "Bukurešt", "Grčka": "Atina",
  "Turska": "Ankara", "Njemačka": "Berlin", "Francuska": "Pariz", "Španija": "Madrid",
};
const WORD_DEF: Array<{word: string; def: string}> = [
  { word: "serendipitet", def: "Sposobnost pronalaska vrijednih stvari slučajno" },
  { word: "epifanija", def: "Iznenadno duboko razumijevanje nečega" },
  { word: "nostalgija", def: "Čežnja za prošlim vremenima" },
  { word: "eufemizam", def: "Blaga zamjena za uvredljiv izraz" },
];

const commands: BotCommand[] = [
  {
    name: "guess",
    description: "Pogodi broj koji bot misli (1-100)",
    aliases: ["pogodijbroj"],
    category: "games",
    cooldown: 5,
    async execute(ctx) {
      const num = randomInt(1, 100);
      activeGames.set(`guess-${ctx.channel?.id}`, { num, attempts: 0, max: 7 });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🔢 Pogodi Broj").setDescription("Pomislio/la sam broj između **1** i **100**.\nImaš **7 pokušaja**! Unesi broj u chat.").setFooter({ text: "Hint: koristim veći/manji" })] });
    }
  },
  {
    name: "higherlower",
    description: "Igra Veće ili Manje",
    aliases: ["vilimt", "visokolow"],
    category: "games",
    cooldown: 5,
    async execute(ctx) {
      const start = randomInt(1, 100);
      activeGames.set(`hl-${ctx.channel?.id}`, { current: start, score: 0 });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("📊 Veće ili Manje").setDescription(`Trenutni broj: **${start}**\nJe li sljedeći broj **veći** ili **manji**?\n\nUpiši \`veće\` ili \`manje\`!`)] });
    }
  },
  {
    name: "typingtest",
    description: "Test brzine kucanja",
    aliases: ["typetest", "tipkanje"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const sentences = [
        "Discord je platforma za razgovor i gaming zajednice.",
        "Programiranje je vještina koja se uči vježbanjem svaki dan.",
        "Bosna i Hercegovina je lijepa zemlja sa bogatom kulturom.",
        "Brza smeđa lisica skače preko lijenog psa.",
      ];
      const text = randomChoice(sentences);
      activeGames.set(`type-${ctx.channel?.id}`, { text, startTime: Date.now() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("⌨️ Test Brzine Kucanja").setDescription(`Ukucaj tačno sljedeće:\n\n\`\`\`${text}\`\`\`\n_Timer kreće čim pošalješ poruku!_`)] });
    }
  },
  {
    name: "reaction",
    description: "Test reakcijskog vremena",
    aliases: ["reakcija", "reflex"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      ctx.reply({ embeds: [infoEmbed("Reakcijski test", "Čekaj zeleni signal... Pazi!")] });
      const delay = randomInt(2000, 6000);
      setTimeout(async () => {
        const start = Date.now();
        activeGames.set(`react-${ctx.channel?.id}`, { start });
        await ctx.send({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("🟢 SADA! Piši `tap`!")] });
      }, delay);
    }
  },
  {
    name: "memory",
    description: "Igra memorije — zapamti sekvencu",
    aliases: ["memorija"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const emojis = ["🔴", "🟢", "🔵", "🟡", "🟣"];
      const sequence = Array(4).fill(null).map(() => randomChoice(emojis));
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🧠 Memorija").setDescription(`Zapamti ovu sekvencu!\n\n${sequence.join(" ")}\n\nImaš 5 sekundi...`)] });
      activeGames.set(`mem-${ctx.channel?.id}`, { sequence: sequence.join(" ") });
      setTimeout(() => {
        ctx.send({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🧠 Memorija").setDescription("Koje su bile emoji u redoslijedu?\nNapiši ih odvojene razmakom!")] });
      }, 5000);
    }
  },
  {
    name: "minesweeper",
    description: "Minesweeper igra",
    aliases: ["mine-s", "minska"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const size = 5;
      const mines = 5;
      const grid: boolean[][] = Array(size).fill(null).map(() => Array(size).fill(false));
      let placed = 0;
      while (placed < mines) {
        const r = randomInt(0, size - 1), c = randomInt(0, size - 1);
        if (!grid[r]![c]) { grid[r]![c] = true; placed++; }
      }
      const display = grid.map(row => row.map(cell => cell ? "||💣||" : "||⬜||").join("")).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("💣 Minesweeper").setDescription(`${display}\n\n_Klikni da otkriješ! Ima ${mines} mina._`)] });
    }
  },
  {
    name: "pokemon",
    description: "Pogodi Pokemona po opisu",
    aliases: ["pokemons"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const poke = randomChoice(POKEMON);
      const hints: Record<string, string> = {
        "Pikachu": "Žuta životinja s munjom na repu", "Charmander": "Narančasta gušterica s vatrom na repu",
        "Bulbasaur": "Zelena žaba sa biljkom na leđima", "Squirtle": "Plava kornjača",
        "Mewtwo": "Moćan genetski stvoreni Pokemon", "Eevee": "Smeđi Pokemon koji može evoluirati na mnogo načina",
        "Gengar": "Ljubičasti duh koji se smije", "Snorlax": "Ogromni spavalo",
        "Jigglypuff": "Roze balonaš koji pjeva", "Meowth": "Mačka sa kovanim novcem na čelu",
      };
      activeGames.set(`poke-${ctx.channel?.id}`, { answer: poke.toLowerCase() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("⚡ Koji je ovo Pokemon?").setDescription(`Opis: *${hints[poke]}*\n\n_Odgovori u chat! 30 sekundi._`)] });
      setTimeout(() => {
        if (activeGames.has(`poke-${ctx.channel?.id}`)) {
          activeGames.delete(`poke-${ctx.channel?.id}`);
          ctx.send({ embeds: [errorEmbed("Nije pogođeno!", `Bio je **${poke}**!`)] });
        }
      }, 30000);
    }
  },
  {
    name: "capital",
    description: "Koji je glavni grad ove zemlje?",
    aliases: ["prestonica"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const entries = Object.entries(CAPITALS);
      const [country, capital] = randomChoice(entries);
      activeGames.set(`cap-${ctx.channel?.id}`, { answer: capital!.toLowerCase() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🌍 Koji je Glavni Grad?").setDescription(`Zemlja: **${country}**\n\n_Odgovori u chat!_`)] });
      setTimeout(() => {
        if (activeGames.has(`cap-${ctx.channel?.id}`)) {
          activeGames.delete(`cap-${ctx.channel?.id}`);
          ctx.send({ embeds: [errorEmbed("Nije pogođeno!", `Glavni grad **${country}** je **${capital}**!`)] });
        }
      }, 30000);
    }
  },
  {
    name: "definition",
    description: "Pogodi riječ po definiciji",
    aliases: ["defword"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const { word, def } = randomChoice(WORD_DEF);
      activeGames.set(`def-${ctx.channel?.id}`, { answer: word.toLowerCase() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("📖 Pogodi Riječ").setDescription(`Definicija:\n*"${def}"*\n\n_Koja je ta riječ?_`)] });
    }
  },
  {
    name: "akinator2",
    description: "20 pitanja igra",
    aliases: ["20pitanja"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x9B59B6).setTitle("🤔 20 Pitanja").setDescription("Pomisli na neku poznatu osobu, životinju ili predmet.\n\nPitanje 1: Je li to živo biće? (da/ne)")] });
      activeGames.set(`20q-${ctx.channel?.id}`, { question: 1, answers: [] as string[] });
    }
  },
  {
    name: "ttt",
    description: "Iks-Oks potez (1-9)",
    aliases: ["xo"],
    category: "games",
    usage: "ttt <1-9>",
    cooldown: 2,
    async execute(ctx) {
      const pos = parseInt(ctx.args[0] ?? "0") - 1;
      if (pos < 0 || pos > 8) return ctx.reply({ embeds: [errorEmbed("Izaberi poziciju 1-9")] });
      const game = activeGames.get(`ttt-${ctx.channel?.id}`) as { board: string[]; turn: string } | undefined;
      if (!game) {
        const board = Array(9).fill("⬜");
        board[pos] = "❌";
        const botPos = randomInt(0, 8);
        board[botPos !== pos ? botPos : (pos + 1) % 9] = "⭕";
        activeGames.set(`ttt-${ctx.channel?.id}`, { board, turn: "player" });
        const display = [board.slice(0,3).join(""), board.slice(3,6).join(""), board.slice(6,9).join("")].join("\n");
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("❌⭕ Iks-Oks").setDescription(display).setFooter({ text: "Tvoj red! Navedi poziciju (1-9)" })] });
      } else {
        ctx.reply({ embeds: [infoEmbed("Igra u toku", "Koristi prvu komandu za novi potez!")] });
      }
    }
  },
  {
    name: "c4",
    description: "Spoji Četiri potez",
    aliases: ["connect4play"],
    category: "games",
    usage: "c4 <1-7>",
    cooldown: 2,
    async execute(ctx) {
      const col = parseInt(ctx.args[0] ?? "0") - 1;
      if (col < 0 || col > 6) return ctx.reply({ embeds: [errorEmbed("Izaberi kolonu 1-7")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🔴🟡 Spoji Četiri").setDescription("Potez je zabilježen! Igra se razvija...\n\n⬜⬜⬜⬜⬜⬜⬜\n⬜⬜⬜⬜⬜⬜⬜\n⬜⬜⬜⬜⬜⬜⬜\n⬜⬜⬜⬜🔴⬜⬜\n⬜⬜⬜⬜🔴⬜⬜\n⬜⬜⬜🟡🔴🟡⬜")] });
    }
  },
  {
    name: "chess",
    description: "Info o šahovskoj igri sa botom",
    aliases: ["sah"],
    category: "games",
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("♟️ Šah").setDescription("Za punu šahovsku igru koristite Lichess.org ili Chess.com!\n\nMožete pozvati prijatelja: https://lichess.org/setup/friend")] });
    }
  },
  {
    name: "rps-tournament",
    description: "KPM turnir",
    aliases: ["kpmturnir"],
    category: "games",
    cooldown: 30,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🏆 KPM Turnir").setDescription("Turnir pokrenut! Reaguj s 🪨📄✂️ da se prijaviš. Turnir počinje za 30 sekundi!").setFooter({ text: "Potrebno min. 2 igrača" })] });
    }
  },
  {
    name: "word",
    description: "Nasumična igra s riječima — napiši riječ koja počinje zadnjim slovom",
    aliases: ["lancwords"],
    category: "games",
    cooldown: 5,
    async execute(ctx) {
      const startWords = ["banana", "avion", "noga", "arka", "aba", "ocean"];
      const word = randomChoice(startWords);
      const lastLetter = word[word.length - 1]!.toUpperCase();
      activeGames.set(`word-${ctx.channel?.id}`, { lastWord: word, lastLetter });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🔗 Lančić Rijeci").setDescription(`Počinjemo sa: **${word.toUpperCase()}**\nSljedeća mora početi sa slovom **${lastLetter}**!`)] });
    }
  },
  {
    name: "fasttype",
    description: "Brzi test kucanja — ko prvi ukuca osvaja",
    aliases: ["brzokucaj"],
    category: "games",
    cooldown: 10,
    guildOnly: true,
    async execute(ctx) {
      const words = ["discord", "gaming", "programiranje", "kompjuter", "internet", "muzika", "bosna"];
      const word = randomChoice(words);
      activeGames.set(`fast-${ctx.channel?.id}`, { word, startTime: Date.now(), winner: null });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("⚡ Brzo Kucanje").setDescription(`Ko prvi ukuca tačno **${word}**? Start! 🏁`)] });
    }
  },
  {
    name: "quote2",
    description: "Ko je rekao ovaj citat?",
    aliases: ["quoteguess"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const quotes = [
        { q: "Biti ili ne biti — to je pitanje.", a: "Shakespeare" },
        { q: "Ja mislim, dakle ja jesam.", a: "Descartes" },
        { q: "Sloboda je stanje duha.", a: "Albert Camus" },
        { q: "Ljubav i mudrost ne mogu ići zajedno.", a: "Bertrand Russell" },
      ];
      const { q, a } = randomChoice(quotes);
      activeGames.set(`quote-${ctx.channel?.id}`, { answer: a.toLowerCase() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("💬 Ko je Rekao?").setDescription(`*"${q}"*\n\n_Ko je autor ovog citata?_`)] });
    }
  },
  {
    name: "fillblank",
    description: "Dopuni rečenicu",
    aliases: ["blanks"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const sentences = [
        { s: "Bez _____ nema spasa.", a: "rada" },
        { s: "Ko rano _____, dvije sreće grabi.", a: "rani" },
        { s: "Bolje _____ nego nikad.", a: "ikad" },
        { s: "Sve je moguće ako _____ u sebe.", a: "vjeruješ" },
      ];
      const { s, a } = randomChoice(sentences);
      activeGames.set(`fill-${ctx.channel?.id}`, { answer: a.toLowerCase() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("📝 Dopuni Rečenicu").setDescription(`"${s}"\n\n_Šta ide na mjesto _____?_`)] });
    }
  },
  {
    name: "math",
    description: "Matematičke operacije kviz",
    aliases: ["calcquiz"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const operations = [
        { q: `${randomInt(2, 15)} × ${randomInt(2, 15)}` },
        { q: `${randomInt(50, 200)} + ${randomInt(50, 200)}` },
        { q: `${randomInt(100, 999)} - ${randomInt(10, 99)}` },
        { q: `${randomInt(10, 100)} ÷ ${randomInt(2, 10)}` },
      ];
      const op = randomChoice(operations);
      const expr = op.q.replace("×", "*").replace("÷", "/");
      const ans = Math.round(eval(expr) * 100) / 100;
      activeGames.set(`math-${ctx.channel?.id}`, { answer: ans.toString() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("➗ Matematika").setDescription(`Koliko je **${op.q}**?\n\nOdgovori u chat! 20 sekundi.`)] });
      setTimeout(() => {
        if (activeGames.has(`math-${ctx.channel?.id}`)) {
          activeGames.delete(`math-${ctx.channel?.id}`);
          ctx.send({ embeds: [infoEmbed("Vrijeme isteklo", `Odgovor: **${ans}**`)] });
        }
      }, 20000);
    }
  },
  {
    name: "dice-duel",
    description: "Dvoboj kockicama",
    aliases: ["kockaduel"],
    category: "games",
    cooldown: 5,
    guildOnly: true,
    async execute(ctx) {
      const target = ctx.args[0];
      if (!target) return ctx.reply({ embeds: [errorEmbed("Pozovi nekoga na dvoboj: `!dice-duel @korisnik`")] });
      const you = randomInt(1, 6), them = randomInt(1, 6);
      let result = you > them ? `**Ti** pobjedi! (${you} vs ${them})` : you < them ? `**${target}** pobijedi! (${you} vs ${them})` : `Nerješeno! Oba ste bacili ${you}`;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🎲 Kockica Dvoboj").setDescription(`🎲 **Ti**: ${you} vs 🎲 **${target}**: ${them}\n\n${result}`)] });
    }
  },
  {
    name: "slots2",
    description: "Besplatni slot za igru (bez kladi)",
    aliases: ["freeslots"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const symbols = ["🍒", "🍋", "🍊", "🍇", "⭐", "💎"];
      const reels = [randomChoice(symbols), randomChoice(symbols), randomChoice(symbols)];
      const jackpot = reels[0] === reels[1] && reels[1] === reels[2];
      const two = !jackpot && (reels[0] === reels[1] || reels[1] === reels[2]);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(jackpot ? 0xFFD700 : Colors.game)
        .setTitle("🎰 Besplatni Slots").setDescription(`${reels.join(" | ")}\n\n${jackpot ? "🎉 JACKPOT!" : two ? "✨ Dva ista!" : "Pokušaj opet!"}`)] });
    }
  },
  {
    name: "wordle",
    description: "Wordle igra — pogodi 5-slovna riječ",
    aliases: ["wordle5"],
    category: "games",
    cooldown: 5,
    async execute(ctx) {
      const words = ["kuća", "slovo", "pisma", "banka", "trupa", "staza", "mozak", "zemla"];
      const target = randomChoice(words);
      activeGames.set(`wordle-${ctx.user.id}`, { target, guesses: 0, maxGuesses: 6 });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🟩 Wordle").setDescription(`Pogodi **${target.length}**-slovnu bosansku riječ!\nImaš **6 pokušaja**.\n\n🟩 = tačno mjesto\n🟨 = pogrešno mjesto\n⬛ = nije u rijeci`)] });
    }
  },
  {
    name: "lyricguess",
    description: "Pogodi pjesmu po stihovima",
    aliases: ["lyric"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const lyrics = [
        { l: "Dajte mi taj ludi ritam, svega mi je dosta...", a: "Bijelo Dugme" },
        { l: "Ma ostani, ostani, ostani još malo...", a: "Šaban Šaulić" },
        { l: "Ima neka tajna veza između mene i tebe...", a: "Bajaga" },
      ];
      const { l, a } = randomChoice(lyrics);
      activeGames.set(`lyric-${ctx.channel?.id}`, { answer: a.toLowerCase() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x1DB954).setTitle("🎵 Pogodi Izvođača").setDescription(`*"${l}"*\n\n_Ko pjeva ovo?_`)] });
    }
  },
  {
    name: "countryguess",
    description: "Pogodi zemlju po zastavi",
    aliases: ["flag", "zastava"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const countries = [
        { flag: "🇧🇦", name: "bosna i hercegovina" },
        { flag: "🇩🇪", name: "njemačka" },
        { flag: "🇫🇷", name: "francuska" },
        { flag: "🇯🇵", name: "japan" },
        { flag: "🇧🇷", name: "brazil" },
        { flag: "🇺🇸", name: "sjedinjene americke drzave" },
        { flag: "🇨🇳", name: "kina" },
      ];
      const c = randomChoice(countries);
      activeGames.set(`country-${ctx.channel?.id}`, { answer: c.name });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🌍 Koja je ovo Zastava?").setDescription(`${c.flag}\n\nKoja zemlja ima ovu zastavu? Odgovori u chat!`)] });
    }
  },
  {
    name: "sequence",
    description: "Nastavi sekvencu",
    aliases: ["sekvenca"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const seqs = [
        { s: "2, 4, 6, 8, __", a: "10", hint: "Parni brojevi" },
        { s: "1, 1, 2, 3, 5, 8, __", a: "13", hint: "Fibonacci" },
        { s: "1, 4, 9, 16, 25, __", a: "36", hint: "Kvadrati" },
        { s: "3, 6, 12, 24, __", a: "48", hint: "Dvostruko" },
      ];
      const { s, a, hint } = randomChoice(seqs);
      activeGames.set(`seq-${ctx.channel?.id}`, { answer: a });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🔢 Nastavi Sekvencu").setDescription(`**${s}**\n\n💡 Hint: ${hint}\n\nOdgovori u chat!`)] });
    }
  },
  {
    name: "emoji-math",
    description: "Matematika s emoji-ima",
    aliases: ["emojimaths"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const a = randomInt(1, 10), b = randomInt(1, 10);
      const emojis = ["🍎", "🌟", "🎈", "🐱", "🚀"];
      const emoji = randomChoice(emojis);
      activeGames.set(`emojim-${ctx.channel?.id}`, { answer: (a * b).toString() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🔢 Emoji Matematika").setDescription(`Ako je ${emoji} = **${a}**, koliko je **${b} ${emoji}** ukupno?\n\nOdgovori u chat!`)] });
    }
  },
  {
    name: "word-association",
    description: "Igra asocijacija",
    aliases: ["asocijacije"],
    category: "games",
    cooldown: 5,
    async execute(ctx) {
      const startWords = ["kafa", "nebo", "voda", "muzika", "auto", "kuća", "prijatelj"];
      const word = randomChoice(startWords);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("💭 Asocijacije").setDescription(`Prva asocijacija na: **${word.toUpperCase()}**\nNapiši prvu stvar koja ti padne na pamet!`)] });
    }
  },
  {
    name: "speedrun",
    description: "Najbrže nabrojati do 10",
    aliases: ["speedcount"],
    category: "games",
    cooldown: 10,
    guildOnly: true,
    async execute(ctx) {
      activeGames.set(`speed-${ctx.channel?.id}`, { count: 0, players: new Set(), startTime: Date.now() });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("⚡ Speedrun Brojanje").setDescription("Naizmjenično brojite od 1 do 10! Isti igrač ne može pisati dva puta zaredom.\n\nPočnite s **1**!")] });
    }
  },
  {
    name: "roulette2",
    description: "Ruska ruletа (zabava, bez štete)",
    aliases: ["russianroulette"],
    category: "games",
    cooldown: 30,
    async execute(ctx) {
      const survived = randomInt(1, 6) !== 1;
      if (survived) {
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("🔫 Ruska Ruleta").setDescription("*klik*\n\n**Preživio/la si!** 😅 Sreća je bila na tvojoj strani!")] });
      } else {
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("🔫 Ruska Ruleta").setDescription("*BANG*\n\n**Ne preživljavaš!** 💀\n\n(Samo igra, naravno! Brini o sebi! ❤️)")] });
      }
    }
  },
  {
    name: "truthordare",
    description: "Igra Istina ili Zadatak",
    aliases: ["tod"],
    category: "games",
    cooldown: 5,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🎯 Istina ili Zadatak?")
        .setDescription("Koristi:\n`!truth` — za pitanje istine\n`!dare` — za zadatak\n\nIli tipkaj `istina` ili `zadatak` za slučajan izbor!")
        .setFooter({ text: "Igra je na čast — ne lažite!" })] });
    }
  },
  {
    name: "geoguess",
    description: "Pogodi lokaciju po opisu",
    aliases: ["geoquiz"],
    category: "games",
    cooldown: 10,
    async execute(ctx) {
      const places = [
        { d: "Grad poznat po Eiffelovom tornju", a: "pariz" },
        { d: "Grad u kom se nalazi Colosseum", a: "rim" },
        { d: "Grad s Kremljom i Crvenim trgom", a: "moskva" },
        { d: "Grad s Tvrđavom na rijeci Miljacki", a: "sarajevo" },
        { d: "Grad s Dubrova čkim zidinama", a: "dubrovnik" },
      ];
      const { d, a } = randomChoice(places);
      activeGames.set(`geo-${ctx.channel?.id}`, { answer: a });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🌍 Geo Kviz").setDescription(`Opis: *${d}*\n\nKoji je to grad?`)] });
    }
  },
  {
    name: "battleship",
    description: "Igra Brodolom",
    aliases: ["brodolom"],
    category: "games",
    async execute(ctx) {
      const grid: string[][] = Array(5).fill(null).map(() => Array(5).fill("🟦"));
      const shipR = randomInt(0, 4), shipC = randomInt(0, 4);
      activeGames.set(`bs-${ctx.user.id}`, { shipR, shipC, shots: 0 });
      const display = grid.map(row => row.join("")).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x000080).setTitle("⚓ Brodolom").setDescription(`${display}\n\nPogodi lokaciju broda (npr. \`!shoot 3 2\` za red 3, kolonu 2)!\n5×5 mreža, 1 brod.`)] });
    }
  },
  {
    name: "shoot",
    description: "Puca u Brodolom mreži",
    aliases: ["pucaj"],
    category: "games",
    usage: "shoot <red> <kolona>",
    cooldown: 2,
    async execute(ctx) {
      const game = activeGames.get(`bs-${ctx.user.id}`) as any;
      if (!game) return ctx.reply({ embeds: [errorEmbed("Nisi u igri Brodolom. Pokreni sa `!battleship`")] });
      const r = parseInt(ctx.args[0] ?? "0") - 1, c = parseInt(ctx.args[1] ?? "0") - 1;
      if (r < 0 || r > 4 || c < 0 || c > 4) return ctx.reply({ embeds: [errorEmbed("Koordinate 1-5")] });
      game.shots++;
      if (r === game.shipR && c === game.shipC) {
        activeGames.delete(`bs-${ctx.user.id}`);
        ctx.reply({ embeds: [successEmbed(`💥 POGODAK za ${game.shots} pokušaja!`, "Potopljen brod!")] });
      } else {
        const dist = Math.abs(r - game.shipR) + Math.abs(c - game.shipC);
        const hint = dist <= 1 ? "🔥 Vruće!" : dist <= 3 ? "🌡️ Toplo" : "❄️ Hladno";
        ctx.reply({ embeds: [infoEmbed(`Potez ${game.shots}: Promašaj! ${hint}`)] });
      }
    }
  },
  {
    name: "spy",
    description: "Igra Uhoda — znajući ulogu, lociraj špijuna",
    aliases: ["spygame"],
    category: "games",
    cooldown: 5,
    async execute(ctx) {
      const locations = ["Aerodrom", "Restoran", "Banka", "Bolnica", "Hotel", "Muzej", "Škola", "Kafana"];
      const roles: Record<string, string[]> = {
        "Aerodrom": ["Pilot", "Stjuardesa", "Putnik", "Carinik", "Mehaničar"],
        "Restoran": ["Kuhar", "Konobar", "Menadžer", "Gost", "Sommelier"],
        "Banka": ["Blagajnik", "Menadžer", "Čuvar", "Klijent"],
      };
      const location = randomChoice(locations);
      const locRoles = roles[location] ?? ["Radnik", "Gost", "Menadžer"];
      const spyIndex = randomInt(0, 3);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🕵️ Uhoda").setDescription(`**Lokacija**: ||${location}||${locRoles.map(r => `\n• ||${r}||`).join("")}\n\nJedan igrač je Uhoda koji ne zna lokaciju!\nNa tebi je da pogodaš ko!\n\nBroj igrača: 3-8 | Rupu: 8 minuta`)] });
    }
  },
  {
    name: "codenames",
    description: "Info o Codenames igri",
    aliases: ["codenamesinfo"],
    category: "games",
    async execute(ctx) {
      const words = shuffle(["sunce", "voda", "kamen", "banka", "igra", "škola", "auto", "more", "zemlja", "nebo", "vatа", "hrana", "muzika", "sport", "knjiga", "film", "grad", "kuća", "planina", "rijeka"]).slice(0, 25);
      const display = [];
      for (let i = 0; i < 5; i++) display.push(words.slice(i * 5, i * 5 + 5).join(" | "));
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🟦🟥 Codenames (Imitacija)").setDescription(display.join("\n")).setFooter({ text: "Za pravi Codenames: codenames.game" })] });
    }
  },
  {
    name: "games",
    description: "Lista dostupnih igara",
    aliases: ["igre"],
    category: "games",
    async execute(ctx) {
      const gameList = [
        "🔢 `!guess` — Pogodi broj", "🎯 `!trivia` — Trivia pitanje", "✂️ `!rps` — Kamen papir makaze",
        "🎰 `!slots2` — Besplatni slots", "🧩 `!anagram` — Anagram", "🤔 `!wyr` — Da li bi radije",
        "⭐ `!wordle` — Wordle", "🌍 `!capital` — Glavni gradovi", "⚡ `!pokemon` — Pogodi Pokemona",
        "🎲 `!dice-duel` — Dvoboj kockicama", "⚓ `!battleship` — Brodolom", "🕵️ `!spy` — Uhoda",
        "💣 `!minesweeper` — Minesweeper", "📝 `!hangman` — Vješala", "🎵 `!lyricguess` — Muzika kviz",
      ];
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.game).setTitle("🎮 Dostupne Igre").setDescription(gameList.join("\n"))] });
    }
  },
];

export { activeGames };
export default commands;
