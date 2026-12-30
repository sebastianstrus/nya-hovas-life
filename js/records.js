/* Records: fastest lap, highest trampoline jump and longest drift.
   On the website everybody shares one table, kept by the relay in server/ (see `Board` there). It knows players only by a code made from a
   random key in their browser, and the list shows the animal name that belongs to the code, never a name somebody typed.
   Inside claude.ai, or when the relay does not answer, the table holds your own records and those of people you have met. */
import { online, inRoom, nickname, ROOM_SERVER } from './online.js';
/* address of the server for plain requests; empty inside claude.ai and where there is none */
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const SERVER = online() ? (local && new URLSearchParams(location.search).get('server') || ROOM_SERVER).replace(/^ws/, 'http') : '';
export const KINDS = ['lap', 'jump', 'drift'];
const LOW = { lap: 1 }, LIMIT = { lap: [27, 900], jump: [1, 30], drift: [15, 5000] }, better = (d, a, b) => !b || (LOW[d] ? a < b - .0005 : a > b + .0005);
const TX = {
  en: { t: 'Records', d: { lap: 'Fastest lap', jump: 'Highest jump', drift: 'Longest drift' }, how: { lap: 'Press Timed lap on the start screen and drive through all the yellow gates.', jump: 'Bounce on a trampoline. Press jump just as you land to go higher and higher.', drift: 'Hold the handbrake in a bend and slide from one bend into the next. Going round in circles does not count.' }, week: 'This week', all: 'All time', you: 'You', me: n => `Your name here is ${n}`, none: 'No records yet. Be the first!', mine: 'Your best', nope: 'You have no result yet', near: 'Yours and those of people you have met in the game', off: 'The shared table cannot be reached right now. These are your own records.', wait: 'Loading', close: 'Close', beat: 'Record', first: { week: 'Best of the week!', all: 'New all-time record!' }, place: (n, w) => `Place ${n} ${w === 'all' ? 'of all time' : 'this week'}`, news: (n, d, v) => `${n}: new record! ${d} ${v}` },
  sv: { t: 'Rekord', d: { lap: 'Snabbaste varvet', jump: 'Högsta hoppet', drift: 'Längsta sladden' }, how: { lap: 'Tryck på Varv på tid på startsidan och kör genom alla gula portar.', jump: 'Studsa på en studsmatta. Tryck på hopp precis när du landar så kommer du högre och högre.', drift: 'Håll i handbromsen i en kurva och sladda vidare in i nästa. Att snurra runt på stället räknas inte.' }, week: 'Den här veckan', all: 'Genom tiderna', you: 'Du', me: n => `Här heter du ${n}`, none: 'Inga rekord än. Bli först!', mine: 'Ditt bästa', nope: 'Du har inget resultat än', near: 'Dina egna och de du har träffat i spelet', off: 'Den gemensamma listan går inte att nå just nu. Här är dina egna rekord.', wait: 'Laddar', close: 'Stäng', beat: 'Rekord', first: { week: 'Bäst den här veckan!', all: 'Nytt rekord genom tiderna!' }, place: (n, w) => `Plats ${n} ${w === 'all' ? 'genom tiderna' : 'den här veckan'}`, news: (n, d, v) => `${n}: nytt rekord! ${d} ${v}` }
};

