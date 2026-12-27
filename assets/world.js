/* ═══════════════════════════════════════════════════════════════
   JOEY — THE WORLD BEHIND THE PAGE
   One WebGL canvas per page, driven by scroll and pointer.
   <body data-world="home|arctic|stew|rain|site|wall">
     data-world-soft        calmer version for reading pages
     data-world-dim=".5"    how dark it gets behind the text
   [data-form="crowd|globe|ranks|rings|cat"]  what the crowd builds here (home)
   [data-world-lit]         full light while this block is on screen
   [data-world-end]         the light comes back at the end of the page
   No storage, no network. Reduced motion gets one still frame.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var body = document.body, root = document.documentElement, kind = body.getAttribute('data-world');
  if (!kind) return;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = innerWidth < 760 || matchMedia('(pointer: coarse)').matches && innerWidth < 1100;
  var soft = body.hasAttribute('data-world-soft') ? 1 : 0;

  /* ── shared shader tools ── */
  var LIB = [
    'precision highp float;',
    'uniform vec2 u_res,u_m;uniform float u_t,u_y,u_v,u_p,u_in,u_end,u_soft,u_cam,u_ta;uniform vec3 u_ac,u_ac2,u_tint;',
    '#define ss smoothstep',
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
    'float hash1(float n){return fract(sin(n*127.1)*43758.5453);}',
    'float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}',
    'float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*vnoise(p);p=rot(.6)*p*2.03+7.1;a*=.5;}return r;}'
  ].join('\n');
  var BG = {};

  /* ── home: two signals, violet and cyan, that weave closer the further you read ── */
  BG.home = [
    'float rib(vec2 p,float s,float w,float ph){float n=fbm(vec2(p.x*.9+ph,u_t*.05+s))*1.5-.75;float y=p.y-n*w-sin(p.x*1.1+u_t*.13+ph)*.16;',
    ' float g=exp(-abs(y)*7.);float strands=.55+.45*sin((p.x*1.7+y*7.+n*4.+ph)*9.+u_t*.35);return g*(.35+strands*.65);}',
    'void main(){vec2 uv=gl_FragCoord.xy/u_res,p=(gl_FragCoord.xy-.5*u_res)/u_res.y;p.x+=(u_m.x-.5)*.05;p.y+=(u_m.y-.5)*.03;',
    ' float gap=mix(.36,.0,ss(0.,1.,u_p));float yy=p.y-.05+sin(u_cam*6.2831)*.06;',
    ' vec2 q=rot(-.16+sin(u_cam*3.14)*.13)*vec2(p.x,yy);',
    ' float a=rib(vec2(q.x*1.05,q.y-gap*.62),1.,.62,u_y*.10),b=rib(vec2(-q.x*1.05,q.y+gap*.62),7.,.62,2.+u_y*.10);',
    ' vec3 V=mix(u_ac2,u_tint,u_ta),C=mix(u_ac,u_tint,u_ta*.8);',
    ' float neb=fbm(q*1.7+vec2(u_y*.22,u_t*.02)),neb2=fbm(q*2.6-vec2(u_y*.1,u_t*.03)+4.);',
    ' vec3 col=vec3(.010,.012,.030);col+=V*ss(.42,.95,neb)*.24+C*ss(.45,.95,neb2)*.17;',
    ' col+=V*a*.42+C*b*.36;col+=mix(V,C,.5+.5*sin(p.x*3.))*a*b*.9;',
    ' col*=mix(1.,.6,u_soft);col*=1.-ss(.35,1.25,length(p*vec2(.72,1.)))*.55;col=1.-exp(-col*1.25);gl_FragColor=vec4(col*u_in,1.);}'
  ].join('\n');

  /* ── arctic: curtains of light over an ice sea. The camera sinks under the ice as you read ── */
  BG.arctic = [
    'float tri(float x){return abs(fract(x)-.5);}',
    'float curtain(vec2 p,float t){float w=fbm(p*vec2(.55,.35)+vec2(t*.05,0.));float x=p.x+w*2.3+sin(p.y*.8+t*.08)*.5;float f=pow(1.-tri(x*.55)*2.,7.);return f*(.5+.5*vnoise(vec2(x*9.,p.y*.6+t*.3)));}',
    'vec3 aurora(vec3 rd,float t){vec3 c=vec3(0.);float h=hash(gl_FragCoord.xy+fract(t));for(int i=0;i<20;i++){float k=(float(i)+h)/20.;float z=(.75+k*1.5)/(max(rd.y,.0)+.13);vec2 p=vec2(rd.x*z*.72+u_y*.05,z*.55);',
    ' float a=curtain(p,t);vec3 lo=vec3(.05,.95,.72),mi=vec3(.12,.62,.95),hi=vec3(.42,.26,.95);vec3 cc=mix(mix(lo,mi,ss(.1,.55,k)),hi,ss(.5,1.,k));c+=cc*a*pow(1.-k,1.5)*exp(-z*.14);}return c*.30;}',
    'float ridge(float x,float s,float a){return fbm(vec2(x*s,s*3.7))*a+vnoise(vec2(x*s*5.,s))*a*.12;}',
    'void main(){vec2 p=(gl_FragCoord.xy-.5*u_res)/u_res.y;p.x+=(u_m.x-.5)*.06;float dive=ss(.0,1.15,u_y),up=u_end;',
    ' float hz=mix(-.26,.62,dive);hz=mix(hz,-.22,up);float y=p.y-hz;vec3 col;float t=u_t;',
    ' if(y>0.){vec3 rd=normalize(vec3(p.x,y*.95+.02,1.));col=mix(vec3(.004,.030,.050),vec3(.002,.006,.020),ss(0.,.8,y));col+=aurora(rd,t)*(1.15-dive*.35+up*.2);',
    '  float r1=ridge(p.x+u_y*.03+3.,1.6,.20)-.03,r2=ridge(p.x+u_y*.06+9.,2.4,.13)-.035;',
    '  if(y<r1){float s=ss(.0,.05,r1-y);col=mix(vec3(.02,.15,.17),vec3(.008,.045,.06),s)*(1.+.8*vnoise(vec2(p.x*30.,y*50.)));}',
    '  if(y<r2)col=vec3(.004,.020,.028)+vec3(.02,.10,.11)*ss(.012,.0,r2-y);',
    '  float sx=p.x-.46+u_y*.05;float mast=ss(.0022,.0006,abs(sx))*step(y,.17)+ss(.022,.018,abs(sx))*step(y,.045);col=mix(col,vec3(.004,.012,.018),clamp(mast,0.,1.));',
    '  float bl=pow(.5+.5*sin(t*1.7),12.);col+=vec3(1.,.30,.22)*exp(-length(vec2(sx,y-.172))*140.)*(.35+bl*1.6);col+=vec3(1.,.82,.5)*exp(-length(vec2(sx+.006,y-.028))*210.)*1.1;',
    ' }else{float d=-y;float z=.16/(d+.012);vec2 w=vec2(p.x*z*2.2,z*2.);',
    '  vec3 rf=normalize(vec3(p.x+(vnoise(w*vec2(6.,14.)+t*.05)-.5)*.10,d*.9+.03,1.));col=vec3(.004,.028,.038);col+=aurora(rf,t)*.55*exp(-d*2.1)*(1.-dive*.3);',
    '  vec2 g=vec2(p.x,p.y+u_y*.55)*2.1;vec2 id=floor(g);float m1=9.,m2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),c=id+o;vec2 q=o+.5+.42*sin(vec2(hash(c),hash(c+9.))*6.28)-fract(g)+(vnoise(g*3.)-.5)*.22;float l=length(q);if(l<m1){m2=m1;m1=l;}else if(l<m2)m2=l;}',
    '  float cr=ss(.055,.0,m2-m1)*(.35+.65*vnoise(g*4.));float deep=ss(.0,.45,d);col+=vec3(.05,.72,.62)*cr*deep*(.32+.30*vnoise(g*1.3+t*.1));col+=vec3(.02,.22,.25)*ss(.5,.0,m2-m1)*deep*.16;',
    '  float ray=fbm(vec2(p.x*3.+d*.8,t*.06));col+=vec3(.04,.40,.38)*ss(.45,.9,ray)*exp(-d*1.8)*deep*.7;}',
    ' vec2 sn=p*vec2(1.,1.);float sno=0.;for(int k=0;k<3;k++){float fk=float(k),sc=9.+fk*8.;vec2 q=sn*sc+vec2(t*(.5+fk*.25)+u_v*.4,t*(1.1+fk*.4)+u_y*sc*.35);vec2 i=floor(q),f=fract(q)-.5;float h=hash(i+fk*7.);sno+=ss(.085,.0,length(f-(vec2(h,fract(h*17.))-.5)*.6))*step(.72,h)*(.7-fk*.17);}',
    ' col+=vec3(.65,.95,.95)*sno*.45;col=1.-exp(-col*1.15);col*=mix(1.,.62,u_soft);gl_FragColor=vec4(col*u_in,1.);}'
  ].join('\n');

  /* ── stew: the inside of a warm orange tavern pot. Steam, embers, broth ── */
  BG.stew = [
    'void main(){vec2 uv=gl_FragCoord.xy/u_res,p=(gl_FragCoord.xy-.5*u_res)/u_res.y;p.x+=(u_m.x-.5)*.05;float t=u_t;',
    ' vec2 q=p*1.35+vec2(0.,-u_y*.30);float w1=fbm(q+vec2(0.,-t*.05)),w2=fbm(q*1.9+w1*1.8+vec2(t*.04,-t*.09)+3.);',
    ' vec3 deep=vec3(.36,.085,.012),mid=vec3(.93,.33,.055),hot=vec3(1.,.64,.20),cream=vec3(1.,.90,.70);',
    ' float h=uv.y;float m=w2*.95+w1*.45-.42+(.5-abs(h-.55))*.25;vec3 col=mix(deep,mid,ss(-.05,.62,m));col=mix(col,hot,ss(.45,.95,m)*.75);',
    ' float st=ss(.52,.86,fbm(vec2(p.x*2.2+w1*1.5,p.y*1.1-t*.16-u_y*.4)));col=mix(col,cream,st*.20);',
    ' float wave=-.40+.035*sin(p.x*4.+t*.9)+.02*sin(p.x*9.-t*1.3)+u_end*.05-ss(.0,1.,u_y)*.5+u_end*.46;float sf=p.y-wave;',
    ' float sk=ss(.003,-.003,sf);if(sk>0.){vec3 br=mix(vec3(1.,.55,.13),vec3(.62,.18,.02),ss(0.,-.5,sf));float cau=vnoise(vec2(p.x*7.,sf*13.-t*.4)+w1*3.);br+=vec3(1.,.72,.3)*ss(.62,.9,cau)*.45;br+=cream*ss(-.012,0.,sf)*.8;',
    '  for(int i=0;i<7;i++){float fi=float(i);vec2 c=vec2((hash1(fi+3.)-.5)*1.9,wave-.06-fract(hash1(fi)+t*(.05+.05*hash1(fi+8.)))*.0-.05*hash1(fi+5.));float r=.018+.03*hash1(fi+2.);float d=length((p-c)*vec2(1.,1.4));br+=cream*ss(.006,.0,abs(d-r))*.5;}col=mix(col,br,sk);}',
    ' for(int k=0;k<3;k++){float fk=float(k),s=5.+fk*4.;vec2 g=p*s+vec2(sin(t*.3+fk)*.6,-t*(.45+fk*.2)-u_y*s*.45);vec2 i=floor(g),f=fract(g)-.5;float hh=hash(i+fk*11.);float d=length(f-(vec2(hh,fract(hh*19.))-.5)*.6);col+=vec3(1.,.86,.45)*step(.8,hh)*(ss(.05,.0,d)+.25*exp(-d*9.))*(.55+.45*sin(t*3.+hh*40.));}',
    ' col*=1.-ss(.5,1.2,length(p*vec2(.62,1.)))*.55;gl_FragColor=vec4(col*u_in,1.);}'
  ].join('\n');

  /* ── rain: the red terminal behind Crimson. Katakana falls, five layers deep ── */
  BG.rain = [
    'uniform sampler2D u_a;',
    'float glyph(vec2 id,vec2 f,float s){float n=floor(hash(id+floor(u_t*(1.+3.*hash(id.yx))*.35+s))*64.);vec2 c=vec2(mod(n,8.),floor(n/8.));vec2 g=clamp(vec2(f.x,1.-f.y),.04,.96);return texture2D(u_a,(c+g)/8.).r;}',
    'void main(){vec2 p=(gl_FragCoord.xy-.5*u_res)/u_res.y;p.x+=(u_m.x-.5)*.03;vec3 col=vec3(.022,.002,.005);',
    ' col+=vec3(.36,.012,.035)*exp(-length(p-vec2(.42-.3*sin(u_cam*3.1),.12))*1.9)*.55+vec3(.22,.0,.02)*fbm(p*2.2+vec2(0.,u_y*.3))*.35;',
    ' for(int k=0;k<4;k++){float fk=float(k),sc=mix(13.,42.,fk/3.),dp=1.-fk*.2;vec2 q=vec2(p.x+(u_m.x-.5)*.05*dp,p.y+u_y*(.42-.09*fk))*sc;q.x+=fk*3.7;',
    '  float cx=floor(q.x),sp=(1.6+3.4*hash1(cx+fk*31.))*(1.+min(abs(u_v),3.)*.25);float on=step(.40+fk*.05,hash1(cx*1.7+fk*13.));',
    '  float len=9.+16.*hash1(cx+7.+fk);float hd=fract((q.y*.9+u_t*sp)/ (len*2.4)+hash1(cx+5.*fk))*len*2.4;vec2 id=vec2(cx,floor(q.y));vec2 f=fract(q);',
    '  float hq=fract((id.y*.9+u_t*sp)/(len*2.4)+hash1(cx+5.*fk))*len*2.4;float tr=ss(len,0.,hq)*on;float head=ss(1.3,.0,hq)*on;float g=glyph(id+fk*17.,f,fk);',
    '  vec3 c=mix(vec3(.62,.018,.05),vec3(1.,.10,.17),tr);col+=g*(c*tr*.85+vec3(1.,.72,.72)*head*1.1)*dp*dp*(k==0?.50:1.);}',
    ' float sl=.88+.12*sin(gl_FragCoord.y*1.6);col*=sl;float gl=step(.985,hash1(floor(u_t*2.)+floor(p.y*22.)))*step(.7,hash1(floor(u_t*.7)));col+=vec3(.55,.02,.06)*gl*.4;',
    ' col*=1.-ss(.45,1.2,length(p*vec2(.7,1.)))*.6;gl_FragColor=vec4(col*u_in,1.);}'
  ].join('\n');

  /* ── site: you walk down the facility. Scroll is your legs ── */
  BG.site = [
    'void main(){vec2 p=(gl_FragCoord.xy-.5*u_res)/u_res.y;vec2 q=p-vec2((u_m.x-.5)*.16,(u_m.y-.5)*.09-.01);q.x+=sin(u_t*.13)*.012;q.y+=sin(u_t*.9+u_y*7.)*.0035;',
    ' vec2 bx=vec2(.62,.40);vec2 a=abs(q)/bx;float cut=(a.x+a.y)*.62;float m=max(max(a.x,a.y),cut);float z=.42/max(m,.012);float tr=z+u_y*2.3+u_cam*0.;',
    ' float side=step(a.y,a.x),corner=step(max(a.x,a.y),cut),up=step(0.,q.y);float wall=(side>.5?q.y/bx.y:q.x/bx.x)/m;float f=fract(tr*.5);float cell=floor(tr*.5);',
    ' float fl=hash1(cell*3.1);float L=fl<.16?.12+.55*step(.5,vnoise(vec2(u_t*9.,cell))):1.;L*=.9+.1*sin(u_t*50.+cell);',
    ' vec3 steel=vec3(.040,.075,.090)*(.62+.45*vnoise(vec2(tr*7.,wall*9.)))*(.8+.35*vnoise(vec2(tr*40.,wall*3.)));',
    ' float seam=ss(.035,0.,abs(f-.5)*2.-.0)+ss(.022,.0,abs(fract(wall*2.5+.5)-.5));vec3 col=steel*(1.-seam*.55);',
    ' vec3 lc=mix(vec3(.45,.90,1.),vec3(1.,.42,.20),step(.94,hash1(cell+20.)));',
    ' float strip=(1.-side)*up*(1.-corner)*ss(.17,.12,abs(wall))*ss(.33,.27,abs(f-.5));float pool=exp(-abs(f-.5)*3.);',
    ' col+=lc*strip*L*mix(2.6,.55,step(u_res.x,u_res.y));col+=lc*L*pool*((1.-side)*up*.12+side*ss(-1.,1.,wall*sign(1.))*.13+(1.-side)*(1.-up)*.20*exp(-wall*wall*1.6)+corner*.10);',
    ' float pipe=corner*ss(.16,.0,abs(fract((a.x-a.y)*3.)-.5))+side*(ss(.05,.0,abs(wall-.52))+ss(.03,.0,abs(wall-.40)));col+=vec3(.10,.17,.19)*pipe*(.4+pool*L);',
    ' float fr=(1.-side)*(1.-up)*(1.-corner);col+=fr*vec3(.95,.70,.10)*ss(.045,.03,abs(abs(wall)-.66))*step(.5,fract(tr*5.+wall*.8))*.20*(.3+pool*L);col+=fr*lc*L*ss(.2,.0,abs(wall))*pool*.24*vnoise(vec2(wall*26.,tr*2.6));',
    ' float rib=ss(.07,.03,abs(f-.02))+ss(.07,.03,abs(f-.98));col=mix(col,vec3(.018,.032,.038)+vec3(.30,.55,.62)*ss(.05,.0,abs(abs(f-.5)-.44))*.10*L,rib*.85);',
    ' float led=side*ss(.05,.0,length(vec2((f-.2)*2.,(wall+.15)*1.)))*step(.45,hash1(cell+41.));col+=vec3(1.,.30,.12)*led*(.4+.6*step(.5,fract(u_t*.7+hash1(cell))))*1.6;',
    ' col*=exp(-max(z-.42,0.)*.30);col*=1.55;vec3 far=vec3(.10,.30,.36)*(1.+.25*sin(u_t*.7));col+=far*ss(.13,.0,m)*(.7+u_end*2.2);col+=vec3(.30,.75,.85)*exp(-m*5.5)*(.25+u_end*.9);',
    ' float haze=fbm(vec2(p.x*2.+u_t*.04,p.y*3.+u_t*.02));col+=vec3(.05,.13,.15)*haze*.35*ss(.0,.8,1.-m*.5);',
    ' col*=1.-ss(.55,1.25,length(p*vec2(.62,1.)))*.45;gl_FragColor=vec4(col*u_in,1.);}'
  ].join('\n');

  /* ── Sync Games: a wall of lamps that plays whatever game is on screen ── */
  BG.wall = [
    'uniform sampler2D u_a,u_b;uniform float u_mix,u_cell;uniform vec4 u_ping;uniform vec2 u_aa,u_ba;',
    'vec2 cover(vec2 uv,vec2 as,float asp){float ia=as.x/as.y;return ia>asp?vec2((uv.x-.5)*asp/ia+.5,uv.y):vec2(uv.x,(uv.y-.5)*ia/asp+.5);}',
    'void main(){',
    ' float asp=u_res.x/u_res.y,t=u_t;vec2 px=gl_FragCoord.xy/u_cell,id=floor(px),f=fract(px)-.5;vec2 g=u_res/u_cell,c=(id+.5)/g;',
    ' float h=hash(id);vec2 pc=vec2(c.x*asp,c.y),pm=vec2(u_m.x*asp,u_m.y);float dm=length(pc-pm);',
    ' vec2 s=c;s.y+=sin(c.x*9.+t*.6)*.004;s+=(u_m-.5)*.02;s=(s-.5)*.92+.5;',
    ' vec3 A=texture2D(u_a,cover(s,u_aa,asp)).rgb,B=texture2D(u_b,cover(s,u_ba,asp)).rgb;',
    ' float w=u_mix*1.9-(c.x*.45+(1.-c.y)*.3+h*.25),k=clamp(w*3.,0.,1.);vec3 col=mix(A,B,k);float flip=k*(1.-k)*4.;',
    ' col=pow(col,vec3(1.25));col=mix(vec3(dot(col,vec3(.3,.59,.11))),col,1.35);',
    ' col+=mix(u_ac2,u_ac,h)*flip*.9;',
    ' float r=u_ping.z,dp=length(pc-vec2(u_ping.x*asp,u_ping.y)),ring=exp(-pow((dp-r*1.5)*9.,2.))*u_ping.w;col+=mix(u_ac,vec3(1.),.3)*ring*.7;',
    ' float near=exp(-dm*5.);col*=1.+near*1.5;col+=mix(u_ac2,u_ac,c.x)*near*.05;',
    ' float tw=.82+.18*sin(t*(1.+h*2.5)+h*40.);float lum=dot(col,vec3(.33)),rad=mix(.17,.46,clamp(lum*1.5+near*.25+flip*.2+ring*.2,0.,1.));',
    ' float dot_=ss(rad+.09,rad-.05,length(f));vec3 off=vec3(.012,.013,.026)*ss(.42,.3,length(f));',
    ' vec3 outc=off+col*dot_*tw*u_dim+col*.10*u_dim;',
    ' outc*=1.-ss(.35,1.15,length((c-.5)*vec2(1.15,1.)))*.5;gl_FragColor=vec4(outc*u_in,1.);}'
  ].join('\n').replace('uniform float u_mix,u_cell;', 'uniform float u_mix,u_cell,u_dim;');

  var BLIT = 'precision highp float;uniform sampler2D u_x;uniform vec2 u_res;uniform float u_t,u_glow;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'void main(){vec3 c=texture2D(u_x,gl_FragCoord.xy/u_res).rgb;gl_FragColor=vec4(c*u_glow+(h(gl_FragCoord.xy+fract(u_t)*91.)-.5)/90.,1.);}';

  /* ── state ── */
  var cv, gl, raf = 0, alive = false, W = 0, H = 0, dpr = 1, q = small ? .5 : .6, fw = 0, fh = 0;
  if (kind === 'arctic') q = small ? .42 : .5;
  if (kind === 'rain') q = small ? .8 : .9;
  var S = { t: 0, y: 0, v: 0, p: 0, end: 0, mx: .5, my: .6, ta: 0, tint: [.13, .78, 1], maxY: 1, dim: 0, form: 0 };
  var want = { y: 0, mx: .5, my: .6, ta: 0, tint: [.13, .78, 1] };
  var last = 0, slow = 0, frames = 0, prog, blit, fbo, ftex, extra = [], drawn = 0, ac, ac2, endEl = null, atlas = null;

  function rgb(name, fb) {
    var v = getComputedStyle(body).getPropertyValue(name).trim().split(/[ ,]+/).map(Number);
    return v.length >= 3 && !v.some(isNaN) ? v.slice(0, 3).map(function (x) { return x / 255; }) : fb;
  }
  function shader(vs, fs) {
    function mk(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console && !gl.isContextLost()) console.warn('world', kind, gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs); if (!a || !b) return null;
    var p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    var o = { p: p, u: {}, a: {} }, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i, x;
    for (i = 0; i < n; i++) { x = gl.getActiveUniform(p, i); o.u[x.name.replace('[0]', '')] = gl.getUniformLocation(p, x.name); }
    n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (i = 0; i < n; i++) { x = gl.getActiveAttrib(p, i); o.a[x.name] = gl.getAttribLocation(p, x.name); }
    return o;
  }
  function buf(d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }
  var used = [];
  function attr(P, b, list, stride) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b); var off = 0;
    list.forEach(function (l) { var loc = P.a[l[0]]; if (loc !== undefined) { gl.enableVertexAttribArray(loc); if (used.indexOf(loc) < 0) used.push(loc); gl.vertexAttribPointer(loc, l[1], gl.FLOAT, false, stride * 4, off * 4); } off += l[1]; });
  }
  function clearAttr() { used.forEach(function (l) { gl.disableVertexAttribArray(l); }); used = []; }
  function f1(P, n, a) { if (P.u[n]) gl.uniform1f(P.u[n], a); }
  function f2(P, n, a, b) { if (P.u[n]) gl.uniform2f(P.u[n], a, b); }
  function f3(P, n, a) { if (P.u[n]) gl.uniform3f(P.u[n], a[0], a[1], a[2]); }
  function rnd(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

  /* ── stars / snow dust: depth you can feel when you scroll ── */
  function stars(n, up, k) {
    var r = rnd(7), d = [], i; for (i = 0; i < n; i++) d.push(r() * 2 - 1, r(), .15 + r() * .85, r());
    var b = buf(new Float32Array(d));
    var P = shader('attribute vec4 a_s;uniform float u_y,u_t,u_d,u_up,u_asp;uniform vec2 u_m;varying float v;varying float h;void main(){float z=a_s.z;float y=fract(a_s.y+u_y*.16*z);y=u_up>.5?mix(.25,1.05,y):y*1.1-.05;vec2 p=vec2(a_s.x*1.06-(u_m.x-.5)*.08*z,y*2.-1.);gl_Position=vec4(p,0.,1.);v=(.35+.65*sin(u_t*(.6+a_s.w*2.)+a_s.w*50.))*z;h=a_s.w;gl_PointSize=(1.+z*z*2.6)*u_d;}',
      'precision mediump float;varying float v,h;uniform float u_k;uniform vec3 u_a,u_b;void main(){float d=length(gl_PointCoord-.5);vec3 c=h>.86?u_a:h<.12?u_b:vec3(.8,.9,1.);gl_FragColor=vec4(c*smoothstep(.5,.05,d)*max(v,0.)*u_k,1.);}');
    return function () { gl.useProgram(P.p); clearAttr(); attr(P, b, [['a_s', 4]], 4); f1(P, 'u_y', S.y); f1(P, 'u_t', S.t); f1(P, 'u_d', dpr); f1(P, 'u_up', up); f2(P, 'u_m', S.mx, S.my); f1(P, 'u_k', k * S.in_ * (.35 + .65 * S.dim)); f3(P, 'u_a', ac); f3(P, 'u_b', ac2); gl.drawArrays(gl.POINTS, 0, n); };
  }

  /* ── home: every point is a member. Scroll decides what they build together ── */
  var FORMS = ['crowd', 'orbit', 'globe', 'ranks', 'rings', 'cat'], stops = [];
  function crowdOf(n) {
    var r = rnd(91), F = {}, i, a, b, k, u;
    function arr(fn) { var o = new Float32Array(n * 3); for (i = 0; i < n; i++) { var v = fn(i, i / n); o[i * 3] = v[0]; o[i * 3 + 1] = v[1]; o[i * 3 + 2] = v[2]; } return o; }
    /* a crowd at a show, seen from the stage */
    F.crowd = arr(function () { var z = Math.pow(r(), .7) * 5.2 - 1.2, x = (r() * 2 - 1) * (2.2 + (z + 1.2) * .9); return [x, -.95 + Math.sin(x * 2.1 + z) * .05 + r() * .05, -z]; });
    /* loose people drifting around the cat */
    F.orbit = arr(function () { a = r() * 6.283; k = Math.pow(r(), .5); var R = 1.02 + k * .95; return [.98 + Math.cos(a) * R, .04 + Math.sin(a) * R * .9, (r() - .5) * 1.4]; });
    F.globe = arr(function (i, t) { b = Math.acos(1 - 2 * (t + .5 / n)); a = i * 2.39996; k = .98 + (r() > .86 ? r() * .5 : 0); return [Math.sin(b) * Math.cos(a) * k, Math.cos(b) * k, Math.sin(b) * Math.sin(a) * k]; });
    /* a staff team: one at the top, wider rows below */
    F.ranks = arr(function () { u = Math.floor(Math.pow(r(), .55) * 6); var w = .12 + u * .30, seat = Math.round((r() * 2 - 1) * (u + 1) * 1.5) / ((u + 1) * 1.5); return [seat * w * 1.25 + (r() - .5) * .07, .95 - u * .37 + (r() - .5) * .07, (r() - .5) * .5]; });
    F.rings = arr(function () { u = Math.floor(r() * 4); a = r() * 6.283; k = .36 + u * .30; var th = u * .55 + .4, x = Math.cos(a) * k * 1.25, y = Math.sin(a) * k * 1.25; return [x + (r() - .5) * .03, y * Math.cos(th) + (r() - .5) * .03, y * Math.sin(th)]; });
    F.cat = F.rings;
    return F;
  }
  function catPoints(n, done) {
    var im = new Image(); im.onload = function () {
      var c = document.createElement('canvas'), s = 200; c.width = c.height = s; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, s, s);
      var d; try { d = x.getImageData(0, 0, s, s).data; } catch (e) { return; }
      var pts = [], i; for (i = 0; i < s * s; i++) if (d[i * 4 + 3] > 120 && d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2] > 190) pts.push(i);
      if (pts.length < 100) return; var r = rnd(5), o = new Float32Array(n * 3);
      for (i = 0; i < n; i++) { var k = pts[Math.floor(r() * pts.length)], px = k % s, py = Math.floor(k / s), dust = r() > .93; o[i * 3] = (px / s - .5) * 2.3 + (r() - .5) * (dust ? .9 : .012); o[i * 3 + 1] = (.5 - py / s) * 2.3 + (r() - .5) * (dust ? .9 : .012); o[i * 3 + 2] = (r() - .5) * (dust ? .8 : .16); }
      done(o);
    }; im.src = '/assets/favicon.svg';
  }
  function crowd(n) {
    var F = crowdOf(n), B = {}, r = rnd(33), rn = new Float32Array(n * 2), i; for (i = 0; i < n; i++) { rn[i * 2] = r(); rn[i * 2 + 1] = r(); }
    FORMS.forEach(function (k) { B[k] = buf(F[k]); }); var rb = buf(rn);
    catPoints(n, function (o) { if (gl.isContextLost()) return; B.cat = buf(o); if (calm) kick(); });
    var P = shader([
      'attribute vec3 a_a,a_b;attribute vec2 a_r;uniform float u_k,u_t,u_asp,u_d,u_flat,u_sa,u_sb,u_spin,u_sp2;uniform vec2 u_m,u_oa,u_ob;varying float v_r,v_z,v_mv;',
      'vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}',
      'void main(){float d=a_r.x*.45,k=clamp((u_k-d)/.55,0.,1.);k=k*k*(3.-2.*k);vec3 A=ry(a_a,u_spin),B=ry(a_b,u_sp2);A=A*u_sa+vec3(u_oa,0.);B=B*u_sb+vec3(u_ob,0.);vec3 p=mix(A,B,k);float mv=k*(1.-k)*4.;v_mv=mv;',
      ' p+=mv*.55*vec3(sin(a_r.y*40.+p.y*3.),cos(a_r.x*50.+p.x*3.),sin(a_r.x*30.));p.y+=sin(u_t*(1.4+a_r.x*2.6)+a_r.y*30.)*.012*(1.+u_flat*2.6);p.x+=cos(u_t*.7+a_r.x*44.)*.008;',
      ' p=ry(p,(u_m.x-.5)*.22);p=rx(p,-(u_m.y-.5)*.14);float z=p.z+3.1;z=max(z,.25);gl_Position=vec4(p.x*1.62/z/u_asp*1.,p.y*1.62/z,0.,1.);v_z=clamp(1.7-z*.32,.12,1.3);v_r=a_r.y;gl_PointSize=clamp((2.8+a_r.x*a_r.x*4.2)*u_d*2.6/z,1.5,14.*u_d);}'
    ].join('\n'), 'precision mediump float;varying float v_r,v_z,v_mv;uniform vec3 u_a,u_b,u_c;uniform float u_i,u_ta;void main(){vec2 q=gl_PointCoord-.5;float d=length(q);float c=smoothstep(.5,.0,d);vec3 col=mix(u_b,u_a,smoothstep(.2,.8,v_r));col=mix(col,u_c,u_ta*.8);col=mix(col,vec3(1.),smoothstep(.22,.0,d)*.6);gl_FragColor=vec4(col*c*c*v_z*u_i*(1.+v_mv*.6),1.);}');
    /* where each shape stands on a wide screen, and how big */
    var PLACE = { crowd: [0, 0, 1], orbit: [0, 0, 1], globe: [.0, .0, 1.05], ranks: [.95, 0, 1], rings: [0, 0, 1.25], cat: [.0, .0, 1.0] };
    var cur = 'orbit', nxt = 'orbit', k = 1;
    return function () {
      var y = S.y * innerHeight + innerHeight * .55, want_ = stops.length ? stops[0] : { f: 'orbit' };
      stops.forEach(function (s) { if (s.y <= y) want_ = s; });
      if (want_.f !== nxt && (k >= 1 || calm)) { cur = nxt; nxt = want_.f; k = calm ? 1 : 0; S.at = [S.to || [0, 0, 1], null]; }
      if (k < 1) k = Math.min(1, k + S.dt / 1.7);
      function pl(f, s) { var p = PLACE[f], ax = s && s.x != null ? s.x : p[0], ay = s && s.oy != null ? s.oy : p[1], sc = (s && s.s) || p[2]; var narrow = W / H < 1; return narrow ? [f === 'orbit' ? -.98 : ax * .1, ay + (f === 'orbit' ? -.25 : 0), sc * (f === 'crowd' ? 1 : .62)] : [ax, ay, sc]; }
      var to = pl(nxt, want_), from = S.from && cur !== nxt && k < 1 ? S.from : to; if (k >= 1) S.from = to; S.to = to;
      gl.useProgram(P.p); clearAttr(); attr(P, B[cur], [['a_a', 3]], 3); attr(P, B[nxt], [['a_b', 3]], 3); attr(P, rb, [['a_r', 2]], 2);
      function spin(f) { return f === 'globe' || f === 'rings' ? S.t * .16 + S.y * .5 : f === 'cat' ? Math.sin(S.t * .4) * .35 : f === 'ranks' ? Math.sin(S.t * .3) * .3 : 0; }
      f1(P, 'u_k', k); f1(P, 'u_t', S.t); f1(P, 'u_asp', W / H); f1(P, 'u_d', dpr); f1(P, 'u_flat', nxt === 'crowd' ? 1 : 0); f2(P, 'u_m', S.mx, S.my);
      f1(P, 'u_spin', spin(cur)); f1(P, 'u_sp2', spin(nxt)); f1(P, 'u_sa', from[2]); f1(P, 'u_sb', to[2]); f2(P, 'u_oa', from[0], from[1]); f2(P, 'u_ob', to[0], to[1]);
      f3(P, 'u_a', ac); f3(P, 'u_b', ac2); f3(P, 'u_c', S.tint); f1(P, 'u_ta', S.ta); f1(P, 'u_i', S.in_ * (soft ? .6 : 1.25) * (.6 + .4 * S.dim)); gl.drawArrays(gl.POINTS, 0, n);
    };
  }

  /* ── stew: twenty-sided dice, real numbers on real faces ── */
  function dice() {
    var g = (1 + Math.sqrt(5)) / 2, V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(function (v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; });
    var T = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    var N = [20, 8, 14, 2, 12, 18, 10, 4, 16, 6, 1, 13, 7, 19, 9, 3, 11, 17, 5, 15], d = [];
    T.forEach(function (t, i) {
      var a = V[t[0]], b = V[t[1]], c = V[t[2]], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(n[0], n[1], n[2]); n = n.map(function (x) { return x / l; });
      var cx = (N[i] - 1) % 5, cy = Math.floor((N[i] - 1) / 5), uv = [[.5, 1.02], [.03, .2], [.97, .2]], bc = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      [a, b, c].forEach(function (p, k) { d.push(p[0], p[1], p[2], n[0], n[1], n[2], (cx + uv[k][0]) / 5, (cy + 1 - uv[k][1]) / 4, bc[k][0], bc[k][1], bc[k][2]); });
    });
    var b = buf(new Float32Array(d)), c = document.createElement('canvas'); c.width = 640; c.height = 512; var x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 640, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '52px Knewave, sans-serif';
    for (var i = 0; i < 20; i++) { var px = (i % 5) * 128 + 64, py = Math.floor(i / 5) * 128 + 70; x.fillText(i + 1, px, py); if (i === 5 || i === 8) x.fillRect(px - 14, py + 28, 28, 5); }
    var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    var P = shader('attribute vec3 a_p,a_n,a_bc;attribute vec2 a_uv;uniform mat3 u_r;uniform vec3 u_o;uniform float u_s,u_asp;varying vec3 v_n,v_bc,v_w;varying vec2 v_uv;void main(){vec3 p=u_r*a_p*u_s;v_n=u_r*a_n;v_bc=a_bc;v_uv=a_uv;v_w=p;vec3 w=p+u_o;float z=3.-w.z;gl_Position=vec4(w.x*1.9/z/u_asp,w.y*1.9/z,0.,1.);}',
      'precision mediump float;varying vec3 v_n,v_bc,v_w;varying vec2 v_uv;uniform sampler2D u_x;uniform vec3 u_c1,u_c2,u_ink;uniform float u_a,u_f;void main(){vec3 n=normalize(v_n);vec3 L=normalize(vec3(-.45,.8,.6));float df=max(dot(n,L),0.);float rim=pow(1.-max(n.z,0.),2.5);vec3 h=normalize(L+vec3(0.,0.,1.));float sp=pow(max(dot(n,h),0.),42.);vec3 c=mix(u_c2,u_c1,df*.85+.15);c+=vec3(1.,.75,.4)*rim*.35+vec3(1.)*sp*.55;float e=min(min(v_bc.x,v_bc.y),v_bc.z);c=mix(c*1.45+.05,c,smoothstep(.0,.045,e));float tx=texture2D(u_x,v_uv).r;c=mix(c,u_ink,smoothstep(.35,.6,tx));gl_FragColor=vec4(mix(c,vec3(.93,.36,.08),u_f)*u_a,u_a);}');
    /* the big one rolls beside the headline, the rest fall past at their own depth */
    var D = [], r = rnd(17); D.push({ x: 0, y: 0, s: 0, hero: 1, c: 0, a: 1, p: 1 });
    for (i = 0; i < (small ? 6 : 13); i++) D.push({ x: (i % 2 ? 1 : -1) * (.62 + r() * .55), y: r(), z: -.4 - r() * 3, s: .10 + r() * .24, c: i % 3, a: r() * 6, p: .5 + r() * .8 });
    var COL = [[[1, .58, .18], [.66, .17, .02], [1, .96, .86]], [[1, .95, .85], [.86, .56, .32], [.55, .13, .01]], [[.62, .20, .05], [.28, .05, .0], [1, .8, .45]]];
    function mat(a, b, c) { var ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cc = Math.cos(c), sc = Math.sin(c); return new Float32Array([cb * cc, sa * sb * cc + ca * sc, -ca * sb * cc + sa * sc, -cb * sc, -sa * sb * sc + ca * cc, ca * sb * sc + sa * cc, sb, -sa * cb, ca * cb]); }
    return function () {
      gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.useProgram(P.p); clearAttr(); attr(P, b, [['a_p', 3], ['a_n', 3], ['a_uv', 2], ['a_bc', 3]], 11); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); f1(P, 'u_asp', W / H); f1(P, 'u_a', S.in_ * (.5 + .5 * S.dim));
      D.slice(1).sort(function (a, b) { return a.z - b.z; }).forEach(function (o) {
        var span = 4.4 + Math.abs(o.z) * 1.3, y = ((o.y * span + S.y * .85 * o.p) % span) - span / 2, asp = W / H;
        gl.uniformMatrix3fv(P.u.u_r, false, mat(o.a + S.y * 1.7 * o.p + S.t * .12, o.a * 2 + S.y * 1.1 + S.t * .17, o.a)); f3(P, 'u_o', [o.x * asp * (1 + Math.abs(o.z) * .3) - (S.mx - .5) * .25 * o.p, y, o.z]); f1(P, 'u_s', o.s * (asp < 1 ? .7 : 1)); f3(P, 'u_c1', COL[o.c][0]); f3(P, 'u_c2', COL[o.c][1]); f3(P, 'u_ink', COL[o.c][2]); f1(P, 'u_f', Math.min(.78, Math.abs(o.z) * .2 + (o.x < 0 ? .42 : 0))); gl.drawArrays(gl.TRIANGLES, 0, 60);
      });
      gl.disable(gl.CULL_FACE); gl.enable(gl.BLEND);
    };
  }

  /* ── rain: a globe of members, wired together ── */
  function globe() {
    var n = small ? 260 : 620, p = [], i, j, a, b, L = [], r = rnd(3);
    for (i = 0; i < n; i++) { b = Math.acos(1 - 2 * (i + .5) / n); a = i * 2.39996; p.push([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]); }
    var pd = []; p.forEach(function (v) { pd.push(v[0], v[1], v[2], r(), 0); });
    var hubs = []; for (i = 0; i < 16; i++) hubs.push(p[Math.floor(r() * n)]);
    for (i = 0; i < hubs.length; i++) for (j = i + 1; j < hubs.length; j++) { var A = hubs[i], B = hubs[j], dt = A[0] * B[0] + A[1] * B[1] + A[2] * B[2]; if (dt < .15 || dt > .96) continue; var ph = r(), sg = 18, prev = null; for (var s = 0; s <= sg; s++) { var t = s / sg, v = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t], l = Math.hypot(v[0], v[1], v[2]), hh = 1 + Math.sin(t * Math.PI) * .22; v = [v[0] / l * hh, v[1] / l * hh, v[2] / l * hh, t, ph + 2]; if (prev) L = L.concat(prev, v); prev = v; } }
    for (i = -3; i <= 3; i++) { var la = i * .4; for (j = 0; j < 64; j++) [j, j + 1].forEach(function (k) { var o = k / 64 * 6.2832; L.push(Math.cos(la) * Math.cos(o), Math.sin(la), Math.cos(la) * Math.sin(o), 0, 0); }); }
    var pb = buf(new Float32Array(pd)), lb = buf(new Float32Array(L));
    var P = shader('attribute vec3 a_p;attribute vec2 a_k;uniform float u_t,u_asp,u_s,u_pt,u_rot;uniform vec2 u_o,u_m;varying float v_z,v_e,v_h;void main(){float a=u_rot,c=cos(a),s=sin(a);vec3 p=vec3(a_p.x*c+a_p.z*s,a_p.y,a_p.z*c-a_p.x*s);float t=.38+(u_m.y-.5)*.3;p=vec3(p.x,p.y*cos(t)-p.z*sin(t),p.y*sin(t)+p.z*cos(t));v_z=p.z;v_e=a_k.x;v_h=a_k.y;float z=3.2-p.z;gl_Position=vec4((p.x*u_s*3.2/z+u_o.x)/u_asp,p.y*u_s*3.2/z+u_o.y,0.,1.);gl_PointSize=(1.6+a_k.x*2.4+max(p.z,0.)*1.6)*u_pt;}',
      'precision highp float;varying float v_z,v_e,v_h;uniform float u_i,u_pt,u_t;void main(){float f=smoothstep(-1.1,1.,v_z)*.9+.1;vec3 c=vec3(1.,.13,.22);float a=f;if(u_pt>0.){float d=length(gl_PointCoord-.5);a*=smoothstep(.5,.1,d);c=mix(c,vec3(1.,.72,.72),smoothstep(.75,1.,v_e));}else if(v_h>1.5){float w=fract(v_e-u_t*.35+v_h);a*=.18+1.4*smoothstep(.82,1.,w);c=mix(c,vec3(1.,.8,.8),smoothstep(.9,1.,w));}else a*=.14;gl_FragColor=vec4(c*a*u_i,1.);}');
    return function () {
      var nar = W / H < 1, y0 = Math.max(0, 1 - S.y * .75), sz = nar ? .42 : .62;
      gl.useProgram(P.p); f1(P, 'u_t', S.t); f1(P, 'u_asp', W / H); f1(P, 'u_rot', S.t * .14 + S.y * .9); f2(P, 'u_m', S.mx, S.my); f1(P, 'u_s', sz * (1 + S.end * .5));
      var ox = nar ? .12 : 1.02 - S.end * 1.02 - (1 - S.end) * Math.sin(Math.min(S.y, 40) * .55) * .0, oy = nar ? .34 + S.y * .35 * (1 - S.end) : .02 + (S.y < 1.2 ? S.y * .5 : .6) * (1 - S.end) - S.end * .0;
      var k = Math.max(y0, S.end) * .95 + .10; f2(P, 'u_o', ox, oy); f1(P, 'u_i', S.in_ * k * (.4 + .6 * S.dim));
      f1(P, 'u_pt', 0); clearAttr(); attr(P, lb, [['a_p', 3], ['a_k', 2]], 5); gl.drawArrays(gl.LINES, 0, L.length / 5);
      f1(P, 'u_pt', dpr); attr(P, pb, [['a_p', 3], ['a_k', 2]], 5); gl.drawArrays(gl.POINTS, 0, n);
    };
  }
  function glyphs() {
    var c = document.createElement('canvas'), s = 512; c.width = c.height = s; var x = c.getContext('2d'), k = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789ABCDEF<>_#';
    x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 50px "Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans CJK JP","Noto Sans JP",monospace';
    /* no Japanese font on this machine: draw stroke marks of the same weight instead of empty boxes */
    x.save(); function ink(ch) { x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.fillText(ch, 32, 34); return [].join.call(x.getImageData(0, 0, 64, 64).data, ''); } var has = ink('ア') !== ink('ネ'); x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.restore(); var r = rnd(11);
    for (var i = 0; i < 64; i++) { var px = (i % 8) * 64 + 32, py = Math.floor(i / 8) * 64 + 34; if (has || i > 45) x.fillText(k[i], px, py); else { x.lineWidth = 6; x.strokeStyle = '#fff'; x.beginPath(); for (var j = 0; j < 3; j++) { var ax = px - 18 + Math.round(r() * 2) * 18, ay = py - 20 + Math.round(r() * 2) * 20, h = r() > .5; x.moveTo(ax, ay); x.lineTo(h ? px + 18 - (ax - px) * .2 : ax + 4, h ? ay + 3 : py + 20); } x.stroke(); } }
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); return t;
  }

  /* ── the wall reads its pictures from [data-wall] on the page (img or playing video) ── */
  var wall = { list: [], a: 0, b: 0, mix: 1, ping: [.5, .5, 9, 0], dim: 1 };
  function wallInit() {
    wall.list = [].map.call(document.querySelectorAll('[data-wall]'), function (el) {
      var im = new Image(), o = { el: el, tex: gl.createTexture(), im: im, vid: el.querySelector('video[data-inview]'), ok: false, ar: [16, 9] };
      gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([6, 6, 14, 255]));
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      im.onload = function () { if (gl.isContextLost()) return; upload(o, im); if (calm) kick(); }; im.src = el.getAttribute('data-wall'); return o;
    });
    if (calm) wall.mix = 1;
  }
  function upload(o, src) { gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src); o.ar = [src.videoWidth || src.naturalWidth, src.videoHeight || src.naturalHeight]; } catch (e) {} gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
  function wallStep(dt) {
    var best = wall.b, bd = 1e9, mid = innerHeight * .5;
    wall.list.forEach(function (o, i) { if (o.el.hasAttribute('data-wall-off')) return; var r = o.el.getBoundingClientRect(), d = r.top > mid ? r.top - mid : r.bottom < mid ? mid - r.bottom : 0; if (d < bd - 1) { bd = d; best = i; } });
    if (best !== wall.b && wall.mix > .55) { wall.a = wall.b; wall.b = best; wall.mix = 0; }
    wall.mix = calm ? 1 : Math.min(1, wall.mix + dt * .85);
    var o = wall.list[wall.b], v = o && o.vid;
    if (v && !v.paused && v.readyState > 1 && frames % 2 === 0) upload(o, v);
    wall.ping[2] += dt; wall.ping[3] *= .985;
    var dim = o ? +(o.el.getAttribute('data-wall-dim') || .8) : .8; wall.dim += (dim - wall.dim) * .06;
  }

  /* ── set up / tear down ── */
  function measure() {
    var sy = scrollY; S.maxY = Math.max(1, root.scrollHeight - innerHeight);
    function pos(sel, fn) { return [].map.call(document.querySelectorAll(sel), function (el) { var r = el.getBoundingClientRect(); return fn(el, r.top + sy, r.bottom + sy); }); }
    endEl = document.querySelector('[data-world-end]');
    S.endY = endEl ? endEl.getBoundingClientRect().top + sy : S.maxY; S.endH = endEl ? endEl.offsetHeight : 1;
    S.litY = pos('[data-world-lit]', function (el, a, b) { return [a, b]; });
    stops = pos('[data-form]', function (el, a) { var p = (el.getAttribute('data-form-at') || '').split(' ').map(parseFloat); return { f: el.getAttribute('data-form'), y: a, x: isNaN(p[0]) ? null : p[0], oy: isNaN(p[1]) ? null : p[1], s: p[2] || 0 }; });
    if (calm) kick();
  }
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var cw = cv.clientWidth || innerWidth, ch = cv.clientHeight || innerHeight; W = cv.width = Math.round(cw * dpr); H = cv.height = Math.round(ch * dpr);
    fw = Math.max(2, Math.round(W * q)); fh = Math.max(2, Math.round(H * q));
    if (kind === 'wall') { fw = W; fh = H; }
    gl.bindTexture(gl.TEXTURE_2D, ftex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    measure();
  }
  function init() {
    cv = document.createElement('canvas'); cv.id = 'world'; cv.setAttribute('aria-hidden', 'true');
    var old = document.getElementById('world'); if (old) old.replaceWith(cv); else body.insertBefore(cv, body.firstChild);
    var opt = { alpha: false, antialias: kind === 'stew' || kind === 'rain', depth: false, stencil: false, powerPreference: 'default' };
    gl = cv.getContext('webgl', opt) || cv.getContext('experimental-webgl', opt);
    if (!gl) { cv.remove(); root.classList.add('no-world'); return; }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); alive = false; cancelAnimationFrame(raf); raf = 0; setTimeout(function () { if (!alive) init(); }, 700); });
    ac = rgb('--field-rgb', [.133, .784, 1]); ac2 = rgb('--field2-rgb', [.706, .302, 1]); used = [];
    prog = shader('attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', LIB + '\n' + BG[kind]);
    blit = shader('attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', BLIT);
    if (!prog || !blit) { cv.remove(); root.classList.add('no-world'); return; }
    prog.quad = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
    ftex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ftex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    fbo = gl.createFramebuffer(); size();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ftex, 0);
    extra = [];
    if (kind === 'home') extra.push(stars(small ? 160 : 420, 0, soft ? .6 : .9), crowd(soft ? (small ? 900 : 2200) : small ? 2200 : 6000));
    if (kind === 'arctic') extra.push(stars(small ? 120 : 340, 1, .7));
    if (kind === 'stew') extra.push(dice());
    if (kind === 'rain') { atlas = glyphs(); extra.push(globe()); }
    if (kind === 'wall') wallInit();
    alive = true; drawn = 0; root.classList.add('has-world'); kick();
  }
  function kick() { if (!raf && alive && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

  function frame(now) {
    raf = 0; if (!alive) return;
    var dt = last ? Math.min(.05, (now - last) / 1000) : .016, gap = last ? now - last : 16; last = now; frames++; S.dt = dt;
    if (!calm) S.t += dt; else S.t = 14;
    var e = 1 - Math.pow(.0009, dt), vh = innerHeight;
    if (calm || !drawn) { S.y = want.y; S.mx = want.mx; S.my = want.my; }
    var py = S.y; S.y += (want.y - S.y) * Math.min(1, e * 1.5); S.v += ((S.y - py) / dt * .35 - S.v) * .12;
    S.mx += (want.mx - S.mx) * e * .7; S.my += (want.my - S.my) * e * .7;
    S.p = Math.min(1, S.y * vh / S.maxY);
    var bottom = S.y * vh + vh; S.end = endEl ? Math.min(1, Math.max(0, (bottom - S.endY - vh * .12) / Math.min(S.endH, vh * .85))) : 0; S.end = S.end * S.end * (3 - 2 * S.end);
    /* full light in the hero and at the end, calmer while there is something to read */
    var lo = parseFloat(body.getAttribute('data-world-dim') || (kind === 'wall' ? 1 : .62)), dm = Math.max(lo, 1 - Math.max(0, S.y - .35) * 1.1), lit = 0;
    (S.litY || []).forEach(function (r) { var m = S.y * vh + vh * .5; if (m > r[0] && m < r[1]) lit = 1; });
    dm = Math.min(1, Math.max(dm, lit, lo + (1 - lo) * S.end)); S.dim = calm || !S.dim ? dm : S.dim + (dm - S.dim) * .07;
    S.ta += (want.ta - S.ta) * .06; for (var i = 0; i < 3; i++) S.tint[i] += (want.tint[i] - S.tint[i]) * .06;
    drawn += calm ? 1 : dt; S.in_ = calm ? 1 : Math.min(1, drawn / 1.1); S.in_ = S.in_ * (2 - S.in_);

    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fw, fh);
    if (kind === 'wall') wallStep(dt);
    gl.useProgram(prog.p); clearAttr(); attr(prog, prog.quad, [['a', 2]], 2);
    f2(prog, 'u_res', fw, fh); f2(prog, 'u_m', S.mx, S.my); f1(prog, 'u_t', S.t); f1(prog, 'u_y', S.y); f1(prog, 'u_v', S.v); f1(prog, 'u_p', S.p); f1(prog, 'u_in', S.in_); f1(prog, 'u_end', S.end); f1(prog, 'u_soft', soft);
    f1(prog, 'u_cam', S.p * Math.max(1, Math.round(S.maxY / vh * .30)));
    f3(prog, 'u_ac', ac); f3(prog, 'u_ac2', ac2); f3(prog, 'u_tint', S.tint); f1(prog, 'u_ta', S.ta);
    if (kind === 'rain' && atlas) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(prog.u.u_a, 0); }
    if (kind === 'wall' && wall.list.length) {
      var A = wall.list[wall.a], B = wall.list[wall.b];
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.uniform1i(prog.u.u_a, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.tex); gl.uniform1i(prog.u.u_b, 1); gl.activeTexture(gl.TEXTURE0);
      f1(prog, 'u_mix', wall.mix); f1(prog, 'u_cell', Math.round((small ? 7 : 9) * dpr)); f1(prog, 'u_dim', wall.dim); f2(prog, 'u_aa', A.ar[0], A.ar[1]); f2(prog, 'u_ba', B.ar[0], B.ar[1]); if (prog.u.u_ping) gl.uniform4fv(prog.u.u_ping, wall.ping);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(blit.p); clearAttr(); attr(blit, prog.quad, [['a', 2]], 2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ftex); f2(blit, 'u_res', W, H); f1(blit, 'u_t', S.t % 7); f1(blit, 'u_glow', S.dim); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (extra.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); extra.forEach(function (d) { d(); }); }

    /* slow machine: fewer pixels, never fewer ideas */
    if (!calm && gap > 27 && gap < 200) slow++; else if (slow > 0) slow -= .5;
    if (slow > 45) root.classList.add('slow');
    if (slow > 45 && q > .36) { slow = 0; q = Math.max(.36, q * .78); if (kind !== 'wall') size(); }
    if (!calm) raf = requestAnimationFrame(frame);
  }

  function onScroll() { want.y = scrollY / innerHeight; if (calm) kick(); }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; want.mx = e.clientX / innerWidth; want.my = 1 - e.clientY / innerHeight; }, { passive: true });
  addEventListener('pointerdown', function (e) { wall.ping = [e.clientX / innerWidth, 1 - e.clientY / innerHeight, 0, 1]; }, { passive: true });
  var rw = innerWidth; addEventListener('resize', function () { if (!alive) return; if (small && innerWidth === rw) return measure(); rw = innerWidth; size(); onScroll(); }, { passive: true });
  document.addEventListener('visibilitychange', kick); addEventListener('pageshow', function () { if (gl && gl.isContextLost && gl.isContextLost()) { alive = false; init(); } else kick(); });
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (alive) measure(); }).observe(body);
  want.y = scrollY / innerHeight;
  if (document.fonts && document.fonts.load && kind === 'stew') document.fonts.load('52px Knewave').then(init, init); else init();

  window.__world = { tint: function (c, a) { if (c) want.tint = c; want.ta = a; }, state: S };
})();
