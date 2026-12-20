/* draw(t) puts the page in the state it has t seconds in, from t alone, so any
   frame can be rendered by any worker in any order. */
const $ = id => document.getElementById(id);
const L = Object.fromEntries(LINES.map(l => [l.id, l]));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const ramp = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const INK = "#e8ebee", MID = "#a9b0b9", DIM = "#77808b", FAINT = "#454d57", RULE = "#2b333d", AMBER = "#ffb000";

const SCENES = [["a", "1a", "1b"], ["b", "2a", "2c"], ["c", "3a", "3a"], ["g", "3b", "3b"], ["c", "3c", "3c"],
  ["d", "4a", "4a"], ["e", "4b", "4b"], ["p", "4c", "4d"], ["s", "5a", "5a"], ["f", "5b", "5b"]]
  .map(([id, a, b]) => ({ id, from: L[a].start, to: L[b].end }));
SCENES[0].from = 0; SCENES[SCENES.length - 1].to = DURATION + 1;

const NS = "http://www.w3.org/2000/svg";
function el(host, tag, at, text) {
  const e = document.createElementNS(NS, tag);
  for (const k in at) e.setAttribute(k, at[k]);
  if (text != null) e.textContent = text;
  host.appendChild(e);
  return e;
}
const show = (e, v) => { e.style.opacity = v; };

/* ---------- the opening trace: a real second, uncovered left to right ---------- */
let wave = null, R = null;
function drawWave(t) {
  const c = $("wave").getContext("2d"), W = 1728, H = 300;
  c.clearRect(0, 0, W, H);
  c.fillStyle = RULE; c.fillRect(0, H / 2, W, 1);
  if (!wave) return;
  let peak = 1; for (const v of wave) peak = Math.max(peak, Math.abs(v));
  const n = Math.floor(W * ramp(t, 0.3, 6.5));
  c.strokeStyle = INK; c.lineWidth = 1; c.beginPath();
  for (let x = 0; x < n; x++) {
    let lo = 1e9, hi = -1e9;
    for (let i = Math.floor(x * wave.length / W), e = Math.floor((x + 1) * wave.length / W); i < e; i++) { lo = Math.min(lo, wave[i]); hi = Math.max(hi, wave[i]); }
    c.moveTo(x + 0.5, H / 2 - hi / peak * 145); c.lineTo(x + 0.5, H / 2 - lo / peak * 145 + 1);
  }
  c.stroke();
}

