"""How much memory the game takes on a phone: the browser there closes a page that takes too much. Counts pictures, shapes and picture buffers on the graphics card, drawn pictures and the page's own memory."""
import harness,sys,os
from playwright.sync_api import sync_playwright
LIMIT=1050;bad=0
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--expose-gc']);x=b.new_context(viewport={'width':393,'height':852},device_scale_factor=3,is_mobile=True,has_touch=True,user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1');harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');x.add_init_script(path=os.path.join(os.path.dirname(os.path.abspath(__file__)),'memory.js'))
  g=x.new_page();g.set_default_timeout(400000);errs=[];g.on('pageerror',lambda e:errs.append(str(e)))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=300000)
  for n,js in [('in the car',"g.begin('free');c.x=33;c.z=262;c.y=g.walkH(c.x,c.z)"),('on foot by the gym',"g.begin('walk');me.x=39.9;me.z=253.9;me.y=g.walkH(me.x,me.z)"),('in the gym',"g.GYM.enter()"),('in the air over the town',"g.GYM.quit?.();g.begin('walk');g.H.start(2,1);for(let i=0;i<60;i++)g.sim(1/30);g.H.y+=60")]:
    g.evaluate("()=>{const g=window.__g,me=g.W.me,c=g.c;%s}"%js);g.wait_for_timeout(1500)
    m=g.evaluate("()=>{const g=window.__g;for(let i=0;i<60;i++){g.sim(1/30);if(i%10==9)g.render()}gc();const s=__sum();return[Math.round(performance.memory.usedJSHeapSize/1048576),s.tex,s.buf,s.rb,s.canvas2d]}");t=sum(m);ok=t<LIMIT;bad+=not ok
    print('ok  ' if ok else 'FAIL',n,t,'MB',m,flush=True)
  if errs:bad+=1;print('FAIL script errors',errs[:3])
  b.close()
print(bad,'failed');sys.exit(1 if bad else 0)
