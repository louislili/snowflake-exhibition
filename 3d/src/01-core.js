// ============================================================
// 01 · 数据 / 工具 / 渲染器
// ============================================================
const T = THREE;

const RARITY = {
  1: { label: '常见', tint: '#9FB6D1' },
  2: { label: '少见', tint: '#7FD4FF' },
  3: { label: '稀有', tint: '#B9A2FF' },
  4: { label: '罕见', tint: '#FF9EC4' },
  5: { label: '传世', tint: '#FFD27A' }
};

// kind + p 决定晶体几何；stars 决定稀有度与色条
const SPECS = [
  { no: '01', name: '蕨羽六出', latin: 'Dendrites stellaris', stars: 2,
    personality: '铺张型选手。一旦长开就要长到最远，是朋友圈里最热闹的那个。',
    form: '蕨状星枝', temp: '-15℃', size: '3.2 mm',
    note: '-15℃ 前后才肯长满，水汽少一点就秃。', kind: 'dendrite', p: { len: 0.94, n: 4, bl: 0.42, sub: 2 } },
  { no: '02', name: '六棱镜板', latin: 'Lamina hexagona', stars: 1,
    personality: '克制、话少、对称控，喜欢把一切安排得刚刚好。',
    form: '六角板晶', temp: '-10℃', size: '1.4 mm',
    note: '最守规矩的一类，六个角永远一样长。', kind: 'plate', p: { rings: [0.95, 0.74, 0.52, 0.3, 0.14], ridges: 1, vhex: 0.085, ehex: 0.06 } },
  { no: '03', name: '针芒', latin: 'Acus crystallina', stars: 3,
    personality: '急性子，直来直去，说话从不绕弯。',
    form: '针晶', temp: '-5℃', size: '2.6 mm',
    note: '只在 -5℃ 上下窄窄一段里出现。', kind: 'needle', p: { n: 6, len: 0.95, side: 0.24, extra: 1 } },
  { no: '04', name: '扇冠板', latin: 'Lamina sectorialis', stars: 2,
    personality: '慢热、温和，习惯先把摊子铺开，再一寸一寸收边。',
    form: '扇形板晶', temp: '-12℃', size: '2.1 mm',
    note: '板晶里最会铺开的一种，边角要慢慢收。', kind: 'sector', p: { span: 50, r1: 0.95, ridge: 1, ball: 0.045 } },
  { no: '05', name: '冠柱', latin: 'Columna operculata', stars: 4,
    personality: '两面派：两头都端着冰板，心里只藏一根柱子。',
    form: '冠柱晶', temp: '-18℃', size: '1.8 mm',
    note: '上下各顶一片冰板，中间藏一根冰柱，两种晶型长在一起。', kind: 'cappedColumn', p: { len: 1.05, r: 0.17, plateR: 0.52, mid: 0.2 } },
  { no: '06', name: '霰粒', latin: 'Graupel', stars: 5,
    personality: '随性、不守规矩，六个角一个都不长，落地就化。',
    form: '霰（雪丸）', temp: '-8℃', size: '2.4 mm',
    note: '不是单晶，是雪晶撞上云滴冻成的雪丸，落地就散。', kind: 'graupel', p: { lumps: 46, spread: 0.5, sat: 26, seed: 77 } },
  { no: '07', name: '素枝星', latin: 'Stella simplex', stars: 1,
    personality: '话不多，六个枝一条线走到底，像个守时的通勤族。',
    form: '简单星枝', temp: '-13℃', size: '1.9 mm',
    note: '最朴素的星枝，没有侧枝，只有一根主干。', kind: 'star', p: { len: 0.9, w: 0.06, tip: 0.07 } },
  { no: '08', name: '羽枝星', latin: 'Stella plumosa', stars: 2,
    personality: '爱打扮，枝上还要再长一层小羽毛。',
    form: '羽状星枝', temp: '-14℃', size: '2.4 mm',
    note: '侧枝只长一级，像羽毛一样轻。', kind: 'dendrite', p: { len: 0.92, n: 3, bl: 0.36, sub: 1, tip: 0.06 } },
  { no: '09', name: '密蕨', latin: 'Filix densa', stars: 3,
    personality: '卷王。六级侧枝全开，把整片天空都占满。',
    form: '密枝星晶', temp: '-15℃', size: '3.6 mm',
    note: '侧枝多达六级，只有水汽最足时才长得出来。', kind: 'dendrite', p: { len: 0.96, n: 6, bl: 0.46, sub: 2, w: 0.06 } },
  { no: '10', name: '层台板', latin: 'Lamina gradata', stars: 1,
    personality: '一层一层往上盖，像个强迫症的蛋糕师。',
    form: '多层六角板', temp: '-9℃', size: '1.6 mm',
    note: '同心六层台阶，每一层都比外面高一点。', kind: 'plate', p: { rings: [0.95, 0.8, 0.65, 0.5, 0.35, 0.2], ridges: 0, core: 0.1 } },
  { no: '11', name: '角棱板', latin: 'Lamina angulata', stars: 2,
    personality: '棱角分明，说话带刺，但心很软。',
    form: '角棱板晶', temp: '-11℃', size: '1.8 mm',
    note: '六个角上各顶一个小棱，边缘锐利。', kind: 'plate', p: { rings: [0.9, 0.62, 0.34], ridges: 1, vhex: 0.13 } },
  { no: '12', name: '窄扇板', latin: 'Lamina angusta', stars: 2,
    personality: '窄门窄户，只留一条缝，但很有分寸。',
    form: '窄扇板晶', temp: '-12℃', size: '1.7 mm',
    note: '扇叶只有 26 度，窄得像一扇门缝。', kind: 'sector', p: { span: 26, r1: 0.95, ridge: 1, core: 0.2 } },
  { no: '13', name: '阔扇板', latin: 'Lamina lata', stars: 3,
    personality: '大方，摊开就是整片天。',
    form: '阔扇板晶', temp: '-12℃', size: '2.5 mm',
    note: '扇叶宽到 58 度，六个扇叶几乎连成一片。', kind: 'sector', p: { span: 58, r1: 0.95, ridge: 1, ball: 0.05, layers: 1 } },
  { no: '14', name: '星板', latin: 'Stella laminata', stars: 1,
    personality: '板上有星，星上有板，两头都要占。',
    form: '星板晶', temp: '-10℃', size: '2.0 mm',
    note: '一片冰板上伸出六根短枝，板与枝同体。', kind: 'stellarPlate', p: { plateR: 0.6, armLen: 0.34, armW: 0.13, branch: 0.14 } },
  { no: '15', name: '双层板', latin: 'Lamina duplex', stars: 3,
    personality: '双面人：看着是一片，其实是两片。',
    form: '双层板晶', temp: '-16℃', size: '1.5 mm',
    note: '两片冰板隔着一层空气长在一起。', kind: 'doublePlate', p: { r: 0.72, gap: 0.3 } },
  { no: '16', name: '三瓣板', latin: 'Lamina tripartita', stars: 4,
    personality: '只长三瓣，任性，但确实好看。',
    form: '三瓣板晶', temp: '-17℃', size: '2.2 mm',
    note: '六瓣只长三瓣，每瓣各占 104 度。', kind: 'splitPlate', p: { sectors: 3, span: 104, r1: 0.95 } },
  { no: '17', name: '空心柱', latin: 'Columna cava', stars: 2,
    personality: '外表高冷，其实心里是空的。',
    form: '空心柱晶', temp: '-6℃', size: '1.2 mm',
    note: '柱心是空的，两端能看到内壁。', kind: 'hollowColumn', p: { r: 0.2, len: 1.0 } },
  { no: '18', name: '冰柱', latin: 'Columna glaciei', stars: 1,
    personality: '一根筋，从头到脚一个样。',
    form: '六棱柱晶', temp: '-7℃', size: '1.6 mm',
    note: '最朴素的柱晶，两端只有小小的底板。', kind: 'column', p: { r: 0.17, len: 1.05, base: 0.34 } },
  { no: '19', name: '子弹晶', latin: 'Sagitta', stars: 3,
    personality: '冲得快，一头尖一头圆，落地就钻。',
    form: '子弹状晶', temp: '-4℃', size: '1.3 mm',
    note: '一头尖一头圆，像一颗小子弹。', kind: 'arrow', p: { r: 0.16, len: 1.0 } },
  { no: '20', name: '针簇', latin: 'Acus fasciculata', stars: 2,
    personality: '一群人挤在一起，谁也不让谁。',
    form: '针晶簇', temp: '-5℃', size: '2.2 mm',
    note: '多根冰针从一个中心向四面八方伸出。', kind: 'needleCluster', p: { count: 9, len: 0.9 } },
  { no: '21', name: '十二角星', latin: 'Stella duodena', stars: 4,
    personality: '多长了六个角，规则对它没用。',
    form: '十二角星晶', temp: '-15℃', size: '3.0 mm',
    note: '六角长成两套，十二个角，是雪晶里的异类。', kind: 'twelve', p: { len: 0.9 } },
  { no: '22', name: '放射枝', latin: 'Radii irregulares', stars: 3,
    personality: '不按套路出牌，五个枝长短不一。',
    form: '放射枝晶', temp: '-13℃', size: '2.3 mm',
    note: '五个枝长短不同，角度也不完全对称。', kind: 'radiating', p: { count: 5, len: 0.86 } },
  { no: '23', name: '霜花', latin: 'Flos pruinae', stars: 4,
    personality: '像个自由派诗人，长得毫无章法。',
    form: '霜花晶', temp: '-19℃', size: '2.8 mm',
    note: '枝条向三维空间伸展，像一朵开在玻璃上的霜花。', kind: 'frost', p: {} },
  { no: '24', name: '冻枝', latin: 'Ramus glacialis', stars: 3,
    personality: '一路走一路挂东西，走到哪算哪。',
    form: '凇附枝晶', temp: '-8℃', size: '2.6 mm',
    note: '枝上挂满冻住的云滴，一串一串。', kind: 'rime', p: { len: 0.92 } },
  { no: '25', name: '偏心枝', latin: 'Stella obliqua', stars: 2,
    personality: '偏心，长得一边长一边短。',
    form: '偏心星枝', temp: '-14℃', size: '2.1 mm',
    note: '六个枝长短不一，最长的比最短的长一倍。', kind: 'irregular', p: { lens: [0.95, 0.58, 0.84, 0.44, 0.9, 0.7] } },
  { no: '26', name: '冰丸', latin: 'Globus glaciei', stars: 1,
    personality: '圆滑，没有棱角，谁也不得罪。',
    form: '冰丸', temp: '-2℃', size: '0.9 mm',
    note: '冻住的雨滴，圆得没有一点棱角。', kind: 'pellet', p: { r: 0.46 } },
  { no: '27', name: '雪丸', latin: 'Niveus globulus', stars: 2,
    personality: '比霰粒更紧实，摔在地上不散。',
    form: '雪丸', temp: '-8℃', size: '2.0 mm',
    note: '霰粒里最结实的一种，表面更光滑。', kind: 'graupel', p: { lumps: 60, spread: 0.42, sat: 14, seed: 19 } },
  { no: '28', name: '单板柱', latin: 'Columna laminata', stars: 3,
    personality: '头顶一片板，脚下只踩一个小底。',
    form: '单板柱晶', temp: '-11℃', size: '1.7 mm',
    note: '冰柱一端顶着大冰板，另一端只有小底座。', kind: 'prismPlate', p: { len: 1.0, r: 0.15, plateR: 0.5 } },
  { no: '29', name: '长针晶', latin: 'Acus longa', stars: 1,
    personality: '瘦长，存在感极低，但很长。',
    form: '长针晶', temp: '-5℃', size: '3.0 mm',
    note: '几根细针交叉着长，是最长的一类雪晶。', kind: 'longNeedle', p: {} },
  { no: '30', name: '双晶星', latin: 'Stella gemina', stars: 5,
    personality: '两颗晶长在一起，共用一个中心。',
    form: '双晶星', temp: '-16℃', size: '3.4 mm',
    note: '十二角星上再长六片冰板，两套晶型叠在一起。', kind: 'twelve', p: { len: 0.94, core: 0.3, plates: 1 } }
];
for (const s of SPECS) { s.rarity = RARITY[s.stars].label; s.tint = RARITY[s.stars].tint; }

