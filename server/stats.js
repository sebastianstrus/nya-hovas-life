/* The owner's page with numbers about the game. It opens with a password (the secret STATS_KEY) and shows only sums: no names, no addresses, nothing about one person. */
export const PAGE = `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Nya Hovås Life, statystyki</title><style>
:root{color-scheme:light dark;--bg:#f4f1ea;--pane:#fff;--ink:#1f1c18;--dim:#655f56;--bar:#1f6fd6;--now:#c43c12;--line:#ddd6c9}@media(prefers-color-scheme:dark){:root{--bg:#15161a;--pane:#212329;--ink:#f3f1ec;--dim:#aaa59b;--bar:#5a9cf0;--now:#ff8a5c;--line:#373a42}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.4 system-ui,sans-serif}main{max-width:900px;margin:auto;padding:26px 18px 50px}h1{font-size:27px;margin:0 0 4px}h2{font-size:19px;margin:0 0 12px}p{margin:0;color:var(--dim)}
form[hidden]{display:none!important}form{margin-top:24px;display:flex;gap:10px;flex-wrap:wrap}input,button{font:inherit;padding:12px 16px;border-radius:10px;border:1px solid var(--line);background:var(--pane);color:inherit}button{background:var(--bar);color:#fff;border:0;font-weight:600}
.n{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:20px 0}.n div,section{background:var(--pane);border:1px solid var(--line);border-radius:14px;padding:16px 18px}.n b{display:block;font-size:38px;line-height:1.1;font-variant-numeric:tabular-nums}.n div:first-child b{color:var(--now)}.n span{color:var(--dim)}section{margin-top:14px}
.c{display:flex;align-items:flex-end;gap:3px;height:170px}.c div{flex:1;min-width:0;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-size:12px;color:var(--dim)}.c i{display:block;width:100%;max-width:26px;background:var(--bar);border-radius:4px 4px 0 0;min-height:1px}.x{display:flex;gap:3px;font-size:12px;color:var(--dim);margin-top:5px}.x span{flex:1;min-width:0;text-align:center;white-space:nowrap;overflow:visible}
</style></head><body><main><h1>Nya Hovås Life</h1><p id="s">Statystyki gry</p><form id="f"><input id="p" type="password" autocomplete="current-password" placeholder="Hasło" aria-label="Hasło"><button>Pokaż</button></form><div id="o" hidden><div class="n" id="n"></div><section><h2>O jakiej godzinie zaczynają grać (ostatnie 14 dni)</h2><div class="c" id="h"></div><div class="x" id="hx"></div></section><section><h2>Wejścia do gry w ostatnich 30 dniach</h2><div class="c" id="d"></div><div class="x" id="dx"></div></section><p style="margin-top:16px">Liczą się osoby, które grają na stronie razem z innymi. Jedno wejście to jedna otwarta karta danego dnia. Bez imion i adresów. Odświeża się samo co 30 sekund.</p></div></main><script>
const $=i=>document.getElementById(i);let pw='',t=0;try{pw=sessionStorage.nhs||''}catch{}
const min=s=>s<60?Math.round(s)+' s':Math.round(s/60)+' min',bars=(a,x,v,l,m)=>{const top=Math.max(1,...v);a.replaceChildren(...v.map((n,i)=>{const d=document.createElement('div'),b=document.createElement('i');d.title=l(i)+': '+n;if(n)d.append(String(n));b.style.height=n/top*86+'%';d.append(b);return d}));x.replaceChildren(...v.map((n,i)=>{const s=document.createElement('span');s.textContent=m(i);return s}))};
async function go(){clearTimeout(t);let r;try{r=await fetch('/stats',{method:'POST',body:JSON.stringify({p:pw})})}catch{$('s').textContent='Brak połączenia';t=setTimeout(go,30000);return}if(!r.ok){$('s').textContent=r.status===403?'Złe hasło':r.status===503?'Hasło nie jest jeszcze ustawione. Uruchom server/deploy.command.':'Za dużo prób. Odczekaj chwilę.';$('f').hidden=false;$('o').hidden=true;return}
const j=await r.json();try{sessionStorage.nhs=pw}catch{}$('f').hidden=true;$('o').hidden=false;$('s').textContent='Stan na '+new Date().toLocaleTimeString('pl');$('n').replaceChildren(...[[j.now,'gra teraz'],[j.today,'wejść dzisiaj'],[j.week,'wejść w 7 dni'],[min(j.avg),'średni czas gry'],[j.most,'rekord dnia']].map(([a,b])=>{const d=document.createElement('div'),q=document.createElement('b'),s=document.createElement('span');q.textContent=a;s.textContent=b;d.append(q,s);return d}));
bars($('h'),$('hx'),j.hours,i=>i+':00',i=>i%3?'':i);bars($('d'),$('dx'),j.days.map(q=>q[1]),i=>j.days[i][0],i=>i%5===4?j.days[i][0].slice(8)+'.'+j.days[i][0].slice(5,7):'');t=setTimeout(go,30000)}
$('f').onsubmit=e=>{e.preventDefault();pw=$('p').value;go()};if(pw)go();
</script></body></html>`;

const parts = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
/* the day (as a number and as text) and the hour in Sweden */
export const clock = (at = Date.now()) => { const q = Object.fromEntries(parts.formatToParts(at).map(p => [p.type, p.value])), text = `${q.year}-${q.month}-${q.day}`; return { text, day: Date.parse(text) / 864e5, hour: +q.hour }; };
export const dayText = d => new Date(d * 864e5).toISOString().slice(0, 10);
export const hash = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');

export async function stats(req, env) {
  const head = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' };
  if (req.method === 'GET') return new Response(PAGE, { headers: { ...head, 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none';style-src 'unsafe-inline';script-src 'unsafe-inline';connect-src 'self';form-action 'none';base-uri 'none'" } });
  if (req.method !== 'POST') return new Response('POST expected', { status: 405, headers: head });
  if (!env.STATS_KEY || env.STATS_KEY.length < 8) return new Response('no password set', { status: 503, headers: head });
  const board = env.BOARD.get(env.BOARD.idFromName('all')); if (await board.guess(req.headers.get('CF-Connecting-IP') || '')) return new Response('slow down', { status: 429, headers: head });
  const t = await req.text(); let p = ''; try { p = JSON.parse(t.slice(0, 400)).p; } catch { }
  const [a, b] = await Promise.all([hash('p' + p), hash('p' + env.STATS_KEY)]); let same = 0; for (let i = 0; i < a.length; i++) same |= a.charCodeAt(i) ^ b.charCodeAt(i);
  if (same || typeof p !== 'string') return new Response('wrong password', { status: 403, headers: head });
  await board.good(req.headers.get('CF-Connecting-IP') || ''); const { rooms, ...sums } = await board.sums();
  const now = (await Promise.all(rooms.map(async id => { try { const n = await env.ROOMS.get(env.ROOMS.idFromString(id)).count(); if (!n) await board.empty(id); return n; } catch { return 0; } }))).reduce((x, y) => x + y, 0);
  return new Response(JSON.stringify({ now, ...sums }), { headers: { ...head, 'Content-Type': 'application/json' } });
}
