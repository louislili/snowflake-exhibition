// ============================================================
// 02 · 北京雪夜场景：天空 / 雪地 / 祈年殿 / 红墙 / 灯笼 / 雪松 / 远景
// ============================================================
const WORLD = { updaters: [], colliders: [] };

function buildSky() {
  const mat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new T.Color(0x040914) }, mid: { value: new T.Color(0x0e1d3a) },
      hor: { value: new T.Color(0x2a3e66) }, glow: { value: new T.Color(0x7c5335) }
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vDir; uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 glow;
      void main(){
        float h=normalize(vDir).y;
        vec3 c=mix(hor,mid,smoothstep(-0.02,0.24,h));
        c=mix(c,top,smoothstep(0.2,0.8,h));
        c+=glow*exp(-max(h,0.0)*6.5)*0.5;
        gl_FragColor=vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sky = new T.Mesh(new T.SphereGeometry(700, 32, 20), mat);
  sky.frustumCulled = false;
  scene.add(sky);

  // 星
  const n = 520, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = rnd() * TAU, ph = Math.acos(lerp(0.28, 1, rnd())), r = 640;
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.cos(ph);
    pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3));
  const stars = new T.Points(sg, new T.PointsMaterial({ size: 1.7, sizeAttenuation: false, color: 0xcfe0ff, transparent: true, opacity: 0.75, fog: false, depthWrite: false }));
  stars.frustumCulled = false; scene.add(stars);

  // 月
  const dir = new T.Vector3(0.42, 0.4, -0.82).normalize().multiplyScalar(600);
  const moonGlow = glowSprite(0x9fb9ff, 190, 0.32); moonGlow.position.copy(dir); scene.add(moonGlow);
  const moonCore = glowSprite(0xf2f6ff, 46, 0.95); moonCore.position.copy(dir); scene.add(moonCore);

  WORLD.updaters.push((t) => { sky.position.copy(camera.position); stars.position.copy(camera.position); });
}

function buildLights() {
  scene.add(new T.HemisphereLight(0x93b2ff, 0x1c2640, 0.82));
  const moon = new T.DirectionalLight(0xbcd4ff, 1.35);
  moon.position.set(46, 62, 34);
  moon.target.position.set(0, 0, -8);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  const sc = moon.shadow.camera;
  sc.left = -48; sc.right = 48; sc.top = 62; sc.bottom = -62; sc.near = 10; sc.far = 190;
  moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.04;
  scene.add(moon, moon.target);
}

