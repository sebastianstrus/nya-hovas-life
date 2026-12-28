/* Relay for playing together. It passes each player's state on to the others in the same room and stores nothing:
   a room exists only while somebody is connected to it. Runs on Cloudflare Workers with one Durable Object per room.
   One more object, the Board, keeps the table of records: a result, a day and a code made from a random key in the player's browser. No names.
   The Board also counts visits for the owner's page (stats.js): the day, the hour and the length, under a code that is new every day. */
import { DurableObject } from 'cloudflare:workers';
import { stats, clock, dayText, hash } from './stats.js';

const MAX_PLAYERS = 12, MAX_BYTES = 1500, PER_SECOND = 30, BURST = 60, SILENT = 100_000;
const allowed = (origin, env) => String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).includes(origin);

/* records: lower is better for a lap, higher for a jump and a drift; results outside the limits cannot be real */
const KINDS = { lap: [27, 900, 'ASC'], jump: [1, 30, 'DESC'], drift: [15, 5000, 'DESC'] }, KEEP = 200;
const week = () => Math.floor((Date.now() / 864e5 + 3) / 7); // weeks begin on Monday

/* where the weather comes from. A forecast model (Open-Meteo, or MET Norway when that one refuses) gives rain, snow and temperature here;
   how much cloud there is comes from an instrument that looks at the sky: the half-hourly report of the airfield Säve on the same coast. */
const num = v => typeof v === 'number' && isFinite(v), ask = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'nya-hovas-life/1.0 sebastianstrus.com' } }); if (!r.ok) throw new Error(r.status); return r.json(); };
/* thin clouds high up let the sun through, so they count for less than low ones */
const veil = (low, mid, high) => Math.round(100 * (1 - (1 - low / 100) * (1 - mid / 100 * .6) * (1 - high / 100 * .3)));
async function openMeteo(env) {
  const j = await ask((env.WEATHER_URL || 'https://api.open-meteo.com') + '/v1/forecast?latitude=57.6&longitude=11.95&current=temperature_2m,precipitation,snow_depth,weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,wind_speed_10m&hourly=precipitation&past_hours=3&forecast_hours=1&wind_speed_unit=ms&timezone=GMT'), c = j.current, wet = (j.hourly?.precipitation || []).filter(num).reduce((a, b) => a + b, 0);
  if (![c.temperature_2m, c.weather_code, c.cloud_cover, c.wind_speed_10m].every(num)) throw new Error('report'); const L = [c.cloud_cover_low, c.cloud_cover_mid, c.cloud_cover_high];
  return { temp: c.temperature_2m, code: c.weather_code, cloud: L.every(num) ? veil(...L) : c.cloud_cover, wind: c.wind_speed_10m, depth: num(c.snow_depth) ? c.snow_depth : 0, damp: wet > .2 ? 1 : 0 };
}
async function metNo(env) {
  const j = await ask((env.METNO_URL || 'https://api.met.no') + '/weatherapi/locationforecast/2.0/complete?lat=57.6&lon=11.95'), T = j.properties.timeseries, n = T.filter(e => Date.parse(e.time) <= Date.now() + 18e5).pop() || T[0], d = n.data.instant.details, h = n.data.next_1_hours || {}, s = h.summary?.symbol_code || '', mm = h.details?.precipitation_amount || 0;
  const size = /heavy/.test(s) ? 2 : /light/.test(s) ? 0 : 1, code = /thunder/.test(s) ? 95 : /snow/.test(s) ? [71, 73, 75][size] : /sleet/.test(s) ? 67 : /rain/.test(s) ? [61, 63, 65][size] : /fog/.test(s) ? 45 : 3;
  if (![d.air_temperature, d.wind_speed, d.cloud_area_fraction].every(num)) throw new Error('report'); const L = [d.cloud_area_fraction_low, d.cloud_area_fraction_medium, d.cloud_area_fraction_high];
  return { temp: d.air_temperature, code, cloud: L.every(num) ? veil(...L) : d.cloud_area_fraction, wind: d.wind_speed, depth: 0, damp: mm > .2 ? 1 : 0 };
}
/* "SCT090" is three to four eighths of the sky at 9000 feet, "NCD" no cloud found */
export function readMetar(raw) {
  const t = String(raw || '').split(/\s(?:TEMPO|BECMG|NOSIG|RMK)\b/)[0], L = [...t.matchAll(/\b(FEW|SCT|BKN|OVC)(\d{3})/g)].map(m => ({ FEW: 20, SCT: 40, BKN: 72, OVC: 99 })[m[1]] * (+m[2] >= 200 ? .3 : +m[2] >= 80 ? .65 : 1)), clear = /\b(NCD|NSC|SKC|CLR|CAVOK)\b/.test(t), vv = /\bVV\d{3}/.test(t);
  if (!L.length && !clear && !vv) return null; return { cloud: vv ? 100 : L.length ? Math.round(Math.max(...L)) : 6, fog: vv || /\s(?:FZ|MI|BC|PR)?FG\b/.test(t), falls: /\s[-+]?(?:VC)?(?:SH|TS|FZ)?(?:RA|SN|DZ|SG|PL|GR|GS|UP)+\b/.test(t) };
}
async function metar(env) { const j = await ask((env.METAR_URL || 'https://aviationweather.gov') + '/api/data/metar?ids=ESGP&format=json&hours=2'), n = j.filter(e => num(e.obsTime)).sort((a, b) => b.obsTime - a.obsTime)[0]; if (!n || Date.now() - n.obsTime * 1e3 > 48e5) return null; const r = readMetar(n.rawOb); return r && { ...r, temp: n.temp, wind: num(n.wspd) ? n.wspd * .514 : 3 }; }
/* the instrument decides about the cloud; a forecast of drizzle or fog under a sky that is seen to be open is dropped */
export function blend(m, seen) {
  if (!m) return seen && num(seen.temp) ? { temp: seen.temp, code: seen.fog ? 45 : 3, cloud: seen.cloud, wind: seen.wind, depth: 0, damp: 0, seen: 1 } : null;
  if (!seen) return m; const r = { ...m, cloud: seen.cloud, seen: 1 }; if (!seen.falls && !seen.fog && seen.cloud <= 45 && r.code > 3) r.code = 2; return r;
}

