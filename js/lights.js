/* Light from street lamps, masts, low posts and lamps on walls. Hundreds of them burn at night, so they are not real lights of the engine:
   the ones nearest to the camera go into one short list that every ordinary material reads, and so everything around them is lit,
   paving, grass banks, walls, cars and people. By day the list is empty and costs nothing. */
import * as T from 'three';
const { sin, cos, min, max, hypot } = Math;

export function createLamps({ touch }) {
  const N = touch ? 8 : 20, val = new Float32Array(N * 4), all = [], C = T.ShaderChunk;
  for (const k of ['standard', 'physical']) T.ShaderLib[k].uniforms.nhL = { value: val };
  C.lights_pars_begin += `\n#ifdef STANDARD\nuniform vec4 nhL[${N}];\n#endif\n`;
  C.lights_fragment_end += `
#ifdef STANDARD
if(nhL[0].w>0.){vec3 nhP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz,nhN=(vec4(normal,0.)*viewMatrix).xyz;float nhI=0.;
for(int i=0;i<${N};i++){vec4 l=nhL[i];if(l.y<-900.)break;vec3 d=l.xyz-nhP;float r=dot(d,d),q=1.-r/max(l.w*l.w,.01);if(q>0.){d*=inversesqrt(r+.01);nhI+=q*q*(max(dot(nhN,d),0.)*.85+.15)*smoothstep(-.2,.25,d.y)*(l.w>8.?1.:.6);}}
reflectedLight.directDiffuse+=BRDF_Lambert(material.diffuseColor)*vec3(1.,.74,.45)*nhI*LAMPK;}
#endif
`.replace('LAMPK', '9.5');
  /* r: how far it reaches; off(): knocked over */
  const add = (x, y, z, r, off) => { all.push({ x, y, z, r, off, s: 0 }); };
  /* the small bright boxes the houses are fitted with: a few close together count as one */
  const fromBoxes = (list, gy, cell) => { const got = []; for (const [x, y, z] of list) { const h = y - gy(x, z), wall = [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(([a, b]) => cell(x + a, z + b) & 128), r = h > 4.2 && !wall ? 17 : h > 1.35 ? 6 : h > .4 ? 5 : 0; if (!r || h > 14) continue; const o = got.find(q => q.r === r && Math.abs(q.y - y) < 1.6 && hypot(q.x - x, q.z - z) < (r > 8 ? 2.5 : 2.2)); if (o) continue; got.push({ x, y, z, r }); } for (const q of got) add(q.x, q.y, q.z, q.r); return got.length; };
  let t = 0, near = [], cut = 1e9;
  const step = (dt, cam, k) => {
    if (k <= 0) { if (val[3]) val.fill(0); near = []; t = 0; return; } const e = cam.matrixWorld.elements, cx = cam.position.x - e[8] * 11, cz = cam.position.z - e[10] * 11, cy = cam.position.y, score = l => hypot(l.x - cx, l.z - cz, (l.y - cy) * .5) - l.r * 1.6;
    if ((t -= dt) <= 0) { t = .12; near = []; for (const l of all) { l.s = score(l); if (l.s < 95 && !l.dead && !l.off?.()) near.push(l); } near.sort((a, b) => a.s - b.s); near.length = min(near.length, N + 6); }
    /* the last ones fade as they get far, so that none is switched on or off in sight */
    for (const l of near) l.s = score(l) + (l.dead ? 999 : 0); near.sort((a, b) => a.s - b.s); cut = near.length > N ? near[N].s : 95;
    for (let i = 0; i < N; i++) { const l = near[i], f = l && !l.dead ? min(1, max(0, (cut - l.s) / 9)) * k : 0; val[i * 4] = l ? l.x : 0; val[i * 4 + 1] = l ? l.y : -999; val[i * 4 + 2] = l ? l.z : 0; val[i * 4 + 3] = l ? max(.02, l.r * Math.sqrt(f)) : .02; }
  };
  return { add, fromBoxes, step, all, N, val, far: touch ? 'smoothstep(26.,60.,length(vViewPosition))' : 'smoothstep(50.,95.,length(vViewPosition))' };
}
