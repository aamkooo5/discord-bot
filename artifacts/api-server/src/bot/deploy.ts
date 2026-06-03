import { REST, Routes, SlashCommandBuilder } from "discord.js";

const TOKEN = process.env["DISCORD_TOKEN"];
const CLIENT_ID = process.env["DISCORD_CLIENT_ID"];

if (!TOKEN || !CLIENT_ID) {
  throw new Error("DISCORD_TOKEN i DISCORD_CLIENT_ID su potrebni!");
}

const commands = [
  new SlashCommandBuilder().setName("ping").setDescription("Prikazuje latency bota"),
  new SlashCommandBuilder().setName("help").setDescription("Lista komandi").addStringOption(o => o.setName("kategorija").setDescription("Kategorija komandi")),
  new SlashCommandBuilder().setName("serverinfo").setDescription("Informacije o serveru"),
  new SlashCommandBuilder().setName("userinfo").setDescription("Informacije o korisniku").addUserOption(o => o.setName("korisnik").setDescription("Korisnik")),
  new SlashCommandBuilder().setName("avatar").setDescription("Avatar korisnika").addUserOption(o => o.setName("korisnik").setDescription("Korisnik")),
  new SlashCommandBuilder().setName("balance").setDescription("Prikazuje stanje novčanika").addUserOption(o => o.setName("korisnik").setDescription("Korisnik")),
  new SlashCommandBuilder().setName("daily").setDescription("Dnevna nagrada"),
  new SlashCommandBuilder().setName("weekly").setDescription("Sedmična nagrada"),
  new SlashCommandBuilder().setName("work").setDescription("Ide na posao"),
  new SlashCommandBuilder().setName("slots").setDescription("Slot mašina").addIntegerOption(o => o.setName("ulog").setDescription("Iznos uloga").setRequired(true).setMinValue(10)),
  new SlashCommandBuilder().setName("blackjack").setDescription("Igra Blackjack").addIntegerOption(o => o.setName("ulog").setDescription("Iznos uloga").setRequired(true).setMinValue(10)),
  new SlashCommandBuilder().setName("rank").setDescription("Prikazuje rank").addUserOption(o => o.setName("korisnik").setDescription("Korisnik")),
  new SlashCommandBuilder().setName("8ball").setDescription("Čarobna kugla").addStringOption(o => o.setName("pitanje").setDescription("Tvoje pitanje").setRequired(true)),
  new SlashCommandBuilder().setName("coinflip").setDescription("Baca novčić"),
  new SlashCommandBuilder().setName("meme").setDescription("Slučajni meme"),
  new SlashCommandBuilder().setName("joke").setDescription("Slučajan vic"),
  new SlashCommandBuilder().setName("trivia").setDescription("Trivia pitanje"),
  new SlashCommandBuilder().setName("cat").setDescription("Slika mačke"),
  new SlashCommandBuilder().setName("dog").setDescription("Slika psa"),
  new SlashCommandBuilder().setName("hug").setDescription("Zagrli korisnika").addUserOption(o => o.setName("korisnik").setDescription("Korisnik").setRequired(true)),
  new SlashCommandBuilder().setName("ban").setDescription("Banuje korisnika").addUserOption(o => o.setName("korisnik").setDescription("Korisnik").setRequired(true)).addStringOption(o => o.setName("razlog").setDescription("Razlog")),
  new SlashCommandBuilder().setName("kick").setDescription("Izbacuje korisnika").addUserOption(o => o.setName("korisnik").setDescription("Korisnik").setRequired(true)).addStringOption(o => o.setName("razlog").setDescription("Razlog")),
  new SlashCommandBuilder().setName("warn").setDescription("Upozorava korisnika").addUserOption(o => o.setName("korisnik").setDescription("Korisnik").setRequired(true)).addStringOption(o => o.setName("razlog").setDescription("Razlog").setRequired(true)),
  new SlashCommandBuilder().setName("purge").setDescription("Briše poruke").addIntegerOption(o => o.setName("broj").setDescription("Broj poruka (1-100)").setRequired(true).setMinValue(1).setMaxValue(100)),
  new SlashCommandBuilder().setName("play").setDescription("Pušta muziku").addStringOption(o => o.setName("naziv").setDescription("Naziv pjesme ili link").setRequired(true)),
  new SlashCommandBuilder().setName("skip").setDescription("Preskače pjesmu"),
  new SlashCommandBuilder().setName("queue").setDescription("Prikazuje red pjesama"),
  new SlashCommandBuilder().setName("nowplaying").setDescription("Trenutna pjesma"),
  new SlashCommandBuilder().setName("volume").setDescription("Glasnoća").addIntegerOption(o => o.setName("glasnoca").setDescription("0-100").setRequired(true).setMinValue(0).setMaxValue(100)),
  new SlashCommandBuilder().setName("ticket").setDescription("Otvara tiket za podršku").addStringOption(o => o.setName("razlog").setDescription("Razlog")),
  new SlashCommandBuilder().setName("giveaway").setDescription("Kreira nagradnu igru").addStringOption(o => o.setName("nagrada").setDescription("Nagrada").setRequired(true)).addStringOption(o => o.setName("trajanje").setDescription("Trajanje (1h, 2d)").setRequired(true)).addIntegerOption(o => o.setName("pobjednici").setDescription("Broj pobjednika").setMinValue(1).setMaxValue(10)),
  new SlashCommandBuilder().setName("poll").setDescription("Brza anketa").addStringOption(o => o.setName("pitanje").setDescription("Pitanje ankete").setRequired(true)),
  new SlashCommandBuilder().setName("suggest").setDescription("Pošalji prijedlog").addStringOption(o => o.setName("prijedlog").setDescription("Tvoj prijedlog").setRequired(true)),
  new SlashCommandBuilder().setName("rps").setDescription("Kamen, papir, makaze").addStringOption(o => o.setName("izbor").setDescription("Tvoj izbor").setRequired(true).addChoices({ name: "Kamen", value: "kamen" }, { name: "Papir", value: "papir" }, { name: "Makaze", value: "makaze" })),
  new SlashCommandBuilder().setName("ship").setDescription("Mjeri ljubavnu kompatibilnost").addStringOption(o => o.setName("osoba1").setDescription("Osoba 1").setRequired(true)).addStringOption(o => o.setName("osoba2").setDescription("Osoba 2")),
  new SlashCommandBuilder().setName("quote").setDescription("Inspirativni citat"),
  new SlashCommandBuilder().setName("fact").setDescription("Zanimljiva činjenica"),
  new SlashCommandBuilder().setName("wikipedia").setDescription("Pretraži Wikipedia").addStringOption(o => o.setName("pojam").setDescription("Pojam za pretragu").setRequired(true)),
  new SlashCommandBuilder().setName("github").setDescription("GitHub profil").addStringOption(o => o.setName("username").setDescription("GitHub username").setRequired(true)),
  new SlashCommandBuilder().setName("inventory").setDescription("Prikazuje inventar").addUserOption(o => o.setName("korisnik").setDescription("Korisnik")),
  new SlashCommandBuilder().setName("shop").setDescription("Prikazuje prodavnicu"),
  new SlashCommandBuilder().setName("buy").setDescription("Kupuje predmet").addStringOption(o => o.setName("predmet").setDescription("Naziv predmeta").setRequired(true)),
  new SlashCommandBuilder().setName("transfer").setDescription("Šalje novac").addUserOption(o => o.setName("korisnik").setDescription("Korisnik").setRequired(true)).addIntegerOption(o => o.setName("iznos").setDescription("Iznos").setRequired(true).setMinValue(1)),
  new SlashCommandBuilder().setName("warnings").setDescription("Upozorenja korisnika").addUserOption(o => o.setName("korisnik").setDescription("Korisnik")),
  new SlashCommandBuilder().setName("mute").setDescription("Mutuje korisnika").addUserOption(o => o.setName("korisnik").setDescription("Korisnik").setRequired(true)).addStringOption(o => o.setName("trajanje").setDescription("Trajanje")).addStringOption(o => o.setName("razlog").setDescription("Razlog")),
  new SlashCommandBuilder().setName("unmute").setDescription("Odmatovuje korisnika").addUserOption(o => o.setName("korisnik").setDescription("Korisnik").setRequired(true)),
  new SlashCommandBuilder().setName("slowmode").setDescription("Slowmode kanala").addIntegerOption(o => o.setName("sekunde").setDescription("Sekunde (0=off)").setRequired(true).setMinValue(0).setMaxValue(21600)),
  new SlashCommandBuilder().setName("urban").setDescription("Urban Dictionary").addStringOption(o => o.setName("termin").setDescription("Termin").setRequired(true)),
  new SlashCommandBuilder().setName("calculate").setDescription("Kalkulator").addStringOption(o => o.setName("izraz").setDescription("Matematički izraz").setRequired(true)),
  new SlashCommandBuilder().setName("qrcode").setDescription("Generiše QR kod").addStringOption(o => o.setName("tekst").setDescription("Tekst ili link").setRequired(true)),
  new SlashCommandBuilder().setName("color").setDescription("Info o boji").addStringOption(o => o.setName("hex").setDescription("Hex kod boje").setRequired(true)),
  new SlashCommandBuilder().setName("password").setDescription("Generiše lozinku").addIntegerOption(o => o.setName("duzina").setDescription("Dužina (8-64)").setMinValue(8).setMaxValue(64)),
  new SlashCommandBuilder().setName("crypto").setDescription("Cijena kriptovalute").addStringOption(o => o.setName("valuta").setDescription("Naziv (bitcoin, ethereum...)").setRequired(true)),
  new SlashCommandBuilder().setName("countryinfo").setDescription("Info o zemlji").addStringOption(o => o.setName("zemlja").setDescription("Naziv zemlje").setRequired(true)),
].map(cmd => cmd.toJSON());

const rest = new REST({ version: "10" }).setToken(TOKEN);

console.log(`🚀 Deploying ${commands.length} slash komandi...`);

rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands })
  .then(() => console.log(`✅ Uspješno deployjano ${commands.length} slash komandi!`))
  .catch(console.error);