function buildGround() {
  const gg = new T.PlaneGeometry(560, 560, 150, 150);
  gg.rotateX(-Math.PI / 2);
  const pa = gg.attributes.position;
  for (let i = 0; i < pa.count; i++) pa.setY(i, groundH(pa.getX(i), pa.getZ(i)));
  gg.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ color: 0xe9f1fb, roughness: 0.93, metalness: 0 });
  addMesh(scene, gg, mat, false, true);

  // 御路（石板 + 残雪）
  const c = makeCanvas(512, 1024), g = c.getContext('2d');
  g.fillStyle = '#475062'; g.fillRect(0, 0, 512, 1024);
  const cols = 4, rows = 8, cw = 512 / cols, rh = 1024 / rows;
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
    const v = 62 + Math.floor(rnd() * 22);
    g.fillStyle = `rgb(${v},${v + 8},${v + 24})`;
    g.fillRect(q * cw + 3, r * rh + 3, cw - 6, rh - 6);
  }
  for (let i = 0; i < 520; i++) {
    const x = rnd() * 512, y = rnd() * 1024, s = 4 + rnd() * 26;
    g.fillStyle = `rgba(232,240,250,${0.04 + rnd() * 0.2})`;
    g.beginPath(); g.ellipse(x, y, s, s * (0.4 + rnd() * 0.6), rnd() * 3, 0, TAU); g.fill();
  }
  const edge = g.createLinearGradient(0, 0, 512, 0);
  edge.addColorStop(0, 'rgba(233,241,251,1)'); edge.addColorStop(0.1, 'rgba(233,241,251,0.85)');
  edge.addColorStop(0.22, 'rgba(233,241,251,0.12)'); edge.addColorStop(0.78, 'rgba(233,241,251,0.12)');
  edge.addColorStop(0.9, 'rgba(233,241,251,0.85)'); edge.addColorStop(1, 'rgba(233,241,251,1)');
  g.fillStyle = edge; g.fillRect(0, 0, 512, 1024);
  const tex = canvasTex(c); tex.wrapT = T.RepeatWrapping; tex.repeat.set(1, 5);
  const pg = new T.PlaneGeometry(6.6, 66); pg.rotateX(-Math.PI / 2);
  const path = addMesh(scene, pg, new T.MeshStandardMaterial({ map: tex, roughness: 0.78 }), false, true);
  path.position.set(0, 0.03, 14);

  // 雪地闪光
  const n = 2600, pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = rr(-42, 42), z = rr(-74, 46);
    pos[i * 3] = x; pos[i * 3 + 1] = groundH(x, z) + 0.04; pos[i * 3 + 2] = z; seed[i] = rnd();
  }
  const sg = new T.BufferGeometry();
  sg.setAttribute('position', new T.BufferAttribute(pos, 3));
  sg.setAttribute('aSeed', new T.BufferAttribute(seed, 1));
  const sm = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uScale: { value: 600 } },
    vertexShader: `attribute float aSeed; uniform float uTime; uniform float uScale; varying float vA;
      void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); float d=-mv.z;
        float tw=0.5+0.5*sin(uTime*(1.2+aSeed*3.2)+aSeed*50.0);
        vA=pow(tw,7.0)*smoothstep(55.0,6.0,d);
        gl_PointSize=(0.035+aSeed*0.05)*uScale/max(d,0.1);
        gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vA; void main(){ float d=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,d)*vA; gl_FragColor=vec4(vec3(0.8,0.9,1.0)*a,a); }`
  });
  const sp = new T.Points(sg, sm); sp.frustumCulled = false; scene.add(sp);
  WORLD.sparkleMat = sm;
}

