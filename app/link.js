// The Bluetooth link with the board (src/net/phone.cpp has the other end and the format of a message).
// One question at a time: ask("GET /api/car") gives the answer or throws an Error with .status.
//   join(pick)  pick = true: from a tap, the phone lists the boards around and a new one asks the driver
//               on its display; false: only a board that already knows this phone
//   on.lost     called when an open link drops
{
const SERVICE = "7a1e0001-5c2b-4f0e-9d43-1b6f0c8e2a90", ASK = "7a1e0004-5c2b-4f0e-9d43-1b6f0c8e2a90", REPLY = "7a1e0005-5c2b-4f0e-9d43-1b6f0c8e2a90";
const PIECE = 180;                                             // fits one packet on every phone
const on = { lost: null, step: null };                         // step(text): what the driver should do now
let device = null, asks = null, waiting = null, line = Promise.resolve(), open = false;

const fail = (text, status) => Object.assign(new Error(text), { status });
const limit = (p, ms, text) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(fail(text, 0)), ms); })]).finally(() => clearTimeout(t)); };

// this phone's own key: the board remembers it after the driver lets the phone in
function key() {
  let k = null;
  try { k = localStorage["obd.key"]; } catch { }
  if (!/^[0-9a-f]{16}$/.test(k || "")) { k = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, "0")).join(""); try { localStorage["obd.key"] = k; } catch { } }
  return k;
}

function piece(e) {
  const v = new Uint8Array(e.target.value.buffer, e.target.value.byteOffset, e.target.value.byteLength), w = waiting;
  if (!w || !v.length) return;
  if (v[0] & 1) w.parts = [];
  if (!w.parts) return;                                        // the tail of an answer nobody waits for
  w.parts.push(v.slice(1)); w.alive();
  if (!(v[0] & 2)) return;
  const all = new Uint8Array(w.parts.reduce((n, p) => n + p.length, 0));
  let at = 0; for (const p of w.parts) { all.set(p, at); at += p.length; }
  const h = new DataView(all.buffer);
  if (all.length < 6 || h.getUint32(2, true) !== all.length - 6) return w.no(fail("date incomplete", 0));
  try { w.ok({ status: h.getUint16(0, true), json: JSON.parse(new TextDecoder().decode(all.subarray(6)) || "{}") }); } catch { w.no(fail("date stricate", 0)); }
}

// `ms` is the longest silence, not the whole time: a long answer keeps coming
async function say(text, ms) {
  if (!open) throw fail("fără legătură", 0);
  let timer;
  const answer = new Promise((ok, no) => { waiting = { ok, no, parts: null, alive() { clearTimeout(timer); timer = setTimeout(() => no(fail("fără răspuns", 0)), ms); } }; });
  answer.catch(() => {});
  waiting.alive();
  try {
    const all = new TextEncoder().encode(text);
    for (let at = 0; at === 0 || at < all.length; at += PIECE) {
      const part = all.subarray(at, at + PIECE), out = new Uint8Array(part.length + 1);
      out[0] = (at ? 0 : 1) | (at + PIECE >= all.length ? 2 : 0); out.set(part, 1);
      await (asks.writeValueWithResponse ? asks.writeValueWithResponse(out) : asks.writeValue(out));
      waiting?.alive();
    }
    return await answer;
  } catch (e) {
    if (!e.status && open) drop();                             // out of step with the board: start clean next time
    throw e.status === undefined ? fail(e.message, 0) : e;
  } finally { clearTimeout(timer); waiting = null; }
}
function ask(what, body, ms = 12000) {
  const mine = line.then(async () => { const r = await say(what + "\n" + (body === undefined ? "" : JSON.stringify(body)), ms); if (r.status >= 300) throw fail(r.json.msg || "eroare", r.status); return r.json; });
  line = mine.catch(() => {});
  return mine;
}

function gone() {
  const was = open;
  open = false; asks = null;
  if (waiting) waiting.no(fail("legătura s-a închis", 0));
  if (was && on.lost) on.lost();
}
function drop() { try { device?.gatt.disconnect(); } catch { } gone(); }

async function connect(pair) {
  const server = await limit(device.gatt.connect(), 20000, "Placa nu răspunde");
  let reply;
  // an iPhone may keep the list of services of an older board program, and then these are not in it
  try { const service = await server.getPrimaryService(SERVICE); reply = await service.getCharacteristic(REPLY); asks = await service.getCharacteristic(ASK); }
  catch (e) { throw e.name === "NotFoundError" ? fail("serviciu lipsă", 410) : e; }
  reply.addEventListener("characteristicvaluechanged", piece);
  await reply.startNotifications();
  open = true; line = Promise.resolve();
  if ((await say("HELLO " + key(), 8000)).status === 200) return;
  if (!pair) throw fail("telefon necunoscut", 401);             // nothing pops up on the board without a tap here
  on.step?.("Apasă Permite pe ecranul din mașină");
  if ((await say("PAIR " + key(), 50000)).status !== 200) throw fail("Telefonul nu a fost acceptat pe ecran", 403);
}
let joining = null;                                            // one attempt at a time
function join(pick) {
  if (joining) return pick ? joining.catch(() => false).then(ok => ok || join(true)) : joining;   // a tap is not lost
  return joining = start(pick).finally(() => { joining = null; });
}
async function start(pick) {
  const bt = navigator.bluetooth;
  if (!bt) throw fail("no bluetooth", 501);
  if (open) return true;
  if (!device && !pick) {
    const list = bt.getDevices ? await limit(bt.getDevices(), 3000, "").catch(() => []) : [];
    let id = null; try { id = localStorage["obd.board"]; } catch { }
    device = list.find(d => d.id === id) || null;
  }
  if (!device) {
    if (!pick) return false;
    device = await bt.requestDevice({ filters: [{ services: [SERVICE] }] });
    try { localStorage["obd.board"] = device.id; } catch { }
  }
  device.addEventListener("gattserverdisconnected", gone);
  // a board that does not answer is not kept: the next tap shows the list again
  try { await connect(pick); } catch (e) { open = false; drop(); if (pick) device = null; throw e; }
  return true;
}
window.Link = { join, ask, drop, on, has: () => !!navigator.bluetooth, isOpen: () => open, known: () => !!device };
}
