/**
 * Registruje slash komande na Discord API.
 * Pokretanje: npx tsx src/bot/deploy.ts
 *
 * Za globalne komande (sve servere, do 1h kašnjenja):
 *   DEPLOY_GLOBAL=true npx tsx src/bot/deploy.ts
 *
 * Za testni server (odmah):
 *   GUILD_ID=<id> npx tsx src/bot/deploy.ts
 */

import { REST, Routes, SlashCommandBuilder } from "discord.js";
import type { BotCommand } from "./types.js";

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

async function deploy() {
  const token = process.env.DISCORD_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;

  if (!token || !clientId) {
    console.error("❌ DISCORD_TOKEN i DISCORD_CLIENT_ID moraju biti postavljeni!");
    process.exit(1);
  }

  const slashCommands: object[] = [];

  for (const arr of allCommandArrays) {
    for (const cmd of arr) {
      if (cmd.slashData) {
        slashCommands.push(cmd.slashData.toJSON());
      }
    }
  }

  console.log(`📤 Registrovanje ${slashCommands.length} slash komandi...`);

  const rest = new REST({ version: "10" }).setToken(token);

  try {
    const guildId = process.env.GUILD_ID;
    const global = process.env.DEPLOY_GLOBAL === "true";

    if (guildId && !global) {
      // Guild-specific (instant)
      await rest.put(Routes.applicationGuildCommands(clientId, guildId), {
        body: slashCommands,
      });
      console.log(`✅ Slash komande registrovane na server: ${guildId}`);
    } else {
      // Global (up to 1h propagation)
      await rest.put(Routes.applicationCommands(clientId), {
        body: slashCommands,
      });
      console.log("✅ Globalne slash komande registrovane (do 1h propagacija)");
    }
  } catch (err) {
    console.error("❌ Greška pri registraciji:", err);
    process.exit(1);
  }
}

deploy();
