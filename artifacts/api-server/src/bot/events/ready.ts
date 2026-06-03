import type { Client } from "discord.js";
import { ActivityType } from "discord.js";

const activities = [
  { name: "500+ komandi | !help", type: ActivityType.Playing },
  { name: "Servere | !info", type: ActivityType.Watching },
  { name: "Music | !play", type: ActivityType.Listening },
  { name: "Discord.js v14", type: ActivityType.Playing },
  { name: "tvoj server", type: ActivityType.Watching },
];

let activityIndex = 0;

export function onReady(client: Client) {
  console.log(`✅ Bot online kao ${client.user?.tag}`);
  console.log(`📊 Servera: ${client.guilds.cache.size}`);
  console.log(`👥 Korisnika: ${client.users.cache.size}`);

  const setActivity = () => {
    const activity = activities[activityIndex % activities.length]!;
    client.user?.setPresence({
      status: "online",
      activities: [{ name: activity.name, type: activity.type }],
    });
    activityIndex++;
  };

  setActivity();
  setInterval(setActivity, 30000);
}
