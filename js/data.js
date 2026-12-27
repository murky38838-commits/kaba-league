// Loads the league from its database, or else from the sheet's published CSVs, and works out eligibility details.
// No backend: everything happens in the browser.
(function () {
  "use strict";

  const SAMPLE = {
    players: "data/sample/players.csv",
    teams: "data/sample/teams.csv",
    prerequisites: "data/sample/prerequisites.csv",
    confirmations: "data/sample/confirmations.csv",
    matches: "data/sample/matches.csv",
    maps: "data/sample/maps.csv",
    mvp_votes: "data/sample/mvp_votes.csv",
    player_stats: "data/sample/player_stats.csv",
    fixtures: "data/sample/fixtures.csv",
    free_agents: "data/sample/free_agents.csv",
  };

  // Newer tabs: if one isn't published yet, the site carries on without it.
  const OPTIONAL = ["player_stats", "fixtures", "free_agents"];

  // Overwatch game-mode types (keep in step with MAP_MODES in league/schema.py).
  const MODES = ["Control", "Escort", "Hybrid", "Push", "Flashpoint", "Clash"];

  // What a knockout match has as its week. Those don't count in the table (keep in step with league/bracket.py).
  const KNOCKOUT = /^(second bracket )?(round of \d+|((upper|lower|grand) )?(quarter-|semi-)?finals?|grand final rematch|third place|(upper|lower) round \d+)(?=$|,| \d)/i;

  // RFC 4180 CSV parser: handles quoted fields, commas, quotes and newlines.
  function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;
    text = text.replace(/^﻿/, "");
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else inQuotes = false;
        } else field += c;
      } else if (c === '"') inQuotes = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function toRecords(rows) {
    if (!rows.length) return [];
    const headers = rows[0].map((h) => h.trim());
    return rows.slice(1)
      .filter((r) => r.some((c) => c.trim() !== ""))
      .map((r) => {
        const rec = {};
        headers.forEach((h, i) => { if (h) rec[h] = (r[i] || "").trim(); });
        return rec;
      });
  }

  // One that fails is tried again before giving up: with the sheet, each page needs ten downloads.
  async function download(url, how) {
    const once = () => fetch(url, Object.assign({ cache: "no-store" }, how));
    try {
      const res = await once();
      if (res.status < 500 && res.status !== 429) return res;
    } catch (e) { /* try again below */ }
    await new Promise((done) => setTimeout(done, 700));
    return once();
  }

  // Everything in the database takes one request, and it only sends the tables that have changed since this browser last looked.
  async function fetchDatabase() {
    const { url, key } = DATABASE, KEPT = "kaba-league", want = (tables) => Object.fromEntries(names.map((n) => [n, tables[n] ? tables[n].n : 0]));
    let kept = {};
    try {
      const was = JSON.parse(localStorage.getItem(KEPT));
      if (was.url === url && names.every((n) => Array.isArray(was.tables[n].rows))) kept = was.tables;
    } catch (e) { /* nothing kept yet */ }
    const asked = download(`${url}/rest/v1/rpc/league_read`, { method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: JSON.stringify({ have: want(kept) }) });
    let timer;
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error("The database didn't answer in time.")), 9000); });
    const res = await Promise.race([asked, late]).finally(() => clearTimeout(timer));
    if (!res.ok) throw new Error(`The database returned an error (${res.status}).`);
    const news = await res.json(), tables = Object.assign({}, kept, news), text = (v) => (v === null ? "" : typeof v === "boolean" ? String(v).toUpperCase() : String(v));
    if (!names.every((n) => tables[n])) throw new Error("The database didn't send every table.");
    if (Object.keys(news).length) try { localStorage.setItem(KEPT, JSON.stringify({ url, tables })); } catch (e) { /* there's no room, or it isn't allowed */ }
    return Object.fromEntries(names.map((n) => [n, toRecords([tables[n].columns, ...tables[n].rows.map((r) => r.map(text))])]));
  }

  async function fetchCSV(name, url, once) {
    let res;
    try {
      res = await (once ? fetch(url, { cache: "no-store" }) : download(url));
    } catch (e) {
      throw new Error(`Couldn't download the ${name} data. Check your connection and try again.`);
    }
    if (!res.ok) throw new Error(`The ${name} data returned an error (${res.status}). Check its link in js/config.js.`);
    const text = await res.text();
    if (/^\s*<(!doctype|html)/i.test(text)) {
      throw new Error(`The ${name} link returned a web page, not CSV. Make sure that tab is published to the web as CSV.`);
    }
    return toRecords(parseCSV(text));
  }

  function bool(v) {
    return ["true", "yes", "y", "1", "x", "✓"].includes(String(v).trim().toLowerCase());
  }

  function parseDate(v) {
    if (!v) return null;
    const d = new Date(v);
    return isNaN(d) ? null : d;
  }

  function escapeHTML(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function build(raw, sample) {
    const prereqs = raw.prerequisites
      .filter((p) => p.prereq_id)
      .map((p) => ({
        id: p.prereq_id,
        name: p.name || p.prereq_id,
        description: p.description || "",
        how: p.how_to_complete || "",
        required: p.required === undefined || p.required === "" ? true : bool(p.required),
        active: p.active === undefined || p.active === "" ? true : bool(p.active),
        proof: (p.proof || "").toLowerCase(), // what players send: "picture", "rank" or nothing
      }))
      .filter((p) => p.active);

    const done = new Map(); // player id -> Set of prereq ids
    raw.confirmations.forEach((c) => {
      if (!c.player_discord_id || !c.prereq_id) return;
      if (!done.has(c.player_discord_id)) done.set(c.player_discord_id, new Set());
      done.get(c.player_discord_id).add(c.prereq_id);
    });

    const teams = raw.teams
      .filter((t) => t.team_id)
      .map((t) => ({ id: t.team_id, name: t.team_name || t.team_id, captainId: t.captain_discord_id, createdAt: t.created_at || "", logo: t.logo || "", members: [] }));
    const teamById = new Map(teams.map((t) => [t.id, t]));

    const players = raw.players
      .filter((p) => p.discord_id)
      .map((p) => {
        const mine = done.get(p.discord_id) || new Set();
        const team = teamById.get(p.team_id) || null;
        return {
          id: p.discord_id,
          name: p.discord_name || "(unknown)",
          battletag: p.battletag || "",
          role: p.role || "",
          hero: p.hero || "", // their favourite, for before they have any stats
          rank: p.peak || "", // their highest, once an admin has confirmed it. It sets their points (see herostats.js)
          plays: p.peak ? ["Tank", "DPS", "Support"].filter((r) => !p.roles || p.roles.split(/\s+/).includes(r)) : [], // the roles they're approved for
          teamId: p.team_id || "",
          team,
          registeredAt: parseDate(p.registered_at),
          eligible: bool(p.eligible), // written by the bot
          completed: prereqs.filter((x) => mine.has(x.id)),
          missingRequired: prereqs.filter((x) => x.required && !mine.has(x.id)),
          missingOptional: prereqs.filter((x) => !x.required && !mine.has(x.id)),
        };
      });

    players.forEach((p) => { if (p.team) p.team.members.push(p); });
    teams.forEach((t) => {
      t.members.sort((a, b) => (b.id === t.captainId) - (a.id === t.captainId) || a.name.localeCompare(b.name));
      t.captain = t.members.find((m) => m.id === t.captainId) || null;
      t.eligibleCount = t.members.filter((m) => m.eligible).length;
      t.fullyEligible = t.members.length > 0 && t.eligibleCount === t.members.length;
    });
    teams.sort((a, b) => a.name.localeCompare(b.name));
    players.sort((a, b) => a.name.localeCompare(b.name));

    const league = buildLeague(raw, teams, teamById, players);
    return Object.assign({ players, teams, prereqs, loadedAt: new Date(), sample, playerStats: raw.player_stats || [],
      // Joining a team takes someone off the list.
      freeAgents: (raw.free_agents || []).map((a) => ({
        player: players.find((p) => p.id === a.player_discord_id), about: a.about || "",
        when: [daysFree(a.days || ""), a.availability].filter(Boolean).join(", "), rank: a.rank || "", second: a.second_role || "",
      })).filter((a) => a.player && !a.player.teamId),
      fixtures: buildFixtures(raw.fixtures || [], teamById, sample) }, league);
  }

  // "Mon Tue Wed Thu Fri" -> "Weekdays" (mirrors FreeAgent.when in league/games.py).
  function daysFree(text) {
    const picked = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].filter((d) => text.split(/\s+/).includes(d)).join(" ");
    return { "Mon Tue Wed Thu Fri Sat Sun": "Any day", "Mon Tue Wed Thu Fri": "Weekdays", "Sat Sun": "Weekends" }[picked] || picked;
  }

  // Matches, per-map results and MVP votes -> standings (mirrors league/leaderboard.py).
  function buildLeague(raw, teams, teamById, players) {
    const maps = (raw.maps || [])
      .filter((m) => m.match_id)
      .map((m) => ({ matchId: m.match_id, number: parseInt(m.map_number, 10) || 0, mode: m.mode, winnerId: m.winner_team_id || "" }));
    const knockouts = new Map((raw.fixtures || []).filter((f) => f.match_id && KNOCKOUT.test((f.week || "").trim())).map((f) => [f.match_id, f.week.trim()]));
    const matches = (raw.matches || [])
      .filter((m) => m.match_id)
      .map((m) => {
        const own = maps.filter((x) => x.matchId === m.match_id).sort((a, b) => a.number - b.number);
        const s1 = parseInt(m.team1_score, 10);
        const s2 = parseInt(m.team2_score, 10);
        const hasScore = !Number.isNaN(s1) && !Number.isNaN(s2);
        const score1 = hasScore ? s1 : own.filter((x) => x.winnerId === m.team1_id).length;
        const score2 = hasScore ? s2 : own.filter((x) => x.winnerId === m.team2_id).length;
        // Same rule as the sheet's formula; the sheet's own answer wins if present.
        const winnerId = m.winner_team_id
          || (score1 > score2 ? m.team1_id : score2 > score1 ? m.team2_id : m.tiebreak_winner_id || "");
        return {
          id: m.match_id,
          playedAt: parseDate(m.played_at),
          team1: teamById.get(m.team1_id) || { id: m.team1_id, name: m.team1_id },
          team2: teamById.get(m.team2_id) || { id: m.team2_id, name: m.team2_id },
          winnerId,
          tiebreak: !!m.tiebreak_winner_id && score1 === score2,
          note: m.note || "",
          knockout: knockouts.get(m.match_id) || "", // which round, like Quarter-final 1
          maps: own,
          score1,
          score2,
        };
      })
      .sort((a, b) => (b.playedAt || 0) - (a.playedAt || 0));

    const records = new Map(teams.map((t) => [t.id, {
      team: t, played: 0, wins: 0, losses: 0, mapWins: 0, mapDraws: 0, mapLosses: 0,
      byMode: Object.fromEntries(MODES.map((mode) => [mode, [0, 0, 0]])),
    }]));
    matches.filter((m) => !m.knockout).forEach((m) => {
      [m.team1.id, m.team2.id].forEach((side) => {
        const r = records.get(side);
        if (!r) return;
        r.played++;
        if (m.winnerId === side) r.wins++; else r.losses++;
        if (!m.maps.length) {
          // Score-only match: maps from the score, no modes or draws.
          const mine = side === m.team1.id ? m.score1 : m.score2;
          const theirs = side === m.team1.id ? m.score2 : m.score1;
          r.mapWins += mine;
          r.mapLosses += theirs;
          return;
        }
        m.maps.forEach((x) => {
          const slot = r.byMode[x.mode] || (r.byMode[x.mode] = [0, 0, 0]);
          if (!x.winnerId) { r.mapDraws++; slot[1]++; }
          else if (x.winnerId === side) { r.mapWins++; slot[0]++; }
          else { r.mapLosses++; slot[2]++; }
        });
      });
    });
    const standings = [...records.values()].map((r) => Object.assign(r, {
      winPct: r.played ? r.wins / r.played : 0,
      mapDiff: r.mapWins - r.mapLosses,
    })).sort((a, b) => b.wins - a.wins || b.winPct - a.winPct || b.mapDiff - a.mapDiff || a.team.name.localeCompare(b.team.name));

    const byPlayer = new Map(players.map((p) => [p.id, p]));
    const votes = new Map();
    (raw.mvp_votes || []).forEach((v) => {
      if (!byPlayer.has(v.player_discord_id)) return;
      votes.set(v.player_discord_id, (votes.get(v.player_discord_id) || 0) + 1);
    });
    const mvps = [...votes.entries()]
      .map(([id, n]) => ({ player: byPlayer.get(id), votes: n }))
      .sort((a, b) => b.votes - a.votes || a.player.name.localeCompare(b.player.name));

    return { matches, standings, mvps, modes: MODES };
  }

  // Streams a match can link to (keep in step with WATCH_SITES in league/fixtures.py)
  const STREAMS = /^https:\/\/(www\.|m\.)?(twitch\.tv|youtube\.com|youtu\.be|kick\.com)\/[^\s<>"'\\]+$/i;

  // Upcoming matches, soonest first; ones without a time come last. Only tidied
  // rows count (Murky turns typed dates into UTC), so nothing shows a wrong time.
  function buildFixtures(rows, teamById, sample) {
    const start = (v) => (/^\d{4}-\d\d-\d\dT[\d:]+Z$/.test(v || "") ? parseDate(v) : null);
    const list = rows
      .filter((f) => f.fixture_id && teamById.has(f.team1_id) && teamById.has(f.team2_id))
      .map((f) => {
        const status = (f.status || "scheduled").toLowerCase();
        const team1 = teamById.get(f.team1_id), team2 = teamById.get(f.team2_id);
        return { id: f.fixture_id, week: f.week || "", team1, team2, start: start(f.starts_at), status, open: status === "scheduled", matchId: f.match_id || "", note: f.note || "",
          watch: STREAMS.test(f.watch_url || "") ? f.watch_url : "" };
      });
    const times = list.filter((f) => f.start).map((f) => +f.start);
    if (sample && times.length) {
      // Keep the demo current: its first match is always about a day away (league/demo.py does the same).
      const days = Math.ceil((Date.now() + 12 * 3600e3 - Math.min(...times)) / 86400e3);
      list.forEach((f) => { if (f.start) f.start = new Date(+f.start + days * 86400e3); });
    }
    return list.sort((a, b) => (a.start || Infinity) - (b.start || Infinity));
  }

  // Demo or real league: ?demo or ?real in the address, else defaultView in config.js.
  // MODE is what links must carry to stay in the current one ("" when it's the default).
  const query = new URLSearchParams(location.search);
  const DEMO_FIRST = (window.KABA_CONFIG || {}).defaultView === "demo";
  const DEMO = query.has("real") ? false : query.has("demo") || DEMO_FIRST;
  const MODE = DEMO === DEMO_FIRST ? "" : DEMO ? "demo" : "real";
  // Sample data only when nothing is configured, so real and fake never mix.
  const cfg = (window.KABA_CONFIG && window.KABA_CONFIG.csv) || {};
  const DATABASE = Object.assign({ url: "", key: "" }, (window.KABA_CONFIG || {}).database);
  const names = Object.keys(SAMPLE), LINKED = names.some((n) => cfg[n]);
  const SAMPLED = DEMO || (!DATABASE.url && !LINKED);

  async function load() {
    const sample = SAMPLED;
    let late = false; // the database isn't answering, so this is the copy that's made in the sheet each night
    if (!sample && DATABASE.url) {
      if (!DATABASE.key.startsWith("sb_publishable_")) throw new Error("The database's key in js/config.js should start with sb_publishable_. If it starts with sb_secret_, delete that key in Supabase straight away and make another.");
      try {
        return Object.assign(build(await fetchDatabase(), false), { from: "database" });
      } catch (e) {
        if (!LINKED) throw e;
        console.warn(e.message);
        late = true;
      }
    }
    const results = await Promise.all(names.map((n) => {
      const url = sample ? SAMPLE[n] : cfg[n];
      if (!url) return [];
      const optional = !sample && OPTIONAL.includes(n), rows = fetchCSV(n, url, optional);
      return optional ? rows.catch((e) => { console.warn(e.message); return []; }) : rows;
    }));
    const raw = Object.fromEntries(names.map((n, i) => [n, results[i]]));
    return Object.assign(build(raw, sample), { from: sample ? "sample" : late ? "copy" : "sheet" });
  }

  window.Kaba = { DEMO, MODE, DEMO_FIRST, SAMPLED, load, parseCSV, toRecords, escapeHTML, build };
})();
