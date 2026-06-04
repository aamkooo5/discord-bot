import { EmbedBuilder, type ColorResolvable } from "discord.js";
import type { BotCommand } from "../../types.js";
import { Colors } from "../../utils/embed.js";
import { randomChoice, fetchJson } from "../../utils/helpers.js";

const ANIME_API_BASE = "https://api.otakugifs.xyz/gif?reaction=";

async function getGif(reaction: string): Promise<string> {
  try {
    const data = await fetchJson(`${ANIME_API_BASE}${reaction}`) as any;
    return data.url ?? "";
  } catch {
    return "";
  }
}

function makeAction(name: string, description: string, emoji: string, action: string, color: ColorResolvable, reaction: string): BotCommand {
  return {
    name,
    description,
    aliases: [],
    category: "social",
    usage: `${name} [@korisnik]`,
    cooldown: 3,
    async execute(ctx) {
      const target = ctx.args[0] ? `<@${ctx.args[0].replace(/[<@!>]/g, "")}>` : null;
      const gif = await getGif(reaction);
      const desc = target
        ? `**${ctx.user.username}** ${action} **${target}**!`
        : `**${ctx.user.username}** ${action}!`;
      const embed = new EmbedBuilder().setColor(color).setTitle(`${emoji} ${description}`)
        .setDescription(desc);
      if (gif) embed.setImage(gif);
      ctx.reply({ embeds: [embed] });
    }
  };
}

const commands: BotCommand[] = [
  makeAction("hug", "Grli korisnika", "🤗", "grli", Colors.social, "hug"),
  makeAction("kiss", "Ljubi korisnika", "💋", "ljubi", Colors.social, "kiss"),
  makeAction("pat", "Miluje korisnika po glavi", "👋", "mazi po glavi", Colors.social, "pat"),
  makeAction("slap", "Šamara korisnika", "👋", "šamara", Colors.error, "slap"),
  makeAction("punch", "Udara korisnika", "👊", "udara šakom", Colors.error, "punch"),
  makeAction("poke", "Prstom dodiruje korisnika", "👉", "bocka prstom", Colors.social, "poke"),
  makeAction("bite", "Grize korisnika", "😬", "grize", Colors.warning, "bite"),
  makeAction("lick", "Liže korisnika", "👅", "liže", Colors.fun, "lick"),
  makeAction("cuddle", "Zagrljuje korisnika", "🥰", "zagrljuje", Colors.social, "cuddle"),
  makeAction("nuzzle", "Trlja nos o korisnika", "☺️", "trlja nos o", Colors.social, "nuzzle"),
  makeAction("wave", "Maše korisniku", "👋", "maše korisniku", Colors.success, "wave"),
  makeAction("highfive", "Daje High Five", "🙌", "daje high five", Colors.success, "highfive"),
  makeAction("fistbump", "Udara pesnicama", "🤜", "udara pesnicama sa", Colors.success, "fistbump"),
  makeAction("boop", "Boopa nosa", "👆", "boopa nos", Colors.fun, "boop"),
  makeAction("headpat", "Miluje po glavi", "🤲", "miluje po glavi", Colors.social, "headpat"),
  makeAction("tickle", "Golica korisnika", "😂", "golica", Colors.fun, "tickle"),
  makeAction("feed", "Hrani korisnika", "🍽️", "hrani", Colors.success, "feed"),
  makeAction("carry", "Nosi korisnika", "💪", "nosi na leđima", Colors.fun, "carry"),
  makeAction("dance", "Pleše sa korisnikom", "💃", "pleše sa", Colors.social, "dance"),
  makeAction("cry", "Plakanje", "😢", "plače", Colors.info, "cry"),
  makeAction("laugh", "Smijanje", "😂", "se smije", Colors.fun, "laugh"),
  makeAction("blush", "Crvenilo od stida", "😊", "crvenuje", Colors.social, "blush"),
  makeAction("shy", "Sramiti se", "😳", "se stidi", Colors.social, "shy"),
  makeAction("thumbsup", "Palac gore", "👍", "daje palac gore", Colors.success, "thumbsup"),
  makeAction("thumbsdown", "Palac dole", "👎", "daje palac dole", Colors.error, "thumbsdown"),
  makeAction("facepalm", "Facepalm", "🤦", "radi facepalm", Colors.warning, "facepalm"),
  makeAction("think", "Razmišljanje", "🤔", "razmišlja", Colors.info, "think"),
  makeAction("sleep", "Spavanje", "😴", "spava", Colors.info, "sleep"),
  makeAction("wink", "Namigivanje", "😉", "namiguje", Colors.social, "wink"),
  makeAction("stare", "Zurenje", "👀", "zuri u", Colors.info, "stare"),
  makeAction("smile", "Osmijeh", "😊", "se smješka", Colors.success, "smile"),
  makeAction("angry", "Ljutnja", "😠", "je ljut/a", Colors.error, "angry"),
  makeAction("sad", "Tuga", "😢", "je tužan/na", Colors.info, "sad"),
  makeAction("happy", "Sreća", "😄", "je sretan/na", Colors.success, "happy"),
  makeAction("yeet", "Baca korisnika", "🤙", "baca u zrak", Colors.fun, "yeet"),
  makeAction("bonk", "Bonks korisniku na glavu", "🔨", "bonkuje", Colors.warning, "bonk"),
  makeAction("glomp", "Glasno trči i zagrljuje", "🤗", "se baca i grli", Colors.social, "glomp"),
  makeAction("handshake", "Rukovanje", "🤝", "se rukuje sa", Colors.success, "handshake"),
  makeAction("hold", "Drži za ruku", "🤝", "drži za ruku", Colors.social, "hold"),
  makeAction("love", "Šalje ljubav", "❤️", "šalje ljubav", Colors.social, "love"),
  makeAction("shrug", "Slijeganje ramenima", "🤷", "sliježe ramenima", Colors.info, "shrug"),
  makeAction("flex", "Pokazuje mišiće", "💪", "pokazuje mišiće", Colors.success, "flex"),
  makeAction("clap", "Pljesak", "👏", "plješće", Colors.success, "clap"),
  makeAction("confused", "Zbunjenost", "😕", "je zbunjen/a", Colors.warning, "confused"),
];

export default commands;
