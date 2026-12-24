// Hero stats shared by the team view: sums the PlayerStats rows per player and
// hero, ranks each stat against the same tier on that hero, and picks each
// player's best stat. Stats come from the PlayerStats tab (one row per player,
// per map, per hero, from the Workshop log).
(function () {
  "use strict";
  // League tiers, top first (keep in step with TIERS in league/schema.py).
  const TIERS = ["Tier 1", "Tier 2", "Tier 3", "Tier 4", "Tier 5"];

  // Used to pick which stats make sense for a hero. Heroes missing from this
  // list (new releases) fall back to the player's registered role.
  const HERO_ROLES = {};
  [
    ["Tank", "D.Mon D.Va Domina Doomfist Hazard Junker_Queen Mauga Orisa Ramattra Reinhardt Roadhog Sigma Winston Wrecking_Ball Zarya"],
    ["DPS", "Anran Ashe Bastion Cassidy Echo Emre Freja Genji Hanzo Hudson Junkrat Mei Pharah Reaper Shion Sierra Sojourn Soldier:_76 Symmetra Torbjörn Tracer Vendetta Venture Widowmaker"],
    ["Support", "Ana Baptiste Brigitte Doctrine Illari Jetpack_Cat Juno Kiriko Lifeweaver Lúcio Mercy Mizuki Moira Sombra Wuyang Zenyatta"],
  ].forEach(([role, names]) => names.split(" ").forEach((h) => { HERO_ROLES[h.replace(/_/g, " ")] = role; }));

  const MIN_SECONDS = 600; // 10 minutes on a hero before a player is ranked on it
  const MIN_POOL = 3; // fewer than this in a tier: compare across all tiers instead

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
      if (!card.main) return card;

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
      } else {
        // Nobody to compare with yet: show the role's headline stat.
        card.best = card.lines.find((l) => l.stat.key === SIGNATURE[card.role]) || card.lines[0] || null;
      }
      return card;
    });
  }

  function buildAll(model) {
    return addHonours(buildCards(model));
  }

  // --- Top 10s and fire ---------------------------------------------------------
  // Each player's key stats over all their heroes, ranked within their tier.
  // Role stats (healing, damage blocked) only compare players of that role, and
  // as that pool is smaller, only its top quarter counts.
  // Fire is for the best rated in each role in a tier: 1st "inferno" (purple),
  // 2nd "blaze" (orange), 3rd "charged" (green). While few are ranked, only the top half burn.
  const KEY_STATS = ["eliminations", "final_blows", "hero_damage", "healing", "damage_blocked"]
    .map((k) => STATS.find((s) => s.key === k));
  const MIN_TOTAL = 1200; // 20 minutes played before a player appears in the top 10s
  const TOP = 10;
  const PODIUM = ["inferno", "blaze", "charged"];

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
      Object.keys(ROLE_STATS).forEach((role) => {
        const ranked = roleLeaders(group, role);
        ranked.forEach((r, i) => {
          r.card.rated = r;
          r.card.fx = i < Math.min(PODIUM.length, Math.floor(ranked.length / 2)) ? PODIUM[i] : "";
        });
      });
    });
    cards.forEach((c) => {
      c.honours = (c.honours || []).sort((a, b) => a.rank - b.rank || b.stat.weight - a.stat.weight);
      c.fx = c.fx || "";
    });
    return cards;
  }

  // --- Role leaders -----------------------------------------------------------
  // Leaderboards ranks each role by a rating: the average percentile across the
  // stats that matter for that role, over all heroes played, per 10 minutes. It's
  // shown on a scale that starts at 50, as in sports games.
  const ROLE_STATS = {
    Tank: ["damage_blocked", "eliminations", "final_blows", "hero_damage", "deaths"],
    DPS: ["final_blows", "eliminations", "hero_damage", "solo_kills", "deaths"],
    Support: ["healing", "assists", "eliminations", "deaths"],
  };

  // cards: one tier's (or the whole league's) cards. Returns the role's players, best first,
  // each with their place, rating and how they did on each stat.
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
      const score = Math.round((parts.reduce((a, p) => a + p.pct * p.stat.weight, 0) / total) * 100);
      return { card: c, score, rating: 50 + Math.round(score / 2), parts, n: group.length };
    });
    rated.sort((a, b) => b.score - a.score || b.card.totalSeconds - a.card.totalSeconds);
    rated.forEach((r, i) => { r.place = i + 1; });
    return rated;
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
    DPS: '<path stroke="none" transform="scale(2.667)" d="M4 21V9c0-2.5 1-4.5 2-6 1 1.5 2 3.5 2 6v12H4ZM10 21V9c0-2.5 1-4.5 2-6 1 1.5 2 3.5 2 6v12h-4ZM16 21V9c0-2.5 1-4.5 2-6 1 1.5 2 3.5 2 6v12h-4Z"/>',  // three bullets, as in the app
    Support: '<path d="M26 12h12v14h14v12H38v14H26V38H12V26h14Z"/>',
  };

  window.KabaHeroes = {
    buildCards: buildAll, roleOf, fmt, unit, duration, monogram, poolName, ICONS, TIERS, STATS,
    MIN_SECONDS, MIN_POOL, KEY_STATS, MIN_TOTAL, TOP, ROLE_STATS, roleLeaders,
  };
})();