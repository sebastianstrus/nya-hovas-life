/* Treasure hunt: seven riddles, the last one leads to a chest. It starts close by and ends far away. Everybody in the same game gets the same seven places, and whoever opens the chest first wins.
   One player starts it; the hunt travels along with each player's own state ([id, seven places, how far I am, seconds it took]), so nobody has to be the server.
   Alone it is a race against one's own best time. */
import * as T from 'three';
import { join } from './street.js';
import { fiskAt } from './fisk.js';
import { DECK } from './cliffs.js';
const { sin, cos, abs, min, max, hypot, floor, PI, random } = Math;

const TX = {
  en: { n: 'Treasure hunt', clue: i => `Clue ${i} of 7`, heat: ['Very cold', 'Cold', 'Warm', 'Hot', 'Very hot!'], started: n => `${n} started a treasure hunt! First to the chest wins`, go: 'Seven clues lead to a chest. Here is the first one!', next: i => i < 7 ? `Clue ${i}! Read it at the top` : 'The last clue! It leads to the chest', far: 'Now it is getting far. Take a car or a helicopter!', arrow: 'A little help: follow the arrow', won: 'Treasure found!', first: 'You were first', time: (a, b) => `Your time: ${a}` + (b ? `. Best: ${b}` : '. A new best time!'), lost: n => `${n} found the treasure!`, lost2: 'Better luck next time. Start a new hunt under Friends', closer: n => `${n} was a blink faster!`, quit: 'You left the treasure hunt', busy: 'Finish your mission first', prize: 'New: Pirate hat', foot: 'Get out and look around', land: 'Land here and look around' },
  sv: { n: 'Skattjakt', clue: i => `Ledtråd ${i} av 7`, heat: ['Iskallt', 'Kallt', 'Varmt', 'Hett', 'Det bränns!'], started: n => `${n} startade en skattjakt! Först till kistan vinner`, go: 'Sju ledtrådar leder till en kista. Här är den första!', next: i => i < 7 ? `Ledtråd ${i}! Läs den högst upp` : 'Sista ledtråden! Den leder till kistan', far: 'Nu blir det långt. Ta bilen eller helikoptern!', arrow: 'Lite hjälp: följ pilen', won: 'Skatten är hittad!', first: 'Du var först', time: (a, b) => `Din tid: ${a}` + (b ? `. Bäst: ${b}` : '. Nytt rekord!'), lost: n => `${n} hittade skatten!`, lost2: 'Bättre lycka nästa gång. Starta en ny jakt under Vänner', closer: n => `${n} var ett ögonblick snabbare!`, quit: 'Du lämnade skattjakten', busy: 'Gör klart ditt uppdrag först', prize: 'Nytt: Pirathatt', foot: 'Kliv ur och se dig omkring', land: 'Landa här och se dig omkring' } };

