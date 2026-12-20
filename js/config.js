// Site settings. This is the only file you need to edit to point the site at
// your sheet. Get each URL from Google Sheets: File > Share > Publish to web >
// pick the tab > "Comma-separated values (.csv)" > Publish, then copy the link.
//
// Leave ALL the URLs empty ("") to preview the design with the fake sample
// data in data/sample/. Once any URL is set, only real data is used.
window.KABA_CONFIG = {
  leagueName: "Kaba League",
  tagline: "Overwatch community league",
  logo: "assets/logo.svg", // swap for your own logo file (square works best)

  // Optional: shown as a "Join the Discord" button when set.
  discordInvite: "",

  csv: {
    players: "",
    teams: "",
    prerequisites: "",
    confirmations: "",
    // Leaderboards
    matches: "",
    maps: "",
    mvp_votes: "",
  },
};