/* the weather in Nya Hovås right now, the same for everybody */
async function weather(req, env) {
  const origin = req.headers.get('Origin'); if (!allowed(origin, env)) return new Response('Origin not allowed', { status: 403 }); if (req.method !== 'GET') return new Response('GET expected', { status: 405 });
  const r = await env.BOARD.get(env.BOARD.idFromName('all')).weather(); return new Response(JSON.stringify(r || { error: 'no report' }), { status: r ? 200 : 503, headers: { 'Access-Control-Allow-Origin': origin, Vary: 'Origin', 'Cache-Control': 'public, max-age=240', 'Content-Type': 'application/json' } });
}

async function scores(req, env, url) {
  const origin = req.headers.get('Origin'), head = { 'Access-Control-Allow-Origin': origin || '', Vary: 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' }, no = (status, error) => new Response(JSON.stringify({ error }), { status, headers: head });
  if (!allowed(origin, env)) return new Response('Origin not allowed', { status: 403 });
  if (req.method !== 'GET' && req.method !== 'POST') return no(405, 'method');
  const key = url.searchParams.get('k') || ''; if (!/^[a-z0-9]{20}$/.test(key)) return no(400, 'key');
  let d = null, v = 0, old = false;
  if (req.method === 'POST') {
    const t = await req.text(); if (t.length > 200) return no(413, 'too big');
    let b; try { b = JSON.parse(t); } catch { return no(400, 'not JSON'); }
    d = b?.d; v = b?.v; old = b?.old === 1; if (typeof d !== 'string' || !Object.hasOwn(KINDS, d) || typeof v !== 'number' || !(v >= KINDS[d][0] && v <= KINDS[d][1])) return no(422, 'not a result');
  }
  // the key stays secret: only its hash is kept and shown
  const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nya-hovas-life ' + key)))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');
  const r = await env.BOARD.get(env.BOARD.idFromName('all')).play(id, d, Math.round(v * 1000) / 1000, old, req.headers.get('CF-Connecting-IP') || '');
  return r ? new Response(JSON.stringify(r), { headers: head }) : no(429, 'slow down');
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/scores') return scores(req, env, url);
    if (url.pathname === '/weather') return weather(req, env);
    if (url.pathname === '/stats') return stats(req, env);
    const room = url.pathname.match(/^\/room\/([a-z0-9]{12}|public-(?:[1-9]|1\d|20))$/);
    if (!room) return new Response(url.pathname === '/' ? 'Nya Hovås Life room server is running' : 'Not found', { status: url.pathname === '/' ? 200 : 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket expected', { status: 426 });
    if (!allowed(req.headers.get('Origin'), env)) return new Response('Origin not allowed', { status: 403 });
    if (!/^[a-z0-9]{20}$/.test(url.searchParams.get('k') || '')) return new Response('Bad key', { status: 400 });
    return env.ROOMS.get(env.ROOMS.idFromName(room[1])).fetch(req);
  }
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.rate = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); // answered without waking the room
  }

  live() { return this.ctx.getWebSockets().filter(w => w.readyState === 1 && w.deserializeAttachment()); }

  async fetch(req) {
    const key = new URL(req.url).searchParams.get('k'), { 0: client, 1: server } = new WebSocketPair(); let id = crypto.randomUUID().slice(0, 12), others = [];
    for (const w of this.live()) {
      const a = w.deserializeAttachment(), seen = Math.max(a.at, this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() || 0);
      if (a.key === key) { id = a.id; this.drop(w, 4002, 'replaced'); }
      else if (Date.now() - seen > SILENT) { this.drop(w, 4000, 'silent'); this.tell({ t: 'bye', id: a.id }, w); }
      else others.push(a);
    }
    this.ctx.acceptWebSocket(server);
    if (others.length >= MAX_PLAYERS) { server.send('{"t":"full"}'); server.close(4001, 'full'); return new Response(null, { status: 101, webSocket: client }); }
    const day = clock(), v = (await hash(`visit ${day.day} ${key}`)).slice(0, 16);
    server.serializeAttachment({ id, key, at: Date.now(), s: null, v, day: day.day, from: Date.now() }); this.note(b => b.come(day.day, day.hour, v, this.ctx.id.toString()));
    server.send(JSON.stringify({ t: 'hi', id, peers: others.filter(a => a.s).map(a => ({ id: a.id, s: JSON.parse(a.s) })) }));
    return new Response(null, { status: 101, webSocket: client });
  }

  /* counting must never get in the way of playing */
  note(f) { try { this.ctx.waitUntil(f(this.env.BOARD.get(this.env.BOARD.idFromName('all'))).catch(() => { })); } catch { } }
  count() { const now = Date.now(); return this.live().filter(w => now - Math.max(w.deserializeAttachment().at, this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() || 0) < SILENT).length; }

  /* an emptied attachment marks a socket as gone, so that its close event tells nobody a second time */
  drop(w, code, why) { const a = w.deserializeAttachment(); if (a?.v) this.note(b => b.stay(a.day, a.v, Math.min(43200, Math.round((Date.now() - a.from) / 1000)))); w.serializeAttachment(null); try { w.close(code, why); } catch { } }

  tell(m, not) { const j = typeof m === 'string' ? m : JSON.stringify(m); for (const w of this.live()) if (w !== not) try { w.send(j); } catch { } }

  webSocketMessage(w, data) {
    const a = w.deserializeAttachment(); if (!a) return;
    if (typeof data !== 'string' || new TextEncoder().encode(data).length > MAX_BYTES) return this.leave(w, 1009, 'too big');
    const now = Date.now(), r = this.rate.get(w) || { n: BURST, at: now }; r.n = Math.min(BURST, r.n + (now - r.at) / 1000 * PER_SECOND); r.at = now; this.rate.set(w, r);
    if (r.n < 1) return; r.n--;
    let s; try { s = JSON.parse(data); } catch { return this.leave(w, 1007, 'not JSON'); }
    if (!s || s.g !== 1 || !Array.isArray(s.s)) return this.leave(w, 1007, 'not a player state');
    w.serializeAttachment({ ...a, at: now, s: data }); this.tell(`{"t":"s","id":"${a.id}","s":${data}}`, w);
  }

  leave(w, code, why) { const a = w.deserializeAttachment(); this.rate.delete(w); this.drop(w, code, why); if (a) this.tell({ t: 'bye', id: a.id }, w); }
  webSocketClose(w) { this.leave(w, 1000, ''); }
  webSocketError(w) { this.leave(w, 1011, ''); }
}

