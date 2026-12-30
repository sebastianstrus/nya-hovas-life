"""The sound comes back after another app, another tab or a phone call: on an iPhone, on Android, in Safari and in Chrome on a computer.
The browser's own AudioContext is replaced by one that behaves like the phone in question: `sick` says what goes wrong."""
import harness,sys
from playwright.sync_api import sync_playwright
IP='Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
AN='Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
MOCK='''(()=>{const R=window.AudioContext;window.sick='';window.all=[];window.tapped=0;for(const e of['touchend','click','keydown'])addEventListener(e,()=>{tapped=performance.now()},true);
class A extends R{constructor(){super();this.s='suspended';this.t0=0;this.at=0;all.push(this);this.born=all.length}
 get state(){return this.s} get currentTime(){return this.s==='running'&&!this.stuck?this.t0+(performance.now()-this.at)/1000:this.t0}
 set onstatechange(f){this.f=f} get onstatechange(){return this.f}
 go(s){if(this.s===s||this.s==='closed')return;if(this.s==='running')this.t0=this.currentTime;this.s=s;if(s==='running')this.at=performance.now();setTimeout(()=>this.f&&this.f(),0)}
 resume(){this.asked=(this.asked||0)+1;if(this.s==='closed')return Promise.reject(new Error('closed'));const t=performance.now()-tapped<80;
  if(sick==='refuse'&&this.old)return Promise.reject(new Error('Failed to start the audio device'));if((sick==='touch'||!this.was)&&!t)return new Promise(()=>{});if(sick==='late'&&performance.now()<lateTo)return Promise.reject(new Error('too early'));
  this.was=1;this.go('running');return Promise.resolve()}
 suspend(){this.go('suspended');return Promise.resolve()} close(){this.go('closed');return Promise.resolve()}}
window.AudioContext=window.webkitAudioContext=A;let hid=false;Object.defineProperty(document,'hidden',{get:()=>hid,configurable:true});
window.leave=(st,how)=>{hid=true;document.dispatchEvent(new Event('visibilitychange'));for(const x of all){x.old=1;if(st)x.go(st);if(how==='stuck')x.stuck=1}};window.back_=()=>{hid=false;document.dispatchEvent(new Event('visibilitychange'))};window.lateTo=0})()'''
bad=[];n=0
def ok(k,c,x=''):
  global n;n+=1
  print('ok  ' if c else 'FAIL',k,'' if c else x)
  if not c:bad.append(k)
with sync_playwright() as p:
  b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
  for name,ua,mob in(('iPhone',IP,True),('Android',AN,True),('computer',None,False)):
    x=b.new_context(viewport={'width':390,'height':760} if mob else {'width':1000,'height':640},has_touch=mob,is_mobile=mob,**({'user_agent':ua} if ua else {}));g=x.new_page();g.on('pageerror',lambda e:ok(name+': no script error',0,str(e)[:300]));harness.local_three(g);g.route('**/fonts.*/**',lambda r:r.abort())
    g.add_init_script(MOCK+";window.__still=1;try{localStorage.nhMe||='{\"n\":\"Alva\"}'}catch{}");g.goto('http://127.0.0.1:8123/index.html');g.wait_for_function("window.__g&&!document.querySelector('#go').hidden",timeout=60000)
    ev=lambda js:g.evaluate('()=>{const g=__g;'+js+'}');tap=lambda:(g.touchscreen.tap(195,330) if mob else g.keyboard.press('Shift'));st=lambda:ev("return{s:g.au.x.state,on:g.SND.on,n:all.length,open:all.filter(x=>x.s!=='closed').length,go:(()=>{const a=g.au.x.currentTime;return a})(),out:g.au.m.gain.value}")
    (g.tap if mob else g.click)('#walk');g.wait_for_timeout(300);s=st();ok(name+': sound at the start',s['on'] and s['n']==1,s);ios=name=='iPhone'
    kinds=[('a quick visit elsewhere','','interrupted' if ios else None,None),('the first requests come too early','late','interrupted' if ios else None,None),('only a touch helps','touch','interrupted' if ios else None,None),('the clock stands still','','interrupted' if ios else None,'stuck'),('the old sound is refused for good','refuse','interrupted' if ios else None,None)]
    for k,sick,state,how in kinds:
      ev(f"window.sick='{sick}';leave({repr(state) if state else 'null'},{repr(how) if how else 'null'})");g.wait_for_timeout(120);ok(f'{name}, {k}: silent while away',not ev('return g.SND.on'))
      ev("window.lateTo=performance.now()+700;back_()");g.wait_for_timeout(1500)
      if sick in('','late') and not how:ok(f'{name}, {k}: back by itself',ev('return g.SND.on'),st())
      t=0
      while t<4:
        tap();t+=1;g.wait_for_timeout(600);q=ev('return[g.SND.on,g.au.x.currentTime]');g.wait_for_timeout(60);r=ev('return[g.SND.on,g.au.x.currentTime]')
        if r[0] and r[1]>q[1]:break
      s=st();ok(f'{name}, {k}: sound after {t} touch(es)',r[0] and r[1]>q[1] and t<=(1 if ios or not how and sick!='refuse' else 3) and s['open']==1 and s['out']>0,(t,s))
      if ios:ok(f'{name}, {k}: made anew, nothing old left',s['n']>1 and not ev('return !!g.au.x.old'),s)
      elif not how and sick!='refuse':ok(f'{name}, {k}: the same sound goes on',s['n']==1,s)
      ev("window.sick='';for(const x of all)x.old=0")
    # a phone call or Siri: the page is never hidden
    ev("g.au.x.go('interrupted')");g.wait_for_timeout(700);tap();g.wait_for_timeout(300);ok(name+': after a call without leaving the page',ev('return g.SND.on'),st())
    # muted stays muted, and the other sounds follow to the new context
    ev("document.querySelector('#bsnd').click()");ev("leave(null,null)");ev('back_()');tap();g.wait_for_timeout(300);ok(name+': switched off stays off',ev('return g.au.m.gain.value')==0);ev("document.querySelector('#bsnd').click()");ok(name+': and on again',ev('return g.au.m.gain.value')>0)
    ev("g.SKYW.choose({t:'day',w:'rain'});g.W.toggle&&0;g.H.start(1);for(let i=0;i<20;i++)g.sim(.05)");ok(name+': rain and helicopter play on',ev('return g.SND.on'));x.close()
  b.close()
print(n,'checks,',len(bad),'failed');sys.exit(bool(bad))
