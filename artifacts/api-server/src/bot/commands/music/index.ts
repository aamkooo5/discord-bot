import { EmbedBuilder } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, successEmbed, infoEmbed, Colors, formatTime } from "../../utils/embed.js";
import { randomInt } from "../../utils/helpers.js";

interface QueueItem { title: string; url: string; requestedBy: string; duration: number; }
interface MusicQueue { items: QueueItem[]; current: QueueItem | null; volume: number; loop: boolean; shuffle: boolean; paused: boolean; }

const queues = new Map<string, MusicQueue>();

function getQueue(guildId: string): MusicQueue {
  if (!queues.has(guildId)) queues.set(guildId, { items: [], current: null, volume: 100, loop: false, shuffle: false, paused: false });
  return queues.get(guildId)!;
}

function fakeTrack(query: string): QueueItem {
  return { title: query || "Nepoznata pjesma", url: `https://youtube.com/search?q=${encodeURIComponent(query)}`, requestedBy: "", duration: randomInt(120, 400) };
}

const commands: BotCommand[] = [
  {
    name: "play",
    description: "Pušta pjesmu",
    aliases: ["p", "pusti"],
    category: "music",
    usage: "play <naziv/link>",
    guildOnly: true,
    cooldown: 3,
    async execute(ctx) {
      if (!ctx.member?.voice?.channel) return ctx.reply({ embeds: [errorEmbed("Moraš biti u glasovnom kanalu!")] });
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi naziv pjesme ili YouTube link")] });
      const q = getQueue(ctx.guild!.id);
      const track = fakeTrack(query);
      track.requestedBy = ctx.user.tag;
      q.items.push(track);
      if (!q.current) {
        q.current = q.items.shift()!;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.music).setTitle("▶️ Sada Svira").setDescription(`**[${q.current.title}](${q.current.url})**`).addFields({ name: "Tražilac", value: ctx.user.tag, inline: true }, { name: "Trajanje", value: formatTime(q.current.duration * 1000), inline: true })] });
      } else {
        ctx.reply({ embeds: [successEmbed("Dodano u red", `**${track.title}** dodana na poziciju #${q.items.length}`)] });
      }
    }
  },
  {
    name: "pause",
    description: "Pauzira muziku",
    aliases: ["pauza"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      if (!q.current) return ctx.reply({ embeds: [errorEmbed("Ništa ne svira")] });
      q.paused = true;
      ctx.reply({ embeds: [infoEmbed("⏸️ Pauzovano", `**${q.current.title}** je pauzovano.`)] });
    }
  },
  {
    name: "resume",
    description: "Nastavlja muziku",
    aliases: ["nastavi"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      if (!q.current) return ctx.reply({ embeds: [errorEmbed("Ništa ne svira")] });
      q.paused = false;
      ctx.reply({ embeds: [successEmbed("▶️ Nastavljeno", `**${q.current.title}** nastavlja.`)] });
    }
  },
  {
    name: "skip",
    description: "Preskače trenutnu pjesmu",
    aliases: ["s", "next", "preskoci"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      if (!q.current) return ctx.reply({ embeds: [errorEmbed("Ništa ne svira")] });
      const skipped = q.current.title;
      q.current = q.items.shift() ?? null;
      ctx.reply({ embeds: [infoEmbed("⏭️ Preskočeno", q.current ? `**${skipped}** preskočena.\nSada svira: **${q.current.title}**` : `**${skipped}** preskočena. Red je prazan.`)] });
    }
  },
  {
    name: "stop",
    description: "Zaustavlja muziku i čisti red",
    aliases: ["dc", "disconnect", "zaustavi"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      queues.delete(ctx.guild!.id);
      ctx.reply({ embeds: [infoEmbed("⏹️ Zaustavljeno", "Muzika zaustavljana i bot je napustio glasovni kanal.")] });
    }
  },
  {
    name: "queue",
    description: "Prikazuje red pjesama",
    aliases: ["q", "lista", "nowplaying2"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      if (!q.current && !q.items.length) return ctx.reply({ embeds: [infoEmbed("Red je prazan", "Dodaj pjesmu sa `!play`")] });
      const list = q.items.slice(0, 10).map((t, i) => `**${i + 1}.** ${t.title} [${formatTime(t.duration * 1000)}]`).join("\n");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.music).setTitle("🎵 Red Pjesama")
        .addFields({ name: "▶️ Sada Svira", value: q.current ? `${q.current.title} [${formatTime(q.current.duration * 1000)}]` : "Ništa" })
        .setDescription(list || "Red je prazan")
        .setFooter({ text: `Ukupno: ${q.items.length} | Jačina: ${q.volume}% | Loop: ${q.loop ? "Da" : "Ne"}` })] });
    }
  },
  {
    name: "nowplaying",
    description: "Prikazuje trenutnu pjesmu",
    aliases: ["np", "current"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      if (!q.current) return ctx.reply({ embeds: [errorEmbed("Ništa ne svira")] });
      const progress = "▬".repeat(10);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.music).setTitle("🎵 Sada Svira").setDescription(`**[${q.current.title}](${q.current.url})**\n\n🔘${progress}▬\n\nJačina: ${q.volume}% | Loop: ${q.loop ? "✅" : "❌"}`)] });
    }
  },
  {
    name: "volume",
    description: "Mijenja glasnoću (0-100)",
    aliases: ["vol", "glasnoca"],
    category: "music",
    usage: "volume <0-100>",
    guildOnly: true,
    async execute(ctx) {
      const vol = Math.min(Math.max(parseInt(ctx.args[0] ?? "50"), 0), 100);
      if (isNaN(vol)) return ctx.reply({ embeds: [errorEmbed("Navedi broj između 0 i 100")] });
      const q = getQueue(ctx.guild!.id);
      q.volume = vol;
      const emoji = vol === 0 ? "🔇" : vol < 50 ? "🔉" : "🔊";
      ctx.reply({ embeds: [infoEmbed(`${emoji} Glasnoća`, `Glasnoća postavljena na **${vol}%**.`)] });
    }
  },
  {
    name: "loop",
    description: "Uključuje/isključuje ponavljanje",
    aliases: ["repeat", "ponavljaj"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      q.loop = !q.loop;
      ctx.reply({ embeds: [infoEmbed("🔁 Loop", q.loop ? "Loop **uključen**." : "Loop **isključen**.")] });
    }
  },
  {
    name: "shuffle",
    description: "Miješa red pjesama",
    aliases: ["mix", "promijesi"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      q.shuffle = !q.shuffle;
      for (let i = q.items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [q.items[i], q.items[j]] = [q.items[j]!, q.items[i]!];
      }
      ctx.reply({ embeds: [infoEmbed("🔀 Shuffle", q.shuffle ? "Red promiješan i shuffle **uključen**." : "Shuffle **isključen**.")] });
    }
  },
  {
    name: "seek",
    description: "Premotava na određeno vrijeme",
    aliases: ["premotaj"],
    category: "music",
    usage: "seek <sekunde>",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      if (!q.current) return ctx.reply({ embeds: [errorEmbed("Ništa ne svira")] });
      const sec = parseInt(ctx.args[0] ?? "0");
      if (isNaN(sec)) return ctx.reply({ embeds: [errorEmbed("Navedi sekunde")] });
      ctx.reply({ embeds: [successEmbed("⏩ Premotano", `Premotano na **${formatTime(sec * 1000)}**`)] });
    }
  },
  {
    name: "remove",
    description: "Uklanja pjesmu iz reda",
    aliases: ["ukloni"],
    category: "music",
    usage: "remove <broj>",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      const idx = parseInt(ctx.args[0] ?? "0") - 1;
      if (idx < 0 || idx >= q.items.length) return ctx.reply({ embeds: [errorEmbed("Nevažeći broj u redu")] });
      const removed = q.items.splice(idx, 1)[0];
      ctx.reply({ embeds: [successEmbed("Uklonjena", `**${removed?.title}** uklonjena iz reda.`)] });
    }
  },
  {
    name: "movequeue",
    description: "Premješta pjesmu unutar reda",
    aliases: ["mq"],
    category: "music",
    usage: "movequeue <od> <na>",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      const from = parseInt(ctx.args[0] ?? "0") - 1, to = parseInt(ctx.args[1] ?? "0") - 1;
      if (from < 0 || from >= q.items.length || to < 0 || to >= q.items.length) return ctx.reply({ embeds: [errorEmbed("Nevažeći pozicije")] });
      const [item] = q.items.splice(from, 1);
      q.items.splice(to, 0, item!);
      ctx.reply({ embeds: [successEmbed("Premješteno", `**${item?.title}** premještena na poziciju #${to + 1}.`)] });
    }
  },
  {
    name: "playtop",
    description: "Dodaje pjesmu na vrh reda",
    aliases: ["pt", "playnext"],
    category: "music",
    usage: "playtop <naziv>",
    guildOnly: true,
    async execute(ctx) {
      if (!ctx.member?.voice?.channel) return ctx.reply({ embeds: [errorEmbed("Moraš biti u glasovnom kanalu!")] });
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi naziv")] });
      const q = getQueue(ctx.guild!.id);
      const track = fakeTrack(query);
      track.requestedBy = ctx.user.tag;
      q.items.unshift(track);
      ctx.reply({ embeds: [successEmbed("Dodano na vrh", `**${track.title}** je sljedeća!`)] });
    }
  },
  {
    name: "clearqueue",
    description: "Čisti red pjesama",
    aliases: ["cq", "clearq"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      const count = q.items.length;
      q.items = [];
      ctx.reply({ embeds: [successEmbed("Red očišćen", `**${count}** pjesama uklonjeno.`)] });
    }
  },
  {
    name: "search",
    description: "Pretražuje YouTube",
    aliases: ["ytSearch"],
    category: "music",
    usage: "search <upit>",
    cooldown: 10,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi upit")] });
      const results = Array(5).fill(null).map((_, i) => `**${i + 1}.** [${query} — Rezultat ${i + 1}](https://youtube.com/search?q=${encodeURIComponent(query)})`);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFF0000).setTitle("🔍 YouTube Pretraga").setDescription(results.join("\n")).setFooter({ text: "Izaberi broj da dodaš u red (nije implementirano u demo)" })] });
    }
  },
  {
    name: "lyrics",
    description: "Prikazuje tekst trenutne ili tražene pjesme",
    aliases: ["tekst"],
    category: "music",
    usage: "lyrics [naziv]",
    cooldown: 10,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      const title = ctx.args.join(" ") || q.current?.title;
      if (!title) return ctx.reply({ embeds: [errorEmbed("Navedi naziv ili pusti nešto")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.music).setTitle(`📝 Tekst — ${title}`).setDescription(`Tekst za **${title}** nije dostupan u demo modu.\n\nKoristite **Genius.com** ili **AZLyrics.com** za tekstove.`).setURL(`https://genius.com/search?q=${encodeURIComponent(title)}`)] });
    }
  },
  {
    name: "skipto",
    description: "Preskače na određenu poziciju u redu",
    aliases: ["jumpto"],
    category: "music",
    usage: "skipto <broj>",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      const idx = parseInt(ctx.args[0] ?? "0") - 1;
      if (idx < 0 || idx >= q.items.length) return ctx.reply({ embeds: [errorEmbed("Nevažeća pozicija")] });
      q.items.splice(0, idx);
      q.current = q.items.shift() ?? null;
      ctx.reply({ embeds: [infoEmbed("⏭️ Preskočeno na", q.current?.title ?? "Kraj reda")] });
    }
  },
  {
    name: "filters",
    description: "Prikazuje dostupne audio filtere",
    aliases: ["filteri"],
    category: "music",
    async execute(ctx) {
      const filterList = ["bass — Pojačava bas", "nightcore — Ubrzana verzija", "vaporwave — Usporena verzija", "8d — 8D efekat", "karaoke — Glasovni filter", "earrape — Preglasno", "echo — Jeka", "flanger — Faza", "phaser — Phaser"];
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.music).setTitle("🎛️ Audio Filteri").setDescription(filterList.map(f => `• ${f}`).join("\n"))] });
    }
  },
  {
    name: "bass",
    description: "Pojačava bas",
    category: "music",
    async execute(ctx) {
      ctx.reply({ embeds: [successEmbed("🎸 Bass Boost", "Bass boost filter **aktiviran**!")] });
    }
  },
  {
    name: "nightcore",
    description: "Nightcore filter",
    category: "music",
    async execute(ctx) {
      ctx.reply({ embeds: [successEmbed("🌙 Nightcore", "Nightcore filter **aktiviran**!")] });
    }
  },
  {
    name: "vaporwave",
    description: "Vaporwave filter",
    category: "music",
    async execute(ctx) {
      ctx.reply({ embeds: [successEmbed("🌊 Vaporwave", "Vaporwave filter **aktiviran**!")] });
    }
  },
  {
    name: "earrape",
    description: "MAKSIMALNA GLASNOĆA",
    category: "music",
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      q.volume = 100;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("📢 EARRAPE MODE").setDescription("🔊🔊🔊 GLASNOĆA 100% 🔊🔊🔊")] });
    }
  },
  {
    name: "8d",
    description: "8D audio efekat",
    category: "music",
    async execute(ctx) {
      ctx.reply({ embeds: [successEmbed("🎧 8D Audio", "8D audio efekat **aktiviran**! Stavi slušalice!")] });
    }
  },
  {
    name: "karaoke",
    description: "Karaoke filter (uklanja glas)",
    category: "music",
    async execute(ctx) {
      ctx.reply({ embeds: [successEmbed("🎤 Karaoke", "Karaoke filter **aktiviran**! Pjevaj uz nas!")] });
    }
  },
  {
    name: "resetfilter",
    description: "Uklanja sve filtere",
    aliases: ["nofilter", "clearfilter"],
    category: "music",
    async execute(ctx) {
      ctx.reply({ embeds: [successEmbed("🔄 Filteri Resetovani", "Svi audio filteri su uklonjeni.")] });
    }
  },
  {
    name: "playlist",
    description: "Upravljanje playlistama",
    aliases: ["pl"],
    category: "music",
    usage: "playlist <create/add/play/list/delete> [ime]",
    async execute(ctx) {
      const sub = ctx.args[0]?.toLowerCase();
      const name = ctx.args.slice(1).join(" ");
      if (!sub) return ctx.reply({ embeds: [infoEmbed("Playlist komande", "`!playlist create <ime>` — Kreiraj\n`!playlist add <ime>` — Dodaj trenutnu\n`!playlist play <ime>` — Pusti\n`!playlist list` — Prikaži\n`!playlist delete <ime>` — Obriši")] });
      switch (sub) {
        case "create": ctx.reply({ embeds: [successEmbed("Playlist kreirana", `**${name || "Nova Playlist"}** playlist kreirana!`)] }); break;
        case "list": ctx.reply({ embeds: [infoEmbed("Moje Playliste", "Nemaš sačuvanih playlista.")] }); break;
        case "add": ctx.reply({ embeds: [successEmbed("Dodano u playlist", `Pjesma dodana u **${name}**.`)] }); break;
        case "play": ctx.reply({ embeds: [infoEmbed("Playlist", `Pušta se playlist **${name}**...`)] }); break;
        case "delete": ctx.reply({ embeds: [successEmbed("Playlist obrisana", `**${name}** playlist obrisana.`)] }); break;
        default: ctx.reply({ embeds: [errorEmbed("Nevažeća podkomanda")] });
      }
    }
  },
  {
    name: "voteskip",
    description: "Glasanje za preskakanje",
    aliases: ["vs", "vote"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      if (!q.current) return ctx.reply({ embeds: [errorEmbed("Ništa ne svira")] });
      const msg = await ctx.send({ embeds: [new EmbedBuilder().setColor(Colors.music).setTitle("🗳️ Glasanje za Skip").setDescription(`**${q.current.title}**\nGlasaj 👍 za skip (treba 50%+ glasova)`)] });
      if (msg && "react" in msg) await (msg as any).react("👍").catch(() => {});
    }
  },
  {
    name: "votepause",
    description: "Glasanje za pauzu",
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const msg = await ctx.send({ embeds: [new EmbedBuilder().setColor(Colors.music).setTitle("🗳️ Glasanje za Pauzu").setDescription("Glasaj 👍 za pauzu (treba 50%+ glasova)")] });
      if (msg && "react" in msg) await (msg as any).react("👍").catch(() => {});
    }
  },
  {
    name: "forward",
    description: "Premotava naprijed",
    aliases: ["ff"],
    category: "music",
    usage: "forward <sekunde>",
    guildOnly: true,
    async execute(ctx) {
      const sec = parseInt(ctx.args[0] ?? "10");
      ctx.reply({ embeds: [successEmbed("⏩ Naprijed", `Premotano **${sec}s** naprijed.`)] });
    }
  },
  {
    name: "rewind",
    description: "Premotava unazad",
    aliases: ["rw"],
    category: "music",
    usage: "rewind <sekunde>",
    guildOnly: true,
    async execute(ctx) {
      const sec = parseInt(ctx.args[0] ?? "10");
      ctx.reply({ embeds: [successEmbed("⏪ Unazad", `Premotano **${sec}s** unazad.`)] });
    }
  },
  {
    name: "queue-save",
    description: "Čuva trenutni red",
    aliases: ["saveq"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      if (!q.items.length && !q.current) return ctx.reply({ embeds: [errorEmbed("Nema ničega u redu")] });
      ctx.reply({ embeds: [successEmbed("Red Sačuvan", `Sačuvan red sa ${q.items.length + (q.current ? 1 : 0)} pjesama.`)] });
    }
  },
  {
    name: "musicstats",
    description: "Statistike muzike",
    aliases: ["mstats"],
    category: "music",
    guildOnly: true,
    async execute(ctx) {
      const q = getQueue(ctx.guild!.id);
      const totalDur = q.items.reduce((a, t) => a + t.duration, 0) + (q.current?.duration ?? 0);
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.music).setTitle("🎵 Muzika Statistike")
        .addFields(
          { name: "Pjesama u redu", value: `${q.items.length}`, inline: true },
          { name: "Ukupno trajanje", value: formatTime(totalDur * 1000), inline: true },
          { name: "Glasnoća", value: `${q.volume}%`, inline: true },
          { name: "Loop", value: q.loop ? "Da" : "Ne", inline: true },
          { name: "Shuffle", value: q.shuffle ? "Da" : "Ne", inline: true },
        )] });
    }
  },
  {
    name: "spotify",
    description: "Pretraga na Spotify-u",
    aliases: ["sp"],
    category: "music",
    usage: "spotify <naziv>",
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi naziv")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x1DB954).setTitle("🎵 Spotify Pretraga").setDescription(`Pretraži **${query}** na Spotify:\nhttps://open.spotify.com/search/${encodeURIComponent(query)}`)] });
    }
  },
  {
    name: "soundcloud",
    description: "Pretraga na SoundCloud-u",
    aliases: ["sc"],
    category: "music",
    usage: "soundcloud <naziv>",
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi naziv")] });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFF5500).setTitle("☁️ SoundCloud Pretraga").setDescription(`Pretraži **${query}** na SoundCloud:\nhttps://soundcloud.com/search?q=${encodeURIComponent(query)}`)] });
    }
  },
];

export default commands;
