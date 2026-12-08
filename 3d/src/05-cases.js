// ============================================================
// 05 · 展柜：30 个展柜，静态部件按材质全局合并
// ============================================================
const CASES = [];
const CASE_X = 7.4, CASE_Z0 = 30, CASE_DZ = 3.1;

function drawPlate(spec) {
  const c = makeCanvas(384, 120), g = c.getContext('2d');
  g.fillStyle = '#0c1320'; roundRect(g, 0, 0, 384, 120, 11); g.fill();
  g.strokeStyle = spec.tint; g.lineWidth = 2.4; g.globalAlpha = 0.7; roundRect(g, 3, 3, 378, 114, 9); g.stroke(); g.globalAlpha = 1;
  g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillStyle = '#8EA3C0'; g.font = `600 17px ${FONT_MONO}`; g.fillText('No.' + spec.no, 22, 36);
  g.fillStyle = spec.tint; g.font = `600 17px ${FONT_CJK}`; g.textAlign = 'right'; g.fillText(spec.rarity, 362, 36);
  g.fillStyle = '#EDF4FF'; g.font = `600 41px ${FONT_CJK}`; g.textAlign = 'left'; g.fillText(spec.name, 22, 80);
  return c;
}

function buildCases() {
  const stone = new T.MeshStandardMaterial({ color: 0x3a4252, roughness: 0.8 });
  const ped = new T.MeshStandardMaterial({ color: 0x1b2231, roughness: 0.55, metalness: 0.35 });
  const snow = new T.MeshStandardMaterial({ color: 0xf1f6fd, roughness: 0.95 });
  const gold = new T.MeshStandardMaterial({ color: 0x2a3242, roughness: 0.45, metalness: 0.6 });
  const glassMat = new T.MeshPhysicalMaterial({
    color: 0xbfe4ff, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0,
    envMap: ENVMAP, envMapIntensity: 1.4, side: T.DoubleSide, depthWrite: false
  });
  const Ps = { stone: [], snow: [], ped: [], gold: [], glass: [] };
  const tints = {};
  const edgePos = [], edgeCol = [];
  const glassGeo = new T.BoxGeometry(1.36, 1.5, 1.36);
  const edgeGeo = new T.EdgesGeometry(glassGeo);

  SPECS.forEach((spec, i) => {
    const prims = crystalPrims(spec);
    const side = i % 2 === 0 ? -1 : 1, row = Math.floor(i / 2);
    const x = side * CASE_X, z = CASE_Z0 - row * CASE_DZ, ry = -side * 0.6;
    const M = new T.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
    const at = (lx, ly, lz) => new T.Matrix4().makeTranslation(lx, ly, lz).premultiply(M);
    const put = (list, geo, lx, ly, lz) => list.push({ geo, matrix: at(lx, ly, lz) });

    put(Ps.stone, new T.BoxGeometry(2.6, 0.3, 2.6), 0, 0.15, 0);
    put(Ps.snow, new T.BoxGeometry(2.6, 0.1, 2.6), 0, 0.35, 0);
    put(Ps.ped, new T.BoxGeometry(1.5, 1.0, 1.5), 0, 0.9, 0);
    put(Ps.gold, new T.BoxGeometry(1.46, 0.08, 1.46), 0, 2.99, 0);
    put(Ps.snow, new T.BoxGeometry(1.5, 0.12, 1.5), 0, 3.09, 0);
    put(Ps.glass, glassGeo, 0, 2.2, 0);
    (tints[spec.tint] || (tints[spec.tint] = [])).push({ geo: new T.BoxGeometry(1.54, 0.07, 1.54), matrix: at(0, 1.42, 0) });

    const em = at(0, 2.2, 0), ep = edgeGeo.attributes.position, col = new T.Color(spec.tint), v = new T.Vector3();
    for (let k = 0; k < ep.count; k++) {
      v.fromBufferAttribute(ep, k).applyMatrix4(em);
      edgePos.push(v.x, v.y, v.z); edgeCol.push(col.r, col.g, col.b);
    }

    // 每个展柜只保留会动 / 需要拾取的东西
    const g = new T.Group();
    g.position.set(x, 0, z); g.rotation.y = ry;
    scene.add(g);
    const plate = addMesh(g, new T.PlaneGeometry(1.2, 0.375), new T.MeshBasicMaterial({ map: canvasTex(drawPlate(spec)), toneMapped: false }), false, false);
    plate.position.set(0, 0.92, 0.76);
    const crystal = addMesh(g, crystalGeometry(prims), crystalMaterial(spec.tint), true, false);
    crystal.position.y = 2.2; crystal.scale.setScalar(0.6);
    const glow = glowSprite(spec.tint, 3.0, 0.2); glow.position.y = 2.2; g.add(glow);
    const marker = addMesh(g, new T.OctahedronGeometry(0.17), new T.MeshBasicMaterial({ color: spec.tint, toneMapped: false }), false, false);
    marker.position.y = 3.75;
    const hit = new T.Mesh(new T.BoxGeometry(2.3, 4.0, 2.3), new T.MeshBasicMaterial({ visible: false }));
    hit.position.y = 2.0; hit.userData.caseIndex = i; g.add(hit);

    const card = makeCard(spec, prims);
    const facing = new T.Vector3(Math.sin(ry), 0, Math.cos(ry));
    WORLD.colliders.push({ x, z, r: 1.75 });
    CASES.push({ i, spec, prims, group: g, crystal, marker, hit, card, pos: g.position.clone(), facing, collected: false, slot: null });
  });

  addMesh(scene, mergeGeoms(Ps.stone), stone, true, true);
  addMesh(scene, mergeGeoms(Ps.snow), snow, false, true);
  addMesh(scene, mergeGeoms(Ps.ped), ped, true, true);
  addMesh(scene, mergeGeoms(Ps.gold), gold, false, false);
  const glass = addMesh(scene, mergeGeoms(Ps.glass), glassMat, false, false);
  glass.renderOrder = 2;
  for (const c of Object.keys(tints)) addMesh(scene, mergeGeoms(tints[c]), new T.MeshBasicMaterial({ color: c, toneMapped: false }), false, false);
  const lg = new T.BufferGeometry();
  lg.setAttribute('position', new T.Float32BufferAttribute(edgePos, 3));
  lg.setAttribute('color', new T.Float32BufferAttribute(edgeCol, 3));
  scene.add(new T.LineSegments(lg, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 })));
}
