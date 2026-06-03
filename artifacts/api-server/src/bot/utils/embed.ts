import { EmbedBuilder, type ColorResolvable } from "discord.js";

export const Colors = {
  primary: 0x5865F2 as ColorResolvable,
  success: 0x57F287 as ColorResolvable,
  warning: 0xFEE75C as ColorResolvable,
  error: 0xED4245 as ColorResolvable,
  info: 0x5865F2 as ColorResolvable,
  economy: 0xF1C40F as ColorResolvable,
  fun: 0xFF6B6B as ColorResolvable,
  music: 0x1DB954 as ColorResolvable,
  mod: 0xFF4500 as ColorResolvable,
  xp: 0xA855F7 as ColorResolvable,
  social: 0xFF69B4 as ColorResolvable,
  game: 0x00CED1 as ColorResolvable,
};

export function successEmbed(title: string, description?: string) {
  const e = new EmbedBuilder().setColor(Colors.success).setTitle(`✅ ${title}`);
  if (description) e.setDescription(description);
  return e;
}

export function errorEmbed(title: string, description?: string) {
  const e = new EmbedBuilder().setColor(Colors.error).setTitle(`❌ ${title}`);
  if (description) e.setDescription(description);
  return e;
}

export function infoEmbed(title: string, description?: string) {
  const e = new EmbedBuilder().setColor(Colors.primary).setTitle(`ℹ️ ${title}`);
  if (description) e.setDescription(description);
  return e;
}

export function warningEmbed(title: string, description?: string) {
  const e = new EmbedBuilder().setColor(Colors.warning).setTitle(`⚠️ ${title}`);
  if (description) e.setDescription(description);
  return e;
}

export function baseEmbed(color: ColorResolvable = Colors.primary) {
  return new EmbedBuilder().setColor(color).setTimestamp();
}

export function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}d ${h % 24}h ${m % 60}m`;
  if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`;
  if (m > 0) return `${m}m ${s % 60}s`;
  return `${s}s`;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

export function progressBar(current: number, max: number, length = 10): string {
  const filled = Math.round((current / max) * length);
  const empty = length - filled;
  return "█".repeat(filled) + "░".repeat(empty);
}

export function randomColor(): ColorResolvable {
  return `#${Math.floor(Math.random() * 0xFFFFFF).toString(16).padStart(6, "0")}` as ColorResolvable;
}

export function truncate(str: string, max = 1024): string {
  return str.length > max ? str.slice(0, max - 3) + "..." : str;
}
