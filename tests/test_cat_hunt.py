from harness import go
go([('_s','''g.begin("walk");const W=g.W,me=W.me,out=[],S=n=>{for(let i=0;i<n;i++)W.update(.033,g.K)};S(10);
const go=(x,z,run)=>{const r=W.route(me.x,me.z,x,z);return r?r.length:-1};
const near=(k,d)=>{for(let a=0;a<6.3;a+=.4){const x=k.x+Math.sin(a)*d,z=k.z+Math.cos(a)*d;if(!(g.cell(x,z)&128)){me.x=x;me.z=z;me.y=g.height(x,z,k.y+1.5);me.v=0;S(3);if(Math.hypot(k.x-me.x,k.z-me.z)<2.05)return 1}}return 0};
Object.assign(me,{x:-38,z:230});me.y=g.height(me.x,me.z);S(4);out.push("berit:"+W.find()?.k);W.act();for(let i=0;i<5;i++)W.next();
W.posters.forEach((p,i)=>{Object.assign(me,{x:p.x+1.2,z:p.z+.6});me.y=g.height(me.x,me.z);S(3);const f=W.find();out.push("p"+i+":"+f?.k+(p.L.x|0)+","+(p.L.z|0));if(f?.k=="read")W.act();while(W.dlg())W.next()});out.push(JSON.stringify(W.st));
for(const k of W.cats){let n=0;while(W.st[k.i]<2&&n++<9){if(W.treats<1){Object.assign(me,{x:25,z:166});me.y=32;S(3);out.push("shop:"+W.find()?.k);W.act()}const ok=near(k,1.5);const f=W.find();if(f?.k=="pet"||f?.k=="treat")W.act();S(3);let t=0;while(k.go&&t++<900)S(1);if(n>7)out.push(k.o.n+" fail "+ok+" "+f?.k+" cell"+g.cell(k.x,k.z)+" "+[k.x|0,k.z|0,k.y.toFixed(1),me.y.toFixed(1)])}out.push(k.o.n+":"+W.st[k.i]+" in "+n)}
return out.join("\\n")'''),
('_h','''const W=g.W,me=W.me,S=n=>{for(let i=0;i<n;i++)W.update(.033,g.K)};Object.assign(me,{x:-20,z:226});me.y=32;for(const k of W.cats){k.x=me.x;k.z=me.z}W.yaw=me.h=-1.1;g.K.KeyW=1;S(150);g.K.KeyW=0;const a=JSON.stringify(W.st)+[me.x|0,me.z|0];S(300);return a+" -> "+W.cats.map(k=>k.o.n+" "+Math.hypot(k.x-k.seat?.[0],k.z-k.seat?.[2]).toFixed(1)+" dy"+(k.y-k.seat?.[1]).toFixed(1)).join("; ")'''),
('w7','const W=g.W;W.yaw=1.2;for(let i=0;i<4;i++)g.sim(.033);g.render()'),
('w8','const W=g.W;W.book();g.render()'),
('_walls','''const W=g.W,me=W.me,bad=[];for(const id in g.big){const b=g.big[id],st=b.d?.st;if(st=="canopy"||st=="shed")continue;const R=Math.max(...b.P.map(p=>Math.hypot(p[0]-b.x,p[1]-b.z)))+4;if(+id>120&&+id%3)continue;let n=0;for(let a=.2;a<6.2;a+=1.05){me.x=b.x+Math.sin(a)*R;me.z=b.z+Math.cos(a)*R;if(g.cell(me.x,me.z)&128)continue;me.y=g.height(me.x,me.z);me.over=0;W.yaw=a+Math.PI;me.h=W.yaw;g.K.KeyW=1;for(let i=0;i<70;i++){W.yaw=a+Math.PI;W.update(.045,g.K)}const d=Math.hypot(me.x-b.x,me.z-b.z);if(d<2.5)n++}if(n)bad.push(id+" "+st+" x"+n+" "+[b.x|0,b.z|0])}g.K.KeyW=0;return bad.join(" | ")||"none"''')],1100,620)
