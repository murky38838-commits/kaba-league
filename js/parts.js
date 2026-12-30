// Pieces used on more than one page: results, the next match, tables, player
// cards and the steps to joining.
(function () {
  "use strict";
  const { esc, href, app, nm } = window.KabaUI;
  const H = window.KabaHeroes;
  const C = window.KabaCrest;
  const K = window.KabaCard;
  const cfg = window.KABA_CONFIG || {};
  const HOUR = 3600e3;

  const teamHref = (t, player) => href("team.html", { team: t.id, player });
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || `${one}s`}`;
  const clock = (d) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const day = (d) => d.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  const date = (d) => d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });

  // ---- Ranks and points --------------------------------------------------------------
  // Everyone's worth points for their highest rank, and the five who play can only add up to so many.
  const FIVES = [ // tank, two damage, two support
    ["Five Diamonds", [5, 5, 5, 5, 5]], ["Three Grandmasters and two Golds", [7, 7, 2, 7, 2]],
    ["A Champion, two Masters, an Emerald and a Silver", [6, 8, 1, 6, 4]], ["Five Masters", [6, 6, 6, 6, 6]],
  ];
  function points() {
    const five = ([name, all]) => {
      const total = all.reduce((a, b) => a + b, 0), over = total - H.MOST;
      return `<li${over > 0 ? ' class="over"' : ""}><p><b>${name}</b><strong>${total}<small> points</small></strong></p>
        <span class="gauge" aria-hidden="true">${all.map((n, i) => `<i data-role="${["Tank", "DPS", "DPS", "Support", "Support"][i]}" style="flex-grow:${n}">${n}</i>`).join("")}</span>
        <small>${over > 0 ? `${over} too many, so they can't all play at once.` : "They can play."}</small></li>`;
    };
    return `<section class="part" id="points"><h2>Mix your ranks</h2>
      <p class="page-sub">You're worth points for your highest rank over the last four Overwatch seasons, on any role. The five who play can add up to ${H.MOST} at most, so it takes more than five great players.</p>
      <ul class="worths">${H.RANKS.slice().reverse().map((r) => `<li><span>${r}</span><b>${H.POINTS[r]}</b></li>`).join("")}</ul>
      <ul class="fives">${FIVES.map(five).join("")}</ul></section>`;
  }

  // ---- Matches ---------------------------------------------------------------------
  // One team in a match: a link to its page, unless it has left the league.
  function side(t, cls) {
    const inside = `<span class="fx-badge" aria-hidden="true">${C.svg(t, { cls: "fx-crest" })}</span><span>${esc(t.name)}</span>`;
    return t.members ? `<a class="fx-side ${cls}" href="${teamHref(t)}">${inside}</a>` : `<span class="fx-side ${cls}">${inside}</span>`;
  }

  // A finished match: the winners in their colours, the losers faded.
  function result(x, more = "") {
    const left = x.winnerId === x.team1.id;
    const about = [x.knockout, x.playedAt && date(x.playedAt), x.tiebreak && "won on a tiebreak", x.note].filter(Boolean);
    return `
      <li class="fx-row res${left ? "" : " right"}" style="--w:${C.colors(left ? x.team1 : x.team2)[0]}">
        ${side(x.team1, left ? "left" : "left lost")}<b class="fx-mid">${x.score1} - ${x.score2}</b>${side(x.team2, left ? "right lost" : "right")}
        <small>${about.map(esc).join(" · ")}</small>${more}
      </li>`;
  }

  // A match still to come, with its time in the middle. dated: say which day too. weekly: its week is above it already.
  function coming(f, dated, weekly) {
    const [a, b] = [C.colors(f.team1)[0], C.colors(f.team2)[0]];
    const about = [weekly ? "" : f.week, f.note].filter(Boolean);
    return `
      <li class="fx-row soon" style="--a:${a};--b:${b}">
        ${side(f.team1, "left")}<b class="fx-mid">${!f.start ? "TBC" : playing(f) ? LIVE : clock(f.start)}</b>${side(f.team2, "right")}
        <small>${(dated && f.start ? [date(f.start)] : []).concat(about).map(esc).join(" · ")}</small>
      </li>`;
  }

  const LIVE = '<span class="live"><i aria-hidden="true"></i>On now</span>';
  const playing = (f) => !!f.start && +f.start <= Date.now();
  // Matches still to be played, or that started in the last three hours
  const ahead = (m) => m.fixtures.filter((f) => f.open && (!f.start || +f.start > Date.now() - 3 * HOUR));

  function until(d) {
    const s = Math.floor((d - Date.now()) / 1000), two = (n) => String(n).padStart(2, "0");
    if (s <= 0) return "On now";
    const days = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
    return days ? `${days}d ${h}h ${two(m)}m` : `${h}:${two(m)}:${two(s % 60)}`;
  }
  setInterval(() => document.querySelectorAll("[data-until]").forEach((el) => {
    const text = until(new Date(+el.dataset.until));
    if (el.textContent !== text) el.textContent = text;
  }), 1000);

  // The next match, big, counting down to its start.
  function nextMatch(f, title = "Next match") {
    const [a, b] = [C.colors(f.team1)[0], C.colors(f.team2)[0]];
    const pick = !playing(f) && app("match", f.id);
    const host = f.watch ? new URL(f.watch).hostname : "", site = /twitch/.test(host) ? "Twitch" : /youtu/.test(host) ? "YouTube" : "Kick";
    return `
      <section class="fx-next" style="--a:${a};--b:${b}" aria-label="${esc(title)}">
        <p class="fx-next-top"><b>${playing(f) ? LIVE : esc(title)}</b><span>${esc(f.week)}</span></p>
        ${side(f.team1, "left")}
        <p class="fx-next-mid"><b>VS</b><strong data-until="${+f.start}">${until(f.start)}</strong><span>${esc(day(f.start))}, ${clock(f.start)}</span></p>
        ${side(f.team2, "right")}
        ${f.watch || pick ? `<p class="fx-next-go">${f.watch ? `<a class="btn watch" href="${esc(f.watch)}" target="_blank" rel="noopener">Watch on ${site}</a>` : ""}${pick ? `<a class="btn btn-ghost" href="${esc(pick)}">Pick the winner</a>` : ""}</p>` : ""}
      </section>`;
  }

  // ---- Tables ----------------------------------------------------------------------
  // How a team's last few matches went, oldest first
  function dots(m, team, n = 5) {
    const form = m.matches.filter((x) => x.team1.id === team.id || x.team2.id === team.id).slice(0, n).reverse().map((x) => x.winnerId === team.id);
    return form.length ? `<span class="dots" role="img" aria-label="Last ${form.length}: ${form.map((w) => (w ? "won" : "lost")).join(", ")}">${form.map((w) => `<i${w ? ' class="w"' : ""}></i>`).join("")}</span>` : "";
  }
  const teamLink = (t) => `<a class="lb-team" href="${teamHref(t)}"><span aria-hidden="true">${C.svg(t, { cls: "lb-crest" })}</span><span>${esc(t.name)}</span></a>`;
  const tint = (t) => `style="--w:${C.colors(t)[0]}"`;

  // Someone's place in a list that's already in order: equal scores share one.
  const place = (list, row, score) => 1 + list.findIndex((x) => score(x) === score(row));

  // ---- Players ---------------------------------------------------------------------
  let made = null; // everyone's cards, worked out once each time the data loads
  function cards(m) {
    if (!made || made.model !== m) {
      const list = H.buildCards(m);
      made = { model: m, list, byId: new Map(list.map((c) => [c.player.id, c])) };
    }
    return made;
  }
  // A role's rated players, best first: at one rank, or everyone's with ""
  const rated = (m, role) => cards(m).list.filter((c) => c.rated && c.player.role === role).map((c) => c.rated).sort((a, b) => a.place - b.place);
  const leaders = (m, rank, role) => rated(m, role).filter((r) => !rank || r.card.player.rank === rank);
  // The ranks that have somebody rated, best first
  const ranksOf = (m) => H.RANKS.filter((rank) => cards(m).list.some((c) => c.rated && c.player.rank === rank));

  // A top player's card. place: 1, 2 or 3, or nothing to show their role instead.
  const PLACES = ["", "1st", "2nd", "3rd"];
  function splash(r, { place: number, first } = {}) {
    const c = r.card, p = c.player, team = p.team;
    const hero = K.heroOf(c), best = c.honours && c.honours[0], role = K.ROLE_NAMES[p.role] || p.role;
    return `
      <button type="button" class="lb-card${c.fx ? ` fx-${c.fx}` : ""}${first ? " first" : ""}" data-player="${esc(p.id)}" data-role="${esc(p.role)}"
        aria-haspopup="dialog" aria-label="${number ? PLACES[number] : `Best ${esc(role.toLowerCase())}`}: ${esc(p.name)}, ${esc(hero)}, rating ${r.rating}. Open full stats">
        ${K.fxLayer(c.fx)}
        <span class="lb-card-in">
          <span class="lb-art" style="--focus:${K.focusOf(hero)}">
            ${K.fullArt(hero, "lb-art-full") || K.heroArt(hero, "lb-art-portrait")}
          </span>
          ${number ? `<span class="lb-place">${PLACES[number]}</span>` : `<span class="lb-place role"><span class="lb-role-icon">${K.roleIcon(p.role)}</span><span class="lb-role-name">${esc(role)}</span></span>`}
          <span class="lb-rating"><b>${r.rating}</b><small>Rating</small></span>
          <span class="lb-card-text">
            <span class="lb-card-name name" data-fit="${first ? 26 : 18}">${nm(p.name)}</span>
            <span class="lb-card-hero">${esc(hero)}${first && best ? ` · #${best.rank} ${esc(best.stat.label.toLowerCase())}` : ""}</span>
            ${team ? `<span class="lb-card-team">${C.svg(team, { cls: "lb-card-crest" })}<span>${esc(team.name)}</span></span>` : ""}
          </span>
        </span>
      </button>`;
  }

  // The pop-up with a player's full stats. Its arrows step through ids.
  function openPlayer(m, ids, id, opener) {
    const { byId } = cards(m);
    K.openDialog({
      ids: ids.filter((x) => byId.has(x)), id, opener,
      get: (pid) => {
        const c = byId.get(pid), team = c.player.team;
        return { card: c, team, href: team ? teamHref(team, pid) : "" };
      },
    });
  }

  // ---- Joining ---------------------------------------------------------------------
  // Until sign-ups start: the day they do, and what that means for anyone who can't wait. Empty once they have, or if there's no date.
  function early() {
    const at = new Date(`${cfg.signUpsOpen}T00:00:00`);
    return new Date() < at ? [at.toLocaleDateString([], { day: "numeric", month: "long" }).replace(/ /g, "\u00a0"), "You can register now, but admins won't check anyone before then."] : [];
  }

  // The three steps to playing. m: the league, once it has loaded. (The wins are WINS and ROLE_WINS in league/approval.py.)
  function steps(m) {
    const link = app(), needs = m ? m.prereqs.filter((p) => p.required) : [], to = (page, text) => (link ? `<a href="${esc(app(page))}">${text}</a>` : text);
    return `
      <ol class="join">
        <li><h3>Sign up</h3><p>Open ${link ? `the <a href="${esc(link)}">league app</a>` : "the league app"}, sign in with Discord, and add your BattleTag, main role and favourite hero.</p></li>
        <li><h3>Get checked</h3><p>You need 125 wins over the last four Overwatch seasons, and 25 over the last two on each role you'll play. Send screenshots, and an admin checks them.</p>
          ${needs.length ? `<ul class="needs">${needs.map((p) => `<li>${esc(p.name)}</li>`).join("")}</ul>` : ""}</li>
        <li><h3>Get a team</h3><p>${to("newteam", "Set one up")} with a name and a logo, then send your friends a link to join. Or list yourself as a free agent, and captains can invite you.</p></li>
      </ol>`;
  }

  window.KabaParts = {
    HOUR, plural, clock, day, date, teamHref, points, side, result, coming, ahead, playing, nextMatch,
    dots, teamLink, tint, place, cards, leaders, ranksOf, splash, openPlayer, early, steps,
  };
})();