/* ---------- the calendar: a failure that starts between two services ---------- */
const cal = {};
function buildCal() {
  const s = $("cal"), x = m => 96 + 1728 * m / 12, y = 230;
  el(s, "text", { x: 96, y: 62, fill: MID, "font-size": 20, "font-weight": 550, "letter-spacing": 2.6 }, "ONE YEAR, SERVICED BY THE CALENDAR");
  el(s, "text", { x: 1824, y: 62, fill: DIM, "font-size": 20, "text-anchor": "end" }, "Illustration");
  el(s, "rect", { x: 96, y: y - 1, width: 1728, height: 2, fill: RULE });
  for (let m = 0; m <= 12; m++) el(s, "rect", { x: x(m) - 1, y: y - 8, width: 2, height: 16, fill: RULE });
  cal.run = el(s, "rect", { x: 96, y: y - 3, width: 0, height: 6, fill: INK });
  cal.bad = el(s, "rect", { x: x(7.4), y: y - 3, width: 0, height: 6, fill: AMBER });
  cal.serv = [0, 6, 12].map(m => {
    const g = el(s, "g", {});
    el(g, "rect", { x: x(m) - (m === 12 ? 6 : m ? 3 : 0), y: y - 56, width: 6, height: 112, fill: "#fff" });
    el(g, "text", { x: x(m) + (m === 12 ? -2 : m ? 0 : 0), y: y - 76, fill: "#fff", "font-size": 28, "font-weight": 560, "text-anchor": m === 0 ? "start" : m === 12 ? "end" : "middle" }, "Service");
    return g;
  });
  cal.start = el(s, "g", {});
  el(cal.start, "rect", { x: x(7.4) - 2, y: y, width: 4, height: 62, fill: AMBER });
  el(cal.start, "text", { x: x(7.4), y: y + 98, fill: AMBER, "font-size": 28, "font-weight": 560, "text-anchor": "middle" }, "Bearing starts to fail");
  cal.stop = el(s, "g", {});
  el(cal.stop, "rect", { x: x(10) - 4, y: y - 40, width: 8, height: 102, fill: AMBER });
  el(cal.stop, "text", { x: x(10), y: y + 98, fill: AMBER, "font-size": 28, "font-weight": 560, "text-anchor": "middle" }, "Machine stops");
  cal.x = x;
}
function drawCal(t) {
  const a = L["2a"].start, b = L["2b"].start, x = cal.x;
  const m = lerp(0, 7.4, clamp((t - a - 0.3) / (b - a))), m2 = lerp(7.4, 10, clamp((t - b - 0.9) / 3.2));
  cal.run.setAttribute("width", x(m) - 96);
  cal.bad.setAttribute("width", m >= 7.4 ? x(m2) - x(7.4) : 0);
  show(cal.serv[0], 1); show(cal.serv[1], m >= 6 ? 1 : 0.3); show(cal.serv[2], 0.3);
  show(cal.start, ramp(t, b + 0.7, b + 1.1)); show(cal.stop, ramp(t, b + 4.0, b + 4.3));
  show($("s1"), ramp(t, a + 1, a + 1.5)); show($("s2"), ramp(t, b + 1.2, b + 1.7)); show($("s3"), ramp(t, L["2c"].start + 0.4, L["2c"].start + 0.9));
}

