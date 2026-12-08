// ============================================================
// 03 · 六种雪晶：几何基元 / 3D 网格 / 2D 绘制
// ============================================================
let ENVMAP;
const D2R = Math.PI / 180;

// spec 可以是 {kind, p}，也可以直接是 kind 字符串（用默认参数）
function crystalPrims(spec) {
  const kind = typeof spec === 'string' ? spec : spec.kind;
  const p = (typeof spec === 'string' ? null : spec.p) || {};
  const P = [];
  const seg = (ax, ay, bx, by, w, h, z) => P.push({ t: 'seg', a: [ax, ay, z || 0], b: [bx, by, z || 0], w, h: h === undefined ? w : h });
  const seg3 = (a, b, w, h) => P.push({ t: 'seg3', a, b, w, h: h === undefined ? w : h });
  const hex = (x, y, r, h, rot, z) => P.push({ t: 'hex', c: [x, y, z || 0], r, h, rot: rot === undefined ? Math.PI / 6 : rot });
  const fan = (r1, a0, a1, h) => P.push({ t: 'fan', c: [0, 0, 0], r1, a0: a0 * D2R, a1: a1 * D2R, h });
  const ball = (x, y, z, r, d) => P.push({ t: 'ball', c: [x, y, z || 0], r, d: d || 1 });
  const col = (x, y, z, r, len, r2, open) => P.push({ t: 'col', c: [x, y, z || 0], r, len, r2: r2 === undefined ? r : r2, open: !!open });
  const hexY = (x, y, z, r, h) => P.push({ t: 'hexY', c: [x, y, z || 0], r, h });
  const pol = (ang, d) => [Math.cos(ang * D2R) * d, Math.sin(ang * D2R) * d];
  const sph = (r2, rad) => { const u = r2() * TAU, v = Math.acos(2 * r2() - 1); return [Math.sin(v) * Math.cos(u) * rad, Math.cos(v) * rad, Math.sin(v) * Math.sin(u) * rad]; };

  if (kind === 'dendrite') {
    // 蕨状星枝：主枝 + n 级侧枝 + sub 级次级侧枝
    const L = p.len || 0.94, n = p.n || 4, bl = p.bl || 0.42, sub = p.sub === undefined ? 2 : p.sub, w = p.w || 0.075, tip = p.tip || 0.075;
    for (let k = 0; k < 6; k++) {
      const a = k * 60;
      const [x1, y1] = pol(a, L * 0.38), [x2, y2] = pol(a, L * 0.74), [x3, y3] = pol(a, L);
      seg(0, 0, x1, y1, w, w * 0.8); seg(x1, y1, x2, y2, w * 0.78, w * 0.66); seg(x2, y2, x3, y3, w * 0.56, w * 0.52);
      const [tx, ty] = pol(a, L + 0.035); hex(tx, ty, tip, 0.05, a * D2R);
      for (let i = 0; i < n; i++) {
        const f = n > 1 ? i / (n - 1) : 0.5;
        const d = L * (0.28 + 0.47 * f), len = bl * (1 - 0.6 * f);
        const [bx, by] = pol(a, d);
        for (const s of [60, -60]) {
          const [ex, ey] = pol(a + s, len);
          seg(bx, by, bx + ex, by + ey, w * 0.55 * (1 - d * 0.35), 0.035);
          for (let j = 0; j < sub; j++) {
            const q = 0.45 + 0.35 * j, sl = len * (0.34 - 0.07 * j);
            const mx = bx + ex * q, my = by + ey * q;
            const [s1x, s1y] = pol(a, sl), [s2x, s2y] = pol(a + s * 2, sl * 0.8);
            seg(mx, my, mx + s1x, my + s1y, w * 0.32, 0.03);
            seg(mx, my, mx + s2x, my + s2y, w * 0.32, 0.03);
          }
        }
      }
    }
    hex(0, 0, 0.16, 0.08);
  } else if (kind === 'star') {
    // 素枝星：只有主枝，枝上带一对小芽
    const L = p.len || 0.9, w = p.w || 0.06, tip = p.tip || 0.07;
    for (let k = 0; k < 6; k++) {
      const a = k * 60;
      const [x1, y1] = pol(a, L * 0.4), [x2, y2] = pol(a, L * 0.75), [x3, y3] = pol(a, L);
      seg(0, 0, x1, y1, w * 1.3, w * 1.1); seg(x1, y1, x2, y2, w, w * 0.9); seg(x2, y2, x3, y3, w * 0.72, w * 0.7);
      const [tx, ty] = pol(a, L + 0.02); hex(tx, ty, tip, 0.06, a * D2R);
      const [mx, my] = pol(a, L * 0.55);
      for (const s of [60, -60]) { const [ex, ey] = pol(a + s, L * 0.16); seg(mx, my, mx + ex, my + ey, w * 0.55, w * 0.5); }
    }
    hex(0, 0, 0.2, 0.12);
  } else if (kind === 'plate') {
    // 六角板晶：阶梯同心六棱板（可选棱脊）
    const rings = p.rings || [0.95, 0.74, 0.52, 0.3, 0.14];
    rings.forEach((r, i) => hex(0, 0, r, 0.05 + 0.04 * i));
    if (p.core) hex(0, 0, p.core, 0.05 + 0.04 * rings.length + 0.03);
    if (p.ridges) {
      const vh = p.vhex || 0.085, eh = p.ehex || 0, R = rings[0];
      for (let k = 0; k < 6; k++) {
        const a = k * 60;
        const [vx, vy] = pol(a, R);
        seg(0, 0, vx, vy, 0.028, 0.12);
        hex(vx, vy, vh, 0.09, a * D2R);
        if (eh) { const [mx, my] = pol(a + 30, R * 0.84); hex(mx, my, eh, 0.08, (a + 30) * D2R); }
      }
    }
  } else if (kind === 'sector') {
    // 扇形板晶：六片扇叶
    const span = p.span || 50, r1 = p.r1 || 0.95, ballR = p.ball === undefined ? 0.045 : p.ball, core = p.core || 0.24, layers = p.layers || 0;
    for (let k = 0; k < 6; k++) {
      const a = k * 60;
      fan(r1, a - span / 2, a + span / 2, 0.07);
      if (layers) fan(r1 * 0.6, a - span * 0.43, a + span * 0.43, 0.12);
      if (p.ridge) { const [vx, vy] = pol(a, r1); seg(0, 0, vx, vy, 0.03, 0.12); }
      if (ballR) for (const s of [-span / 2, span / 2]) { const [bx, by] = pol(a + s, r1); ball(bx, by, 0, ballR); }
    }
    hex(0, 0, core, 0.14);
  } else if (kind === 'splitPlate') {
    // 三瓣板：只长三瓣的大扇叶
    const n = p.sectors || 3, span = p.span || 104, r1 = p.r1 || 0.95;
    for (let k = 0; k < n; k++) {
      const a = k * 360 / n + 90;
      fan(r1, a - span / 2, a + span / 2, 0.06);
      fan(r1 * 0.62, a - span * 0.4, a + span * 0.4, 0.1);
      const [vx, vy] = pol(a, r1); seg(0, 0, vx, vy, 0.03, 0.13);
      for (const s of [-span / 2, span / 2]) { const [bx, by] = pol(a + s, r1); ball(bx, by, 0, 0.05); }
    }
    hex(0, 0, 0.2, 0.16);
  } else if (kind === 'stellarPlate') {
    // 星板：冰板上伸出六根短枝
    const pr = p.plateR || 0.6, al = p.armLen || 0.34, aw = p.armW || 0.13, br = p.branch || 0.14;
    hex(0, 0, pr, 0.06); hex(0, 0, pr * 0.62, 0.1); hex(0, 0, pr * 0.3, 0.14);
    for (let k = 0; k < 6; k++) {
      const a = k * 60;
      const [x0, y0] = pol(a, pr * 0.86), [x1, y1] = pol(a, pr + al);
      seg(x0, y0, x1, y1, aw, 0.07);
      const [tx, ty] = pol(a, pr + al + 0.03); hex(tx, ty, aw * 0.62, 0.08, a * D2R);
      const [bx, by] = pol(a, pr + al * 0.5);
      for (const s of [60, -60]) { const [ex, ey] = pol(a + s, br); seg(bx, by, bx + ex, by + ey, aw * 0.5, 0.05); }
    }
  } else if (kind === 'doublePlate') {
    // 双层板：两片冰板隔着一层空气
    const r = p.r || 0.72, gap = p.gap || 0.3;
    for (const s of [1, -1]) {
      const z = s * gap / 2;
      hex(0, 0, r, 0.05, undefined, z); hex(0, 0, r * 0.66, 0.07, undefined, z + s * 0.03); hex(0, 0, r * 0.32, 0.09, undefined, z + s * 0.06);
      for (let k = 0; k < 6; k++) { const a = k * 60; const [vx, vy] = pol(a, r); seg(0, 0, vx, vy, 0.024, 0.05, z + s * 0.04); }
    }
    for (let k = 0; k < 6; k++) {
      const a = k * 60 + 30, [x, y] = pol(a, r * 0.5);
      seg3([x, y, -gap / 2], [x, y, gap / 2], 0.03, 0.03);
    }
  } else if (kind === 'needle') {
    // 针晶：贯穿中心的细长冰针
    const n = p.n || 6, L = p.len || 0.95, side = p.side === undefined ? 0.24 : p.side, extra = p.extra === undefined ? 1 : p.extra;
    for (let k = 0; k < n; k++) {
      const a = k * 360 / n, z = k % 2 ? 0.03 : -0.03;
      const [x1, y1] = pol(a, L), [x2, y2] = pol(a, -L);
      seg(x2, y2, x1, y1, 0.05, 0.05, z);
      ball(x1, y1, z, 0.042); ball(x2, y2, z, 0.042);
      if (side) {
        const [bx, by] = pol(a, L * 0.63);
        for (const s of [30, -30]) { const [ex, ey] = pol(a + s, side); seg(bx, by, bx + ex, by + ey, 0.03, 0.03, z); }
      }
    }
    for (let e = 0; e < extra; e++) {
      const [ex, ey] = pol(30 + e * 45, L * 0.94);
      seg(-ex, -ey, ex, ey, 0.045, 0.045, 0.06);
    }
    ball(0, 0, 0, 0.085);
  } else if (kind === 'needleCluster') {
    // 针簇：多根冰针向三维空间伸出
    const count = p.count || 9, L = p.len || 0.9, r2 = mulberry32(p.seed || 31);
    for (let i = 0; i < count; i++) {
      const [dx, dy, dz] = sph(r2, 1);
      const len = L * (0.6 + r2() * 0.4), ox = (r2() - 0.5) * 0.16, oy = (r2() - 0.5) * 0.16, oz = (r2() - 0.5) * 0.16;
      seg3([ox - dx * len, oy - dy * len, oz - dz * len], [ox + dx * len, oy + dy * len, oz + dz * len], 0.04, 0.04);
      ball(ox + dx * len, oy + dy * len, oz + dz * len, 0.035); ball(ox - dx * len, oy - dy * len, oz - dz * len, 0.035);
    }
    ball(0, 0, 0, 0.1);
  } else if (kind === 'longNeedle') {
    // 长针晶：几根细针交叉着长
    seg3([0, -0.98, 0], [0, 0.98, 0], 0.06, 0.06);
    ball(0, 0.98, 0, 0.05); ball(0, -0.98, 0, 0.05);
    seg3([-0.3, -0.82, 0.1], [0.34, 0.86, -0.1], 0.034, 0.034);
    seg3([0.28, -0.7, -0.12], [-0.3, 0.74, 0.12], 0.028, 0.028);
    seg3([-0.62, -0.2, 0.2], [0.62, 0.22, -0.2], 0.022, 0.022);
    hex(0, 0, 0.11, 0.07);
  } else if (kind === 'cappedColumn') {
    // 冠柱晶：六棱柱 + 两端冰板
    const len = p.len || 1.05, r = p.r || 0.17, pr = p.plateR || 0.52, mid = p.mid || 0;
    col(0, 0, 0, r, len);
    for (const s of [1, -1]) { hexY(0, s * len * 0.48, 0, pr, 0.07); hexY(0, s * len * 0.48, 0, pr * 0.65, 0.12); }
    if (mid) hexY(0, 0, 0, mid, 0.2);
  } else if (kind === 'column') {
    // 冰柱：朴素六棱柱 + 小底板
    const r = p.r || 0.17, len = p.len || 1.05, base = p.base || 0.34;
    col(0, 0, 0, r, len);
    for (const s of [1, -1]) { hexY(0, s * len * 0.5, 0, base, 0.05); hexY(0, s * (len * 0.5 + 0.05), 0, base * 0.55, 0.06); }
    for (let k = 0; k < 6; k++) {
      const a = k * 60 * D2R, cx = Math.cos(a) * r, cz = Math.sin(a) * r;
      seg3([cx, -len * 0.42, cz], [cx, len * 0.42, cz], 0.016, 0.016);
    }
  } else if (kind === 'hollowColumn') {
    // 空心柱：开口柱 + 内芯
    const r = p.r || 0.2, len = p.len || 1.0;
    col(0, 0, 0, r, len, r, true);
    col(0, 0, 0, r * 0.56, len * 0.72);
    for (const s of [1, -1]) hexY(0, s * len * 0.5, 0, r * 1.12, 0.04);
  } else if (kind === 'prismPlate') {
    // 单板柱：一端顶着大冰板
    const len = p.len || 1.0, r = p.r || 0.15, pr = p.plateR || 0.5;
    col(0, 0, 0, r, len);
    hexY(0, len * 0.46, 0, pr, 0.07); hexY(0, len * 0.46, 0, pr * 0.6, 0.12);
    hexY(0, -len * 0.48, 0, r * 1.5, 0.06);
  } else if (kind === 'arrow') {
    // 子弹晶：一头尖一头圆
    const r = p.r || 0.16, len = p.len || 1.0;
    col(0, 0, 0, r, len, 0.012);
    hexY(0, -len * 0.5, 0, r * 1.35, 0.06); hexY(0, -len * 0.28, 0, r * 1.15, 0.05);
  } else if (kind === 'twelve') {
    // 十二角星：六角长成两套
    const L = p.len || 0.9, core = p.core || 0.16, plates = p.plates || 0;
    for (let k = 0; k < 12; k++) {
      const a = k * 30, main = k % 2 === 0;
      const len = main ? L : L * 0.66, w = main ? 0.06 : 0.045;
      const [x1, y1] = pol(a, len * 0.45), [x2, y2] = pol(a, len);
      seg(0, 0, x1, y1, w, w * 0.9); seg(x1, y1, x2, y2, w * 0.7, w * 0.65);
      const [tx, ty] = pol(a, len + 0.03); hex(tx, ty, main ? 0.07 : 0.05, 0.05, a * D2R);
      const nb = main ? 3 : 2;
      for (let i = 0; i < nb; i++) {
        const d = len * (0.34 + 0.22 * i), bl = (main ? 0.26 : 0.15) * (1 - 0.3 * i);
        const [bx, by] = pol(a, d);
        for (const s of [60, -60]) { const [ex, ey] = pol(a + s, bl); seg(bx, by, bx + ex, by + ey, w * 0.5, 0.03); }
      }
      if (plates && main) { const [px, py] = pol(a, len * 0.6); hex(px, py, 0.15, 0.05, a * D2R); }
    }
    hex(0, 0, core, 0.1);
  } else if (kind === 'radiating') {
    // 放射枝：五个长短不一的枝
    const count = p.count || 5, L = p.len || 0.86, r2 = mulberry32(p.seed || 53);
    for (let k = 0; k < count; k++) {
      const a = k * 360 / count + (r2() - 0.5) * 26, len = L * (0.62 + r2() * 0.38), w = 0.05 + r2() * 0.02;
      const [x1, y1] = pol(a, len * 0.5), [x2, y2] = pol(a, len);
      seg(0, 0, x1, y1, w, w * 0.85); seg(x1, y1, x2, y2, w * 0.68, w * 0.6);
      for (let i = 0; i < 2; i++) {
        const d = len * (0.4 + 0.26 * i), bl = len * (0.26 - 0.08 * i);
        const [bx, by] = pol(a, d);
        for (const s of [60, -60]) { const [ex, ey] = pol(a + s, bl); seg(bx, by, bx + ex, by + ey, w * 0.45, 0.03); }
      }
    }
    hex(0, 0, 0.15, 0.09);
  } else if (kind === 'frost') {
    // 霜花：枝条向三维空间伸展
    const r2 = mulberry32(p.seed || 11);
    for (let k = 0; k < 6; k++) {
      const a = k * 60 + (r2() - 0.5) * 14, len = 0.7 + r2() * 0.26, z = (r2() - 0.5) * 0.3;
      const [x1, y1] = pol(a, len * 0.5), [x2, y2] = pol(a, len);
      seg3([0, 0, 0], [x1, y1, z * 0.5], 0.055, 0.05);
      seg3([x1, y1, z * 0.5], [x2, y2, z], 0.04, 0.038);
      for (let i = 0; i < 4; i++) {
        const d = len * (0.22 + 0.2 * i), bl = len * (0.36 - 0.07 * i) * (0.8 + r2() * 0.4), zz = z * (d / len);
        const [bx, by] = pol(a, d);
        for (const s of [58, -58]) {
          const ang = a + s + (r2() - 0.5) * 16;
          const [ex, ey] = pol(ang, bl);
          seg3([bx, by, zz], [bx + ex, by + ey, zz + (r2() - 0.5) * 0.2], 0.03, 0.028);
          const mx = bx + ex * 0.55, my = by + ey * 0.55;
          const [s1x, s1y] = pol(ang + 50, bl * 0.34);
          seg3([mx, my, zz], [mx + s1x, my + s1y, zz], 0.02, 0.02);
        }
      }
      ball(x2, y2, z, 0.05);
    }
    hex(0, 0, 0.2, 0.1);
  } else if (kind === 'rime') {
    // 冻枝：枝上挂满冻住的云滴
    const L = p.len || 0.92, r2 = mulberry32(p.seed || 61);
    for (let k = 0; k < 6; k++) {
      const a = k * 60;
      const [x1, y1] = pol(a, L);
      seg(0, 0, x1, y1, 0.07, 0.06);
      for (let i = 0; i < 7; i++) {
        const d = L * (0.2 + 0.115 * i), [bx, by] = pol(a, d);
        const s = i % 2 ? 1 : -1, [ex, ey] = pol(a + s * 60, 0.2 - i * 0.018);
        seg(bx, by, bx + ex, by + ey, 0.035, 0.03);
        ball(bx + ex, by + ey, (r2() - 0.5) * 0.1, 0.06 + r2() * 0.035);
        ball(bx, by, (r2() - 0.5) * 0.08, 0.045 + r2() * 0.025);
      }
      ball(x1, y1, 0, 0.075);
    }
    hex(0, 0, 0.18, 0.09);
  } else if (kind === 'irregular') {
    // 偏心枝：六个枝长短不一
    const lens = p.lens || [0.95, 0.58, 0.84, 0.44, 0.9, 0.7];
    for (let k = 0; k < 6; k++) {
      const a = k * 60, len = lens[k];
      const [x1, y1] = pol(a, len * 0.5), [x2, y2] = pol(a, len);
      seg(0, 0, x1, y1, 0.07, 0.06); seg(x1, y1, x2, y2, 0.05, 0.045);
      const [tx, ty] = pol(a, len + 0.03); hex(tx, ty, 0.06, 0.05, a * D2R);
      const nb = Math.max(1, Math.round(len * 3.4));
      for (let i = 0; i < nb; i++) {
        const d = len * (0.34 + 0.2 * i), bl = len * (0.34 - 0.07 * i);
        const [bx, by] = pol(a, d);
        for (const s of [60, -60]) { const [ex, ey] = pol(a + s, bl); seg(bx, by, bx + ex, by + ey, 0.032, 0.03); }
      }
    }
    hex(0, 0, 0.14, 0.08);
  } else if (kind === 'pellet') {
    // 冰丸：冻住的雨滴
    const r = p.r || 0.46, r2 = mulberry32(p.seed || 5);
    ball(0, 0, 0, r, 2);
    for (let i = 0; i < 14; i++) { const [x, y, z] = sph(r2, r * 0.96); ball(x, y, z, 0.07 + r2() * 0.05); }
  } else {
    // 霰：雪晶撞上云滴冻成的雪丸
    const lumps = p.lumps || 46, spread = p.spread || 0.5, sat = p.sat === undefined ? 26 : p.sat, r2 = mulberry32(p.seed || 77);
    for (let i = 0; i < lumps; i++) { const [x, y, z] = sph(r2, Math.pow(r2(), 0.5) * spread); ball(x, y, z, 0.13 + r2() * 0.11); }
    for (let i = 0; i < sat; i++) { const [x, y, z] = sph(r2, spread + 0.12 + r2() * 0.3); ball(x, y, z, 0.04 + r2() * 0.07); }
  }
  return P;
}

