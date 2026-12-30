# the page must not zoom on a phone: two thumbs on the controls, quick double presses, a pinch; and the controls must still work
import harness,sys
from playwright.sync_api import sync_playwright
bad=[]
def ok(n,v,i=''):
  print('ok  ' if v else 'FAIL',n,i,flush=True);v or bad.append(n)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']);x=b.new_context(viewport={'width':390,'height':780},has_touch=True,is_mobile=True);harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1');g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)))
  # as Safari does it: the viewport's own ban on zooming is ignored
  g.route('**/index.html',lambda r:r.fulfill(body=open(harness.ROOT+'/index.html').read().replace(',maximum-scale=1,user-scalable=no',''),content_type='text/html'))
  g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function('window.__g',timeout=170000);c=x.new_cdp_session(g);sc=lambda:g.evaluate('visualViewport.scale')
  T=lambda t,*P:c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':a,'y':d,'id':i} for i,(a,d) in enumerate(P)]})
  mid=lambda s:g.evaluate("s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]}",s)
  g.evaluate("()=>{__g.begin('free');for(let i=0;i<4;i++)__g.sim(.03)}")
  s,a=mid('#steer'),mid('#gas');T('touchStart',s);T('touchStart',s,a);r=g.evaluate("[document.querySelector('#gas').classList.contains('on')]")
  for i in range(12):T('touchMove',(s[0]-i*5,s[1]+i*3),(a[0]+i,a[1]-i*8))
  g.evaluate("()=>{for(let i=0;i<40;i++)__g.sim(.03)}");v=g.evaluate('Math.hypot(__g.c.vx,__g.c.vz)');T('touchEnd');ok('wheel and pedal together: the car drives, the page does not zoom',r[0] and v>2 and sc()==1,(r,v,sc()))
  for s in('#gas','#c','#steer'):
    q=mid(s)
    for i in range(3):T('touchStart',q);T('touchEnd')
    g.wait_for_timeout(350);ok('quick presses on '+s,sc()==1,sc())
  T('touchStart',(150,300),(240,400))
  for i in range(12):T('touchMove',(150-i*8,300-i*8),(240+i*8,400+i*8))
  T('touchEnd');g.wait_for_timeout(300);ok('a pinch in the picture',sc()==1,sc())
  # no element may ask for more than scrolling, and html itself nothing at all
  r=g.evaluate("[getComputedStyle(document.documentElement).touchAction,[...document.querySelectorAll('*')].filter(e=>/manipulation|pinch/.test(getComputedStyle(e).touchAction)).length]");ok('nothing on the page allows zooming',r==['none',0],r)
  # still pressed and scrolled like before
  g.tap('#bnight');ok('buttons still work',g.evaluate("!document.querySelector('#skyw').hidden"))
  # zoomed all the same: the viewport is set anew once, and is then what it was. (Only Safari goes back because of it, so that itself cannot be seen here)
  g.evaluate("()=>{const m=document.querySelector('meta[name=viewport]');window.__m=[m.content];new MutationObserver(()=>__m.push(m.content)).observe(m,{attributes:true})}");c.send('Emulation.setPageScaleFactor',{'pageScaleFactor':2});g.wait_for_timeout(200);T('touchStart',(200,300));T('touchEnd');g.wait_for_timeout(500)
  r=g.evaluate("__m");ok('a zoomed page asks to go back',len(r)>=3 and 'minimum-scale=1' in r[1] and r[-1]==r[0],r[:3])
  print(len(bad),'failed');b.close();sys.exit(bool(bad))
