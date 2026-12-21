// Team crests: a generated badge for every team (shield shape, colour pair and
// emblem), so each team has its own look without anyone drawing a logo.
// The emblem is picked from words in the team name where one fits ("Ember" ->
// flame, "Night" -> moon), otherwise from the team id. Colours are spread so
// teams in the same tier never share a palette.
// To use a real logo instead, set teamLogos in js/config.js.
(function () {
  "use strict";
  const cfg = window.KABA_CONFIG || {};

  // Vibrant colour pairs: [main, accent]. Main is the badge colour and the
  // team's theme colour on the team view; accent is the trim and emblem glow.
  const PALETTES = [
    ["#ff5a36", "#ffd166"], // ember
    ["#7b5cff", "#59e1ff"], // violet / cyan
    ["#00c2a8", "#d4ff5a"], // teal / lime
    ["#ff3d8b", "#ffc2e0"], // magenta
    ["#2f8bff", "#ffe066"], // royal / gold
    ["#ffb000", "#ff4f4f"], // amber / red
    ["#3ddc84", "#0e6b5c"], // green
    ["#b24bf3", "#ff8a3d"], // purple / orange
    ["#ff6f3c", "#4cc9f0"], // orange / sky
    ["#00b4ff", "#ff4fd8"], // electric
    ["#e63946", "#f1faee"], // crimson / white
    ["#20c997", "#7048e8"], // jade / indigo
    ["#f72585", "#4361ee"], // neon pink / blue
    ["#ffd23f", "#3a86ff"], // yellow / blue
    ["#9ef01a", "#007f5f"], // acid green
    ["#ff9e00", "#9d4edd"], // tangerine / violet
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

  // Assign every team a palette, spreading colours within each tier.
  let assigned = null;
  function assign(teams) {
    assigned = new Map();
    const byTier = new Map();
    teams.slice().sort((a, b) => a.id.localeCompare(b.id)).forEach((t) => {
      const tier = t.tier || "";
      if (!byTier.has(tier)) byTier.set(tier, new Set());
      const used = byTier.get(tier);
      let i = hash(t.id) % PALETTES.length;
      for (let n = 0; n < PALETTES.length && used.has(i); n++) i = (i + 1) % PALETTES.length;
      used.add(i);
      const h = hash(t.id + "#shape");
      const words = t.name.toLowerCase();
      const kw = KEYWORDS.find(([re]) => re.test(words));
      assigned.set(t.id, {
        colors: PALETTES[i],
        shape: SHAPES[h % SHAPES.length],
        emblem: kw ? kw[1] : FALLBACK[(h >>> 4) % FALLBACK.length],
        stripes: (h >>> 8) % 3,
      });
    });
  }

  function look(team) {
    if (!assigned || !assigned.has(team.id)) assign([team]);
    return assigned.get(team.id);
  }

  function colors(team) { return look(team).colors; }

  // The badge as inline SVG. size is the CSS width; the height follows.
  let count = 0;
  function svg(team, opts = {}) {
    const logo = cfg.teamLogos && cfg.teamLogos[team.id];
    const cls = `crest${opts.cls ? " " + opts.cls : ""}`;
    if (logo) return `<img class="${cls}" src="${String(logo).replace(/"/g, "&quot;")}" alt="" loading="lazy">`;
    const L = look(team);
    const [main, accent] = L.colors;
    const id = `cr-${team.id.replace(/[^a-z0-9-]/gi, "")}-${opts.uid || "x"}${++count}`;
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
            <stop offset="1" stop-color="#0b0f19" stop-opacity=".85"/>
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
        <g transform="translate(23 25) scale(.84)" fill="#fff" style="filter:drop-shadow(0 0 4px ${accent})">${EMBLEMS[L.emblem]}</g>
      </svg>`;
  }

  window.KabaCrest = { assign, colors, svg };
})();
