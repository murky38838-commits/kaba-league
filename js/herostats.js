// Hero stats shared by the team view: sums the PlayerStats rows per player and
// hero, ranks each stat against the same tier on that hero, and picks each
// player's best stat and performance score. Stats come from the PlayerStats
// tab (one row per player, per map, per hero, from the Workshop log).
(function () {
  "use strict";
  // League tiers, top first (keep in step with TIERS in league/schema.py).
  const TIERS = ["Tier 1", "Tier 2", "Tier 3", "Tier 4", "Tier 5"];

  // Used to pick which stats make sense for a hero. Heroes missing from this
  // list (new releases) fall back to the player's registered role.
  const HERO_ROLES = {};
  [
    ["Tank", "D.Va Domina Doomfist Hazard Junker_Queen Mauga Orisa Ramattra Reinhardt Roadhog Sigma Winston Wrecking_Ball Zarya"],
    ["DPS", "Ashe Bastion Cassidy Echo Freja Genji Hanzo Hudson Junkrat Mei Pharah Reaper Shion Sojourn Soldier:_76 Sombra Symmetra Torbjörn Tracer Vendetta Venture Widowmaker"],
    ["Support", "Ana Baptiste Brigitte Doctrine Illari Juno Kiriko Lifeweaver Lúcio Mercy Moira Wuyang Zenyatta"],
  ].forEach(([role, names]) => names.split(" ").forEach((h) => { HERO_ROLES[h.replace(/_/g, " ")] = role; }));

  const MIN_SECONDS = 600; // 10 minutes on a hero before a player is ranked on it
  const MIN_POOL = 3; // fewer than this in a tier: compare across all tiers instead
  const LEGENDARY = 85; // performance score needed for each effect
  const EPIC = 70;

  const STATS = [
    { key: "eliminations", label: "Eliminations", weight: 3 },
    { key: "final_blows", label: "Final blows", weight: 3 },
    { key: "deaths", label: "Deaths", lower: true, weight: 3 },
    { key: "assists", label: "Assists", weight: 2 },
    { key: "solo_kills", label: "Solo kills", weight: 1 },
    { key: "hero_damage", label: "Hero damage", weight: 3 },
    { key: "healing", label: "Healing", roles: ["Support"], weight: 3 },
    { key: "damage_blocked", label: "Damage blocked", roles: ["Tank"], weight: 3 },
    { key: "ultimates_used", label: "Ultimates used", weight: 2 },
    { key: "weapon_accuracy", label: "Weapon accuracy", pct: true, weight: 2 },
  ];
  const SIGNATURE = { Tank: "damage_blocked", DPS: "hero_damage", Support: "healing" };

  function num(v) {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : 0;
  }

  // Sum each player's rows into one line per hero, as per-10-minute rates.
  function heroTotals(rows, playerIds) {
    const byPlayer = new Map();
    rows.forEach((r) => {
      const pid = r.player_discord_id;
      const hero = (r.hero || "").trim();
      const secs = num(r.seconds_played);
      if (!playerIds.has(pid) || !hero || secs <= 0) return;
      if (!byPlayer.has(pid)) byPlayer.set(pid, new Map());
      const mine = byPlayer.get(pid);
      if (!mine.has(hero)) mine.set(hero, { hero, seconds: 0, maps: new Set(), sums: {}, accSum: 0, accSecs: 0 });
      const h = mine.get(hero);
      h.seconds += secs;
      h.maps.add(`${r.match_id}#${r.map_number}`);
      STATS.forEach((s) => { if (!s.pct) h.sums[s.key] = (h.sums[s.key] || 0) + num(r[s.key]); });
      const acc = num(r.weapon_accuracy);
      if (acc > 0) { h.accSum += acc * secs; h.accSecs += secs; }
    });
    byPlayer.forEach((heroes) => heroes.forEach((h) => {
      h.values = {};
      STATS.forEach((s) => {
        h.values[s.key] = s.pct ? (h.accSecs ? h.accSum / h.accSecs : null) : (h.sums[s.key] * 600) / h.seconds;
      });
    }));
    return byPlayer;
  }

  function roleOf(hero, player) {
    return HERO_ROLES[hero] || player.role || "";
  }

  function statsFor(role) {
    return STATS.filter((s) => !s.roles || s.roles.includes(role));
  }

  // Rank one stat in a pool. 1 is best; ties share a rank.
  function rankIn(pool, stat, value) {
    const values = pool.map((e) => e.hero.values[stat.key]).filter((v) => v != null);
    if (value == null || !values.some((v) => v > 0)) return null;
    const better = values.filter((v) => (stat.lower ? v < value : v > value)).length;
    const n = values.length;
    const mean = values.reduce((a, b) => a + b, 0) / n;
    const edge = stat.lower ? (value ? mean / value : 2) : (mean ? value / mean : 1);
    return { rank: better + 1, n, pct: n > 1 ? (n - 1 - better) / (n - 1) : null, edge };
  }

  function buildCards(model) {
    const players = model.players;
    const totals = heroTotals(model.playerStats || [], new Set(players.map((p) => p.id)));

    // Everyone ranked on each hero: hero name -> [{ player, hero }]
    const onHero = new Map();
    totals.forEach((heroes, pid) => {
      const player = players.find((p) => p.id === pid);
      heroes.forEach((h) => {
        if (h.seconds < MIN_SECONDS) return;
        if (!onHero.has(h.hero)) onHero.set(h.hero, []);
        onHero.get(h.hero).push({ player, hero: h });
      });
    });

    return players.map((player) => {
      const heroes = [...(totals.get(player.id) || new Map()).values()].sort((a, b) => b.seconds - a.seconds);
      const card = { player, heroes, main: heroes[0] || null, totalSeconds: heroes.reduce((a, h) => a + h.seconds, 0) };
      if (!card.main) return Object.assign(card, { score: null, rarity: "" });

      const main = card.main;
      card.role = roleOf(main.hero, player);
      card.ranked = main.seconds >= MIN_SECONDS;
      const everyone = onHero.get(main.hero) || [];
      const sameTier = player.tier ? everyone.filter((e) => e.player.tier === player.tier) : [];
      if (player.tier && (sameTier.length >= MIN_POOL || sameTier.length >= everyone.length)) {
        card.pool = sameTier;
        card.scope = player.tier;
      } else {
        card.pool = everyone;
        card.scope = "";
      }

      card.lines = statsFor(card.role).map((stat) => ({
        stat,
        value: main.values[stat.key],
        rank: card.ranked ? rankIn(card.pool, stat, main.values[stat.key]) : null,
      })).filter((l) => l.value != null && (l.value > 0 || l.stat.lower));

      const compared = card.lines.filter((l) => l.rank && l.rank.pct != null);
      if (compared.length) {
        // Highest ranking wins; on a tie, the more important stat, then the bigger lead.
        card.best = compared.reduce((a, b) => {
          const d = b.rank.pct - a.rank.pct || b.stat.weight - a.stat.weight || b.rank.edge - a.rank.edge;
          return d > 0 ? b : a;
        });
        // Weighted, so the headline stats count for more than small counts like solo kills.
        const total = compared.reduce((a, l) => a + l.stat.weight, 0);
        card.score = Math.round((compared.reduce((a, l) => a + l.rank.pct * l.stat.weight, 0) / total) * 100);
      } else {
        // Nobody to compare with yet: show the role's headline stat.
        card.best = card.lines.find((l) => l.stat.key === SIGNATURE[card.role]) || card.lines[0] || null;
        card.score = null;
      }
      const poolSize = card.pool.length;
      card.rarity = card.score == null || poolSize < MIN_POOL ? ""
        : card.score >= LEGENDARY ? "legendary" : card.score >= EPIC ? "epic" : "";
      return card;
    });
  }

  function buildAll(model) {
    return addHonours(buildCards(model));
  }

  // --- Top 10s ----------------------------------------------------------------
  // Each player's key stats over all their heroes, ranked within their tier.
  // A player in the top 10 of any key stat gets a card effect:
  //   #1 -> "inferno" (purple flames), #2-3 -> "blaze" (orange), #4-10 -> "charged" (green).
  // Role stats (healing, damage blocked) only compare players of that role, and
  // as that pool is smaller, only its top quarter counts.
  const KEY_STATS = ["eliminations", "final_blows", "hero_damage", "healing", "damage_blocked"]
    .map((k) => STATS.find((s) => s.key === k));
  const MIN_TOTAL = 1200; // 20 minutes played before a player appears in the top 10s
  const TOP = 10;

  function addHonours(cards) {
    const ok = cards.filter((c) => c.main && c.totalSeconds >= MIN_TOTAL);
    ok.forEach((c) => {
      c.overall = {};
      STATS.filter((s) => !s.pct).forEach((s) => {
        const sum = c.heroes.reduce((a, h) => a + (h.sums[s.key] || 0), 0);
        c.overall[s.key] = (sum * 600) / c.totalSeconds;
      });
      c.honours = [];
    });
    const tiers = new Map();
    ok.forEach((c) => {
      const t = c.player.tier || "";
      if (!tiers.has(t)) tiers.set(t, []);
      tiers.get(t).push(c);
    });
    tiers.forEach((group, tier) => {
      KEY_STATS.forEach((s) => {
        const pool = group.filter((c) => (!s.roles || s.roles.includes(c.player.role)) && (c.overall[s.key] > 0 || s.lower));
        if (pool.length < MIN_POOL) return;
        const cut = s.roles ? Math.max(1, Math.floor(pool.length / 4)) : Math.min(TOP, pool.length);
        const sorted = pool.slice().sort((a, b) => (s.lower ? a.overall[s.key] - b.overall[s.key] : b.overall[s.key] - a.overall[s.key]));
        sorted.forEach((c, i) => {
          const rank = 1 + sorted.findIndex((x) => x.overall[s.key] === c.overall[s.key]);
          if (rank <= cut) c.honours.push({ stat: s, rank, n: pool.length, value: c.overall[s.key], scope: tier });
        });
      });
    });
    cards.forEach((c) => {
      c.honours = (c.honours || []).sort((a, b) => a.rank - b.rank || b.stat.weight - a.stat.weight);
      const top = c.honours[0];
      c.fx = !top ? "" : top.rank === 1 ? "inferno" : top.rank <= 3 ? "blaze" : "charged";
    });
    return cards;
  }

  // --- Role leaders -----------------------------------------------------------
  // Leaderboards ranks each role by a rating: the average percentile across the
  // stats that matter for that role, over all heroes played, per 10 minutes.
  const ROLE_STATS = {
    Tank: ["damage_blocked", "eliminations", "final_blows", "hero_damage", "deaths"],
    DPS: ["final_blows", "eliminations", "hero_damage", "solo_kills", "deaths"],
    Support: ["healing", "assists", "eliminations", "deaths"],
  };

  // cards: one tier's (or the whole league's) cards. Returns the role's players, best first.
  function roleLeaders(cards, role) {
    const keys = ROLE_STATS[role] || [];
    const group = cards.filter((c) => c.overall && c.player.role === role);
    if (!group.length) return [];
    const rated = group.map((c) => {
      const parts = keys.map((k) => {
        const s = STATS.find((x) => x.key === k);
        const v = c.overall[k];
        const others = group.map((o) => o.overall[k]);
        const better = others.filter((o) => (s.lower ? o < v : o > v)).length;
        const pct = group.length > 1 ? (group.length - 1 - better) / (group.length - 1) : 1;
        return { stat: s, value: v, rank: better + 1, pct };
      });
      const total = parts.reduce((a, p) => a + p.stat.weight, 0);
      const rating = Math.round((parts.reduce((a, p) => a + p.pct * p.stat.weight, 0) / total) * 100);
      return { card: c, rating, parts, n: group.length };
    });
    return rated.sort((a, b) => b.rating - a.rating || b.card.totalSeconds - a.card.totalSeconds);
  }

  // --- Formatting -----------------------------------------------------------
  function fmt(stat, v) {
    if (v == null) return "–";
    if (stat.pct) return `${v.toFixed(1)}%`;
    return v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(1);
  }
  function unit(stat) {
    return stat.pct ? stat.label : `${stat.label} per 10 min`;
  }
  function duration(secs) {
    const h = Math.floor(secs / 3600);
    const m = Math.round((secs % 3600) / 60);
    return h ? `${h}h ${m}m` : `${m}m`;
  }
  function monogram(name) {
    const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const s = words.length > 1 ? words[0][0] + words[1][0] : (words[0] || "?").slice(0, 2);
    return s.toUpperCase();
  }
  function poolName(card) {
    return `${card.scope ? `${card.scope} ` : ""}${card.main.hero} players${card.scope ? "" : " (all tiers)"}`;
  }

  const ICONS = {
    Tank: '<path d="M32 10 50 17v14c0 11-7.5 19-18 23-10.5-4-18-12-18-23V17Z"/>',
    DPS: '<circle cx="32" cy="32" r="14" fill="none" stroke-width="5"/><path d="M32 8v14M32 42v14M8 32h14M42 32h14" stroke-width="5"/>',
    Support: '<path d="M26 12h12v14h14v12H38v14H26V38H12V26h14Z"/>',
  };

  window.KabaHeroes = {
    buildCards: buildAll, roleOf, fmt, unit, duration, monogram, poolName, ICONS, TIERS, STATS,
    MIN_SECONDS, MIN_POOL, LEGENDARY, EPIC, KEY_STATS, MIN_TOTAL, TOP, ROLE_STATS, roleLeaders,
  };
})();