export class Board extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.rate = new Map();
    this.sql.exec('CREATE TABLE IF NOT EXISTS s (d TEXT, w INTEGER, id TEXT, v REAL, day INTEGER, PRIMARY KEY (d, w, id)) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS v (day INTEGER, id TEXT, h INTEGER, s INTEGER, PRIMARY KEY (day, id)) WITHOUT ROWID'); this.sql.exec('CREATE TABLE IF NOT EXISTS r (id TEXT PRIMARY KEY, at INTEGER) WITHOUT ROWID'); this.wrong = new Map();
  }

  /* ---- visits ---- */
  come(day, h, id, room) { this.sql.exec('INSERT OR IGNORE INTO v VALUES (?, ?, ?, 0)', day, id, h); this.sql.exec('INSERT OR REPLACE INTO r VALUES (?, ?)', room, Date.now()); if (Math.random() < .02) { this.sql.exec('DELETE FROM v WHERE day < ?', day - 370); this.sql.exec('DELETE FROM r WHERE at < ?', Date.now() - 2 * 864e5); } }
  stay(day, id, s) { this.sql.exec('UPDATE v SET s = min(86400, s + ?) WHERE day = ? AND id = ?', s, day, id); }
  empty(room) { this.sql.exec('DELETE FROM r WHERE id = ? AND at < ?', room, Date.now() - 6e4); }
  /* ten wrong passwords, then one every five minutes; a right one clears it */
  guess(ip) { const now = Date.now(), r = this.wrong.get(ip) || { n: 10, at: now }; r.n = Math.min(10, r.n + (now - r.at) / 3e5); r.at = now; if (this.wrong.size > 5000) this.wrong.clear(); this.wrong.set(ip, r); if (r.n < 1) return true; r.n--; return false; }
  good(ip) { this.wrong.delete(ip); }
  sums() {
    const d = clock().day, one = (q, ...a) => this.sql.exec(q, ...a).one().n, byDay = new Map(this.sql.exec('SELECT day, COUNT(*) AS n FROM v WHERE day > ? GROUP BY day', d - 30).toArray().map(r => [r.day, r.n])), hours = Array(24).fill(0); for (const r of this.sql.exec('SELECT h, COUNT(*) AS n FROM v WHERE day > ? GROUP BY h', d - 14)) hours[r.h] = r.n;
    return { today: byDay.get(d) || 0, week: one('SELECT COUNT(*) AS n FROM v WHERE day > ?', d - 7), avg: one('SELECT COALESCE(AVG(s), 0) AS n FROM v WHERE day > ? AND s > 0', d - 14), most: one('SELECT COALESCE(MAX(c), 0) AS n FROM (SELECT COUNT(*) AS c FROM v GROUP BY day)'), hours, days: Array.from({ length: 30 }, (_, i) => [dayText(d - 29 + i), byDay.get(d - 29 + i) || 0]), rooms: this.sql.exec('SELECT id FROM r ORDER BY at DESC LIMIT 200').toArray().map(r => r.id) };
  }

  /* asked for at most every ten minutes (every two after a failure); a report older than three hours is not used */
  async weather() {
    const now = Date.now(); if (this.wx && now - this.wx.at < 6e5) return this.wx; if (this.asked && now - this.asked < 12e4 && !this.asking) return this.wx && now - this.wx.at < 108e5 ? this.wx : null;
    this.asked = now; this.asking ||= (async () => { try {
      const e = this.env, [m, seen] = await Promise.all([openMeteo(e).catch(() => metNo(e)).catch(() => null), metar(e).catch(() => null)]); const r = blend(m, seen); if (r) this.wx = { at: Date.now(), ...r };
    } catch { } finally { this.asking = null; } })(); await this.asking; return this.wx && Date.now() - this.wx.at < 108e5 ? this.wx : null;
  }

  /* 40 questions at once from one address, then one every two seconds; kept in memory only */
  slow(ip) { const now = Date.now(), r = this.rate.get(ip) || { n: 40, at: now }; r.n = Math.min(40, r.n + (now - r.at) / 2000); r.at = now; if (this.rate.size > 5000) this.rate.clear(); this.rate.set(ip, r); if (r.n < 1) return true; r.n--; return false; }

  rank(d, w, v) { return this.sql.exec(`SELECT COUNT(*) AS n FROM s WHERE d = ? AND w = ? AND v ${KINDS[d][2] === 'ASC' ? '<' : '>'} ?`, d, w, v).one().n + 1; }
  own(d, w, id) { return this.sql.exec('SELECT v FROM s WHERE d = ? AND w = ? AND id = ?', d, w, id).toArray()[0]?.v; }

  /* saves a result when there is one (`late`: made in an earlier week, so only for all time), then gives the ten best of the week (w = its number) and of all time (w = 0), with my own places */
  play(id, d, v, late, ip) {
    if (this.slow(ip)) return null; const now = week(), W = { week: now, all: 0 }, out = { you: id, top: {}, my: {} }; let place = null;
    if (d) {
      const up = KINDS[d][2] === 'ASC', news = {};
      for (const k in W) { if (late && k === 'week') continue; const old = this.own(d, W[k], id); news[k] = old == null || (up ? v < old : v > old); if (!news[k]) continue; this.sql.exec('INSERT OR REPLACE INTO s VALUES (?, ?, ?, ?, ?)', d, W[k], id, v, Math.floor(Date.now() / 864e5)); }
      place = { all: this.rank(d, 0, this.own(d, 0, id)), week: late ? 0 : this.rank(d, now, this.own(d, now, id)), newAll: !!news.all, newWeek: !!news.week };
      for (const k in W) this.sql.exec(`DELETE FROM s WHERE d = ? AND w = ? AND id NOT IN (SELECT id FROM s WHERE d = ? AND w = ? ORDER BY v ${KINDS[d][2]}, day LIMIT ${KEEP})`, d, W[k], d, W[k]);
      this.sql.exec('DELETE FROM s WHERE w > 0 AND w < ?', now - 1);
    }
    for (const k in KINDS) { out.top[k] = {}; out.my[k] = {}; for (const p in W) { out.top[k][p] = this.sql.exec(`SELECT id, v FROM s WHERE d = ? AND w = ? ORDER BY v ${KINDS[k][2]}, day LIMIT 10`, k, W[p]).toArray().map(r => [r.id, r.v]); const m = this.own(k, W[p], id); if (m != null) out.my[k][p] = [this.rank(k, W[p], m), m]; } }
    if (place) out.place = place; return out;
  }
}
