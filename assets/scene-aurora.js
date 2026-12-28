/* ═══════════════════════════════════════════════════════════════
   JOEY — PROJECT AURORA, THE WAY DOWN
   The page starts at the watch tower under the aurora. Once the
   first fourteen days are told, the camera goes underground: control
   room, gate hall, power, living quarters, ice, and a frozen lake.
   Every room is a real box seen in real perspective. No pictures.
   Used by world.js on <body data-world="arctic">.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var N = 9;             /* rooms in the shader */

  /* the sky: soft, so it is drawn small and stretched */
  var SKY = [
    'uniform float u_d,u_g;',
    'float tri(float x){return abs(fract(x)-.5);}',
    'float curtain(vec2 p,float t){float w=fbm(p*vec2(.55,.35)+vec2(t*.05,0.));float x=p.x+w*2.3+sin(p.y*.8+t*.08)*.5;float f=pow(1.-tri(x*.55)*2.,7.);return f*(.5+.5*vnoise(vec2(x*9.,p.y*.6+t*.3)));}',
    'vec3 aurora(vec3 rd,float t){vec3 c=vec3(0.);float h=hash(gl_FragCoord.xy+fract(t));for(int i=0;i<20;i++){float k=(float(i)+.5+(h-.5)*.7)/20.;float z=(.75+k*1.5)/(max(rd.y,.0)+.13);vec2 p=vec2(rd.x*z*.72+u_y*.05,z*.55);',
    ' float a=curtain(p,t);vec3 lo=vec3(.05,.95,.72),mi=vec3(.12,.62,.95),hi=vec3(.42,.26,.95);vec3 cc=mix(mix(lo,mi,ss(.1,.55,k)),hi,ss(.5,1.,k));c+=cc*a*pow(1.-k,1.5)*exp(-z*.14);}return c*.299;}',
    'void main(){vec2 p=(gl_FragCoord.xy-.5*u_res)/u_res.y;p.x+=(u_m.x-.5)*.05;float t=u_t;float y=p.y-(u_d-u_g);',
    ' if(y<-.2){gl_FragColor=vec4(.003,.012,.018,1.);return;}',
    ' vec3 rd=normalize(vec3(p.x,y*.95+.02,1.));vec3 col=mix(vec3(.004,.040,.060),vec3(.002,.008,.024),ss(0.,1.,y));col+=aurora(rd,t);col+=vec3(.01,.15,.17)*exp(-max(y,0.)*4.5)*.7;',
    ' col=1.-exp(-col*1.15);gl_FragColor=vec4(col*u_in,1.);}'
  ].join('\n');

  /* Everything on the ground and under it is a small program of its own. Each is built on the side while you read,
     the ones near you first, and each draws only its own rectangle. One big program froze the page while it was built. */
  var TOOLS = [
    'uniform float u_d,u_k,u_asp,u_dn,u_g,u_fd;uniform vec4 u_r,u_tb;uniform sampler2D u_tw;',
    'float px;',
    'float in_(float d,float w){return 1.-ss(-w,w,d);}',
    'float bx(vec2 p,vec2 b){vec2 q=abs(p)-b;return max(q.x,q.y);}',
    'float cell(float x,float w){return (fract(x/w+.5)-.5)*w;}',
    'float ridge(float x){return 1.-abs(vnoise(vec2(x,3.))*2.-1.);}',
    /* somebody standing or sitting, h tall, feet at 0 */
    'float seg(vec2 p,vec2 a,vec2 b,float r){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.))-r;}',
    'float man(vec2 p,float h){p/=h;vec2 q=vec2(abs(p.x),p.y);float d=length((p-vec2(0.,.915))*vec2(1.18,1.))-.080;d=min(d,seg(p,vec2(0.,.78),vec2(0.,.88),.036));d=min(d,seg(q,vec2(0.,.765),vec2(.098,.752),.048));d=min(d,max(q.x-mix(.088,.140,ss(.45,.76,p.y)),abs(p.y-.60)-.17));',
    ' d=min(d,seg(q,vec2(.128,.745),vec2(.158,.57),.036));d=min(d,seg(q,vec2(.158,.57),vec2(.140,.43),.030));d=min(d,seg(q,vec2(.052,.46),vec2(.070,.03),.050));return d*h;}',
    'vec3 lit(vec3 c,float m,float y,vec3 k,float w){c=mix(c,vec3(.004,.010,.014),in_(m,w));return c+k*in_(m,w)*ss(-.010,.001,m)*(.15+.85*ss(.25,.9,y));}',
    'float cracks(vec2 p){vec2 i=floor(p),f=fract(p);float a=8.,b=8.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 o=vec2(hash(i+g),hash(i+g+37.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}',

    'float ground(float X){return u_g-.050*exp(-pow((X-u_tb.x)/.34,2.))+.030*(fbm(vec2(X*2.1,1.))-.5)-.012*vnoise(vec2(X*9.,4.));}',
    'float wide(){return min(max(u_asp*.5-.045,.30),1.18);}',
    'float shade(vec2 p){return (1.-ss(.55,1.35,length(p*vec2(.62,1.)))*.38)*u_k;}'
  ].join('\n');
  var START = 'void main(){vec2 p=(gl_FragCoord.xy-.5*u_res)/u_res.y;px=.75/u_res.y;float cx=(u_m.x-.5)*.34,d=u_d,X=p.x,Y=u_d-p.y;';

  /* above the snow line: mountains, two of them, then the tower */
  var SURF = [START,
    ' float G=u_g;vec3 c=vec3(0.);float al=0.;if(Y>=ground(X)-.003)discard;',
    '  if(Y>G-.46)for(int k=0;k<2;k++){float fk=float(k),s=k==0?.55:.8;float mx=X*(1.5+fk*1.0)+fk*9.+(u_m.x-.5)*(.05+.05*fk);float r=0.,am=.5,fr=1.6;for(int j=0;j<5;j++){r+=am*ridge(mx*fr+float(j)*3.7);am*=.5;fr*=2.1;}float hh=(k==0?.27:.15)*r*r*1.25;float my=G-.0-hh*(.7+.5*vnoise(vec2(mx*.5,9.)))+(d*(1.-s))*.0;float in1=ss(-px,px,Y-my);if(in1<=0.)continue;',
    '   float sh=ridge(mx*7.+Y*16.)*.5+ridge(mx*17.-Y*30.)*.5;float dp=(Y-my)/max(hh,.01);vec3 mc=mix(vec3(.030,.110,.140),vec3(.008,.034,.050),fk);mc+=vec3(.12,.42,.44)*pow(sh,3.)*(1.-ss(.0,.75,dp))*(k==0?.35:.5);mc=mix(mc,vec3(.020,.105,.125),ss(.35,1.,dp)*.8);c=mix(c,mc,in1);al=max(al,in1);}',
    '  vec2 tu=(vec2(X-u_tb.x,G-.046-Y))/u_tb.zw+vec2(.5,0.);if(tu.x>0.&&tu.x<1.&&tu.y>0.&&tu.y<1.){vec4 t=texture2D(u_tw,vec2(tu.x,1.-tu.y));c=c*(1.-t.a)+t.rgb;al=al+(1.-al)*t.a;}{float bl=ss(.7,1.,sin(u_t*2.1));vec2 bq=(tu-vec2(.4995,.987))*u_tb.zw;float bd=length(bq),g=(exp(-bd*70.)+exp(-bd*20.)*.30)*bl*ss(.20,.10,bd);c+=vec3(1.,.16,.14)*g;al=max(al,g*.5);}',
    ' gl_FragColor=vec4(c*u_k,al);}'
  ].join('\n');

  /* snow, then ice, then rock, with buried lights deep in it */
  var ROCK = [
    'vec3 rock(vec2 q,float dep){float w=fbm(q*vec2(1.6,2.4)+3.)*.16+vnoise(q*vec2(7.,3.))*.018;float y=(q.y+w)*11.;float b=floor(y),f=fract(y);float h=hash1(b*1.7),g=vnoise(vec2(q.x*(6.+h*10.)+b*9.,b));vec2 gq=mat2(.80,.60,-.60,.80)*q;float gr=fbm(gq*vec2(34.,52.))*.7+fbm(gq.yx*vec2(120.,75.))*.5;',
    ' vec3 ice=mix(vec3(.045,.175,.210),vec3(.130,.360,.400),h*.55+g*.45),rk=mix(vec3(.020,.046,.058),vec3(.070,.118,.134),h*.6+g*.4);vec3 c=mix(ice,rk,ss(.06,.55,dep+(g-.5)*.25));c*=.72+.42*gr;c*=1.-ss(.90,1.,f)*.45;c+=vec3(.20,.42,.45)*ss(.10,.0,f)*.13;',
    ' float cr=cracks(vec2(q.x*2.6,q.y*4.6)+w*4.);c*=1.-ss(.045,.0,cr)*.38;c+=vec3(.25,.85,.90)*ss(.030,.0,cr)*step(.60,hash1(b+floor(q.x*1.7)))*.30*(1.-ss(.6,2.6,dep)*.5);return c;}',
    START,
    ' float gy=ground(X);if(Y<gy-.003)discard;float dep=Y-gy;vec3 gr=rock(vec2(X,Y),dep-.10);float sn=1.-ss(.012,.075+.035*vnoise(vec2(X*7.,2.)),dep);vec3 snow=mix(vec3(.16,.40,.44),vec3(.055,.17,.21),ss(0.,.07,dep))*(.75+.5*vnoise(vec2(X*26.,Y*60.)));snow+=vec3(.35,.9,.9)*ss(.006,0.,dep)*.35;snow+=vec3(.75,.12,.10)*exp(-pow((X-u_tb.x)*4.4,2.))*.10*ss(.05,.0,dep);gr=mix(gr,snow,sn);gr*=mix(1.,.72,ss(.15,1.6,dep));',
    ' vec2 lq=vec2(X*3.3,Y*3.3);vec2 li=floor(lq);float lh=hash(li);vec2 lf=fract(lq)-.5-(vec2(lh,fract(lh*13.))-.5)*.5;gr+=vec3(.25,.85,.9)*step(.90,lh)*ss(.25,.8,dep)*(ss(.020,.004,length(lf))*.9+exp(-length(lf)*9.)*.12)*(.6+.4*sin(u_t*1.3+lh*60.));',
    ' gl_FragColor=vec4(gr*shade(p),1.);}'
  ].join('\n');

  /* a room: a real box in real perspective, lamps in the ceiling and what they do to it */
  var ROOM_A = [
    'vec3 room(vec4 f,vec2 p,float cx,float W,float d){',
    ' float top=f.x,bot=f.y,D=f.w,h=bot-top;float zy=p.y>0.?(d-top)/max(p.y,1e-4):(bot-d)/max(-p.y,1e-4);float dx=p.x-cx;float zx=(W*sign(dx)-cx)/(abs(dx)<1e-4?1e-4:dx);',
    ' float z=min(min(zy,zx),D);float su=z==D?0.:(z==zx?3.:(p.y>0.?2.:1.));vec3 P=vec3(cx+dx*z,(bot-(d-p.y*z)),z);vec2 b=vec2(cx+dx*D,bot-(d-p.y*D));',
    ' vec3 key=KEY;float gr=fbm(P.xy*vec2(5.,7.)+P.z*3.);vec3 wall=vec3(.036,.066,.080)*(.75+.5*gr);vec3 c=wall*1.35;',
    ' float lx=cell(P.x+.45,.9),lamp=0.;float fall=exp(-abs(lx)*2.6);',
    ' if(su==2.){float a=in_(max(abs(lx)-.27,abs(P.z-1.42)-.045),px*2.)+in_(max(abs(lx)-.27,abs(P.z-1.95)-.05),px*3.)*.8;c=wall*.8+key*fall*.10;c+=mix(key,vec3(1.),.55)*a*1.25+key*exp(-abs(P.z-1.7)*4.)*fall*.10;float pipe=in_(abs(abs(P.z-1.68)-.07)-.022,px*3.);c=mix(c,vec3(.05,.09,.105)*(1.+fall),pipe*.8);}',
    ' if(su==1.){float wet=vnoise(vec2(P.x*7.,P.z*16.));c=wall*.75+key*(.25+fall)*.20*(.4+wet);c+=key*exp(-abs(P.z-D)*3.)*.18*(.5+wet);float sm=in_(abs(cell(P.x,.6))-.004*P.z,px*2.);c*=1.-sm*.55;}',
    ' if(su==3.){float v=P.y/h;c=wall*(.8+.9*v)+key*exp(-(1.-v)*2.0)*.17;float rb=in_(abs(cell(P.z,.34))-.018,px*2.);c=mix(c,vec3(.018,.036,.044),rb*.7);}',
    ' if(su==0.){float v=P.y/h;c=wall*(.62+.5*v)+key*(.25+fall)*ss(-.1,1.,v)*.20;float sm=in_(min(abs(cell(P.x+.225,.45)),abs(P.y-h*.32))-.004,px*D);c*=1.-sm*.6;}'
  ].join('\n');
  /* corners get dark, air gets thick. Around it the cut edge: poured concrete with a bright lip */
  var ROOM_B = [
    ' float ao=ss(0.,.16,P.y)*ss(0.,.13,h-P.y);ao=mix(ao,1.,su==1.||su==2.?1.:0.);float e=su==1.||su==2.?ss(0.,.28,D-P.z)*.5+.5:1.;c*=mix(.55,1.,ao)*e;c=mix(c,key*.10+vec3(.010,.024,.030),(1.-exp(-(z-1.)*.34))*.55);',
    ' return c;}',
    START,
    ' vec4 f=u_r;float W=wide(),o=max(max(f.x-Y,Y-f.y),abs(X)-W),A=in_(o,px);vec3 c=vec3(0.);if(A>0.)c=room(f,p,cx,W,d)*A;',
    ' float ed=in_(max(o-.034,-o),px);vec3 ec=vec3(.052,.088,.100)*(.7+.6*vnoise(vec2(X*40.,Y*40.)));c=mix(c,ec,ed);A=mix(A,1.,ed);c+=vec3(.35,.95,.95)*in_(abs(o-.001)-.0012,px)*.42;float sh=1.-in_(max(o-.060,-(o-.034)),px*6.)*.45;c*=sh;A=1.-(1.-A)*sh;',
    ' gl_FragColor=vec4(c*shade(p),A)*u_fd;}'
  ].join('\n');
  var ROOMS = [
    /* control room: a wall of screens, a row of desks, three people on shift */
    ['vec3(.20,.85,.95)', [
    ' ',
    '  if(su==0.){vec2 g=vec2(cell(b.x,.44),b.y-h*.60);float row=step(0.,g.y);vec2 q=vec2(g.x,abs(g.y)-.118);float s=in_(bx(q,vec2(.196,.098)),px*D),bz=in_(bx(q,vec2(.207,.109)),px*D);float id=hash(vec2(floor(b.x/.44+.5),row+3.));',
    '   vec2 k=(q+vec2(.196,.098))/vec2(.392,.196);float wv=.5+.24*sin(k.x*(9.+id*12.)+u_t*(.5+id)+id*20.)*sin(k.x*4.+id*9.);float ln=in_(abs(k.y-wv)-.018,.03);float txt=step(.52,hash(vec2(floor(k.x*18.),floor(k.y*8.)+floor(u_t*.25+id*9.))))*step(abs(fract(k.y*8.)-.5),.26)*step(.08,k.x)*step(k.x,.92);',
    '   vec3 sc=mix(vec3(.02,.13,.16),vec3(.03,.22,.25),k.y);sc+=(id>.45?ln*vec3(.4,1.,.95)*.9:txt*vec3(.18,.62,.66)*.8);if(id>.86)sc=mix(sc,sc.gbr*vec3(2.2,.5,.6),.8);sc*=.92+.08*sin(k.y*130.);c=mix(c,vec3(.008,.018,.022),bz);c=mix(c,sc*1.25,s);c+=key*exp(-max(bx(q,vec2(.2,.1)),0.)*16.)*.10*(1.-bz);}',
    '  if(z>1.62){vec2 a=vec2(cx+dx*1.62,bot-(d-p.y*1.62));float m=man(a-vec2(-.62,.0),.40);m=min(m,man(a-vec2(.30,.0),.42));m=min(m,man(vec2(-1.,1.)*(a-vec2(.62,.0)),.39));c=lit(c,m,a.y/.40,key*.55,px*1.6);}',
    '  if(z>1.3){vec2 a=vec2(cx+dx*1.3,bot-(d-p.y*1.3));vec2 q=vec2(cell(a.x,.62),a.y);float dk=max(abs(q.x)-.27,max(q.y-.135,-q.y));float tp=max(abs(q.x)-.285,abs(q.y-.142)-.010);float mo=bx(q-vec2(-.17,.190),vec2(.058,.034));mo=min(mo,bx(q-vec2(.16,.196),vec2(.070,.040)));float k=in_(min(min(dk,tp),mo),px*1.3);c=mix(c,vec3(.010,.022,.027)*(1.+q.y*4.),k);c+=key*in_(abs(q.y-.153)-.0016,px)*step(abs(q.x),.285)*.5;c+=vec3(1.,.25,.22)*in_(length(q-vec2(.20,.10))-.006,px*2.)*(.5+.5*sin(u_t*3.));}'
    ].join('\n')],
    /* gate hall: the ring, the only thing that is brighter than the sky */
    ['vec3(.42,.78,1.)', [
    ' float R=h*.37;vec2 o=vec2(-W*.0,h*.47);',
    '  if(su==0.){vec2 q=b-o;float r=length(q),a=atan(q.y,q.x);float n=fbm(q*4.+vec2(u_t*.12,-u_t*.09)),n2=fbm(q*9.+n*3.-u_t*.2);float bolt=pow(1.-abs(n2*2.-1.),9.);vec3 pl=mix(vec3(.03,.20,.42),vec3(.22,.62,.95),n+.25*r/R)+vec3(.75,.95,1.)*bolt*.9;pl+=vec3(.6,.9,1.)*pow(r/R,7.)*.7;',
    '   float ring=in_(abs(r-R*1.13)-R*.13,px*D);float tk=ss(.30,.36,abs(fract(a/6.2832*36.)-.5));float ch=in_(max(abs(fract(a/6.2832*9.+.25)-.5)*r*.70-.035,abs(r-R*1.21)-R*.085),px*D);vec3 st=vec3(.030,.055,.075)*(1.+.8*gr)*(1.-tk*.35);st+=key*in_(abs(r-R*1.015)-.006,px*D)*1.2+key*in_(abs(r-R*1.25)-.003,px*D)*.5;st=mix(st,vec3(.75,.93,1.),ch*(.45+.55*ss(.4,1.,sin(u_t*.7-floor(a/6.2832*9.+.25)*.7))));',
    '   c+=key*exp(-max(r-R,0.)*3.)*.34;c=mix(c,st,ring);c=mix(c,pl,in_(r-R,px*D));',
    '   vec2 dq=vec2(abs(b.x)-W*.72,b.y-h*.31);float dr=in_(bx(dq,vec2(.19,h*.29)),px*D);float dl=in_(abs(bx(dq,vec2(.165,h*.265)))-.004,px*D);c=mix(c,vec3(.020,.040,.052)*(1.+gr),dr);c+=key*dl*.35+vec3(.9,.97,1.)*in_(bx(dq-vec2(0.,h*.33),vec2(.10,.012)),px*D)*.9+key*exp(-length(dq-vec2(0.,h*.26))*5.)*.25;}',
    '  if(su==1.){float gl=exp(-abs(P.x)*1.6)*exp(-(D-P.z)*.85);float rf=.35+.9*vnoise(vec2(P.x*16.+sin(P.z*30.)*.4,P.z*3.));c+=vec3(.32,.70,1.)*gl*rf*.75;float rail=in_(abs(abs(P.x)-.20*1.)-.010,px*2.);c=mix(c,vec3(.012,.026,.034),rail);c+=key*in_(abs(abs(P.x)-.215)-.002,px*2.)*.5;}',
    '  if(su==2.||su==3.)c+=vec3(.20,.50,.80)*exp(-length(vec2(P.x*.8,D-P.z))*1.3)*.32;',
    '  if(z>1.75){vec2 a=vec2(cx+dx*1.75,bot-(d-p.y*1.75));float m=min(man(a-vec2(-.40,0.),.36),man(vec2(-1.,1.)*(a-vec2(.47,0.)),.35));c=lit(c,m,a.y/.36,vec3(.5,.85,1.)*.8,px*1.75);}',
    '  if(z>1.22){vec2 a=vec2(cx+dx*1.22,bot-(d-p.y*1.22));float m=man(a-vec2(-W*.70,0.),.44);c=lit(c,m,a.y/.44,vec3(.45,.80,1.)*.7,px*1.2);float rl=min(abs(a.y-.16)-.004,min(abs(a.y-.10)-.0025,abs(cell(a.x,.24))-.004));c=mix(c,vec3(.020,.042,.055),in_(max(rl,a.y-.164),px)*step(abs(a.x),W*.55)*step(.20,abs(a.x))*.9);}'
    ].join('\n')],
    /* power: two rows of cells, charge climbing */
    ['vec3(.15,.95,.72)', [
    ' for(int k=0;k<2;k++){float zz=k==0?1.95:1.38;if(z<zz)continue;vec2 a=vec2(cx+dx*zz,bot-(d-p.y*zz));float w=k==0?.36:.46;float id=floor((a.x+(k==0?.18:.0))/w+.5);vec2 q=vec2(cell(a.x+(k==0?.18:.0),w),a.y);float r=w*.27;float cy=max(abs(q.x)-r,abs(q.y-h*.47)-h*.40);float sh=sqrt(max(1.-q.x*q.x/(r*r),0.));',
    '   vec3 m=vec3(.026,.052,.060)*(.25+1.1*sh);float win=in_(max(abs(q.x)-r*.52,abs(q.y-h*.47)-h*.30),px*zz);float up=fract(q.y*2.2-u_t*(.12+.1*hash1(id))+hash1(id*3.));float ch=ss(.0,.55,up)*ss(1.,.8,up);vec3 gl=mix(vec3(.01,.12,.10),key,ch)*(.35+.75*sh)*(.8+.2*sin(q.y*90.));m=mix(m,gl,win);float bnd=in_(abs(abs(q.y-h*.47)-h*.345)-.012,px*zz)*step(abs(q.x),r*1.0);m=mix(m,vec3(.08,.15,.16)*sh*1.4,bnd);',
    '   c+=key*exp(-max(cy,0.)*11.)*.10;c=mix(c,m*(k==0?.72:1.),in_(cy,px*zz));float cb=in_(abs(a.y-h*.925+.015*sin(a.x*13.))-.010,px*zz);c=mix(c,vec3(.015,.03,.035),cb);}'
    ].join('\n')],
    /* living quarters: the warm floor */
    ['vec3(1.,.66,.32)', [
    ' vec3 am=key;',
    '  if(su==0.){vec2 q=vec2(cell(b.x,.78),b.y-h*.52);float w=in_(bx(q,vec2(.20,.115)),px*D);vec3 nt=mix(vec3(.02,.10,.13),vec3(.05,.34,.34),fbm(vec2(b.x*2.,b.y*3.+u_t*.05)));nt*=1.-.8*in_(min(abs(q.x),abs(q.y))-.005,px*D);c=mix(c,vec3(.09,.055,.03),in_(bx(q,vec2(.215,.13)),px*D));c=mix(c,nt,w);c+=am*.085*(1.-w);}',
    '  c+=am*.035;for(int k=0;k<2;k++){float zz=k==0?1.85:1.36;if(z<zz)continue;vec2 a=vec2(cx+dx*zz,bot-(d-p.y*zz));float w=.92;vec2 q=vec2(cell(a.x+(k==0?.46:.0),w),a.y);float id=floor((a.x+(k==0?.46:.0))/w+.5);',
    '   vec2 l=q-vec2(0.,h*.74);float cone=ss(.0,-.55,l.y)*0.+(l.y<0.?exp(l.y*2.2)*ss(1.,.2,abs(l.x)/(.05-l.y*.62)):0.);c+=am*cone*.34;float cd=in_(max(abs(l.x)-.0022,-l.y),px*zz);float sd=in_(max(abs(l.x)-.055+l.y*.9,abs(l.y-.018)-.022),px*zz);c=mix(c,vec3(.02,.016,.012),max(cd,sd));c+=vec3(1.,.85,.6)*in_(length((l+vec2(0.,.004))*vec2(1.,2.4))-.036,px*zz)*1.1;',
    '   float m=1.;for(int j=0;j<4;j++){float fj=float(j);if(hash1(id*7.+fj+float(k)*3.)>.30)m=min(m,man((q-vec2(-.27+fj*.18,-.075))*vec2(1.,1.),.33+.02*fj*.5));}c=lit(c,m,q.y/.27,am*.75,px*zz);',
    '   float tb=min(max(abs(q.x)-.37,abs(q.y-.140)-.010),max(abs(abs(q.x)-.30)-.010,abs(q.y-.07)-.07));c=mix(c,vec3(.050,.034,.022),in_(tb,px*zz));c+=am*in_(abs(q.y-.151)-.0016,px*zz)*step(abs(q.x),.37)*.6;}'
    ].join('\n')],
    /* ice store: racks of drilled cores, blue light through them */
    ['vec3(.36,.82,1.)', [
    ' if(su<2.5){float cr=cracks(vec2(P.x*2.2,(su==1.?P.z:P.y)*3.)+7.);c=mix(c,vec3(.05,.20,.25)*(.6+gr),.7);c+=vec3(.45,.9,1.)*ss(.05,.0,cr)*.18;}c+=vec3(.04,.14,.17)*(.5+gr);if(z>1.5){vec2 a=vec2(cx+dx*1.5,bot-(d-p.y*1.5));vec2 q=vec2(cell(a.x,.20),a.y);float sf=in_(min(abs(cell(a.y+.02,h*.27))-.008,abs(cell(a.x+.4,.8))-.010),px*1.5);float id=hash(vec2(floor(a.x/.20+.5),floor(a.y/(h*.27))));vec2 k=vec2(q.x,cell(a.y+.02-h*.135,h*.27));float co=length(k)-.062;vec3 ic=mix(vec3(.05,.24,.30),vec3(.55,.95,1.),pow(max(1.-length(k-vec2(-.02,.025))/.075,0.),1.6));c=mix(c,ic*(.5+.8*id),in_(co,px*1.5)*step(a.y,h*.80));c=mix(c,vec3(.014,.030,.036),sf*step(a.y,h*.82));}'
    ].join('\n')]
  ];
  function room(i) { return ROOM_A.replace('KEY', ROOMS[i][0]) + '\n' + ROOMS[i][1] + '\n' + ROOM_B; }

  /* the last floor: a lake nobody has walked on */
  var LAKE = [
    'vec3 lake(vec4 f,vec2 p,float cx,float d){float top=f.x,bot=f.y;float dx=p.x-cx;vec3 far=vec3(.045,.225,.265);float by=(bot-d);float hz=0.;',
    ' vec3 c=mix(vec3(.020,.100,.130),far*1.55,exp(-abs(p.y+.02)*4.2));',
    /* back walls of the cave, layer after layer */
    ' for(int k=0;k<5;k++){float fk=float(k),zz=5.4-fk*1.02;float X=p.x*zz*.55+cx*(1.-zz)*.55+fk*3.1;float y0=(d-top+(zz-1.)*.17)/zz;float r1=fbm(vec2(X*1.3,2.+fk)),r2=vnoise(vec2(X*7.,fk)),r3=vnoise(vec2(X*19.,fk+5.));float spike=pow(max(r2-.30,0.)*1.43,2.2)*(.12+.03*fk)+pow(r3,4.)*.035;float roof=y0-(r1-.35)*(.16+.02*fk)-spike;',
    '  float sx=u_asp*.5*(.60+.115*fk)+.06*fk-(fbm(vec2(p.y*3.+fk*4.,9.))-.35)*.30;float s=max(ss(-px,px*1.6,p.y-roof),ss(-px,px*1.6,abs(p.x-.03*fk)-sx));vec3 rc=mix(far*.80,vec3(.008,.026,.036),fk/4.)*(.70+.7*fbm(vec2(X*2.,p.y*7.)));rc+=vec3(.12,.62,.68)*ss(.022,.0,p.y-roof)*(.24-.02*fk)*(.4+.6*r2);c=mix(c,rc,s);}',
    /* one shaft of daylight from the surface */
    ' float bmx=p.x-.30-(p.y-.2)*.10;float bm=ss(.16+(.5-p.y)*.10,.0,abs(bmx))*ss(-.75,.35,p.y+ (d-top)*0.);c+=vec3(.42,.92,.95)*bm*.30*(.7+.3*vnoise(vec2(bmx*34.,u_t*.2)));',
    /* the ice */
    ' float z=by/max(-p.y,1e-4);if(p.y<0.&&z>0.&&z<26.){vec2 q=vec2(cx+dx*z,z);float fog=exp(-z*.16);vec2 w=q*vec2(.62,.40)+vec2(fbm(q*.7),fbm(q*.6+9.))*.75;float a=cracks(w),b=cracks(w*3.3+9.);float fw=.006+z*.0045;float g=fbm(q*.55+vec2(u_t*.03,u_t*.02)),g2=fbm(q*1.6-u_t*.02+5.);vec3 deep=mix(vec3(.006,.050,.070),vec3(.03,.42,.44),ss(.38,.80,g))+vec3(.12,.22,.52)*ss(.5,.85,g2)*.35;',
    '  vec3 ic=deep*(.55+.5*vnoise(q*vec2(8.,5.)))+vec3(.65,1.,1.)*(ss(fw,0.,a)*.80+ss(fw*7.,0.,a)*.10+ss(fw*2.2,0.,b)*.15*vnoise(w*4.));ic+=vec3(.40,.85,.90)*pow(clamp(1.+p.y*2.2,0.,1.),5.)*.40;float sp=exp(-pow((q.x-.30*z-.0)*.75/ (1.+z*.10),2.));ic+=vec3(.55,.98,1.)*sp*(.10+.55*vnoise(vec2(q.x*9.,z*2.4)))*.55*ss(1.,3.5,z);ic*=1.-ss(.55,.9,fbm(q*2.3+3.))*.22;c=mix(far*1.15,ic,fog);}',
    /* one lantern out there, so you know how big it is */
    ' {float zz=5.4;vec2 a=vec2(cx+dx*zz-.62,(bot-(d-p.y*zz)));float m=man(a,.36);c=mix(c,vec3(.003,.010,.014),in_(m,px*zz));vec2 l=a-vec2(.105,.13);c+=vec3(1.,.68,.30)*(in_(length(l)-.016,px*zz)*1.4+exp(-length(l)*7.)*.42);if(a.y<0.)c+=vec3(1.,.62,.26)*exp(-abs(a.x-.105)*13.)*exp(a.y*2.6)*.34*(.4+vnoise(vec2(a.x*30.,a.y*22.)));}',
    ' for(int k=0;k<3;k++){float fk=float(k),sc=9.+fk*6.;vec2 q=p*sc+vec2(sin(u_t*.2+fk)*.5,u_t*(.5+fk*.2)-d*sc*.8);vec2 i=floor(q),fr=fract(q)-.5;float hh=hash(i+fk*7.);c+=vec3(.6,.95,1.)*ss(.05,.0,length(fr-(vec2(hh,fract(hh*17.))-.5)*.6))*step(.86,hh)*.35*(.25+bm*2.);}',
    ' return c;}',
    START,
    ' vec4 f=u_r;float e=f.x+.05*fbm(vec2(X*4.,2.))+.11*pow(vnoise(vec2(X*11.,6.)),3.);if(Y<e-.02)discard;float k=ss(-px,px*2.,Y-e);vec3 c=lake(f,p,cx,d)*k+vec3(.2,.8,.85)*ss(.010,.0,abs(Y-e))*.16;',
    ' gl_FragColor=vec4(c*shade(p),k)*u_fd;}'
  ].join('\n');

  /* the lift: one line through every floor, and you are in it. T is how much of the wall behind still shows */
  var LIFT = [START,
    ' float T=1.,G=u_g;vec3 c=vec3(0.);if(Y<G+.060||Y>u_dn)discard;',
    ' float q=X-(wide()-(u_asp<1.?.055:.12)),hw=u_asp<1.?.030:.050;float cp=in_(bx(vec2(q,Y-G-.072),vec2(hw+.022,.014)),px);float ins=in_(abs(q)-hw,px)*.80;T*=1.-.70*ins;c=vec3(.004,.012,.015)*ins;float v=cell(Y,.10);float br=abs(abs(v)*(hw/.05)-abs(q)*1.);float la=in_(min(abs(abs(q)-hw)-.0042,min(max(br-.0022,abs(q)-hw),max(abs(cell(Y+.05,.10))-.0026,abs(q)-hw))),px);c=mix(c,vec3(.070,.135,.152),la);T*=1.-la;c=mix(c,vec3(.085,.150,.166),cp);T*=1.-cp;',
    '  float cy=p.y+.02-clamp(u_v,-2.,2.)*.018;float ca=bx(vec2(q,cy),vec2(hw*.84,.062));float cb=in_(ca,px);c+=vec3(1.,.72,.38)*exp(-length(vec2(q*1.5,cy))*13.)*.16;c=mix(c,vec3(.018,.032,.036),cb);T*=1.-cb;float wn=in_(bx(vec2(q,cy-.012),vec2(hw*.62,.034)),px);vec3 lt=vec3(1.,.74,.42)*(.75+.35*ss(-.03,.04,cy));lt=mix(lt,vec3(.05,.03,.02),in_(man(vec2(q,cy+.055),.085),px));c=mix(c,lt,wn);T*=1.-wn;float rp=in_(max(abs(q)-.0016,-(cy-.062)),px);c=mix(c,vec3(.07,.13,.145),rp);T*=1.-rp;',
    ' gl_FragColor=vec4(c*shade(p),1.-T)*u_fd;}'
  ].join('\n');

  /* the tower, drawn once as a proper illustration, light from the sky on its left shoulder */
  function tower() {
    var W = 1100, H = 1400, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d'), X = W / 2, r = 7;
    function rnd() { r = (r * 16807) % 2147483647; return r / 2147483647; }
    function poly(a, f) { c.beginPath(); a.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](X + p[0], p[1]); }); c.closePath(); c.fillStyle = f; c.fill(); }
    function lg(x0, y0, x1, y1, s) { var g = c.createLinearGradient(x0, y0, x1, y1); s.forEach(function (k) { g.addColorStop(k[0], k[1]); }); return g; }
    function line(a, col, w) { c.beginPath(); a.forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](X + p[0], p[1]); }); c.strokeStyle = col; c.lineWidth = w; c.stroke(); }
    var steel = function (w) { return lg(X - w, 0, X + w, 0, [[0, '#2f6470'], [.16, '#1b3d47'], [.5, '#122a33'], [.82, '#0b1b22'], [1, '#081319']]); };
    /* mast and antennas */
    line([[0, 520], [0, 20]], '#0d2028', 9); line([[-3, 520], [-3, 24]], '#3f8791', 2.5);
    for (var y = 60; y < 500; y += 44) line([[-9 - (y / 60), y], [9 + (y / 60), y]], '#16343d', 3);
    [[-64, 210], [58, 250], [-190, 330], [186, 300], [250, 380], [-262, 400]].forEach(function (a) { line([[a[0], 560], [a[0], a[1]]], '#0f262e', 6); line([[a[0] - 2, 560], [a[0] - 2, a[1]]], '#3a7882', 1.6); line([[a[0] - 14, a[1] + 26], [a[0] + 14, a[1] + 26]], '#1c434d', 3); });
    line([[0, 120], [-300, 560]], 'rgba(120,200,205,.32)', 1.4); line([[0, 120], [300, 560]], 'rgba(120,200,205,.22)', 1.4);
    /* dish */
    c.save(); c.translate(X + 128, 486); c.rotate(-.5); c.beginPath(); c.ellipse(0, 0, 52, 20, 0, 0, Math.PI); c.fillStyle = lg(-52, 0, 52, 0, [[0, '#4a8f99'], [1, '#10262d']]); c.fill(); c.beginPath(); c.ellipse(0, 0, 52, 9, 0, 0, 7); c.fillStyle = '#17363f'; c.fill(); c.restore(); line([[128, 500], [128, 560]], '#10262e', 8);
    /* roof */
    poly([[-236, 512], [-90, 512], [-90, 566], [-236, 566]], '#12303a'); poly([[-236, 512], [-90, 512], [-90, 519], [-236, 519]], '#8fd0d4');
    poly([[-372, 560], [372, 560], [398, 610], [-398, 610]], steel(398)); poly([[-376, 553], [376, 553], [380, 566], [-380, 566]], lg(X - 380, 0, X + 380, 0, [[0, '#d8fbf8'], [.4, '#8cc9cd'], [1, '#3d727b']]));
    rail(-366, 366, 553, 38);
    /* cabin: the red room */
    poly([[-384, 610], [384, 610], [318, 752], [-318, 752]], '#0a161b');
    c.save(); c.beginPath(); c.moveTo(X - 368, 624); c.lineTo(X + 368, 624); c.lineTo(X + 316, 736); c.lineTo(X - 316, 736); c.closePath(); c.clip();
    c.fillStyle = lg(0, 624, 0, 736, [[0, '#ff6a5c'], [.35, '#d8342f'], [.8, '#6d1217'], [1, '#3b070b']]); c.fillRect(0, 620, W, 120);
    var rg = c.createRadialGradient(X + 40, 640, 10, X + 40, 660, 300); rg.addColorStop(0, 'rgba(255,214,190,.75)'); rg.addColorStop(1, 'rgba(255,90,80,0)'); c.fillStyle = rg; c.fillRect(0, 620, W, 120);
    c.fillStyle = '#2a0508'; for (var i = 0; i < 9; i++) { var bx = X - 330 + i * 80 + rnd() * 18, bh = 18 + rnd() * 34; c.fillRect(bx, 736 - bh, 34 + rnd() * 26, bh); }
    man(X - 82, 742, 98); man(X + 176, 742, 92);
    c.restore();
    [-368, -262, -156, -52, 52, 156, 262, 368].forEach(function (x) { line([[x, 622], [x * .86, 738]], '#0b181d', 10); line([[x - 4, 622], [x * .86 - 4, 738]], 'rgba(255,150,140,.35)', 1.6); });
    line([[-368, 624], [368, 624]], '#0b181d', 8); line([[-342, 680], [342, 680]], '#0b181d', 4);
    /* gallery */
    poly([[-318, 752], [318, 752], [330, 800], [-330, 800]], steel(330));
    poly([[-436, 800], [436, 800], [424, 838], [-424, 838]], steel(436)); poly([[-438, 795], [438, 795], [438, 805], [-438, 805]], lg(X - 438, 0, X + 438, 0, [[0, '#d8fbf8'], [.4, '#86c3c8'], [1, '#35656e']]));
    rail(-430, 430, 796, 46);
    /* struts */
    [[-410, -236], [410, 236], [-300, -190], [300, 190]].forEach(function (s) { line([[s[0], 838], [s[1], 1010]], '#0c1d23', 20); line([[s[0] - 5, 838], [s[1] - 5, 1010]], s[0] < 0 ? '#3b7882' : '#173a43', 3); });
    /* neck */
    poly([[-206, 838], [206, 838], [246, 1040], [-246, 1040]], steel(246));
    for (i = 0; i < 4; i++) poly([[-150 + i * 84, 868], [-108 + i * 84, 868], [-108 + i * 84, 930], [-150 + i * 84, 930]], i === 1 ? '#ffd29a' : '#0a171c');
    /* base: concrete, frost in the seams */
    poly([[-262, 1010], [262, 1010], [404, H], [-404, H]], steel(404)); poly([[-268, 1004], [268, 1004], [274, 1020], [-274, 1020]], lg(X - 270, 0, X + 270, 0, [[0, '#e2fffc'], [.45, '#8ecbd0'], [1, '#3a6c75']]));
    [[-170, -262], [-60, -92], [60, 92], [170, 262]].forEach(function (s) { line([[s[0], 1020], [s[1], H]], 'rgba(4,12,15,.75)', 6); line([[s[0] - 4, 1020], [s[1] - 4, H]], 'rgba(120,205,210,.20)', 2); });
    [1120, 1240].forEach(function (yy) { var k = (yy - 1010) / 390, w = 262 + 142 * k; line([[-w, yy], [w, yy]], 'rgba(4,12,15,.7)', 5); line([[-w, yy + 4], [w, yy + 4]], 'rgba(150,225,228,.22)', 2); });
    poly([[-404, H], [-330, 1190], [-296, 1190], [-338, H]], '#2a5964'); poly([[404, H], [330, 1190], [296, 1190], [338, H]], '#0b1b21');
    poly([[-52, 1262], [52, 1262], [52, H], [-52, H]], '#071115'); poly([[-40, 1276], [40, 1276], [40, H], [-40, H]], lg(0, 1276, 0, H, [[0, '#ffdca8'], [1, '#c97f3b']])); line([[0, 1276], [0, H]], '#3a2410', 4);
    /* frost streaks */
    for (i = 0; i < 90; i++) { var fx = (rnd() - .5) * 520, fy = 1022 + rnd() * 250; line([[fx, fy], [fx * 1.02, fy + 14 + rnd() * 60]], 'rgba(190,245,245,' + (.05 + rnd() * .10) + ')', 1 + rnd() * 3); }
    for (i = 0; i < 46; i++) { var ix = -420 + i * 18.6 + rnd() * 8, il = 8 + rnd() * 34; poly([[ix, 838], [ix + 8, 838], [ix + 4, 838 + il]], 'rgba(170,235,238,.55)'); }
    /* floodlights under the gallery */
    c.globalCompositeOperation = 'lighter';
    [-300, 0, 300].forEach(function (x) { var g = c.createLinearGradient(0, 842, 0, 1290); g.addColorStop(0, 'rgba(190,250,250,.55)'); g.addColorStop(1, 'rgba(120,230,235,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(X + x - 9, 842); c.lineTo(X + x + 9, 842); c.lineTo(X + x + 105, 1290); c.lineTo(X + x - 105, 1290); c.closePath(); c.globalAlpha = .42; c.fill(); c.globalAlpha = 1; var d = c.createRadialGradient(X + x, 844, 0, X + x, 844, 44); d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(.2, 'rgba(180,250,250,.7)'); d.addColorStop(1, 'rgba(120,230,235,0)'); c.fillStyle = d; c.fillRect(X + x - 44, 800, 88, 88); });
    var gl = c.createRadialGradient(X, 690, 40, X, 690, 470); gl.addColorStop(0, 'rgba(255,60,50,.20)'); gl.addColorStop(1, 'rgba(255,60,50,0)'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = gl; c.fillRect(0, 300, W, 700);
    c.globalCompositeOperation = 'source-over';
    function rail(a, b, y0, h) { for (var x = a; x <= b + 1; x += 28) line([[x, y0], [x, y0 - h]], '#245059', 3); [0, .5].forEach(function (k) { line([[a, y0 - h + h * k], [b, y0 - h + h * k]], k ? '#1c414a' : '#62aab2', k ? 2 : 3.4); }); }
    function man(x, yb, h) { c.fillStyle = '#17070a'; c.beginPath(); c.ellipse(x, yb - h * .90, h * .075, h * .088, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - h * .17, yb); c.lineTo(x - h * .18, yb - h * .68); c.quadraticCurveTo(x - h * .15, yb - h * .79, x, yb - h * .80); c.quadraticCurveTo(x + h * .15, yb - h * .79, x + h * .18, yb - h * .68); c.lineTo(x + h * .17, yb); c.fill(); }
    return cv;
  }

  window.__scene = window.__scene || {};
  window.__scene.arctic = {
    q: .42, bg: SKY,
    /* which screen of the page is how deep */
    measure: function (S) {
      var d = document.querySelector('[data-descent]'), y = d ? d.getBoundingClientRect().top + scrollY : innerHeight * 3, vh = innerHeight;
      /* the snow line on the first screen: low on a wide one, above the words on a phone */
      S.g = innerWidth < innerHeight ? -.115 : .30;
      S.go = Math.max(.6, y / vh - 1); S.bot = Math.max(S.go + 2.2, (S.endY != null && document.querySelector('[data-world-end]') ? S.endY : S.maxY) / vh);
      var deep = .05 + (S.bot - S.go) * 1.02, f = [], at = Math.max(S.g + .23, .53), i = 0, set = [[1, .62, 2.2], [2, .90, 2.9], [3, .60, 2.4], [4, .58, 2.2], [5, .56, 2.1]], last = deep - .62, room;
      /* as many floors as fit, stretched a little so the lake is always exactly at the end */
      var n = 0, sum = 0, free = last - at; while (n < N - 1 && (sum + set[n % set.length][1] + .13) * .84 < free) { sum += set[n % set.length][1] + .13; n++; }
      var k = n ? Math.min(1.3, free / sum) : 1, gap = n ? (free - sum * k) / n : 0;
      for (; i < n; i++) { room = set[i % set.length]; f.push([at, at + room[1] * k, room[0], room[2]]); at += (room[1] + .13) * k + gap; }
      f.push([last, last + .98, 6, 0]); while (f.length < N) f.push([0, 0, 0, 0]); S.fl = new Float32Array([].concat.apply([], f)); S.dn = last + .02;
    },
    depth: function (S) { var y = S.y, a = Math.min(y, S.go), b = Math.max(0, y - S.go); return a * .02 + (b < .5 ? b * b * 1.02 : (b - .25) * 1.02); },
    /* once you are under the ice there is no sky to draw */
    sky: function (S) { return S.d < S.g + .58; },
    make: function (A) {
      var gl = A.gl, S = A.S, V = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', pre = A.LIB + '\n' + TOOLS + '\n', tx = gl.createTexture();
      function build(s) { return A.shader(V, pre + s); }
      /* what the first screen needs is built first, the floors follow one by one, the nearest one first */
      var surf = build(SURF), rock = build(ROCK), SRC = [room(0), room(1), room(2), room(3), room(4), LAKE, LIFT], part = [], fade = [0, 0, 0, 0, 0, 0, 0], now = null;
      gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tower()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      function next() {
        if (now && !now.bad && !now.ready()) return; now = null; var best = -1, bd = 1e9, i, k, b;
        for (k = 0; k < SRC.length; k++) { if (part[k]) continue; b = k === 6 ? Math.abs(S.d - S.g) + .2 : 1e8; for (i = 0; i < N; i++) if (S.fl[i * 4 + 1] > S.fl[i * 4] && S.fl[i * 4 + 2] === k + 1) b = Math.min(b, Math.abs((S.fl[i * 4] + S.fl[i * 4 + 1]) / 2 - S.d)); if (b < bd) { bd = b; best = k; } }
        if (best >= 0 && bd < 1e8) now = part[best] = build(SRC[best]);
      }
      function draw(W, H) {
        var asp = W / H, d = S.d, top = d - .5, bot = d + .5, wd = Math.min(Math.max(asp * .5 - .045, .30), 1.18), e = 3 / H, nar = asp < 1, th = nar ? .315 : .66, k = S.in_ * S.dim, i, f, y, see = [];
        next(); for (i = 0; i < 7; i++) if (part[i] && fade[i] < 1 && part[i].ready()) fade[i] = A.calm ? 1 : Math.min(1, fade[i] + S.dt / .45);
        /* the part of the screen between two depths and two sides */
        function box(y0, y1, x0, x1) {
          y0 = Math.max(y0, top); y1 = Math.min(y1, bot); x0 = Math.max(x0, -asp / 2); x1 = Math.min(x1, asp / 2); if (y1 <= y0 || x1 <= x0) return false;
          var a = Math.max(0, Math.floor((x0 + asp / 2) * H)), b = Math.min(W, Math.ceil((x1 + asp / 2) * H)), c = Math.max(0, Math.floor((d - y1 + .5) * H)), g = Math.min(H, Math.ceil((d - y0 + .5) * H)); if (b <= a || g <= c) return false; gl.scissor(a, c, b - a, g - c); return true;
        }
        function use(P) {
          gl.useProgram(P.p); A.clearAttr(); A.attr(P, A.quad, [['a', 2]], 2); A.f2(P, 'u_res', W, H); A.f2(P, 'u_m', S.mx, S.my); A.f1(P, 'u_t', S.t); A.f1(P, 'u_v', S.v); A.f1(P, 'u_d', d); A.f1(P, 'u_g', S.g); A.f1(P, 'u_asp', asp); A.f1(P, 'u_dn', S.dn); A.f1(P, 'u_k', k);
          gl.uniform4f(P.u.u_tb, tl, 0, th * 1100 / 1400, th);
        }
        function fill() { gl.drawArrays(gl.TRIANGLES, 0, 3); }
        gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx);
        /* mountains right across, above them only the tower */
        var tl = nar ? asp * .14 : Math.min(asp * .255, .50), tw = th * 1100 / 1400 / 2 + .02; use(surf); if (box(S.g - .46, S.g + .05, -9, 9)) fill(); if (box(S.g - .78, S.g - .46, tl - tw, tl + tw)) fill();
        for (i = 0; i < N; i++) { f = [S.fl[i * 4], S.fl[i * 4 + 1], S.fl[i * 4 + 2] - 1, S.fl[i * 4 + 3]]; if (f[1] > f[0] && f[0] - .07 < bot && (f[2] === 5 || f[1] + .07 > top)) see.push(f); }
        /* rock only where no finished room will cover it */
        y = S.g - .10; use(rock); see.forEach(function (f) {
          if (fade[f[2]] < 1) return; var lake = f[2] === 5; if (box(y, f[0] + (lake ? .25 : e), -9, 9)) fill(); if (lake) { y = 1e6; return; }
          if (box(f[0] + e, f[1] - e, -9, -wd + e)) fill(); if (box(f[0] + e, f[1] - e, wd - e, 9)) fill(); y = f[1] - e;
        }); if (box(y, bot, -9, 9)) fill();
        see.forEach(function (f) { var P = part[f[2]], lake = f[2] === 5; if (!fade[f[2]] || !(lake ? box(f[0] - .03, 1e6, -9, 9) : box(f[0] - .07, f[1] + .07, -wd - .07, wd + .07))) return; use(P); gl.uniform4f(P.u.u_r, f[0], f[1], f[2], f[3]); A.f1(P, 'u_fd', fade[f[2]]); fill(); });
        if (fade[6] && (asp > 1 || d > .25)) { var sh = wd - (nar ? .055 : .12); if (box(S.g + .06, S.dn, sh - .26, sh + .26)) { use(part[6]); A.f1(part[6], 'u_fd', fade[6]); fill(); } }
        gl.disable(gl.SCISSOR_TEST); gl.blendFunc(gl.ONE, gl.ONE);
      }
      draw.busy = function () { return !!now || fade.some(function (x) { return x > 0 && x < 1; }); };
      return draw;
    }
  };
})();