/* ---------- the bearing, to scale: Rexnord ZA-2115, the one on NASA's rig ---------- */
const N = 16, D = 2.815, d = 0.331, K = 250 / (D / 2);           // pixels an inch, pitch circle at 250 px
const geo = {};
function buildGeo() {
  const s = $("geo"), cx = 470, cy = 415, ro = (D / 2 + d / 2) * K, ri = (D / 2 - d / 2) * K, rr = d / 2 * K;
  const ring = (r, w, c) => el(s, "circle", { cx, cy, r, fill: "none", stroke: c, "stroke-width": w });
  ring(ro + 27, 50, "#151b22"); ring(ro + 1.5, 3, MID); ring(ro + 52, 2, FAINT);
  ring(ri - 22, 40, "#151b22"); ring(ri - 1.5, 3, MID); ring(ri - 42, 2, FAINT);
  geo.hub = el(s, "line", { x1: cx, y1: cy - (ri - 74), x2: cx, y2: cy - (ri - 44), stroke: MID, "stroke-width": 5 });
  geo.rollers = Array.from({ length: N }, () => el(s, "circle", { r: rr - 1.5, fill: "#0d1116", stroke: INK, "stroke-width": 2.5 }));
  const a = Math.PI / 2;                                           // the damage sits at the bottom, in the load
  geo.spot = el(s, "path", { d: `M ${cx - 17} ${cy + ro + 1} L ${cx - 6} ${cy + ro + 15} L ${cx + 5} ${cy + ro + 9} L ${cx + 17} ${cy + ro + 1} Z`, fill: AMBER });
  geo.burst = el(s, "circle", { cx, cy: cy + ro, r: 10, fill: "none", stroke: AMBER, "stroke-width": 3 });
  geo.spotText = el(s, "g", {});
  el(geo.spotText, "line", { x1: cx, y1: cy + ro + 18, x2: cx, y2: cy + ro + 68, stroke: AMBER, "stroke-width": 2 });
  el(geo.spotText, "text", { x: cx, y: cy + ro + 96, fill: AMBER, "font-size": 26, "font-weight": 560, "text-anchor": "middle" }, "Damage on the outer race");
  geo.c = { cx, cy, a };
  const X = 960;
  el(s, "text", { x: X, y: 92, fill: MID, "font-size": 20, "font-weight": 550, "letter-spacing": 2.6 }, "WHAT THE SENSOR FEELS (SLOWED DOWN)");
  el(s, "rect", { x: X, y: 250, width: 864, height: 1, fill: RULE });
  geo.train = el(s, "path", { fill: "none", stroke: AMBER, "stroke-width": 2.5, "stroke-linejoin": "round" });
  geo.table = el(s, "g", {});
  const g = geo.table;
  el(g, "text", { x: X, y: 376, fill: MID, "font-size": 20, "font-weight": 550, "letter-spacing": 2.6 }, "THE PITCH EACH PART MAKES WHEN DAMAGED, AT 2,000 RPM");
  const z = R.lines_hz;
  [["Outer race", z.BPFO], ["Rolling element", 2 * z.BSF], ["Inner race", z.BPFI]].forEach(([name, f], i) => {
    const y = 448 + 74 * i, hot = i === 0;
    el(g, "rect", { x: X, y: y - 50, width: 864, height: 1, fill: RULE });
    el(g, "text", { x: X, y, fill: hot ? AMBER : INK, "font-size": 36, "font-weight": hot ? 600 : 450 }, name);
    el(g, "text", { x: X + 864, y, fill: hot ? AMBER : INK, "font-size": 36, "font-weight": hot ? 600 : 450, "text-anchor": "end" }, `${f.toFixed(0)} Hz`);
  });
  el(g, "rect", { x: X, y: 620, width: 864, height: 1, fill: RULE });
  el(g, "text", { x: X, y: 664, fill: DIM, "font-size": 22 }, "Worked out from the bearing's own dimensions: 16 rollers of 0.331 in");
  el(g, "text", { x: X, y: 696, fill: DIM, "font-size": 22 }, "on a 2.815 in circle, at a 15.17° contact angle.");
  el(g, "text", { x: X, y: 728, fill: DIM, "font-size": 22 }, "Rexnord ZA-2115, the bearing on NASA's test rig.");
}
function drawGeo(t) {
  const u = t - L["3b"].start, { cx, cy } = geo.c, HITS = 1.25;    // slowed so each knock can be seen
  const turn = u * HITS / N * 2 * Math.PI;                         // the rollers' own orbit: one passes the damage each knock
  geo.rollers.forEach((e, i) => {
    const a = Math.PI / 2 + turn + i * 2 * Math.PI / N;
    e.setAttribute("cx", cx + 250 * Math.cos(a)); e.setAttribute("cy", cy + 250 * Math.sin(a));
  });
  // the shaft turns faster than the rollers orbit, by the bearing's own ratio
  geo.hub.setAttribute("transform", `rotate(${turn * 180 / Math.PI * (2000 / 60) / R.lines_hz.FTF} ${cx} ${cy})`);
  const ph = ((u * HITS) % 1 + 1) % 1;
  geo.burst.setAttribute("r", 8 + 46 * ph); show(geo.burst, Math.max(0, 1 - ph * 2.2));
  show(geo.spotText, ramp(u, 0.5, 1)); show(geo.table, ramp(u, 4.4, 5));
  let p = "";
  for (let x = 0; x <= 864; x += 2) {
    const s = (u - (864 - x) / 864 * 6) * HITS, f = ((s % 1) + 1) % 1;     // the last six seconds, newest at the right
    const v = u - (864 - x) / 864 * 6 < 0 ? 0 : Math.exp(-f * 9) * Math.sin(f * 2 * Math.PI * 11);
    p += `${x ? "L" : "M"}${960 + x} ${(250 - 105 * v).toFixed(1)}`;
  }
  geo.train.setAttribute("d", p);
}

