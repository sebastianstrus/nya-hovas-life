/* Phones: the browser closes a page that takes too much memory and loads it again in the middle of the game. So here everything that can be smaller is made smaller, and nothing is kept twice.
   Nobody looks at the shape of a thing again once it has been built (who bumps into what is worked out from plain lines), so its points may leave as soon as the graphics card has them. */
import * as T from 'three';
const { max, sqrt, round } = Math;

/* a drawn picture in fewer points: from `lo` points and up it shrinks to about six tenths in each direction, and never to more than `top` */
export function small(c, lo = 6e4, top = 3.2e5) { const a = c.width * c.height; if (a < lo || a > 1.8e6) return c; const k = sqrt(Math.min(top, max(lo, a * .4)) / a), d = document.createElement('canvas'); if (k > .95) return c; d.width = max(4, round(c.width * k / 4) * 4); d.height = max(4, round(c.height * k / 4) * 4); const g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, d.width, d.height); c.width = c.height = 0; return d; }

const gone = function () { this.array = null; }, fixed = a => a && a.isBufferAttribute && !a.isInstancedBufferAttribute && a.array instanceof Float32Array && a.usage === T.StaticDrawUsage && a.version === 0;
const seen = new WeakSet();
export function thrift(root, least = 150) {
  root.traverse(o => { const g = o.geometry; if (!g || !g.attributes || seen.has(g) || o.isSkinnedMesh || o.isPoints || Object.keys(g.morphAttributes).length) return; const P = g.attributes.position; if (!P || !P.isBufferAttribute || P.count < least) return; seen.add(g);
    if (Object.values(g.attributes).some(a => !a.isInterleavedBufferAttribute && !a.isInstancedBufferAttribute && (!a.array || a.usage !== T.StaticDrawUsage || a.version !== 0))) return;
    g.boundingSphere || g.computeBoundingSphere(); g.boundingBox || g.computeBoundingBox(); const n = P.count, N = g.attributes.normal, C = g.attributes.color;
    /* a direction takes four bytes instead of twelve, a colour eight */
    if (fixed(N) && N.itemSize === 3) { const s = N.array, q = new Int8Array(n * 4); for (let i = 0, j = 0; i < n * 3; i += 3, j += 4) { const l = max(1, Math.hypot(s[i], s[i + 1], s[i + 2])); q[j] = round(s[i] / l * 127); q[j + 1] = round(s[i + 1] / l * 127); q[j + 2] = round(s[i + 2] / l * 127); } g.setAttribute('normal', new T.BufferAttribute(q, 4, true)); }
    if (fixed(C) && C.itemSize === 3) { const s = C.array; let ok = true; for (let i = 0; i < n * 3 && ok; i++) ok = s[i] >= 0 && s[i] <= 1; if (ok) { const q = new Uint16Array(n * 4); for (let i = 0, j = 0; i < n * 3; i += 3, j += 4) { q[j] = round(s[i] * 65535); q[j + 1] = round(s[i + 1] * 65535); q[j + 2] = round(s[i + 2] * 65535); } const B = new T.InterleavedBuffer(q, 4); B.onUpload(gone); g.setAttribute('color', new T.InterleavedBufferAttribute(B, 3, 0, true)); } }
    for (const a of Object.values(g.attributes)) if (a.isBufferAttribute && !a.isInstancedBufferAttribute) a.onUpload(gone); if (g.index && g.index.version === 0) { if (g.index.array instanceof Uint32Array && n < 65535) g.setIndex(new T.BufferAttribute(new Uint16Array(g.index.array), 1)); g.index.onUpload(gone); } });
}
