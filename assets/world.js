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
  var BG = {}, SC = (window.__scene || {})[kind];   /* a page can bring its own scene: assets/scene-*.js */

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

  /* ── arctic: curtains of light in a clean night sky ── */
  BG.arctic = [
    'float tri(float x){return abs(fract(x)-.5);}',
    'float curtain(vec2 p,float t){float w=fbm(p*vec2(.55,.35)+vec2(t*.05,0.));float x=p.x+w*2.3+sin(p.y*.8+t*.08)*.5;float f=pow(1.-tri(x*.55)*2.,7.);return f*(.5+.5*vnoise(vec2(x*9.,p.y*.6+t*.3)));}',
    'vec3 aurora(vec3 rd,float t){vec3 c=vec3(0.);float h=hash(gl_FragCoord.xy+fract(t));for(int i=0;i<26;i++){float k=(float(i)+.5+(h-.5)*.7)/26.;float z=(.75+k*1.5)/(max(rd.y,.0)+.13);vec2 p=vec2(rd.x*z*.72+u_y*.05,z*.55);',
    ' float a=curtain(p,t);vec3 lo=vec3(.05,.95,.72),mi=vec3(.12,.62,.95),hi=vec3(.42,.26,.95);vec3 cc=mix(mix(lo,mi,ss(.1,.55,k)),hi,ss(.5,1.,k));c+=cc*a*pow(1.-k,1.5)*exp(-z*.14);}return c*.23;}',
    'void main(){vec2 p=(gl_FragCoord.xy-.5*u_res)/u_res.y;p.x+=(u_m.x-.5)*.05;float t=u_t;',
    ' float lift=mix(-.44,-.60,ss(0.,1.6,u_y));lift=mix(lift,-.44,u_end);float y=p.y-lift;vec3 rd=normalize(vec3(p.x,y*.95+.02,1.));',
    ' vec3 col=mix(vec3(.004,.036,.054),vec3(.002,.008,.024),ss(0.,1.,y));col+=aurora(rd,t)*mix(1.,.62,ss(.4,1.6,u_y));col+=vec3(.01,.13,.15)*exp(-max(y,0.)*4.5)*.55;',
    ' float sno=0.;for(int k=0;k<3;k++){float fk=float(k),sc=10.+fk*8.;vec2 q=p*sc+vec2(t*(.5+fk*.25)+u_v*.4,t*(1.1+fk*.4)+u_y*sc*.35);vec2 i=floor(q),f=fract(q)-.5;float h=hash(i+fk*7.);sno+=ss(.05,.0,length(f-(vec2(h,fract(h*17.))-.5)*.6))*step(.80,h)*(.7-fk*.17);}',
    ' col+=vec3(.65,.95,.95)*sno*.42;col=1.-exp(-col*1.15);col*=mix(1.,.62,u_soft);gl_FragColor=vec4(col*u_in,1.);}'
  ].join('\n');

  /* ── stew: the inside of a warm orange tavern pot. Steam, embers, broth ── */
  BG.stew = [
    'void main(){vec2 uv=gl_FragCoord.xy/u_res,p=(gl_FragCoord.xy-.5*u_res)/u_res.y;p.x+=(u_m.x-.5)*.05;float t=u_t;',
    ' vec2 q=p*1.35+vec2(0.,-u_y*.30);float w1=fbm(q+vec2(0.,-t*.05)),w2=fbm(q*1.9+w1*1.8+vec2(t*.04,-t*.09)+3.);',
    ' vec3 deep=vec3(.36,.085,.012),mid=vec3(.93,.33,.055),hot=vec3(1.,.64,.20),cream=vec3(1.,.90,.70);',
    ' float h=uv.y;float m=w2*.95+w1*.45-.42+(.5-abs(h-.55))*.25;vec3 col=mix(deep,mid,ss(-.05,.62,m));col=mix(col,hot,ss(.45,.95,m)*.75);',
    ' float st=ss(.52,.86,fbm(vec2(p.x*2.2+w1*1.5,p.y*1.1-t*.16-u_y*.4)));col=mix(col,cream,st*.20);',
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
    'void main(){vec2 p=(gl_FragCoord.xy-.5*u_res)/u_res.y;vec2 q=p-vec2((u_m.x-.5)*.12,(u_m.y-.5)*.07-.01);q.x+=sin(u_t*.13)*.012;q.y+=sin(u_t*.9+u_y*7.)*.003;',
    ' vec2 bx=vec2(.74,.42);vec2 a=abs(q)/bx;float cut=(a.x+a.y)*.60;float m=max(max(a.x,a.y),cut);float z=.42/max(m,.012);float tr=z+u_y*1.5;float near=ss(.34,1.25,z);',
    ' float side=step(a.y,a.x),corner=step(max(a.x,a.y),cut),up=step(0.,q.y);float wall=(side>.5?q.y/bx.y:q.x/bx.x)/m;float f=fract(tr*.5);float cell=floor(tr*.5);float ce=(1.-side)*up*(1.-corner),fr=(1.-side)*(1.-up)*(1.-corner),sd=side*(1.-corner);',
    ' float fl=hash1(cell*3.1);float L=fl<.13?.2+.6*step(.5,vnoise(vec2(u_t*7.,cell))):1.;',
    ' vec3 steel=vec3(.034,.066,.080)*(.66+.40*vnoise(vec2(tr*6.,wall*8.)))*(.86+.22*vnoise(vec2(tr*34.,wall*3.)));vec3 lc=vec3(.48,.92,1.);',
    ' float seam=ss(.03,0.,abs(f-.5)*2.)+ss(.014,.0,abs(fract(wall*1.5+.5)-.5))*.7;vec3 col=steel*(1.-seam*.5);',
    ' float seg=ss(.42,.36,abs(f-.5)),pool=exp(-abs(f-.5)*2.4);',
    ' float ln=abs(abs(wall)-.34);col+=lc*L*seg*ce*(ss(.026,.010,ln)*1.5*mix(.22,1.,near)+exp(-ln*8.)*.13);',
    ' col+=lc*L*pool*(ce*.05+sd*(.035+.085*ss(-.8,.9,wall))+corner*.03);',
    ' float wet=.35+.9*vnoise(vec2(wall*26.,tr*2.2));col+=fr*lc*L*seg*exp(-ln*4.5)*.17*wet;col+=fr*vec3(1.,.70,.20)*ss(.016,.008,abs(abs(wall)-.80))*.34*(.35+pool*L);',
    ' float gd=ss(.018,.008,abs(wall+.46));col+=sd*vec3(1.,.70,.20)*gd*.42*(.35+pool*L);',
    ' float dx=abs(f-.5),dr=sd*ss(.150,.146,dx)*step(wall,.36);col=mix(col,col*.42+vec3(.004,.012,.015),dr);float eg=sd*(ss(.010,.003,abs(dx-.150))*step(wall,.36)+ss(.020,.006,abs(wall-.36))*step(dx,.152));col+=lc*eg*.20*L;',
    ' float lb=sd*step(dx,.05)*ss(.030,.020,abs(wall-.52));col+=mix(vec3(1.,.70,.20),lc,step(.5,hash1(cell+7.)))*lb*.65*near;',
    ' float rib=ss(.05,.02,abs(f-.0))+ss(.05,.02,abs(f-1.));col=mix(col,vec3(.012,.024,.029)+lc*.035*L,min(rib,1.)*.8);',
    ' col*=exp(-max(z-.42,0.)*.24);col*=1.45;vec3 far=vec3(.12,.36,.42);col+=far*ss(.15,.0,m)*(.6+u_end*1.4);col+=vec3(.26,.68,.78)*exp(-m*4.6)*(.20+u_end*.6);',
    ' float haze=fbm(vec2(p.x*2.+u_t*.04,p.y*3.+u_t*.02+u_y*.2));col+=vec3(.05,.13,.15)*haze*.42*ss(.0,.8,1.-m*.5);',
    ' col*=1.-ss(.55,1.25,length(p*vec2(.62,1.)))*.45;gl_FragColor=vec4(col*u_in,1.);}'
  ].join('\n');

  /* ── Sync Games: the art of the game on screen, sharp, dark enough to read on, standing almost still ── */
  BG.wall = [
    'uniform sampler2D u_a,u_b;uniform float u_mix,u_dim;uniform vec4 u_ka,u_kb;',
    'vec3 art(sampler2D t,vec2 uv,vec4 k){float asp=u_res.x/u_res.y;vec2 z=asp>k.w?vec2(1.,k.w/asp):vec2(asp/k.w,1.);z*=.965;vec2 o=(1.-z)*vec2(.5,.62)+(u_m-.5)*.012;vec3 c=texture2D(t,uv*z+o).rgb;float l=dot(c,vec3(.3,.59,.11));',
    ' c=mix(vec3(l),c,.92);c=c/(1.+l*1.15);return c*mix(vec3(1.),k.rgb*1.6+.25,.30);}',
    'void main(){vec2 uv=gl_FragCoord.xy/u_res;vec3 c=mix(art(u_a,uv,u_ka),art(u_b,uv,u_kb),ss(0.,1.,u_mix));vec3 k=mix(u_ka.rgb,u_kb.rgb,u_mix);',
    ' float edge=ss(.10,.62,abs(uv.x-.5)*step(1.,u_res.x/u_res.y)),top=ss(.30,1.,uv.y);',
    ' float hero=1.-ss(.3,1.3,u_y);c*=u_dim*(.20+.40*edge+(.26*top+.12)*hero);vec3 deep=vec3(.012,.013,.034)+k*.055;c=c+deep*(1.-c);',
    ' gl_FragColor=vec4(c*u_in,1.);}'
  ].join('\n');

  var BLIT = 'precision highp float;uniform sampler2D u_x;uniform vec2 u_res;uniform float u_t,u_glow;' +
    'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'void main(){vec3 c=texture2D(u_x,gl_FragCoord.xy/u_res).rgb;gl_FragColor=vec4(c*u_glow+(h(gl_FragCoord.xy+fract(u_t)*91.)-.5)/90.,1.);}';

  /* ── state ── */
  var cv, gl, raf = 0, alive = false, W = 0, H = 0, dpr = 1, q = small ? .5 : .6, fw = 0, fh = 0;
  if (kind === 'arctic') q = small ? .42 : .5;
  if (kind === 'rain') q = small ? .8 : .9;
  if (kind === 'site') q = small ? .6 : .85;
  if (SC && SC.q) q = SC.q;
  var res = 1;
  var S = { t: 14, y: 0, v: 0, p: 0, end: 0, mx: .5, my: .6, ta: 0, tint: [.13, .78, 1], maxY: 1, dim: 0, form: 0 };
  var want = { y: 0, mx: .5, my: .6, ta: 0, tint: [.13, .78, 1] };
  var last = 0, slow = 0, frames = 0, prog, blit, fbo, ftex, extra = [], drawn = 0, ac, ac2, endEl = null, atlas = null;

  function rgb(name, fb) {
    var v = getComputedStyle(body).getPropertyValue(name).trim().split(/[ ,]+/).map(Number);
    return v.length >= 3 && !v.some(isNaN) ? v.slice(0, 3).map(function (x) { return x / 255; }) : fb;
  }
  /* A program is handed to the graphics card and left alone until it says it is done: asking earlier would freeze the page.
     Browsers that cannot say so get one question per frame instead. */
  var made = [], par = null, asked = 0;
  function shader(vs, fs) {
    function mk(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var g = gl, a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs), p = gl.createProgram(), o = { p: p, u: {}, a: {}, ok: false, bad: false, age: 0 };
    gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); made.push(o);
    o.ready = function () {
      if (o.ok || o.bad || g !== gl) return o.ok;
      if (par ? !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR) : ++o.age < 3 || asked === frames) return false; asked = frames;
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { o.bad = true; if (window.console && !gl.isContextLost()) console.warn('world', kind, gl.getShaderInfoLog(b) || gl.getShaderInfoLog(a) || gl.getProgramInfoLog(p)); return false; }
      var n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i, x;
      for (i = 0; i < n; i++) { x = gl.getActiveUniform(p, i); o.u[x.name.replace('[0]', '')] = gl.getUniformLocation(p, x.name); }
      n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
      for (i = 0; i < n; i++) { x = gl.getActiveAttrib(p, i); o.a[x.name] = gl.getAttribLocation(p, x.name); }
      return o.ok = true;
    };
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
      f3(P, 'u_a', ac); f3(P, 'u_b', ac2); f3(P, 'u_c', S.tint); f1(P, 'u_ta', S.ta); f1(P, 'u_i', S.in_ * (soft ? .6 : 1.25) * (W < H ? .12 + .88 * S.dim * S.dim : .6 + .4 * S.dim)); gl.drawArrays(gl.POINTS, 0, n);
    };
  }

  /* ── stew: the honey at the bottom of the pot and the sparks above it, in full resolution ── */
  function honey() {
    var P = shader('attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', LIB + '\n' + [
      'uniform float u_dm;float wv(float x){return .034*sin(x*3.6+u_t*.8)+.016*sin(x*8.2-u_t*1.15)+.006*sin(x*17.+u_t*1.7);}',
      'float bed(vec2 q){return fbm(q*vec2(2.6,4.2)+vec2(u_t*.05,-u_t*.16));}',
      'void main(){vec2 p=(gl_FragCoord.xy-.5*u_res)/u_res.y;p.x+=(u_m.x-.5)*.05;float px=1.4/u_res.y;float base=-.40+u_end*.05-ss(.0,1.,u_y)*.5+u_end*.46;float w=wv(p.x),sf=p.y-base-w;if(sf>px*2.)discard;float d=max(-sf,0.);',
      ' float sl=(wv(p.x+.004)-w)/.004;vec2 q=vec2(p.x,-d);float b=bed(q),bx=bed(q+vec2(.012,0.))-b,by=bed(q+vec2(0.,.012))-b;vec3 n=normalize(vec3(-bx*9.-sl*exp(-d*22.)*1.2,-by*9.+exp(-d*26.)*1.6,1.));',
      ' vec3 col=mix(vec3(1.,.60,.13),vec3(.86,.31,.03),ss(0.,.20,d));col=mix(col,vec3(.42,.11,.012),ss(.12,.62,d));',
      ' float lit=max(dot(n,normalize(vec3(-.5,.75,.55))),0.);col*=.66+.62*lit;col+=vec3(1.,.70,.26)*ss(.50,.80,b)*.34*exp(-d*2.2);',
      ' float sp=pow(max(dot(n,normalize(vec3(-.30,.62,.95))),0.),46.);col+=vec3(1.,.93,.74)*sp*.55*exp(-d*3.);',
      /* a wet lip of light along the surface, thicker where the wave turns to the light */
      ' float lip=.010+.007*sin(p.x*5.-u_t*.6);col=mix(col,vec3(1.,.90,.62),ss(lip+px,lip-px*2.,d)*.85);col+=vec3(1.,.66,.22)*exp(-abs(d-lip)*70.)*.45;',
      /* bubbles rise, slow down under the skin and pop */
      ' for(int i=0;i<16;i++){float f=float(i),r0=.007+.020*pow(hash1(f+2.),2.),sp0=.035+.05*hash1(f+8.),ph=fract(hash1(f)+u_t*sp0*.55);float cx=(hash1(f+3.)-.5)*2.3+sin(u_t*.7+f*2.)*.012,dp=mix(.42,.004,ph*(2.-ph));float r=r0*(.55+.45*ph)*ss(1.,.975,ph);vec2 e=vec2(p.x-cx,(base+wv(cx)-dp)-p.y);float l=length(e);',
      '  if(l<r*2.2){float in_=ss(r+px,r-px,l),rim=ss(r*.62,r,l)*in_;col=mix(col,col*1.16+vec3(.10,.05,.01),in_*.8);col+=vec3(1.,.86,.52)*rim*.55;float g=length(e-vec2(-.36,-.38)*r);col+=vec3(1.,.97,.86)*ss(r*.24+px,r*.24-px,g)*.95;col-=vec3(.16,.09,.03)*ss(r*1.7,r,l)*(1.-in_)*.6;}}',
      ' col*=1.-ss(.5,1.2,length(p*vec2(.62,1.)))*.45;float a=ss(px,-px,sf);gl_FragColor=vec4(clamp(col,0.,1.)*u_in*u_dm*a,a);}'
    ].join('\n'));
    var n = small ? 46 : 110, r = rnd(29), d = [], i; for (i = 0; i < n; i++) d.push(r(), r(), r(), r()); var eb = buf(new Float32Array(d));
    var E = shader('attribute vec4 a_s;uniform float u_t,u_y,u_d,u_h;uniform vec2 u_m;varying float v,v_h;void main(){float z=.35+a_s.z*a_s.z*.95;float y=fract(a_s.y+u_t*(.022+.05*a_s.w)*z+u_y*.30*z);float x=a_s.x*2.2-1.1+sin(u_t*(.5+a_s.w)+a_s.w*40.)*.018*z-(u_m.x-.5)*.07*z;gl_Position=vec4(x,y*2.2-1.1,0.,1.);v=(.55+.45*sin(u_t*(1.6+a_s.w*3.)+a_s.w*60.))*smoothstep(0.,.08,y)*smoothstep(1.,.72,y);v_h=a_s.w;gl_PointSize=(5.+z*z*17.)*u_d*u_h;}',
      'precision mediump float;varying float v,v_h;uniform float u_k;void main(){float d=length(gl_PointCoord-.5)*2.;float g=max(1.-d,0.);float core=smoothstep(.30,.16,d);vec3 c=mix(vec3(1.,.56,.14),vec3(1.,.80,.38),v_h);gl_FragColor=vec4((c*g*g*g*.55+vec3(1.,.93,.72)*core*.9)*v*u_k,1.);}');
    return function () {
      gl.useProgram(E.p); clearAttr(); attr(E, eb, [['a_s', 4]], 4); f1(E, 'u_t', S.t); f1(E, 'u_y', S.y); f1(E, 'u_d', dpr); f1(E, 'u_h', small ? .8 : 1); f2(E, 'u_m', S.mx, S.my); f1(E, 'u_k', S.in_ * (.35 + .65 * S.dim)); gl.drawArrays(gl.POINTS, 0, n);
      var top = .5 - .40 + S.end * .51 - Math.min(1, Math.max(0, S.y)) * Math.min(1, Math.max(0, S.y)) * (3 - 2 * Math.min(1, Math.max(0, S.y))) * .5 + .07; if (top <= 0) return;
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, Math.min(H, Math.ceil(top * H))); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(P.p); clearAttr(); attr(P, prog.quad, [['a', 2]], 2); f2(P, 'u_res', W, H); f2(P, 'u_m', S.mx, S.my); f1(P, 'u_t', S.t); f1(P, 'u_y', S.y); f1(P, 'u_in', S.in_); f1(P, 'u_end', S.end); f1(P, 'u_dm', S.dim); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST); gl.blendFunc(gl.ONE, gl.ONE);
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
  var wall = { list: [], a: 0, b: 0, mix: 1, dim: 1 };
  function wallInit() {
    wall.list = [].map.call(document.querySelectorAll('[data-wall]'), function (el) {
      var o = { el: el, src: el.getAttribute('data-wall'), tex: gl.createTexture(), k: [.05, .05, .12, 1.78], ok: 0 };
      gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([6, 6, 14, 255]));
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      return o;
    });
    if (wall.list.length) wallLoad(wall.list[0]);
  }
  /* a picture is fetched only when its part of the page comes near */
  function wallLoad(o) {
    if (!o || o.im) return; var g = gl, im = o.im = new Image();
    im.onload = function () { if (g !== gl || gl.isContextLost()) return;
      try { gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
        var c = document.createElement('canvas'); c.width = c.height = 1; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 1, 1); var d = x.getImageData(0, 0, 1, 1).data, m = Math.max(d[0], d[1], d[2], 1); o.k = [d[0] / m, d[1] / m, d[2] / m, im.naturalWidth / im.naturalHeight]; } catch (e) {}
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); o.ok = 1; if (calm) kick(); }; im.src = o.src;
  }
  function wallStep(dt) {
    var best = wall.b, bd = 1e9, mid = innerHeight * .5;
    wall.list.forEach(function (o, i) { if (o.el.hasAttribute('data-wall-off')) return; var r = o.el.getBoundingClientRect(), d = r.top > mid ? r.top - mid : r.bottom < mid ? mid - r.bottom : 0; if (d < innerHeight) wallLoad(o); if (d < bd - 1) { bd = d; best = i; } });
    var to = wall.list[best]; if (best !== wall.b && to.ok && (wall.mix >= 1 || calm)) { wall.a = wall.b; wall.b = best; wall.mix = 0; }
    wall.mix = calm ? 1 : Math.min(1, wall.mix + dt * .9);
    var o = wall.list[wall.b], dim = o ? +(o.el.getAttribute('data-wall-dim') || .8) : .8; wall.dim += (dim - wall.dim) * (calm ? 1 : .06);
  }

  /* ── set up / tear down ── */
  function measure() {
    var sy = scrollY; S.maxY = Math.max(1, root.scrollHeight - innerHeight);
    function pos(sel, fn) { return [].map.call(document.querySelectorAll(sel), function (el) { var r = el.getBoundingClientRect(); return fn(el, r.top + sy, r.bottom + sy); }); }
    endEl = document.querySelector('[data-world-end]');
    S.endY = endEl ? endEl.getBoundingClientRect().top + sy : S.maxY; S.endH = endEl ? endEl.offsetHeight : 1;
    S.litY = pos('[data-world-lit]', function (el, a, b) { return [a, b]; });
    stops = pos('[data-form]', function (el, a) { var p = (el.getAttribute('data-form-at') || '').split(' ').map(parseFloat); return { f: el.getAttribute('data-form'), y: a, x: isNaN(p[0]) ? null : p[0], oy: isNaN(p[1]) ? null : p[1], s: p[2] || 0 }; });
    if (SC && SC.measure) SC.measure(S);
    if (calm) kick();
  }
  function size() {
    var cw = cv.clientWidth || innerWidth, ch = cv.clientHeight || innerHeight; dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    /* a scene is drawn at full size, so a big screen gets a ceiling of two million pixels */
    if (SC) dpr = Math.min(dpr, Math.sqrt(2.1e6 / (cw * ch))); dpr *= res; W = cv.width = Math.round(cw * dpr); H = cv.height = Math.round(ch * dpr);
    fw = Math.max(2, Math.round(W * q)); fh = Math.max(2, Math.round(H * q));
    if (kind === 'wall') { fw = W; fh = H; }
    gl.bindTexture(gl.TEXTURE_2D, ftex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    measure();
  }
  var needs = [], shown = false, again = false, skyD = null, odd = 0, lite = false, moved = 0;
  function init() {
    cv = document.createElement('canvas'); cv.id = 'world'; cv.setAttribute('aria-hidden', 'true');
    var old = document.getElementById('world'); if (old) old.replaceWith(cv); else { var st = document.getElementById('still'); body.insertBefore(cv, st ? st.nextSibling : body.firstChild); }
    var opt = { alpha: false, antialias: kind === 'stew' || kind === 'rain', depth: false, stencil: false, powerPreference: 'default',
      failIfMajorPerformanceCaveat: !calm };   /* no graphics card: the still picture stays, the page stays quick */
    gl = cv.getContext('webgl', opt) || cv.getContext('experimental-webgl', opt);
    if (!gl || !calm && software()) return drop();
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); alive = false; cancelAnimationFrame(raf); raf = 0; setTimeout(function () { if (!alive) init(); }, 700); });
    ac = rgb('--field-rgb', [.133, .784, 1]); ac2 = rgb('--field2-rgb', [.706, .302, 1]); used = [];
    par = gl.getExtension('KHR_parallel_shader_compile'); made = [];
    prog = shader('attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', LIB + '\n' + (SC && SC.bg || BG[kind]));
    blit = shader('attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}', BLIT);
    prog.quad = buf(new Float32Array([-1, -1, 3, -1, -1, 3]));
    ftex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ftex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    fbo = gl.createFramebuffer(); size();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ftex, 0);
    extra = [];
    if (kind === 'home') extra.push(stars(small ? 160 : 420, 0, soft ? .6 : .9), crowd(soft ? (small ? 900 : 2200) : small ? 2200 : 6000));
    if (SC) { var mk = SC.make({ gl: gl, S: S, LIB: LIB, shader: shader, attr: attr, clearAttr: clearAttr, buf: buf, f1: f1, f2: f2, f3: f3, quad: prog.quad, small: small, calm: calm }); if (mk) extra.push(mk); }
    else if (kind === 'arctic') extra.push(stars(small ? 120 : 340, 1, .7));
    if (kind === 'stew') extra.push(honey(), dice());
    if (kind === 'rain') { atlas = glyphs(); extra.push(globe()); }
    if (kind === 'wall') wallInit();
    needs = made; made = []; alive = true; drawn = 0; shown = false; again = false; skyD = null; kick();
  }
  function drop() { alive = false; cv.remove(); root.classList.add('no-world'); }
  /* some browsers draw WebGL with the processor and do not say so: read the name of the graphics card */
  function software() {
    var n = String(gl.getParameter(gl.RENDERER)), x = /^webkit/i.test(n) && gl.getExtension('WEBGL_debug_renderer_info'); if (x) n = String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL));
    if (!/swiftshader|llvmpipe|softpipe|software|basic render/i.test(n)) return false;
    var l = gl.getExtension('WEBGL_lose_context'); if (l) { gl = null; l.loseContext(); } return true;
  }
  function kick() { if (!raf && alive && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); } }

  function frame(now) {
    raf = 0; if (!alive) return;
    if (!shown) {
      frames++; for (var j = 0, wait = 0; j < needs.length; j++) { if (!needs[j].ready()) wait = 1; if (needs[j].bad) return drop(); }
      if (wait) { raf = requestAnimationFrame(frame); return; }
    }
    /* sixty pictures a second are plenty, also on a 144 Hz screen */
    if (shown && !calm && last && now - last < 12) { raf = requestAnimationFrame(frame); return; }
    if (again) { again = false; size(); }
    var dt = last ? Math.min(.05, (now - last) / 1000) : .016, gap = last ? now - last : 16; last = now; frames++; S.dt = dt;
    if (!calm) S.t += dt; else S.t = 14;
    var e = 1 - Math.pow(.0009, dt), vh = innerHeight;
    if (calm || !drawn) { S.y = want.y; S.mx = want.mx; S.my = want.my; }
    var py = S.y; S.y += (want.y - S.y) * Math.min(1, e * 1.5); S.v += ((S.y - py) / dt * .35 - S.v) * .12;
    S.mx += (want.mx - S.mx) * e * .7; S.my += (want.my - S.my) * e * .7;
    S.p = Math.min(1, S.y * vh / S.maxY);
    var bottom = S.y * vh + vh; S.end = endEl ? Math.min(1, Math.max(0, (bottom - S.endY - vh * .12) / Math.min(S.endH, vh * .85))) : 0; S.end = S.end * S.end * (3 - 2 * S.end);
    /* full light in the hero and at the end, calmer while there is something to read */
    var lo = parseFloat(body.getAttribute('data-world-dim') || (kind === 'wall' ? 1 : .62)); if (W < H && kind !== 'wall') lo *= .55;   /* a phone has no margins: the words sit right on the light */
    var dm = Math.max(lo, 1 - Math.max(0, S.y - .35) * 1.1), lit = 0;
    (S.litY || []).forEach(function (r) { var m = S.y * vh + vh * .5; if (m > r[0] && m < r[1] && (W > H || kind === 'site')) lit = 1; });
    dm = Math.min(1, Math.max(dm, lit, lo + (1 - lo) * S.end)); S.dim = calm || !S.dim ? dm : S.dim + (dm - S.dim) * .07;
    S.ta += (want.ta - S.ta) * .06; for (var i = 0; i < 3; i++) S.tint[i] += (want.tint[i] - S.tint[i]) * .06;
    drawn += calm ? 1 : dt; S.in_ = 1;   /* the canvas itself fades in over the still picture, core.css */

    if (SC && SC.depth) S.d = SC.depth(S);
    var sky = !SC || !SC.sky || SC.sky(S), fresh = sky && (!SC || S.d !== skyD || (odd ^= 1)); skyD = S.d;   /* a sky that stands still moves slowly: every other frame is enough */
    gl.disable(gl.BLEND); if (fresh) { gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fw, fh);
    if (kind === 'wall') wallStep(dt);
    gl.useProgram(prog.p); clearAttr(); attr(prog, prog.quad, [['a', 2]], 2);
    f2(prog, 'u_res', fw, fh); f2(prog, 'u_m', S.mx, S.my); f1(prog, 'u_t', S.t); f1(prog, 'u_y', S.y); f1(prog, 'u_v', S.v); f1(prog, 'u_p', S.p); f1(prog, 'u_in', S.in_); f1(prog, 'u_end', S.end); f1(prog, 'u_soft', soft);
    f1(prog, 'u_cam', S.p * Math.max(1, Math.round(S.maxY / vh * .30)));
    if (SC) { f1(prog, 'u_d', S.d); f1(prog, 'u_g', S.g || 0); }
    f3(prog, 'u_ac', ac); f3(prog, 'u_ac2', ac2); f3(prog, 'u_tint', S.tint); f1(prog, 'u_ta', S.ta);
    if (kind === 'rain' && atlas) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(prog.u.u_a, 0); }
    if (kind === 'wall' && wall.list.length) {
      var A = wall.list[wall.a], B = wall.list[wall.b];
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.uniform1i(prog.u.u_a, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.tex); gl.uniform1i(prog.u.u_b, 1); gl.activeTexture(gl.TEXTURE0);
      f1(prog, 'u_mix', wall.mix); f1(prog, 'u_dim', wall.dim); gl.uniform4fv(prog.u.u_ka, A.k); gl.uniform4fv(prog.u.u_kb, B.k);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    if (sky) { gl.useProgram(blit.p); clearAttr(); attr(blit, prog.quad, [['a', 2]], 2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ftex); f2(blit, 'u_res', W, H); f1(blit, 'u_t', S.t % 7); f1(blit, 'u_glow', S.dim); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    if (extra.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); extra.forEach(function (d) { d(W, H); }); }

    if (!shown) { shown = true; cv.className = 'on'; root.classList.add('has-world'); last = 0; }

    /* slow machine: fewer pixels, never fewer ideas. The slower it is, the sooner this happens */
    if (!calm && drawn > .4) { if (gap > 27 && gap < 2500) slow += gap > 110 ? 8 : gap > 55 ? 3 : 1; else if (slow > 0) slow -= .5; }
    if (slow > 45) {
      slow = 0; root.classList.add('slow');
      if (q > .36 || SC && res > .45) { q = Math.max(.36, q * .78); if (SC) res = Math.max(.45, res * (gap > 110 ? .62 : .82)); if (kind !== 'wall') again = true; }
      else lite = true;
    }
    /* still slow at the smallest size: while nobody scrolls, eight pictures a second, so the page itself stays quick */
    if (calm) { if (extra.some(function (d) { return d.busy && d.busy(); })) raf = requestAnimationFrame(frame); }
    else if (lite && now - moved > 400) setTimeout(function () { if (!raf && alive && !document.hidden) raf = requestAnimationFrame(frame); }, 110);
    else raf = requestAnimationFrame(frame);
  }

  function onScroll() { want.y = scrollY / innerHeight; moved = performance.now(); if (calm || lite && !raf) kick(); }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('pointermove', function (e) { if (e.pointerType === 'touch') return; want.mx = e.clientX / innerWidth; want.my = 1 - e.clientY / innerHeight; }, { passive: true });
  var rw = innerWidth; addEventListener('resize', function () { if (!alive) return; if (small && innerWidth === rw) return measure(); rw = innerWidth; size(); onScroll(); }, { passive: true });
  document.addEventListener('visibilitychange', kick); addEventListener('pageshow', function () { if (gl && gl.isContextLost && gl.isContextLost()) { alive = false; init(); } else kick(); });
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (alive) measure(); }).observe(body);
  want.y = scrollY / innerHeight;
  /* words first: the world is built after the page has been painted */
  function soon() { if ('requestIdleCallback' in window) requestIdleCallback(init, { timeout: 300 }); else setTimeout(init, 80); }
  if (document.fonts && document.fonts.load && kind === 'stew') document.fonts.load('52px Knewave').then(soon, soon); else soon();

  window.__world = { tint: function (c, a) { if (c) want.tint = c; want.ta = a; }, state: S };
})();
