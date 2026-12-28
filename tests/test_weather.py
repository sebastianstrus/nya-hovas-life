"""The weather report travels from the source through the relay into the picture; sun, seasons and the choices by hand. Exits with 1 if a check fails.
Needs Node.js: cd server && npm install"""
import harness,sys,json,time,os,subprocess,urllib.request,urllib.error,signal,shutil,threading,http.server
from playwright.sync_api import sync_playwright
bad=[]
def ok(name,v,info=''):
  print('ok  ' if v else 'FAIL',name,info if not v else '');bad.append(name) if not v else None
CUR={'temperature_2m':-2.4,'precipitation':.3,'snow_depth':.09,'weather_code':73,'cloud_cover':100,'wind_speed_10m':4.2};asked=[];down=[False];SKY=['METAR ESGP AUTO 28013KT 4000 -SN OVC012 M02/M03 Q0993']
class M(http.server.BaseHTTPRequestHandler):
  def do_GET(s):
    
    if 'metar' in s.path or 'locationforecast' in s.path:
      d={'air_temperature':6.6,'wind_speed':6,'cloud_area_fraction':95.5,'cloud_area_fraction_low':14,'cloud_area_fraction_medium':95.3,'cloud_area_fraction_high':0}
      out=([{'obsTime':int(time.time())-600,'temp':-2,'wspd':8,'rawOb':SKY[0]}] if SKY[0] else []) if 'metar' in s.path else {'properties':{'timeseries':[{'time':time.strftime('%Y-%m-%dT%H:00:00Z',time.gmtime()),'data':{'instant':{'details':d},'next_1_hours':{'summary':{'symbol_code':'lightrain'},'details':{'precipitation_amount':.1}}}}]}}
      s.send_response(200);s.send_header('Content-Type','application/json');s.end_headers();s.wfile.write(json.dumps(out).encode());return
    asked.append(s.path);s.send_response(500 if down[0] else 200);s.send_header('Content-Type','application/json');s.end_headers();s.wfile.write(json.dumps({'current':CUR,'hourly':{'precipitation':[0,.1,.2,None]}}).encode())
  def log_message(s,*a):pass
threading.Thread(target=http.server.ThreadingHTTPServer(('127.0.0.1',8796),M).serve_forever,daemon=True).start()
S=os.path.join(harness.ROOT,'server');PORT=8795;DB='/tmp/nh-weather';shutil.rmtree(DB,ignore_errors=True);op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
E={k:v for k,v in os.environ.items() if 'proxy' not in k.lower()}
def relay():
  global srv
  shutil.rmtree(DB,ignore_errors=True)
  srv=subprocess.Popen(['npx','wrangler','dev','--port',str(PORT),'--ip','127.0.0.1','--persist-to',DB,'--var','ALLOWED_ORIGINS:http://127.0.0.1:8123',*[a for k in('WEATHER_URL','METNO_URL','METAR_URL') for a in('--var',k+':http://127.0.0.1:8796')]],cwd=S,stdin=subprocess.DEVNULL,stdout=open('/tmp/ww.log','w'),stderr=subprocess.STDOUT,start_new_session=True,env={**E,'WRANGLER_SEND_METRICS':'false','CI':'1'})
  for i in range(120):
    try:
      if op.open(f'http://127.0.0.1:{PORT}/',timeout=2).status==200:return
    except Exception:time.sleep(.5)
  raise SystemExit('the relay did not start')
relay()
def api(origin='http://127.0.0.1:8123'):
  try:
    a=op.open(urllib.request.Request(f'http://127.0.0.1:{PORT}/weather',headers={'Origin':origin}),timeout=15);return a.status,json.loads(a.read())
  except urllib.error.HTTPError as e:return e.code,None
