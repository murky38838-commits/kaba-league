// League numbers: headline figures and three charts, mostly for the admins.
(function () {
  "use strict";
  const { esc } = window.KabaUI;
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  const C = {
    series: v("--series-1"), ok: v("--ok"), no: v("--no"),
    text: v("--text"), text2: v("--text-2"), grid: v("--grid"),
    surface: v("--surface"), font: v("--font"),
  };
  let charts = [];

  function pct(n, d) { return d ? Math.round((n / d) * 100) : 0; }

  function tile(label, value, note) {
    return `<div class="tile"><div class="tile-label">${label}</div>
      <div class="tile-value">${value}</div><div class="tile-note">${note}</div></div>`;
  }

  function tableView(headers, rows) {
    const head = headers.map((h, i) => `<th${i ? ' class="num"' : ""}>${h}</th>`).join("");
    const body = rows.map((r) => `<tr>${r.map((c, i) => `<td${i ? ' class="num"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("");
    return `<details class="table-view"><summary>Show as table</summary>
      <table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></details>`;
  }

  function chartPanel(id, title, sub, body, wide) {
    return `<section class="panel${wide ? " wide" : ""}" aria-labelledby="${id}-h">
      <h2 id="${id}-h">${title}</h2><p class="sub">${sub}</p>${body}</section>`;
  }

  function baseOptions() {
    return {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "nearest", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#0b0f19",
          borderColor: "rgba(255,255,255,0.15)",
          borderWidth: 1,
          titleColor: C.text,
          bodyColor: C.text,
          padding: 10,
          displayColors: false,
        },
      },
    };
  }

  function axisStyle(extra) {
    return Object.assign({
      grid: { color: C.grid, drawTicks: false },
      border: { display: false },
      ticks: { color: C.text2, padding: 6, font: { family: C.font, size: TEXT } },
    }, extra || {});
  }

  // Names down the side of a chart, over as many lines as they need so none is cut off. Text grows with the size someone's browser is set to.
  const TEXT = Math.round(Math.min(20, 0.8125 * parseFloat(getComputedStyle(document.documentElement).fontSize)));
  const pen = document.createElement("canvas").getContext("2d");
  const sideRoom = (width) => Math.min(200, width * 0.4);
  function nameLines(text, room) {
    pen.font = `${TEXT}px ${C.font}`;
    const out = [""], fits = (s) => pen.measureText(s).width <= room;
    text.split(" ").forEach((word) => {
      const line = out[out.length - 1] ? `${out[out.length - 1]} ${word}` : word;
      if (fits(line)) { out[out.length - 1] = line; return; }
      if (out[out.length - 1]) out.push("");
      [...word].forEach((c) => {
        if (out[out.length - 1] && !fits(out[out.length - 1] + c)) out.push("");
        out[out.length - 1] += c;
      });
    });
    return out;
  }
  function sideNames(names) {
    return axisStyle({ grid: { display: false }, ticks: { color: C.text2, padding: 6, font: { family: C.font, size: TEXT },
      callback(value) { return nameLines(names[value], sideRoom(this.chart.width)); } } });
  }
  function rowHeight(names, least) { // tall enough for the name with the most lines
    const width = document.documentElement.clientWidth, room = sideRoom((width > 860 ? Math.min(width, 1200) / 2 : width) - 64);
    return Math.max(least, ...names.map((n) => nameLines(n, room).length * TEXT * 1.25 + 8));
  }

  // 1. Prerequisite completion: share of registered players who have each one.
  function prereqChart(m) {
    const total = m.players.length;
    const rows = m.prereqs.map((p) => {
      const n = m.players.filter((pl) => pl.completed.some((c) => c.id === p.id)).length;
      return { label: `${p.name}${p.required ? "" : " (optional)"}`, n, pct: pct(n, total) };
    });
    const names = rows.map((r) => r.label);
    const height = Math.max(140, rows.length * rowHeight(names, 44) + 40);
    const body = total && rows.length
      ? `<div class="chart-box" style="height:${height}px"><canvas id="c-prereq" role="img"
           aria-label="Percentage of players who have completed each prerequisite"></canvas></div>`
        + tableView(["Prerequisite", "Players done", "%"], rows.map((r) => [r.label, `${r.n} of ${total}`, `${r.pct}%`]))
      : '<p class="empty">No players or prerequisites yet.</p>';
    return {
      html: chartPanel("prereq", "Prerequisite completion", "Share of registered players who have each one confirmed", body),
      draw() {
        if (!total || !rows.length) return;
        const opts = baseOptions();
        opts.indexAxis = "y";
        opts.interaction = { mode: "nearest", axis: "y", intersect: false };
        opts.plugins.tooltip.callbacks = { label: (ctx) => `${rows[ctx.dataIndex].n} of ${total} players (${rows[ctx.dataIndex].pct}%)` };
        opts.scales = {
          x: axisStyle({ min: 0, max: 100, ticks: { color: C.text2, callback: (t) => `${t}%`, stepSize: 25 } }),
          y: sideNames(names),
        };
        charts.push(new Chart(document.getElementById("c-prereq"), {
          type: "bar",
          data: {
            labels: names,
            datasets: [{ data: rows.map((r) => r.pct), backgroundColor: C.series, borderRadius: 4, borderSkipped: "start", barThickness: 18 }],
          },
          options: opts,
        }));
      },
    };
  }

  // 2. Who can play and who can't yet, per team (stacked, counts).
  function teamChart(m) {
    const teams = m.teams.filter((t) => t.members.length);
    const names = teams.map((t) => t.name);
    const height = Math.max(140, teams.length * rowHeight(names, 40) + 70);
    const body = teams.length
      ? `<div class="chart-box" style="height:${height}px"><canvas id="c-team" role="img"
           aria-label="Players per team who can play, and who can't yet"></canvas></div>`
        + tableView(["Team", "Can play", "Can't play yet"], teams.map((t) => [t.name, t.eligibleCount, t.members.length - t.eligibleCount]))
      : '<p class="empty">No teams with players yet.</p>';
    return {
      html: chartPanel("team", "Who can play, by team", "Players on each team", body),
      draw() {
        if (!teams.length) return;
        const opts = baseOptions();
        opts.indexAxis = "y";
        opts.interaction = { mode: "index", axis: "y", intersect: false };
        opts.plugins.tooltip.displayColors = true;
        opts.plugins.legend = {
          display: true,
          position: "top",
          align: "start",
          labels: { color: C.text2, boxWidth: 12, boxHeight: 12, useBorderRadius: true, borderRadius: 3, font: { family: C.font, size: TEXT } },
        };
        const max = Math.max(...teams.map((t) => t.members.length));
        opts.scales = {
          x: axisStyle({ stacked: true, min: 0, suggestedMax: max, ticks: { color: C.text2, precision: 0, stepSize: 1 } }),
          y: Object.assign(sideNames(names), { stacked: true }),
        };
        const ds = (label, data, color) => ({
          label, data, backgroundColor: color, borderColor: C.surface, borderWidth: { right: 2 },
          borderRadius: 4, borderSkipped: false, barThickness: 18,
        });
        charts.push(new Chart(document.getElementById("c-team"), {
          type: "bar",
          data: {
            labels: names,
            datasets: [
              ds("✓ Can play", teams.map((t) => t.eligibleCount), C.ok),
              ds("✗ Can't play yet", teams.map((t) => t.members.length - t.eligibleCount), C.no),
            ],
          },
          options: opts,
        }));
      },
    };
  }

  // 3. Registrations over time (cumulative, by day).
  function registrationChart(m) {
    const dates = m.players.map((p) => p.registeredAt).filter(Boolean).sort((a, b) => a - b);
    const byDay = new Map();
    dates.forEach((d) => {
      const key = d.toISOString().slice(0, 10);
      byDay.set(key, (byDay.get(key) || 0) + 1);
    });
    let running = 0;
    const points = [...byDay.entries()].map(([day, n]) => { running += n; return { day, n, total: running }; });
    const fmt = (iso) => new Date(iso + "T00:00:00").toLocaleDateString([], { day: "numeric", month: "short" });
    const body = points.length
      ? `<div class="chart-box" style="height:260px"><canvas id="c-reg" role="img"
           aria-label="Total registered players over time"></canvas></div>`
        + tableView(["Date", "New", "Total"], points.map((p) => [fmt(p.day), p.n, p.total]))
      : '<p class="empty">No registrations yet.</p>';
    return {
      html: chartPanel("reg", "Registrations over time", "Total players registered, by day", body, true),
      draw() {
        if (!points.length) return;
        const opts = baseOptions();
        opts.interaction = { mode: "index", intersect: false };
        opts.plugins.tooltip.callbacks = {
          title: (items) => fmt(points[items[0].dataIndex].day),
          label: (ctx) => `${points[ctx.dataIndex].total} registered (+${points[ctx.dataIndex].n} that day)`,
        };
        // Linear x in milliseconds, so gaps between days keep their real width.
        const ms = (iso) => new Date(iso + "T00:00:00").getTime();
        const DAY = 86400000;
        const first = ms(points[0].day);
        const last = ms(points[points.length - 1].day);
        opts.scales = {
          x: axisStyle({
            type: "linear",
            min: first - DAY / 2,
            max: last + DAY / 2,
            grid: { display: false },
            ticks: {
              color: C.text2, maxRotation: 0, autoSkip: true, maxTicksLimit: 7,
              stepSize: DAY * Math.max(1, Math.ceil((last - first) / DAY / 6)),
              callback: (t) => new Date(t).toLocaleDateString([], { day: "numeric", month: "short" }),
            },
            afterBuildTicks: (axis) => {
              // Start ticks on a real day boundary instead of half a day before.
              const step = axis.options.ticks.stepSize;
              axis.ticks = [];
              for (let t = first; t <= last; t += step) axis.ticks.push({ value: t });
            },
          }),
          y: axisStyle({ beginAtZero: true, ticks: { color: C.text2, precision: 0 } }),
        };
        charts.push(new Chart(document.getElementById("c-reg"), {
          type: "line",
          data: {
            datasets: [{
              data: points.map((p) => ({ x: ms(p.day), y: p.total })),
              borderColor: C.series, borderWidth: 2, tension: 0, stepped: false,
              pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: C.series,
              pointBorderColor: C.surface, pointBorderWidth: 2, fill: false,
            }],
          },
          options: opts,
        }));
      },
    };
  }

  function render(m, root) {
    charts.forEach((c) => c.destroy());
    charts = [];
    const total = m.players.length;
    const eligible = m.players.filter((p) => p.eligible).length;
    const teamsWithPlayers = m.teams.filter((t) => t.members.length).length;
    const fullTeams = m.teams.filter((t) => t.fullyEligible).length;

    const parts = [prereqChart(m), teamChart(m), registrationChart(m)];
    root.innerHTML = `
      <h1 class="page-title">League numbers</h1>
      <p class="page-sub">Who's registered, who can play, and how teams are shaping up.</p>
      <div class="tiles">
        ${tile("Players registered", total, `${m.players.filter((p) => !p.teamId).length} without a team`)}
        ${tile("Can play", `${pct(eligible, total)}%`, `${eligible} of ${total} players`)}
        ${tile("Teams", m.teams.length, `${teamsWithPlayers} with players`)}
        ${tile("Teams with everyone ready", fullTeams, `of ${m.teams.length} teams`)}
      </div>
      <div class="charts">${parts.map((p) => p.html).join("")}</div>`;

    if (typeof Chart === "undefined") {
      root.querySelectorAll(".chart-box").forEach((el) => {
        el.outerHTML = '<p class="empty">Charts couldn\'t load (no connection to the chart library). The tables below still work.</p>';
      });
      root.querySelectorAll("details.table-view").forEach((d) => { d.open = true; });
      return;
    }
    Chart.defaults.font.family = C.font;
    Chart.defaults.font.size = TEXT;
    Chart.defaults.color = C.text2;
    parts.forEach((p) => p.draw());
  }

  window.KabaUI.page({ active: "numbers", title: "League numbers", render });
})();
