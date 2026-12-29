/* Живой фон: небо (шейдер) + частицы, перетекающие из формы в форму. */
window.createSky = function (layers = 4, winterOnly = false) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const lightWinter = touch && winterOnly;
  const rings = Math.max(1, layers);
  const skyC = document.getElementById('sky'), dustC = document.getElementById('dust');
  const g1 = skyC.getContext('webgl', { antialias: false, alpha: false, depth: false });
  const g2 = dustC.getContext('webgl', { antialias: false, depth: false, alpha: true, premultipliedAlpha: true });
  if (!g1 || !g2) { document.documentElement.classList.add('no-gl'); skyC.remove(); dustC.remove(); return null; }

  function program(gl, vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    if (gl === g1) gl.bindAttribLocation(p, 0, 'pos');
    gl.linkProgram(p); gl.useProgram(p);
    const cache = {};
    return { p, u: n => cache[n] ?? (cache[n] = gl.getUniformLocation(p, n)) };
  }

  const precision = `#ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
  `;
  const hash = `float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
  const noise = `${hash}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`;
  const terrain = `${noise}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<${touch ? 3 : 4};i++){v+=a*n(p);p=p*2.03+7.1;a*=.5;}return v;}`;

  // Cache the slow cloud field independently of the palette and scroll position.
  const clouds = program(g1,
    'attribute vec2 pos;void main(){gl_Position=vec4(pos,0.,1.);}',
    `${precision}${terrain}
    uniform vec2 res;uniform float time;
    void main(){
      vec2 p=(gl_FragCoord.xy-.5*res)/res.y;
      float t=time*.02;
      float f=fbm(p*1.4+vec2(fbm(p*2.+t),fbm(p*2.-t))*1.6);
      float base=smoothstep(-.35,.75,-p.y+(f-.5)*.9);
      float light=smoothstep(.45,.9,fbm(vec2(p.x*1.2+t*2.,p.y*5.+f)))*.22;
      light+=exp(-length((p-vec2(.35,-.12))*vec2(.8,2.2))*2.6)*.35;
      gl_FragColor=vec4(base,light,0.,1.);
    }`);
  const field = g1.createTexture(), cloudTarget = g1.createFramebuffer();
  g1.bindTexture(g1.TEXTURE_2D, field);
  g1.texParameteri(g1.TEXTURE_2D, g1.TEXTURE_MIN_FILTER, g1.LINEAR);
  g1.texParameteri(g1.TEXTURE_2D, g1.TEXTURE_WRAP_S, g1.CLAMP_TO_EDGE);
  g1.texParameteri(g1.TEXTURE_2D, g1.TEXTURE_WRAP_T, g1.CLAMP_TO_EDGE);
  g1.bindFramebuffer(g1.FRAMEBUFFER, cloudTarget);
  g1.framebufferTexture2D(g1.FRAMEBUFFER, g1.COLOR_ATTACHMENT0, g1.TEXTURE_2D, field, 0);
  g1.bindFramebuffer(g1.FRAMEBUFFER, null);

  // Ridge height depends on x only. Interpolate it down each vertical strip.
  const sky = program(g1,
    `${terrain}
    attribute vec2 pos;uniform float aspect,scroll;uniform mediump vec2 mouse;
    varying mediump vec3 ridge;
    void main(){
      gl_Position=vec4(pos,0.,1.);
      for(int i=0;i<3;i++){
        float k=float(i);
        float x=(pos.x*.5*aspect+mouse.x*.012*(k+1.))*(1.3+k*.5)+k*17.;
        ridge[i]=-.08-k*.13+(fbm(vec2(x*1.4,k))-.5)*(.55-k*.08)+(n(vec2(x*11.,k))-.5)*.025+min(scroll,9.)*.006*(k+1.);
      }
    }`,
    `${precision}${noise}
    uniform vec2 res;uniform mediump vec2 mouse;uniform vec3 c0,c1,c2;
    uniform sampler2D field;
    varying mediump vec3 ridge;
    void main(){
      vec2 uv=gl_FragCoord.xy/res,p=(gl_FragCoord.xy-.5*res)/res.y;
      vec2 cloud=texture2D(field,uv).rg;
      vec3 col=mix(c0,c1,cloud.x)+c2*cloud.y;
      for(int i=0;i<3;i++){
        float k=float(i);vec2 m=p+mouse*.012*(k+1.);
        float depth=ridge[i]-m.y;
        if(depth<-.004)continue;
        vec3 rock=mix(c1,c0,.35+k*.3);
        if(depth<.05)rock+=c2*(1.-smoothstep(0.,.05,depth))*(.28-k*.07)*n(m*40.);
        rock=mix(rock,c1*1.25,smoothstep(.0,.38,depth)*.5);
        col=mix(col,rock,smoothstep(-.004,.004,depth));
      }
      col*=1.-.35*dot(uv-.5,uv-.5);
      col+=(h(gl_FragCoord.xy)-.5)/90.;
      gl_FragColor=vec4(col,1.);
    }`);

  // Invert the original moving noise grid: one point per cell, all depths in one draw.
  const flakes = program(g1,
    `${hash}
    attribute vec3 pos;
    uniform vec2 res,mouse;uniform float time,scroll;
    varying mediump vec2 fade;
    void main(){
      float k=pos.z,sc=26.-k*4.6;
      vec2 shift=vec2(time*(.12+k*.05),time*(.5+k*.12)-scroll*(.5+k*.55))+mouse*k*.12;
      vec2 g=pos.xy+floor(shift);
      vec2 o=vec2(h(g+k),h(g+k+9.))*.6+.2;
      vec2 p=(g+o-shift)/sc;
      p.x-=sin(time*.3+p.y*3.+k)*.4/sc;
      vec2 uv=p*res.y/res;
      gl_Position=vec4(uv*2.,0.,1.);
      if(h(g+k*5.)<.62)gl_Position.x=2.;
      gl_PointSize=2.*(.025+k*.017)*res.y/sc;
      fade=vec2(.1+k*.02,(.75-k*.11)*(1.-.35*dot(uv,uv)));
    }`,
    `precision mediump float;varying mediump vec2 fade;
    void main(){
      float a=1.-smoothstep(fade.x,1.,length(gl_PointCoord-.5)*2.);
      gl_FragColor=vec4(vec3(.78,.88,.95)*a*fade.y,0.);
    }`);
  const triangle = g1.createBuffer(), strips = g1.createBuffer(), cells = g1.createBuffer();
  g1.bindBuffer(g1.ARRAY_BUFFER, triangle);
  g1.bufferData(g1.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), g1.STATIC_DRAW);
  g1.enableVertexAttribArray(0);
  g1.blendFunc(g1.ONE, g1.ONE);
  let cloudW, cloudH, lastCloud, stripCount, cellCount;
  function resizeSky(width, height, scale) {
    cloudW = Math.max(1, Math.round(W * scale)); cloudH = Math.max(1, Math.round(H * scale));
    lastCloud = -1;
    g1.texImage2D(g1.TEXTURE_2D, 0, g1.RGBA, cloudW, cloudH, 0, g1.RGBA, g1.UNSIGNED_BYTE, null);
    const columns = Math.ceil(width / 2);
    const vertices = new Float32Array((columns + 1) * 4);
    for (let i = 0; i <= columns; i++) {
      const x = 2 * i / columns - 1;
      vertices[4 * i] = vertices[4 * i + 2] = x;
      vertices[4 * i + 1] = -1; vertices[4 * i + 3] = 1;
    }
    stripCount = vertices.length / 2;
    g1.bindBuffer(g1.ARRAY_BUFFER, strips);
    g1.bufferData(g1.ARRAY_BUFFER, vertices, g1.STATIC_DRAW);
    const grid = [];
    for (let k = 0; k < 5; k += touch ? 2 : 1) {
      const rows = (26 - k * 4.6) / 2, cols = rows * width / height;
      for (let y = -Math.ceil(rows); y <= rows + 1; y++)
        for (let x = -Math.ceil(cols + .4); x <= cols + 1.4; x++) grid.push(x, y, k);
    }
    cellCount = grid.length / 3;
    g1.bindBuffer(g1.ARRAY_BUFFER, cells);
    g1.bufferData(g1.ARRAY_BUFFER, new Float32Array(grid), g1.STATIC_DRAW);
  }

  function drawSky(d, time, mouse) {
    const w = skyC.width, h = skyC.height;
    if (time === 0 || time - lastCloud >= .095) {
      lastCloud = time;
      g1.bindFramebuffer(g1.FRAMEBUFFER, cloudTarget);
      g1.viewport(0, 0, cloudW, cloudH);
      g1.useProgram(clouds.p);
      g1.bindBuffer(g1.ARRAY_BUFFER, triangle);
      g1.vertexAttribPointer(0, 2, g1.FLOAT, false, 0, 0);
      g1.uniform2f(clouds.u('res'), cloudW, cloudH);
      g1.uniform1f(clouds.u('time'), time);
      g1.drawArrays(g1.TRIANGLES, 0, 3);
      g1.bindFramebuffer(g1.FRAMEBUFFER, null);
    }
    g1.viewport(0, 0, w, h);
    g1.useProgram(sky.p);
    g1.bindBuffer(g1.ARRAY_BUFFER, strips);
    g1.vertexAttribPointer(0, 2, g1.FLOAT, false, 0, 0);
    g1.uniform1f(sky.u('aspect'), w / h);
    g1.uniform2f(sky.u('res'), w, h);
    g1.uniform2f(sky.u('mouse'), mouse.x, mouse.y);
    g1.uniform1f(sky.u('scroll'), d.scroll);
    g1.uniform3fv(sky.u('c0'), d.c0);
    g1.uniform3fv(sky.u('c1'), d.c1);
    g1.uniform3fv(sky.u('c2'), d.c2);
    g1.drawArrays(g1.TRIANGLE_STRIP, 0, stripCount);

    g1.useProgram(flakes.p);
    g1.bindBuffer(g1.ARRAY_BUFFER, cells);
    g1.vertexAttribPointer(0, 3, g1.FLOAT, false, 0, 0);
    g1.uniform2f(flakes.u('res'), w, h);
    g1.uniform2f(flakes.u('mouse'), mouse.x, mouse.y);
    g1.uniform1f(flakes.u('time'), time);
    g1.uniform1f(flakes.u('scroll'), d.scroll);
    g1.enable(g1.BLEND);
    g1.drawArrays(g1.POINTS, 0, cellCount);
    g1.disable(g1.BLEND);
  }

  const dust = program(g2,
    `attribute vec4 a,b,s;attribute float rank;
    uniform float mx,time,aspect,dpr,keep,bold,lift;uniform vec2 cut,copyEdge;uniform vec3 contact;uniform float gap;uniform vec4 ta,tb;uniform vec2 ra,rb,mouse;
    varying float vk,vz,va;
    vec3 rot(vec3 p,vec2 r){
      float c=cos(r.x),n=sin(r.x);p.xz=mat2(c,-n,n,c)*p.xz;
      c=cos(r.y);n=sin(r.y);p.yz=mat2(c,-n,n,c)*p.yz;return p;}
    vec3 place(vec3 p, vec4 tr, vec2 r){
      if(tr.w==1.){
        // Flattened rings follow the plate spacing in screen coordinates.
        float level=p.y*gap;
        p=rot(vec3(p.x,0.,p.z),r);
        return vec3(p.xy*tr.z+tr.xy+vec2(0.,level*.848),0.);
      }
      if(tr.w==2.){
        float wave=.016*sin(p.x*4.+time*.45+p.z*3.);
        return vec3(p.x*tr.z,tr.y+p.y*min(aspect,1.)+wave,0.);
      }
      return rot(p,r)*tr.z+vec3(tr.xy,0.);
    }
    void projectParticle(){
      float t=smoothstep(s.x*.18,.82+s.x*.18,mx);
      vec3 p=mix(a.xyz,b.xyz,t);
      p.x+=sin(t*3.14159)*p.y*.12;
      p=rot(p,ra);
      float depth=1./(1.-p.z*.25);
      vec2 q=ta.xy+p.xy*depth*ta.z;
      gl_Position=vec4(q.x/aspect,q.y,0.,1.);
      vz=clamp(.55+p.z*.6,0.,1.);
      float shimmer=.5+.5*sin(time*1.25+s.z*30.);
      vk=clamp(.28+vz*.51+shimmer*.24,0.,1.);
      va=mix(a.w,b.w,t)*(.88+shimmer*.35);
      gl_PointSize=(2.7+s.y*s.y*2.15+pow(shimmer,16.)*.9)*dpr*depth*bold;
    }
    void main(){
      if(ta.w==3.){projectParticle();return;}
      vec3 p=place(a.xyz,ta,ra);
      float t=0.,k=0.,w=a.w;
      // At rest the second shape and the whole morph deformation have zero weight.
      if(mx>0.){
        float delay=.25*mix(s.x,clamp((a.y+1.)*.45,0.,1.),.85);
        t=smoothstep(0.,1.,clamp(mx*1.25-delay,0.,1.));t=mix(t,t*t*(3.-2.*t),.6);
        p=mix(p,place(b.xyz,tb,rb),t);
        k=sin(t*3.14159);w=mix(a.w,b.w,t);
        float tw=k*.35*(p.y-mix(ta.y,tb.y,t));vec2 c=vec2(mix(ta.x,tb.x,t),0.);
        p.xz=mat2(cos(tw),-sin(tw),sin(tw),cos(tw))*(p.xz-c)+c;
        p.xy+=vec2(sin(p.y*5.+time*.3),cos(p.x*5.+time*.25))*k*.035;
      }
      p+=vec3(sin(time*.6+s.z*40.),cos(time*.5+s.w*40.),sin(time*.4+s.y*40.))*.005;
      float persp=3./(3.-p.z);vec2 q=p.xy*persp;
      /* сцена проектов непрозрачна: поток уходит впереди её края и гаснет, не доходя до линии */
      q.y+=lift*(.85+.3*s.w);
      // Sweep the stream above the heading, then around it on narrow screens.
      if(tb.w==2.){
        float arc=sin(mx*3.14159265);
        q.y+=arc*mix(.14,.69,clamp(-ta.y*2.,0.,1.));
        q.x+=arc*arc*t*.46*aspect*smoothstep(.0,.42,abs(b.x))*sign(b.x);
      }
      float soft=.08+.12*s.y;
      float vis=max(smoothstep(cut.x,cut.x+soft,q.y),1.-smoothstep(cut.y-soft,cut.y,q.y));
      vec2 d=q-mouse;float l=length(d);
      q+=d/(l+.001)*.11*(1.-smoothstep(0.,.32,l));
      float copyDist=max(q.x-copyEdge.x,copyEdge.y-q.y);
      vis*=smoothstep(0.,.10,copyDist);
      float textDist=max(abs(q.x)-contact.z,max(q.y-contact.x+.12,contact.y-q.y));
      vis*=mix(.055,1.,smoothstep(-.04,.13*min(1.,aspect),textDist));
      if(tb.w==2.)vis*=mix(1.,smoothstep(-.94,-.82,q.y),mx);
      gl_Position=vec4(q.x/aspect,q.y,0.,1.);
      float glow=pow(max(0.,sin(p.y*2.6+p.x*1.3-time*.9)),14.);      /* блик, бегущий по фигуре */
      float spark=pow(max(0.,sin(time*1.1+s.z*60.)),32.)*step(.9,s.y);
      vz=clamp(p.z*1.1+.55,0.,1.);
      gl_PointSize=(1.7+w*1.1+s.y*s.y*1.2+k*.6+step(.99,s.x)*2.5+spark*2.)*dpr*persp*.95*bold*(.8+.35*vz);
      vk=clamp(w*.75-.1+glow*.5+spark,0.,1.);
      va=(.66+.38*w+glow*.3+k*.45)*(1.-smoothstep(keep-.08,keep,rank))*vis;
    }`,
    `precision mediump float;uniform vec3 c1,c2;uniform float alpha;varying float vk,vz,va;
    void main(){
      float d=length(gl_PointCoord-.5);float a=(1.-smoothstep(.1,.5,d))*alpha*va*(.58+.42*vz);
      vec3 col=mix(c1*(.7+.3*vz),c2,vk);gl_FragColor=vec4(col*a,a);
    }`);

  /* ---------- формы ---------- */
  const small = Math.min(innerWidth, innerHeight) < 700;
  const N = lightWinter ? 1400 : touch ? 3600 : small ? 6500 : 16000;
  let seed = 9;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const TAU = Math.PI * 2, order = [...Array(N).keys()];
  for (let i = N - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  /* Точки каждой фигуры сортируются по высоте и углу (соседи летят к соседям), затем у всех фигур
     одинаковая случайная перестановка: любое начало буфера равномерно покрывает фигуру. */
  const shape = fn => {
    const pts = Array.from({ length: N }, (_, i) => fn(i, i / N));
    const key = p => Math.round(p[1] * 14) * 10 + Math.atan2(p[2], p[0]);
    // Compute the angular sort key once per point.
    for (const p of pts) p.push(key(p));
    pts.sort((a, b) => a[4] - b[4]);
    const out = new Float32Array(N * 4); order.forEach((k, i) => {
      const p = pts[i];
      for (let j = 0; j < 4; j++) out[k * 4 + j] = p[j];
    });
    return out;
  };
  // друза: ось (x,y,z), радиус, длина
  const C = [[0,1,0,.2,1.75],[-.6,.7,.3,.14,1.25],[.65,.65,-.3,.13,1.2],[-.2,.55,-.75,.11,1.1],[.25,.5,.75,.11,1.05],[-.8,.25,-.4,.09,.85],[.8,.2,.45,.09,.85]];
  const share = C.map(c => Math.sqrt(c[3]) * c[4]), total = share.reduce((a, b) => a + b);
  const shapes = {
    crystal: (i, f) => {
      let j = 0, acc = share[0] / total; while (f >= acc && j < 6) acc += share[++j] / total;
      const [tx, ty, tz, w, len] = C[j], l = Math.hypot(tx, ty, tz), d = [tx / l, ty / l, tz / l], q = Math.hypot(d[0], d[1]);
      const U = [d[1] / q, -d[0] / q, 0], V = [-d[2] * U[1], d[2] * U[0], d[0] * U[1] - d[1] * U[0]];
      const kind = rnd(), h = kind > .9 ? .78 : kind > .86 ? .03 : rnd(), side = rnd() * 6 | 0, e = kind < .24 ? 0 : rnd();
      const a0 = side * TAU / 6 + j, a1 = a0 + TAU / 6, r = w * (h > .78 ? (1 - h) / .22 : 1);
      const u = (Math.cos(a0) * (1 - e) + Math.cos(a1) * e) * r, v = (Math.sin(a0) * (1 - e) + Math.sin(a1) * e) * r;
      const am = a0 + TAU / 12, n = k => Math.cos(am) * U[k] + Math.sin(am) * V[k];
      const lit = Math.max(0, -.6 * n(0) + .45 * n(1) + .65 * n(2));
      const p = [0, 1, 2].map(k => d[k] * h * len + U[k] * u + V[k] * v);
      return [p[0], p[1] - .78, p[2], kind < .24 || kind > .86 ? .9 : .28 + .62 * lit];
    },
    vortex: (i, f) => { // скрученный ледяной брус, замкнутый в кольцо
      const a = rnd() * TAU, tw = a, k = rnd(), edge = k < .24, side = rnd() * 4 | 0, half = .23;
      const e = edge ? 1 : k < .34 ? [-.5, 0, .5][rnd() * 3 | 0] : rnd() * 2 - 1;
      const u = [1, -e, -1, e][side] * half, v = [e, 1, -e, -1][side] * half, na = side * TAU / 4 + tw;
      const c = Math.cos(tw), n = Math.sin(tw), r = .76 + u * c - v * n;
      const lit = Math.max(0, -.5 * Math.cos(na) * Math.cos(a) + .5 * Math.cos(na) * Math.sin(a) + .7 * Math.sin(na));
      return [Math.cos(a) * r, Math.sin(a) * r, u * n + v * c, edge ? 1 : .3 + .65 * lit];
    },
    drifts: i => { // три гряды сугробов с острыми гребнями
      const x = rnd() * 4.6 - 2.3, kind = i % 10, band = rnd() * 3 | 0;
      const crestZ = b => -.62 + b * .62 + Math.sin(x * 1.9 + b * 2.1) * .17;
      const z = kind < 2 ? crestZ(band) : kind < 7 ? (rnd() * 26 | 0) / 12.5 - 1 : rnd() * 2 - 1;
      let y = -.2 - z * .2, slope = 0;
      for (let b = 0; b < 3; b++) {
        const d = z - crestZ(b), h = (.46 + .14 * Math.sin(x * 2.7 + b * 4)) * Math.exp(-Math.abs(d) / (d < 0 ? .09 : .24));
        y += h; slope += d < 0 ? h : -h * .5;
      }
      return [x, y, z, kind < 2 ? 1 : Math.min(.95, Math.max(.25, .5 + slope * 2.2))];
    },
    core: i => {
      const a = rnd() * TAU, edge = rnd() < .27;
      const radius = .79 + (edge ? 0 : (rnd() - rnd()) * .14);
      return [Math.cos(a) * radius, (rings - 1) / 2 - i % rings, Math.sin(a) * radius, edge ? .95 : .25 + rnd() * .45];
    },
    snow: i => {
      // Wind-blown snow trails dip below the links and curl up at the edges.
      const x = rnd() * 2.16 - 1.08, band = i % 3, z = rnd();
      const crest = Math.sin(x * 5 + band * 1.9) * .055 + .28 * x * x;
      const powder = (rnd() - rnd()) * (rnd() < .86 ? .065 : .26);
      return [x, crest - band * .055 + powder, z, .22 + .68 * Math.exp(-Math.abs(powder) * 45)];
    }
  };
  const upload = data => { const b = g2.createBuffer(); g2.bindBuffer(g2.ARRAY_BUFFER, b); g2.bufferData(g2.ARRAY_BUFFER, data, g2.STATIC_DRAW); return b; };
  const buffers = {};
  for (const k of lightWinter ? ['snow'] : Object.keys(shapes)) buffers[k] = upload(shape(shapes[k]));
  const seedBuf = upload(new Float32Array(N * 4).map(rnd)), rankBuf = upload(Float32Array.from({ length: N }, (_, i) => i / N));
  const loc = {}; ['a', 'b', 's', 'rank'].forEach(k => loc[k] = g2.getAttribLocation(dust.p, k));
  const attr = (l, buf, n) => { g2.bindBuffer(g2.ARRAY_BUFFER, buf); g2.enableVertexAttribArray(l); g2.vertexAttribPointer(l, n, g2.FLOAT, false, 0, 0); };
  g2.enable(g2.BLEND);
  g2.blendFunc(g2.ONE, g2.ONE);
  attr(loc.s, seedBuf, 4); attr(loc.rank, rankBuf, 1);
  const projectAnchor = document.querySelector('[data-project-particles]');
  const drawProject = projectAnchor && makeProjectParticles(projectAnchor);

  function makeProjectParticles(anchor) {
    const count = touch ? 320 : small ? 520 : 840;
    // Use a separate seed so these shapes do not change the existing snow scene.
    let seed = 81;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const strokes = [[-.47,.49,-.94,0],[-.94,0,-.47,-.49],[-.19,-.67,.19,.67],
      [.47,.49,.94,0],[.94,0,.47,-.49]];
    function code(i) {
      const [x, y, endX, endY] = strokes[i % strokes.length];
      const t = random(), width = (random() - .5) * .15;
      return [x + (endX - x) * t + width, y + (endY - y) * t + (random() - .5) * .15,
        (random() - .5) * .32, .57 + random() * .42];
    }
    function cube(i) {
      const edge = i % 5 < 3;
      const side = i % 6;
      const a = (random() * 2 - 1) * .59;
      const b = edge ? (random() < .5 ? -.59 : .59) : (random() * 2 - 1) * .59;
      const c = side % 2 ? -.59 : .59;
      const axis = Math.floor(side / 2);
      const point = axis === 0 ? [c,a,b] : axis === 1 ? [b,c,a] : [a,b,c];
      return [...point, edge ? .76 : .33];
    }
    const teeth = Array.from({ length: 50 }, (_, i) => {
      const tip = i % 5;
      const angle = (Math.floor(i / 5) + [0,.19,.32,.68,.81][tip]) * TAU / 10;
      const r = tip === 2 || tip === 3 ? .91 : .72;
      return [Math.cos(angle) * r, Math.sin(angle) * r];
    });
    function gear(i) {
      const [x, y] = teeth[i % teeth.length], [endX, endY] = teeth[(i + 1) % teeth.length];
      const t = random(), px = x + (endX - x) * t, py = y + (endY - y) * t;
      const ratio = .31 / Math.hypot(px, py);
      const track = i % 7;
      const r = track < 3 ? 1 : track < 5 ? ratio : ratio + random() * (1 - ratio);
      const z = (i % 2 ? 1 : -1) * (.17 - random() * .045);
      return [px * r, py * r, z, track < 5 ? .83 : .45];
    }
    const forms = [code,cube,gear].map(make => {
      const points = Array.from({ length: count }, (_, i) => make(i));
      // Keep neighboring particles together during a transition.
      points.sort((a,b) => Math.round(a[1] * 9) - Math.round(b[1] * 9) || a[0] - b[0]);
      return upload(new Float32Array(points.flat()));
    });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let position, previousScroll, origin, layoutDirty = true;
    const invalidate = () => { layoutDirty = true; };
    let nearby = true;
    new IntersectionObserver(([entry]) => {
      nearby = entry.isIntersecting;
      invalidate();
    }, { rootMargin: '100px 0px' }).observe(anchor);
    const observer = new ResizeObserver(invalidate);
    observer.observe(anchor);
    observer.observe(document.body);
    new MutationObserver(invalidate).observe(document.documentElement, { attributeFilter: ['lang'] });
    document.fonts.ready.then(invalidate);
    return time => {
      if (!nearby) return false;
      if (layoutDirty || previousScroll !== scrollY) {
        previousScroll = scrollY; layoutDirty = false;
        const { left, top, width } = anchor.getBoundingClientRect();
        position = { x: left + width / 2, y: top + width / 2, diameter: width };
      }
      const { x, y, diameter } = position;
      if (!diameter || y + diameter / 2 < 0 || y - diameter / 2 > innerHeight) return false;
      origin ??= time;
      const elapsed = reduced.matches ? 0 : time - origin;
      const phase = elapsed / 4.4, index = Math.floor(phase) % forms.length;
      const morph = Math.min(1, Math.max(0, (phase % 1 - .57) / .43));
      const cubeTurn = (index === 1 ? 1 - morph : index === 0 ? morph : 0);
      const yaw = .19 + cubeTurn * .54 + Math.sin(elapsed * .68) * .22;
      const pitch = -.11 - cubeTurn * .43 + Math.sin(elapsed * .48) * .12;
      attr(loc.a, forms[index], 4); attr(loc.b, forms[(index + 1) % forms.length], 4);
      g2.uniform4f(dust.u('ta'), (2 * x - W) / H, 1 - 2 * y / H, diameter * .94 / H, 3);
      g2.uniform2f(dust.u('ra'), yaw, pitch);
      g2.uniform1f(dust.u('mx'), morph);
      g2.uniform1f(dust.u('bold'), Math.max(.45, Math.min(1, diameter / 147)));
      g2.uniform3f(dust.u('c1'), .34, .76, .94); g2.uniform3f(dust.u('c2'), .81, .96, 1);
      g2.uniform1f(dust.u('alpha'), .92);
      g2.drawArrays(g2.POINTS, 0, count);
      return true;
    };
  }

  /* адаптивное количество: только вниз и плавно, чтобы частицы не мигали */
  let target = 1.08, keep = 1.08, slow = 0, frames = 0, sum = 0;
  function adapt(ms) {
    if (!ms || ms > 500) return; // паузы вкладки не считаются
    sum += Math.min(ms, 100); if (++frames < 45) return;
    slow = sum / frames > 24 ? slow + 1 : 0; sum = frames = 0;
    if (slow >= 2 && target > .55) { target = Math.max(.55, target - .15); slow = 0; }
  }

  let W = 0, H = 0, dpr = 1, lastSky = -1;
  function resize() {
    const width = skyC.clientWidth, height = skyC.clientHeight;
    if (!width || !height) return;
    // Bound both the pixel density and the surface area on high-DPR touch screens.
    const ratio = Math.min(devicePixelRatio || 1, touch ? 1.25 : 1.5,
      touch ? Math.sqrt(720000 / (width * height)) : Infinity);
    if (W === width && H === height && dpr === ratio) return;
    W = width; H = height; dpr = ratio; lastSky = -1;
    const s = touch ? Math.min(.875, ratio) : small ? .6 : .55;
    skyC.width = Math.max(1, Math.round(W * s)); skyC.height = Math.max(1, Math.round(H * s));
    dustC.width = Math.round(W * dpr); dustC.height = Math.round(H * dpr);
    resizeSky(skyC.width, skyC.height, touch ? Math.min(.38, s) : s);
    g2.viewport(0, 0, dustC.width, dustC.height);
    g2.uniform1f(dust.u('aspect'), W / H);
    g2.uniform1f(dust.u('dpr'), dpr * (small ? 1.25 : 1));
  }
  resize();

  function setRotation(location, shape, t) {
    switch (shape) {
      case 'crystal': return g2.uniform2f(location, Math.sin(t * .22) * .65, .14);
      case 'vortex': return g2.uniform2f(location, Math.sin(t * .17) * .7, Math.sin(t * .12) * .35);
      case 'drifts': return g2.uniform2f(location, Math.sin(t * .1) * .2, .55);
      case 'core': return g2.uniform2f(location, t * .1, .56);
      default: return g2.uniform2f(location, 0, 0);
    }
  }
  const kind = { core: 1, snow: 2 };
  const size = { drifts: 1.45, core: 1.04, snow: .92 };
  const density = { crystal: .72, core: .44, snow: .72 };
  let from, to;
  function draw(d, time, mouse, ms) {
    if (!touch) {
      adapt(ms); keep += (target - keep) * .03;
    }
    // Keep the particles responsive while limiting the cost of the soft background.
    if (!touch || time === 0 || time - lastSky >= .048) {
      lastSky = time;
      drawSky(d, time, mouse);
    }

    g2.clear(g2.COLOR_BUFFER_BIT);
    if (from !== d.from) attr(loc.a, buffers[d.from], 4);
    if (to !== d.to) attr(loc.b, buffers[d.to], 4);
    from = d.from; to = d.to;
    const na = density[from] || 1, nb = density[to] || 1;
    const n = keep * (na + (nb - na) * d.mix);
    g2.uniform1f(dust.u('keep'), n);
    const ba = size[from] || 1, bb = size[to] || 1;
    g2.uniform1f(dust.u('bold'), ba + (bb - ba) * d.mix);
    const aspect = W / H;
    g2.uniform1f(dust.u('gap'), d.gap);
    g2.uniform2fv(dust.u('copyEdge'), d.copy);
    g2.uniform3fv(dust.u('contact'), d.contact);
    g2.uniform2fv(dust.u('cut'), d.cut); g2.uniform1f(dust.u('lift'), d.lift);
    g2.uniform1f(dust.u('mx'), d.morph); g2.uniform1f(dust.u('time'), time);
    g2.uniform4f(dust.u('ta'), d.ta[0], d.ta[1], d.ta[2], kind[from] || 0);
    g2.uniform4f(dust.u('tb'), d.tb[0], d.tb[1], d.tb[2], kind[to] || 0);
    setRotation(dust.u('ra'), from, time);
    if (d.morph > 0) setRotation(dust.u('rb'), to, time);
    g2.uniform2f(dust.u('mouse'), mouse.x * aspect, mouse.y);
    g2.uniform3fv(dust.u('c1'), d.p1); g2.uniform3fv(dust.u('c2'), d.p2);
    g2.uniform1f(dust.u('alpha'), d.alpha * .9);
    g2.drawArrays(g2.POINTS, 0, Math.min(N, Math.ceil(N * n)));
    if (drawProject?.(time)) from = to = undefined;
  }
  return { draw, resize };
};
