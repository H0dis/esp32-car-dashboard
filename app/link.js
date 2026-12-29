// The app and the board. The app is on https; browsers keep such a page from reading http://192.168.4.1
// directly, each in its own way. Three roads, tried one by one on the page "Legătura cu placa":
//   direct  fetch() to the board (Chrome on Android asks the user once; Safari refuses)
//   window  the board's own page /link opens in a window and sends the data back with postMessage
//   nav     the app goes to /link and the board's page comes back here with the data after "#b="
{
const { S, A, push, backBtn, render } = window.App, $ = id => document.getElementById(id), esc = window.Board.esc;
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const BOARD = local && localStorage["obd.board"] || "http://192.168.4.1";
const installed = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
const load = (k, d) => { try { return JSON.parse(localStorage["obd." + k]) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage["obd." + k] = JSON.stringify(v); } catch { } };
const ROADS = [["direct", "Direct", "Aplicația citește singură placa"], ["window", "Printr-o fereastră", "Placa deschide o fereastră și trimite datele"], ["nav", "Dus-întors", "Telefonul trece pe la placă și revine"]];
let res = load("test", {}), busy = null;

const nonce = () => Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
async function unpack(t) {
  let b = Uint8Array.from(atob(t.slice(1).replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
  if (t[0] === "z") b = new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  return JSON.parse(new TextDecoder().decode(b));
}
const usable = d => d && d.v === 1 && d.info && d.car && d.log && Array.isArray(d.log.trips);

function done(road, ok, text, data) {
  busy = null;
  res[road] = { ok, text };
  save("test", res);
  if (data) save("got", { n: data.n, at: Date.now(), road, info: data.info, car: data.car, dtc: data.dtc, log: data.log });
  if ($("linkTest")) show();
}

// ---------------------------------------------------------------- the three roads
async function direct() {
  busy = "direct"; show();
  const t0 = Date.now(), opt = { cache: "no-store", targetAddressSpace: local ? "loopback" : "local" };
  const get = async p => (await fetch(BOARD + p, { ...opt, signal: AbortSignal.timeout(15000) })).json();
  try {
    const data = { v: 1, n: "", info: await get("/api/info"), car: await get("/api/car"), dtc: await get("/api/dtc"), log: await get("/api/trips") };
    done("direct", usable(data), `Merge, ${((Date.now() - t0) / 1000).toFixed(1).replace(".", ",")} s`, data);
  } catch (e) { done("direct", false, Date.now() - t0 > 14000 ? "Placa nu a răspuns" : "Blocat de telefon sau nu ești pe WiFi-ul plăcii"); }
}

let want = null, timer = 0;
function byWindow() {
  const n = nonce(), w = window.open(`${BOARD}/link#m=w&n=${n}`, "obd");  // straight from the tap, or it is blocked
  if (!w) return done("window", false, "Telefonul a blocat fereastra");
  busy = "window"; want = n; show();
  clearTimeout(timer);
  timer = setTimeout(() => { if (want === n) { want = null; done("window", false, "Nu au venit date"); } }, 30000);
}
addEventListener("message", e => {
  if (e.origin !== new URL(BOARD).origin || !usable(e.data?.obd) || !want || e.data.obd.n !== want) return;
  want = null; clearTimeout(timer);
  e.source.postMessage({ obdOk: e.data.obd.n }, e.origin);
  done("window", true, "Merge", e.data.obd);
});

function byNav() {
  const n = nonce();
  save("sent", { n, installed, at: Date.now() });
  busy = "nav"; show();
  location.href = `${BOARD}/link#m=n&n=${n}`;
}
// back from the board, in this window or in another one of the same app
async function arrived() {
  if (!location.hash.startsWith("#b=")) return false;
  const text = location.hash.slice(3);
  history.replaceState(null, "", "#setari");
  S.tab = "setari"; render();
  try {
    const data = await unpack(text), sent = load("sent", null);
    if (!usable(data)) throw 0;
    const same = sent && sent.n === data.n;
    done("nav", true, same ? (sent.installed && !installed ? "Merge, dar se întoarce în browser" : "Merge") : "Datele au venit, dar în altă fereastră decât aplicația", data);
  } catch { done("nav", false, "Datele au venit stricate"); }
  show();
  return true;
}
// the installed app stays open under the browser's sheet: did the data reach it?
function look() {
  if (document.visibilityState !== "visible") return;
  const sent = load("sent", null), got = load("got", null);
  if (busy !== "nav" || !sent) return;
  if (got && got.n === sent.n) { res = load("test", {}); busy = null; if ($("linkTest")) show(); }
  else setTimeout(() => { if (busy === "nav" && load("got", {}).n !== sent.n) done("nav", false, "Datele nu s-au întors în aplicație"); }, 1500);
}
addEventListener("visibilitychange", look); addEventListener("pageshow", look); addEventListener("storage", look); addEventListener("focus", look);

// ------------------------------------------------------------------------- page
function phone() {
  const u = navigator.userAgent, m = u.match(/iPhone OS ([\d_]+)/) || u.match(/Android ([\d.]+)/), v = u.match(/(?:Version|Chrome)\/([\d.]+)/);
  return [installed ? "Instalată" : "În browser", m && (/iPhone/.test(u) ? "iOS " : "Android ") + m[1].replace(/_/g, "."), v && "browser " + v[1].split(".").slice(0, 2).join(".")].filter(Boolean).join(" · ");
}
function show() {
  const got = load("got", null), row = (t, v) => `<div class="row"><span>${t}</span><small>${esc(String(v))}</small></div>`;
  push(`<div class="night low"><div class="top">${backBtn}<b>Legătura cu placa</b><span style="width:32px"></span></div>
    <p class="s" style="font-size:14px;margin:10px 0 4px">Pornește WiFi din meniul plăcii și conectează telefonul la rețeaua ei. Apoi încearcă pe rând cele trei căi</p></div>
  <div class="body" id="linkTest"><div class="list">${ROADS.map(([k, t, sub]) => { const r = res[k]; return `<div class="row" style="padding:8px 0"><span>${t}<small${r && busy !== k ? ` style="color:var(--${r.ok ? "ok" : "bad"})"` : ""}>${busy === k ? "Aștept placa" : r ? esc(r.text) : sub}</small></span><button class="btn soft" style="min-height:44px" data-act="road" data-k="${k}"${busy ? " disabled" : ""}>Încearcă</button></div>`; }).join("")}</div>
  ${got ? `<h2>Ultimele date primite</h2><div class="list">${row("Placa", "versiunea " + got.info.fw)}${row("Mașina", got.car.configured ? [got.car.brand, got.car.model, got.car.engine].filter(Boolean).join(" ") : "nesetată")}${row("Drumuri", got.log.trips.length)}${row("Erori în istoric", got.dtc?.history?.length ?? 0)}</div>` : ""}
  <p style="color:var(--dim);font-size:13px;padding:0 4px">${esc(phone())}</p></div>`);
}
A.linkTest = show;
A.road = e => ({ direct, window: byWindow, nav: byNav })[e.k]();
addEventListener("hashchange", arrived);
arrived();
}
