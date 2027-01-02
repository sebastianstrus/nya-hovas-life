"""The gym on Hovås Allé: going in and out, every room can be reached, nobody walks through a wall, the camera stays inside,
the light outside is the same afterwards, and Sebastian stands by the bench press."""
import harness
from playwright.sync_api import sync_playwright

JS = r"""async()=>{const g=__g,{toW,toL,DOOR,FY,SEB}=await import('/js/gym.js'),o={};const sim=n=>{for(let i=0;i<n;i++)g.sim(1/30)};
g.begin('walk');sim(3);const me=g.W.me,sun=()=>{let s;g.S.traverse(q=>{if(q.isDirectionalLight&&!s)s=q});return s};
me.x=DOOR[0]-1.2;me.z=DOOR[1]+.7;me.y=g.height(me.x,me.z);sim(3);o.button=document.querySelector('#act').textContent;
const light=()=>[sun().intensity,g.R.toneMappingExposure,g.S.environmentIntensity,g.S.fog.density,g.cam.layers.mask,sun().shadow.camera.right];o.before=light();
/* the panes to the left of the door show the hall */ g.W.yaw=me.h=Math.atan2(.8697,-.4936);g.W.snap();sim(3);g.render();{const q=[];g.S.traverse(m=>{if(m.material?.uniforms?.t&&m.material.uniforms.k&&m.visible)q.push(m)});o.panes=q.length;const t=q[0]?.material.uniforms.t.value;o.pic=t?[t.image.width,t.image.height]:0}o.sees=g.GYM.sees();o.hidden=!g.GYM.built.G.visible;g.W.yaw+=3.1;g.W.snap();sim(3);o.away=g.GYM.sees();g.W.yaw=me.h;g.W.snap();sim(2);
g.key('KeyE');await new Promise(r=>setTimeout(r,900));sim(4);o.on=g.GYM.on;o.y=me.y;o.out=document.querySelector('#act').textContent;const B=g.GYM.built,G=g.GYM;
/* every free spot that can be walked to from the entrance */
const free=(x,z)=>{const [a,b]=toW(x,z),q={x:a,y:FY,z:b};G.push(q,.3);return Math.hypot(q.x-a,q.z-b)<.02},st=.2,seen=new Set(),Q=[[9.2,-10.2]],K=(x,z)=>Math.round(x/st)+','+Math.round(z/st);seen.add(K(...Q[0]));while(Q.length){const [x,z]=Q.pop();for(const [i,j] of [[st,0],[-st,0],[0,st],[0,-st]]){const X=x+i,Z=z+j,k=K(X,Z);if(!seen.has(k)&&free(X,Z)){seen.add(k);Q.push([X,Z])}}}
const at=(x,z)=>{for(let i=-3;i<4;i++)for(let j=-3;j<4;j++)if(seen.has(K(x+i*st,z+j*st)))return true;return false};
o.reach=Object.fromEntries(Object.entries({reception:[8.2,-6.6],cafe:[19.5,-2],kids:[10.5,-1.6],hall:[1,-6],corridor:[-11.6,-17.7],shoes:[.4,-14.5],men:[.4,-22.2],entrance:[11,-10.4],bench:[-3.4,1.6],aed:[3.6,-1.4],long:[-14,-3],machines:[13,4.2],street:[20.2,9.8],massage:[15.6,16],mirrors:[12.6,16.6],rig:[-11,5.6],lane:[-10,16.3],laneStreet:[6,16.3],treadmills:[1.6,20.9],racks:[-19,18.4],toilet:[-20,3],yellow:[-32,6],dumbbells:[-31,1.6],far:[-35,21]}).map(([k,v])=>[k,at(...v)]));o.cells=seen.size;
o.leak=[...seen].some(k=>{const [x,z]=k.split(',').map(v=>v*st);return z<-16.4?x<-12.8:z<-5.1?x<-1.75:x<-36.8||z>22.75||z<-24.3||x>20.7||z<-9&&x>15||z>12.2&&x>17||z>18.7&&x>10.4});
/* run about for a while in all directions */
let bad=0,cl=0,mn=9;let r=5;const R=()=>(r=(r*16807)%2147483647)/2147483647;for(const p of [[9,-9.6],[1,-3],[4,7],[-18,18],[-32,8],[-8,-17.7],[2,-22],[13,4.2]]){const w=toW(...p);me.x=w[0];me.z=w[1];me.y=FY;me.air=0;for(let i=0;i<14;i++){g.W.yaw=R()*6.28;g.W.pitch=R()*1.2-.2;g.K.KeyW=1;g.K.ShiftLeft=R()>.4;if(R()>.6)g.W.jump();for(let j=0;j<14;j++){g.sim(1/30);const q=toL(me.x,me.z);if(q[0]<(q[1]<-16.3?-12.95:q[1]<-5.2?-1.95:-36.9)||q[0]>20.85||q[1]<-24.45||q[1]>22.9||me.y<FY-.05||me.y>FY+2.4)bad++;const c=g.cam.position,k=toL(c.x,c.z);if(k[0]<(k[1]<-16.3?-12.92:k[1]<-5.2?-1.92:-36.92)||k[0]>20.92||k[1]<-24.45||k[1]>22.92||c.y<FY+.05||c.y>FY+(k[1]<-16.6?2.58:k[1]<-.3&&k[0]>4.6?3.12:k[1]<-.3?4.38:k[0]<-25?5.98:k[0]<7||k[1]>18.6?4.38:3.48))cl++}}}g.K.KeyW=g.K.ShiftLeft=0;o.bad=bad;o.cam=cl;
/* a box can be jumped onto */ {const w=toW(-14.2,8.6);me.x=w[0];me.z=w[1];me.y=FY+1;me.air=.01;me.vy=0;me.v=0;sim(30);o.box=+(me.y-FY).toFixed(2)}
/* and so can the big tyre by the bench press, with a run up; it stops one who only walks */ {const w=toW(-5.4,7.6),q=toW(-5.4,5.5);const go=j=>{me.x=w[0];me.z=w[1];me.y=FY;me.air=0;me.vy=0;me.h=Math.atan2(q[0]-w[0],q[1]-w[1]);let top=0;for(let i=0;i<60;i++){me.v=2.2;if(j&&i===12)dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' '}));if(i===16)dispatchEvent(new KeyboardEvent('keyup',{code:'Space',key:' '}));if(Math.hypot(me.x-q[0],me.z-q[1])<.4)me.v=0;sim(1);top=Math.max(top,me.y-FY)}return [+(me.y-FY).toFixed(2),+Math.hypot(me.x-q[0],me.z-q[1]).toFixed(2),+top.toFixed(2)]};o.tyre=[go(0),go(1)]}
/* Sebastian */ {const w=toW(SEB.x-.6,SEB.z+1.3);me.x=w[0];me.z=w[1];me.y=FY;me.air=0;sim(20);o.seb=document.querySelector('#act').textContent;const s=G.seb,l=toL(s.x,s.z);o.sebAt=l.map(v=>+v.toFixed(1));g.key('KeyE');sim(2);o.says=document.querySelector('#talk').textContent;g.W.next();g.W.next();g.W.next();sim(2)}
/* the street through the front panes */ {const w=toW(17,7.4),b=light();me.x=w[0];me.z=w[1];me.y=FY;g.W.yaw=me.h=Math.atan2(-.8697,.4936);g.W.pitch=.05;g.W.snap();sim(3);g.render();o.out2=!!G.street&&G.looksOut();const t=G.street,n=new Uint16Array(t.width*t.height*4);g.R.readRenderTargetPixels(t,0,0,t.width,t.height,n);const set=new Set();for(let i=0;i<n.length;i+=4*37)set.add(n[i]>>6);o.street=set.size;o.lightIn=light().every((v,i)=>Math.abs(v-b[i])<.02)}
/* the reception */ {const h=G.host;const w=toW(8.1,-8.9);me.x=w[0];me.z=w[1];me.y=FY;sim(25);o.desk=document.querySelector('#act').textContent;const all=[];for(let i=0;i<6;i++){g.key('KeyE');sim(2);all.push(document.querySelector('#talk').textContent);let n=0;while(g.W.dlg()&&n++<9)g.W.next();sim(2)}o.chat=new Set(all).size;o.faces=Math.abs(Math.atan2(Math.sin(h.h-Math.atan2(me.x-h.x,me.z-h.z)),Math.cos(h.h-Math.atan2(me.x-h.x,me.z-h.z))))}
/* the bag */ {const w=toW(-16.25,8);me.x=w[0];me.z=w[1];me.y=FY;sim(3);o.bag=document.querySelector('#act').textContent;g.key('KeyE');sim(6);o.swing=Math.hypot(B.bag.rotation.x,B.bag.rotation.z)}
g.key('KeyC');sim(3);o.eyes=Math.hypot(g.cam.position.x-me.x,g.cam.position.z-me.z);g.key('KeyC');
g.key('KeyR');sim(4);o.home=toL(me.x,me.z).map(v=>+v.toFixed(1));{const w=toW(11,-10.4);me.x=w[0];me.z=w[1];sim(2)}
/* let the fade of the way in end first */await new Promise(r=>setTimeout(r,500));g.key('KeyE');for(let i=0;i<40&&g.GYM.on;i++)await new Promise(r=>setTimeout(r,200));g.sim(.001);o.off=!g.GYM.on;o.outAt=[me.x-DOOR[0],me.z-DOOR[1],me.y].map(v=>+v.toFixed(1));o.after=light();o.vis=B.G.visible;
/* leaving the game from inside, and F */ g.GYM.enter(true);sim(3);o.rainIn=[];g.S.traverse(q=>{if(q.isMesh&&q.layers.mask&2)for(let p=q;;p=p.parent){if(!p){for(const m of [].concat(q.material))if(m.isMeshStandardMaterial&&!('DRY' in (m.defines||{})))o.rainIn.push(q.name||q.geometry.type);break}if(!p.visible)break}});g.begin('free');sim(3);o.quit=[g.GYM.on,g.W.on,g.cam.layers.mask,+(g.c.y).toFixed(0)];g.begin('walk');sim(2);return o}"""

