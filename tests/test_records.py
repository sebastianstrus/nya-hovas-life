"""The table of records: the relay's rules, two players on it, the window on a phone and a computer, and how the results are made. Exits with 1 if a check fails.
Needs Node.js: cd server && npm install"""
import harness,sys,json,time,os,subprocess,urllib.request,urllib.error,signal,shutil
from playwright.sync_api import sync_playwright
bad=[]
def ok(name,v,info=''):
  print('ok  ' if v else 'FAIL',name,info if not v else '');bad.append(name) if not v else None
S=os.path.join(harness.ROOT,'server');PORT=8793;DB='/tmp/nh-records';shutil.rmtree(DB,ignore_errors=True);op=urllib.request.build_opener(urllib.request.ProxyHandler({}))
srv=subprocess.Popen(['npx','wrangler','dev','--port',str(PORT),'--ip','127.0.0.1','--persist-to',DB,'--var','ALLOWED_ORIGINS:http://127.0.0.1:8123'],cwd=S,stdin=subprocess.DEVNULL,stdout=open('/tmp/wr.log','w'),stderr=subprocess.STDOUT,start_new_session=True,env={**os.environ,'WRANGLER_SEND_METRICS':'false','CI':'1'})
for i in range(120):
  try:
    if op.open(f'http://127.0.0.1:{PORT}/',timeout=2).status==200:break
  except Exception:time.sleep(.5)
else:raise SystemExit('the relay did not start')
K=lambda i:'k'*18+'%02d'%i;ipn=[0]
def api(key,body=None,origin='http://127.0.0.1:8123',ip=None,raw=None):
  ipn[0]+=1;r=urllib.request.Request(f'http://127.0.0.1:{PORT}/scores?k={key}',data=raw if raw is not None else json.dumps(body).encode() if body is not None else None,headers={'Origin':origin,'CF-Connecting-IP':ip or f'10.0.{ipn[0]//250}.{ipn[0]%250}'})
  try:
    a=op.open(r,timeout=10);return a.status,json.loads(a.read())
  except urllib.error.HTTPError as e:return e.code,None