export function createRecords({ lang, say, tell, win, still }) {
  const T_ = () => TX[lang()], load = (k, d) => { try { return JSON.parse(localStorage[k] || 'null') ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage[k] = JSON.stringify(v); } catch { } };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, okV = (d, v) => typeof v === 'number' && v >= LIMIT[d][0] && v <= LIMIT[d][1];
  const base = SERVER;
  const week = () => Math.floor((Date.now() / 864e5 + 3) / 7); // weeks begin on Monday, as on the server
  /* my own bests; the lap and the jump were kept before there was a table */
  const best = {}, wk = load('nhWeek', {}); if (wk.w !== week()) { for (const k in wk) delete wk[k]; wk.w = week(); }
  const own = () => { for (const [d, k] of [['lap', 'nhBestReal'], ['jump', 'nhJump'], ['drift', 'nhDrift']]) { const v = load(k, 0); if (okV(d, v)) best[d] = v; } }; own();
  let key = load('nhKey', ''); if (!/^[a-z0-9]{20}$/.test(key)) { key = Array.from(crypto.getRandomValues(new Uint32Array(20)), v => 'abcdefghjkmnpqrstuvwxyz23456789'[v % 31]).join(''); save('nhKey', key); }
  /* ---- the shared table ---- */
  let board = null, state = online() ? 'wait' : 'near', tab = 'lap', per = 'week', busy = false; const queue = {}, sent = load('nhSent', {});
  const ask = async body => { const r = await fetch(`${base}/scores?k=${key}`, { ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout?.(9000) }); if (!r.ok) throw new Error(r.status); return r.json(); };
  const take = b => { const row = r => Array.isArray(r) && typeof r[0] === 'string' && typeof r[1] === 'number'; if (!b || typeof b.you !== 'string' || !b.top) throw new Error('table'); const o = { you: b.you, top: {}, my: b.my || {} }; for (const d of KINDS) { o.top[d] = {}; for (const w of ['week', 'all']) o.top[d][w] = (b.top[d]?.[w] || []).filter(row).slice(0, 10); } board = o; state = 'ok'; };
  const refresh = async () => { if (!online()) return; try { take(await ask()); } catch { state = board ? 'ok' : 'off'; } draw(); };
  /* results wait a moment, so that a row of ever higher jumps is sent once */
  let timer = 0; const flush = async () => { if (busy || !online()) return; const d = KINDS.find(k => queue[k]); if (!d) return; const v = queue[d], old = v !== wk[d]; delete queue[d]; busy = true; try { const b = await ask({ d, v, ...(old ? { old: 1 } : {}) }); take(b); sent[d] = [best[d]]; save('nhSent', sent); const p = b.place; if (p && !old && p.week <= 10) { const w = p.all <= 10 && p.newAll ? 'all' : 'week', n = p[w]; if (w === 'all' || p.newWeek) { say(n === 1 ? T_().first[w] : T_().place(n, w)); if (n === 1 && w === 'all') tell({ k: 'rec', d, v }); } } } catch { if (!board) state = 'off'; } busy = false; draw(); if (KINDS.some(k => queue[k])) timer = setTimeout(flush, 1500); };
  const send = (d, v, wait = 1800) => { if (better(d, v, queue[d])) queue[d] = v; clearTimeout(timer); timer = setTimeout(flush, wait); };
  /* a finished lap, jump or drift: gives true when it is my new best */
  const done = (d, v) => { if (!okV(d, v)) return false; v = Math.round(v * 1000) / 1000; if (wk.w !== week()) { for (const k in wk) delete wk[k]; wk.w = week(); } const n = better(d, v, best[d]), w = better(d, v, wk[d]); if (n) { best[d] = v; save({ lap: 'nhBestReal', jump: 'nhJump', drift: 'nhDrift' }[d], v); } if (w) { wk[d] = v; save('nhWeek', wk); } if (online() && (n || w)) send(d, v); draw(); return n; };
  /* ---- people I meet carry their bests with them (claude.ai and private rooms) ---- */
  const met = load('nhMet', {}); let metT = 0;
  const hear = (name, r) => { if (online() && !inRoom() || !name || !Array.isArray(r)) return; const m = met[name] || [0, 0, 0]; let ch = false; KINDS.forEach((d, i) => { if (okV(d, r[i]) && better(d, r[i], m[i])) { m[i] = r[i]; ch = true; } }); if (!ch) return; delete met[name]; met[name] = m; const k = Object.keys(met); if (k.length > 40) delete met[k[0]]; clearTimeout(metT); metT = setTimeout(() => save('nhMet', met), 800); draw(); };
  const near = d => { const i = KINDS.indexOf(d), L = Object.entries(met).filter(([, m]) => okV(d, m[i])).map(([n, m]) => [n, m[i]]); if (best[d]) L.push([null, best[d]]); return L.sort((a, b) => LOW[d] ? a[1] - b[1] : b[1] - a[1]).slice(0, 10); };
  const fmt = (d, v) => { const c = x => lang() === 'sv' ? x.replace('.', ',') : x; return d === 'lap' ? `${Math.floor(v / 60)}:${c((v % 60).toFixed(2).padStart(5, '0'))}` : `${c(v.toFixed(1))} m`; };
  /* the one to beat: {v, n}, shown during a lap */
  const target = d => { const r = state === 'ok' ? board.top[d].all[0] : near(d)[0]; return r ? { v: r[1], n: state === 'ok' ? r[0] === board.you ? T_().you : nickname(r[0]) : r[0] || T_().you } : null; };

  /* ---- the page: shown inside the window of progress (missions.js) ---- */
  const css = el('style'); css.textContent = `
#prog #rec{margin:12px 0 0}#prog #rec button{min-height:44px;padding:0 12px;border-radius:10px;background:rgba(255,255,255,.13);font-weight:700;font-size:17px;touch-action:pan-y}
#prog #rec nav{display:flex;gap:6px;padding:0 0 8px}#prog #rec nav button{flex:1 1 0;padding:4px 8px;line-height:1.05}#prog #rec nav button[aria-pressed=true]{background:var(--y);color:#1c1700}#prog #rec nav.b button{min-height:44px;background:none;color:#cfcbd6;border-bottom:3px solid transparent;border-radius:0}#prog #rec nav.b button[aria-pressed=true]{background:none;color:#fff;border-color:var(--y)}
#prog #rec section{margin:0;padding:0 0 6px;min-height:120px}#prog #rec ol{list-style:none;margin:0;padding:0}#prog #rec ol li{display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:8px;min-height:38px;padding:3px 10px;border-radius:9px;font-size:19px;font-variant-numeric:tabular-nums}#prog #rec li>b{font:italic 800 22px/1 "Barlow Condensed","Arial Narrow",sans-serif;color:#a9a5b2}#prog #rec li span{overflow-wrap:anywhere}#prog #rec li em{font-style:normal;font-weight:700}
#prog #rec li:nth-child(1)>b{color:#ffd21f}#prog #rec li:nth-child(2)>b{color:#d5dbe2}#prog #rec li:nth-child(3)>b{color:#e39a5b}#prog #rec li.me{background:rgba(255,210,31,.17)}#prog #rec li.gap{margin-top:8px;border-top:1px dashed rgba(255,255,255,.3);border-radius:0 0 9px 9px}#prog #rec p{margin:0;padding:8px 4px;font-size:16px;line-height:1.3;color:#cfcbd6}#prog #rec footer{padding:4px 0 10px;border-top:1px solid rgba(255,255,255,.14)}#prog #rec footer p{padding:6px 4px 0}`; document.head.append(css);
  const box = el('div'), nav = el('nav'), nav2 = el('nav', 'b'), sec = el('section'), foot = el('footer'), f1 = el('p'), f2 = el('p'); box.id = 'rec'; foot.append(f1, f2); box.append(nav, nav2, sec, foot);
  const shown = () => box.isConnected && !!win()?.isOpen;
  const draw = () => {
    if (!shown()) return; const t = T_(), shared = state === 'ok', w = shared ? per : 'all', L = shared ? board.top[tab][per].map(([id, v]) => [id === board.you ? null : nickname(id), v]) : near(tab), my = shared && board.my[tab]?.[per], mv = best[tab] || shared && board.my[tab]?.all?.[1];
    nav.replaceChildren(...KINDS.map(d => { const b = el('button', '', t.d[d]); b.setAttribute('aria-pressed', d === tab); b.onclick = () => { tab = d; draw(); }; return b; }));
    nav2.hidden = !shared; nav2.replaceChildren(...['week', 'all'].map(p => { const b = el('button', '', t[p]); b.setAttribute('aria-pressed', p === per); b.onclick = () => { per = p; draw(); }; return b; }));
    const ol = el('ol'), li = (n, name, v, c) => { const e = el('li', c); e.append(el('b', '', n), el('span', '', name ?? t.you), el('em', '', fmt(tab, v))); return e; }; L.forEach(([n, v], i) => ol.append(li(i + 1, n, v, n == null ? 'me' : ''))); if (Array.isArray(my) && my[0] > 10) ol.append(li(my[0], null, my[1], 'me gap'));
    sec.replaceChildren(state === 'wait' ? el('p', '', t.wait) : L.length ? ol : el('p', '', t.none)); f1.textContent = t.how[tab]; f2.textContent = (shared ? t.me(nickname(board.you)) : state === 'near' ? t.near : state === 'off' ? t.off : '') + '. ' + (mv ? `${t.mine}: ${fmt(tab, mv)}` : t.nope) + '.'; f2.textContent = f2.textContent.replace('.. ', '. ').replace(/^\. /, '');
  };
  const close = () => { if (shown()) win().close(); }, open = d => { if (d) tab = d; win().open('rec'); };
  /* records made before there was a table, or while the relay was away */
  const start = async () => { await refresh(); if (state !== 'ok') return; for (const d of KINDS) { const v = best[d]; if (v && !(sent[d]?.[0] === v)) send(d, v, 400); } }; if (online() && !still) setTimeout(start, 1200);
  return { done, open, close, view: box, hear, target, fmt, refresh, start, flush, draw, best, get isOpen() { return shown(); }, get state() { return state; }, get board() { return board; }, title: () => T_().t, beat: () => T_().beat, mine: () => KINDS.map(d => best[d] ? Math.round(best[d] * 100) / 100 : 0), news: (n, d, v) => { if (!KINDS.includes(d) || !okV(d, v)) return; say(T_().news(n, T_().d[d].toLowerCase(), fmt(d, v))); setTimeout(refresh, 1500); } };
}