function buildHall() {
  const g = new T.Group(); g.position.copy(HALL); scene.add(g);
  const marble = new T.MeshStandardMaterial({ color: 0xcdd5df, roughness: 0.86 });
  const snowM = new T.MeshStandardMaterial({ color: 0xf1f6fd, roughness: 0.95 });
  const redM = new T.MeshStandardMaterial({ color: 0x8f201c, roughness: 0.68 });
  const blueM = new T.MeshStandardMaterial({ color: 0x1c3b88, roughness: 0.34, metalness: 0.15 });
  const tealM = new T.MeshStandardMaterial({ color: 0x1d4f57, roughness: 0.6 });
  const goldM = new T.MeshStandardMaterial({ color: 0xdcab3c, roughness: 0.3, metalness: 0.85, emissive: 0x4a2f00, emissiveIntensity: 0.7 });
  const P = { marble: [], snow: [], red: [], blue: [], gold: [], teal: [] };

  // 三层圆坛 + 栏杆
  const radii = [25, 21, 17];
  radii.forEach((r, i) => {
    const y = i * 1.8;
    P.marble.push(part(new T.CylinderGeometry(r, r + 0.5, 1.8, 72), 0, y + 0.9, 0));
    P.snow.push(part(new T.CylinderGeometry(r - 0.05, r - 0.05, 0.14, 72), 0, y + 1.87, 0));
    const n = 40;
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU;
      P.marble.push(part(new T.BoxGeometry(0.3, 1.0, 0.3), Math.cos(a) * (r - 0.4), y + 2.35, Math.sin(a) * (r - 0.4), 0, -a, 0));
    }
    P.marble.push(part(new T.TorusGeometry(r - 0.4, 0.1, 6, 96), 0, y + 2.8, 0, Math.PI / 2, 0, 0));
    P.snow.push(part(new T.TorusGeometry(r - 0.4, 0.11, 6, 96), 0, y + 2.93, 0, Math.PI / 2, 0, 0));
  });

  // 台阶
  const steps = 12, rise = 5.4 / steps, depth = 0.78;
  for (let k = 0; k < steps; k++) {
    const h = rise * (k + 1), z = 26.6 - depth * (k + 0.5);
    P.marble.push(part(new T.BoxGeometry(9, h, depth), 0, h / 2, z));
    P.snow.push(part(new T.BoxGeometry(8.6, 0.07, depth * 0.62), 0, h + 0.035, z + depth * 0.12));
  }
  for (const sx of [-4.8, 4.8]) {
    P.marble.push(part(new T.BoxGeometry(0.5, 1.1, 10.2), sx, 2.9, 21.9, 0.5, 0, 0));
    P.snow.push(part(new T.BoxGeometry(0.6, 0.14, 10.2), sx, 3.5, 21.9, 0.5, 0, 0));
  }

  // 殿座 / 殿身
  P.marble.push(part(new T.CylinderGeometry(13.2, 13.2, 1.2, 64), 0, 6.0, 0));
  P.snow.push(part(new T.CylinderGeometry(13.2, 13.2, 0.1, 64), 0, 6.65, 0));
  for (let k = 0; k < 12; k++) {
    const a = (k + 0.5) / 12 * TAU;
    P.red.push(part(new T.CylinderGeometry(0.44, 0.44, 8, 12), Math.sin(a) * 10.95, 10.6, Math.cos(a) * 10.95));
  }

  // 殿身贴图（槅扇窗暖光）
  const bc = makeCanvas(2048, 256), bg = bc.getContext('2d');
  const ec = makeCanvas(2048, 256), eg = ec.getContext('2d');
  bg.fillStyle = '#7b1916'; bg.fillRect(0, 0, 2048, 256);
  bg.fillStyle = '#1b4c54'; bg.fillRect(0, 0, 2048, 36);
  bg.fillStyle = '#c9a227'; bg.fillRect(0, 32, 2048, 5);
  eg.fillStyle = '#000'; eg.fillRect(0, 0, 2048, 256);
  const bays = 12, bw = 2048 / bays;
  for (let i = 0; i < bays; i++) {
    const x = i * bw + bw * 0.14, w = bw * 0.72, y = 56, h = 172;
    const gr = bg.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, '#ffe0a6'); gr.addColorStop(1, '#f28c3e');
    bg.fillStyle = gr; bg.fillRect(x, y, w, h);
    eg.fillStyle = gr; eg.fillRect(x, y, w, h);
    for (const ctx of [bg, eg]) {
      ctx.strokeStyle = ctx === bg ? 'rgba(96,22,18,0.9)' : 'rgba(0,0,0,0.85)';
      ctx.lineWidth = 4;
      for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(x + w * k / 6, y); ctx.lineTo(x + w * k / 6, y + h); ctx.stroke(); }
      for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(x, y + h * k / 5); ctx.lineTo(x + w, y + h * k / 5); ctx.stroke(); }
      ctx.strokeRect(x, y, w, h);
    }
  }
  const bodyMat = new T.MeshStandardMaterial({
    map: canvasTex(bc), emissiveMap: canvasTex(ec), emissive: 0xffffff, emissiveIntensity: 0.95, roughness: 0.7
  });
  const body = addMesh(g, new T.CylinderGeometry(10.6, 10.6, 8, 48, 1, true), bodyMat, false, false);
  body.position.y = 10.6;

  // 三重檐
  function roof(y0, y1, rBot, rTop) {
    const h = y1 - y0;
    P.blue.push(part(new T.CylinderGeometry(rTop, rBot, h, 72, 1, true), 0, y0 + h / 2, 0));
    P.blue.push(part(new T.TorusGeometry(rBot, 0.3, 8, 96), 0, y0, 0, Math.PI / 2, 0, 0));
    P.gold.push(part(new T.TorusGeometry(rBot + 0.12, 0.09, 6, 96), 0, y0 - 0.2, 0, Math.PI / 2, 0, 0));
    // 积雪：覆盖上部
    const f = 0.5, ys = y0 + h * f, rs = lerp(rBot, rTop, f) + 0.22;
    const hs = h * (1 - f) + 0.1;
    P.snow.push(part(new T.CylinderGeometry(rTop + 0.12, rs, hs, 72, 1, false), 0, ys + hs / 2 + 0.05, 0));
  }
  roof(14.6, 18.8, 15.2, 9.6);
  P.teal.push(part(new T.CylinderGeometry(9.4, 9.4, 2.4, 48, 1, true), 0, 20.0, 0));
  roof(21.2, 25.1, 12.6, 6.9);
  P.teal.push(part(new T.CylinderGeometry(6.7, 6.7, 2.0, 48, 1, true), 0, 26.1, 0));
  roof(26.1, 32.5, 10.6, 0.9);
  P.gold.push(part(new T.SphereGeometry(1.3, 20, 14), 0, 33.3, 0));
  P.gold.push(part(new T.ConeGeometry(0.75, 1.9, 16), 0, 35.0, 0));
  P.gold.push(part(new T.SphereGeometry(0.46, 12, 10), 0, 36.1, 0));

  for (const k of Object.keys(P)) {
    if (!P[k].length) continue;
    const m = { marble, snow: snowM, red: redM, blue: blueM, gold: goldM, teal: tealM }[k];
    addMesh(g, mergeGeoms(P[k]), m, true, true);
  }

  // 匾额
  const pc = makeCanvas(256, 320), pg = pc.getContext('2d');
  pg.fillStyle = '#12306e'; pg.fillRect(0, 0, 256, 320);
  pg.strokeStyle = '#dcab3c'; pg.lineWidth = 12; pg.strokeRect(10, 10, 236, 300);
  pg.fillStyle = '#f0c75a'; pg.font = '700 78px "Songti SC","STSong","Noto Serif CJK SC",serif';
  pg.textAlign = 'center'; pg.textBaseline = 'middle';
  ['祈', '年', '殿'].forEach((ch, i) => pg.fillText(ch, 128, 78 + i * 84));
  const plaque = addMesh(g, new T.PlaneGeometry(2.5, 3.1), new T.MeshBasicMaterial({ map: canvasTex(pc), toneMapped: false }), false, false);
  plaque.position.set(0, 19.9, 9.62);

  // 暖光
  const l1 = new T.PointLight(0xffb469, 1100, 95, 2); l1.position.set(0, 11, 19); g.add(l1);
  const l2 = new T.PointLight(0xffd9a8, 420, 46, 2); l2.position.set(0, 3.2, 29); g.add(l2);
  const halo = glowSprite(0xff9d4d, 60, 0.26); halo.position.set(0, 13, 12); g.add(halo);
  WORLD.colliders.push({ x: HALL.x, z: HALL.z, r: 27.5 });
}

