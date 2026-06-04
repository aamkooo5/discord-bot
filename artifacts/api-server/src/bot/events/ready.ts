import { Client, ActivityType } from "discord.js";

export default function readyEvent(client: Client) {
  client.once("ready", () => {
    const tag = client.user?.tag ?? "Bot";
    const guilds = client.guilds.cache.size;
    const users = client.guilds.cache.reduce((a, g) => a + g.memberCount, 0);

    console.log(`\n✅ Bot spreman! Prijavljen kao: ${tag}`);
    console.log(`📊 Serveri: ${guilds} | Korisnici: ${users}`);
    console.log(`⏰ Prijavljen: ${new Date().toLocaleString("bs-BA")}\n`);

    const statuses = [
      { name: `${guilds} servera`, type: ActivityType.Watching },
      { name: `${users} korisnika`, type: ActivityType.Watching },
      { name: "!help | discord.js v14", type: ActivityType.Playing },
      { name: "Vaše komande", type: ActivityType.Listening },
    ];

    let i = 0;
    const update = () => {
      const s = statuses[i % statuses.length];
      client.user?.setPresence({ activities: [s], status: "online" });
      i++;
    };

    update();
    setInterval(update, 30_000);
  });
}
