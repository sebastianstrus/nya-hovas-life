/* Playing together outside claude.ai: a WebSocket to the small relay in server/.
   There is no public lobby. A room is a random code in the page address (?room=...), and only people with that link meet. */

/* Address of the deployed relay, for example 'wss://nya-hovas-life.your-name.workers.dev'. Empty = single player only. */
export const ROOM_SERVER = '';

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), base = local && new URLSearchParams(location.search).get('server') || ROOM_SERVER;
const CODE = /^[a-z0-9]{12}$/, ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const make = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => ABC[v % ABC.length]).join('');
const key = make(20); // private to this tab: lets a reconnect take its old place instead of leaving a ghost
const q = new URLSearchParams(location.search).get('room');
let room = CODE.test(q || '') ? q : '', start = null;

/* inside claude.ai the platform's own room is used, so nothing here is offered there */
export const online = () => !!base && !window.claude?.use;
export const inRoom = () => online() && !!room;

/* Makes a room if there is none, then shares or copies its link. Gives 'shared', 'copied', or the link itself when neither is allowed. */
export async function invite(title) {
  if (!room) { room = make(12); const u = new URL(location.href); u.searchParams.set('room', room); history.replaceState(null, '', u); start?.(); }
  const url = new URL(location.href); url.hash = '';
  if (navigator.share && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ title, url: url.href }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'shared'; }
  try { await navigator.clipboard.writeText(url.href); return 'copied'; } catch { return url.href; }
}

/* Same shape as the claude.ai connection: send(state), onPeers([{id, s}], myId), onState(connected, reason) */
export function connectOnline(onPeers, onState) {
  let ws = null, me = null, last = null, tries = 0, heard = 0, timer = 0, gone = 0; const peers = new Map();
  const tell = () => onPeers([...peers].map(([id, s]) => ({ id, s })), me);
  const retry = () => { clearTimeout(timer); timer = setTimeout(open, Math.min(15000, 600 * 2 ** tries++) * (.7 + Math.random() * .6)); };
  function open() {
    clearTimeout(timer); if (!room || ws && ws.readyState < 2) return;
    let s; try { s = ws = new WebSocket(`${base}/room/${room}?k=${key}`); } catch { onState(false); return; }
    s.onmessage = e => {
      heard = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'hi') { me = m.id; tries = 0; clearTimeout(gone); peers.clear(); for (const p of m.peers) peers.set(p.id, p.s); onState(true); tell(); if (last) s.send(last); }
      else if (m.t === 's') { peers.set(m.id, m.s); tell(); }
      else if (m.t === 'bye' && peers.delete(m.id)) tell();
    };
    s.onclose = e => {
      if (ws !== s) return; ws = null; onState(false, e.code === 4001 ? 'full' : ''); if (e.code === 4002) return; // the same tab has already come back
      if (e.code === 4001) tries = 6; retry(); clearTimeout(gone); gone = setTimeout(() => { peers.clear(); tell(); }, 6000);
    };
    heard = Date.now();
  }
  setInterval(() => { if (!ws) return; if (Date.now() - heard > 75000) ws.close(); else if (ws.readyState === 1) ws.send('ping'); }, 25000);
  addEventListener('online', () => { tries = 0; open(); }); addEventListener('pagehide', () => ws?.close()); addEventListener('pageshow', e => { if (e.persisted) open(); });
  start = open; open();
  return { send(state) { last = JSON.stringify(state); if (ws?.readyState === 1 && me) ws.send(last); } };
}
