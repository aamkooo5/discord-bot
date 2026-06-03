import type { EconomyData, GuildData, GiveawayData, TicketData, PollData } from "../types.js";

const users = new Map<string, EconomyData>();
const guilds = new Map<string, GuildData>();
const giveaways = new Map<string, GiveawayData>();
const tickets = new Map<string, TicketData[]>();
const polls = new Map<string, PollData>();
const cooldowns = new Map<string, Map<string, number>>();
const afkUsers = new Map<string, { reason: string; since: number }>();
const reminders = new Map<string, { message: string; time: number; channelId: string }[]>();
const customCommands = new Map<string, Map<string, string>>();
const mutedUsers = new Map<string, Map<string, { until: number | null; reason: string }>>();

function defaultUser(): EconomyData {
  return {
    wallet: 0, bank: 500, xp: 0, level: 0, inventory: [],
    lastDaily: 0, lastWeekly: 0, lastMonthly: 0, lastWork: 0,
    lastCrime: 0, lastHunt: 0, lastFish: 0, lastMine: 0,
    warnings: [], notes: [], xpEnabled: true,
  };
}

function defaultGuild(): GuildData {
  return {
    prefix: "!", muteRole: null, modRole: null, adminRole: null,
    logChannel: null, welcomeChannel: null, goodbyeChannel: null,
    welcomeMessage: "Welcome {user} to {server}!",
    goodbyeMessage: "{user} left {server}.",
    welcomeEnabled: false, goodbyeEnabled: false, autoRoles: [],
    ticketCategory: null, ticketLog: null, rankChannel: null,
    rankEnabled: true, disabledCommands: [], levelRoles: {},
    xpRate: 1, xpIgnoreChannels: [], xpIgnoreRoles: [],
    customCommands: {}, maintenance: false, language: "sr",
  };
}

export const db = {
  getUser(userId: string): EconomyData {
    if (!users.has(userId)) users.set(userId, defaultUser());
    return users.get(userId)!;
  },
  setUser(userId: string, data: Partial<EconomyData>) {
    const u = this.getUser(userId);
    users.set(userId, { ...u, ...data });
  },
  getGuild(guildId: string): GuildData {
    if (!guilds.has(guildId)) guilds.set(guildId, defaultGuild());
    return guilds.get(guildId)!;
  },
  setGuild(guildId: string, data: Partial<GuildData>) {
    const g = this.getGuild(guildId);
    guilds.set(guildId, { ...g, ...data });
  },
  getGiveaway(id: string): GiveawayData | undefined { return giveaways.get(id); },
  setGiveaway(id: string, data: GiveawayData) { giveaways.set(id, data); },
  deleteGiveaway(id: string) { giveaways.delete(id); },
  getAllGiveaways(): GiveawayData[] { return Array.from(giveaways.values()); },
  getTickets(guildId: string): TicketData[] { return tickets.get(guildId) ?? []; },
  addTicket(guildId: string, ticket: TicketData) {
    const t = this.getTickets(guildId);
    tickets.set(guildId, [...t, ticket]);
  },
  updateTicket(guildId: string, ticketId: string, data: Partial<TicketData>) {
    const t = this.getTickets(guildId).map(tk => tk.id === ticketId ? { ...tk, ...data } : tk);
    tickets.set(guildId, t);
  },
  getPoll(id: string): PollData | undefined { return polls.get(id); },
  setPoll(id: string, data: PollData) { polls.set(id, data); },
  deletePoll(id: string) { polls.delete(id); },
  getAllPolls(): PollData[] { return Array.from(polls.values()); },
  getAfk(userId: string) { return afkUsers.get(userId); },
  setAfk(userId: string, reason: string) { afkUsers.set(userId, { reason, since: Date.now() }); },
  removeAfk(userId: string) { afkUsers.delete(userId); },
  getMuted(guildId: string, userId: string) {
    return mutedUsers.get(guildId)?.get(userId);
  },
  setMuted(guildId: string, userId: string, data: { until: number | null; reason: string }) {
    if (!mutedUsers.has(guildId)) mutedUsers.set(guildId, new Map());
    mutedUsers.get(guildId)!.set(userId, data);
  },
  removeMuted(guildId: string, userId: string) {
    mutedUsers.get(guildId)?.delete(userId);
  },
  getLeaderboard(guildId: string): Array<{ userId: string; data: EconomyData }> {
    return Array.from(users.entries())
      .map(([userId, data]) => ({ userId, data }))
      .sort((a, b) => (b.data.xp + b.data.level * 1000) - (a.data.xp + a.data.level * 1000))
      .slice(0, 10);
  },
  getRichLeaderboard(): Array<{ userId: string; data: EconomyData }> {
    return Array.from(users.entries())
      .map(([userId, data]) => ({ userId, data }))
      .sort((a, b) => (b.data.wallet + b.data.bank) - (a.data.wallet + a.data.bank))
      .slice(0, 10);
  },
  checkCooldown(commandName: string, userId: string, seconds: number): number {
    if (!cooldowns.has(commandName)) cooldowns.set(commandName, new Map());
    const now = Date.now();
    const map = cooldowns.get(commandName)!;
    const last = map.get(userId) ?? 0;
    const remaining = last + seconds * 1000 - now;
    if (remaining > 0) return Math.ceil(remaining / 1000);
    map.set(userId, now);
    return 0;
  },
  addXp(userId: string, amount: number): { leveled: boolean; newLevel: number } {
    const u = this.getUser(userId);
    u.xp += amount;
    const xpNeeded = (u.level + 1) * 100;
    if (u.xp >= xpNeeded) {
      u.level++;
      u.xp -= xpNeeded;
      users.set(userId, u);
      return { leveled: true, newLevel: u.level };
    }
    users.set(userId, u);
    return { leveled: false, newLevel: u.level };
  },
  addReminder(userId: string, message: string, time: number, channelId: string) {
    if (!reminders.has(userId)) reminders.set(userId, []);
    reminders.get(userId)!.push({ message, time, channelId });
  },
  getReminders(userId: string) { return reminders.get(userId) ?? []; },
};
