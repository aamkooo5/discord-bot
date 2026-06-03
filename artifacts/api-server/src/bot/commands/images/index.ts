import { EmbedBuilder } from "discord.js";
import type { BotCommand } from "../../types.js";
import { Colors } from "../../utils/embed.js";
import { getMember } from "../../utils/helpers.js";

const API = "https://some-random-api.com/canvas/misc/";
const WAIFU = "https://api.waifu.pics/sfw/";

async function getWaifuGif(category: string): Promise<string> {
  try {
    const res = await fetch(`${WAIFU}${category}`);
    const data = await res.json() as any;
    return data.url ?? "";
  } catch { return ""; }
}

function makeImageCmd(name: string, description: string, emoji: string, apiPath: string, color = Colors.fun): import("../../types.js").BotCommand {
  return {
    name, description, category: "images", usage: `${name} [@korisnik]`, cooldown: 5,
    async execute(ctx) {
      const target = ctx.args[0] ? await getMember(ctx.guild!, ctx.args[0]).catch(() => null) ?? ctx.member : ctx.member;
      const avatarUrl = target?.user.displayAvatarURL({ extension: "png", size: 512 }) ?? ctx.user.displayAvatarURL({ extension: "png", size: 512 });
      const embed = new EmbedBuilder().setColor(color).setTitle(`${emoji} ${description}`);
      if (apiPath.startsWith("waifu:")) {
        const gif = await getWaifuGif(apiPath.slice(6));
        if (gif) embed.setImage(gif);
        else embed.setDescription(`${description} za **${target?.user.tag ?? ctx.user.tag}**`);
      } else {
        embed.setImage(`${API}${apiPath}?avatar=${encodeURIComponent(avatarUrl)}`);
      }
      ctx.reply({ embeds: [embed] });
    }
  };
}