function buildWalls() {
  const red = new T.MeshStandardMaterial({ color: 0x9a2420, roughness: 0.75 });
  const tile = new T.MeshStandardMaterial({ color: 0xc59a2a, roughness: 0.5 });
  const snow = new T.MeshStandardMaterial({ color: 0xf1f6fd, roughness: 0.95 });
  const pr = [], pt = [], ps = [];
  function wall(x, z, len, alongZ) {
    const w = alongZ ? 1.4 : len, d = alongZ ? len : 1.4;
    pr.push(part(new T.BoxGeometry(w, 4.6, d), x, 2.3, z));
    const cw = alongZ ? 2.3 : len, cd = alongZ ? len : 2.3;
    pt.push(part(new T.BoxGeometry(cw, 0.5, cd), x, 4.85, z));
    ps.push(part(new T.BoxGeometry(cw + 0.1, 0.3, cd + 0.1), x, 5.22, z));
    ps.push(part(new T.BoxGeometry(alongZ ? 1.9 : len, 0.16, alongZ ? len : 1.9), x, 0.08, z));
  }
  wall(-35, 5, 150, true); wall(35, 5, 150, true); wall(0, -92, 72, false);
  addMesh(scene, mergeGeoms(pr), red, true, true);
  addMesh(scene, mergeGeoms(pt), tile, true, true);
  addMesh(scene, mergeGeoms(ps), snow, false, true);
}

