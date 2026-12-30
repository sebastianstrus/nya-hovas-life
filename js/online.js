/* Playing together outside claude.ai: a WebSocket to the small relay in server/.
   Everybody who opens the page meets in a public room and sees the names the others have chosen (rude words and long numbers are left out).
   A private room has a code of six letters and digits: only people who have the code, or a link with ?room=CODE, meet there.
   Inside claude.ai the platform's own room is used; there a private room means that players only see those with the same code. */

/* Address of the deployed relay, for example 'wss://nya-hovas-life.your-name.workers.dev'. Empty = single player only. */
export const ROOM_SERVER = 'wss://nya-hovas-life.sebek3257.workers.dev';

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), base = local && new URLSearchParams(location.search).get('server') || ROOM_SERVER;
/* where the game lives, when its own address cannot be shared (inside claude.ai) */
const HOME = '';
const CODE = /^(?:[a-z0-9]{6}|[a-z0-9]{12})$/, ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
const HALLS = 20; // public rooms, filled one after another
const make = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), v => ABC[v % ABC.length]).join('');
const key = make(20); // private to this tab: lets a reconnect take its old place instead of leaving a ghost
const q = new URLSearchParams(location.search).get('room')?.toLowerCase();
let room = CODE.test(q || '') ? q : '', open_ = true, rejoin = null, claude = !!window.claude?.use; const heard_ = new Set(); try { open_ = localStorage.nhPub !== '0'; } catch { }

/* inside claude.ai the platform's own room is used, so nothing here is offered there */
export const online = () => !!base && !window.claude?.use;
/* is there anybody to meet at all, by the relay or inside claude.ai */
export const meets = () => online() || claude;
export const noClaude = () => { claude = false; ring(); };
export const inRoom = () => meets() && !!room;
export const roomCode = () => room.toUpperCase();
export const onRoom = f => heard_.add(f); const ring = () => heard_.forEach(f => f());
const goRoom = r => { if (r === room) return; room = r; try { const u = new URL(location.href); r ? u.searchParams.set('room', r.toUpperCase()) : u.searchParams.delete('room'); history.replaceState(null, '', u); } catch { } rejoin?.(); ring(); };
/* the code in what somebody typed or pasted: the code itself, or a whole invitation */
export const readCode = s => { s = String(s ?? '').toLowerCase(); const m = s.match(/[?&]room=([a-z0-9]+)/) || s.match(/(?:code|kod)\s*:?\s*([a-z0-9]{6})\b/); s = m ? m[1] : s.replace(/[^a-z0-9]/g, ''); return CODE.test(s) ? s : ''; };
export const createRoom = () => goRoom(make(6)), leaveRoom = () => goRoom('');
export const joinRoom = s => { const r = readCode(s); if (r) goRoom(r); return !!r; };
/* names of rooms at the relay have twelve characters */
const relayRoom = () => room.length === 6 ? room + room : room;
/* what the others are told inside claude.ai: not the code itself, but a number made from it */
export const roomTag = () => { if (!room) return ''; let a = 2166136261, b = 5381; for (const c of 'nh' + room) { a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0; b = (Math.imul(b, 33) ^ c.charCodeAt(0)) >>> 0; } return a.toString(36) + b.toString(36); };
export const inPublic = () => meets() && !room && (open_ || !online());
export const publicOn = () => open_;
export function setPublic(v) { open_ = v; try { localStorage.nhPub = v ? '1' : '0'; } catch { } if (!room) rejoin?.(); }

/* a made-up name that follows from the connection: for the table of records, and for players whose own name was left out */
const ANIMALS = ['Fox', 'Owl', 'Otter', 'Panda', 'Lynx', 'Robin', 'Moose', 'Hedgehog', 'Seal', 'Badger', 'Hare', 'Beaver', 'Heron', 'Koala', 'Squirrel', 'Puffin'];
export const nickname = id => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `${ANIMALS[h % ANIMALS.length]} ${10 + (h >>> 8) % 90}`; };

/* The invitation: the address of the game, with the code when the room is private. Gives true, or the text itself when copying is not allowed. */
export function invitation() { if (HOME) return room ? `${HOME}\nRoom code: ${roomCode()}` : HOME; const u = new URL(location.href); u.hash = ''; return u.href; }
export async function copyInvite() {
  const text = invitation(); try { await navigator.clipboard.writeText(text); return true; } catch { }
  const a = document.createElement('textarea'); a.value = text; a.style.cssText = 'position:fixed;left:0;top:0;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); return ok || text;
}

/* Same shape as the claude.ai connection: send(state), onPeers([{id, s}], myId), onState(connected, reason) */
export function connectOnline(onPeers, onState) {
  let ws = null, me = null, last = null, tries = 0, heard = 0, timer = 0, gone = 0, away = 0, hall = 1; const peers = new Map();
  const pack = () => JSON.stringify(last);
  const tell = () => onPeers([...peers].map(([id, s]) => ({ id, s })), me);
  const retry = () => { clearTimeout(timer); timer = setTimeout(open, Math.min(15000, 600 * 2 ** tries++) * (.7 + Math.random() * .6)); };
  function open() {
    clearTimeout(timer); if (ws && ws.readyState < 2) return;
    if (!room && (!open_ || !last || document.hidden)) return; // the public room is joined when the game starts, not on the start screen
    let s; try { s = ws = new WebSocket(`${base}/room/${relayRoom() || 'public-' + hall}?k=${key}`); } catch { onState(false); return; }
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
