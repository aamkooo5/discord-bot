import {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
} from "discord.js";
import type { BotCommand } from "./types.js";
import { onReady } from "./events/ready.js";
import { onMessageCreate } from "./events/messageCreate.js";
import { onInteractionCreate } from "./events/interactionCreate.js";

// Import all command categories
import moderationCommands from "./commands/moderation/index.js";
import funCommands from "./commands/fun/index.js";
import economyCommands from "./commands/economy/index.js";
import gamesCommands from "./commands/games/index.js";
import utilityCommands from "./commands/utility/index.js";
import musicCommands from "./commands/music/index.js";
import levelingCommands from "./commands/leveling/index.js";
import pollsCommands from "./commands/polls/index.js";
import welcomeCommands from "./commands/welcome/index.js";
import logsCommands from "./commands/logs/index.js";
import ticketsCommands from "./commands/tickets/index.js";
import imagesCommands from "./commands/images/index.js";
import socialCommands from "./commands/social/index.js";
import infoCommands from "./commands/info/index.js";
import adminCommands from "./commands/admin/index.js";

const TOKEN = process.env["DISCORD_TOKEN"];
if (!TOKEN) throw new Error("DISCORD_TOKEN env variable not set");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

// Build command map
const commands = new Map<string, BotCommand>();

const allCommands: BotCommand[] = [
  ...moderationCommands,
  ...funCommands,
  ...economyCommands,
  ...gamesCommands,
  ...utilityCommands,
  ...musicCommands,
  ...levelingCommands,
  ...pollsCommands,
  ...welcomeCommands,
  ...logsCommands,
  ...ticketsCommands,
  ...imagesCommands,
  ...socialCommands,
  ...infoCommands,
  ...adminCommands,
];

for (const cmd of allCommands) {
  commands.set(cmd.name, cmd);
  if (cmd.aliases) {
    for (const alias of cmd.aliases) {
      commands.set(alias, cmd);
    }
  }
}

console.log(`📦 Učitano ${allCommands.length} komandi`);

// Events
client.once("ready", () => onReady(client));

client.on("messageCreate", (message) =>
  onMessageCreate(message, commands)
);

client.on("interactionCreate", (interaction) =>
  onInteractionCreate(interaction, commands)
);

client.on("guildMemberAdd", async (member) => {
  const { db } = await import("./utils/storage.js");
  const guildData = db.getGuild(member.guild.id);

  // Auto-role
  for (const roleId of guildData.autoRoles) {
    try {
      await member.roles.add(roleId);
    } catch {}
  }

  // Welcome message
  if (guildData.welcomeEnabled && guildData.welcomeChannel) {
    const channel = member.guild.channels.cache.get(guildData.welcomeChannel);
    if (channel?.isTextBased()) {
      const msg = guildData.welcomeMessage
        .replace("{user}", `<@${member.id}>`)
        .replace("{username}", member.user.username)
        .replace("{server}", member.guild.name)
        .replace("{count}", `${member.guild.memberCount}`);
      (channel as any).send({ content: msg }).catch(() => {});
    }
  }
});

client.on("guildMemberRemove", async (member) => {
  const { db } = await import("./utils/storage.js");
  const guildData = db.getGuild(member.guild.id);

  if (guildData.goodbyeEnabled && guildData.goodbyeChannel) {
    const channel = member.guild.channels.cache.get(guildData.goodbyeChannel);
    if (channel?.isTextBased()) {
      const msg = guildData.goodbyeMessage
        .replace("{user}", member.user.tag)
        .replace("{username}", member.user.username)
        .replace("{server}", member.guild.name)
        .replace("{count}", `${member.guild.memberCount}`);
      (channel as any).send({ content: msg }).catch(() => {});
    }
  }
});

client.on("messageDelete", async (message) => {
  if (message.author?.bot) return;
  const { db } = await import("./utils/storage.js");
  if (!message.guild) return;
  const guildData = db.getGuild(message.guild.id);
  if (!guildData.logChannel) return;
  const logChannel = message.guild.channels.cache.get(guildData.logChannel);
  if (!logChannel?.isTextBased()) return;
  const { EmbedBuilder } = await import("discord.js");
  const { Colors } = await import("./utils/embed.js");
  (logChannel as any).send({
    embeds: [new EmbedBuilder()
      .setColor(Colors.error)
      .setTitle("🗑️ Poruka Obrisana")
      .addFields(
        { name: "Kanal", value: `<#${message.channel.id}>`, inline: true },
        { name: "Autor", value: message.author?.tag ?? "Nepoznat", inline: true },
        { name: "Sadržaj", value: message.content?.slice(0, 500) || "*[Media/Embed]*" },
      )
      .setTimestamp()],
  }).catch(() => {});
});

client.on("messageUpdate", async (oldMessage, newMessage) => {
  if (oldMessage.author?.bot || oldMessage.content === newMessage.content) return;
  const { db } = await import("./utils/storage.js");
  if (!oldMessage.guild) return;
  const guildData = db.getGuild(oldMessage.guild.id);
  if (!guildData.logChannel) return;
  const logChannel = oldMessage.guild.channels.cache.get(guildData.logChannel);
  if (!logChannel?.isTextBased()) return;
  const { EmbedBuilder } = await import("discord.js");
  const { Colors } = await import("./utils/embed.js");
  (logChannel as any).send({
    embeds: [new EmbedBuilder()
      .setColor(Colors.warning)
      .setTitle("✏️ Poruka Izmijenjena")
      .setURL(newMessage.url)
      .addFields(
        { name: "Autor", value: oldMessage.author?.tag ?? "Nepoznat", inline: true },
        { name: "Kanal", value: `<#${oldMessage.channel.id}>`, inline: true },
        { name: "Staro", value: oldMessage.content?.slice(0, 400) || "*[brisano]*" },
        { name: "Novo", value: newMessage.content?.slice(0, 400) || "*[brisano]*" },
      )
      .setTimestamp()],
  }).catch(() => {});
});

