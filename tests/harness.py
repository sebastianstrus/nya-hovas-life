"""Serves the game and opens it in a headless browser with software 3D, so the tests run without a GPU.
Needs: pip install playwright && playwright install chromium"""
import os,sys,time
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=os.path.join(ROOT,'tests','out');os.makedirs(OUT,exist_ok=True)
def local_three(page):
  """Offline: set THREE_DIR to an unpacked three@0.170.0 npm package. Otherwise the CDN is used."""
  d=os.environ.get('THREE_DIR')
  if d:page.route('**/cdn.jsdelivr.net/npm/three@0.170.0/**',lambda r:r.fulfill(path=os.path.join(d,r.request.url.split('0.170.0/')[1]),content_type='text/javascript'))
from playwright.sync_api import sync_playwright
import http.server,threading
class Q(http.server.SimpleHTTPRequestHandler):
  def __init__(s,*a,**k):super().__init__(*a,directory=ROOT,**k)
  def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8123),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
def go(shots,w=1100,h=620,mobile=False,live=None):
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    x=b.new_context(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile);g=x.new_page()
    g.on('console',lambda m:print('C',m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text else None);g.on('pageerror',lambda e:print('ERR',e,(e.stack or '')[:500]))
    local_three(g)
    g.route('**/fonts.*/**',lambda r:r.abort())
    g.add_init_script('window.__still=1') if not live else None;t=time.time();g.goto('http://127.0.0.1:8123/index.html')
    g.wait_for_function('window.__g',timeout=45000);print('built',round(time.time()-t,1))
    if live:live(g)
    for n,js in shots:
      t=time.time();r=g.evaluate('()=>{const g=window.__g;'+js+';}');
      if r is not None:print(n,r)
      if n[0]!='_':
        g.screenshot(path=os.path.join(OUT,n+'.jpg'),type='jpeg',quality=85,timeout=120000)
      print(n,round(time.time()-t,1))
    b.close()
