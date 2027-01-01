// The board's screen drawn in HTML from the layout JSON, with the firmware's geometry
// (src/ui/layout.cpp, src/ui/engine_map_view.cpp). 480 x 320 px, scaled by the caller.
{
const FONTS = [96, 48, 40, 32, 24, 20, 16, 14, 12];
const px = f => FONTS.find(s => f >= s) || 12;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// id: name, unit, min, max, decimals, icon, group, sample value
const PARAMS = {
  torque_nm: ["Cuplu", "Nm", 0, 400, 0, "engine", "Motor", 148], power: ["Putere", "CP", 0, 300, 0, "engine", "Motor", 64],
  rpm: ["Turație", "rpm", 0, 7000, 0, "speedometer", "Motor", 3050], load: ["Sarcină", "%", 0, 100, 0, "gauge", "Motor", 58],
  throttle: ["Clapetă", "%", 0, 100, 0, "car_speed_limiter", "Motor", 21], timing: ["Avans", "°", -20, 60, 1, "sine_wave", "Motor", 24.5],
  pedal: ["Pedală", "%", 0, 100, 0, "car_speed_limiter", "Motor", 24],
  runtime: ["Timp motor", "s", 0, 7200, 0, "timer_outline", "Motor", 1240], speed: ["Viteză", "km/h", 0, 240, 0, "speedometer", "Motor", 87],
  coolant: ["Apă", "°C", 0, 130, 0, "coolant_temperature", "Temperaturi", 92], oil_est: ["Ulei", "°C", 0, 150, 0, "oil_temperature", "Temperaturi", 98],
  intake_temp: ["Aer admisie", "°C", -20, 80, 0, "thermometer", "Temperaturi", 19], ambient: ["Exterior", "°C", -30, 50, 0, "weather_windy", "Temperaturi", 4],
  cat_temp: ["Catalizator", "°C", 0, 1000, 0, "thermometer_lines", "Temperaturi", 612],
  consumption: ["Consum", "L/100", 0, 30, 1, "fuel", "Consum", 8.9], fuel_rate: ["Consum orar", "L/h", 0, 30, 1, "fuel", "Consum", 7.7],
  fuel_level: ["Combustibil", "%", 0, 100, 0, "gas_station", "Consum", 66],
  map: ["Presiune admisie", "kPa", 0, 250, 0, "gauge", "Aer", 74], maf: ["Debit aer", "g/s", 0, 250, 1, "air_filter", "Aer", 31.2],
  boost: ["Admisie", "kPa", 0, 110, 0, "gauge", "Aer", 74],
  stft1: ["Corecție acum", "%", -25, 25, 1, "percent", "Amestec", 1.6], ltft1: ["Corecție învățată", "%", -25, 25, 1, "percent", "Amestec", 3.1],
  lambda: ["Lambda", "", .5, 1.5, 2, "lambda", "Amestec", 1],
  battery: ["Baterie", "V", 10, 16, 2, "car_battery", "Tensiune", 14.18], ecu_volt: ["Tensiune ECU", "V", 10, 16, 2, "flash", "Tensiune", 14.05],
  dpf_soot: ["Funingine", "%", 0, 100, 0, "air_filter", "Filtru particule", 38], dpf_temp: ["Temp. DPF", "°C", 0, 800, 0, "thermometer_lines", "Filtru particule", 246],
  dpf_dp: ["Presiune DPF", "mbar", 0, 300, 0, "air_filter", "Filtru particule", 21],
  sprint: ["0–100, din mers", "s", 0, 15, 1, "timer_outline", "Cronometru", 6.7], t_50: ["0–50 km/h", "s", 0, 10, 1, "timer_outline", "Cronometru", 2.6],
  t_100: ["0–100 km/h", "s", 0, 15, 1, "timer_outline", "Cronometru", 6.7], t_100_best: ["Cel mai bun 0–100", "s", 0, 15, 1, "timer_outline", "Cronometru", 6.5],
  t_80_120: ["80–120 km/h", "s", 0, 15, 1, "timer_outline", "Cronometru", 4.7], t_100_200: ["100–200 km/h", "s", 0, 40, 1, "timer_outline", "Cronometru", 18.9],
  t_400: ["0–400 m", "s", 0, 25, 1, "timer_outline", "Cronometru", 14.8], v_400: ["Viteză la 400 m", "km/h", 0, 240, 0, "speedometer", "Cronometru", 154],
  g: ["Accelerație", "g", -1, 1, 2, "speedometer", "Cronometru", .31], g_max: ["Accelerație max.", "g", 0, 1, 2, "speedometer", "Cronometru", .54],
};
// fig: the car, for the one value that is another thing with a turbo
const get = (id, fig) => { if (id === "boost" && fig && fig.turbo) return { name: "Turbo", unit: "bar", min: -1, max: 2, dec: 2, icon: "car_turbocharger", group: "Aer", v: .84 }; const p = PARAMS[id] || ["", "", 0, 100, 0, "gauge", "", 0]; return { name: p[0], unit: p[1], min: p[2], max: p[3], dec: p[4], icon: p[5], group: p[6], v: p[7] }; };

const icon = (id, color, size) => {
  const d = (window.ICONS || {})[id];
  return d ? `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="display:block" aria-hidden="true"><path fill="${color}" d="${d}"/></svg>` : "";
};
const hex = (c, other) => /^#[0-9a-f]{3,8}$/i.test(c) ? c : other;
const at = (css, html) => `<div style="position:absolute;${css}">${html}</div>`;
const niceMax = v => { for (const s of [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100]) if (s * 8 >= v) return s * 8; return Math.ceil(v / 800) * 800; };

function widget(w, th, car) {
  const col = c => !c ? th.accent : c[0] === "#" ? hex(c, th.accent) : th[c] || th.accent;
  const fig = car.fig || {}, p = get(w.param, fig), dec = w.dec ?? p.dec, W = w.w, H = w.h, base = col(w.color || "accent");
  if (w.param === "rpm" && car.lights) p.v = car.lights;
  const val = p.v.toFixed(p.unit === "kPa" ? 0 : dec), cap = w.label ?? p.name;
  let min = w.min ?? p.min, max = w.max ?? p.max;
  if (w.param === "torque_nm" && w.type !== "value") max = niceMax(car.nm);
  if (w.param === "boost") max = p.max;
  if (w.scale === "engine") max = window.Templates.scale(fig);
  const frac = Math.min(1, Math.max(0, (p.v - min) / (max - min)));
  if (w.type === "value") {
    const f = px(w.font || 32), uf = px(Math.max(12, Math.round((w.font || 32) * .4)));
    if (w.style === "big") return at(`inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:${f > 48 ? .8 : 1}`, `<b style="font-size:${f}px;color:${base};line-height:inherit">${val}</b><span style="font-size:${uf}px;line-height:1.2">${esc(w.unit ?? p.unit)}</span>`);
    const inline = w.style === "inline", size = Math.min(H - 4, 48, inline ? Math.round(f * 1.25) : 48);
    const ic = w.icon ? at(`left:0;top:${(H - size) / 2}px`, icon(w.icon, th.dim, size)) : "", x = w.icon ? size + 8 : 0;
    const text = `<b style="font-size:${f}px;color:${base}">${val}</b><span style="font-size:${uf}px">${esc(w.unit ?? p.unit)}</span>`;
    return ic + (inline ? at(`left:${x}px;inset-block:0;display:flex;align-items:center;gap:4px`, text)
      : at(`left:${x}px;top:0;font-size:14px;color:${th.dim}`, esc(cap)) + at(`left:${x}px;bottom:0;display:flex;align-items:baseline;gap:4px`, text));
  }
  if (w.type === "bar") return (cap ? at(`left:0;top:0;font-size:14px;color:${th.dim}`, esc(cap)) + at("right:0;top:0;font-size:14px", val) : "") +
    at(`inset:${cap ? 19 : 0}px 0 0;background:${th.border};border-radius:3px;overflow:hidden`, `<div style="width:${frac * 100}%;height:100%;background:${base};border-radius:3px"></div>`);
  if (w.type === "arc") {
    const s = Math.min(W, H), aw = Math.max(4, Math.round(s / 12)), r = s / 2 - aw / 2, cx = W / 2, cy = H / 2, f = px(w.font || 32);
    const pt = a => `${cx + r * Math.cos(a * Math.PI / 180)},${cy + r * Math.sin(a * Math.PI / 180)}`;
    const arc = (a, c) => `<path d="M${pt(135)}A${r},${r} 0 ${a > 180 ? 1 : 0} 1 ${pt(135 + a)}" stroke="${c}" stroke-width="${aw}" fill="none" stroke-linecap="round"/>`;
    return `<svg width="${W}" height="${H}" style="position:absolute;inset:0" aria-hidden="true">${arc(270, th.border)}${frac > .002 ? arc(270 * frac, base) : ""}</svg>` +
      at(`left:0;right:0;top:${cy - f * .6}px;text-align:center;font-size:${f}px;line-height:1.2`, val) +
      at(`left:0;right:0;top:${cy + s * .28 - 9}px;text-align:center;font-size:14px;color:${th.dim}`, esc(w.param === "boost" ? p.name : w.label ?? p.unit));
  }
  if (w.type === "segbar") {
    const n = Math.max(4, w.segments || 28), pitch = W / n, sw = Math.max(2, Math.floor(pitch * .7)), flat = Math.round(.55 * (n - 1));
    const hMax = Math.floor((H - 18) * .3), hMin = Math.floor(hMax * .55), rise = H - 18 - hMax, fill = Math.round(frac * n);
    const top = i => { const e = Math.sin(Math.min(i, flat) / flat * Math.PI / 2), h = Math.round(hMin + e * (hMax - hMin)); return [H - Math.round(e * rise) - h, h]; };
    let out = "";
    for (let i = 0; i < n; i++) { const [y, h] = top(i); out += at(`left:${Math.floor(i * pitch)}px;top:${y}px;width:${sw}px;height:${h}px;background:${base};opacity:${i < fill ? 1 : .2};border-radius:1px`, ""); }
    for (let k = 0; k <= 8; k++) { const i = Math.round(k / 8 * (n - 1)); out += at(`left:${Math.floor(i * pitch) + sw / 2}px;top:${top(i)[0] - 18}px;transform:translateX(-50%);font-size:12px;color:${th.dim}`, Math.round(min + (max - min) * k / 8)); }
    const f = px(w.font || 48), uf = px(Math.max(12, Math.round((w.font || 48) * .4)));
    return out + at(`left:${(flat * pitch + W) / 2}px;top:${H - rise / 2 - uf / 2 - f / 2}px;transform:translateX(-50%);text-align:center;line-height:1`,
      `<div style="font-size:${f}px;color:${base}">${val}</div><div style="font-size:${uf}px;margin-top:2px">${esc(p.unit)}</div>`);
  }
  if (w.type === "chart") {
    let d = ""; const T = 22, h = H - T;                                    // the name and the value stand above the lines
    for (let i = 0; i < 80; i++) d += (i ? "L" : "M") + (i / 79 * W).toFixed(1) + "," + (h - 2 - (h - 4) * Math.min(1, Math.max(0, frac + (w.param === "rpm" ? .16 : .02) * (Math.sin(i / 6) + .5 * Math.sin(i / 2.3))))).toFixed(1);
    return `<svg width="${W}" height="${h}" style="position:absolute;left:0;top:${T}px;box-shadow:inset 0 0 0 1px ${th.border}" aria-hidden="true"><path d="${d}" fill="none" stroke="${base}" stroke-width="2"/></svg>` +
      at(`left:6px;top:2px;font-size:14px;color:${th.dim}`, esc(cap)) + at("right:6px;top:2px;font-size:14px", val);
  }
  if (w.type === "lights") {                                              // as buildLights() in the firmware, two thirds lit
    const n = w.segments || 15, pitch = W / n, s = Math.floor(pitch * .78);
    return Array.from({ length: n }, (_, i) => at(`left:${Math.floor(i * pitch + (pitch - s) / 2)}px;top:0;width:${s}px;height:${H}px;border-radius:${Math.min(H, s) / 2}px;background:${i < n * .4 ? "#30D158" : i < n * .74 ? th.warn : th.crit};opacity:${i < n * .67 ? 1 : .2}`, "")).join("");
  }
  if (w.type === "label") return at(`inset:0;display:flex;align-items:center;justify-content:${{ center: "center", right: "flex-end" }[w.align] || "flex-start"};font-size:${px(w.font || 16)}px;color:${col(w.color || "text")}`, esc(w.text));
  if (w.type === "status") return at(`inset:0;display:flex;align-items:center;gap:6px;font-size:${px(w.font || 12)}px;color:${th.dim}`, `<i style="width:10px;height:10px;border-radius:5px;background:${w.param === "sprint" ? th.warn : "#30D158"}"></i>${w.param === "sprint" ? "Cronometrez" : esc(car.link || "CAN 500k 11-bit")}`);
  if (w.type === "box") return at(`inset:0;background:${col(w.color || "border")}`, "");
  if (w.type === "enginemap") return engineMap(w, th, car);
  return "";
}

function engineMap(w, th, car) {
  const m = car.map, NX = m.x.length, NY = m.y.length, W = w.w, H = w.h, full = car.nm * 1.05;
  const known = m.nm.flat().filter(v => v != null).length;
  const tone = t => `rgb(${[30, 31, 34].map((a, k) => Math.round(a + ([218, 219, 222][k] - a) * Math.min(1, Math.max(0, t)))).join()})`;
  let out = at(`left:4px;top:2px;font-size:14px;color:${th.dim}`, "Harta motorului") + at("right:4px;top:2px;font-size:14px", `${known} / ${NX * NY} <span style="color:${th.dim}">învățate</span>`);
  if (w.view === "surface") {
    const uw = W - 56, uh = H - 42, bx = uw * .22 / (NX - 1), by = bx * .85, ax = (uw - (NX - 1) * bx) / (NY - 1), ay = ax * .09;
    const hz = uh - (NX - 1) * by - (NY - 1) * ay, oy = 24 + (NX - 1) * by + hz, z = (i, j) => (m.nm[j][i] ?? 0) / full;
    const P = (i, j) => (14 + j * ax + i * bx).toFixed(1) + "," + (oy + j * ay - i * by - z(i, j) * hz).toFixed(1);
    let s = "";
    for (let i = NX - 2; i >= 0; i--) for (let j = 0; j < NY - 1; j++)
      s += `<polygon points="${P(i, j)} ${P(i + 1, j)} ${P(i + 1, j + 1)} ${P(i, j + 1)}" fill="${tone(.12 + .88 * (z(i, j) + z(i + 1, j) + z(i + 1, j + 1) + z(i, j + 1)) / 4)}" stroke="${th.bg}"/>`;
    return out + `<svg width="${W}" height="${H}" style="position:absolute;inset:0" aria-hidden="true">${s}</svg>`;
  }
  const cw = (W - 36) / NX, ch = (H - 42) / NY;
  for (let j = 0; j < NY; j++) {
    const y = 24 + (NY - 1 - j) * ch;
    out += at(`left:0;width:30px;top:${y + ch / 2 - 8}px;text-align:right;font-size:12px;color:${th.dim}`, m.y[j]);
    for (let i = 0; i < NX; i++) {
      const v = m.nm[j][i], t = (v ?? 0) / full, box = `left:${36 + i * cw}px;top:${y}px;width:${cw - 2}px;height:${ch - 2}px;display:flex;align-items:center;justify-content:center;`;
      out += v == null ? at(box, `<i style="width:3px;height:3px;border-radius:2px;background:#333"></i>`)
        : at(box + `border-radius:3px;background:${tone(t)};color:${t > .55 ? "#111214" : v < 1 ? th.dim : "#E8E8EA"};font-size:14px`, Math.round(v));
    }
  }
  for (let i = 0; i < NX; i++) out += at(`left:${36 + i * cw - 4}px;width:${cw + 6}px;top:${25 + NY * ch}px;text-align:center;font-size:12px;color:${th.dim}`, m.x[i] + (i === NX - 1 ? "%" : ""));
  return out;
}

// edit: puts a button over every widget whose content can be changed (data-w = its index)
const EDIT = ["value", "bar", "arc", "segbar", "chart", "enginemap"];
function page(pg, theme, car, edit) {
  car = { ...car, lights: pg.widgets.some(w => w.type === "lights") ? Math.round((window.Cars.redline(car.fig || {}) - 200) * .0835) * 10 : 0 };   // 2/3 of the lights
  theme = Object.fromEntries(Object.entries(theme).map(([k, v]) => [k, hex(v, "#888888")]));
  return `<div class="lcd" style="background:${theme.bg};color:${theme.text}">` + pg.widgets.map((w, i) =>
    `<div style="position:absolute;left:${+w.x}px;top:${+w.y}px;width:${+w.w}px;height:${+w.h}px">${widget(w, theme, car)}` +
    (edit && EDIT.includes(w.type) ? `<button class="hot" data-act="slot" data-w="${i}" aria-label="Schimbă ${esc(w.type === "enginemap" ? "vederea hărții" : w.label || get(w.param, car.fig).name)}"></button>` : "") + `</div>`).join("") + "</div>";
}
window.Board = { page, params: PARAMS, param: get, icon, esc };
}
