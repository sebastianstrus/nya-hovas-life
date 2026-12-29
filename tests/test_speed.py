"""How much is drawn where the game starts. Guards against figures, hats or anything else that costs a lot without being seen."""
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i,flush=True)
  if not v:bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':900,'height':560});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000)
  r=g.evaluate("""()=>{const g=__g,P=WebGL2RenderingContext.prototype;let tri=0;for(const k of['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const f=P[k];P[k]=function(...a){tri+=(k.includes('Elements')?a[1]:a[2])/3*(k.includes('Instanced')?a[a.length-1]:1);return f.apply(this,a)}}
    g.SKYW.choose({t:'day',w:'clear'});const o=[],one=n=>{for(let i=0;i<10;i++)g.sim(.05);g.render();tri=0;g.render();o.push([n,+(tri/1e6).toFixed(2)])};g.begin('walk');one('start');for(const[n,x,z]of[['ICA north',18,150],['ICA south',12,236]]){g.begin('free');g.place({x,z,dx:0,dz:1},-999);one(n)}return o}""")
  for n,v in r:ok('%s: under 8.5 million triangles'%n,v<8.5,v)
  r=g.evaluate("""()=>{const g=__g;g.begin('walk');for(let i=0;i<4;i++)g.sim(.04);g.render();const out=[],M=new g.T.Matrix4(),D=[];g.S.traverse(m=>{if(m.isInstancedMesh)D.push(m)});const F=g.W.F||null;let me=0;for(const m of D){if(!m.visible||m.count<1||m.count>200)continue;for(let i=0;i<m.count;i++){m.getMatrixAt(i,M);const e=M.elements;if(Math.hypot(e[12]-g.W.me.x,e[14]-g.W.me.z)<.35&&e[13]>g.W.me.y&&e[13]<g.W.me.y+1.9){me++;break}}}return me}""");ok('I am drawn, all my parts',r>=9,r)
  b.close()
print(len(bad),'failed');sys.exit(1 if bad else 0)