/* places a child can find: where, and the riddle in both languages */
export const N = 7, NEAR = 12, SIGN = 12, FALLS = 17, PLACES = [
  [-59.6, 239.2, 'Three round blue rings can throw you up to the sky. Look beside them.', 'Tre runda blå ringar kan kasta dig mot himlen. Leta bredvid dem.'],
  [-24.9, 216.4, 'Here the ground shines in all the colours of the rainbow.', 'Här lyser marken i regnbågens alla färger.'],
  [-18.4, 230.6, 'Two goals stand here, and the ball never gets any rest.', 'Här står två mål, och bollen får aldrig vila.'],
  [-66, 239.8, 'A little stream runs past here, between stones and birches.', 'Här rinner en liten bäck förbi, mellan stenar och björkar.'],
  [35.5, 166, 'Shopping trolleys sleep here under a red roof, among all the cars.', 'Här sover kundvagnar under ett rött tak, bland alla bilar.'],
  [...fiskAt(-.8, 3.6), 'Long wooden tables stand outside here, and it smells of the sea.', 'Här står långa träbord utanför, och det luktar hav.'],
  [-33, 29, 'Big colourful shapes are painted on a wall here, beside the school.', 'Här är stora färgglada former målade på en vägg, bredvid skolan.'],
  [-97, 292, 'Seats hang on chains here and fly back and forth.', 'Här hänger säten i kedjor och flyger fram och tillbaka.'],
  [-38.5, 211.5, 'Rusty red beams make stripes of shade here, close to the plaza.', 'Rostiga röda balkar gör randig skugga här, nära torget.'],
  [...fiskAt(15.5, -8.4), 'Look behind the fishmonger’s, where no window looks out.', 'Leta bakom fiskaffären, där inget fönster tittar ut.'],
  [-56, 268, 'Low posts with white collars stand in a row here, along the grassy slope.', 'Här står låga stolpar med vita kragar på rad längs gräsbacken.'],
  [-101.5, 360.6, 'A steel staircase starts here and climbs all the way up to Berguven.', 'Här börjar en ståltrappa som klättrar ända upp till Berguven.'],
  /* a little further away: 12 is always one of the seven */
  [38.6, 93.6, 'Here the name of the whole place stands in big white letters.', 'Här står namnet på hela området med stora vita bokstäver.'],
  [-306.5, 244.5, 'It smells of pizza here, close to the cars that fill up.', 'Här doftar det pizza, nära bilarna som tankar.'],
  [-297, 38, 'Children learn to read here, far out on Klåvavägen.', 'Här lär sig barn att läsa, långt bort på Klåvavägen.'],
  [14, 706.5, 'Two yellow circles, a striped wind sock, and a view of everything.', 'Två gula cirklar, en randig vindstrut och utsikt över allt.', 48.5],
  [-29.5, 434.5, 'The smallest children on the hill of Berguven play here.', 'Här leker de minsta barnen uppe på Berguven.'],
  /* far away: 17 is always one of the seven */
  [DECK.x, DECK.z + 6.2, 'High above the falling water. Only a bird or a pilot gets here.', 'Högt ovanför det fallande vattnet. Hit kommer bara en fågel eller en pilot.', DECK.y, 1],
  [-2066, 47, 'A small boat broke on this lonely rock, west of the marina.', 'En liten båt gick sönder på den här ensamma klippan, väster om marinan.', 0, 1],
  [-2352, -459, 'A red and white tower stands alone in the sea and blinks at night.', 'Ett rött och vitt torn står ensamt i havet och blinkar på natten.', 0, 1],
  [-2764, -803, 'Grass on top of the great stone gate, with the sea on three sides.', 'Gräs ovanpå den stora stenporten, med hav på tre sidor.', 0, 1],
  [-1872, 364, 'Red sheds and a yellow crane that lifts boats out of the sea.', 'Röda bodar och en gul kran som lyfter båtar ur havet.', 0, 1],
  [-1933.5, 470, 'A fast ski for the water waits on this beach.', 'En snabb skoter för vattnet väntar på den här stranden.', 0, 1] ];

