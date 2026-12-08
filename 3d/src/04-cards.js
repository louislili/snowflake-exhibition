// ============================================================
// 04 · 收藏卡：卡面 Canvas 纹理 + 3D 卡 + 全息扫光
// ============================================================
const FONT_CJK = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
const FONT_SERIF = 'InstrumentSerif,"Songti SC",serif';
const FONT_MONO = 'JetBrainsMono,ui-monospace,monospace';
const CW = 720, CH = 1008;

function wrapText(g, text, x, y, maxW, lh) {
  let line = '';
  for (const ch of text) {
    const test = line + ch;
    if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y); y += lh; line = ch; }
    else line = test;
  }
  if (line) { g.fillText(line, x, y); y += lh; }
  return y;
}

function drawCardFront(spec, prims) {
  const c = makeCanvas(CW, CH), g = c.getContext('2d');
  const tint = spec.tint;
  roundRect(g, 0, 0, CW, CH, 38);
  const bg = g.createLinearGradient(0, 0, 0, CH);
  bg.addColorStop(0, '#121c30'); bg.addColorStop(1, '#070b15');
  g.fillStyle = bg; g.fill();
  g.save(); roundRect(g, 7, 7, CW - 14, CH - 14, 32); g.strokeStyle = 'rgba(220,171,60,0.55)'; g.lineWidth = 2; g.stroke(); g.restore();
  g.save(); roundRect(g, 16, 16, CW - 32, CH - 32, 26); g.strokeStyle = tint; g.globalAlpha = 0.3; g.lineWidth = 1.5; g.stroke(); g.restore();
  g.fillStyle = tint; g.globalAlpha = 0.9; g.fillRect(64, 16, CW - 128, 3); g.globalAlpha = 1;

  // 抬头
  g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  g.font = `600 22px ${FONT_MONO}`; g.fillStyle = '#8EA3C0'; g.fillText('SPECIMEN No.' + spec.no, 46, 74);
  g.font = `600 22px ${FONT_CJK}`;
  const tw = g.measureText(spec.rarity).width, pw = tw + 36, px = CW - 46 - pw, py = 46;
  g.strokeStyle = tint; g.lineWidth = 1.6; roundRect(g, px, py, pw, 38, 19); g.stroke();
  g.fillStyle = tint; g.fillText(spec.rarity, px + 18, py + 27);

  // 标本窗
  const wx = 46, wy = 96, ww = CW - 92, wh = 380;
  g.save(); roundRect(g, wx, wy, ww, wh, 16);
  g.fillStyle = '#050911'; g.fill();
  const wg = g.createRadialGradient(wx + ww / 2, wy + wh * 0.46, 10, wx + ww / 2, wy + wh * 0.46, ww * 0.62);
  wg.addColorStop(0, 'rgba(140,195,255,0.22)'); wg.addColorStop(1, 'rgba(5,9,17,0)');
  g.fillStyle = wg; g.fill();
  g.strokeStyle = '#1D2A40'; g.lineWidth = 1.5; g.stroke(); g.restore();
  g.strokeStyle = 'rgba(142,163,192,0.6)'; g.lineWidth = 1.5;
  const cl = 22, m = 18;
  [[wx + m, wy + m, 1, 1], [wx + ww - m, wy + m, -1, 1], [wx + m, wy + wh - m, 1, -1], [wx + ww - m, wy + wh - m, -1, -1]].forEach(([x, y, sx, sy]) => {
    g.beginPath(); g.moveTo(x + sx * cl, y); g.lineTo(x, y); g.lineTo(x, y + sy * cl); g.stroke();
  });
  drawCrystal2D(g, prims, wx + ww / 2, wy + wh / 2, 158, tint);
  g.strokeStyle = '#8EA3C0'; g.fillStyle = '#8EA3C0'; g.lineWidth = 1.5; g.font = `400 18px ${FONT_MONO}`;
  const sx = wx + 34, sy = wy + wh - 28;
  g.beginPath(); g.moveTo(sx, sy - 6); g.lineTo(sx, sy); g.lineTo(sx + 52, sy); g.lineTo(sx + 52, sy - 6); g.stroke();
  g.fillText('1 mm', sx + 62, sy + 6);

  // 名称
  let y = wy + wh + 66;
  g.font = `600 62px ${FONT_CJK}`; g.fillStyle = '#EDF4FF';
  if ('letterSpacing' in g) g.letterSpacing = '4px';
  g.fillText(spec.name, 46, y);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  y += 40;
  g.font = `italic 400 32px ${FONT_SERIF}`; g.fillStyle = '#8EA3C0'; g.fillText(spec.latin, 46, y);

  // 性格
  y += 30;
  g.font = `600 18px ${FONT_MONO}`; g.fillStyle = tint; g.fillText('性格', 62, y);
  y += 38;
  g.font = `400 27px ${FONT_CJK}`; g.fillStyle = '#EDF4FF';
  const yEnd = wrapText(g, spec.personality, 62, y, CW - 124, 42);
  g.fillStyle = tint; g.fillRect(46, y - 28, 3, yEnd - y + 6);

  // 形态参数
  y = yEnd + 26;
  g.strokeStyle = '#1D2A40'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(46, y); g.lineTo(CW - 46, y); g.stroke();
  y += 30;
  [['形态', spec.form], ['气温', spec.temp], ['粒径', spec.size]].forEach(([k, v], i) => {
    const x = 46 + i * ((CW - 92) / 3);
    g.font = `400 19px ${FONT_CJK}`; g.fillStyle = '#8EA3C0'; g.fillText(k, x, y);
    g.font = `500 28px ${FONT_CJK}`; g.fillStyle = '#EDF4FF'; g.fillText(v, x, y + 36);
  });
  y += 84;

  // 稀有度
  g.font = `400 32px ${FONT_CJK}`; g.fillStyle = tint;
  g.fillText('★'.repeat(spec.stars) + '☆'.repeat(5 - spec.stars), 46, y);
  const sw = g.measureText('★★★★★').width;
  g.font = `600 27px ${FONT_CJK}`; g.fillText(spec.rarity, 46 + sw + 18, y);
  y += 38;
  g.font = `400 21px ${FONT_CJK}`; g.fillStyle = '#8EA3C0';
  wrapText(g, spec.note, 46, y, CW - 92, 32);

  // 页脚
  g.font = `400 16px ${FONT_MONO}`; g.fillStyle = '#6E829E';
  g.fillText('自然博物馆 · 雪花标本馆 藏', 46, CH - 40);
  g.textAlign = 'right'; g.fillText('北京 2026.12.06', CW - 46, CH - 40);
  return c;
}

