/* Relay for playing together. It passes each player's state on to the others in the same room and stores nothing:
   a room exists only while somebody is connected to it. Runs on Cloudflare Workers with one Durable Object per room. */
import { DurableObject } from 'cloudflare:workers';

const MAX_PLAYERS = 12, MAX_BYTES = 1500, PER_SECOND = 30, BURST = 60, SILENT = 100_000;
const allowed = (origin, env) => String(env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).includes(origin);

export default {
  async fetch(req, env) {
    const url = new URL(req.url), room = url.pathname.match(/^\/room\/([a-z0-9]{12}|public-(?:[1-9]|1\d|20))$/);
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
    server.serializeAttachment({ id, key, at: Date.now(), s: null });
    server.send(JSON.stringify({ t: 'hi', id, peers: others.filter(a => a.s).map(a => ({ id: a.id, s: JSON.parse(a.s) })) }));
    return new Response(null, { status: 101, webSocket: client });
  }

  /* an emptied attachment marks a socket as gone, so that its close event tells nobody a second time */
  drop(w, code, why) { w.serializeAttachment(null); try { w.close(code, why); } catch { } }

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