with sync_playwright() as p:
    b, g = harness.open_game(p) if hasattr(harness, 'open_game') else (None, None)
    if g is None:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); x = b.new_context(viewport={'width': 900, 'height': 600}); harness.local_three(x); x.add_init_script('window.__still=1'); g = x.new_page(); errs = []; g.on('pageerror', lambda e: errs.append(str(e))); g.goto('http://127.0.0.1:8123/index.html'); g.wait_for_function('window.__g', timeout=120000)
    o = g.evaluate(JS); b.close(); print(o)
    assert 'Go inside' in o['button'] and o['on'] and abs(o['y'] - 12) < .1 and 'Go outside' in o['out']
    assert o['panes'] == 1 and o['pic'][0] > 100 and o['sees'] and o['hidden'] and not o['away'], o
    assert all(o['reach'].values()), o['reach']
    assert not o['leak'] and o['bad'] == 0 and o['cam'] == 0
    assert .4 < o['box'] < .6
    assert o['tyre'][0][0] == 0 and o['tyre'][0][1] > 1 and .6 < o['tyre'][1][0] < .66, o['tyre']
    assert 'Sebastian' in o['seb'] and o['sebAt'] == [-3, 3.2] and 'Sebastian' in o['says']
    assert o['desk'].endswith('Talk Elsa') and o['chat'] == 5 and o['faces'] < .2, (o['desk'], o['chat'], o['faces'])
    assert o['out2'] and o['street'] > 25 and o['lightIn'], (o['out2'], o['street'], o['lightIn'])
    assert 'bag' in o['bag'] and o['swing'] > .05 and o['eyes'] < .1
    assert o['home'] == [9.1, -10.3] and o['off'] and not o['vis'] and max(map(abs, o['outAt'][:2])) < 2 and o['outAt'][2] > 30
    assert all(abs(u - v) < .02 for u, v in zip(o['before'], o['after'])), (o['before'], o['after'])
    assert o['quit'][0] is False and o['quit'][1] is False and o['quit'][2] == 1 and o['quit'][3] > 25 and not errs, errs
    assert o['rainIn'] == [], ('rain or snow on things indoors', o['rainIn'])
print('gym ok')