function drawCardBack(spec) {
  const c = makeCanvas(CW, CH), g = c.getContext('2d');
  roundRect(g, 0, 0, CW, CH, 38);
  const bg = g.createLinearGradient(0, 0, CW, CH);
  bg.addColorStop(0, '#0e1628'); bg.addColorStop(1, '#060a13');
  g.fillStyle = bg; g.fill();
  g.save(); roundRect(g, 10, 10, CW - 20, CH - 20, 30); g.strokeStyle = 'rgba(220,171,60,0.75)'; g.lineWidth = 2.5; g.stroke(); g.restore();
  g.save(); roundRect(g, 22, 22, CW - 44, CH - 44, 22); g.strokeStyle = 'rgba(220,171,60,0.3)'; g.lineWidth = 1.2; g.stroke(); g.restore();
  drawCrystal2D(g, crystalPrims('dendrite'), CW / 2, 392, 196, 'rgba(226,184,84,0.95)');
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `600 19px ${FONT_MONO}`; g.fillStyle = '#8EA3C0'; g.fillText('SPECIMEN No.' + spec.no, CW / 2, 96);
  g.font = `600 50px ${FONT_CJK}`; g.fillStyle = '#EDF4FF'; g.fillText('自然博物馆', CW / 2, 706);
  g.font = `500 32px ${FONT_CJK}`; g.fillStyle = '#E2B854'; g.fillText('雪 花 标 本 馆', CW / 2, 762);
  g.font = `400 18px ${FONT_MONO}`; g.fillStyle = '#8EA3C0'; g.fillText('SNOWFLAKE SPECIMEN COLLECTION', CW / 2, 826);
  g.fillText('北京 · 2026.12.06', CW / 2, 884);
  return c;
}

