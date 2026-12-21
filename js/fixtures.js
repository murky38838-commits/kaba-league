// Fixtures: upcoming matches by day, filtered by tier and team, with the next
// one up top and an "Add to calendar" file. Times show in the visitor's zone.
(function () {
  "use strict";
  const { esc } = window.KabaUI;
  const C = window.KabaCrest;
  const cfg = window.KABA_CONFIG || {};
  const { MODE } = window.Kaba;
  const HOUR = 3600e3;

  const teamHref = (t) => `team.html?team=${encodeURIComponent(t.id)}${MODE ? `&${MODE}` : ""}`;
  const time = (d) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const day = (d) => d.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });

  function until(d) {
    const mins = Math.round((d - Date.now()) / 60000);
    if (mins <= 0) return "Playing now";
    if (mins < 60) return `In ${mins} min`;
    const h = Math.floor(mins / 60);
    if (h < 48) return `In ${h}h ${mins % 60}m`;
    return `In ${Math.floor(h / 24)} days`;
  }

  function side(t, cls) {
    return `<a class="fx-side ${cls}" href="${teamHref(t)}">${C.svg(t, { cls: "fx-crest" })}<span>${esc(t.name)}</span></a>`;
  }

  function hero(f) {
    const [a, b] = [C.colors(f.team1)[0], C.colors(f.team2)[0]];
    return `
      <section class="fx-next" style="--a:${a};--b:${b}" aria-label="Next match">
        <div class="fx-next-top"><span class="tv-kicker">Next match${f.tier ? ` · ${esc(f.tier)}` : ""}${f.week ? ` · ${esc(f.week)}` : ""}</span></div>
        ${side(f.team1, "left")}
        <div class="fx-next-mid"><b>VS</b><strong data-until="${+f.start}">${until(f.start)}</strong><span>${esc(day(f.start))}, ${time(f.start)}</span></div>
        ${side(f.team2, "right")}
      </section>`;
  }

  function row(f) {
    return `
      <li class="fx-row">
        <span class="fx-time">${f.start ? time(f.start) : "TBC"}</span>
        ${side(f.team1, "left")}<span class="fx-vs">vs</span>${side(f.team2, "right")}
        <span class="fx-meta">${[f.tier, f.week, f.note].filter(Boolean).map(esc).join(" · ")}</span>
      </li>`;
  }

  function byDay(games) {
    const groups = new Map();
    games.forEach((f) => {
      const key = f.start ? day(f.start) : "Time to be confirmed";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(f);
    });
    return [...groups].map(([name, list]) => `
      <section class="panel fx-day"><h2>${esc(name)}</h2><ul class="fx-list">${list.map(row).join("")}</ul></section>`).join("");
  }

  // A calendar file for the matches on screen (an hour and a half each).
  function calendar(games) {
    const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
    const text = (s) => String(s).replace(/([\\;,])/g, "\\$1").replace(/\n/g, "\\n");
    const league = cfg.leagueName || "League";
    const events = games.filter((f) => f.start).map((f) => [
      "BEGIN:VEVENT", `UID:${f.id}@kaba-league`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(f.start)}`,
      `DTEND:${stamp(new Date(+f.start + 1.5 * HOUR))}`, `SUMMARY:${text(`${f.team1.name} vs ${f.team2.name}`)}`,
      `DESCRIPTION:${text([league, f.tier, f.week, f.note].filter(Boolean).join(" - "))}`, "END:VEVENT"].join("\r\n"));
    return ["BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${text(league)}//Fixtures//EN`, ...events, "END:VCALENDAR", ""].join("\r\n");
  }

  let timer = null;
  function render(m, root) {
    document.body.classList.add("wide");
    C.assign(m.teams);
    clearInterval(timer);
    const q = new URLSearchParams(location.search);
    const order = (window.KabaHeroes || {}).TIERS || [];
    const rank = (t) => (order.includes(t) ? order.indexOf(t) : 99);
    const tiers = [...new Set(m.teams.map((t) => t.tier).filter(Boolean))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    let team = m.teams.find((t) => t.id === q.get("team")) || null;
    let tier = team ? team.tier : tiers.includes(q.get("tier")) ? q.get("tier") : "";

    function draw() {
      const p = new URLSearchParams();
      if (team) p.set("team", team.id); else if (tier) p.set("tier", tier);
      const s = [p.toString(), MODE].filter(Boolean).join("&");
      history.replaceState(null, "", `fixtures.html${s ? `?${s}` : ""}`);

      const all = m.fixtures.filter((f) => f.open && (!f.start || +f.start > Date.now() - 3 * HOUR));
      const games = all.filter((f) => (team ? f.team1.id === team.id || f.team2.id === team.id : !tier || f.tier === tier));
      const next = games.find((f) => f.start);
      const tabs = tiers.length ? `
        <div class="tier-tabs" role="group" aria-label="Tier">
          ${tiers.concat("").map((t) => `<button type="button" class="tier-tab" data-tier="${esc(t)}" aria-pressed="${t === tier}">${esc(t || "All tiers")}</button>`).join("")}
        </div>` : "";
      const options = m.teams.filter((t) => !tier || t.tier === tier);
      root.innerHTML = `
        <h1 class="page-title">Fixtures</h1>
        <div class="fx-bar">${tabs}
          <label class="fx-pick"><span class="sr-only">Team</span><select id="fx-team"><option value="">All teams</option>
            ${options.map((t) => `<option value="${esc(t.id)}"${team === t ? " selected" : ""}>${esc(t.name)}</option>`).join("")}</select></label>
          ${next ? '<button type="button" class="btn btn-ghost" id="fx-ics">Add to calendar</button>' : ""}
        </div>
        ${next ? hero(next) : ""}
        ${games.length ? `<p class="page-sub">${games.length} upcoming match${games.length === 1 ? "" : "es"}. Times are in your own time zone.</p><div class="fx-days">${byDay(games)}</div>`
          : `<section class="panel"><p class="empty">${m.fixtures.length ? "No upcoming matches here." : "No fixtures yet. They'll appear here once the season is scheduled."}</p></section>`}`;

      root.querySelectorAll(".tier-tab").forEach((b) => b.addEventListener("click", () => { tier = b.dataset.tier; team = null; draw(); }));
      root.querySelector("#fx-team").addEventListener("change", (e) => {
        team = m.teams.find((t) => t.id === e.target.value) || null;
        draw();
        root.querySelector("#fx-team").focus();
      });
      const ics = root.querySelector("#fx-ics");
      if (ics) ics.addEventListener("click", () => {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([calendar(games)], { type: "text/calendar" }));
        a.download = `${team ? team.id : tier ? tier.toLowerCase().replace(/\s+/g, "-") : "league"}-fixtures.ics`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
    }
    draw();
    timer = setInterval(() => {
      const el = root.querySelector("[data-until]");
      if (el) el.textContent = until(new Date(+el.dataset.until));
    }, 30000);
  }

  window.KabaUI.page({ active: "fixtures", render });
})();