export function createHunt(env) {
  const { S, std, touch, W, height, lang, say, chime, burst, award, did, busy, banner } = env, P = W.P, me = W.me, t_ = () => TX[lang()], X = { cur: null, PLACES }, dead = new Set(); let T0 = 0, best = 0; try { best = +localStorage.nhHunt || 0; } catch { }
  const clock = s => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`, elapsed = q => max(0, (Date.now() - q.t0) / 1000);

  /* a green bottle with a letter in it */
  const glass = std({ color: 0x3f9a62, transparent: true, opacity: .55, roughness: .08, side: T.DoubleSide, depthWrite: false }), bottle = new T.Group(), glow = new T.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: .85 }), lathe = new T.Mesh(new T.LatheGeometry([[.001, 0], [.1, 0], [.115, .03], [.115, .27], [.09, .34], [.04, .4], [.036, .52], [.045, .53], [.045, .55]].map(p => new T.Vector2(...p)), 22), glass);
  const paper = new T.Mesh(join([[new T.CylinderGeometry(.045, .045, .26, 14).rotateZ(.12).translate(0, .17, 0), 0xf3e6c4], [new T.CylinderGeometry(.048, .048, .035, 14).rotateZ(.12).translate(0, .17, 0), 0xc22f27], [new T.CylinderGeometry(.034, .032, .09, 12).translate(0, .56, 0), 0xb98a56]]), std({ vertexColors: true, roughness: .8, emissive: 0x4a3a18 })), halo = new T.Mesh(new T.TorusGeometry(.42, .022, 6, 36).rotateX(PI / 2), glow); lathe.renderOrder = 3; bottle.add(lathe, paper); bottle.rotation.order = 'YXZ'; paper.castShadow = true;
  /* the chest: dark planks, gold bands, a lid that swings open over a heap of coins, and a red cross in front of it */
  const W1 = 0x7a4a24, W2 = 0x68401f, GO = 0xe2ac2c, wood = std({ vertexColors: true, roughness: .75, side: T.DoubleSide }), gold = std({ color: 0xffc93a, metalness: .55, roughness: .28, emissive: 0xc07a08, emissiveIntensity: .7 }), chest = new T.Group(), lid = new T.Group(), Bx = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z), base = [], top = [];
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) base.push([Bx(.92, .125, .035, 0, .08 + i * .13, s * .27), i % 2 ? W1 : W2], [Bx(.035, .125, .54, s * .45, .08 + i * .13, 0), i % 2 ? W2 : W1]); base.push([Bx(.9, .03, .54, 0, .03, 0), W2]); for (const x of [-.36, 0, .36]) for (const s of [-1, 1]) base.push([Bx(.06, .4, .012, x, .21, s * .293), GO]); for (const y of [.03, .4]) for (const s of [-1, 1]) base.push([Bx(.96, .035, .014, 0, y, s * .293), GO], [Bx(.014, .035, .6, s * .473, y, 0), GO]); base.push([Bx(.13, .15, .03, 0, .34, .305), GO], [Bx(.025, .06, .034, 0, .33, .307), 0x1a1208]); for (const s of [-1, 1]) base.push([new T.TorusGeometry(.07, .013, 8, 18, PI).rotateZ(PI).rotateY(PI / 2).translate(s * .49, .27, 0), GO]);
  for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * PI; top.push([new T.BoxGeometry(.92, .135, .035).rotateX(PI / 2 - a + PI / 2).translate(0, sin(a) * .2, .28 - cos(a) * .28), i % 2 ? W1 : W2]); } for (const x of [-.36, 0, .36]) top.push([new T.CylinderGeometry(.302, .302, .06, 20, 1, true, 0, PI).scale(1, 1, 1).rotateZ(PI / 2).scale(1, .75, 1).translate(x, 0, .28), GO]); for (const s of [-1, 1]) top.push([new T.CircleGeometry(.285, 16, 0, PI).scale(1, .72, 1).rotateY(PI / 2).translate(s * .45, 0, .28), W2]);
  const box = new T.Mesh(join(base), wood), lm = new T.Mesh(join(top), wood); lid.position.set(0, .42, -.28); lid.add(lm); const L = [new T.SphereGeometry(.4, 20, 10, 0, 7, 0, PI / 2).scale(1.02, .38, .6).translate(0, .3, 0)], coin = new T.CylinderGeometry(.045, .045, .012, 14); const merge = join([[L[0], 0xffffff], ...Array.from({ length: touch ? 26 : 60 }, (_, i) => { const a = i * 2.4, r = Math.sqrt((i + .5) / 60) * .4, x = cos(a) * r, z = sin(a) * r * .56; return [coin.clone().rotateX(sin(i * 3) * .7).rotateZ(cos(i * 5) * .7).translate(x, .3 + .15 * Math.sqrt(max(0, 1 - (r / .42) ** 2)) + .012, z), 0xffffff]; })]), heap = new T.Mesh(merge, gold), gems = new T.Mesh(join([[new T.IcosahedronGeometry(.055, 0).translate(.17, .47, .06), 0xd8283a], [new T.IcosahedronGeometry(.05, 0).translate(-.15, .465, .08), 0x2a78d8], [new T.IcosahedronGeometry(.045, 0).translate(.02, .49, -.02), 0x2fae5a]]), std({ vertexColors: true, roughness: .1, metalness: .2 }));
  chest.add(box, lid, heap, gems); for (const m of [box, lm]) m.castShadow = m.receiveShadow = true;
  const cross = new T.Mesh(join([.785, -.785].map(a => [new T.BoxGeometry(1.15, .02, .17).rotateY(a), 0xd8282a])), std({ vertexColors: true, roughness: .9 })); cross.position.set(0, .02, .95); chest.add(cross); for (const o of [bottle, halo, chest]) { o.visible = o.frustumCulled = false; S.add(o); }

  /* ---- a hunt ---- */
  const at = q => PLACES[q.r[min(N - 1, q.s)]], ok = r => r.length === N && new Set(r).size === N && r.every(i => Number.isInteger(i) && i >= 0 && i < PLACES.length), leg = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
  /* three close by, the big white name, one more in the neighbourhood, and two far away: one of them above the waterfall */
  const some = (L, n) => [...L].sort(() => random() - .5).slice(0, n), upTo = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
  const pick = () => { const p = env.where(); let r = [], n = 0; do r = some(upTo(0, NEAR), 3); while (n++ < 300 && !(leg(PLACES[r[0]], [p.x, p.z]) > 25 && [1, 2].every(i => leg(PLACES[r[i]], PLACES[r[i - 1]]) > 45 && leg(PLACES[r[i]], PLACES[r[i - 1]]) < 190))); return [...r, ...some([SIGN, some(upTo(SIGN + 1, FALLS), 1)[0]], 2), /* there are two helicopters: when more than two hunt, the other far place has a road */ ...some([FALLS, P.pals.size > 1 ? 21 : some(upTo(FALLS + 1, PLACES.length), 1)[0]], 2)]; };
  const place = X.place = () => { const q = X.cur; bottle.visible = halo.visible = chest.visible = false; if (!q) return; const [x, z, , , y, far] = at(q); q.x = x; q.z = z; q.y = y || height(x, z); q.far = far; q.wild = far && !y; q.t = 0; q.help = 0; if (q.s < N - 1) { bottle.position.set(x, q.y + .75, z); halo.position.set(x, q.y + .06, z); } else { chest.position.set(x, q.y, z); chest.rotation.y = 0; lid.rotation.x = 0; } };
  const begin = (id, r, t0) => { X.cur = { id, r, t0, s: 0, open: 0, took: 0 }; place(); };
  X.start = r => { if (busy()) { say(t_().busy); return; } begin(Date.now(), r && ok(r) ? r : pick(), Date.now()); say(t_().go); chime([0, 4, 7, 12], .15); P.soon?.(); };
  X.quit = told => { if (!X.cur) return; dead.add(X.cur.id); X.cur = null; place(); if (told) say(t_().quit); P.soon?.(); };
  Object.defineProperty(X, 'on', { get: () => !!X.cur && X.cur.s < N });
  /* what the others are told: s 7 means that I have opened the chest */
  X.told = () => { const q = X.cur; return q ? [q.id, ...q.r, q.s, q.took] : null; };
  X.hear = (p, h) => {
    p.hs = null; if (!Array.isArray(h) || h.length !== N + 3 || !h.every(Number.isFinite)) return; const id = h[0], r = h.slice(1, N + 1), s = h[N + 1], took = h[N + 2], q = X.cur; if (!ok(r) || s < 0 || s > N || dead.has(id)) return;
    if (q?.id === id) { p.hs = floor(s); if (s >= N) { if (q.s < N) { dead.add(id); X.cur = null; place(); banner(t_().lost(p.n), t_().lost2); chime([12, 7, 4, 0], .14); } else if (took > 0 && took < q.took && !q.beaten) { q.beaten = 1; say(t_().closer(p.n)); } } return; }
    if (s >= N || q && (q.s >= N || q.id < id)) return; const fresh = Date.now(); if (q) dead.add(q.id); begin(id, r, fresh); say(t_().started(p.n)); chime([0, 7, 12], .14); };
  const open = () => { const q = X.cur, s = q.took = Math.round(elapsed(q) * 10) / 10, t = t_(), rec = !best || s < best, multi = P.pals.size > 0; q.s = N; q.open = .001; q.left = 25; me.reach = 1.2; if (rec) { best = s; try { localStorage.nhHunt = s; } catch { } } const isNew = award('hunt'); did('hunt'); P.soon?.(); banner(t.won, [multi ? t.first : t.time(clock(s), rec ? '' : clock(best)), isNew ? t.prize : ''].filter(Boolean).join('. ')); chime([0, 4, 7, 12, 16, 19, 24], .2); for (let i = 0; i < 4; i++) setTimeout(() => burst(q.x, q.y + .7 + i * .25, q.z, 22, 1), 250 + i * 380); setTimeout(() => { if (W.on && !me.mv && me.v < .5) P.move?.('cheer'); }, 900); };
  /* comes before everything else here: friends stand in the same spot, and a high five can wait */
  X.cands = cand => { const q = X.cur; if (!q || q.s >= N || !W.on || abs(q.y - me.y) > 2.6) return; const d = hypot(q.x - me.x, q.z - me.z); if (q.s < N - 1) cand(d + .01, 2.2, -1, 'clue', () => { me.reach = 1; q.s++; burst(q.x, q.y + .9, q.z, 12); chime([4, 9, 16], .15); say(q.s === N - 2 ? t_().far : t_().next(q.s + 1)); place(); P.soon?.(); }); else cand(d + .01, 2.5, -1, 'chest', open); };
  /* the line at the top (drawn by missions.js) */
  X.goal = p => { const q = X.cur; if (!q || q.s >= N) return null; const t = t_(), d = hypot(q.x - p.x, q.z - p.z), k = d > 120 ? 0 : d > 60 ? 1 : d > 26 ? 2 : d > 10 ? 3 : 4; return { x: q.x, z: q.z, y: q.y, r: 0, quiet: !q.help, hunt: 1, title: `${t.n}. ${t.clue(q.s + 1)}`, w: !W.on && d < (env.flying() ? 40 : 12) ? env.flying() ? t.land : t.foot : at(q)[lang() === 'sv' ? 3 : 2], s: [t.heat[k], ...[...P.pals.values()].filter(o => o.hs != null && o.hs < N).slice(0, 2).map(o => `${o.n} ${o.hs + 1}/${N}`)].join(' · ') }; };
  X.step = (dt, p, hold) => { T0 += dt; const q = X.cur; if (!q) return; const near = hypot(q.x - p.x, q.z - p.z) < (q.far ? 420 : 170), vis = near && !W.room; if (q.s < N && !hold) { q.t += dt; if (!q.help && q.t > (q.far ? 45 : 75)) { q.help = 1; say(t_().arrow); } }
    /* out there the ground is only known once it is seen */ if (q.wild && W.on && hypot(q.x - me.x, q.z - me.z) < 18) { const y = W.wild?.on ? W.wild.h(q.x, q.z) : height(q.x, q.z, me.y + 1.5); if (y != null && abs(y - me.y) < 8) q.y = y; }
    bottle.visible = halo.visible = vis && q.s < N - 1; if (bottle.visible) { bottle.position.y = q.y + .72 + .09 * sin(T0 * 2.4); bottle.rotation.set(.22, T0 * 1.4, 0); halo.position.y = q.y + .08; halo.scale.setScalar((q.far && !W.on ? 3 : 1) + .18 * sin(T0 * 4)); }
    chest.visible = vis && q.s >= N - 1; if (chest.visible) { chest.position.y = q.y; if (q.s === N - 1 && hypot(q.x - p.x, q.z - p.z) > 6) { const a = Math.atan2(p.x - q.x, p.z - q.z); chest.rotation.y = a; } if (q.open) { q.open = min(1, q.open + dt / .9); const e = 1 - (1 - q.open) ** 3; lid.rotation.x = -1.95 * e; } heap.visible = gems.visible = q.open > 0; }
    if (q.s >= N && (q.left -= dt) < 0) { dead.add(q.id); X.cur = null; place(); } };
  return X;
}