function buildLanterns() {
  const dark = new T.MeshStandardMaterial({ color: 0x1b1d26, roughness: 0.6, metalness: 0.4 });
  const gold = new T.MeshStandardMaterial({ color: 0xdcab3c, roughness: 0.35, metalness: 0.8, emissive: 0x3a2500, emissiveIntensity: 0.6 });
  const redGlow = new T.MeshStandardMaterial({ color: 0xd42a1e, emissive: 0xff3a22, emissiveIntensity: 1.5, roughness: 0.5 });
  const snow = new T.MeshStandardMaterial({ color: 0xf1f6fd, roughness: 0.95 });
  const pd = [], pg = [], pr = [], ps = [];
  const zs = [30, 24.8, 19.6, 14.4, 9.2, 4, -1.2, -6.4, -11.6, -16.8];
  let li = 0;
  for (const z of zs) for (const side of [-1, 1]) {
    const x = side * 4.5, inx = -side;
    pd.push(part(new T.CylinderGeometry(0.07, 0.1, 4.5, 8), x, 2.25, z));
    pd.push(part(new T.BoxGeometry(1.0, 0.07, 0.07), x + inx * 0.45, 4.42, z));
    pd.push(part(new T.CylinderGeometry(0.02, 0.02, 0.4, 6), x + inx * 0.86, 4.2, z));
    const lx = x + inx * 0.86, ly = 3.72;
    pr.push(part(new T.SphereGeometry(0.44, 18, 12), lx, ly, z, 0, 0, 0, 1, 1.16, 1));
    pg.push(part(new T.CylinderGeometry(0.2, 0.24, 0.1, 12), lx, ly + 0.5, z));
    pg.push(part(new T.CylinderGeometry(0.24, 0.2, 0.1, 12), lx, ly - 0.5, z));
    pr.push(part(new T.CylinderGeometry(0.035, 0.035, 0.55, 6), lx, ly - 0.82, z));
    ps.push(part(new T.SphereGeometry(0.26, 12, 8), lx, ly + 0.5, z, 0, 0, 0, 1, 0.42, 1));
    const s = glowSprite(0xff5636, 6.2, 0.5); s.position.set(lx, ly, z); scene.add(s);
    if (li % 3 === 0) { const pl = new T.PointLight(0xff7a48, 26, 15, 2); pl.position.set(lx, ly - 0.2, z); scene.add(pl); }
    li++;
    WORLD.colliders.push({ x, z, r: 0.5 });
  }
  addMesh(scene, mergeGeoms(pd), dark, true, false);
  addMesh(scene, mergeGeoms(pg), gold, false, false);
  addMesh(scene, mergeGeoms(pr), redGlow, false, false);
  addMesh(scene, mergeGeoms(ps), snow, false, false);
}