try:
  a=api();ok('a report',a[0]==200 and a[1]['code']==73 and a[1]['depth']==.09 and a[1]['damp']==1,a);[api() for i in range(5)];ok('the source is asked once',len(asked)==1 and 'latitude=57.6' in asked[0],asked);ok('other pages get nothing',api('https://example.com')[0]==403)
  # today's case, 28 December 2026: the model says 100 %, the instrument sees a few thin clouds, and outside the sun shines
  def again(**k):
    os.killpg(srv.pid,signal.SIGTERM);srv.wait();CUR.update(k);relay();return api()[1]
  SKY[0]='METAR ESGP 281350Z AUTO 28013KT 9999 SCT090/// 07/02 Q0993';r=again(temperature_2m=6.5,weather_code=61,snow_depth=0);ok('the sky that is seen beats the forecast',r['cloud']<35 and r['code']<4 and r['temp']==6.5,r)
  down[0]=True;r=again();ok('the second forecast steps in',r['temp']==6.6 and r['cloud']<35,r)
  SKY[0]=None;r=again();ok('thin clouds alone do not make a dark day',55<r['cloud']<70 and r['code']==61,r)
  down[0]=False;SKY[0]='METAR ESGP AUTO 28013KT 4000 -SN OVC012 M02/M03 Q0993';r=again(temperature_2m=-2.4,weather_code=73,snow_depth=.09);ok('grey is grey',r['cloud']>95,r)
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def page(url,init=''):
      x=b.new_context(viewport={'width':600,'height':400});harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort());x.add_init_script('window.__still=1;'+init);g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:300]));g.on('console',lambda m:ok('no shader error',False,m.text[:400]) if m.type=='error' and 'Shader' in m.text else None);g.goto(url);g.wait_for_function('window.__g',timeout=90000);g.wait_for_timeout(700);return g
    noon=1798282800000 # 26 December 2026, 12:00 in Sweden
    A=page(f'http://127.0.0.1:8123/index.html?server=ws://127.0.0.1:{PORT}','window.__sky=1;window.__now=%d;'%noon);A.evaluate("__g.begin('free');for(let i=0;i<150;i++)__g.sim(.1);__g.render()")
    r=A.evaluate("(()=>{const s=__g.SKYW;return{...s.st,snowU:__g.WX.snow,alt:document.getElementById('alt').textContent,n:s.now()}})()");ok('snow outside is snow in the game',r['flakes']>.5 and r['snow']>.9 and r['snowU']>.9 and r['rain']<.01 and 'm above sea, -2°C' in r['alt'],r);ok('the low sun of December',8<r['el']<10,r['el'])
    q=A.evaluate('''async()=>{const w=await import('./js/weather.js'),D=(s)=>+new Date(s);return{jun:w.sunAt(D('2026-06-21T11:12:00Z')),dec:w.sunAt(D('2026-12-21T11:10:00Z')),mor:w.sunAt(D('2026-06-21T05:00:00Z')),s:[w.season(D('2026-12-26')).bare,w.season(D('2026-07-01')).bare,w.season(D('2026-10-10')).gold,w.season(D('2026-05-05')).fresh]}}''');ok('the sun stands where it should',abs(q['jun']['el']-55.8)<.5 and abs(q['dec']['el']-9)<.5 and q['jun']['z']>0 and abs(q['jun']['x'])<.05 and q['mor']['x']>.5,q);ok('seasons',q['s']==[True,False,True,True],q['s'])
    A.evaluate("window.__now=%d;for(let i=0;i<20;i++)__g.sim(.1)"%(noon+8*36e5));ok('dark in the evening',A.evaluate("__g.SKYW.amount()")>.95)
    A.evaluate("__g.SKYW.choose({t:'day',w:'storm'});for(let i=0;i<120;i++)__g.sim(.1)");r=A.evaluate("[__g.SKYW.st.rain,__g.SKYW.st.thunder,__g.WX.wet,__g.WX.snow]");ok('a thunderstorm by hand',min(r[:3])>.95 and r[3]<.05,r)
    # lightning: count bright pulses over a minute of play
    n=A.evaluate('''()=>{let up=0,was=0,t0=window.__now;const L=[];for(let i=0;i<60*60;i++){window.__now=t0+i*1000/60;__g.SKYW.update(1/60);const f=__g.S.children.find(o=>o.isHemisphereLight).intensity;L.push(f)}const m=L.slice().sort((a,b)=>a-b)[1800];for(const f of L){const b=f>m*1.25;if(b&&!was)up++;was=b}return up}''');ok('lightning now and then, never a flicker',4<=n<=14,n)
    A.reload();A.wait_for_function('window.__g',timeout=90000);ok('the choice is kept',A.evaluate("[__g.SKYW.pick.t,__g.SKYW.pick.w].join()")=='day,storm')
    for bogus in("{}","{temp:900,code:1,cloud:1,wind:1}","null","'x'"):A.evaluate("__g.SKYW.hear(%s)"%bogus)
    ok('nonsense reports are ignored',A.evaluate("!__g.SKYW.report||__g.SKYW.report.temp<50"))
    B=page('http://127.0.0.1:8123/index.html','window.__sky=1;window.__now=%d;'%noon);B.evaluate("__g.begin('free');for(let i=0;i<30;i++)__g.sim(.1);__g.render()");ok('without a server only the light follows',B.evaluate("!__g.SKYW.report&&__g.SKYW.st.el<10&&__g.SKYW.st.rain===0&&__g.SKYW.now()===''"));b.close()
finally:os.killpg(srv.pid,signal.SIGTERM)
print(len(bad),'failed');sys.exit(1 if bad else 0)
