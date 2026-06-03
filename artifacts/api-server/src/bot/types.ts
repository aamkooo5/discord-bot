import type {
  Message,
  ChatInputCommandInteraction,
  Guild,
  GuildMember,
  User,
  TextChannel,
  SlashCommandBuilder,
  SlashCommandSubcommandsOnlyBuilder,
  PermissionResolvable,
  MessageCreateOptions,
  InteractionReplyOptions,
  EmbedBuilder,
} from "discord.js";

export interface CommandContext {
  type: "prefix" | "slash";
  message?: Message;
  interaction?: ChatInputCommandInteraction;
  args: string[];
  guild: Guild | null;
  channel: TextChannel | null;
  member: GuildMember | null;
  user: User;
  reply: (
    options: string | MessageCreateOptions | InteractionReplyOptions
  ) => Promise<void>;
  send: (options: string | MessageCreateOptions) => Promise<Message | void>;
}

export interface BotCommand {
  name: string;
  description: string;
  aliases?: string[];
  category: string;
  usage?: string;
  examples?: string[];
  permissions?: PermissionResolvable[];
  botPermissions?: PermissionResolvable[];
  cooldown?: number;
  guildOnly?: boolean;
  ownerOnly?: boolean;
  execute: (ctx: CommandContext) => Promise<void>;
  slashData?:
    | SlashCommandBuilder
    | SlashCommandSubcommandsOnlyBuilder
    | Omit<SlashCommandBuilder, "addSubcommand" | "addSubcommandGroup">;
}

export interface EconomyData {
  wallet: number;
  bank: number;
  xp: number;
  level: number;
  inventory: string[];
  lastDaily: number;
  lastWeekly: number;
  lastMonthly: number;
  lastWork: number;
  lastCrime: number;
  lastHunt: number;
  lastFish: number;
  lastMine: number;
  warnings: Warning[];
  notes: string[];
  xpEnabled: boolean;
}

export interface Warning {
  id: string;
  reason: string;
  moderator: string;
  timestamp: number;
}

export interface GuildData {
  prefix: string;
  muteRole: string | null;
  modRole: string | null;
  adminRole: string | null;
  logChannel: string | null;
  welcomeChannel: string | null;
  goodbyeChannel: string | null;
  welcomeMessage: string;
  goodbyeMessage: string;
  welcomeEnabled: boolean;
  goodbyeEnabled: boolean;
  autoRoles: string[];
  ticketCategory: string | null;
  ticketLog: string | null;
  rankChannel: string | null;
  rankEnabled: boolean;
  disabledCommands: string[];
  levelRoles: Record<number, string>;
  xpRate: number;
  xpIgnoreChannels: string[];
  xpIgnoreRoles: string[];
  customCommands: Record<string, string>;
  maintenance: boolean;
  language: string;
}

export interface GiveawayData {
  id: string;
  channelId: string;
  messageId: string;
  prize: string;
  winnersCount: number;
  endTime: number;
  hostedBy: string;
  entries: string[];
  ended: boolean;
  paused: boolean;
}

export interface TicketData {
  id: string;
  channelId: string;
  userId: string;
  claimedBy: string | null;
  closed: boolean;
  reason: string;
  createdAt: number;
}

export interface PollData {
  id: string;
  question: string;
  options: string[];
  votes: Record<number, string[]>;
  channelId: string;
  messageId: string;
  createdBy: string;
  endsAt: number | null;
  ended: boolean;
}