function buildPines() {
  const trunkM = new T.MeshStandardMaterial({ color: 0x2c221c, roughness: 0.9 });
  const greenM = new T.MeshStandardMaterial({ color: 0x18342b, roughness: 0.85 });
  const snowM = new T.MeshStandardMaterial({ color: 0xf1f6fd, roughness: 0.95 });
  const pt = [], pg = [], ps = [];
  const spots = [];
  for (let i = 0; i < 30; i++) {
    const side = rnd() < .5 ? -1 : 1, x = side * rr(19, 31), z = rr(-80, 48);
    if (Math.hypot(x - HALL.x, z - HALL.z) < 32) continue;
    spots.push([x, z, rr(0.85, 1.4)]);
  }
  for (let i = 0; i < 34; i++) {
    const side = rnd() < .5 ? -1 : 1;
    spots.push([side * rr(42, 100), rr(-130, 70), rr(1.1, 2.0)]);
  }
  for (const [x, z, s] of spots) {
    const y = groundH(x, z) - 0.1, h = 5.4 * s;
    pt.push(part(new T.CylinderGeometry(0.22 * s, 0.34 * s, h * 0.32, 6), x, y + h * 0.16, z));
    for (let k = 0; k < 3; k++) {
      const r = (1.95 - k * 0.46) * s, ch = 2.5 * s, cy = y + h * (0.26 + k * 0.24);
      pg.push(part(new T.ConeGeometry(r, ch, 9), x, cy + ch * 0.5, z));
      ps.push(part(new T.ConeGeometry(r * 0.66, ch * 0.62, 9), x, cy + ch * 0.69 + 0.05, z));
    }
  }
  addMesh(scene, mergeGeoms(pt), trunkM, true, false);
  addMesh(scene, mergeGeoms(pg), greenM, true, true);
  addMesh(scene, mergeGeoms(ps), snowM, false, true);
}

function buildSkyline() {
  const wc = makeCanvas(128, 256), wg = wc.getContext('2d');
  wg.fillStyle = '#000'; wg.fillRect(0, 0, 128, 256);
  for (let r = 0; r < 16; r++) for (let q = 0; q < 8; q++) {
    if (rnd() > 0.36) continue;
    const a = 0.35 + rnd() * 0.65;
    wg.fillStyle = rnd() < 0.75 ? `rgba(255,196,120,${a})` : `rgba(190,220,255,${a})`;
    wg.fillRect(q * 16 + 4, r * 16 + 4, 8, 9);
  }
  const wt = canvasTex(wc); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(2, 3);
  const parts = [];
  for (let i = 0; i < 100; i++) {
    const a = rnd() * TAU, R = rr(210, 390), x = Math.cos(a) * R, z = Math.sin(a) * R - 20;
    const w = rr(12, 30), d = rr(12, 30), h = rr(14, 46) * (R > 290 ? 1.6 : 1);
    parts.push(part(new T.BoxGeometry(w, h, d), x, h / 2 - 3, z, 0, rnd() * 0.6, 0));
  }
  addMesh(scene, mergeGeoms(parts), new T.MeshLambertMaterial({ color: 0x101a2e, emissive: 0xffc27a, emissiveMap: wt, emissiveIntensity: 0.9 }), false, false);

  // 北海白塔
  const g = new T.Group(); g.position.set(84, 0, -128); scene.add(g);
  const white = new T.MeshStandardMaterial({ color: 0xe6edf7, roughness: 0.9, emissive: 0x2b3a5c, emissiveIntensity: 0.55 });
  const hill = addMesh(g, new T.SphereGeometry(48, 32, 16), white, false, false); hill.scale.y = 0.3; hill.position.y = -3;
  const dagoba = [
    part(new T.CylinderGeometry(5.5, 6.6, 7, 24), 0, 10, 0),
    part(new T.SphereGeometry(7, 24, 16), 0, 18, 0, 0, 0, 0, 1, 1.06, 1),
    part(new T.CylinderGeometry(2.4, 3.3, 3, 16), 0, 26.5, 0),
    part(new T.ConeGeometry(2.6, 6.2, 16), 0, 31, 0),
    part(new T.SphereGeometry(1.0, 12, 10), 0, 34.6, 0)
  ];
  addMesh(g, mergeGeoms(dagoba), white, false, false);
}