/* ---------- the four failures: warning held, against a level alarm ---------- */
const lead = {};
function buildLead() {
  const s = $("lead"), rows = [];
  const PART = { BPFO: "outer race", BPFI: "inner race", BSF: "rolling element" };
  for (const run of ["1", "2", "3"]) for (const [k, f] of Object.entries(R[run].summary.failed)) rows.push({ name: `Rig ${run}, bearing ${k}`, part: PART[f.part], v: f.sustained_lead_h, l: f.level_x2_lead_h });
  const X0 = 500, X1 = 1760, x = h => X1 - (X1 - X0) * h / 280;
  el(s, "text", { x: 96, y: 78, fill: MID, "font-size": 20, "font-weight": 550, "letter-spacing": 2.6 }, "HOURS OF WARNING BEFORE THE RIG WAS STOPPED");
  for (const h of [0, 50, 100, 150, 200, 250]) {
    el(s, "rect", { x: x(h), y: 112, width: 1, height: 412, fill: h ? "#1b2129" : MID });
    el(s, "text", { x: x(h), y: 556, fill: DIM, "font-size": 22, "text-anchor": "middle" }, h ? `${h} h` : "Failed");
  }
  lead.bars = rows.map((r, i) => {
    const y = 150 + 96 * i, g = el(s, "g", {});
    el(g, "text", { x: 96, y: y + 20, fill: "#fff", "font-size": 30, "font-weight": 560 }, r.name);
    el(g, "text", { x: 96, y: y + 52, fill: DIM, "font-size": 24 }, `Failed at its ${r.part}`);
    const bar = el(g, "rect", { x: x(r.v), y: y, width: 0, height: 30, fill: AMBER });
    const lvl = el(g, "rect", { x: x(r.l), y: y + 38, width: x(0) - x(r.l), height: 10, fill: FAINT });
    const val = el(g, "text", { x: x(r.v) - 14, y: y + 25, fill: AMBER, "font-size": 30, "font-weight": 600, "text-anchor": "end" }, `${Math.round(r.v)} h`);
    return { g, bar, lvl, val, x: x(r.v), w: x(0) - x(r.v) };
  });
  el(s, "rect", { x: 1300, y: 60, width: 26, height: 18, fill: AMBER }); el(s, "text", { x: 1338, y: 77, fill: INK, "font-size": 22 }, "VIGIL");
  el(s, "rect", { x: 1440, y: 64, width: 26, height: 10, fill: FAINT }); el(s, "text", { x: 1478, y: 77, fill: MID, "font-size": 22 }, "Alarm on vibration doubling");
  lead.tot = [["4 of 4", "failures warned"], ["647 of 656", "readings in the last 72 h named the right part"], ["0", "alarms on healthy bearings before any fault, in 3,245 running hours"]].map(([b, tx], i) => {
    const X = 96 + 590 * i, g = el(s, "g", {});
    el(g, "rect", { x: X, y: 604, width: i === 2 ? 548 : 546, height: 1, fill: RULE });
    el(g, "text", { x: X, y: 678, fill: "#fff", "font-size": 62, "font-weight": 600, "letter-spacing": -1.5 }, b);
    const words = tx.split(" "), out = [""];
    for (const w of words) { if ((out[out.length - 1] + " " + w).length > 38) out.push(w); else out[out.length - 1] = (out[out.length - 1] + " " + w).trim(); }
    out.forEach((ln, j) => el(g, "text", { x: X, y: 718 + 32 * j, fill: MID, "font-size": 25 }, ln));
    return g;
  });
  el(s, "text", { x: 96, y: 814, fill: DIM, "font-size": 20 }, "Public run-to-failure recordings from a laboratory rig (IMS data, NASA repository). Not yet tested in the field.");
}
function drawLead(t) {
  const u = t - L["4b"].start;
  lead.bars.forEach((b, i) => {
    const k = ramp(u, 0.5 + 0.7 * i, 2.1 + 0.7 * i);
    b.bar.setAttribute("width", b.w * k); show(b.lvl, ramp(u, 4.6, 5.2)); show(b.val, ramp(u, 1.9 + 0.7 * i, 2.2 + 0.7 * i));
  });
  lead.tot.forEach((g, i) => show(g, ramp(u, [3.4, 5.6, 7.6][i], [3.9, 6.1, 8.1][i])));
}

