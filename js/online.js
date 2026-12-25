/* Playing together outside claude.ai: a WebSocket to the small relay in server/.
   Everybody who opens the page meets in a public room, where nobody's own name is ever sent or shown.
   A page address with ?room=... leads to a private room instead: only people with that link meet, with their own names. */

/* Address of the deployed relay, for example 'wss://nya-hovas-life.your-name.workers.dev'. Empty = single player only. */
export const ROOM_SERVER = 'wss://nya-hovas-life.sebek3257.workers.dev';

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), base = local && new URLSearchParams(location.search).get('server') || ROOM_SERVER;
const CODE = /^[a-z0-9]{12}$/, ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const HALLS = 20; // public rooms, filled one after another
const make = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => ABC[v % ABC.length]).join('');
const key = make(20); // private to this tab: lets a reconnect take its old place instead of leaving a ghost
const q = new URLSearchParams(location.search).get('room');
let room = CODE.test(q || '') ? q : '', open_ = true, rejoin = null; try { open_ = localStorage.nhPub !== '0'; } catch { }

/* inside claude.ai the platform's own room is used, so nothing here is offered there */
export const online = () => !!base && !window.claude?.use;
export const inRoom = () => online() && !!room;
export const inPublic = () => online() && !room && open_;
export const publicOn = () => open_;
export function setPublic(v) { open_ = v; try { localStorage.nhPub = v ? '1' : '0'; } catch { } if (!room) rejoin?.(); }

/* the name others see in the public room follows from the connection, so nobody can choose one */
const ANIMALS = ['Fox', 'Owl', 'Otter', 'Panda', 'Lynx', 'Robin', 'Moose', 'Hedgehog', 'Seal', 'Badger', 'Hare', 'Beaver', 'Heron', 'Koala', 'Squirrel', 'Puffin'];
export const nickname = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `${ANIMALS[h % ANIMALS.length]} ${10 + (h >>> 8) % 90}`; };

/* Makes a room if there is none, then shares or copies its link. Gives 'shared', 'copied', or the link itself when neither is allowed. */
export async function invite(title) {
  if (!room) { room = make(12); const u = new URL(location.href); u.searchParams.set('room', room); history.replaceState(null, '', u); rejoin?.(); }
  const url = new URL(location.href); url.hash = '';
  if (navigator.share && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ title, url: url.href }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'shared'; }
  try { await navigator.clipboard.writeText(url.href); return 'copied'; } catch { return url.href; }
}

/* Same shape as the claude.ai connection: send(state), onPeers([{id, s}], myId), onState(connected, reason) */
export function connectOnline(onPeers, onState) {
  let ws = null, me = null, last = null, tries = 0, heard = 0, timer = 0, gone = 0, away = 0, hall = 1; const peers = new Map();
  const pack = () => JSON.stringify(room ? last : { ...last, n: '' }); // the own name stays here in the public room
  const tell = () => onPeers([...peers].map(([id, s]) => ({ id, s })), me);
  const retry = () => { clearTimeout(timer); timer = setTimeout(open, Math.min(15000, 600 * 2 ** tries++) * (.7 + Math.random() * .6)); };
  function open() {
    clearTimeout(timer); if (ws && ws.readyState < 2) return;
    if (!room && (!open_ || !last || document.hidden)) return; // the public room is joined when the game starts, not on the start screen
    let s; try { s = ws = new WebSocket(`${base}/room/${room || 'public-' + hall}?k=${key}`); } catch { onState(false); return; }
    s.onmessage = e => {
      heard = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'hi') { me = m.id; tries = 0; clearTimeout(gone); peers.clear(); for (const p of m.peers) peers.set(p.id, p.s); onState(true); tell(); if (last) s.send(pack()); }
      else if (m.t === 'full') lost(4001);
      else if (m.t === 's') { peers.set(m.id, m.s); tell(); }
      else if (m.t === 'bye' && peers.delete(m.id)) tell();
    };
    const lost = code => {
      if (ws !== s) return; ws = null; onState(false, code === 4001 ? 'full' : ''); if (code === 4002) return; // the same tab has already come back
      if (code === 4001) { if (!room && hall < HALLS) { hall++; open(); return; } hall = 1; tries = 6; } retry(); clearTimeout(gone); gone = setTimeout(() => { peers.clear(); tell(); }, 6000);
    };
    s.onclose = e => lost(e.code);
    heard = Date.now();
  }
  setInterval(() => { if (!ws) return; if (Date.now() - heard > 75000) ws.close(); else if (ws.readyState === 1) ws.send('ping'); }, 25000);
  addEventListener('online', () => { tries = 0; open(); }); addEventListener('pagehide', () => ws?.close()); addEventListener('pageshow', e => { if (e.persisted) open(); });
  rejoin = () => { const s = ws; ws = null; me = null; hall = 1; tries = 0; clearTimeout(gone); s?.close(); peers.clear(); onState(false); tell(); open(); };
  /* a forgotten tab must not take a place in the public room */
  document.addEventListener('visibilitychange', () => { clearTimeout(away); if (document.hidden) { if (!room) away = setTimeout(() => { if (ws && !room) rejoin(); }, 60000); } else open(); });
  open();
  return { send(state) { const first = !last; last = state; if (first) open(); if (ws?.readyState === 1 && me) ws.send(pack()); } };
}