try:
  ok('empty table',api(K(1))[1]['top']['lap']=={'week':[],'all':[]})
  for b in({'d':'lap','v':3},{'d':'jump','v':99},{'d':'drift','v':'x'},{'d':'constructor','v':50},{'d':'__proto__','v':50},{},[],None,{'d':'lap','v':1e999}):ok('refused '+str(b),api(K(1),raw=json.dumps(b).encode())[0] in(400,422),api(K(1),raw=json.dumps(b).encode()))
  ok('not JSON',api(K(1),raw=b'{')[0]==400);ok('other pages may not write',api(K(1),{'d':'lap','v':60},origin='https://example.com')[0]==403);ok('bad key',api('abc')[0]==400)
  a=api(K(1),{'d':'lap','v':71.5})[1];ok('first place',a['place']=={'all':1,'week':1,'newAll':True,'newWeek':True},a['place']);ok('the key is never shown',K(1) not in json.dumps(a))
  a=api(K(2),{'d':'lap','v':65})[1];ok('a faster lap is first',a['top']['lap']['all'][0]==[a['you'],65] and a['place']['all']==1,a)
  a=api(K(1),{'d':'lap','v':80})[1];ok('a slower one changes nothing',a['my']['lap']['all']==[2,71.5] and not a['place']['newAll'],a)
  a=api(K(3),{'d':'jump','v':4.9,'old':1})[1];ok('an older result counts for all time only',a['top']['jump']['all']==[[a['you'],4.9]] and a['top']['jump']['week']==[] and a['place']['week']==0,a)
  a=api(K(2),{'d':'jump','v':6})[1];ok('a higher jump is first',a['top']['jump']['all'][0][1]==6)
  for i in range(10,30):a=api(K(i),{'d':'drift','v':40+i})[1]
  ok('ten rows, best first',len(a['top']['drift']['all'])==10 and a['top']['drift']['all'][0][1]==69,a['top']['drift']);a=api(K(10))[1];ok('own place outside the ten',a['my']['drift']['all']==[20,50],a['my'])
  c=[api(K(5),ip='9.9.9.9')[0] for i in range(45)];ok('too many questions are refused',c[0]==200 and 429 in c,c)
  with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def player(key,url,mob=False,init=''):
      x=b.new_context(viewport={'width':390,'height':760} if mob else {'width':1100,'height':700},has_touch=mob,is_mobile=mob);harness.local_three(x);x.route('**/fonts.*/**',lambda r:r.abort())
      x.add_init_script("window.__still=1;window.__pals=1;window.__ed=0;%sif(!localStorage.nhKey){localStorage.nhKey=JSON.stringify('%s');localStorage.nhMe=JSON.stringify({n:'T',p:1,g:0,a:0,sk:1,h:0,hc:1,gl:0,t:2,tc:2,b:0,bc:6,sc:9,ht:0,hh:0,bk:1,kc:5})}"%(init,key))
      g=x.new_page();g.on('pageerror',lambda e:ok('no script error',False,str(e)+(e.stack or '')[:300]));g.goto(url);g.wait_for_function('window.__g',timeout=90000);return g
    U=f'http://127.0.0.1:8123/index.html?server=ws://127.0.0.1:{PORT}';A=player(K(40),U)
    ok('no records button on the start page',A.locator('#recs').count()==0);A.evaluate('__g.REC.open()');A.wait_for_timeout(700);t=A.inner_text('#rec');ok('window opens',A.evaluate('__g.REC.isOpen') and '1:05.00' in t,t);A.screenshot(path=harness.OUT+'/rec1.jpg',type='jpeg');A.keyboard.press('Escape');ok('escape closes it',not A.evaluate('__g.REC.isOpen'))
    A.evaluate("__g.begin('lap')");A.evaluate("for(let i=0;i<5;i++)__g.sim(.03)");g0=A.evaluate("(()=>{const g=__g,q=g.gates[0];g.c.x=q.x;g.c.z=q.z;g.c.y=q.y;g.sim(.016);g.sim(.016);const t=document.getElementById('race').textContent;g.begin('lap');return t})()");ok('the record to beat is shown','record 1:05.0' in g0,g0)
    # a whole lap, from gate to gate
    r=A.evaluate('''()=>{const g=__g;let n=0;for(let k=0;k<=g.gates.length;k++){const q=g.gates[k%g.gates.length];for(let i=0;i<60;i++){g.c.x=q.x+20;g.c.z=q.z+20;g.c.y=q.y;g.c.vx=g.c.vz=0;g.sim(.05)}g.c.x=q.x;g.c.z=q.z;g.c.y=q.y;g.sim(.016)}return[g.REC.best.lap,document.getElementById('race').textContent]}''');ok('a finished lap is a result',55<(r[0] or 0)<70,r);print('    ',r)
    A.wait_for_timeout(3200);print('    ',A.inner_text('#toast'));ok('it reached the table',A.evaluate('__g.REC.board.my.lap.all[1]')==r[0],A.evaluate('__g.REC.board.my'))
    # trampoline: good timing beats waiting, and hammering does not help
    J='''mode=>{const g=__g,W=g.W,P=W.P,me=W.me;if(!W.on)W.toggle();for(let i=0;i<4&&!W.on;i++)W.toggle();const q=P.TR[0];Object.assign(me,{x:q.x,z:q.z,y:q.y+1,v:0,kx:0,kz:0,vy:0,air:.01,bn:0,pf:0});let top=0;for(let i=0;i<60*75;i++){me.x=q.x;me.z=q.z;const h=me.y-q.y;if(mode==1&&me.vy<0&&me.air>0&&h+me.vy*.1<.6&&!(me.lockT>0))W.jump();if(mode==2&&i%6==0)W.jump();g.sim(1/60);top=Math.max(top,me.y-q.y)}Object.assign(me,{x:q.x+6,air:0,vy:0});return top}'''
    j=[A.evaluate(J,m) for m in(0,1,2)];ok('timing makes the jump higher',j[1]>j[0]+2 and j[2]<j[0]+.6,j);print('     jumps',[round(v,1) for v in j],A.evaluate('__g.REC.best'))
    # drift: a circle on the spot must stop counting
    d=A.evaluate('''()=>{const g=__g;while(g.W.on)g.W.toggle(),g.sim(.02);g.c.x=-139;let m=0;g.place({x:-24,z:300,dx:0,dz:1},-999);const a=g.race.at(300);g.place(a);const t=()=>document.getElementById('toast').textContent;Object.assign(g.K,{ArrowUp:1});for(let i=0;i<120;i++)g.sim(1/60);Object.assign(g.K,{ArrowLeft:1,Space:1});const s=[];for(let i=0;i<60*40;i++){g.sim(1/60);const x=t();if(/m$/.test(x)&&s[s.length-1]!==x)s.push(x)}for(const k in g.K)g.K[k]=0;return[s,g.REC.best.drift]}''');ok('circles on the spot do not make a record',(d[1] or 0)<200,d);print('     drift',d)
    A.evaluate("__g.REC.done('drift',123.4)");A.wait_for_timeout(2600);A.keyboard.press('l');A.wait_for_timeout(500);A.click('#rec nav button:nth-child(3)');t=A.inner_text('#rec');ok('own row is marked',A.locator('#rec li.me').count()==1 and '123.4 m' in t,t);A.screenshot(path=harness.OUT+'/rec2.jpg',type='jpeg')
    A.click('#rec nav.b button:nth-child(2)');ok('all time shows too','123.4 m' in A.inner_text('#rec'));A.evaluate("document.querySelector('[data-l=sv]').onclick()");ok('Swedish','Genom tiderna' in A.inner_text('#rec'),A.inner_text('#rec'));A.keyboard.press('l');ok('L closes it',not A.evaluate('__g.REC.isOpen'))
    # the picture stays while the size changes
    r=A.evaluate('''()=>{const g=__g,c=document.getElementById('c'),px=()=>{const t=document.createElement('canvas');t.width=t.height=8;const x=t.getContext('2d');x.drawImage(c,0,0,8,8);return x.getImageData(4,4,1,1).data[3]};g.render();const a=px(),w=c.width;while(g.LV.length)g.LV.shift()();g.size();const b=px(),w1=c.width;g.render();return[a,b,px(),w,w1,c.width]}''');ok('no empty picture when the quality is lowered',r[0]==255 and r[1]==255 and r[2]==255 and r[3]==r[4]>r[5],r);print('    ',r)
    B=player(K(10),U,True);B.screenshot(path=harness.OUT+'/rec3.jpg',type='jpeg');B.evaluate('__g.REC.open()');B.wait_for_timeout(700);B.tap('#rec nav button:nth-child(3)');B.screenshot(path=harness.OUT+'/rec4.jpg',type='jpeg');ok('own place below the ten',B.locator('#rec li.gap').count()==1,B.inner_text('#rec'));w=B.evaluate("[...document.querySelectorAll('#rec button')].map(e=>{const r=e.getBoundingClientRect();return[r.width,r.height,r.left,r.right,e.scrollWidth-e.clientWidth]})");ok('buttons fit',all(q[1]>=44 and q[2]>=0 and q[3]<=390 and q[4]<=1 for q in w),w)
    B.tap('#prog header>button');B.evaluate("__g.begin('free');for(let i=0;i<4;i++)__g.sim(.03);__g.render()");B.tap('#bprog');B.tap('#prog nav [data-k=rec]');ok('button in the game',B.evaluate('__g.REC.isOpen'));B.tap('#prog header>button');B.screenshot(path=harness.OUT+'/rec5.jpg',type='jpeg')
    # inside claude.ai: people who are met bring their records
    FAKE="window.claude={use:async()=>({onConnection:f=>setTimeout(()=>f(true),5),onPeers:f=>{window.push=l=>f({peers:[{sameTab:true,peer:'zz',presence:{}},...l]});setTimeout(()=>push([]),5)},presence:async s=>{window.sent=s}})};"
    C=player(K(41),'http://127.0.0.1:8123/index.html',False,FAKE);C.wait_for_timeout(300);C.evaluate("push([{peer:'p1',kind:'viewer',presence:{g:1,u:9,n:'Alva',l:'',m:'d',s:[0,0,0,0,0,0,0,0],k:['',0],f:0,a:[],b:null,t:null,r:[66.2,7.7,'x']}}]);__g.REC.done('lap',70);__g.REC.open('lap')");t=C.inner_text('#rec');ok('friends are on the list','Alva' in t and '1:06.20' in t and '1:10.00' in t,t);C.screenshot(path=harness.OUT+'/rec6.jpg',type='jpeg');C.evaluate("__g.REC.close();__g.begin('free');for(let i=0;i<8;i++)__g.sim(.033)");ok('my records travel with me',C.evaluate('window.sent&&window.sent.r&&window.sent.r[0]')==70,C.evaluate('window.sent&&window.sent.r'));b.close()
finally:os.killpg(srv.pid,signal.SIGTERM)
print(len(bad),'failed');sys.exit(1 if bad else 0)
