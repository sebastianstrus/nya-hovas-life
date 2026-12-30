/* Keeps the sound alive when the player comes back from another app, another tab, a phone call or the lock screen.
   iOS takes the sound away from a page that is left (state "interrupted"). Coming back it may refuse to give it back at once, give it back only
   after a touch, or say "running" while nothing is heard. So: ask again a few times after the return, ask again at every touch as long as it is
   silent, and on iOS build the whole thing anew at the first touch after a return. Elsewhere that is only done when asking does not help.
   build(x) makes everything that hangs on the context x and gives an object with x in it; got(object) hands it to the game. */
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
export function createSound(build, got) {
  let au = null, renew = false, fails = 0, left = false, looking = 0, timers = [];
  const ask = () => { try { au.x.resume()?.catch?.(() => { }); } catch { } };
  const make = () => {
    const old = au?.x, x = new (window.AudioContext || window.webkitAudioContext)(); au = build(x); got(au); renew = false;
    x.onstatechange = () => { if (x.state === 'interrupted' && IOS && au?.x === x) renew = true; if (au?.x === x && !document.hidden && x.state !== 'running' && x.state !== 'closed') again(); };
    if (old) { old.onstatechange = null; try { old.close()?.catch?.(() => { }); } catch { } }
  };
  /* does the clock of the sound go? if not, the next touch tries harder */
  const look = () => { clearTimeout(looking); const x = au.x, t = x.currentTime; looking = setTimeout(() => { if (au?.x !== x || document.hidden) return; if (x.state === 'running' && x.currentTime > t) fails = 0; else if (++fails >= 2) { renew = true; fails = 0; } }, 450); };
  const again = () => { for (const t of timers) clearTimeout(t); timers = [0, 300, 1000, 2500].map(ms => setTimeout(() => { if (au && !document.hidden && au.x.state !== 'running') ask(); }, ms)); };
  const back = () => { if (!au || document.hidden || !left) return; left = false; if (IOS) renew = true; again(); };
  const away = () => { if (!au || left) return; left = true; clearTimeout(looking); try { au.x.suspend()?.catch?.(() => { }); } catch { } };
  /* a touch or a key: only now may a page start sound for certain */
  const touch = () => { if (!au || document.hidden) return; if (renew || au.x.state === 'closed') { try { make(); } catch { return; } } if (au.x.state !== 'running') ask(); look(); };
  document.addEventListener('visibilitychange', () => document.hidden ? away() : back()); addEventListener('pagehide', away); addEventListener('pageshow', back); addEventListener('focus', back);
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, touch, { capture: true, passive: true });
  return { start() { try { if (!au) make(); ask(); } catch { au = null; got(null); } }, get on() { return !!au && au.x.state === 'running'; } };
}
