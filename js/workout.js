/* The workout: a mission inside the gym. Three sets of ten on the bench press with Sebastian as spotter, one minute on the treadmill
   at a pace that keeps changing, and six flips of a tractor tyre along the green lane.
   While an exercise runs `me.fix` holds the player: walk.js then leaves the position alone and hands over the stick and the jump key. */
import * as T from 'three';
import { join } from './street.js';
import { toW, toL, DOOR, FY, SEB, TH } from './gym.js';
import { cadence } from './folk.js';
import { dry } from './weather.js';
const { sin, cos, abs, min, max, hypot, atan2, round, ceil, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => atan2(sin(a), cos(a));
const el = (c, t = 'div') => { const e = document.createElement(t); if (c) e.className = c; return e; };

export const WT = {
  en: { n: 'Workout', how: 'Sebastian in the gym on Hovås Allé has a programme with three exercises.', prize: 'Sweatband',
    say: ['Hej, I am Sebastian. I made this game, and this is where I train.', 'Good that you came! Today we do three things.', 'First the bench press, three sets of ten, and I stand behind you. Then one minute on the treadmill. And last: the big tyre!'],
    door: 'Go into the gym', seb: 'Talk to Sebastian', bench: 'Lie down on the bench', tread: 'Step onto a treadmill', tyre: 'Go to the tyre on the green lane', busy: ['You are doing great. Follow the yellow ring to the next exercise!'],
    set: (n, kg) => `Set ${n} of 3. ${kg} kg`, press: 'Push when the bar is in the green', rest: 'Rest a little', early: 'All the way down first!', late: 'I have got it. Once more!', go: ['Come on!', 'Good!', 'Nice and steady!', 'You can do it!', 'Strong!'], two: 'Two more!', last: 'The last one!', done: ['Great set! A little more weight now.', 'Super! One set left.', 'Thirty! That was strong!'],
    run: touch => touch ? 'Push the stick forward to run faster, let go to slow down' : 'Hold W to run faster, let go to slow down', runS: 'Stay in the green', slow: 'Faster!', fast: 'A little slower!', left: s => `${s} s left`, runOk: 'One minute! Now the tyre',
    flip: 'Tap fast to lift the tyre!', flips: (a, b) => `${a} of ${b} flips`, all: '30 presses, one minute and six flips' },
  sv: { n: 'Träningspass', how: 'Sebastian på gymmet på Hovås Allé har ett program med tre övningar.', prize: 'Svettband',
    say: ['Hej, jag heter Sebastian. Jag har gjort det här spelet, och det är här jag tränar.', 'Bra att du kom! I dag gör vi tre saker.', 'Först bänkpress, tre set med tio, och jag står bakom dig. Sedan en minut på löpbandet. Och sist: det stora däcket!'],
    door: 'Gå in på gymmet', seb: 'Prata med Sebastian', bench: 'Lägg dig på bänken', tread: 'Ställ dig på ett löpband', tyre: 'Gå till däcket på gröna banan', busy: ['Det går jättebra. Följ den gula ringen till nästa övning!'],
    set: (n, kg) => `Set ${n} av 3. ${kg} kg`, press: 'Tryck när stången är i det gröna', rest: 'Vila lite', early: 'Hela vägen ner först!', late: 'Jag tar den. En gång till!', go: ['Kom igen!', 'Bra!', 'Lugnt och fint!', 'Du klarar det!', 'Starkt!'], two: 'Två till!', last: 'Den sista!', done: ['Bra set! Nu lite tyngre.', 'Super! Ett set kvar.', 'Trettio! Det var starkt!'],
    run: touch => touch ? 'För spaken framåt för att springa fortare, släpp för att sakta ner' : 'Håll W för att springa fortare, släpp för att sakta ner', runS: 'Håll dig i det gröna', slow: 'Fortare!', fast: 'Lite långsammare!', left: s => `${s} s kvar`, runOk: 'En minut! Nu däcket',
    flip: 'Tryck snabbt för att lyfta däcket!', flips: (a, b) => `${a} av ${b} vändningar`, all: '30 lyft, en minut och sex vändningar' } };

const REPS = 10, KG = [40, 50, 60], NF = 6, SECS = 60, BENCH = { x: -1.8, z: 2.83 }, SPOT = { x: -1.8, z: .98 }, BELT = { x: 7.4, z: 21.32 }, R = .965, H = .64, T0X = 6.6, TZ = 16.5, ADV = 2 * R + H;
/* how fast the belt wants you, one number for every ten seconds */
const PLAN = [.3, .48, .4, .66, .52, .84], WIN = .13;

export function createWorkout({ S, std: std0, touch, W, F, gym, lang, say, tone, chime, burst, bubble, height, win, mission }) {
  const std = o => dry(std0(o));
  const me = W.me, P = W.P, t_ = () => WT[lang()], X = { NF, SECS, REPS }, seb = gym.seb; let q = null, T1 = 0, linger = 0;
  const thud = (f, v, l) => tone((x, t, a) => { const o = x.createOscillator(), g = x.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .45, t + l); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + l); o.connect(g); g.connect(a.m); o.start(t); o.stop(t + l + .02); }), clank = v => { tone((x, t, a) => { for (const f of [1240, 2310, 3370]) { const o = x.createOscillator(), g = x.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v / (f / 900), t); g.gain.exponentialRampToValueAtTime(.0008, t + .22); o.connect(g); g.connect(a.m); o.start(t); o.stop(t + .24); } }); };

  /* ---- things: the bar with its plates, the tyre, a ring on the floor ---- */
  const mat = std({ vertexColors: true, roughness: .5, metalness: .25 }), rub = std({ vertexColors: true, roughness: .92 }), add = m => { m.layers.set(1); m.castShadow = true; m.receiveShadow = true; m.visible = false; m.frustumCulled = false; S.add(m); return m; }, cx = (r, l, x, c, n = 28) => [new T.CylinderGeometry(r, r, l, n).rotateZ(PI / 2).translate(x, 0, 0), c];
  const bar = add(new T.Mesh(join([cx(.014, 1.34, 0, 0xc4c8cc, 12), ...[-1, 1].flatMap(s => [cx(.025, .42, s * .87, 0xc4c8cc, 14), cx(.036, .02, s * .67, 0x8f9499, 14), cx(.225, .045, s * .71, 0x17181b), cx(.12, .05, s * .71, 0x33363b)])]), mat));
  const more = [.765, .815].map((x, i) => { const m = new T.Mesh(join([-1, 1].flatMap(s => [cx(i ? .16 : .2, .04, s * x, i ? 0xa81c22 : 0x2f6fa8), cx(.07, .045, s * x, 0xd8dadc)])), mat); m.layers.set(1); m.castShadow = true; m.visible = false; m.frustumCulled = false; bar.add(m); return m; });
  const lug = []; for (let i = 0; i < 26; i++) { const a = i / 26 * 2 * PI; for (const s of [-1, 1]) lug.push([new T.BoxGeometry(.055, .25, .1).rotateX(s * .5).translate(R - .012, s * .15, 0).rotateY(a + (s > 0 ? .12 : 0)), 0x232427]); }
  const tyre = add(new T.Mesh(join([[new T.LatheGeometry([[.5, .1], [.62, .03], [.8, 0], [.9, .035], [.945, .12], [.95, .32], [.945, .52], [.9, .605], [.8, .64], [.62, .61], [.5, .54], [.47, .5], [.47, .14], [.5, .1]].map(p => new T.Vector2(p[0], p[1] - .32)), 56), 0x2d2e31], ...lug, ...[-1, 1].map(s => [new T.TorusGeometry(.7, .014, 6, 56).rotateX(PI / 2).translate(0, s * .318, 0), 0xe8b820])]), rub)); rub.side = T.DoubleSide;
  const ring = add(new T.Mesh(new T.RingGeometry(.42, .54, 40).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: .9, side: T.DoubleSide, depthWrite: false }))); ring.castShadow = false; const dart = add(new T.Mesh(new T.ConeGeometry(.16, .34, 4).rotateX(PI), new T.MeshBasicMaterial({ color: 0xffd21f }))); dart.castShadow = false;

  /* ---- the gauge under the picture ---- */
  const css = el('', 'style'); css.textContent = `#wog{position:fixed;left:50%;bottom:166px;width:min(320px,calc(100vw - 32px));transform:translateX(-50%);padding:8px 12px 11px;border-radius:14px;background:var(--pane);text-align:center;font-weight:700;pointer-events:none;z-index:2}#wog[hidden]{display:none}#wog b{display:block;font:italic 800 34px/1 "Barlow Condensed","Arial Narrow",sans-serif;color:var(--y);font-variant-numeric:tabular-nums}#wog span{display:block;font-size:17px;line-height:1.15;margin:2px 0 8px}#wog div{position:relative;height:18px;border-radius:9px;background:rgba(255,255,255,.2);overflow:hidden}#wog i,#wog u{position:absolute;top:0;bottom:0}#wog i{background:#43b862}#wog u{width:6px;margin-left:-3px;background:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.45)}#wog.full u{left:0!important;margin:0;width:var(--f);background:var(--y);box-shadow:none}#wog.full i{display:none}body.wo #pbtn,body.wo #wr,body.wo #wkeys,body.wo:not(.wor):not(.falling) #stick{display:none!important}#wog{bottom:104px}body.wo #act{bottom:calc(20px + var(--sb));min-height:68px;min-width:190px;font-size:26px}.t body.wo #act,body.wo.t #act{bottom:calc(26px + var(--sb));min-height:84px;min-width:240px}body.t #wog{bottom:calc(126px + var(--sb))}body.t.wor #wog{bottom:calc(196px + var(--sb))}@media(max-height:480px){#wog{bottom:84px;padding:4px 12px 7px}#wog b{display:inline;font-size:24px;margin-right:8px}#wog span{display:inline;font-size:15px}#wog div{margin-top:5px;height:13px}body.wo #act,body.wo.t #act{bottom:12px;min-height:60px}body.t #wog,body.t.wor #wog{bottom:84px}}`; document.head.append(css);
  const wog = el(), wb = el('', 'b'), ws = el('', 'span'), wd = el(), wi = el('', 'i'), wu = el('', 'u'); wog.id = 'wog'; wog.hidden = true; wd.append(wi, wu); wog.append(wb, ws, wd); document.body.append(wog);
  const gauge = (b, s, v, z0 = 0, z1 = 0) => { wog.hidden = false; if (wb.textContent !== b) wb.textContent = b; if (ws.textContent !== s) ws.textContent = s; wog.classList.toggle('full', !z1); wd.style.visibility = v == null ? 'hidden' : ''; if (v == null) return; const p = clamp(v, 0, 1) * 100; wu.style.left = p.toFixed(1) + '%'; wd.style.setProperty('--f', p.toFixed(1) + '%'); wi.style.left = z0 * 100 + '%'; wi.style.width = (z1 - z0) * 100 + '%'; };

  /* ---- being held by an exercise ---- */
  const put = (x, z, y = 0) => { const w = toW(x, z); me.x = w[0]; me.z = w[1]; me.y = FY + y; me.air = me.vy = me.kx = me.kz = 0; }, pose = k => { if ((me.mv?.k || '') !== (k || '')) P.pose(k || null); }, look = (a, p) => { W.yaw = a; W.pitch = p; W.snap(); };
  const hold = (id, tap) => { gym.eyes = false; me.ride = false; me.fix = { id, tap, gym: true, ky: 0, v: 0 }; }, free = () => { if (!me.fix || /* held by something else: the bow, a boat, a parachute */ !me.fix.gym) return; me.fix = null; wog.hidden = true; pose(null); me.v = 0; };
  const at = (x, z) => { const w = toW(x, z); return hypot(w[0] - me.x, w[1] - me.z); };

  /* ---- Sebastian walks to the bench and back ---- */
  const PATH = [[SEB.x, SEB.z], [-3.15, 1.0], [SPOT.x, SPOT.z]]; let leg = 0; const stroll = (to, dt) => { const goal = to ? 2 : 0; if (leg === goal && !to) { seb.job = 0; seb.mv = null; seb.carry = 0; seb.v = 0; return true; } seb.job = 1; const [x, z] = toW(...PATH[leg]), dx = x - seb.x, dz = z - seb.z, d = hypot(dx, dz); if (d > .06) { seb.v += (min(1.5, d * 3) - seb.v) * min(1, dt * 7); seb.h += wrap(atan2(dx, dz) - seb.h) * min(1, dt * 9); const s = min(d, seb.v * dt); seb.x += dx / d * s; seb.z += dz / d * s; seb.ph += seb.v * dt * cadence(seb.v); seb.look = 0; return false; } if (leg !== goal) { leg += goal > leg ? 1 : -1; return false; } seb.v = 0; seb.h += wrap(TH - seb.h) * min(1, dt * 7); return true; };
  /* he goes home step by step also when nobody needs him any more */
  const calm = dt => { if (seb.mv && (seb.mv.t += dt) > 2.9) seb.mv = null; if (q?.s === 0 && gym.on) return stroll(1, dt); if (seb.job) { seb.carry = 0; if (leg === 2 && hypot(seb.x - toW(...PATH[2])[0], seb.z - toW(...PATH[2])[1]) < .1) leg = 1; if (leg === 1 && hypot(seb.x - toW(...PATH[1])[0], seb.z - toW(...PATH[1])[1]) < .1) leg = 0; const [x, z] = toW(...PATH[leg]); if (leg === 0 && hypot(seb.x - x, seb.z - z) < .1) { seb.job = 0; seb.v = 0; } else stroll2(x, z, dt); } }, stroll2 = (x, z, dt) => { const dx = x - seb.x, dz = z - seb.z, d = hypot(dx, dz) || 1; seb.v += (1.3 - seb.v) * min(1, dt * 7); seb.h += wrap(atan2(dx, dz) - seb.h) * min(1, dt * 9); const s = min(d, seb.v * dt); seb.x += dx / d * s; seb.z += dz / d * s; seb.ph += seb.v * dt * cadence(seb.v); seb.look = 0; };

  /* ---- one: the bench press ---- */
  const lie = () => { put(BENCH.x, BENCH.z); me.h = TH; hold('bench', pressBar); pose('bench'); look(TH + PI + .62, .3); Object.assign(q, { f: 'rest', ft: 0, wait: 2.2, r: 1 }); clank(.1); };
  const cyc = () => [1.35, 1.22, 1.1][q.set], Z0 = .6, Z1 = .95;
  const pressBar = () => { if (q.f !== 'down') return; const u = q.ft / cyc(); if (u < Z0) { q.f = 'up'; q.ft = 0; q.r0 = q.r; q.ok = 0; bubble(t_().early, seb, 2.05, 1.5); return; } q.f = 'up'; q.ft = 0; q.r0 = q.r; q.ok = 1; thud(150, .12, .1); };
  const bench = dt => { const t = t_(), fix = me.fix; q.ft += dt; if (q.f === 'rest') { q.r = 1; if (q.ft > q.wait) { q.f = 'down'; q.ft = 0; } }
    else if (q.f === 'down') { const u = q.ft / cyc(); q.r = 1 - min(1, u / .72) ** 1.4; if (u >= 1) { q.f = 'up'; q.ft = 0; q.r0 = q.r; q.ok = 0; q.slow = 1; bubble(t.late, seb, 2.05, 1.6); } }
    else if (q.f === 'up') { const u = min(1, q.ft / (q.slow ? .95 : .5)); q.r = q.r0 + (1 - q.r0) * u * u * (3 - 2 * u); if (u >= 1) { q.slow = 0; if (q.ok) { q.n++; chime([q.n + 2], .06); const n = q.n; if (n === REPS) { const k = q.set; clank(.14); seb.mv = { k: 'clap', t: 0 }; bubble(t.done[k], seb, 2.05, 3.4); if (k === 2) { chime([0, 4, 7, 12], .14); burst(me.x, me.y + 1.2, me.z, 16, 1); q.s = 1; seb.carry = 0; free(); put(-.95, 2.95); return; } q.set++; q.n = 0; q.f = 'rest'; q.wait = 4.2; q.ft = 0; return; } bubble(n === 8 ? t.two : n === 9 ? t.last : n % 3 === 1 ? t.go[(n + q.set * 2) % 5] : String(n), seb, 2.05, 1); } q.f = 'down'; q.ft = 0; } }
    fix.v = 0; put(BENCH.x, BENCH.z); me.h = TH; me.crouch = .9; /* the camera looks lower */ pose('bench'); me.mv.r = q.r; if (me.mv.t < .2) me.mv.t = .2; seb.carry = seb.mv ? 0 : 1; const lift = q.f === 'down'; gauge(`${q.n} / ${REPS}`, q.f === 'rest' ? t.set(q.set + 1, KG[q.set]) + '. ' + t.rest : t.press, lift ? q.ft / cyc() : q.f === 'up' ? 0 : 0, Z0, Z1); };

  /* ---- two: one minute on the treadmill ---- */
  const step = () => { put(BELT.x, BELT.z, .235); me.h = TH; hold('tread', () => { }); pose(null); look(TH + .2, .46); Object.assign(q, { sec: 0, p: .12, out: 0, back: 0, tip: 0 }); say(t_().run(touch)); };
  const tread = dt => { const t = t_(), fix = me.fix; const want = PLAN[min(5, Math.floor(q.sec / 10))]; q.goal = q.goal == null ? want : q.goal + clamp(want - q.goal, -dt * .12, dt * .12); q.p = clamp(q.p + (fix.ky > .25 ? .34 * min(1, fix.ky) : -.27) * dt, 0, 1); const d = q.p - q.goal, inn = abs(d) < WIN; if (inn) { q.sec += dt; q.out = max(0, q.out - dt * 2); } else { q.out += dt; if (q.out > 1.4 && (q.tip -= dt) < 0) { q.tip = 2.4; say(d < 0 ? t.slow : t.fast); } }
    q.back += ((inn ? 0 : clamp(-d * 1.6, -.28, .62)) - q.back) * min(1, dt * 1.8); fix.v = .9 + q.p * 4.6; put(BELT.x, BELT.z - q.back, .235); me.h = TH; if (me.mv) pose(null); const s = max(0, ceil(SECS - q.sec)); gauge(`${s} s`, `${(3 + q.p * 14).toFixed(1).replace('.', lang() === 'sv' ? ',' : '.')} km/h. ${inn ? t.runS : d < 0 ? t.slow : t.fast}`, q.p, q.goal - WIN, q.goal + WIN);
    if (q.sec >= SECS) { q.s = 2; chime([0, 4, 7, 12], .14); burst(me.x, me.y + 1.2, me.z, 16, 1); free(); put(BELT.x, BELT.z - 1.75); say(t.runOk); } };

  /* ---- three: the tyre. It turns over its lower edge, stands on its tread, and falls over the other edge ---- */
  const grab = () => { hold('tyre', heave); Object.assign(q, { e: 0, tf: 'lift', tt: 0 }); me.h = TH - PI / 2; look(TH - PI / 2 + .5, .2); };
  const heave = () => { if (q.tf !== 'lift') return; q.e = min(1.02, q.e + .235); q.kick = 1; thud(90, .1, .12); };
  /* a = angle in radians from 0 to pi; along the lane (towards -x) from the edge it turns on */
  const tyreAt = a => a <= PI / 2 ? [-R * cos(a) + H / 2 * sin(a), R * sin(a) + H / 2 * cos(a)] : [H - H / 2 * cos(a - PI / 2) + R * sin(a - PI / 2), R * cos(a - PI / 2) + H / 2 * sin(a - PI / 2)];
  const show = a => { const [s, y] = tyreAt(a), edge = T0X - R - q.fl * ADV, w = toW(edge - s, TZ); tyre.position.set(w[0], FY + y, w[1]); tyre.rotation.set(0, TH, a, 'YXZ'); return edge; };
  const flip = dt => { const t = t_(), fix = me.fix; q.tt += dt; let a = 0, off = 0; if (q.tf === 'lift') { q.e = max(0, q.e - dt * (q.e > .75 ? .1 : .2)); q.ea = (q.ea || 0) + (q.e - (q.ea || 0)) * min(1, dt * 11); if (q.e >= 1 && q.ea > .95) { q.tf = 'fall'; q.tt = 0; } a = q.ea * PI / 2; }
    else if (q.tf === 'fall') { const u = min(1, q.tt / .62); a = PI / 2 + PI / 2 * u * u; if (u >= 1) { thud(62, .7, .4); clank(.03); const c = toW(T0X - R - q.fl * ADV - H - R, TZ); burst(c[0], FY + .5, c[1], 8, 1); q.tf = 'walk'; q.tt = 0; q.fl++; q.e = q.ea = 0; chime([q.fl * 2, q.fl * 2 + 7], .1); if (q.fl >= NF) { show(0); free(); q.s = 3; win(t.all); return; } } }
    else { const u = min(1, q.tt / .5); off = (1 - u) * (ADV - 2 * R - .25); if (u >= 1) { q.tf = 'lift'; q.tt = 0; } }
    const edge = show(a); /* where the hands are: under the near edge first, then flat against the tyre */ let hh = .12, back = 2 * R; if (q.tf === 'lift') { const l = min(2 * R, 1.12 / max(.01, sin(a))); hh = max(.12, l * sin(a)); back = l * cos(a); } else if (q.tf === 'fall') { hh = 1.12; back = -min(.25, q.tt * .7); }
    const x = edge + back + .47 * me.L.size + off; put(x, TZ); me.h = TH - PI / 2; fix.v = q.tf === 'walk' ? 2 : 0; if (q.tf === 'walk') pose(null); else { pose('lift'); me.mv.hh = hh / me.L.size; if (me.mv.t < .2 && q.fl === 0) me.mv.t = .2; }
    gauge(`${q.fl} / ${NF}`, t.flip, q.tf === 'lift' ? q.e : q.tf === 'fall' ? 1 : 0); };

  /* ---- for missions.js ---- */
  X.start = o => { q = o; Object.assign(q, { s: 0, set: 0, n: 0, r: 1, fl: 0, f: 'rest', ft: 0 }); leg = 1; };
  X.end = () => { free(); q = null; };
  const place = () => q.s === 0 ? [-.95, 2.95, 1.7] : q.s === 1 ? [BELT.x, BELT.z - 1.45, 1.5] : [T0X + R + .62, TZ, 1.6];
  X.goal = track => { const t = t_(); if (!gym.on) return { x: DOOR[0], z: DOOR[1], y: height(DOOR[0], DOOR[1]), r: 1.2, w: t.door }; if (track) return { x: seb.x, z: seb.z, y: FY, r: 0, w: t.seb }; const p = place(), [x, z] = toW(p[0], p[1]), f = me.fix; return { x, z, y: FY, r: 0, quiet: !!f, w: q.s === 0 ? f ? t.set(q.set + 1, KG[q.set]) : t.bench : q.s === 1 ? f ? t.left(max(0, ceil(SECS - q.sec))) : t.tread : f ? t.flips(q.fl, NF) : t.tyre, s: `${q.s + 1} / 3` }; };
  X.cands = cand => { if (!q || !gym.on) return; if (me.fix) { if (me.fix.id !== 'tread') cand(.01, 1, 1, q.s ? 'heave' : 'press', me.fix.tap); return; } const p = place(); if (q.s === 0 && !(leg === 2 && seb.v < .2)) return; cand(at(p[0], p[1]) * .5, p[2] * .5, .1, ['lie', 'belt', 'grab'][q.s], [lie, step, grab][q.s]); };
  X.busyTalk = () => t_().busy;
  /* the hands may be anywhere, so the bar follows them */
  const A = new T.Matrix4(), B = new T.Matrix4(), va = new T.Vector3(), vb = new T.Vector3();
  X.step = dt => { T1 += dt; calm(dt); if (me.fix && (!q || !gym.on || !W.on)) free(); if (q && me.fix && !P.busy()) (q.s === 0 ? bench : q.s === 1 ? tread : flip)(dt);
    const f = me.fix, in_ = gym.on, bc = document.body.classList; if (bc.contains('wo') !== !!f) bc.toggle('wo', !!f); if (bc.contains('wor') !== (f?.id === 'tread')) bc.toggle('wor'); bar.visible = in_; if (in_) { const [x, z] = toW(BENCH.x, 2.09); bar.position.set(x, FY + 1.08, z); bar.rotation.set(0, TH, 0); const k = q && q.s === 0 ? q.set : 0; more[0].visible = k > 0; more[1].visible = k > 1; if (f?.id === 'bench') { const s = me.L.size, y = .62 + (.2 + .33 * q.r) * s, l = toW(BENCH.x, BENCH.z - (.5 - .22 + .16 * q.r) * s); let bx = l[0], by = FY + y, bz = l[1]; const m = F.parts.hand; m.getMatrixAt(W.ME * 2, A); m.getMatrixAt(W.ME * 2 + 1, B); va.setFromMatrixPosition(A); vb.setFromMatrixPosition(B); if (hypot(va.x - me.x, va.z - me.z) < 1.5 && va.y > FY) { va.set(0, -.05, 0).applyMatrix4(A); vb.set(0, -.05, 0).applyMatrix4(B); bx = (va.x + vb.x) / 2; by = (va.y + vb.y) / 2; bz = (va.z + vb.z) / 2; } bar.position.set(bx, by, bz); } }
    linger = q ? 6 : max(0, linger - dt); tyre.visible = in_ && linger > 0; if (tyre.visible && q && !(f?.id === 'tyre')) { if (q.s < 3) { const k = q.fl; show(0); q.fl = k; } }
    const g = in_ && q && !f && q.s < 3; ring.visible = dart.visible = !!g; if (g) { const p = place(), [x, z] = toW(p[0], p[1]); ring.position.set(x, FY + .03, z); ring.scale.setScalar(1 + .12 * sin(T1 * 4)); dart.position.set(x, FY + 1.9 + .1 * sin(T1 * 3), z); dart.rotation.y = T1 * 2; } };
  Object.defineProperty(X, 'q', { get: () => q }); X.parts = { bar, tyre, ring }; X.places = { BENCH, BELT, SPOT };
  return X;
}