client.on("guildMemberUpdate", async (oldMember, newMember) => {
  const { db } = await import("./utils/storage.js");
  const guildData = db.getGuild(newMember.guild.id);
  if (!guildData.logChannel) return;
  const logChannel = newMember.guild.channels.cache.get(guildData.logChannel);
  if (!logChannel?.isTextBased()) return;
  const { EmbedBuilder } = await import("discord.js");
  const { Colors } = await import("./utils/embed.js");

  // Role changes
  const addedRoles = newMember.roles.cache.filter(r => !oldMember.roles.cache.has(r.id));
  const removedRoles = oldMember.roles.cache.filter(r => !newMember.roles.cache.has(r.id));

  if (addedRoles.size || removedRoles.size) {
    const embed = new EmbedBuilder().setColor(Colors.info).setTitle("🏷️ Role Promijenjene")
      .addFields({ name: "Korisnik", value: newMember.user.tag, inline: true });
    if (addedRoles.size) embed.addFields({ name: "Dodane", value: addedRoles.map(r => r.name).join(", "), inline: true });
    if (removedRoles.size) embed.addFields({ name: "Uklonjene", value: removedRoles.map(r => r.name).join(", "), inline: true });
    (logChannel as any).send({ embeds: [embed.setTimestamp()] }).catch(() => {});
  }

  // Nickname change
  if (oldMember.displayName !== newMember.displayName) {
    (logChannel as any).send({
      embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("📝 Nadimak Promijenjen")
        .addFields(
          { name: "Korisnik", value: newMember.user.tag },
          { name: "Staro", value: oldMember.displayName, inline: true },
          { name: "Novo", value: newMember.displayName, inline: true },
        ).setTimestamp()],
    }).catch(() => {});
  }
});

client.on("voiceStateUpdate", async (oldState, newState) => {
  const { db } = await import("./utils/storage.js");
  if (!oldState.guild) return;
  const guildData = db.getGuild(oldState.guild.id);
  if (!guildData.logChannel) return;
  const logChannel = oldState.guild.channels.cache.get(guildData.logChannel);
  if (!logChannel?.isTextBased()) return;
  const { EmbedBuilder } = await import("discord.js");
  const { Colors } = await import("./utils/embed.js");

  const member = newState.member ?? oldState.member;
  if (!member) return;

  let action = "";
  if (!oldState.channel && newState.channel) action = `📥 Ušao/la u **${newState.channel.name}**`;
  else if (oldState.channel && !newState.channel) action = `📤 Izašao/la iz **${oldState.channel.name}**`;
  else if (oldState.channel && newState.channel && oldState.channel.id !== newState.channel.id) action = `🔀 Prešao/la iz **${oldState.channel.name}** u **${newState.channel.name}**`;

  if (action) {
    (logChannel as any).send({
      embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🎤 Glasovni Kanal").setDescription(`**${member.user.tag}**: ${action}`).setTimestamp()],
    }).catch(() => {});
  }
});

client.on("guildBanAdd", async (ban) => {
  const { db } = await import("./utils/storage.js");
  const guildData = db.getGuild(ban.guild.id);
  if (!guildData.logChannel) return;
  const logChannel = ban.guild.channels.cache.get(guildData.logChannel);
  if (!logChannel?.isTextBased()) return;
  const { EmbedBuilder } = await import("discord.js");
  const { Colors } = await import("./utils/embed.js");
  (logChannel as any).send({
    embeds: [new EmbedBuilder().setColor(Colors.error).setTitle("🔨 Korisnik Banovan")
      .addFields({ name: "Korisnik", value: ban.user.tag }, { name: "ID", value: ban.user.id }, { name: "Razlog", value: ban.reason ?? "Nije naveden" })
      .setTimestamp()],
  }).catch(() => {});
});

client.on("guildBanRemove", async (ban) => {
  const { db } = await import("./utils/storage.js");
  const guildData = db.getGuild(ban.guild.id);
  if (!guildData.logChannel) return;
  const logChannel = ban.guild.channels.cache.get(guildData.logChannel);
  if (!logChannel?.isTextBased()) return;
  const { EmbedBuilder } = await import("discord.js");
  const { Colors } = await import("./utils/embed.js");
  (logChannel as any).send({
    embeds: [new EmbedBuilder().setColor(Colors.success).setTitle("✅ Ban Uklonjen")
      .addFields({ name: "Korisnik", value: ban.user.tag })
      .setTimestamp()],
  }).catch(() => {});
});

client.on("error", (err) => console.error("Discord client error:", err));
client.on("warn", (msg) => console.warn("Discord warning:", msg));

process.on("unhandledRejection", (err) => console.error("Unhandled rejection:", err));
process.on("uncaughtException", (err) => console.error("Uncaught exception:", err));

client.login(TOKEN);
console.log("🚀 Bot se pokreće...");