function crystalGeometry(prims) {
  const parts = [];
  for (const p of prims) {
    let g;
    if (p.t === 'seg') {
      const dx = p.b[0] - p.a[0], dy = p.b[1] - p.a[1];
      g = new T.BoxGeometry(Math.hypot(dx, dy), p.w, p.h);
      g.rotateZ(Math.atan2(dy, dx));
      parts.push(part(g, (p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2, (p.a[2] + p.b[2]) / 2));
    } else if (p.t === 'seg3') {
      const a = new T.Vector3(p.a[0], p.a[1], p.a[2]), b = new T.Vector3(p.b[0], p.b[1], p.b[2]);
      const d = b.clone().sub(a), len = d.length();
      g = new T.BoxGeometry(len, p.w, p.h);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d.normalize()));
      parts.push(part(g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2));
    } else if (p.t === 'hex') {
      g = new T.CylinderGeometry(p.r, p.r, p.h, 6);
      g.rotateX(Math.PI / 2); g.rotateZ(p.rot - Math.PI / 6);
      parts.push(part(g, p.c[0], p.c[1], p.c[2]));
    } else if (p.t === 'fan') {
      g = new T.CylinderGeometry(p.r1, p.r1, p.h, 12, 1, false, p.a0 + Math.PI / 2, p.a1 - p.a0);
      g.rotateX(Math.PI / 2);
      parts.push(part(g, p.c[0], p.c[1], p.c[2]));
    } else if (p.t === 'ball') {
      g = new T.IcosahedronGeometry(p.r, p.d || 1);
      parts.push(part(g, p.c[0], p.c[1], p.c[2]));
    } else if (p.t === 'col') {
      g = new T.CylinderGeometry(p.r2 === undefined ? p.r : p.r2, p.r, p.len, 6, 1, !!p.open);
      parts.push(part(g, p.c[0], p.c[1], p.c[2]));
    } else if (p.t === 'hexY') {
      g = new T.CylinderGeometry(p.r, p.r, p.h, 6);
      parts.push(part(g, p.c[0], p.c[1], p.c[2]));
    }
  }
  return mergeGeoms(parts);
}

