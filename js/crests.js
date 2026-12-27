// Team crests: a generated badge for every team (shield shape, colours and
// emblem), so each team has its own look without anyone drawing a logo.
// The emblem and colours are picked from words in the team name where one fits
// ("Ember" -> a red flame, "Cobalt" -> blue), otherwise from the team id.
// No two teams have the same colours, and any two are easy to tell apart, for a league of up to 20 teams.
// A team with its own logo shows that instead, and gets colours to go with it.
// After changing anything here, run scripts/make_crest_parts.py for Kaba Bot's copy.
(function () {
  "use strict";
  const cfg = window.KABA_CONFIG || {};

  // Colours: [main, accent, ink]. Main is the badge colour and the team's theme
  // colour, accent is the trim, and ink is the emblem (dark on light badges).
  // Any two are clearly different from each other, even as two laser beams meeting. The first
  // KITS are the ones to use up first: the rest are for leagues with more teams than that.
  const KITS = 11;
  const PALETTES = [
    ["#f0203c", "#ffd98a", "#ffffff"], // crimson
    ["#ff8f1f", "#fff3c9", "#1d1206"], // orange
    ["#ffe14d", "#ff7a00", "#1f1500"], // gold
    ["#7ee82f", "#f3ffb8", "#0c1f05"], // lime
    ["#0f9148", "#a9ff7a", "#ffffff"], // forest
    ["#22dccb", "#2f6bff", "#04201f"], // mint
    ["#2388e6", "#a6ecff", "#ffffff"], // ocean
    ["#8b4dff", "#63f0ff", "#ffffff"], // violet
    ["#ffa6e8", "#a321e8", "#2a0a24"], // orchid
    ["#e01fae", "#ffd23f", "#ffffff"], // magenta
    ["#e9eef8", "#5b7cff", "#141a2c"], // silver
    ["#0024ff", "#8fd0ff", "#ffffff"], // royal blue
    ["#8db4ff", "#1b3fae", "#0a1430"], // sky
    ["#9fab14", "#f4f7b0", "#161a02"], // olive
    ["#8f6500", "#ffd680", "#ffffff"], // bronze
    ["#9a2e4b", "#ffb3c4", "#ffffff"], // plum
    ["#b68194", "#4a1630", "#1f0a14"], // rosewood
    ["#02657e", "#7fe9ff", "#ffffff"], // petrol
    ["#9000a5", "#ffb8f6", "#ffffff"], // grape
    ["#d373ff", "#4b1a86", "#1c0530"], // lilac
  ];
  // Words that suggest one of those colours, by its place in the list
  const TINTS = [
    [/ember|fire|flame|inferno|phoenix|blood|crimson|ruby|scarlet|\bred\b|dragon/, 0],
    [/copper|orange|amber|rust|blaze|burn|autumn|\bfox|tiger/, 1],
    [/gold|\bsun|solar|lantern|static|spark|volt|bolt|lightning|honey|\bbee|king|crown/, 2],
    [/lime|acid|toxic|venom|lucky|clover/, 3],
    [/moss|forest|emerald|jade|pine|leaf|green|jungle|swamp|viper/, 4],
    [/mint|teal|turquoise|gale|wind|breeze|lagoon|mist/, 5],
    [/cobalt|blue|azure|sapphire|tide|wave|ocean|\bsea|surf|river|rain|glacier/, 6],
    [/night|shadow|void|violet|purple|cosmic|nova|galaxy|dusk|eclipse|storm/, 7],
    [/pink|rose|blossom|cherry|candy|petal/, 8],
    [/magenta|neon|velvet|royal|queen/, 9],
    [/iron|steel|silver|ghost|white|paper|snow|frost|\bice|moon|lunar|wolf/, 10],
  ];

  // Shapes drawn in a 100x110 box.
  const SHAPES = [
    "M50 4 92 18v38c0 24-17 41-42 50C25 97 8 80 8 56V18Z", // heater shield
    "M50 4 94 28v54L50 106 6 82V28Z", // hexagon
    "M50 4 96 55 50 106 4 55Z", // diamond
    "M14 6h72l8 12v40c0 22-18 40-44 48C24 98 6 80 6 58V18Z", // flat-top shield
    "M50 6a46 46 0 1 1 0 92 46 46 0 1 1 0-92Z", // roundel
    "M8 8h84v56L50 104 8 64Z", // pennant
  ];

  // Emblems in a 64x64 box, white fill.
  const EMBLEMS = {
    flame: '<path d="M33 6c4 10-6 14-6 24 0 4 3 7 6 7 0-6 5-9 5-15 7 6 11 13 11 21 0 11-9 19-20 19S9 54 9 43c0-15 14-21 24-37Z"/>',
    moon: '<path d="M40 8A26 26 0 1 0 56 44 20 20 0 0 1 40 8Z"/><circle cx="50" cy="16" r="3"/><circle cx="56" cy="28" r="2"/>',
    wave: '<path d="M4 38c8-14 18-18 28-10 6 5 11 4 14-2 2-4 0-9-5-10 10-2 19 6 17 17-2 12-15 17-26 11-7-4-12-2-15 5-3 6-8 9-13 9Z"/><path d="M4 52c10-6 18-6 28 0s18 6 28 0v6c-10 6-18 6-28 0s-18-6-28 0Z"/>',
    bolt: '<path d="M38 4 12 36h16l-6 24 30-36H36Z"/>',
    star: '<path d="M32 4l7 19h20L43 35l6 20-17-12-17 12 6-20L5 23h20Z"/>',
    gear: '<path d="M28 4h8l2 8 6 3 7-5 6 6-5 7 3 6 8 2v8l-8 2-3 6 5 7-6 6-7-5-6 3-2 8h-8l-2-8-6-3-7 5-6-6 5-7-3-6-8-2v-8l8-2 3-6-5-7 6-6 7 5 6-3Z"/><circle cx="32" cy="32" r="9" fill="var(--cr-bg)"/>',
    wing: '<path d="M6 40C10 22 26 10 58 8c-6 6-10 10-12 14 4 0 7-1 10-2-4 7-9 11-15 13 3 1 6 1 9 0-6 7-15 11-26 11-6 0-12-2-18-4Z"/>',
    peak: '<path d="M2 56 24 16l10 16 8-12 20 36Z"/><path d="M24 16l6 10-6-3-5 4Z" fill="var(--cr-bg)" opacity=".5"/>',
    claw: '<path d="M14 8c8 12 10 28 4 48-1-14-5-28-12-40ZM30 6c8 14 9 32 2 52-1-16-4-32-9-46ZM46 8c8 12 10 28 4 48-1-14-5-28-12-40Z"/>',
    chevrons: '<path d="M6 12h14l14 20-14 20H6l14-20Z"/><path d="M30 12h14l14 20-14 20H30l14-20Z"/>',
    crown: '<path d="M6 48 10 16l13 14 9-20 9 20 13-14 4 32Z"/><rect x="6" y="52" width="52" height="6" rx="2"/>',
    eye: '<path d="M2 32C12 16 22 10 32 10s20 6 30 22C52 48 42 54 32 54S12 48 2 32Z"/><circle cx="32" cy="32" r="11" fill="var(--cr-bg)"/><circle cx="32" cy="32" r="5"/>',
    fox: '<path d="M6 6l16 14h20L58 6l-4 26c0 14-10 24-22 26C20 56 10 46 10 32Z"/><path d="M20 34l8 4-8 2Zm24 0-8 4 8 2Z" fill="var(--cr-bg)"/>',
    seven: '<path d="M12 8h40v9L30 58H18l21-40H12Z"/>',
    lantern: '<path d="M26 4h12v6h6l4 8v28l-4 8h-6v6H26v-6h-6l-4-8V18l4-8h6Z"/><path d="M32 22c4 5 5 9 5 12a5 5 0 0 1-10 0c0-3 1-7 5-12Z" fill="var(--cr-bg)"/>',
    diamond: '<path d="M16 8h32l12 14-28 36L4 22Z"/><path d="M4 22h56M24 8l-4 14 12 36 12-36-4-14" stroke="var(--cr-bg)" stroke-width="2.5" fill="none"/>',
    hex: '<path d="M32 4 56 18v28L32 60 8 46V18Z"/><path d="M32 18 44 25v14L32 46 20 39V25Z" fill="var(--cr-bg)"/>',
    owl: '<path d="M10 8l12 8h20l12-8v30c0 14-10 22-22 22S10 52 10 38Z"/><circle cx="23" cy="30" r="7" fill="var(--cr-bg)"/><circle cx="41" cy="30" r="7" fill="var(--cr-bg)"/><circle cx="23" cy="30" r="3"/><circle cx="41" cy="30" r="3"/><path d="M29 38h6l-3 6Z" fill="var(--cr-bg)"/>',
    crow: '<path d="M4 34c10-4 16-12 22-24 6 4 10 10 12 16l22-4-16 10c4 8 2 16-6 22l2-12c-8 4-18 4-28 0l10-2C14 40 8 38 4 34Z"/>',
    tiger: '<path d="M8 10l12 6h24l12-6-2 22c0 16-10 26-22 26S10 48 10 32Z"/><path d="M26 18l4 8M38 18l-4 8M14 30l8 2M50 30l-8 2M24 40l8 4 8-4" stroke="var(--cr-bg)" stroke-width="3" fill="none"/>',
  };
  const KEYWORDS = [
    [/ember|fire|flame|blaze|inferno|phoenix|burn/, "flame"],
    [/night|moon|lunar|shadow|dusk|eclipse/, "moon"],
    [/tide|wave|sea|ocean|surf|tsunami/, "wave"],
    [/static|volt|thunder|bolt|spark|shock|storm/, "bolt"],
    [/owl/, "owl"],
    [/crow|raven|kite|hawk|falcon|eagle/, "crow"],
    [/fox/, "fox"],
    [/tiger|lion|wolf|claw/, "tiger"],
    [/lantern|light|beacon|sun/, "lantern"],
    [/iron|engine|gear|copper|steel|machine|mech/, "gear"],
    [/peak|giant|mountain|summit|rock/, "peak"],
    [/lucky|seven|7/, "seven"],
    [/run|rush|dash|speed|gale/, "chevrons"],
    [/king|queen|crown|royal|velvet/, "crown"],
    [/eye|watch|seer|quiet/, "eye"],
    [/star|nova|astro/, "star"],
    [/gem|diamond|crystal/, "diamond"],
    [/payload|cart|cargo/, "hex"],
  ];
  const FALLBACK = ["star", "bolt", "diamond", "wing", "claw", "chevrons", "crown", "eye", "hex", "gear"];

  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // Give every team its look. Oldest teams choose first, so nobody's colours
  // change when a new team joins.
  let assigned = null;
  function assign(teams) {
    assigned = new Map();
    const used = new Set(); // the palettes that are taken
    const age = (t) => `${t.createdAt || ""} ${t.id}`;
    teams.slice().sort((a, b) => (age(a) < age(b) ? -1 : 1)).forEach((t) => {
      const h = hash(t.id), words = t.name.toLowerCase();
      const next = (from, n) => { for (let k = 0; k < n; k++) { const i = from + ((h + k) % n); if (!used.has(i)) return i; } return -1; };
      const suits = (t.logo || "").split("-").slice(1).map(Number); // the colours that go with their logo, best one first
      const suit = suits.find((x) => PALETTES[x] && !used.has(x)), tint = TINTS.find(([re, x]) => re.test(words) && !used.has(x));
      let i = suit !== undefined ? suit : tint ? tint[1] : next(0, KITS);
      if (i < 0) i = next(KITS, PALETTES.length - KITS);
      if (i < 0) i = h % KITS;
      used.add(i);
      const s = hash(t.id + "#shape");
      const kw = KEYWORDS.find(([re]) => re.test(words));
      assigned.set(t.id, {
        colors: PALETTES[i],
        shape: SHAPES[s % SHAPES.length],
        emblem: kw ? kw[1] : FALLBACK[(s >>> 4) % FALLBACK.length],
        stripes: (s >>> 8) % 3,
      });
    });
  }

  function look(team) {
    if (!assigned || !assigned.has(team.id)) assign([team]);
    return assigned.get(team.id);
  }

  function colors(team) { return look(team).colors; }

  // A team's logo, or the badge we draw for it. The logos are in the league app;
  // if it can't send one, the badge takes its place. cls sets the width, and the height follows.
  const APP = (cfg.appUrl || "").replace(/\/+$/, ""), logos = new Map(), missing = new Set();
  function svg(team, opts = {}) {
    const key = (team.logo || "").split("-")[0], cls = `crest${opts.cls ? " " + opts.cls : ""}`;
    const at = `${encodeURIComponent(team.id)}.png?v=${encodeURIComponent(key)}`;
    if (!APP || !key || missing.has(at)) return badge(team, cls);
    logos.set(at, team);
    return `<img class="${cls}" src="${APP}/crest/${at}" data-logo="${at}" width="100" height="110" alt="">`;
  }
  if (typeof document !== "undefined") {
    document.addEventListener("error", (e) => {
      const at = e.target.dataset && e.target.dataset.logo;
      if (!logos.has(at)) return;
      missing.add(at);
      e.target.outerHTML = badge(logos.get(at), e.target.className);
    }, true);
  }

  let count = 0;
  function badge(team, cls) {
    const L = look(team);
    const [main, accent, ink] = L.colors;
    const id = `cr-${team.id.replace(/[^a-z0-9-]/gi, "")}-${++count}`;
    const stripes = [
      `<path d="M-10 70 110 -10v14L-10 84Z" fill="#fff" opacity=".12"/>`,
      `<path d="M-10 40h120v10H-10Zm0 18h120v4H-10Z" fill="#fff" opacity=".10"/>`,
      `<path d="M50 -10v130" stroke="#fff" stroke-width="18" opacity=".09"/>`,
    ][L.stripes];
    return `
      <svg class="${cls}" viewBox="0 0 100 110" role="img" aria-label="${team.name.replace(/[<>&"]/g, "")} crest" style="--cr-main:${main};--cr-accent:${accent};--cr-bg:${main}">
        <defs>
          <linearGradient id="${id}-g" x1="0" y1="0" x2=".4" y2="1">
            <stop offset="0" stop-color="${accent}" stop-opacity=".55"/>
            <stop offset=".35" stop-color="${main}"/>
            <stop offset="1" stop-color="#0b0f19" stop-opacity="${ink === "#ffffff" ? ".7" : ".3"}"/>
          </linearGradient>
          <clipPath id="${id}-c"><path d="${L.shape}"/></clipPath>
        </defs>
        <path d="${L.shape}" fill="${main}"/>
        <g clip-path="url(#${id}-c)">
          <rect x="-10" y="-10" width="120" height="130" fill="url(#${id}-g)"/>
          ${stripes}
        </g>
        <path d="${L.shape}" fill="none" stroke="${accent}" stroke-width="4"/>
        <path d="${L.shape}" fill="none" stroke="#0b0f19" stroke-opacity=".35" stroke-width="1.5" transform="translate(50 55) scale(.86) translate(-50 -55)"/>
        <g transform="translate(23 25) scale(.84)" fill="${ink}"${ink === "#ffffff" ? ` style="filter:drop-shadow(0 0 4px ${accent})"` : ""}>${EMBLEMS[L.emblem]}</g>
      </svg>`;
  }

  window.KabaCrest = { assign, colors, svg };
})();
