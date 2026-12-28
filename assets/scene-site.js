/* ═══════════════════════════════════════════════════════════════
   JOEY — SITE-202, ONE LONG HALLWAY
   Everything on this page has a fixed place in the same corridor:
   the blast door, the fifty people waiting in front of it, the
   hundred behind it, and a different part of the building for each
   section. Scrolling is walking.
   Used by world.js on <body data-world="site">.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var STEP = 1.5;   /* corridor units walked per screen of scroll */

  /* where a leaf of the door is, shared by the walls and by the people behind it */
  var DOOR = [
    'uniform float u_dz,u_o;',
    'float jag(float y){float t=abs(fract(y/.118+.25)*2.-1.)*2.-1.;return clamp(t*2.4,-1.,1.)*.019;}',
    /* >0 inside a leaf, x: how deep, y: -1 left leaf, 1 right leaf */
    'vec2 leaf(vec2 P){float g=u_o*.345,s=jag(P.y);float l=s-g-P.x,r=P.x-s-g;return l>r?vec2(l,-1.):vec2(r,1.);}',
    'float octa(vec2 P){vec2 n=abs(P)/vec2(.3108,.1764);return max(max(n.x,n.y),(n.x+n.y)*.60);}'
  ].join('\n');

  var HALL = [
    'uniform float u_c,u_k,u_go;uniform vec4 u_z;uniform sampler2D u_d;', DOOR,
    'float bx(vec2 p,vec2 b){vec2 q=abs(p)-b;return max(q.x,q.y);}',
    'float in_(float d,float w){return 1.-ss(-w,w,d);}',
    'float cell(float x,float w){return (fract(x/w+.5)-.5)*w;}',
    'float tri(vec2 p,float r){p.y+=r*.28;p.x=abs(p.x);return max(p.x*.866+p.y*.5,-p.y)-r*.5;}',

    /* one bay of wall. w: metres along and up. e: softness. returns colour, a: how much it glows by itself */
    'vec4 bay(float zn,vec2 w,float id,float e,vec3 base,vec3 lc){vec3 c=base;float g=0.;float t=u_t;',
    ' if(zn<.5){',                                                        /* security: numbered doors with a lit window */
    '  float d=bx(w-vec2(0.,-.050),vec2(.098,.126));c=mix(c,base*.46,in_(d,e));c+=lc*in_(abs(d)-.0018,e)*.42;float wi=bx(w-vec2(.034,.018),vec2(.034,.022));vec3 wl=mix(vec3(.10,.30,.34),vec3(.75,.55,.24),step(.62,hash1(id)));c=mix(c,wl*(.55+.45*step(.004,abs(cell(w.y,.011)))),in_(wi,e));g+=in_(wi,e)*.5;',
    '  float kp=bx(w-vec2(.128,-.020),vec2(.011,.018));c=mix(c,vec3(.02,.05,.06),in_(kp,e));float led=length(w-vec2(.128,-.010))-.0036;c+=mix(vec3(1.,.25,.15),vec3(.2,1.,.7),step(.5,hash1(id+3.)))*in_(led,e)*1.2;',
    '  float vt=bx(vec2(abs(w.x)-.40,w.y-.030),vec2(.120,.052));c=mix(c,base*.40,in_(vt,e));c+=lc*in_(max(vt,abs(cell(w.y,.017))-.0030),e)*.11;}',
    ' else if(zn<1.5){',                                                  /* electrical: breaker cabinets, fat cables, a loose contact */
    '  vec2 q=vec2(cell(w.x,.136),w.y+.030);float k=floor(w.x/.136+.5)+id*17.;float d=bx(q,vec2(.058,.092));c=mix(c,vec3(.060,.082,.082)*(.7+.5*vnoise(w*40.)),in_(d,e));c+=lc*in_(abs(d)-.0014,e)*.30;',
    '  vec2 s=vec2(cell(q.x,.021),cell(q.y-.014,.019));vec2 si=vec2(floor(q.x/.021+.5),floor((q.y-.014)/.019+.5));float sw=bx(s,vec2(.0068,.0060));float on=step(.34,hash(si+k*3.+floor(t*.7+hash(si+k)*9.)));float ar=step(abs(q.x),.045)*step(abs(q.y-.022),.052);c=mix(c,vec3(.016,.022,.022),ar*in_(sw,e));c+=mix(vec3(1.,.62,.16),vec3(.25,1.,.62),step(.35,hash(si+k*7.)))*on*ar*in_(sw+.0024,e)*1.15;g+=on*ar*in_(sw,e)*.3;',
    '  float wt=tri(q-vec2(0.,-.062),.026);c=mix(c,vec3(1.,.74,.14),in_(wt,e)*step(.45,hash1(k)));c=mix(c,vec3(.05,.03,.0),in_(max(abs((q.x)+(q.y+.064)*.35*sign(q.y+.064))-.0022,abs(q.y+.064)-.0085),e)*step(.45,hash1(k)));',
    '  for(int i=0;i<4;i++){float fi=float(i);float y=.088+fi*.0195+.007*sin(w.x*(7.+fi*2.)+id*3.+fi*2.);float r=abs(w.y-y)/.0085;float cb=in_(abs(w.y-y)-.0085,e);vec3 cc=(i==1?vec3(.55,.36,.06):i==3?vec3(.40,.07,.04):vec3(.085,.115,.122));c=mix(c,cc*(.25+.95*sqrt(max(1.-r*r,0.))),cb);}',
    '  float tk=floor(t*1.1+id*1.7),fr=fract(t*1.1+id*1.7);float hit=step(.72,hash1(tk+id*5.))*exp(-fr*9.);vec2 sp=vec2((hash1(tk*3.+id)-.5)*.8,.073);float dd=length(w-sp);float an=atan(w.y-sp.y,w.x-sp.x);float ray=pow(max(vnoise(vec2(an*4.,tk)),0.),6.)*2.4;c+=vec3(1.,.90,.62)*hit*(exp(-dd*46.)*1.6+exp(-dd*14.)*ray+exp(-dd*7.)*.16);}',
    ' else if(zn<2.5){',                                                  /* intercom: loudspeakers talking, a wave on a screen */
    '  vec2 q=vec2(abs(w.x)-.335,w.y+.004);float r=length(q);float bd=bx(q,vec2(.098,.098));c=mix(c,base*.55,in_(bd,e));c+=lc*in_(abs(bd)-.0014,e)*.26;float talk=.55+.45*sin(t*2.3+id)*sin(t*5.1+id*2.);float cone=in_(r-.080,e);c=mix(c,vec3(.018,.040,.047)*(1.+2.2*ss(.02,.08,r)),cone);vec2 gd=vec2(cell(w.x,.0095),cell(w.y,.0095));c=mix(c,vec3(.004,.010,.012),in_(length(gd)-.0030,e)*cone*step(.027,r)*ss(.030,.004,e)*.9);c+=lc*in_(abs(r-.080)-.0022,e)*.75+lc*in_(abs(r-.026)-.0018,e)*.5;',
    '  c+=lc*pow(.5+.5*sin(r*110.-t*7.),6.)*exp(-max(r-.080,0.)*13.)*step(.080,r)*.30*max(talk,0.);',
    '  float d=bx(w-vec2(0.,.016),vec2(.142,.062));c=mix(c,vec3(.010,.050,.058)*(1.+.5*sin(w.y*900.)*ss(.004,.001,e)),in_(d,e));c+=lc*in_(abs(d)-.0020,e)*.65;float am=.042*(.35+.65*max(talk,0.))*exp(-pow(w.x*9.,2.)*.6);float wy=w.y-.016-am*sin(w.x*120.+t*9.)*sin(w.x*31.-t*3.);c+=vec3(.55,1.,.98)*in_(abs(wy)-.0022,e*1.4)*step(d,-.006)*1.1;g+=in_(d,e)*.35;',
    '  float oa=bx(w-vec2(0.,.112),vec2(.052,.0165));float bl=.65+.35*step(.0,sin(t*1.6));c=mix(c,vec3(1.,.16,.12)*bl,in_(oa,e));c+=vec3(1.,.14,.10)*exp(-max(oa,0.)*34.)*.32*bl;}',
    ' else if(zn<3.5){',                                                  /* archive: drawers and boxes, floor to ceiling */
    '  vec2 q=vec2(cell(w.x,.092),cell(w.y+.004,.0480));vec2 i=vec2(floor(w.x/.092+.5),floor((w.y+.004)/.0480+.5))+id*13.;float h=hash(i);float d=bx(q,vec2(.0425,.0205));vec3 bc=mix(vec3(.040,.074,.084),h>.74?vec3(.155,.110,.055):vec3(.070,.120,.132),hash(i+5.));c=mix(base*.30,bc*(.72+.5*vnoise(w*60.)),in_(d,e));c+=lc*in_(abs(d)-.0009,e)*.13;float lb=bx(q-vec2(0.,.0055),vec2(.017,.0060));c=mix(c,vec3(.62,.72,.70)*(.35+.4*h),in_(lb,e));c=mix(c,vec3(.02,.03,.03),in_(bx(q+vec2(0.,.0090),vec2(.012,.0022)),e));',
    '  float lt=step(.955,hash(i+floor(t*.2+h*9.)));c+=lc*lt*in_(d,e)*.28;float ld=bx(vec2(w.x-.24+.0,w.y),vec2(.030,.30));float rg=min(abs(abs(w.x-.24)-.026)-.0035,max(abs(cell(w.y,.036))-.0028,abs(w.x-.24)-.026));c=mix(c,vec3(.50,.36,.10)*.55,in_(rg,e)*step(.5,hash1(id+2.)));}',
    ' else {',                                                            /* reactor: coolant behind glass */
    '  vec2 q=vec2(cell(w.x,.200),w.y);float r=abs(q.x)/.062;float tb=in_(abs(q.x)-.062,e);float sh=sqrt(max(1.-r*r,0.));float fl=fbm(vec2(q.x*26.,w.y*11.-t*.9+id*3.));vec3 cl=mix(vec3(.02,.24,.30),vec3(.42,.98,1.),pow(fl,1.6)*1.5)*(.35+.85*sh);c=mix(c,cl,tb);g+=tb*.6;c+=lc*exp(-max(abs(q.x)-.062,0.)*22.)*.12;float bn=in_(abs(abs(w.y)-.085)-.0105,e);c=mix(c,vec3(.050,.085,.095)*(.5+sh),bn*in_(abs(q.x)-.069,e));c+=vec3(1.)*in_(abs(q.x+.026)-.0036,e*2.)*.20*tb;}',
    ' return vec4(c,g);}',

    /* the blast door: two leaves that lock into each other, painted as one */
    'vec3 blast(vec2 P,vec2 lf,float e){float s=jag(P.y);vec2 U=vec2(P.x-lf.y*u_o*.345,P.y);float sd=abs(U.x-s);vec3 lc=vec3(.48,.92,1.);float n=fbm(U*vec2(9.,26.)),gr=vnoise(U*vec2(240.,18.));vec3 st=vec3(.105,.150,.165)*(.66+.42*n)*(.90+.18*gr);',
    ' float top=ss(-.17,.17,P.y);vec3 c=st*(.42+.85*top);',
    /* plates, ribs and bolts, mirrored left and right */
    ' vec2 a=vec2(abs(U.x),U.y);float pl=bx(a-vec2(.188,0.),vec2(.086,.128));c*=mix(1.,.72,in_(pl,e));c+=lc*in_(abs(pl)-.0011,e)*.20*top;c*=1.-in_(abs(pl-.004)-.0022,e)*.55;float rb=in_(abs(abs(U.y)-.100)-.0075,e)*in_(pl+.006,e);c=mix(c,st*(.85+.5*top)*1.18,rb);c+=vec3(.6,.9,.95)*in_(abs(abs(U.y)-.100+.0075*sign(U.y))-.0009,e)*in_(pl+.006,e)*.28;',
    ' vec2 bo=vec2(cell(a.x-.188,.043),abs(U.y)-.119);float bt=length(bo)-.0044;c=mix(c,st*1.75*(.5+.8*top),in_(bt,e)*in_(pl+.002,e));c*=1.-in_(abs(bt-.0016)-.0011,e)*.4*in_(pl,e);',
    /* the number is one piece of paint, so it splits with the steel */
    ' vec2 tu=U/vec2(.60,.30)+.5;if(tu.x>0.&&tu.x<1.&&tu.y>0.&&tu.y<1.){float tx=texture2D(u_d,tu).r;float wr=ss(.24,.46,fbm(U*46.)+.10);c=mix(c,vec3(.82,.90,.90)*(.30+.80*top),tx*wr*.94);}',
    /* hazard band follows the teeth, the stripes line up across the gap */
    ' float hz=in_(sd-.0215,e);float sp=ss(-e*1.4,e*1.4,abs(cell(U.x+U.y,.0260))-.0065);c=mix(c,mix(vec3(.020,.018,.012),vec3(1.,.700,.130),sp)*(.36+.78*top)*(.80+.3*n),hz);c+=vec3(1.,.9,.6)*in_(abs(sd-.0215)-.0008,e)*.25;c*=1.-in_(sd-.0016,e)*(1.-u_o)*.95;',
    /* light leaking between the teeth, stronger as it opens */
    ' c+=vec3(.62,.97,1.)*exp(-lf.x*70.)*(.10+1.25*ss(0.,.10,u_o));',
    ' c*=.30+.70*ss(1.02,.55,octa(P));return c;}',

    'void main(){vec2 p=(gl_FragCoord.xy-.5*u_res)/u_res.y;vec2 q=p-vec2((u_m.x-.5)*.10,(u_m.y-.5)*.05-.01);q.y+=sin(u_c*4.2)*.0022;float px=.8/u_res.y;',
    ' vec2 bxs=vec2(.74,.42);vec2 a=abs(q)/bxs;float cut=(a.x+a.y)*.60;float m=max(max(a.x,a.y),cut);float z=.42/max(m,.012);float tr=z+u_c;',
    ' vec3 col;float dz=u_dz;vec3 ice=vec3(.48,.92,1.);float done=0.;',
    ' if(dz>.03&&z>dz){vec2 P=q*dz;float oc=octa(P),e=px*dz;vec2 lf=leaf(P);float rim=.875;',
    /* the frame: bolted steel, hazard lip, two lamps that tell you what the door is doing */
    '  if(oc>rim){float n=vnoise(P*vec2(60.,90.));col=vec3(.070,.104,.116)*(.55+.55*ss(-.17,.17,P.y))*(.8+.35*n);float lip=in_(abs(oc-(rim+.022))-.020,e*5.);float sp=ss(-e*1.4,e*1.4,abs(cell(P.x+(P.x*P.y>0.&&(abs(P.x)/.3108+abs(P.y)/.1764)*.60>max(abs(P.x)/.3108,abs(P.y)/.1764)?-P.y:P.y),.030))-.0075);col=mix(col,mix(vec3(.018,.016,.010),vec3(1.,.70,.13),sp)*(.35+.60*ss(-.17,.17,P.y)),lip);col+=ice*ss(rim+.004,rim,oc)*.4*(.3+u_o);',
    '   for(int i=0;i<2;i++){vec2 lp=P-vec2(i==0?-.105:.105,.1665);float l=bx(lp,vec2(.026,.0042));vec3 lm=mix(vec3(1.,.62,.12)*(.55+.45*sin(u_t*4.+float(i)*3.14)),vec3(.35,1.,.92),ss(.02,.2,u_o));col=mix(col,lm*1.2,in_(l,e));col+=lm*exp(-max(l,0.)*60.)*.30;}done=1.;}',
    '  else if(lf.x>0.){col=blast(P,lf,e);vec3 am=vec3(1.,.62,.12)*(1.-ss(.02,.2,u_o));for(int i=0;i<2;i++){float sw=.55+.45*sin(u_t*4.+float(i)*3.14);col+=am*sw*exp(-length(P-vec2(i==0?-.105:.105,.150))*15.)*.20;}done=1.;}',
    '  if(done>.5){float fo=1.-exp(-max(dz-.35,0.)*.27);col=mix(col*1.08,vec3(.040,.105,.122),fo*.85);}',
    ' }',
    ' if(done<.5){',
    '  float side=step(a.y,a.x),corner=step(max(a.x,a.y),cut),up=step(0.,q.y);float ce=(1.-side)*up*(1.-corner),fr=(1.-side)*(1.-up)*(1.-corner),sd=side*(1.-corner);',
    '  float wall=(side>.5?q.y/bxs.y:q.x/bxs.x)/m;float B=1.2;float id=floor(tr/B),f=fract(tr/B);float tb=(id+.5)*B;float zn=step(u_z.x,tb)+step(u_z.y,tb)+step(u_z.z,tb)+step(u_z.w,tb);float inn=step(u_go,tr);',
    '  float e=px*z*(1.+z*.9);float eL=e*z*2.6;',                     /* along the walk things shrink faster than across it */
    '  vec3 lc=ice;if(zn>.5&&zn<1.5)lc=vec3(1.,.80,.50);else if(zn>1.5&&zn<2.5)lc=vec3(.50,.88,1.);else if(zn>2.5&&zn<3.5)lc=vec3(.62,.86,.95);else if(zn>3.5)lc=vec3(.34,.96,1.);',
    '  float rnd=hash1(id*3.1);float L=rnd<.12&&zn>.5?.25+.6*step(.5,vnoise(vec2(u_t*7.,id))):1.;float fb=abs(f-.5);float pool=exp(-fb*2.2);',
    '  vec3 steel=vec3(.052,.092,.106)*(.66+.40*vnoise(vec2(tr*6.,wall*8.)))*(.88+.20*vnoise(vec2(tr*34.,wall*3.)));col=steel*(.55+.55*pool);',
    '  if(sd>.5){vec2 w=vec2((f-.5)*B,wall*.1764);float ee=max(e,eL*.45);vec4 b=bay(zn,w,id,ee,steel*(.62+.55*pool)*(.75+.35*ss(-1.,1.,wall)),lc);col=b.rgb*mix(.62+.60*pool*L,1.,b.a);col+=lc*L*pool*ss(.2,1.,wall)*.055;float kick=in_(wall+.86,.02);col=mix(col,vec3(.018,.030,.034),kick);col+=vec3(1.,.70,.18)*in_(abs(wall+.83)-.010,ee*6.)*.40*(.35+pool);}',
    /* ceiling: a strip of light per bay, ducts beside it */
    '  if(ce>.5){float x=wall*.3108;float ln=abs(abs(x)-.105);float on=in_(fb-.36,eL*.9);float d1=abs(abs(x)-.215)-.026;col=mix(col,steel*(.5+.8*sqrt(max(1.-pow((abs(abs(x)-.215))/.026,2.),0.))),in_(d1,e));col+=mix(lc,vec3(1.),.45)*L*on*in_(ln-.0085,e)*1.55+lc*L*on*exp(-ln*26.)*.20;}',
    /* floor: wet, with the lamps lying in it */
    '  if(fr>.5){float x=wall*.3108;float ln=abs(abs(x)-.105);float wet=.30+1.0*vnoise(vec2(x*84.+vnoise(vec2(tr*20.,x*9.)),tr*2.4));float on=in_(fb-.40,.10);col=steel*.62*(.7+.5*pool);float gr=in_(abs(cell(tr,.30))-.0025,eL)+in_(abs(cell(x,.155))-.0012,e);col*=1.-min(gr,1.)*.45;col+=lc*L*on*exp(-ln*16.)*.30*wet;col+=vec3(1.,.72,.20)*in_(abs(abs(x)-.250)-.0050,e)*.50*(.35+pool*L);col+=vec3(.55,.96,1.)*exp(-abs(x)*7.)*u_o*inn*.0;}',
    '  if(corner>.5){col=steel*.55*(.6+.6*pool);if(q.y>0.){col+=lc*.05*L*pool;}}',
    '  float rib=in_(min(f,1.-f)-.030,eL*.8);col=mix(col,vec3(.020,.036,.042)+lc*.045*L,rib*.92);col+=lc*in_(abs(min(f,1.-f)-.030)-.0016,eL*.5)*.16;',
    /* what the light through the opening door does to the floor and walls in front of it */
    '  if(dz>.03&&z<dz){float sh=exp(-(dz-z)*1.7)*ss(.0,.35,u_o);col+=vec3(.50,.94,1.)*sh*(fr*.34*exp(-abs(wall)*2.2/(.25+u_o))+sd*.05+ce*.04);}',
    '  float fo=1.-exp(-max(z-.42,0.)*.25);col=mix(col*1.28,vec3(.045,.125,.145),fo);col+=vec3(.30,.78,.88)*exp(-m*5.)*(.34+u_end*.2)*(dz>.03?u_o:1.);',
    ' }',
    /* light pours through the gap and hangs in the air */
    ' if(dz>.03&&u_o>.001){vec2 P=q*dz;float g=u_o*.345;float d=max(abs(P.x)-g,0.);col+=vec3(.46,.92,1.)*exp(-d*13.)*exp(-abs(P.y)*4.)*.34*ss(0.,.25,u_o)*(1.-ss(.55,1.,u_o)*.75)*ss(1.05,.85,octa(P));}',
    ' float hz=fbm(vec2(p.x*2.+u_t*.04,p.y*3.+u_t*.02+u_c*.15));col+=vec3(.045,.115,.132)*hz*.30;',
    ' col*=1.-ss(.50,1.25,length(p*vec2(.62,1.)))*.45;col*=1.-.86*ss(.15,.85,u_end);gl_FragColor=vec4(col*u_k,1.);}'
  ].join('\n');

  /* ── people: drawn, not stamped. Eight figures, mirrored at random, each a real outline, light only on the edge it falls on ── */
  var PH = innerWidth < 900 ? 512 : 1024, PW = PH / 2, NP = 8, SC = PH / 512;
  /* one figure at a time, with a pause for the page in between */
  var folk = null, waiting = [];
  function people(done) {
    if (folk) return done(folk);
    if (waiting.push(done) > 1) return;
    var cv = document.createElement('canvas'); cv.width = PW * 4; cv.height = PH * 2; var C = cv.getContext('2d'), k, U = PH * .93;
    function smooth(c, a) { var n = a.length, i, p0, p1, p2, p3; c.moveTo(a[0][0], a[0][1]); for (i = 0; i < n; i++) { p0 = a[(i - 1 + n) % n]; p1 = a[i]; p2 = a[(i + 1) % n]; p3 = a[(i + 2) % n]; var s = p1[2] ? 0 : .167, e = p2[2] ? 0 : .167; c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * s, p1[1] + (p2[1] - p0[1]) * s, p2[0] - (p3[0] - p1[0]) * e, p2[1] - (p3[1] - p1[1]) * e, p2[0], p2[1]); } }
    /*          wide  hair  coat  pack arm(l,r)  lean amber */
    var T = [[1.00, 'short', 0, 0, 0, 0, 0, 0], [.90, 'long', 0, 0, 1, 0, .010, 0], [1.10, 'cap', 0, 1, 0, 0, 0, 0], [.94, 'hood', 1, 0, 2, 2, 0, 0], [1.02, 'short', 1, 0, 0, 1, -.008, 1], [.88, 'bun', 0, 1, 0, 0, .006, 0], [1.12, 'curly', 0, 0, 2, 0, 0, 0], [.92, 'tail', 1, 0, 0, 0, 0, 0]];
    function one(o, n) {
      var L = document.createElement('canvas'); L.width = PW; L.height = PH; var c = L.getContext('2d'), w = o[0], lean = o[6];
      function X(x) { return PW / 2 + x * U; } function Y(y) { return PH - 10 - y * U; }
      function P(a) { return a.map(function (p) { return [X(p[0] + lean * p[1]), Y(p[1]), p[2]]; }); }
      function shape(a) { c.beginPath(); smooth(c, P(a)); c.closePath(); c.fill(); }
      function el(x, y, rx, ry) { c.beginPath(); c.ellipse(X(x + lean * y), Y(y), rx * U, ry * U, 0, 0, 7); c.fill(); }
      c.fillStyle = '#fff';
      /* legs, one a little forward */
      [[-1, .012], [1, -.004]].forEach(function (s) { var m = s[0], d = s[1]; shape([[m * .008, .47], [m * .092 * w, .50], [m * .098 * w, .40], [m * (.084 * w + d), .27], [m * (.078 * w + d), .16], [m * (.066 * w + d), .055], [m * (.086 * w + d), .016], [m * (.080 * w + d), .001, 1], [m * (.030 + d), .001, 1], [m * (.026 + d), .05], [m * (.030 + d), .17], [m * (.022 + d), .30]]); });
      /* body */
      var hem = o[2] ? .30 : .455, hw = (o[2] ? .118 : .098) * w;
      shape([[-.030, .872], [-.052, .858], [-.098 * w, .838], [-.122 * w, .806], [-.112 * w, .70], [-.094 * w, .60], [-.098 * w, .52], [-hw, hem + .02], [-hw * .97, hem, 1], [hw * .97, hem, 1], [hw, hem + .02], [.098 * w, .52], [.094 * w, .60], [.112 * w, .70], [.122 * w, .806], [.098 * w, .838], [.052, .858], [.030, .872]]);
      /* arms: 0 down, 1 on a phone, 2 in the pocket */
      [-1, 1].forEach(function (m, i) { var a = o[4 + i];
        if (a === 1) shape([[m * .096 * w, .836], [m * .130 * w, .800], [m * .150 * w, .72], [m * .158 * w, .635], [m * .140 * w, .606], [m * .070, .660], [m * .030, .715], [m * .046, .742], [m * .100 * w, .690], [m * .108 * w, .76]]);
        else if (a === 2) shape([[m * .096 * w, .838], [m * .130 * w, .802], [m * .152 * w, .71], [m * .166 * w, .620], [m * .150 * w, .545], [m * .112 * w, .478], [m * .086 * w, .500], [m * .122 * w, .590], [m * .114 * w, .70]]);
        else shape([[m * .096 * w, .838], [m * .130 * w, .802], [m * .146 * w, .70], [m * .152 * w, .600], [m * .146 * w, .500], [m * .150 * w, .455], [m * .138 * w, .415], [m * .122 * w, .425], [m * .118 * w, .480], [m * .118 * w, .600], [m * .104 * w, .72]]); });
      /* neck, head, hair */
      shape([[-.026, .93], [-.030, .878], [-.050, .856], [.050, .856], [.030, .878], [.026, .93]]);
      if (o[1] === 'hood') { shape([[0, 1.0], [-.046, .982], [-.064, .930], [-.066, .882], [-.050, .848], [0, .836], [.050, .848], [.066, .882], [.064, .930], [.046, .982]]); }
      else { el(0, .930, .0430, .0560); el(-.0435, .924, .0070, .0130); el(.0435, .924, .0070, .0130);
        if (o[1] === 'long') shape([[0, .994], [-.044, .974], [-.054, .925], [-.056, .85], [-.046, .792], [0, .784], [.046, .792], [.056, .85], [.054, .925], [.044, .974]]);
        if (o[1] === 'tail') { el(0, .942, .0470, .0520); shape([[-.012, .965], [.012, .965], [.021, .90], [.013, .80], [0, .765], [-.013, .80], [-.021, .90]]); }
        if (o[1] === 'bun') { el(0, .942, .0465, .0510); el(0, 1.000, .0215, .0190); }
        if (o[1] === 'curly') for (var q = 0; q < 11; q++) { var g = -.35 + q * .385; el(Math.cos(g) * .040, .948 + Math.sin(g) * .036, .0180, .0180); }
        if (o[1] === 'short') el(0, .944, .0460, .0480);
        if (o[1] === 'cap') { el(0, .950, .0470, .0420); shape([[-.050, .944, 1], [.050, .944, 1], [.046, .928], [-.046, .928]]); } }
      if (o[3]) shape([[-.072 * w, .806], [0, .826], [.072 * w, .806], [.088 * w, .74], [.086 * w, .60], [.066 * w, .565], [0, .558], [-.066 * w, .565], [-.086 * w, .60], [-.088 * w, .74]]);
      /* light: cool from above, black towards the floor */
      var mask = document.createElement('canvas'); mask.width = PW; mask.height = PH; mask.getContext('2d').drawImage(L, 0, 0);
      c.globalCompositeOperation = 'source-in'; var gr = c.createLinearGradient(0, Y(1), 0, Y(0)); gr.addColorStop(0, '#1a343c'); gr.addColorStop(.2, '#11252c'); gr.addColorStop(.52, '#08151a'); gr.addColorStop(1, '#04090c'); c.fillStyle = gr; c.fillRect(0, 0, PW, PH);
      c.globalCompositeOperation = 'source-atop';
      function ln(a, col, wd) { c.beginPath(); P(a).forEach(function (p, i) { c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.strokeStyle = col; c.lineWidth = wd * SC; c.stroke(); }
      if (o[3]) { c.fillStyle = 'rgba(60,104,116,.24)'; shape([[-.070 * w, .800], [0, .820], [.070 * w, .800], [.082 * w, .74], [.080 * w, .61], [0, .566], [-.080 * w, .61], [-.082 * w, .74]]); ln([[-.066 * w, .665], [.066 * w, .665]], 'rgba(2,8,10,.7)', 3); ln([[-.050 * w, .625], [.050 * w, .625]], 'rgba(150,215,225,.35)', 1.5); }
      else ln([[0, .845], [.002, .60], [0, hem]], 'rgba(2,8,10,.55)', 2.4);
      ln([[-.108 * w, .80], [-.104 * w, .66], [-.100 * w, .52]], 'rgba(1,5,7,.75)', 3.5); ln([[.108 * w, .80], [.104 * w, .66], [.100 * w, .52]], 'rgba(1,5,7,.75)', 3.5);
      ln([[-.098 * w, hem], [.098 * w, hem]], 'rgba(1,5,7,.8)', 4); ln([[-.044, .858], [0, .848], [.044, .858]], 'rgba(150,225,235,.35)', 2); ln([[0, .455], [.002, .02]], 'rgba(0,2,3,.9)', 3);
      if (o[1] !== 'hood' && o[1] !== 'bald') { c.fillStyle = 'rgba(3,9,12,.55)'; el(0, .950, .047, .040); }
      /* the edge the light catches: the outline minus itself, moved */
      function rim(dx, dy, col, al) { var r = document.createElement('canvas'); r.width = PW; r.height = PH; var x = r.getContext('2d'); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'destination-out'; x.drawImage(mask, dx * SC, dy * SC); x.globalCompositeOperation = 'source-in'; var g2 = x.createLinearGradient(0, Y(1), 0, Y(.05)); g2.addColorStop(0, col); g2.addColorStop(.22, col); g2.addColorStop(.62, 'rgba(110,190,205,.22)'); g2.addColorStop(1, 'rgba(110,190,205,0)'); x.fillStyle = g2; x.fillRect(0, 0, PW, PH); c.globalAlpha = al; c.drawImage(r, 0, 0); c.globalAlpha = 1; }
      var A = o[7] ? '#ffcf74' : '#b9f6ff'; rim(3, 7, A, .20); rim(-3, 7, A, .20); rim(1.1, 2.4, A, .72); rim(-1.1, 2.4, A, .72);
      C.drawImage(L, (n % 4) * PW, Math.floor(n / 4) * PH);
    }
    var at = 0; (function step() { one(T[at], at); if (++at < T.length) return setTimeout(step, 30); folk = cv; waiting.forEach(function (f) { f(cv); }); waiting = []; })();
  }

  /* what is painted on the door, and the signs that hang over each part of the hallway */
  function paint() {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 512; var x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.font = '800 205px "Barlow Condensed", "Arial Narrow", sans-serif'; if ('letterSpacing' in x) x.letterSpacing = '4px'; x.fillText('SITE', 512 - 262, 326); x.fillText('202', 512 + 264, 326); return c;
  }
  var NAMES = ['ELECTRICAL', 'INTERCOM', 'ARCHIVE', 'REACTOR'];
  function signs() {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 1024; var x = c.getContext('2d');
    NAMES.forEach(function (n, i) { x.save(); x.translate(0, i * 256); x.fillStyle = '#06090a'; x.fillRect(150, 0, 14, 90); x.fillRect(860, 0, 14, 90);
      x.fillStyle = '#0a1215'; x.fillRect(20, 84, 984, 160); x.strokeStyle = '#3b6a74'; x.lineWidth = 5; x.strokeRect(22, 86, 980, 156); x.fillStyle = '#ffc440'; x.fillRect(20, 84, 150, 160); x.fillStyle = '#0a1215'; x.beginPath(); x.moveTo(95, 112); x.lineTo(143, 166); x.lineTo(112, 166); x.lineTo(112, 216); x.lineTo(78, 216); x.lineTo(78, 166); x.lineTo(47, 166); x.fill();
      x.fillStyle = '#f2fdff'; x.font = '700 124px "Barlow Condensed", "Arial Narrow", sans-serif'; x.textBaseline = 'middle'; if ('letterSpacing' in x) x.letterSpacing = '6px'; x.fillText(n, 206, 171); x.restore(); });
    return c;
  }

  window.__scene = window.__scene || {};
  window.__scene.site = {
    q: .1, bg: 'uniform float u_d;void main(){gl_FragColor=vec4(0.,0.,0.,1.);}', sky: function () { return false; },   /* the hallway covers the whole screen */
    measure: function (S) {
      var vh = innerHeight; function top(s) { var e = document.querySelector(s); return e ? (e.getBoundingClientRect().top + scrollY) / vh : null; }
      var g = document.querySelector('[data-gate]'), y0 = g ? top('[data-gate]') : 1; S.py = y0; S.pl = Math.max(.6, g ? g.offsetHeight / vh - 1 : 1);
      S.door = y0 * STEP + S.pl * STEP * .47;
      var z = ['#outcome', '#teasers', '#more', '[data-world-end]'].map(function (s) { var t = top(s); return t == null ? 1e4 : (t - .45) * STEP + .55; });
      z[0] = Math.max(z[0], S.door + 4.4); for (var i = 1; i < 4; i++) z[i] = Math.max(z[i], z[i - 1] + 1.2); S.zones = z;
    },
    depth: function (S) { var v = (S.y - S.py) / S.pl, o = Math.min(1, Math.max(0, (v - .335) / .13)); S.open = o * o * (3 - 2 * o); return S.y * STEP; },
    make: function (A) {
      var gl = A.gl, S = A.S, H = A.shader('attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', A.LIB + '\n' + HALL);
      var Q = A.shader('attribute vec4 a_p;attribute vec3 a_t;varying vec3 v_t;varying float v_z;void main(){v_t=a_t;v_z=a_p.z;gl_Position=vec4(a_p.xy,0.,1.);}',
        'precision highp float;varying vec3 v_t;varying float v_z;uniform sampler2D u_x;uniform vec2 u_res,u_off;uniform float u_k,u_dt;float ss(float a,float b,float x){return smoothstep(a,b,x);}\n' + DOOR +
        '\nvoid main(){vec4 t=texture2D(u_x,v_t.xy);if(u_dz>.03&&v_z>u_dz){vec2 P=((gl_FragCoord.xy-.5*u_res)/u_res.y-u_off)*u_dz;if(leaf(P).x>0.||octa(P)>.875)discard;}' +
        'float fo=1.-exp(-max(v_z-.42,0.)*.34);vec3 c=mix(t.rgb*1.15,vec3(.050,.135,.156)*t.a,fo*.86);float a=v_t.z;gl_FragColor=vec4(c*u_k,t.a)*a;}');
      function tex(cv, flip) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !!flip); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); }); var pot = !(cv.width & (cv.width - 1)) && !(cv.height & (cv.height - 1)); if (pot) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); return t; }
      var td = tex(paint(), 1), ts = tex(signs()), tp = null;
      /* the people come a moment after the hallway, they stand far down it */
      setTimeout(function () { people(function (cv) { if (!gl.isContextLost()) tp = tex(cv); }); }, 200);
      if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('800 60px "Barlow Condensed"', '202'), document.fonts.load('700 60px "Barlow Condensed"', 'SITE')]).then(function () { if (gl.isContextLost()) return; td = tex(paint(), 1); ts = tex(signs()); }, function () {});
      function r(k) { var x = Math.sin(k * 91.3) * 43758.5453; return x - Math.floor(x); }
      /* fifty in front of the door, a hundred behind it. An aisle stays free: that is where you walk */
      var M = [], i; for (i = 0; i < 50; i++) { var row = Math.floor(i / 5), c = i % 5, sd = (c + row) % 2 ? 1 : -1; M.push({ g: 0, t: -.13 - row * .098 - r(i) * .05, x: sd * (.078 + Math.floor(c / 2) * .080 + r(i + 90) * .045), h: .140 + r(i + 40) * .020, k: Math.floor(r(i + 7) * NP), w: r(i + 200) * 6 }); }
      for (i = 0; i < 100; i++) M.push({ g: 1, t: 1.72 + (i / 100) * 2.62 + r(i + 500) * .06, x: (i % 2 ? 1 : -1) * (.080 + r(i + 600) * .195), h: .140 + r(i + 640) * .021, k: Math.floor(r(i + 700) * NP), w: r(i + 900) * 6 });
      M.sort(function (a, b) { return b.t - a.t; });
      var B = gl.createBuffer(), D = new Float32Array((150 * 2 + 8) * 6 * 7);
      function draw(W, Hh) {
        var asp = W / Hh, cam = S.d, dz = S.door - cam, ox = (S.mx - .5) * .10, oy = (S.my - .5) * .05 - .01 - Math.sin(cam * 4.2) * .0022, k = S.in_ * S.dim, n = 0;
        gl.disable(gl.BLEND); gl.useProgram(H.p); A.clearAttr(); A.attr(H, A.quad, [['a', 2]], 2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, td);
        A.f2(H, 'u_res', W, Hh); A.f2(H, 'u_m', S.mx, S.my); A.f1(H, 'u_t', S.t); A.f1(H, 'u_c', cam); A.f1(H, 'u_dz', dz); A.f1(H, 'u_o', S.open); A.f1(H, 'u_k', k); A.f1(H, 'u_end', S.end); A.f1(H, 'u_go', S.door); gl.uniform4f(H.u.u_z, S.zones[0], S.zones[1], S.zones[2], S.zones[3]); gl.drawArrays(gl.TRIANGLES, 0, 3);
        function quad(x0, y0, x1, y1, z, u0, v0, u1, v1, al) { [[x0, y0, u0, v0], [x1, y0, u1, v0], [x0, y1, u0, v1], [x0, y1, u0, v1], [x1, y0, u1, v0], [x1, y1, u1, v1]].forEach(function (p) { D[n++] = (p[0] + ox) * 2 / asp; D[n++] = (p[1] + oy) * 2; D[n++] = z; D[n++] = 0; D[n++] = p[2]; D[n++] = p[3]; D[n++] = al; }); }
        function flush(t) { if (!n) return; gl.bindTexture(gl.TEXTURE_2D, t); gl.bindBuffer(gl.ARRAY_BUFFER, B); gl.bufferData(gl.ARRAY_BUFFER, D.subarray(0, n), gl.DYNAMIC_DRAW); A.attr(Q, B, [['a_p', 4], ['a_t', 3]], 7); gl.drawArrays(gl.TRIANGLES, 0, n / 7); n = 0; }
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(Q.p); A.clearAttr(); A.f2(Q, 'u_res', W, Hh); A.f2(Q, 'u_off', ox, oy); A.f1(Q, 'u_dz', dz); A.f1(Q, 'u_o', S.open); A.f1(Q, 'u_k', k);
        for (i = 3; i >= 0; i--) { var z = S.zones[i] - .15 - cam; if (z < .42 || z > 7) continue; var al = Math.min(1, (z - .42) / .22), w = .150 / z; quad(-w, .176 / z, w, (.176 - .075) / z, z, 0, i * .25, 1, i * .25 + .25, al); } flush(ts);
        /* each one stands on the floor and lies in the wet of it */
        M.forEach(function (m) {
          var z = S.door + m.t - cam; if (z < .10 || z > 6.5) return; var al = Math.min(1, (z - .10) / .035), h = m.h / z, y = -.1764 / z, wd = h * (PW / PH) / .93, sx = m.x / z + Math.sin(S.t * .8 + m.w) * h * .004, cx = (m.k % 4) / 4, cy = Math.floor(m.k / 4) / 2, c0 = m.w > 3 ? cx : cx + .25, c1 = m.w > 3 ? cx + .25 : cx; h /= .93; y -= h * .018;
          if (Math.abs(sx) - wd > asp * .5 + .1) return;
          quad(sx - wd / 2, y + h * .036 - h * .62, sx + wd / 2, y + h * .036, z, c0, cy + .19, c1, cy + .5, al * .07); quad(sx - wd / 2, y + h, sx + wd / 2, y, z, c0, cy, c1, cy + .5, al);
        }); if (tp) flush(tp); else n = 0;
        gl.blendFunc(gl.ONE, gl.ONE);
      }
      draw.busy = function () { return !tp; };
      return draw;
    }
  };
})();
