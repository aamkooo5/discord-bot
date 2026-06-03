import type { Message } from "discord.js";
import type { BotCommand, CommandContext } from "../types.js";
import { db } from "../utils/storage.js";
import { ongoingGames } from "../commands/fun/index.js";
import { activeGames } from "../commands/games/index.js";

const spamMap = new Map<string, { count: number; lastTime: number }>();

export async function onMessageCreate(
  message: Message,
  commands: Map<string, BotCommand>
) {
  if (message.author.bot) return;

  // AFK check — remove AFK if user sends message
  const afk = db.getAfk(message.author.id);
  if (afk) {
    db.removeAfk(message.author.id);
    message.reply(`Dobrodošao/la nazad, **${message.author.username}**! AFK uklonjen.`).catch(() => {});
  }

  // Notify AFK users
  for (const mention of message.mentions.users.values()) {
    const mentionedAfk = db.getAfk(mention.id);
    if (mentionedAfk) {
      const since = `<t:${Math.floor(mentionedAfk.since / 1000)}:R>`;
      message.reply(`💤 **${mention.username}** je AFK (${since}): ${mentionedAfk.reason}`).catch(() => {});
    }
  }

  // XP for chatting
  if (message.guild) {
    const guildData = db.getGuild(message.guild.id);
    if (guildData.rankEnabled && !guildData.xpIgnoreChannels.includes(message.channel.id)) {
      const canGainXp = !guildData.xpIgnoreRoles.some(r => message.member?.roles.cache.has(r));
      if (canGainXp) {
        const cooldownPassed = db.checkCooldown(`xp-gain`, message.author.id, 60) === 0;
        if (cooldownPassed) {
          const xpGain = Math.floor((Math.random() * 15 + 10) * guildData.xpRate);
          const result = db.addXp(message.author.id, xpGain);
          if (result.leveled) {
            const rankChannel = guildData.rankChannel
              ? message.guild.channels.cache.get(guildData.rankChannel)
              : message.channel;
            if (rankChannel?.isTextBased()) {
              (rankChannel as any).send(`🎉 Čestitamo ${message.author}! Dostigao/la si **Level ${result.newLevel}**!`).catch(() => {});
            }
          }
        }
      }
    }
  }

  // Anti-spam
  if (message.guild) {
    const key = `${message.guild.id}-${message.author.id}`;
    const now = Date.now();
    const spam = spamMap.get(key) ?? { count: 0, lastTime: now };
    if (now - spam.lastTime < 3000) {
      spam.count++;
      if (spam.count >= 5) {
        try {
          await message.member?.timeout(60000, "Anti-spam: Previše poruka");
          spam.count = 0;
        } catch {}
      }
    } else {
      spam.count = 1;
    }
    spam.lastTime = now;
    spamMap.set(key, spam);
  }

  // Handle ongoing games
  const channelGames = ongoingGames.get(message.channel.id);
  if (channelGames) {
    const gameData = channelGames.data as any;
    const answer = gameData?.answer?.toLowerCase();
    const userAnswer = message.content.toLowerCase().trim();

    if (channelGames.type === "trivia" || channelGames.type === "anagram" || channelGames.type === "scramble" ||
        channelGames.type === "emojiquiz" || channelGames.type === "math") {
      if (answer && userAnswer === answer) {
        ongoingGames.delete(message.channel.id);
        message.reply(`🎉 Tačno! Odgovor je **${gameData.answer}**! Pobijedio/la si, **${message.author.username}**!`).catch(() => {});
        return;
      }
    }
    if (channelGames.type === "number") {
      const guess = parseInt(message.content);
      if (!isNaN(guess)) {
        const target = gameData.answer;
        gameData.attempts++;
        if (guess === target) {
          ongoingGames.delete(message.channel.id);
          message.reply(`🎉 Tačno! Broj je bio **${target}**! Pogodio/la si za **${gameData.attempts}** pokušaja!`).catch(() => {});
        } else if (gameData.attempts >= 7) {
          ongoingGames.delete(message.channel.id);
          message.reply(`❌ Iskoristio/la si sva pokušaja. Broj je bio **${target}**.`).catch(() => {});
        } else {
          message.reply(guess < target ? `📈 Veći! (${gameData.attempts}/7)` : `📉 Manji! (${gameData.attempts}/7)`).catch(() => {});
        }
        return;
      }
    }
    if (channelGames.type === "hangman") {
      const letter = message.content.toLowerCase().trim();
      if (letter.length === 1 && /[a-zA-ZčćžšđČĆŽŠĐ]/.test(letter)) {
        const word = gameData.word as string;
        const display = gameData.display as string[];
        const guessed = gameData.guessed as string[];
        if (guessed.includes(letter)) {
          message.reply("Već si probao/la to slovo!").catch(() => {});
          return;
        }
        guessed.push(letter);
        let hit = false;
        for (let i = 0; i < word.length; i++) {
          if (word[i] === letter) { display[i] = letter; hit = true; }
        }
        if (!hit) gameData.wrong++;
        const displayStr = display.join(" ");
        if (!displayStr.includes("_")) {
          ongoingGames.delete(message.channel.id);
          message.reply(`🎉 Tačno! Riječ je bila **${word}**!`).catch(() => {});
        } else if (gameData.wrong >= 6) {
          ongoingGames.delete(message.channel.id);
          message.reply(`☠️ Izgubio/la si! Riječ je bila **${word}**.`).catch(() => {});
        } else {
          const stages = ["```\n  +---+\n  |   |\n      |\n      |\n      |\n=========```", "```\n  +---+\n  |   |\n  O   |\n      |\n      |\n=========```", "```\n  +---+\n  |   |\n  O   |\n  |   |\n      |\n=========```", "```\n  +---+\n  |   |\n  O   |\n /|   |\n      |\n=========```", "```\n  +---+\n  |   |\n  O   |\n /|\\  |\n      |\n=========```", "```\n  +---+\n  |   |\n  O   |\n /|\\  |\n /    |\n=========```", "```\n  +---+\n  |   |\n  O   |\n /|\\  |\n / \\  |\n=========```"];
          message.reply(`${stages[gameData.wrong]}\nRiječ: **${displayStr}**\nPogrešna slova: ${guessed.filter(l => !word.includes(l)).join(", ") || "nema"} (${gameData.wrong}/6)`).catch(() => {});
        }
        return;
      }
    }
  }

  // Active games (from games module)
  for (const [key, game] of activeGames.entries()) {
    if (!key.includes(message.channel.id)) continue;
    const gameData = game as any;
    const userAnswer = message.content.toLowerCase().trim();
    if (gameData?.answer && userAnswer === gameData.answer) {
      activeGames.delete(key);
      message.reply(`🎉 Tačno! Odgovor je **${gameData.answer}**! Čestitamo, **${message.author.username}**!`).catch(() => {});
      return;
    }
    if (key.startsWith("hl-") && (userAnswer === "veće" || userAnswer === "manje" || userAnswer === "vece" || userAnswer === "manje")) {
      const nextNum = Math.floor(Math.random() * 100) + 1;
      const current = gameData.current;
      const correct = (userAnswer.startsWith("ve") && nextNum > current) || (userAnswer === "manje" && nextNum < current);
      gameData.score = (gameData.score ?? 0) + (correct ? 1 : 0);
      if (correct) {
        gameData.current = nextNum;
        activeGames.set(key, game);
        message.reply(`✅ Tačno! Novi broj: **${nextNum}** | Bodova: ${gameData.score}\nJe li sljedeći **veće** ili **manje**?`).catch(() => {});
      } else {
        activeGames.delete(key);
        message.reply(`❌ Netačno! Broj je bio **${nextNum}**. Kraj igre! Ukupno bodova: **${gameData.score}**`).catch(() => {});
      }
      return;
    }
  }

  // Get guild prefix
  const guildPrefix = message.guild ? db.getGuild(message.guild.id).prefix : "!";
  if (!message.content.startsWith(guildPrefix)) return;

  // Parse command
  const args = message.content.slice(guildPrefix.length).trim().split(/\s+/);
  const commandName = args.shift()?.toLowerCase();
  if (!commandName) return;

  // Find command
  const command = commands.get(commandName) ?? Array.from(commands.values()).find(c => c.aliases?.includes(commandName));

  if (!command) {
    // Check custom commands
    if (message.guild) {
      const guildData = db.getGuild(message.guild.id);
      const customResponse = guildData.customCommands[commandName];
      if (customResponse) {
        message.channel.send(customResponse).catch(() => {});
        return;
      }
    }
    return;
  }

  // Check disabled commands
  if (message.guild) {
    const guildData = db.getGuild(message.guild.id);
    if (guildData.disabledCommands.includes(command.name)) return;
    if (guildData.maintenance && command.category !== "admin") return;
  }

  // Guild only check
  if (command.guildOnly && !message.guild) {
    message.reply("❌ Ova komanda se može koristiti samo na serveru.").catch(() => {});
    return;
  }

  // Owner only check
  if (command.ownerOnly) {
    const owners = (process.env["OWNER_IDS"] ?? "").split(",").filter(Boolean);
    if (!owners.includes(message.author.id)) {
      message.reply("❌ Ova komanda je samo za vlasnika bota.").catch(() => {});
      return;
    }
  }

  // Check permissions
  if (command.permissions && message.guild && message.member) {
    const missing = command.permissions.filter(p => !message.member!.permissions.has(p));
    if (missing.length) {
      message.reply(`❌ Nemaš potrebne permisije: **${missing.join(", ")}**`).catch(() => {});
      return;
    }
  }

  // Cooldown check
  if (command.cooldown) {
    const remaining = db.checkCooldown(command.name, message.author.id, command.cooldown);
    if (remaining > 0) {
      message.reply(`⏳ Sačekaj još **${remaining}s** da koristiš \`${command.name}\`.`).catch(() => {});
      return;
    }
  }

  // Build context
  const ctx: CommandContext = {
    type: "prefix",
    message,
    args,
    guild: message.guild,
    channel: message.channel.isTextBased() ? message.channel as any : null,
    member: message.member,
    user: message.author,
    reply: async (options) => {
      await message.reply(options as any).catch(() => {});
    },
    send: async (options) => {
      return message.channel.send(options as any).catch(() => {}) as any;
    },
  };

  try {
    await command.execute(ctx);
  } catch (err) {
    console.error(`Error executing ${command.name}:`, err);
    message.reply("❌ Greška pri izvršavanju komande.").catch(() => {});
  }
}