function drawCrystal2D(g, prims, cx, cy, R, color) {
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = color; g.fillStyle = color;
  const hexPath = (x, y, r, rot, sy) => {
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = rot + k * Math.PI / 3, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * (sy || 1);
      k ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    g.closePath();
  };
  const lw = Math.max(1.2, R * 0.014);
  for (let pass = 0; pass < 2; pass++) {
    g.shadowColor = pass === 0 ? color : 'rgba(0,0,0,0)';
    g.shadowBlur = pass === 0 ? R * 0.1 : 0;
    for (const p of prims) {
      if (p.t === 'seg' || p.t === 'seg3') {
        g.globalAlpha = 1; g.lineWidth = Math.max(1, p.w * R);
        g.beginPath(); g.moveTo(cx + p.a[0] * R, cy - p.a[1] * R); g.lineTo(cx + p.b[0] * R, cy - p.b[1] * R); g.stroke();
        if (pass === 1) {
          g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = Math.max(0.6, p.w * R * 0.32);
          g.beginPath(); g.moveTo(cx + p.a[0] * R, cy - p.a[1] * R); g.lineTo(cx + p.b[0] * R, cy - p.b[1] * R); g.stroke();
          g.strokeStyle = color;
        }
      } else if (p.t === 'hex') {
        hexPath(cx + p.c[0] * R, cy - p.c[1] * R, p.r * R, p.rot);
        g.globalAlpha = 0.16; g.fill(); g.globalAlpha = 1; g.lineWidth = lw; g.stroke();
      } else if (p.t === 'fan') {
        g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, p.r1 * R, -p.a1, -p.a0); g.closePath();
        g.globalAlpha = 0.14; g.fill(); g.globalAlpha = 1; g.lineWidth = lw; g.stroke();
      } else if (p.t === 'ball') {
        g.beginPath(); g.arc(cx + p.c[0] * R, cy - p.c[1] * R, p.r * R, 0, TAU);
        g.globalAlpha = 0.13; g.fill(); g.globalAlpha = 1; g.lineWidth = lw * 0.85; g.stroke();
      } else if (p.t === 'col') {
        const x = cx + p.c[0] * R, y = cy - p.c[1] * R, r = p.r * R, r2 = (p.r2 === undefined ? p.r : p.r2) * R, L = p.len * R / 2;
        g.beginPath();
        g.moveTo(x - r2, y - L); g.lineTo(x + r2, y - L); g.lineTo(x + r, y + L * 0.78);
        g.lineTo(x, y + L); g.lineTo(x - r, y + L * 0.78); g.closePath();
        g.globalAlpha = 0.12; g.fill(); g.globalAlpha = 1; g.lineWidth = lw * 1.2; g.stroke();
      } else if (p.t === 'hexY') {
        hexPath(cx + p.c[0] * R, cy - p.c[1] * R, p.r * R, 0, 0.3);
        g.globalAlpha = 0.16; g.fill(); g.globalAlpha = 1; g.lineWidth = lw; g.stroke();
      }
    }
  }
  g.restore();
}

