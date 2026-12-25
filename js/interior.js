/* Shop interiors. Behind every pane a small room is ray-traced in the fragment shader; what stands in it depends on the kind of shop,
   so a florist, a restaurant and a hairdresser look different from the street, with true parallax while driving past. */
export const KIND = { mixed: 0, pizza: 1, gym: 2, food: 3, clothes: 4, salon: 5, flowers: 6, office: 7, display: 8 };
export const ROOM = `
float ih(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float bx(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return step(max(d.x,d.y),0.);}
vec3 cloth(float r){return r<.2?vec3(.78,.74,.68):r<.38?vec3(.12,.13,.16):r<.55?vec3(.45,.36,.28):r<.7?vec3(.27,.34,.42):r<.85?vec3(.62,.6,.56):vec3(.5,.22,.2);}
vec3 bloom3(float r){return r<.25?vec3(.95,.35,.45):r<.45?vec3(.98,.8,.3):r<.65?vec3(.95,.93,.88):r<.8?vec3(.7,.4,.75):vec3(.95,.5,.2);}
/* people, standing or sitting */
void person(inout vec3 c,vec2 m,float x,float seat,float r){vec2 q=vec2(m.x-x,m.y+seat);float b=bx(q,vec2(0.,1.12),vec2(.19-.05*abs(q.y-1.2),.36))+bx(q,vec2(0.,.4),vec2(.13,.4))+step(length((q-vec2(0.,1.62))*vec2(1.,.84)),.105);vec3 s=q.y>1.5?vec3(.6,.43,.34):q.y>.78?cloth(fract(r*7.7)):vec3(.1,.11,.14);if(q.y>1.66)s=mix(vec3(.12,.08,.05),vec3(.5,.36,.2),step(.6,fract(r*5.1)));c=mix(c,s,min(b,1.));}
/* furniture standing at depth layer k (0 near the window, 1 further in) */
void layer(inout vec3 c,vec2 m,float T,float sd,float k){float h=ih(vec2(sd*17.,k+T));
if(T<3.5){ // restaurant and cafe: tables with people, a bar further in
 if(k<.5){float u=mod(m.x+h,2.)-1.;c=mix(c,vec3(.3,.2,.13),bx(vec2(u,m.y),vec2(0.,.75),vec2(.42,.022))+bx(vec2(u,m.y),vec2(0.,.37),vec2(.025,.37)));c=mix(c,vec3(.13,.1,.08),bx(vec2(abs(u),m.y),vec2(.66,.68),vec2(.03,.24))+bx(vec2(abs(u),m.y),vec2(.56,.46),vec2(.12,.025))+bx(vec2(abs(u),m.y),vec2(.5,.22),vec2(.015,.22)));c=mix(c,vec3(1.5,1.1,.6),step(length(vec2(u,m.y-.83)),.035));if(h>.35)person(c,m,1.+h*1.7,.42,h);}
 else{float a=bx(m,vec2(2.1+h*.5,.56),vec2(1.35,.56));c=mix(c,mix(vec3(.2,.27,.25),vec3(.33,.2,.12),step(.5,h))*(.8+.25*step(.12,fract(m.x*3.))),a);c=mix(c,vec3(.8,.76,.7),bx(m,vec2(2.1+h*.5,1.13),vec2(1.4,.025)));if(m.y>1.1)person(c,m,1.7+h*1.1,0.,h+.2);}}
else if(T<4.5){ // clothes: rails with garments, a mannequin, a low table
 if(k<.5){person(c,m,.7+h*2.4,0.,h);float x=2.9-h*1.6;c=mix(c,vec3(.62,.48,.34),bx(m,vec2(x,.45),vec2(.5,.03))+bx(vec2(abs(m.x-x),m.y),vec2(.44,.22),vec2(.02,.22)));float i=floor((m.x-x+.45)/.22);c=mix(c,cloth(ih(vec2(i,sd*9.))),bx(m,vec2(x,.53),vec2(.42,.05))*step(.1,fract((m.x-x+.45)/.22)));}
 else{float x=1.1+h*.6;for(int j=0;j<2;j++){float X=x+float(j)*1.75;float g=floor((m.x-X)/.085),l=.62+.2*ih(vec2(g,sd+3.));c=mix(c,vec3(.1),bx(m,vec2(X,1.62),vec2(.62,.012))+bx(vec2(abs(m.x-X),m.y),vec2(.6,.8),vec2(.012,.8)));c=mix(c,cloth(ih(vec2(floor(g/3.),sd*5.+float(j))))*(.75+.4*fract((m.x-X)/.085)),step(abs(m.x-X),.56)*step(1.56-l,m.y)*step(m.y,1.57));}}}
else if(T<5.5){ // hairdresser and clinic: chairs in front of lit mirrors
 float u=mod(m.x+h,1.55)-.77;if(k<.5){c=mix(c,vec3(.08,.08,.09),bx(vec2(u,m.y),vec2(0.,.58),vec2(.26,.08))+bx(vec2(u,m.y),vec2(.0,.92),vec2(.22,.26))+bx(vec2(u,m.y),vec2(0.,.27),vec2(.035,.25))+bx(vec2(u,m.y),vec2(0.,.03),vec2(.24,.03)));if(h>.4)person(c,m,1.2+h,.0,h);}
 else c=mix(c,vec3(.86,.83,.78),bx(m,vec2(2.,.82),vec2(1.9,.03)));}
else if(T<6.5){ // florist: tiers of buckets, blooms and greenery
 float t=k<.5?.0:.45;float i=floor(m.x/.3);float r=ih(vec2(i,sd*3.+k));float top=.95+t+.35*r;c=mix(c,vec3(.36,.26,.18),step(m.y,t));c=mix(c,mix(vec3(.45,.47,.48),vec3(.66,.4,.28),step(.7,r)),bx(vec2(fract(m.x/.3)*.3-.15,m.y),vec2(0.,t+.18),vec2(.11,.18)));
 if(m.y>t+.34&&m.y<top){vec2 g=floor(m/vec2(.055,.055));float n=ih(g+k*7.);vec2 f=fract(m/vec2(.055))-.5;c=mix(vec3(.12,.28,.1)*(.6+.9*n),bloom3(r)*(.7+.5*n),step(.45,n)*step(length(f),.5)*smoothstep(t+.45,top-.1,m.y));}
 float hang=2.75-.75*ih(vec2(floor(m.x/.16),sd));if(k>.5&&m.y>hang&&m.y<2.95)c=vec3(.14,.3,.12)*(.6+.8*ih(floor(m*18.)));if(k<.5&&h>.5)person(c,m,3.1,0.,h);}
else if(T<7.5){ // bank, architect, estate agent: desks, screens, plants
 float x=1.35+h;if(k<.5){c=mix(c,vec3(.86,.83,.78),bx(m,vec2(x,.73),vec2(.78,.025)));c=mix(c,vec3(.3),bx(vec2(abs(m.x-x),m.y),vec2(.72,.36),vec2(.02,.36)));c=mix(c,vec3(.05,.06,.07),bx(m,vec2(x-.1,1.02),vec2(.3,.19))+bx(m,vec2(x-.1,.79),vec2(.03,.05)));person(c,m,x+.55,.32,h);float px=3.35;c=mix(c,vec3(.75,.73,.7),bx(m,vec2(px,.22),vec2(.16,.22)));vec2 q=m-vec2(px,.95);float a=atan(q.y,q.x);c=mix(c,vec3(.12,.27,.12),step(length(q),.5*(.62+.38*abs(sin(a*5.+sd*9.)))));}
 else{c=mix(c,vec3(.55,.6,.6),bx(m,vec2(2.6,.55),vec2(.9,.5))*.8);if(h>.5)person(c,m,2.+h,0.,h);}}
else{ // optician, pharmacy, deli: a glass counter
 if(k>.5){c=mix(c,vec3(.93,.93,.9),bx(m,vec2(2.,.5),vec2(1.3,.5)));c=mix(c,vec3(.75,.88,.9),bx(m,vec2(2.,.82),vec2(1.22,.13)));person(c,m,1.6+h*.9,0.,h);}
 else if(h>.45)person(c,m,.8+h*2.,0.,h);}}
vec3 room(vec2 f,vec3 rd,float sd,float kind){vec3 sz=vec3(4.,3.5,5.6),p=vec3(f*sz.xy,0.);rd.z=max(rd.z,.02);
float T=kind;if(kind<.5){float r=fract(sd*13.7);T=r<.3?4.:r<.55?7.:r<.75?5.:r<.9?3.:8.;}
float tx=abs((rd.x>0.?sz.x:0.)-p.x)/max(abs(rd.x),1e-4),ty=abs((rd.y>0.?sz.y:0.)-p.y)/max(abs(rd.y),1e-4),tz=sz.z/rd.z,t=min(tx,min(ty,tz));vec3 h=p+rd*t,c;float s2=fract(sd*3.3);
vec3 wall=T<1.5?vec3(.30,.10,.42):T<2.5?vec3(.42,.46,.47):T<3.5?mix(vec3(.30,.20,.15),vec3(.24,.30,.28),step(.5,s2)):T<4.5?mix(vec3(.60,.56,.50),vec3(.42,.38,.35),step(.6,s2)):T<5.5?mix(vec3(.62,.57,.54),vec3(.34,.36,.38),step(.65,s2)):T<6.5?vec3(.40,.42,.36):vec3(.58,.57,.53);
bool back=t==tz;
if(t==ty){if(rd.y>0.){vec2 q=abs(fract(h.xz/vec2(1.33,1.5))-.5);c=(T<3.5&&T>2.5?vec3(.16):vec3(.6))+vec3(3.,2.6,2.)*step(q.x,T<3.5?.035:.09)*step(q.y,T<3.5?.05:.3);}else{c=T>4.5&&T<8.?vec3(.52,.5,.47)*(.93+.07*step(.03,fract(h.x*1.6))*step(.03,fract(h.z*1.6))):mix(vec3(.34,.23,.15),vec3(.48,.34,.23),ih(floor(h.xz*vec2(6.,1.2))));if(T<1.5)c=mix(vec3(.75),vec3(.12),mod(floor(h.x*2.5)+floor(h.z*2.5),2.));else if(T<2.5)c=vec3(.09,.1,.11);}}
else{float u=back?h.x:h.z;c=wall;
if(T<1.5){if(back){float m=step(abs(h.x-1.35),1.05)*step(abs(h.y-2.45),.42);c=mix(c,mix(vec3(.05,.03,.07),vec3(2.4,2.1,1.5),step(.55,ih(floor(vec2(h.x*15.,h.y*8.))))*step(.3,fract(h.y*8.))),m);float o=length((h.xy-vec2(3.1,1.25))*vec2(1.,1.25));c=mix(c,vec3(.45,.22,.15),step(o,.72)*step(.95,h.y));c=mix(c,vec3(5.,1.7,.35)*(1.2-o*1.4),step(o,.45)*step(1.,h.y));}}
else if(T<2.5){c=mix(c,vec3(.2,.24,.26),step(.5,fract(u/1.4)));c+=vec3(1.6)*step(abs(fract(u/2.8)-.5),.012);}
else if(T<3.5){c*=.85+.2*step(.06,fract(u/.42));if(back){float m=bx(h.xy,vec2(1.15,1.95),vec2(.72,.5));c=mix(c,vec3(.05,.055,.05),m);float ln=step(.6,fract(h.y*9.))*step(.35,ih(floor(vec2(h.x*9.,h.y*9.))+sd))*step(abs(h.x-1.15),.58);c=mix(c,vec3(.75,.72,.62),ln*m*.8);float n=bx(h.xy,vec2(3.05,1.95),vec2(.62,.02));c=mix(c,vec3(.5,.34,.2),n);float i=floor(h.x/.27);vec2 q=vec2(fract(h.x/.27)*.27-.135,h.y-1.97);float r=ih(vec2(i,sd));float bt=step(abs(h.x-3.05),.55)*(bx(q,vec2(0.,.13),vec2(.045,.13))+bx(q,vec2(0.,.31),vec2(.016,.07)));c=mix(c,r<.5?vec3(.1,.22,.12):vec3(.4,.22,.06),min(bt,1.)*step(.25,r));}else{float a=bx(vec2(mod(u,1.8),h.y),vec2(.9,1.8),vec2(.34,.44));c=mix(c,vec3(.72,.6,.42),a);c=mix(c,vec3(.32,.36,.33),bx(vec2(mod(u,1.8),h.y),vec2(.9,1.8),vec2(.27,.37)));}}
else if(T<4.5){if(back){float a=bx(h.xy,vec2(3.05,1.15),vec2(.5,1.05));c=mix(c,vec3(.32,.28,.27)*(.75+.35*sin(h.x*42.)*.5+.2),a);float s=bx(h.xy,vec2(1.2,1.95),vec2(.95,.02))+bx(h.xy,vec2(1.2,1.5),vec2(.95,.02));c=mix(c,vec3(.55,.42,.3),s);float i=floor(h.x/.38),n=ih(vec2(i,sd));vec2 q=vec2(fract(h.x/.38)*.38-.19,h.y);if(abs(h.x-1.2)<.9)c=mix(c,cloth(n),(bx(q,vec2(0.,1.58),vec2(.13,.06))+bx(q,vec2(0.,2.05),vec2(.09,.08)))*step(.3,n));}}
else if(T<5.5){float m=mod(u,1.55)-.77;float a=bx(vec2(m,h.y),vec2(0.,1.65),vec2(.4,.62));c=mix(c,vec3(2.4,2.1,1.7),a);c=mix(c,vec3(.55,.62,.64)+.18*sin(h.y*3.+m*4.),bx(vec2(m,h.y),vec2(0.,1.65),vec2(.355,.575)));c=mix(c,vec3(.6,.47,.35),bx(vec2(m,h.y),vec2(0.,.86),vec2(.5,.03)));}
else if(T<6.5){c*=.85+.15*step(.07,fract(h.y/.2));if(back){float n=ih(floor(h.xy*vec2(9.,9.)));if(h.y<2.3&&n>.25)c=mix(vec3(.1,.25,.1),bloom3(ih(vec2(floor(h.x/.6),sd))),step(.72,n))*(.6+.6*n);}}
else if(T<7.5){c=mix(c,mix(vec3(.12,.22,.4),vec3(.62,.48,.3),step(.5,s2)),step(back?abs(h.x-1.1):9.,.75)*step(h.y,2.7));if(back)c=mix(c,vec3(.9),bx(h.xy,vec2(1.1,1.9),vec2(.4,.09)));else{float a=bx(vec2(mod(u,2.2),h.y),vec2(1.1,1.7),vec2(.5,.36));c=mix(c,mix(vec3(.35,.45,.5),vec3(.75,.65,.5),fract(sd*5.)),a);}}
else{float col=fract(u/1.7),on=step(.14,col)*step(col,.86)*step(1.15,h.y)*step(h.y,2.25);c=mix(c,vec3(1.2,1.15,1.05),on);float sh=step(abs(h.y-1.7),.018);c=mix(c,vec3(.6,.55,.48),on*sh);float i=floor(u/.42);vec2 q=vec2(fract(u/.42)-.5,h.y<1.7?h.y-1.17:h.y-1.72);float n=ih(vec2(i,step(1.7,h.y)+sd));c=mix(c,mix(vec3(.25,.4,.45),vec3(.75,.6,.5),n),on*step(length((q-vec2(0.,.12))*vec2(.42,1.)),.09+.05*n)*step(.3,n));c=mix(c,vec3(.5,.62,.6),step(h.y,.95)*.6);}
c*=.78+.42*smoothstep(.2,3.4,h.y);}
c*=1.1-.085*h.z;
if(T<2.5){float t2=2.6/rd.z;if(t2<t){vec3 m=p+rd*t2;float a=step(m.y,1.08)*step(.5+sd*.8,m.x)*step(m.x,2.7+sd*.8);vec3 k=vec3(.55,.22,.75);if(T>1.5){vec2 q=vec2(fract(m.x/1.33)*1.33-.66,m.y);a=min(1.,step(abs(q.x),.36)*step(q.y,.22)+step(abs(abs(q.x)-.33),.03)*step(q.y,1.15)+step(abs(q.x),.35)*step(abs(q.y-1.2),.09));k=vec3(.05);}c=mix(c,m.y>1.02&&T<1.5?vec3(.95,.9,.82):k*(.7+.3*step(.08,fract(m.x*2.2))),a);if(ih(vec2(sd,4.))<.7&&(T>1.5||m.y>1.08))person(c,m.xy,1.2+fract(sd*8.)*1.4,0.,sd);}}
else{float t4=4.3/rd.z;if(t4<t){vec3 m=p+rd*t4;layer(c,m.xy,T,sd,1.);}float t2=1.9/rd.z;if(t2<t){vec3 m=p+rd*t2;layer(c,m.xy,T,sd,0.);}}
float t3=1.25/rd.z;if(t3<t&&(T<3.5||T>6.5||T<1.5)){vec3 m=p+rd*t3;float x=abs(fract(m.x/1.33)-.5)*1.33,y=m.y-(T>2.5&&T<3.5?2.35:2.6);c=mix(c,vec3(.06),step(x,.008)*step(0.,y));float d=length(vec2(x,y));c+=vec3(1.3,.85,.45)*exp(-d*7.)*.6;c=mix(c,vec3(.07),step(abs(y-.06),.07)*step(x,.13-.9*max(0.,y-.02)));c=mix(c,vec3(8.,5.6,3.2),step(d,.055));}
return c;}`;
