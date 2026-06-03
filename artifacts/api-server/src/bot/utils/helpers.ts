import type { Guild, GuildMember, Role, TextChannel } from "discord.js";
import { PermissionFlagsBits } from "discord.js";
import { db } from "./storage.js";

export function isMod(member: GuildMember): boolean {
  const guildData = db.getGuild(member.guild.id);
  if (member.permissions.has(PermissionFlagsBits.ManageMessages)) return true;
  if (guildData.modRole && member.roles.cache.has(guildData.modRole)) return true;
  if (guildData.adminRole && member.roles.cache.has(guildData.adminRole)) return true;
  return false;
}

export function isAdmin(member: GuildMember): boolean {
  const guildData = db.getGuild(member.guild.id);
  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;
  if (guildData.adminRole && member.roles.cache.has(guildData.adminRole)) return true;
  return false;
}

export function parseDuration(str: string): number | null {
  const match = str.match(/^(\d+)(s|m|h|d|w)$/i);
  if (!match) return null;
  const n = parseInt(match[1]!);
  const unit = match[2]!.toLowerCase();
  const map: Record<string, number> = { s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000 };
  return n * map[unit]!;
}

export function generateId(): string {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

export async function getMember(guild: Guild, query: string): Promise<GuildMember | null> {
  const id = query.replace(/[<@!>]/g, "");
  try {
    return await guild.members.fetch(id);
  } catch {
    return null;
  }
}

export async function getRole(guild: Guild, query: string): Promise<Role | null> {
  const id = query.replace(/[<@&>]/g, "");
  return guild.roles.cache.get(id) ?? guild.roles.cache.find(r => r.name.toLowerCase() === query.toLowerCase()) ?? null;
}

export function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function msToTime(ms: number): string {
  const s = Math.floor(ms / 1000) % 60;
  const m = Math.floor(ms / 60000) % 60;
  const h = Math.floor(ms / 3600000);
  return [h, m, s].filter((v, i) => v > 0 || i > 0).map(v => String(v).padStart(2, "0")).join(":");
}

export const OWNERS = (process.env["OWNER_IDS"] ?? "").split(",").filter(Boolean);

export function isOwner(userId: string): boolean {
  return OWNERS.includes(userId);
}

export const SHOP_ITEMS: Array<{ name: string; price: number; description: string }> = [
  { name: "Fishing Rod", price: 500, description: "Bolja šansa pri ribolovu (+25% kovanica)" },
  { name: "Pickaxe", price: 800, description: "Poboljšano kopanje (+30% kovanica)" },
  { name: "Hunting Rifle", price: 1000, description: "Bolja lovina (+40% kovanica)" },
  { name: "Shield", price: 1500, description: "Zaštita od krađe (-50% izgubljenih kovanica)" },
  { name: "Lucky Charm", price: 2000, description: "+10% na sve zarade" },
  { name: "VIP Badge", price: 5000, description: "Posebna VIP oznaka na profilu" },
  { name: "Mystery Box", price: 3000, description: "Nasumična nagrada (500-10000 kovanica)" },
  { name: "Double XP", price: 2500, description: "2x XP na 1 sat" },
  { name: "Bank Upgrade", price: 10000, description: "+5000 kapacitet banke" },
  { name: "Work Boost", price: 1500, description: "+50% zarade pri radu" },
];