/* ---------- the real board, scrubbed ---------- */
// two framings of the same page: the whole desk, then the plots and the job card alone
const WIDE = { w: 1372, h: 605 }, CLOSE = { w: 1200, h: 529 };
let board = null;
function drawBoard(t) {
  if (!board) return;
  const a = L["3a"], c = L["3c"], close = t >= (a.end + c.start) / 2, v = close ? CLOSE : WIDE;
  const T = close ? lerp(84, 118, clamp((t - c.start) / 6)) : lerp(0.2, 60, clamp((t - a.start) / (a.end - a.start)));
  if (board.v !== v) {
    board.v = v; board.T = null;
    const f = $("app"); f.style.width = v.w + "px"; f.style.height = v.h + "px"; f.style.transform = `scale(${1920 / v.w})`;
    board.root.classList.toggle("close", close);
  }
  if (board.T !== T) { board.T = T; board.scrub.value = 10000 * T / board.end; board.scrub.oninput(); }
}
async function openBoard() {
  const w = $("app").contentWindow, q = id => w.document.getElementById(id);
  while (!(w.document.readyState === "complete" && q("g-pips") && q("g-pips").children.length)) await new Promise(r => setTimeout(r, 50));
  await new Promise(r => setTimeout(r, 1200));                    // the spectra load after the board
  const css = w.document.createElement("style");
  css.textContent = `.bar, .status, .guide, .transport, #pt-follow { display: none !important; }
    .app { height: 100vh !important; min-height: 0 !important; } * { transition: none !important; scrollbar-width: none !important; }
    .close #fleet-pane { display: none; } .close .desk { grid-template-columns: minmax(0, 1fr) 410px !important; }`;
  w.document.head.appendChild(css);
  q("g-skip").click();                                             // past the guide, to the live board
  const scrub = q("scrub"); scrub.step = "any";
  board = { scrub, root: w.document.documentElement, end: Math.max(...["1", "2", "3"].map(r => R[r].end_h)) };
}

function draw(t) {
  const F = 0.3;
  const vis = {};
  for (const s of SCENES) {
    const v = Math.min(s.from ? clamp((t - s.from) / F) : 1, clamp((s.to - t) / F + 0.001));
    vis[s.id] = Math.max(vis[s.id] || 0, v);
  }
  for (const id in vis) { $(id).style.opacity = vis[id]; $(id).style.visibility = vis[id] > 0 ? "visible" : "hidden"; }
  const line = LINES.find(l => t >= l.start && t < l.end - 0.12);
  $("cap").textContent = line ? line.text : "";
  const now = LINES.filter(l => l.start <= Math.max(t, 0.6)).pop();
  $("count").textContent = `${now.part} of 5`; $("part").textContent = PARTS[now.part];
  if (vis.a) { drawWave(t); show($("who"), ramp(t, L["1b"].start, L["1b"].start + 0.5)); }
  if (vis.b) drawCal(t);
  if (vis.c) drawBoard(t);
  if (vis.g) drawGeo(t);
  if (vis.d) [...$("rows").children].forEach((r, i) => show(r, ramp(t, L["4a"].start + 0.3 + 1.1 * i, L["4a"].start + 0.8 + 1.1 * i)));
  if (vis.e) drawLead(t);
  if (vis.p) show($("doe"), ramp(t, L["4d"].start + 0.2, L["4d"].start + 0.7));
  if (vis.s) [...$("ladder").children].forEach((r, i) => show(r, ramp(t, L["5a"].start + [1.6, 2.4, 3.2, 6.6, 7.2][i], L["5a"].start + [2, 2.8, 3.6, 7, 7.6][i])));
}

window.ready = (async () => {
  R = await (await fetch("../docs/data/replay.json")).json();
  wave = new Int16Array(await (await fetch("../docs/data/samples/ims2-b1-30h.i16")).arrayBuffer());
  buildCal(); buildGeo(); buildLead();
  await document.fonts.load("600 30px Inter"); await document.fonts.ready;
  await openBoard();
  draw(0);
  if (!navigator.webdriver) { const t0 = performance.now(); (function go() { draw(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(go); })(); }
})();