// 冰晶材质的环境反射
function buildEnv() {
  const pm = new T.PMREMGenerator(renderer);
  const s = new T.Scene();
  s.add(new T.Mesh(new T.SphereGeometry(60, 24, 16), new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader: `varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vD; void main(){ float h=normalize(vD).y;
      vec3 c=mix(vec3(0.04,0.07,0.14), vec3(0.32,0.52,0.95), smoothstep(-0.3,0.9,h));
      c+=vec3(1.3,1.4,1.7)*smoothstep(0.9,1.0,h);
      gl_FragColor=vec4(c,1.0); }`
  })));
  const warm = new T.MeshBasicMaterial({ color: new T.Color(7, 3.6, 1.5) });
  for (const [x, y, z, sc] of [[32, 6, 12, 7], [-30, 5, -14, 6], [0, 9, -38, 9], [12, 10, 34, 6]]) {
    const m = new T.Mesh(new T.SphereGeometry(sc, 12, 8), warm); m.position.set(x, y, z); s.add(m);
  }
  const rt = pm.fromScene(s, 0.02);
  pm.dispose();
  return rt.texture;
}

function crystalMaterial(tint) {
  return new T.MeshPhysicalMaterial({
    color: 0xe8f5ff, roughness: 0.08, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1,
    envMap: ENVMAP, envMapIntensity: 1.25, emissive: new T.Color(tint), emissiveIntensity: 0.22,
    transparent: true, opacity: 0.95
  });
}
