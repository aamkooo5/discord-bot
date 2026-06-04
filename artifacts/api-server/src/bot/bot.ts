import { Client, GatewayIntentBits, Partials, Collection } from "discord.js";
import type { BotCommand } from "./types.js";

import readyEvent from "./events/ready.js";
import messageCreateEvent from "./events/messageCreate.js";
import interactionCreateEvent from "./events/interactionCreate.js";

import moderationCommands from "./commands/moderation/index.js";
import funCommands from "./commands/fun/index.js";
import economyCommands from "./commands/economy/index.js";
import gamesCommands from "./commands/games/index.js";
import musicCommands from "./commands/music/index.js";
import utilityCommands from "./commands/utility/index.js";
import levelingCommands from "./commands/leveling/index.js";
import pollsCommands from "./commands/polls/index.js";
import welcomeCommands from "./commands/welcome/index.js";
import logsCommands from "./commands/logs/index.js";
import ticketsCommands from "./commands/tickets/index.js";
import imagesCommands from "./commands/images/index.js";
import socialCommands from "./commands/social/index.js";
import infoCommands from "./commands/info/index.js";
import adminCommands from "./commands/admin/index.js";

const allCommandArrays: BotCommand[][] = [
  moderationCommands,
  funCommands,
  economyCommands,
  gamesCommands,
  musicCommands,
  utilityCommands,
  levelingCommands,
  pollsCommands,
  welcomeCommands,
  logsCommands,
  ticketsCommands,
  imagesCommands,
  socialCommands,
  infoCommands,
  adminCommands,
];

export function createBot(): Client {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.GuildMessageReactions,
      GatewayIntentBits.GuildVoiceStates,
      GatewayIntentBits.GuildPresences,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.DirectMessages,
    ],
    partials: [Partials.Channel, Partials.Message, Partials.Reaction],
  });

  // ─── Build command map ─────────────────────────────────────────────────────
  const commands = new Map<string, BotCommand>();
  let total = 0;
  for (const arr of allCommandArrays) {
    for (const cmd of arr) {
      commands.set(cmd.name, cmd);
      total++;
    }
  }

  // Expose commands on client for use in help command
  (client as any).botCommands = commands;

  console.log(`📦 Učitano ${total} komandi u ${allCommandArrays.length} kategorija`);

  // ─── Register events ───────────────────────────────────────────────────────
  readyEvent(client);
  messageCreateEvent(client, commands);
  interactionCreateEvent(client, commands);

  // ─── Error handling ────────────────────────────────────────────────────────
  client.on("error", (err) => console.error("[CLIENT ERROR]", err));
  client.on("warn", (msg) => console.warn("[CLIENT WARN]", msg));
  process.on("unhandledRejection", (err) => console.error("[UNHANDLED]", err));

  return client;
}

export async function startBot(): Promise<void> {
  const token = process.env.DISCORD_TOKEN;
  if (!token) {
    console.error("❌ DISCORD_TOKEN nije postavljen!");
    process.exit(1);
  }

  const client = createBot();

  await client.login(token);
}
