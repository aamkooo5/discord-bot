import { EmbedBuilder } from "discord.js";
import type { BotCommand } from "../../types.js";
import { errorEmbed, infoEmbed, Colors } from "../../utils/embed.js";
import { fetchJson } from "../../utils/helpers.js";

const commands: BotCommand[] = [
  {
    name: "animeinfo",
    description: "Detalji o animeu",
    aliases: ["animed"],
    category: "info",
    usage: "animeinfo <naziv>",
    cooldown: 5,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi naziv animea")] });
      try {
        const data = await fetchJson(`https://api.jikan.moe/v4/anime?q=${encodeURIComponent(query)}&limit=1`) as any;
        const a = data.data?.[0];
        if (!a) return ctx.reply({ embeds: [errorEmbed("Nije pronađen")] });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle(a.title).setURL(a.url).setThumbnail(a.images?.jpg?.image_url ?? null)
          .addFields(
            { name: "Tip", value: a.type ?? "N/A", inline: true },
            { name: "Epizode", value: `${a.episodes ?? "N/A"}`, inline: true },
            { name: "Status", value: a.status ?? "N/A", inline: true },
            { name: "Ocjena", value: `${a.score ?? "N/A"} (${a.scored_by ?? 0} glasova)`, inline: true },
            { name: "Rang", value: `#${a.rank ?? "N/A"}`, inline: true },
            { name: "Studio", value: a.studios?.[0]?.name ?? "N/A", inline: true },
            { name: "Opis", value: a.synopsis?.slice(0, 500) ?? "N/A" },
          )] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška pri pretrazi")] }); }
    }
  },
  {
    name: "mangainfo",
    description: "Detalji o mangi",
    aliases: ["mangad"],
    category: "info",
    usage: "mangainfo <naziv>",
    cooldown: 5,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi naziv mange")] });
      try {
        const data = await fetchJson(`https://api.jikan.moe/v4/manga?q=${encodeURIComponent(query)}&limit=1`) as any;
        const m = data.data?.[0];
        if (!m) return ctx.reply({ embeds: [errorEmbed("Nije pronađena")] });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle(m.title).setURL(m.url).setThumbnail(m.images?.jpg?.image_url ?? null)
          .addFields(
            { name: "Tip", value: m.type ?? "N/A", inline: true },
            { name: "Poglavlja", value: `${m.chapters ?? "N/A"}`, inline: true },
            { name: "Status", value: m.status ?? "N/A", inline: true },
            { name: "Ocjena", value: `${m.score ?? "N/A"}`, inline: true },
            { name: "Opis", value: m.synopsis?.slice(0, 500) ?? "N/A" },
          )] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "character",
    description: "Informacije o anime liku",
    aliases: ["char"],
    category: "info",
    usage: "character <ime>",
    cooldown: 5,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi ime lika")] });
      try {
        const data = await fetchJson(`https://api.jikan.moe/v4/characters?q=${encodeURIComponent(query)}&limit=1`) as any;
        const c = data.data?.[0];
        if (!c) return ctx.reply({ embeds: [errorEmbed("Lik nije pronađen")] });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle(c.name).setURL(c.url).setThumbnail(c.images?.jpg?.image_url ?? null)
          .addFields({ name: "Favoriti", value: `${c.favorites ?? 0}`, inline: true })
          .setDescription(c.about?.slice(0, 500) ?? "Nema opisa.")] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "topanime",
    description: "Lista top animea",
    aliases: ["animetop"],
    category: "info",
    cooldown: 30,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://api.jikan.moe/v4/top/anime?limit=10") as any;
        const list = data.data?.map((a: any, i: number) => `**${i + 1}.** [${a.title}](${a.url}) — ⭐ ${a.score ?? "N/A"}`).join("\n");
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🏆 Top 10 Anime").setDescription(list ?? "N/A")] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "topmanga",
    description: "Lista top mange",
    aliases: ["mangatop"],
    category: "info",
    cooldown: 30,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://api.jikan.moe/v4/top/manga?limit=10") as any;
        const list = data.data?.map((m: any, i: number) => `**${i + 1}.** [${m.title}](${m.url}) — ⭐ ${m.score ?? "N/A"}`).join("\n");
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("🏆 Top 10 Manga").setDescription(list ?? "N/A")] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "github-user",
    description: "GitHub profil korisnika",
    aliases: ["ghuser"],
    category: "info",
    usage: "github-user <username>",
    cooldown: 10,
    async execute(ctx) {
      const username = ctx.args[0];
      if (!username) return ctx.reply({ embeds: [errorEmbed("Navedi GitHub username")] });
      try {
        const data = await fetchJson(`https://api.github.com/users/${encodeURIComponent(username)}`) as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0x24292E).setTitle(`👤 ${data.login}`).setThumbnail(data.avatar_url).setURL(data.html_url)
          .addFields(
            { name: "Ime", value: data.name ?? "N/A", inline: true },
            { name: "Kompanija", value: data.company ?? "N/A", inline: true },
            { name: "Lokacija", value: data.location ?? "N/A", inline: true },
            { name: "Repozitorija", value: `${data.public_repos}`, inline: true },
            { name: "Pratilaca", value: `${data.followers}`, inline: true },
            { name: "Prati", value: `${data.following}`, inline: true },
            { name: "Bio", value: data.bio ?? "N/A" },
          ).setFooter({ text: `Kreiran: ${new Date(data.created_at).toLocaleDateString()}` })] });
      } catch { ctx.reply({ embeds: [errorEmbed("Korisnik nije pronađen")] }); }
    }
  },
  {
    name: "github-repo",
    description: "Informacije o GitHub repozitoriju",
    aliases: ["ghrepo"],
    category: "info",
    usage: "github-repo <user/repo>",
    cooldown: 10,
    async execute(ctx) {
      const repo = ctx.args[0];
      if (!repo?.includes("/")) return ctx.reply({ embeds: [errorEmbed("Format: user/repo")] });
      try {
        const data = await fetchJson(`https://api.github.com/repos/${encodeURIComponent(repo)}`) as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0x24292E).setTitle(`📦 ${data.full_name}`).setURL(data.html_url)
          .addFields(
            { name: "Opis", value: data.description ?? "N/A" },
            { name: "Zvjezdica", value: `⭐ ${data.stargazers_count}`, inline: true },
            { name: "Forkova", value: `🍴 ${data.forks_count}`, inline: true },
            { name: "Issues", value: `🐛 ${data.open_issues_count}`, inline: true },
            { name: "Jezik", value: data.language ?? "N/A", inline: true },
            { name: "Licenca", value: data.license?.name ?? "N/A", inline: true },
          )] });
      } catch { ctx.reply({ embeds: [errorEmbed("Repozitorij nije pronađen")] }); }
    }
  },
  {
    name: "npm-info",
    description: "Informacije o npm paketu",
    aliases: ["npminfo"],
    category: "info",
    usage: "npm-info <paket>",
    cooldown: 10,
    async execute(ctx) {
      const pkg = ctx.args[0];
      if (!pkg) return ctx.reply({ embeds: [errorEmbed("Navedi naziv paketa")] });
      try {
        const data = await fetchJson(`https://registry.npmjs.org/${encodeURIComponent(pkg)}`) as any;
        const latest = data["dist-tags"]?.latest;
        const version = data.versions?.[latest];
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0xCB3837).setTitle(`📦 npm: ${data.name}`).setURL(`https://npmjs.com/package/${pkg}`)
          .addFields(
            { name: "Verzija", value: latest ?? "N/A", inline: true },
            { name: "Autor", value: version?.author?.name ?? data.author?.name ?? "N/A", inline: true },
            { name: "Licenca", value: version?.license ?? "N/A", inline: true },
            { name: "Opis", value: data.description ?? "N/A" },
          )] });
      } catch { ctx.reply({ embeds: [errorEmbed("Paket nije pronađen")] }); }
    }
  },
  {
    name: "weather-info",
    description: "Vremenska prognoza",
    aliases: ["weatherinfo"],
    category: "info",
    usage: "weather-info <grad>",
    cooldown: 10,
    async execute(ctx) {
      const city = ctx.args.join(" ");
      if (!city) return ctx.reply({ embeds: [errorEmbed("Navedi grad")] });
      ctx.reply({ embeds: [infoEmbed(`🌤️ Prognoza za ${city}`, `Posjetite:\nhttps://wttr.in/${encodeURIComponent(city)}\nza detaljnu prognozu.`)] });
    }
  },
  {
    name: "countryinfo",
    description: "Informacije o zemlji",
    aliases: ["country"],
    category: "info",
    usage: "countryinfo <zemlja>",
    cooldown: 5,
    async execute(ctx) {
      const country = ctx.args.join(" ");
      if (!country) return ctx.reply({ embeds: [errorEmbed("Navedi naziv zemlje")] });
      try {
        const data = await fetchJson(`https://restcountries.com/v3.1/name/${encodeURIComponent(country)}?limit=1`) as any;
        const c = data[0];
        if (!c) return ctx.reply({ embeds: [errorEmbed("Zemlja nije pronađena")] });
        const languages = Object.values(c.languages ?? {}).join(", ");
        const currencies = Object.values(c.currencies ?? {}).map((cur: any) => `${cur.name} (${cur.symbol ?? "?"})`).join(", ");
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`🌍 ${c.name.common}`)
          .setThumbnail(c.flags?.png ?? null)
          .addFields(
            { name: "Službeno ime", value: c.name.official, inline: true },
            { name: "Glavni grad", value: c.capital?.[0] ?? "N/A", inline: true },
            { name: "Regija", value: c.region, inline: true },
            { name: "Populacija", value: c.population?.toLocaleString() ?? "N/A", inline: true },
            { name: "Površina", value: `${c.area?.toLocaleString() ?? "N/A"} km²`, inline: true },
            { name: "Jezici", value: languages || "N/A", inline: true },
            { name: "Valuta", value: currencies || "N/A", inline: true },
          )] });
      } catch { ctx.reply({ embeds: [errorEmbed("Zemlja nije pronađena")] }); }
    }
  },
  {
    name: "pokeinfo",
    description: "Informacije o Pokemonu",
    aliases: ["pokemon-details"],
    category: "info",
    usage: "pokeinfo <ime/broj>",
    cooldown: 5,
    async execute(ctx) {
      const query = ctx.args[0]?.toLowerCase() ?? "pikachu";
      try {
        const [poke, species] = await Promise.all([
          fetchJson(`https://pokeapi.co/api/v2/pokemon/${encodeURIComponent(query)}`) as any,
          fetchJson(`https://pokeapi.co/api/v2/pokemon-species/${encodeURIComponent(query)}`).catch(() => null) as any,
        ]);
        const description = species?.flavor_text_entries?.find((e: any) => e.language.name === "en")?.flavor_text?.replace(/\f/g, " ") ?? "N/A";
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle(`#${poke.id} ${poke.name.charAt(0).toUpperCase() + poke.name.slice(1)}`)
          .setThumbnail(poke.sprites?.front_default ?? null)
          .addFields(
            { name: "Tipovi", value: poke.types.map((t: any) => t.type.name).join(", "), inline: true },
            { name: "Visina", value: `${poke.height / 10}m`, inline: true },
            { name: "Težina", value: `${poke.weight / 10}kg`, inline: true },
            { name: "Sposobnosti", value: poke.abilities.map((a: any) => a.ability.name).join(", "), inline: false },
            { name: "HP", value: `${poke.stats[0]?.base_stat ?? 0}`, inline: true },
            { name: "Napad", value: `${poke.stats[1]?.base_stat ?? 0}`, inline: true },
            { name: "Odbrana", value: `${poke.stats[2]?.base_stat ?? 0}`, inline: true },
            { name: "Opis", value: description.slice(0, 300) },
          )] });
      } catch { ctx.reply({ embeds: [errorEmbed("Pokemon nije pronađen")] }); }
    }
  },
  {
    name: "cocktail",
    description: "Recept za koktel",
    aliases: ["drink", "pice"],
    category: "info",
    usage: "cocktail [naziv]",
    cooldown: 5,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      try {
        const url = query ? `https://www.thecocktaildb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}` : "https://www.thecocktaildb.com/api/json/v1/1/random.php";
        const data = await fetchJson(url) as any;
        const drink = data.drinks?.[0];
        if (!drink) return ctx.reply({ embeds: [errorEmbed("Koktel nije pronađen")] });
        const ingredients: string[] = [];
        for (let i = 1; i <= 15; i++) {
          const ing = drink[`strIngredient${i}`], measure = drink[`strMeasure${i}`];
          if (ing) ingredients.push(`${measure ?? ""}${ing}`.trim());
        }
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFF6B6B).setTitle(`🍹 ${drink.strDrink}`).setThumbnail(drink.strDrinkThumb)
          .addFields({ name: "Kategorija", value: drink.strCategory ?? "N/A", inline: true }, { name: "Alkohol", value: drink.strAlcoholic ?? "N/A", inline: true }, { name: "Čaša", value: drink.strGlass ?? "N/A", inline: true }, { name: "Sastojci", value: ingredients.join(", ") }, { name: "Instrukkcije", value: drink.strInstructions?.slice(0, 500) ?? "N/A" })] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "recipe",
    description: "Recept za jelo",
    aliases: ["hrana", "meal"],
    category: "info",
    usage: "recipe [naziv]",
    cooldown: 5,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      try {
        const url = query ? `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(query)}` : "https://www.themealdb.com/api/json/v1/1/random.php";
        const data = await fetchJson(url) as any;
        const meal = data.meals?.[0];
        if (!meal) return ctx.reply({ embeds: [errorEmbed("Recept nije pronađen")] });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0xFF6B6B).setTitle(`🍽️ ${meal.strMeal}`).setThumbnail(meal.strMealThumb)
          .addFields({ name: "Kategorija", value: meal.strCategory ?? "N/A", inline: true }, { name: "Zona", value: meal.strArea ?? "N/A", inline: true })
          .setDescription(meal.strInstructions?.slice(0, 800) ?? "N/A")] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "advise",
    description: "Slučajni savjet",
    aliases: ["savjet", "advice"],
    category: "info",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://api.adviceslip.com/advice") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("💡 Savjet #" + data.slip.id).setDescription(`*"${data.slip.advice}"*`)] });
      } catch { ctx.reply({ embeds: [infoEmbed("Savjet", "Uvijek radi sve s ljubavlju!")] }); }
    }
  },
  {
    name: "joke-info",
    description: "Šala na engleskom",
    aliases: ["joke-en"],
    category: "info",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://v2.jokeapi.dev/joke/Any?blacklistFlags=nsfw,racist,sexist,explicit") as any;
        const joke = data.type === "twopart" ? `${data.setup}\n\n||${data.delivery}||` : data.joke;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.fun).setTitle("😄 Joke").setDescription(joke)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "crypto",
    description: "Cijena kriptovalute",
    aliases: ["coin-price"],
    category: "info",
    usage: "crypto <symbol>",
    cooldown: 30,
    async execute(ctx) {
      const symbol = ctx.args[0]?.toLowerCase() ?? "bitcoin";
      try {
        const data = await fetchJson(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(symbol)}&vs_currencies=usd&include_24hr_change=true`) as any;
        const coin = data[symbol];
        if (!coin) return ctx.reply({ embeds: [errorEmbed("Kriptovaluta nije pronađena")] });
        const change = coin.usd_24h_change?.toFixed(2) ?? 0;
        const arrow = Number(change) >= 0 ? "📈" : "📉";
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Number(change) >= 0 ? Colors.success : Colors.error).setTitle(`${arrow} ${symbol.charAt(0).toUpperCase() + symbol.slice(1)} Cijena`)
          .addFields({ name: "USD", value: `$${coin.usd?.toFixed(4)}`, inline: true }, { name: "24h Promjena", value: `${change}%`, inline: true })] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška pri preuzimanju podataka")] }); }
    }
  },
  {
    name: "stock",
    description: "Cijena dionice",
    aliases: ["stonks"],
    category: "info",
    usage: "stock <simbol>",
    cooldown: 30,
    async execute(ctx) {
      const symbol = ctx.args[0]?.toUpperCase();
      if (!symbol) return ctx.reply({ embeds: [errorEmbed("Navedi simbol dionice (npr. AAPL, GOOG)")] });
      ctx.reply({ embeds: [infoEmbed(`📊 ${symbol}`, `Za cijenu dionice ${symbol} posjetite:\nhttps://finance.yahoo.com/quote/${symbol}`)] });
    }
  },
  {
    name: "wikisearch",
    description: "Wikipedia pretraga",
    aliases: ["wiki2"],
    category: "info",
    usage: "wikisearch <pojam>",
    cooldown: 5,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi pojam")] });
      try {
        const data = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query)}`) as any;
        if (data.type === "disambiguation") return ctx.reply({ embeds: [infoEmbed("Disambiguacija", `Pojam **${query}** ima više značenja.\nPosjetite: ${data.content_urls?.desktop?.page}`)] });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(data.title).setURL(data.content_urls?.desktop?.page).setThumbnail(data.thumbnail?.source ?? null).setDescription(data.extract?.slice(0, 1024) ?? "N/A")] });
      } catch { ctx.reply({ embeds: [errorEmbed("Nije pronađeno")] }); }
    }
  },
  {
    name: "steamgame",
    description: "Informacije o Steam igri",
    aliases: ["steam"],
    category: "info",
    usage: "steamgame <naziv>",
    cooldown: 10,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi naziv igre")] });
      ctx.reply({ embeds: [infoEmbed(`🎮 Steam: ${query}`, `Pretraži na Steamu:\nhttps://store.steampowered.com/search/?term=${encodeURIComponent(query)}`)] });
    }
  },
  {
    name: "imdb",
    description: "Informacije o filmu",
    aliases: ["movie", "film"],
    category: "info",
    usage: "imdb <naziv>",
    cooldown: 10,
    async execute(ctx) {
      const query = ctx.args.join(" ");
      if (!query) return ctx.reply({ embeds: [errorEmbed("Navedi naziv filma")] });
      ctx.reply({ embeds: [infoEmbed(`🎬 ${query}`, `Pretraži na IMDb:\nhttps://www.imdb.com/find?q=${encodeURIComponent(query)}`)] });
    }
  },
  {
    name: "colorname",
    description: "Naziv i informacije o boji",
    aliases: ["colorcode"],
    category: "info",
    usage: "colorname <hex>",
    async execute(ctx) {
      const hex = ctx.args[0]?.replace("#", "") ?? "FF0000";
      if (!/^[0-9A-Fa-f]{6}$/.test(hex)) return ctx.reply({ embeds: [errorEmbed("Nevažeći hex kod")] });
      const r = parseInt(hex.slice(0, 2), 16), g = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
      const brightness = (r * 299 + g * 587 + b * 114) / 1000;
      ctx.reply({ embeds: [new EmbedBuilder().setColor(`#${hex}` as any).setTitle(`🎨 Boja #${hex.toUpperCase()}`)
        .addFields(
          { name: "HEX", value: `#${hex.toUpperCase()}`, inline: true },
          { name: "RGB", value: `rgb(${r}, ${g}, ${b})`, inline: true },
          { name: "Svjetlina", value: brightness > 125 ? "Svjetla" : "Tamna", inline: true },
        ).setThumbnail(`https://singlecolorimage.com/get/${hex}/100x100`)] });
    }
  },
  {
    name: "astronomy",
    description: "NASA astronomska slika dana",
    aliases: ["apod", "nasa"],
    category: "info",
    cooldown: 60,
    async execute(ctx) {
      ctx.reply({ embeds: [new EmbedBuilder().setColor(0x000033).setTitle("🌌 NASA APOD").setDescription("Slika astronomije dana!\n\nPosjetite: https://apod.nasa.gov/apod/").setImage("https://apod.nasa.gov/apod/image/2401/GalileoMoons_Galileo_960.jpg")] });
    }
  },
  {
    name: "isp",
    description: "Informacije o IP adresi",
    aliases: ["ipinfo"],
    category: "info",
    usage: "isp <IP>",
    cooldown: 10,
    async execute(ctx) {
      const ip = ctx.args[0] ?? "8.8.8.8";
      try {
        const data = await fetchJson(`http://ip-api.com/json/${encodeURIComponent(ip)}`) as any;
        if (data.status !== "success") return ctx.reply({ embeds: [errorEmbed("IP nije pronađen")] });
        ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle(`🌐 IP Info — ${ip}`)
          .addFields(
            { name: "Zemlja", value: `${data.country} (${data.countryCode})`, inline: true },
            { name: "Grad", value: data.city ?? "N/A", inline: true },
            { name: "ISP", value: data.isp ?? "N/A", inline: true },
            { name: "Org", value: data.org ?? "N/A", inline: true },
            { name: "Koordinate", value: `${data.lat}, ${data.lon}`, inline: true },
          )] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška")] }); }
    }
  },
  {
    name: "currency",
    description: "Konverzija valuta",
    aliases: ["exchange", "novac-conv"],
    category: "info",
    usage: "currency <iznos> <od> <u> (npr. 100 EUR BAM)",
    cooldown: 10,
    async execute(ctx) {
      const amount = parseFloat(ctx.args[0] ?? "1");
      const from = ctx.args[1]?.toUpperCase() ?? "EUR";
      const to = ctx.args[2]?.toUpperCase() ?? "BAM";
      try {
        const data = await fetchJson(`https://api.exchangerate-api.com/v4/latest/${from}`) as any;
        const rate = data.rates?.[to];
        if (!rate) return ctx.reply({ embeds: [errorEmbed("Valuta nije podržana")] });
        const result = (amount * rate).toFixed(2);
        ctx.reply({ embeds: [infoEmbed(`💱 Konverzija Valuta`, `**${amount} ${from}** = **${result} ${to}**\nKurs: 1 ${from} = ${rate.toFixed(4)} ${to}`)] });
      } catch { ctx.reply({ embeds: [errorEmbed("Greška pri konverziji")] }); }
    }
  },
  {
    name: "spelling",
    description: "Provjera pravopisa (en)",
    aliases: ["spellcheck"],
    category: "info",
    usage: "spelling <tekst>",
    cooldown: 5,
    async execute(ctx) {
      const text = ctx.args.join(" ");
      if (!text) return ctx.reply({ embeds: [errorEmbed("Navedi tekst")] });
      ctx.reply({ embeds: [infoEmbed("📝 Provjera pravopisa", `Za provjeru pravopisa koristite: https://www.grammarly.com ili Google Docs.\n\nTekst: *${text}*`)] });
    }
  },
  {
    name: "typeracer",
    description: "Typing speed info",
    aliases: ["typingspeed"],
    category: "info",
    async execute(ctx) {
      ctx.reply({ embeds: [infoEmbed("⌨️ Typing Test", "Isprobaj brzinu kucanja na:\nhttps://10fastfingers.com\nhttps://typeracer.com\nhttps://monkeytype.com")] });
    }
  },
  {
    name: "quote-info",
    description: "Inspirativni citat",
    aliases: ["inspire-info"],
    category: "info",
    cooldown: 5,
    async execute(ctx) {
      try {
        const data = await fetchJson("https://zenquotes.io/api/random") as any;
        ctx.reply({ embeds: [new EmbedBuilder().setColor(0x9B59B6).setTitle("💭 Inspirativni Citat").setDescription(`*"${data[0]?.q}"*\n\n— **${data[0]?.a}**`)] });
      } catch { ctx.reply({ embeds: [infoEmbed("Citat", "Uspjeh dolazi onima koji rade marljivo.")] }); }
    }
  },
  {
    name: "time-info",
    description: "Trenutno digitalno vrijeme",
    aliases: ["now"],
    category: "info",
    async execute(ctx) {
      const now = new Date();
      ctx.reply({ embeds: [new EmbedBuilder().setColor(Colors.info).setTitle("🕐 Trenutno Vrijeme")
        .addFields(
          { name: "UTC", value: now.toUTCString(), inline: false },
          { name: "Sarajevo (CET/CEST)", value: now.toLocaleString("bs-BA", { timeZone: "Europe/Sarajevo" }), inline: false },
          { name: "Unix Timestamp", value: `${Math.floor(now.getTime() / 1000)}`, inline: true },
        )] });
    }
  },
];

export default commands;