function cardImage(spec, prims, scale) {
  const src = spec._front || (spec._front = drawCardFront(spec, prims));
  const c = makeCanvas(Math.round(CW * scale), Math.round(CH * scale)), g = c.getContext('2d');
  g.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}
function crystalIcon(spec, prims, size) {
  const c = makeCanvas(size, size), g = c.getContext('2d');
  drawCrystal2D(g, prims, size / 2, size / 2, size * 0.4, spec.tint);
  return c.toDataURL('image/png');
}

function sheenMaterial(tint) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uTilt: { value: new T.Vector2() }, uTint: { value: new T.Color(tint) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec2 vUv; uniform float uTime; uniform vec2 uTilt; uniform vec3 uTint;
      float rr(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.0))+min(max(q.x,q.y),0.0)-r; }
      void main(){
        vec2 p=vUv-0.5;
        float m=1.0-smoothstep(-0.012,0.0, rr(p, vec2(0.5,0.5), 0.05));
        float diag=vUv.x*1.1+vUv.y*0.7;
        float sweep=smoothstep(0.82,1.0, sin(diag*5.0-uTime*1.3+uTilt.x*6.0)*0.5+0.5);
        float band=0.5+0.5*sin(diag*18.0+uTilt.y*10.0+uTime*0.6);
        vec3 rainbow=0.5+0.5*cos(6.2831*(diag*0.9+uTilt.x*1.5+uTime*0.07+vec3(0.0,0.33,0.67)));
        vec3 col=mix(uTint,rainbow,0.72)*(0.03+0.07*band*band+0.34*sweep);
        gl_FragColor=vec4(col*m,1.0);
      }`
  });
}

function makeCard(spec, prims) {
  const group = new T.Group(), inner = new T.Group();
  group.add(inner);
  const body = new T.Mesh(new T.BoxGeometry(0.94, 1.34, 0.028),
    new T.MeshStandardMaterial({ color: 0xc9a44a, roughness: 0.35, metalness: 0.9, envMap: ENVMAP, envMapIntensity: 1.3 }));
  // 卡面纹理懒创建：30 张卡共用一张背面，正面首次展示时才画
  const fm = new T.MeshBasicMaterial({ alphaTest: 0.5, toneMapped: false });
  const f = new T.Mesh(new T.PlaneGeometry(1, 1.4), fm); f.position.z = 0.016;
  const b = new T.Mesh(new T.PlaneGeometry(1, 1.4), backMaterial()); b.position.z = -0.016; b.rotation.y = Math.PI;
  const s1 = new T.Mesh(new T.PlaneGeometry(1, 1.4), sheenMaterial(spec.tint)); s1.position.z = 0.018;
  const s2 = new T.Mesh(new T.PlaneGeometry(1, 1.4), sheenMaterial(spec.tint)); s2.position.z = -0.018; s2.rotation.y = Math.PI;
  inner.add(body, f, b, s1, s2);
  group.visible = false;
  scene.add(group);
  const card = {
    group, inner, spec, prims, sheens: [s1.material, s2.material], ready: false,
    ensure() {
      if (this.ready) return;
      const src = spec._front || (spec._front = drawCardFront(spec, prims));
      const c = makeCanvas(Math.round(CW * 0.75), Math.round(CH * 0.75)), g = c.getContext('2d');
      g.drawImage(src, 0, 0, c.width, c.height);
      fm.map = canvasTex(c); fm.needsUpdate = true; this.ready = true;
    }
  };
  return card;
}
let BACK_MAT = null;
function backMaterial() {
  if (!BACK_MAT) BACK_MAT = new T.MeshBasicMaterial({ map: canvasTex(drawCardBack(SPECS[0])), alphaTest: 0.5, toneMapped: false });
  return BACK_MAT;
}
