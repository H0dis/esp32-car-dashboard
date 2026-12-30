// Where the app gets its data:
//   board   linked over Bluetooth (link.js): everything is read there and changes go straight to it
//   saved   no link: what the last one brought
//   sample  an example car, for whoever has no board yet (demo.js)
// Views read one object, the same in all three; what the car does not give is null.
{
const C = window.Cars, KEY = "obd.";
const keep = { get: (k, d) => { try { return JSON.parse(localStorage[KEY + k]) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage[KEY + k] = JSON.stringify(v); return true; } catch { return false; } }, drop: k => { try { delete localStorage[KEY + k]; } catch { } } };
const FUELS = ["Benzină", "Diesel", "GPL"], MONTH = { day: "numeric", month: "short" };
const EMPTY = { x: [0, 2, 4, 6, 9, 13, 18, 25, 35, 50, 70], y: [700, 1000, 1300, 1700, 2100, 2600, 3200, 3900, 4700, 5600], known: 0 };  // as in include/obd/load_map.h
EMPTY.nm = EMPTY.y.map(() => EMPTY.x.map(() => null));

// ---------------------------------------------------------------- shaping
const midnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const daysAgo = d => Math.round((midnight(new Date()) - midnight(d)) / 864e5);
function trip(r) {
  const date = r.start ? new Date(r.start * 1000) : null, litres = r.l ?? null;
  return { id: r.id, date, day: date ? Math.max(0, daysAgo(date)) : null, time: date ? String(date.getHours()).padStart(2, "0") + ":" + String(date.getMinutes()).padStart(2, "0") : "",
    km: r.km, min: Math.max(1, Math.round(r.sec / 60)), top: r.top, litres, l: litres != null && r.km >= .3 ? litres / r.km * 100 : null, idle: Math.round(r.idle / 60), water: r.water ?? null,
    speed: r.speed || [], fuel: r.fuel ?? null, rest: r.rest ?? null, crank: r.crank ?? null };
}
const when = t => t ? new Date(t * 1000).toLocaleDateString("ro-RO", MONTH) : "";
function codes(d) {
  const f = d.frame, frame = c => f && f.code === c ? [["Turație", f.rpm, "rpm"], ["Viteză", f.speed, "km/h"], ["Apă", f.water, "°C"], ["Sarcină", f.load, "%"]].filter(q => q[1] != null).map(([a, v, u]) => [a, `${v} ${u}`]) : [];
  const seen = c => (d.history || []).find(h => h.code === c)?.seen;
  return { read: !!d.valid, live: d.valid ? (d.codes || []).map(c => ({ code: c.code, title: c.text || c.code, note: c.maker ? "Cod specific mărcii" : c.pending && !c.confirmed ? "Apărut o dată, încă neconfirmat" : c.permanent && !c.confirmed ? "Reparat, așteaptă confirmarea calculatorului" : "", since: when(seen(c.code)), frame: frame(c.code) })) : [],
    old: (d.history || []).filter(h => !h.active || !d.valid).map(h => ({ code: h.code, title: h.text || h.code, note: "", gone: h.active ? "Activă la ultima citire" : [h.cleared ? "Ștearsă" : "Dispărută", when(h.gone)].filter(Boolean).join(" ") })) };
}
// raw: what the board answered: info, car, dtc, log (drives) and, where read, live, layout, settings, map
function shape(raw, mode) {
  const c = raw.car || {}, log = raw.log || {}, set = raw.settings || {}, live = raw.live || {}, nm = c.tunedTorqueNm || c.peakNm || 0;
  // the board's own numbers start again after a reset: here a drive is known by its place in the list
  const trips = (log.trips || []).filter(t => t.car === log.car).map(trip).reverse(), last = trips[0];
  trips.forEach((t, k) => { t.id = k; });
  return { mode, at: raw.at || Date.now(), info: raw.info || {}, trips, codes: codes(raw.dtc || {}), tests: null,
    car: { make: c.brand || "", name: c.model || "", code: "", engine: C.label(c.engine || ""), hp: c.kw ? C.hp(c.kw, c.engine) : 0, nm, year: c.year || 0, fuel: FUELS[c.fuel || 0], tank: c.tank || 0, photo: null, map: raw.map && raw.map.nm ? raw.map : EMPTY,
      fig: { nm, kw: c.kw || 0, cc: c.cc || 0, fuel: c.fuel || 0, turbo: c.turbo ? 1 : 0, rpm: c.peakRpm || 0, rpmHi: c.peakRpmHi || 0, kwRpm: c.powerRpm || 0, year: c.year || 0, engine: c.engine || "" } },
    fuel: live.fuel_level ?? last?.fuel ?? null, volts: live.battery ?? last?.rest ?? null, running: (live.rpm || 0) > 300, cranks: trips.map(t => t.crank).filter(Boolean).slice(0, 14).reverse(),
    layout: raw.layout && Array.isArray(raw.layout.pages) ? raw.layout : null, set: { bright: set.brightness ?? 80, dash: (set.speedFactor || 1) > 1, factor: set.speedFactor || 1, link: set.connMode || 0 } };
}

// ------------------------------------------------------------------ board
const ask = (path, ms) => window.Link.ask("GET " + path, undefined, ms), tell = (path, body) => window.Link.ask("POST " + path, body);
// Drives: the phone keeps its own copy, longer than the board can, and asks only for the new ones.
// The newest known one is asked again: when it does not come back the same, the board was reset.
const same = (a, b) => a.id === b.id && a.km === b.km && a.sec === b.sec;
const known = () => keep.get("trips", []).slice(-1)[0];
function merge(fresh) {
  // a drive already here may have got its date since: the board's word is newer
  const all = keep.get("trips", []).filter(h => !fresh.some(t => same(t, h))).concat(fresh);
  let list = all.slice(-600);
  while (!keep.set("trips", list) && list.length > 20) list = list.slice(Math.ceil(list.length / 4));   // the phone's store is full
  return all;
}
async function drives() {
  const k = known();
  let log = await ask("/api/trips?since=" + (k ? k.id - 1 : 0));
  if (k && !(log.trips[0] && same(log.trips[0], k))) log = await ask("/api/trips?since=0");
  const list = log.trips;
  while (log.more) { log = await ask("/api/trips?since=" + list[list.length - 1].id); list.push(...log.trips); }   // 30 at a time
  return { car: log.car, now: log.now, clock: log.clock, trips: merge(list) };
}
const hello = () => tell("/api/time", { t: Math.floor(Date.now() / 1000) }).catch(() => {});   // the board has no clock
async function loadBoard() {   // one question at a time: the board answers them in turn anyway
  await hello();
  const car = await ask("/api/car");
  if (!car.configured) return { mode: "board", setup: true };
  const raw = { car, info: await ask("/api/info"), live: await ask("/api/live"), layout: await ask("/api/layout"), settings: await ask("/api/settings"), dtc: await ask("/api/dtc"), map: await ask("/api/map"), log: await drives() };
  if (!Array.isArray(raw.layout.pages)) throw new Error("layout");
  save({ ...raw, at: Date.now(), log: { ...raw.log, trips: [] } });      // the drives are kept on their own, by merge()
  return shape(raw, "board");
}
// A command for the fault codes, then the board talks to the car: a slow one takes 20 s. `count` is
// the number that grows when the answer is to this question and not to an earlier one.
async function codesDo(path, count) {
  const before = (await ask("/api/dtc"))[count];
  await tell(path);
  for (let k = 0; k < 60; k++) { await new Promise(r => setTimeout(r, 700)); const d = await ask("/api/dtc"); if (!d.busy && d[count] !== before) return d; }
  throw new Error("timeout");
}
const board = {
  read: async () => { const d = await codesDo("/api/dtc/read", "reads"); if (!d.valid) throw new Error("no answer"); note("dtc", d); return codes(d); },
  clear: async () => { const d = await codesDo("/api/dtc/clear?confirm=1", "clears"); if (!d.clearedOk) throw Object.assign(new Error("refused"), { status: 409 }); note("dtc", d); return codes(d); },
  layout: async l => { await tell("/api/layout", l); note("layout", l); }, set: async o => { await tell("/api/settings", o); note("settings", o); }, reset: () => tell("/api/reset?confirm=1"),
};
const save = got => keep.set("got", got);
// what changed on the board since it was read, so that the saved copy shows it too
function note(part, v) { const g = keep.get("got", null); if (g) save({ ...g, [part]: { ...(part === "layout" ? {} : g[part]), ...v } }); }
function saved() { const g = keep.get("got", null); return g && g.car ? shape({ ...g, log: { ...g.log, trips: keep.get("trips", []) } }, "saved") : null; }

// what the setup (setup.js) asks and sends
const io = {
  car: () => ask("/api/car"), info: () => ask("/api/info"), layout: () => ask("/api/layout"), engines,
  saveCar: c => tell("/api/car", c), saveLayout: l => tell("/api/layout", l),
};
let list = null;   // the engine list: 1.4 MB, only for the setup
function engines() {
  return list ||= new Promise((ok, no) => { const s = document.createElement("script"); s.src = "engines.js"; s.onload = () => ok(window.ENGINE_DB); s.onerror = () => { list = null; s.remove(); no(new Error("engines")); }; document.head.append(s); });
}

window.Data = { keep, known, board, note, io, engines, loadBoard, saved, sample: () => window.DEMO };
}