const commands: import("../../types.js").BotCommand[] = [
  makeImageCmd("wasted", "WASTED! efekt", "💀", "wasted"),
  makeImageCmd("jail", "Iza rešetaka", "🔒", "jail"),
  makeImageCmd("gay", "LGBT zastava na avataru", "🏳️‍🌈", "gay", 0xFF73FA),
  makeImageCmd("glass", "Staklo efekt", "🔮", "glass"),
  makeImageCmd("blur", "Zamućena slika", "🌫️", "blur"),
  makeImageCmd("invert", "Invertovana boja", "🔄", "invert"),
  makeImageCmd("greyscale", "Crno-bijela slika", "⚫", "greyscale"),
  makeImageCmd("threshold", "Threshold efekt", "⬛", "threshold"),
  makeImageCmd("sepia", "Sepia efekat", "🟫", "sepia"),
  makeImageCmd("pixelate", "Pikselizovana slika", "🔲", "pixelate"),
  makeImageCmd("blurple", "Discord Blurple boja", "🔵", "color?color=7289da"),
  makeImageCmd("spin", "Rotirajuća slika", "🌀", "waifu:neko", Colors.social),
  makeImageCmd("triggered", "TRIGGERED!", "😡", "triggered", Colors.error),
  makeImageCmd("simpcard", "SIMP Kartica", "😩", "simpcard"),
  makeImageCmd("horny", "HORNY kartica", "🔞", "horny"),
  makeImageCmd("lied", "You Lied kartica", "🤥", "lied"),
  makeImageCmd("nobitches", "No Bitches meme", "😔", "nobitches"),
  makeImageCmd("humansgood", "Humans be like", "🧑", "humansgood"),
  makeImageCmd("youtube", "YouTube komentar", "▶️", "youtube-comment?username=User&comment=Ovo+je+sjajno!"),
  makeImageCmd("tweet", "Twitter tweet", "🐦", "tweet?username=User&tweet=Ovo+je+sjajno!+%23discord"),
  makeImageCmd("rankcard", "Rank kartica", "⭐", "rank?username=User&avatar=https://i.imgur.com/HuoWfaU.png&level=1&currentxp=0&nextlevelxp=100", Colors.xp),
  {
    name: "meme-gen",
    description: "Generiše meme sa tekstom",
    category: "images",
    usage: "meme-gen <top> | <bottom>",
    cooldown: 10,
    async execute(ctx) {
      const text = ctx.args.join(" ");
      const [top, bottom] = text.split("|").map(s => s.trim());
      if (!top) return ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("❌ Greška").setDescription("Format: `!meme-gen gornji tekst | donji tekst`")] });
      const url = `https://apimeme.com/meme?meme=Drake-Hotline-Bling&top=${encodeURIComponent(top)}&bottom=${encodeURIComponent(bottom ?? "")}`;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🎭 Meme Generisan").setImage(url)] });
    }
  },
  {
    name: "avatar-circle",
    description: "Avatar u krugu",
    aliases: ["circleavatar"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = ctx.user.displayAvatarURL({ extension: "png", size: 512 });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.primary).setTitle("⭕ Avatar u Krugu").setImage(`${API}circle?avatar=${encodeURIComponent(url)}`)] });
    }
  },
  {
    name: "colorify",
    description: "Mijenja boju avatara",
    aliases: ["tintavatar"],
    category: "images",
    usage: "colorify [hex]",
    cooldown: 5,
    async execute(ctx) {
      const color = ctx.args[0]?.replace("#", "") ?? "5865F2";
      const url = ctx.user.displayAvatarURL({ extension: "png", size: 512 });
      ctx.reply({ embeds: [new EmbedBuilder().setColor(`#${color}` as any).setTitle("🎨 Colorify").setImage(`${API}color?avatar=${encodeURIComponent(url)}&color=${color}`)] });
    }
  },
  {
    name: "achievement",
    description: "Minecraft achievement",
    aliases: ["ach"],
    category: "images",
    usage: "achievement <tekst>",
    cooldown: 5,
    async execute(ctx) {
      const text = ctx.args.join(" ") || "Achievement Get!";
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("🏆 Achievement").setImage(`https://minecraftskinstealer.com/achievement/a.php?i=1&h=Achievement+Get%21&t=${encodeURIComponent(text)}`)] });
    }
  },
  {
    name: "qr-image",
    description: "Generiše QR kod sliku",
    aliases: ["qrimage"],
    category: "images",
    usage: "qr-image <tekst>",
    cooldown: 5,
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("❌").setDescription("Navedi tekst")] });
      const url = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(text)}`;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("📱 QR Kod").setImage(url)] });
    }
  },
  {
    name: "neko",
    description: "Anime neko slika",
    aliases: ["catgirl"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("neko");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("🐱 Neko!").setImage(url || "https://i.imgur.com/HuoWfaU.png")] });
    }
  },
  {
    name: "waifu",
    description: "Anime waifu slika",
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("waifu");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("💕 Waifu!").setImage(url || "https://i.imgur.com/HuoWfaU.png")] });
    }
  },
  {
    name: "shinobu",
    description: "Shinobu slika",
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("shinobu");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("🦋 Shinobu!").setImage(url || "https://i.imgur.com/HuoWfaU.png")] });
    }
  },
  {
    name: "megumin",
    description: "Megumin slika",
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("megumin");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("💥 Megumin!").setImage(url || "")] });
    }
  },
  {
    name: "bully",
    description: "Bully GIF",
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("bully");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("😡 Bully").setImage(url || "")] });
    }
  },
  {
    name: "cuddle-img",
    description: "Zagrljaj GIF",
    aliases: ["cuddlegif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("cuddle");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("🥰 Cuddle").setImage(url || "")] });
    }
  },
  {
    name: "cry-img",
    description: "Plakanje GIF",
    aliases: ["crygif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("cry");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("😢 Plakanje").setImage(url || "")] });
    }
  },
  {
    name: "hug-img",
    description: "Zagrljaj slika/GIF",
    aliases: ["huggif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("hug");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("🤗 Hug").setImage(url || "")] });
    }
  },
  {
    name: "kiss-img",
    description: "Ljubav GIF",
    aliases: ["kissgif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("kiss");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("💋 Kiss").setImage(url || "")] });
    }
  },
  {
    name: "lick-img",
    description: "Lizanje GIF",
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("lick");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("👅 Lick").setImage(url || "")] });
    }
  },
  {
    name: "pat-img",
    description: "Head pat GIF",
    aliases: ["patgif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("pat");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("👋 Pat").setImage(url || "")] });
    }
  },
  {
    name: "smug",
    description: "Smug anime lice",
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("smug");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("😏 Smug").setImage(url || "")] });
    }
  },
  {
    name: "bonk-img",
    description: "Bonk GIF",
    aliases: ["bonkgif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("bonk");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.warning).setTitle("🔨 Bonk").setImage(url || "")] });
    }
  },
  {
    name: "yeet-img",
    description: "Yeet GIF",
    aliases: ["yeetgif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("yeet");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🤙 Yeet").setImage(url || "")] });
    }
  },
  {
    name: "blush-img",
    description: "Crvenio GIF",
    aliases: ["blushgif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("blush");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("😊 Blush").setImage(url || "")] });
    }
  },
  {
    name: "smile-img",
    description: "Osmijeh GIF",
    aliases: ["smilegif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("smile");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("😊 Smile").setImage(url || "")] });
    }
  },
  {
    name: "wave-img",
    description: "Mahanje GIF",
    aliases: ["wavegif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("wave");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("👋 Wave").setImage(url || "")] });
    }
  },
  {
    name: "highfive-img",
    description: "High Five GIF",
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("highfive");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("🙌 High Five").setImage(url || "")] });
    }
  },
  {
    name: "handshake-img",
    description: "Rukovanje GIF",
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("handshake");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("🤝 Handshake").setImage(url || "")] });
    }
  },
  {
    name: "slap-img",
    description: "Šamar GIF",
    aliases: ["slapgif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("slap");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("👋 Slap").setImage(url || "")] });
    }
  },
  {
    name: "dance-img",
    description: "Ples GIF",
    aliases: ["dancegif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("dance");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.social).setTitle("💃 Dance").setImage(url || "")] });
    }
  },
  {
    name: "poke-img",
    description: "Pokretanje GIF",
    aliases: ["pokegif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("poke");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("👉 Poke").setImage(url || "")] });
    }
  },
  {
    name: "bite-img",
    description: "Grizenje GIF",
    aliases: ["bitegif"],
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("bite");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.warning).setTitle("😬 Bite").setImage(url || "")] });
    }
  },
  {
    name: "facepalm-img",
    description: "Facepalm GIF",
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("facepalm");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.warning).setTitle("🤦 Facepalm").setImage(url || "")] });
    }
  },
  {
    name: "think-img",
    description: "Razmišljanje GIF",
    category: "images",
    cooldown: 5,
    async execute(ctx) {
      const url = await getWaifuGif("think");
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🤔 Think").setImage(url || "")] });
    }
  },
];

export default commands;