function buildSnowman() {
  const g = new T.Group(); g.position.set(10.5, 0, 36); g.rotation.y = -0.5; scene.add(g);
  const snow = new T.MeshStandardMaterial({ color: 0xf4f8fe, roughness: 0.95 });
  const parts = [
    part(new T.SphereGeometry(0.62, 20, 14), 0, 0.55, 0),
    part(new T.SphereGeometry(0.44, 18, 12), 0, 1.42, 0),
    part(new T.SphereGeometry(0.3, 16, 12), 0, 2.02, 0)
  ];
  addMesh(g, mergeGeoms(parts), snow, true, true);
  const dark = new T.MeshStandardMaterial({ color: 0x16181f, roughness: 0.6 });
  addMesh(g, mergeGeoms([
    part(new T.SphereGeometry(0.045, 8, 6), -0.11, 2.1, 0.26), part(new T.SphereGeometry(0.045, 8, 6), 0.11, 2.1, 0.26),
    part(new T.CylinderGeometry(0.02, 0.02, 0.8, 5), -0.62, 1.5, 0, 0, 0, 1.0), part(new T.CylinderGeometry(0.02, 0.02, 0.8, 5), 0.62, 1.5, 0, 0, 0, -1.0)
  ]), dark, false, false);
  const nose = addMesh(g, new T.ConeGeometry(0.06, 0.3, 8), new T.MeshStandardMaterial({ color: 0xe8752a, roughness: 0.6 }), false, false);
  nose.rotation.x = Math.PI / 2; nose.position.set(0, 2.0, 0.4);
  const scarf = addMesh(g, new T.TorusGeometry(0.32, 0.09, 8, 20), new T.MeshStandardMaterial({ color: 0xb5201c, roughness: 0.8 }), false, false);
  scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.76;
  WORLD.colliders.push({ x: 10.5, z: 36, r: 0.9 });
}

function buildSnow() {
  function layer(N, box, sizeMul, speedMul) {
    const pos = new Float32Array(N * 3), seed = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = rnd() * box.x; pos[i * 3 + 1] = rnd() * box.y; pos[i * 3 + 2] = rnd() * box.z;
      seed[i * 4] = rnd(); seed[i * 4 + 1] = rnd(); seed[i * 4 + 2] = rnd(); seed[i * 4 + 3] = rnd();
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new T.BufferAttribute(seed, 4));
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        uTime: { value: 0 }, uCam: { value: new T.Vector3() }, uBox: { value: box.clone() },
        uWind: { value: new T.Vector2(0.85, 0.3) }, uScale: { value: 600 }, uSize: { value: sizeMul }, uSpeed: { value: speedMul }
      },
      vertexShader: `attribute vec4 aSeed; uniform float uTime; uniform vec3 uCam; uniform vec3 uBox; uniform vec2 uWind; uniform float uScale; uniform float uSize; uniform float uSpeed;
        varying float vA;
        void main(){
          vec3 p=position;
          float fall=(1.0+aSeed.x*1.5)*uSpeed;
          p.y-=uTime*fall;
          p.x+=uTime*uWind.x+sin(uTime*0.7+aSeed.y*6.283)*1.1;
          p.z+=uTime*uWind.y+cos(uTime*0.55+aSeed.z*6.283)*1.1;
          vec3 rel=mod(p-uCam+uBox*0.5,uBox)-uBox*0.5;
          vec3 wp=uCam+rel;
          wp.y=mod(p.y,uBox.y);
          vec4 mv=viewMatrix*vec4(wp,1.0);
          float d=-mv.z;
          gl_PointSize=uSize*(0.045+aSeed.w*0.085)*uScale/max(d,0.1);
          vA=smoothstep(uBox.x*0.5,uBox.x*0.22,d)*(0.4+0.6*aSeed.x);
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader: `varying float vA;
        void main(){ float d=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.06,d)*vA; if(a<0.01) discard; gl_FragColor=vec4(vec3(0.93,0.96,1.0),a); }`
    });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
    return mat;
  }
  WORLD.snowMats = [layer(17000, new T.Vector3(96, 46, 96), 1.0, 1.0), layer(1100, new T.Vector3(26, 15, 26), 1.5, 0.8)];
}
