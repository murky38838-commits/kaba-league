// Site settings. This is the only file you need to edit to point the site at
// your sheet. Get each URL from Google Sheets: File > Share > Publish to web >
// pick the tab > "Comma-separated values (.csv)" > Publish, then copy the link.
//
// Leave ALL the URLs empty ("") to preview the design with the fake sample
// data in data/sample/. Once any URL is set, only real data is used, but you
// can still see the demo by adding ?demo to any page's address.
const SHEET = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRWHJrQisp-4Pnjj3roKa2S-8S2lh3II6NUJbQW7rOH4aocPnWJy5JGoRbqM28WoFlEJBLedRfRH35Z/pub";
const tab = (gid) => `${SHEET}?gid=${gid}&single=true&output=csv`;

window.KABA_CONFIG = {
  leagueName: "Kaba League",
  tagline: "Overwatch community league",
  logo: "assets/logo.svg", // swap for your own logo file (square works best)

  // Optional: shown as a "Join the Discord" button when set.
  discordInvite: "",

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
  },
};
