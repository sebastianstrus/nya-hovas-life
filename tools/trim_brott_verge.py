"""The map's own drawing of Brottkärrsvägen (assets/roads.png, red: distance to the road's edge) lies a little beside the street built in js/west.js.
Where it stuck out onto the verge one saw a piece of tarmac with a kerb. Cut it back under the street, but leave the side streets."""
import json, numpy as np
from PIL import Image
im = np.array(Image.open('assets/roads.png')); d = json.load(open('assets/west.json')); g = json.load(open('assets/map.json'))['grid']
W, H = g['w'] * g['s'], g['h'] * g['s']; K = im.shape[1] / W
p = np.array(d['line'], float).reshape(-1, 2) / 20; a = np.vstack([p[1:], p[-1:]]) - np.vstack([p[:1], p[:-1]]); a /= np.hypot(*a.T)[:, None]
dec = lambda v: (v / 255 - .50196) * 15.9375
def red(i, o):
    x, z = p[i] + np.array([a[i][1], -a[i][0]]) * o; u, v = int((x + W / 2) * K), int((z + H / 2) * K); return dec(float(im[v, u, 0])) if 0 <= u < im.shape[1] and 0 <= v < im.shape[0] else -9
n = min(i for i in range(len(p)) if p[i][0] < -W / 2 - 12)
side = {s: [any(red(i, s * o) > -.5 for o in (8.5, 9.5, 10.5)) for i in range(n)] for s in (1, -1)}
open_ = {s: [any(side[s][max(0, i - 3):i + 4]) for i in range(n)] for s in (1, -1)}
v, u = np.mgrid[:im.shape[0], :im.shape[1]]; x, z = (u + .5) / K - W / 2, (v + .5) / K - H / 2; m = (x < p[4][0]) & (z > 90) & (z < 215); c = 0
for y_, x_ in zip(*np.nonzero(m)):
    q = np.array([x[y_, x_], z[y_, x_]]); r = q - p[:n]; i = int((r ** 2).sum(1).argmin()); t = np.clip(r[i] @ a[i], -2, 2); o = r[i][0] * a[i][1] - r[i][1] * a[i][0]
    if i < 4 or not 2.5 < abs(o) < 8 or open_[1 if o > 0 else -1][i]: continue
    w = int(round((( 3.2 - abs(o)) / 15.9375 + .50196) * 255)); w = max(0, min(255, w))
    if im[y_, x_, 0] > w: im[y_, x_, 0] = w; c += 1
Image.fromarray(im).save('assets/roads.png', optimize=True); print(c, 'pixels', [i for i in range(n) if open_[-1][i]], [i for i in range(n) if open_[1][i]])