const HALL = new T.Vector3(0, 0, -46);
const EYE = 1.7;

// ---------- 数学工具 ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const damp = (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt));
const TAU = Math.PI * 2;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261206);
const rr = (a, b) => a + (b - a) * rnd();

function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) { return vnoise(x, y) * 0.6 + vnoise(x * 2.1, y * 2.1) * 0.28 + vnoise(x * 4.3, y * 4.3) * 0.12; }

// 雪地高度：御路与展柜一带保持平整，外侧起伏
function groundH(x, z) {
  const flatPath = smooth(11, 20, Math.abs(x));
  const dHall = Math.hypot(x - HALL.x, z - HALL.z);
  const flatHall = smooth(28, 40, dHall);
  const m = flatPath * flatHall;
  return (fbm(x * 0.055 + 3.1, z * 0.055 + 7.7) - 0.42) * 2.4 * m;
}

// ---------- 渲染器 / 场景 / 相机 ----------
const canvas = document.getElementById('gl');
const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new T.Scene();
scene.fog = new T.FogExp2(0x18233c, 0.0078);
scene.background = new T.Color(0x0a1326);

const camera = new T.PerspectiveCamera(55, 1, 0.1, 1200);
camera.rotation.order = 'YXZ';

// ---------- Canvas / 纹理工具 ----------
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTex(c) {
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
function glowTexture() {
  const c = makeCanvas(128, 128), g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.22, 'rgba(255,255,255,0.55)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.14)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return canvasTex(c);
}
function glowSprite(color, scale, opacity) {
  const m = new T.SpriteMaterial({ map: GLOW, color, transparent: true, opacity: opacity === undefined ? 0.6 : opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  const s = new T.Sprite(m); s.scale.set(scale, scale, 1); return s;
}
let GLOW;

// ---------- 几何合并 ----------
function mergeGeoms(parts) {
  let total = 0; const gs = [];
  for (const p of parts) {
    let g = p.geo;
    if (g.index) g = g.toNonIndexed();
    g.applyMatrix4(p.matrix);
    gs.push(g); total += g.attributes.position.count;
  }
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
  let o = 0;
  for (const g of gs) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += n;
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.BufferAttribute(nor, 3));
  out.setAttribute('uv', new T.BufferAttribute(uv, 2));
  return out;
}
const _e = new T.Euler(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3();
function part(geo, x, y, z, rx, ry, rz, sx, sy, sz) {
  _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e);
  _p.set(x || 0, y || 0, z || 0);
  _s.set(sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz);
  return { geo, matrix: new T.Matrix4().compose(_p, _q, _s) };
}
function addMesh(parent, geo, mat, cast, receive) {
  const m = new T.Mesh(geo, mat);
  m.castShadow = !!cast; m.receiveShadow = !!receive;
  parent.add(m); return m;
}
