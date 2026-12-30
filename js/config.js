// Site settings. This is the only file you need to edit to point the site at
// your league: at its database, or at its Google Sheet if it hasn't got one.
//
// Leave the database and ALL the sheet's links empty ("") to preview the design
// with the fake sample data in data/sample/. Once there's either, defaultView
// below picks which data visitors see; add ?real or ?demo to any page's address
// to see the other.
//
// The sheet's links come from Google Sheets: File > Share > Publish to web >
// pick the tab > "Comma-separated values (.csv)" > Publish, then copy the link.
const SHEET = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRWHJrQisp-4Pnjj3roKa2S-8S2lh3II6NUJbQW7rOH4aocPnWJy5JGoRbqM28WoFlEJBLedRfRH35Z/pub";
const tab = (gid) => `${SHEET}?gid=${gid}&single=true&output=csv`;

window.KABA_CONFIG = {
  // What visitors see first: "demo" (made-up league) or "real" (your sheet).
  // Change this to "real" when the season starts.
  defaultView: "demo",

  leagueName: "Kaba League",
  tagline: "Overwatch community league",
  season: "Season 0", // the league's own, not Overwatch's. Change it when the next one begins
  logo: "assets/logo.svg", // swap for your own logo file (square works best)

  // The league app's web address. Leave "" to hide the links to it.
  appUrl: "https://kaba-bot-production.up.railway.app",

  // Shown as a "Join the Discord" button. Leave "" to hide it. Kaba Bot made this one: it never runs out.
  discordInvite: "https://discord.gg/5dxJXNpfCe",

  // Optional hero pictures for the team view. Leave "" to use the generated
  // graphics. To use your own images, put one file per hero in docs/assets/heroes/
  // named after the hero in lower case, accents removed and other characters
  // turned into dashes: ana.webp, lucio.webp, d-va.webp, soldier-76.webp,
  // wrecking-ball.webp, then point heroArt at them ({hero} is replaced by the name).
  // Tall portraits with a transparent background look best. Only use pictures
  // you have the right to publish.
  heroArt: "assets/heroes/{hero}.webp",

  // Optional full-body art shown behind the selected player, from each hero's
  // page on the Overwatch site (the wide 2600_<Hero> background image). Same
  // file naming as above, in assets/heroes/full/. Heroes without a file show
  // their portrait instead. heroFullFocus says how far across each image (in %)
  // the hero stands, so they can be centred; 68 is used if a hero isn't listed.
  heroFullArt: "assets/heroes/full/{hero}.webp",
  heroFullFocus: {
    ana: 69, anran: 69, ashe: 69, baptiste: 69, bastion: 70, brigitte: 70,
    cassidy: 67, "d-mon": 70, "d-va": 66, doctrine: 70, domina: 70, doomfist: 66,
    echo: 68, emre: 68, freja: 67, genji: 68, hanzo: 66, hazard: 69,
    hudson: 69, illari: 67, "jetpack-cat": 70, "junker-queen": 66, junkrat: 69, juno: 67,
    kiriko: 68, lifeweaver: 65, lucio: 69, mauga: 70, mei: 69, mercy: 69,
    mizuki: 69, moira: 68, orisa: 70, pharah: 68, ramattra: 69, reaper: 70,
    reinhardt: 67, roadhog: 70, shion: 71, sierra: 70, sigma: 70, sojourn: 66,
    "soldier-76": 68, sombra: 69, symmetra: 68, torbjorn: 71, tracer: 68, vendetta: 70,
    venture: 70, widowmaker: 68, winston: 66, "wrecking-ball": 69, wuyang: 70, zarya: 70,
    zenyatta: 68,
  },

  // The league's database: the Supabase project's address and its PUBLISHABLE key,
  // which starts with sb_publishable_. That key is made to be seen by everyone: all
  // it does is read the ten public tables. Never put the secret key in here.
  // Leave both "" to read the sheet instead.
  database: { url: "https://cqrhkdfvldvqppowfwlg.supabase.co", key: "sb_publishable_Doi0MQLbl-mUL5hlZTBMwA_jdFVedb5" },

  // The sheet. With a database it's only the copy that Kaba Bot makes each night,
  // for when the database doesn't answer.
  csv: {
    // The number is each tab's gid (the #gid= part of its address in the sheet).
    players: tab(2018150139),
    teams: tab(1908229737),
    prerequisites: tab(796469916),
    confirmations: tab(1114161400),
    // Leaderboards
    matches: tab(1625448441),
    maps: tab(1734500406),
    mvp_votes: tab(1736037310),
    // These appear on the site once their tabs are published
    player_stats: tab(958183853),
    fixtures: tab(2010112191),
    free_agents: tab(1206520144),
  },
};
