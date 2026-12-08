// ============================================================
// 06 · 玩法：漫游 / 靠近与点击 / 翻卡收藏 / 自动导览 / 终章
// ============================================================
const $ = id => document.getElementById(id);
const joy = { x: 0, y: 0 };
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

const state = {
  mode: 'loading', // loading | opening | explore | focus | story | finale
  pos: new T.Vector3(0, EYE, 36), yaw: 0, pitch: 0.03, vel: new T.Vector3(), bob: 0,
  keys: {}, dragging: false, moved: 0, lastX: 0, lastY: 0, mouseNX: 0, mouseNY: 0,
  cam: null, near: null, focusCase: null, cardAnim: null, finaleCards: [],
  tour: false, collected: 0, t: 0, storyFit: 1
};

// ---------- 相机过渡 ----------
function lookYawPitch(from, target) {
  const d = target.clone().sub(from);
  return { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) };
}
function camTo(pos, yaw, pitch, dur, onDone) {
  let dy = yaw - camera.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  state.cam = { t: 0, dur, p0: camera.position.clone(), p1: pos.clone(), y0: camera.rotation.y, y1: camera.rotation.y + dy, x0: camera.rotation.x, x1: pitch, onDone };
}
function updateCam(dt) {
  const a = state.cam; a.t += dt;
  const k = clamp(a.t / a.dur, 0, 1), e = easeInOutCubic(k);
  camera.position.lerpVectors(a.p0, a.p1, e);
  camera.rotation.y = lerp(a.y0, a.y1, e); camera.rotation.x = lerp(a.x0, a.x1, e);
  if (k >= 1) { state.cam = null; if (a.onDone) a.onDone(); }
}
function syncFromCamera() {
  state.pos.copy(camera.position); state.pos.y = EYE;
  state.yaw = camera.rotation.y; state.pitch = camera.rotation.x; state.vel.set(0, 0, 0);
}

// ---------- 开场 ----------
function updateOpening(t) {
  const a = 0.42 + Math.sin(t * 0.06) * 0.5, R = 96 - Math.sin(t * 0.045) * 10;
  camera.position.set(Math.sin(a) * R, 19 + Math.sin(t * 0.08) * 4, HALL.z + Math.cos(a) * R);
  camera.lookAt(0, 15, HALL.z);
}
function enter() {
  if (state.mode !== 'opening') return;
  cancelAuto();
  sfx.init();
  $('opening').classList.add('hidden');
  $('hud').classList.remove('hidden');
  state.mode = 'explore';
  camTo(new T.Vector3(0, EYE, 36), 0, 0.03, 2.6, () => { state.pos.set(0, EYE, 36); state.yaw = 0; state.pitch = 0.03; });
  sfx.enter();
}

// ---------- 故事模式：分镜 / 字幕 / 主角冰晶 ----------
const STAGE = new T.Vector3(0, 7, 8);
const heroShot = (a0, a1, r0, r1, y0, y1) => ({ c: [0, 7, 8], a0, a1, r0, r1, y0, y1, lk: [0, 7, 8], fit: 1 });
const hallShot = (a0, a1, r0, r1, y0, y1) => ({ c: [0, 14, -46], a0, a1, r0, r1, y0, y1, lk: [0, 15, -46] });
const pathShot = (a0, a1, r0, r1, y0, y1, lk) => ({ c: [0, 7, 8], a0, a1, r0, r1, y0, y1, lk });

const STORY = [
  { ch: '序', text: '今天北京下雪了。', dur: 3.0, tr: 0.01, cam: hallShot(0.42, 0.28, 96, 88, 19, 17) },
  { text: '雪落下来只有一次，落地就化。', dur: 3.4, cam: hallShot(0.28, 0.14, 88, 76, 17, 14) },
  { text: '所以我用 MiniMax M4，做了一件事——', dur: 3.6, tr: 1.8, cam: pathShot(0.0, -0.1, 32, 26, 6, 7.5, [0, 12, -40]) },
  { text: '把今晚的雪花，做成收藏品。', dur: 3.6, hero: 0, tr: 1.7, cam: heroShot(0.45, 0.2, 9.6, 7.4, 8.4, 7.6) },
  { text: '展，就办在祈年殿前。', dur: 3.2, hero: -1, tr: 1.8, cam: pathShot(0.3, 0.16, 14, 20, 9, 11, [0, 10, -22]) },

  { ch: '第一章 · 六角', text: '雪花的出厂设置，是六角。', dur: 3.2, hero: 1, tr: 1.6, cam: heroShot(-0.45, -0.2, 8.2, 6.8, 8.2, 7.5) },
  { text: '水分子排成六边形，六个角永远一样长。', dur: 4.2, hero: 1, cam: heroShot(-0.2, 0.2, 6.8, 6.2, 7.5, 8.4) },
  { text: '规规矩矩的一片冰板——No.02 六棱镜板。', dur: 4.2, hero: 1, cam: heroShot(0.2, 0.5, 6.2, 5.8, 8.4, 7.8) },

  { ch: '第二章 · 枝晶', text: '给它多一点水汽，它就开始长枝。', dur: 3.6, hero: 0, cam: heroShot(0.5, 0.2, 5.8, 6.9, 7.8, 7.2) },
  { text: '一级侧枝、二级侧枝，像蕨叶一样铺开。', dur: 4.0, hero: 8, cam: heroShot(0.2, -0.22, 6.9, 6.3, 7.2, 8.2) },
  { text: 'No.09 密蕨——今晚最热闹的一片。', dur: 3.6, hero: 8, cam: heroShot(-0.22, -0.52, 6.3, 5.9, 8.2, 7.6) },

  { ch: '第三章 · 板与扇', text: '有的雪晶不长枝，只长板。', dur: 3.2, hero: 3, cam: heroShot(-0.52, -0.22, 5.9, 6.6, 7.6, 7.1) },
  { text: '六片扇叶摊开，再一寸一寸收边。', dur: 4.0, hero: 3, cam: heroShot(-0.22, 0.15, 6.6, 6.1, 7.1, 8.0) },
  { text: '还有的干脆只长三瓣——No.16 三瓣板，罕见。', dur: 4.8, hero: 15, cam: heroShot(0.15, 0.45, 6.1, 5.9, 8.0, 7.5) },

  { ch: '第四章 · 针与柱', text: '气温高一点，雪花就换了一副脾气。', dur: 3.8, hero: 2, cam: heroShot(0.45, 0.15, 5.9, 6.8, 7.5, 7.2) },
  { text: '不再铺开，而是拉长成一根针。', dur: 3.4, hero: 2, cam: heroShot(0.15, -0.2, 6.8, 6.3, 7.2, 7.9) },
  { text: '或者长成一根冰柱，两头各顶一片冰板——No.05 冠柱。', dur: 5.6, hero: 4, cam: heroShot(-0.2, -0.5, 6.3, 5.9, 7.9, 7.4) },

  { ch: '第五章 · 意外', text: '偶尔，也有不守规矩的。', dur: 3.0, hero: 20, cam: heroShot(-0.5, -0.2, 5.9, 6.8, 7.4, 7.1) },
  { text: '十二角星：六角长了两套，罕见。', dur: 3.8, hero: 20, cam: heroShot(-0.2, 0.2, 6.8, 6.3, 7.1, 8.0) },
  { text: '还有霰粒——雪晶撞上云滴，冻成一粒雪丸。传世。', dur: 5.6, hero: 5, cam: heroShot(0.2, 0.5, 6.3, 5.8, 8.0, 7.5) },

  { ch: '终章 · 三十件', text: '今晚，我一共做了三十件标本。', dur: 3.4, hero: 22, cam: heroShot(0.5, 0.2, 5.8, 6.8, 7.5, 7.2) },
  { text: '它们没有一片重样。', dur: 2.8, hero: 29, cam: heroShot(0.2, -0.15, 6.8, 6.3, 7.2, 7.9) },
  { text: '也没有一片，能落第二次。', dur: 3.2, hero: -1, tr: 1.8, cam: pathShot(-0.15, 0.05, 16, 21, 9, 12, [0, 9, -20]) },
  { text: '雪还在下。展还在。', dur: 3.0, cam: pathShot(0.05, 0.2, 21, 25, 12, 13, [0, 9, -20]) },
  { text: '这就是今晚的雪花展览。', dur: 3.2, tr: 2.0, cam: hallShot(0.2, 0.12, 62, 70, 14, 16) }
];
// 每拍时长跟着配音走：念完再留 0.8 秒空镜（两套音色取较长的）
STORY.forEach((b, i) => {
  const d = Math.max(0, ...Object.values(VOICE).map(set => (set[i] ? set[i].dur : 0)));
  b.dur = Math.max(b.dur, d + 0.8);
});
const STORY_LEN = STORY.reduce((s, b) => s + b.dur, 0);

// ---------- 配音（内联语音，浏览器禁止自动出声时点一下即可） ----------
const voice = { el: null, muted: false, blocked: false, cur: -1, set: 'f' };
const VOICE_LABEL = { f: '女声', m: '男声' };
function voicePlay(i) {
  voice.cur = i;
  const clip = (VOICE[voice.set] || [])[i];
  if (voice.muted || !clip) return;
  if (!voice.el) { voice.el = new Audio(); voice.el.preload = 'auto'; }
  voice.el.src = clip.src;
  const p = voice.el.play();
  // 只有被浏览器自动播放策略拦截才提示；连续换片产生的 AbortError 不算
  if (p && p.catch) p.catch(err => { if (err && err.name === 'NotAllowedError') { voice.blocked = true; $('voiceHint').classList.remove('hidden'); } });
}
function voiceStop() { if (voice.el) voice.el.pause(); }
function voiceUnlock() {
  voice.blocked = false;
  $('voiceHint').classList.add('hidden');
  if (story.on && !story.paused && !voice.muted && voice.el && voice.el.paused && voice.cur === story.i) {
    const p = voice.el.play(); if (p && p.catch) p.catch(() => { });
  }
}
function toggleVoice() {
  voice.muted = !voice.muted;
  $('btnVoice').textContent = voice.muted ? '配音 关' : '配音 开';
  if (voice.muted) voiceStop(); else if (story.on) voicePlay(story.i);
}
function toggleVoiceSet() {
  const keys = Object.keys(VOICE);
  if (keys.length < 2) return;
  voice.set = keys[(keys.indexOf(voice.set) + 1) % keys.length];
  $('btnVoiceSet').textContent = '音色 ' + (VOICE_LABEL[voice.set] || voice.set);
  if (story.on && !story.paused && !voice.muted) voicePlay(story.i);
}
function unlockAudio() {
  if (state.mode === 'loading') return;
  sfx.init();
  voiceUnlock();
}

const story = {
  on: false, i: -1, t: 0, paused: false, shown: -1,
  hero: -1, heroNext: -1, heroK: 0,
  fromPos: new T.Vector3(), fromQuat: new T.Quaternion()
};
let heroMesh, heroGlow, heroLight, chapterTimer = 0;

function buildHero() {
  heroMesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial());
  heroMesh.position.copy(STAGE); heroMesh.scale.setScalar(0.001); heroMesh.visible = false; heroMesh.castShadow = true;
  scene.add(heroMesh);
  heroGlow = glowSprite(0x9fd8ff, 15, 0); heroGlow.position.copy(STAGE); scene.add(heroGlow);
  heroLight = new T.PointLight(0xbfe4ff, 0, 34, 2);
  heroLight.position.copy(STAGE).add(new T.Vector3(0, 1.2, 2.2)); scene.add(heroLight);
}
function updateHero(dt) {
  const target = story.on ? story.heroNext : -1;
  if (story.hero !== target) {
    story.heroK = Math.max(0, story.heroK - dt / 0.26);
    if (story.heroK <= 0) {
      story.hero = target;
      if (target >= 0) {
        const c = CASES[target];
        heroMesh.geometry = c.crystal.geometry; heroMesh.material = c.crystal.material;
        heroGlow.material.color.set(c.spec.tint); heroLight.color.set(c.spec.tint);
      }
    }
  } else if (story.hero >= 0) story.heroK = Math.min(1, story.heroK + dt / 0.5);
  const on = story.hero >= 0 && story.heroK > 0.001;
  heroMesh.visible = on;
  if (on) {
    heroMesh.scale.setScalar(Math.max(0.001, easeOutBack(story.heroK) * 2.5));
    // 始终大致正对镜头，只做小幅摆动，避免薄片晶转到侧面变成一条线
    const toCam = Math.atan2(camera.position.x - STAGE.x, camera.position.z - STAGE.z);
    heroMesh.rotation.y = toCam + Math.sin(state.t * 0.55) * 0.6;
    heroMesh.rotation.x = 0.3 + Math.sin(state.t * 0.6) * 0.12;
    heroMesh.rotation.z = Math.sin(state.t * 0.43) * 0.1;
    heroMesh.position.y = STAGE.y + Math.sin(state.t * 0.9) * 0.16;
  }
  heroGlow.material.opacity = on ? 0.3 * story.heroK : 0;
  heroLight.intensity = on ? 26 * story.heroK : 0;
}

const _sp = new T.Vector3(), _sl = new T.Vector3(), _sm = new T.Matrix4(), _sq = new T.Quaternion();
function storyPose(cam, k) {
  const r = lerp(cam.r0, cam.r1, k) * (cam.fit ? state.storyFit : 1);
  const a = lerp(cam.a0, cam.a1, k);
  _sp.set(cam.c[0] + Math.sin(a) * r, lerp(cam.y0, cam.y1, k), cam.c[2] + Math.cos(a) * r);
  _sl.set(cam.lk[0], cam.lk[1], cam.lk[2]);
  _sm.lookAt(_sp, _sl, camera.up); _sq.setFromRotationMatrix(_sm);
}
function updateStory(dt) {
  const b = STORY[story.i];
  if (!story.paused) story.t += dt;
  const k = clamp(story.t / b.dur, 0, 1);
  storyPose(b.cam, k);
  const w = b.tr ? easeInOutCubic(clamp(story.t / b.tr, 0, 1)) : 1;
  camera.position.lerpVectors(story.fromPos, _sp, w);
  camera.quaternion.slerpQuaternions(story.fromQuat, _sq, w);
  const n = Math.min(b.text.length, Math.floor(story.t * 20));
  if (n !== story.shown) { story.shown = n; $('subText').textContent = b.text.slice(0, n); }
  let done = 0; for (let j = 0; j < story.i; j++) done += STORY[j].dur;
  $('storyProg').style.width = ((done + story.t) / STORY_LEN * 100).toFixed(2) + '%';
  if (story.t >= b.dur) storyNext();
}
function storyNext() {
  if (story.i + 1 >= STORY.length) { endStory(); return; }
  story.fromPos.copy(camera.position); story.fromQuat.copy(camera.quaternion);
  story.i++; story.t = 0; story.shown = -1;
  const b = STORY[story.i];
  if (b.hero !== undefined) story.heroNext = b.hero;
  if (b.ch) showChapter(b.ch);
  $('subText').textContent = '';
  $('storyIdx').textContent = `${story.i + 1} / ${STORY.length}`;
  voicePlay(story.i);
  sfx.beat();
}
function showChapter(t) {
  const el = $('chapter');
  el.textContent = t; el.classList.add('on');
  clearTimeout(chapterTimer); chapterTimer = setTimeout(() => el.classList.remove('on'), 2600);
  sfx.chapter();
}
function startStory() {
  if (state.mode === 'story' || state.mode === 'loading') return;
  cancelAuto();
  stopTour(); hideGallery(); hidePanel(); hidePrompt();
  if (state.cardAnim) { state.cardAnim.card.group.visible = false; state.cardAnim = null; }
  state.focusCase = null; state.cam = null; state.finaleCards = [];
  for (const c of CASES) c.card.group.visible = false;
  $('opening').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('banner').classList.add('hidden');
  $('story').classList.remove('hidden');
  story.on = true; story.paused = false; story.i = -1;
  state.mode = 'story';
  $('btnStoryPause').textContent = '暂停';
  storyNext();
}
function endStory() {
  story.on = false; story.heroNext = -1;
  voiceStop();
  $('story').classList.add('hidden');
  $('hud').classList.remove('hidden');
  for (const c of CASES) { c.collected = true; c.marker.visible = false; }
  state.collected = SPECS.length; setProgress();
  finale();
}
function exitStory() {
  if (!story.on) return;
  story.on = false; story.heroNext = -1;
  voiceStop();
  $('story').classList.add('hidden');
  $('hud').classList.remove('hidden');
  state.mode = 'explore';
  camTo(new T.Vector3(0, EYE, 36), 0, 0.03, 2.0, () => { state.pos.set(0, EYE, 36); state.yaw = 0; state.pitch = 0.03; });
  sfx.enter();
}
function toggleStoryPause() {
  if (!story.on) return;
  story.paused = !story.paused;
  $('btnStoryPause').textContent = story.paused ? '继续' : '暂停';
  if (voice.el) { if (story.paused) voice.el.pause(); else if (!voice.muted) { const p = voice.el.play(); if (p && p.catch) p.catch(() => { }); } }
}

// ---------- 开场自动播放倒计时 ----------
let autoTimer = null, autoLeft = 0;
function startAuto() {
  autoLeft = 8;
  const tip = $('autoTip');
  tip.textContent = `${autoLeft} 秒后自动播放故事 · 点任意处取消`;
  clearInterval(autoTimer);
  autoTimer = setInterval(() => {
    autoLeft--;
    if (autoLeft <= 0) { clearInterval(autoTimer); autoTimer = null; if (state.mode === 'opening') startStory(); }
    else tip.textContent = `${autoLeft} 秒后自动播放故事 · 点任意处取消`;
  }, 1000);
}
function cancelAuto() {
  if (!autoTimer) return;
  clearInterval(autoTimer); autoTimer = null;
  $('autoTip').textContent = '已取消自动播放 · 可以自己逛';
}

// ---------- 漫游 ----------
function updateExplore(dt) {
  const k = state.keys;
  let fx = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + joy.y;
  let sx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + joy.x;
  const speed = (k.ShiftLeft || k.ShiftRight) ? 10.5 : 6.2;
  const len = Math.hypot(fx, sx); if (len > 1) { fx /= len; sx /= len; }
  const sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
  state.vel.x = damp(state.vel.x, (-sin * fx + cos * sx) * speed, 10, dt);
  state.vel.z = damp(state.vel.z, (-cos * fx - sin * sx) * speed, 10, dt);
  let nx = clamp(state.pos.x + state.vel.x * dt, -31, 31), nz = clamp(state.pos.z + state.vel.z * dt, -16, 46);
  for (const c of WORLD.colliders) {
    const dx = nx - c.x, dz = nz - c.z, d = Math.hypot(dx, dz), min = c.r + 0.55;
    if (d < min && d > 1e-4) { nx = c.x + dx / d * min; nz = c.z + dz / d * min; }
  }
  state.pos.x = nx; state.pos.z = nz;
  const sp = Math.hypot(state.vel.x, state.vel.z);
  state.bob += dt * sp * 1.5;
  state.pos.y = EYE + Math.sin(state.bob) * 0.04 * Math.min(1, sp / 4);
  camera.position.copy(state.pos);
  camera.rotation.y = state.yaw; camera.rotation.x = state.pitch;
  updateObjective();
}

function updateObjective() {
  let best = null, bd = 1e9;
  for (const c of CASES) {
    if (c.collected) continue;
    const d = Math.hypot(c.pos.x - state.pos.x, c.pos.z - state.pos.z);
    if (d < bd) { bd = d; best = c; }
  }
  if (!best) { $('objective').classList.add('hidden'); hidePrompt(); state.near = null; return; }
  $('objective').classList.remove('hidden');
  const dx = best.pos.x - state.pos.x, dz = best.pos.z - state.pos.z;
  $('arrow').style.transform = `rotate(${Math.atan2(dx, -dz) + state.yaw}rad)`;
  $('objText').textContent = `最近的展品 · No.${best.spec.no} ${best.spec.name} · ${Math.round(bd)} m`;
  if (bd < 5.4 && !state.tour) { showPrompt(`${isTouch ? '点击展柜' : '按 E'} 查看 · No.${best.spec.no} ${best.spec.name}`); state.near = best; }
  else { hidePrompt(); state.near = null; }
}

// ---------- 展柜 / 翻卡 ----------
function focusPose(c) {
  const camPos = c.pos.clone().addScaledVector(c.facing, 4.3); camPos.y = 1.85;
  const cardPos = c.pos.clone().addScaledVector(c.facing, 1.9); cardPos.y = 1.8;
  return { camPos, cardPos };
}
function openCase(i) {
  const c = CASES[i];
  if (!c || state.mode === 'focus' || state.mode === 'finale') return;
  if (c.collected) { toast(`No.${c.spec.no} ${c.spec.name} 已在收藏中`); return; }
  state.mode = 'focus'; state.focusCase = c; hidePrompt();
  $('objective').classList.add('hidden');
  const fp = focusPose(c), lp = lookYawPitch(fp.camPos, fp.cardPos);
  camTo(fp.camPos, lp.yaw, lp.pitch, 1.15, () => startCard(c, fp, lp));
}
function startCard(c, fp, lp) {
  const asp = camera.aspect, wide = asp > 1.15;
  const to = fp.cardPos.clone();
  const right = new T.Vector3(Math.cos(lp.yaw), 0, -Math.sin(lp.yaw));
  if (wide) to.addScaledVector(right, -0.62); else to.y += 0.5;
  const scale = wide ? 1 : Math.min(0.68, asp * 1.48);
  c.card.ensure();
  c.card.group.visible = true;
  state.cardAnim = { card: c.card, t: 0, from: c.pos.clone().setY(1.5), to, scale, phase: 'rise' };
  showPanel(c.spec);
  sfx.open();
}
function updateCard(dt) {
  const a = state.cardAnim; if (!a) return;
  a.t += dt;
  const card = a.card;
  if (a.phase === 'rise') {
    const k = clamp(a.t / 1.5, 0, 1);
    card.group.position.lerpVectors(a.from, a.to, easeOutCubic(k));
    card.group.scale.setScalar(lerp(0.15, a.scale, easeOutBack(clamp(a.t / 1.0, 0, 1))));
    card.inner.rotation.y = lerp(-Math.PI * 3, 0, easeOutCubic(clamp(a.t / 1.6, 0, 1)));
    if (k >= 1) { a.phase = 'idle'; a.t = 0; }
  } else if (a.phase === 'idle') {
    card.group.position.copy(a.to);
    card.group.position.y += Math.sin(state.t * 1.6) * 0.03;
    card.inner.rotation.y = damp(card.inner.rotation.y, state.mouseNX * 0.34, 6, dt);
    card.inner.rotation.x = damp(card.inner.rotation.x, -state.mouseNY * 0.24, 6, dt);
    if (state.tour && a.t > 2.6) { collect(); return; }
  } else if (a.phase === 'fly') {
    const k = clamp(a.t / 0.75, 0, 1), e = easeInOutCubic(k);
    card.group.position.lerpVectors(a.from, a.to, e);
    card.group.scale.setScalar(lerp(a.scale, 0.1, e));
    card.inner.rotation.y += dt * 9;
  }
  card.group.lookAt(camera.position);
  for (const m of card.sheens) { m.uniforms.uTime.value = state.t; m.uniforms.uTilt.value.set(card.inner.rotation.y, card.inner.rotation.x); }
}
function collect() {
  const c = state.focusCase, a = state.cardAnim;
  if (!c || c.collected || !a || a.phase === 'fly') return;
  c.collected = true; state.collected++;
  c.marker.visible = false;
  hidePanel();
  a.phase = 'fly'; a.t = 0; a.from = a.card.group.position.clone();
  const tray = $('tray').getBoundingClientRect();
  const nx = ((tray.left + tray.width / 2) / innerWidth) * 2 - 1, ny = -((tray.top + tray.height / 2) / innerHeight) * 2 + 1;
  const dir = new T.Vector3(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
  a.to = camera.position.clone().addScaledVector(dir, 2.4);
  burst(c.pos.clone().setY(2.3), c.spec.tint, 80);
  sfx.collect(c.spec.stars);
  setProgress();
  toast(`已收藏 · No.${c.spec.no} ${c.spec.name}（${state.collected}/${SPECS.length}）`);
  const wasTour = state.tour;
  setTimeout(() => {
    a.card.group.visible = false; state.cardAnim = null; state.focusCase = null;
    syncFromCamera();
    if (state.collected >= SPECS.length) { finale(); return; }
    state.mode = 'explore';
    if (wasTour && state.tour) setTimeout(tourStep, 700);
  }, 820);
}
function closeCard() {
  if (state.mode !== 'focus') return;
  if (state.cardAnim) { state.cardAnim.card.group.visible = false; state.cardAnim = null; }
  state.cam = null; state.focusCase = null;
  hidePanel(); stopTour(); syncFromCamera(); state.mode = 'explore';
}
function interact() {
  if (state.mode === 'opening') { enter(); return; }
  if (state.mode === 'focus') { const a = state.cardAnim; if (a && a.phase === 'idle') collect(); return; }
  if (state.mode === 'explore' && state.near) openCase(state.near.i);
}

// ---------- 自动导览 ----------
function startTour() {
  if (state.mode === 'opening') { enter(); setTimeout(startTour, 2900); return; }
  if (state.mode === 'finale') return;
  state.tour = true; updateTourBtn(); hideGallery();
  if (state.mode === 'focus') return;
  tourStep();
}
function tourStep() {
  if (!state.tour) return;
  const idx = CASES.findIndex(c => !c.collected);
  if (idx < 0) { finale(); return; }
  openCase(idx);
}
function stopTour() { state.tour = false; updateTourBtn(); }
function updateTourBtn() { $('btnTour').textContent = state.tour ? '停止导览' : '自动导览'; $('btnTour').classList.toggle('active', state.tour); }

// ---------- 终章 ----------
function finale() {
  state.mode = 'finale'; state.tour = false; updateTourBtn(); hidePrompt();
  $('objective').classList.add('hidden');
  const camPos = new T.Vector3(0, 2.8, 38), target = new T.Vector3(0, 9.5, 6);
  const lp = lookYawPitch(camPos, target);
  camTo(camPos, lp.yaw, lp.pitch, 2.8);
  const wide = camera.aspect > 1.15;
  const cols = wide ? 10 : 5, rows = Math.ceil(SPECS.length / cols);
  const gapX = wide ? 2.9 : 2.0, gapY = wide ? 3.5 : 2.6, scale = wide ? 1.5 : 1.0, baseY = wide ? 11.8 : 9.9;
  state.finaleCards = CASES.map((c, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    return { card: c.card, to: new T.Vector3((col - (cols - 1) / 2) * gapX, baseY + ((rows - 1) / 2 - row) * gapY, 12), scale, t: -i * 0.1 };
  });
  $('bannerT').textContent = `${SPECS.length} 件藏品全部入藏`;
  $('banner').classList.remove('hidden');
  sfx.finale();
  burst(new T.Vector3(0, 10, 12), '#ffffff', 140);
  setTimeout(showGallery, 5200);
}
function updateFinaleCards(dt) {
  for (const f of state.finaleCards) {
    f.t += dt; if (f.t < 0) continue;
    if (!f.card.ready) { f.card.ensure(); f.card.group.visible = true; }
    const k = clamp(f.t / 1.6, 0, 1), e = easeOutCubic(k);
    const from = f.to.clone(); from.y -= 7;
    f.card.group.position.lerpVectors(from, f.to, e);
    f.card.group.position.y += Math.sin(state.t * 1.3 + f.to.x) * 0.12 * e;
    f.card.group.scale.setScalar(lerp(0.2, f.scale, easeOutBack(clamp(f.t / 1.2, 0, 1))));
    f.card.inner.rotation.y = lerp(-Math.PI * 2, 0, e);
    f.card.inner.rotation.x = Math.sin(state.t * 0.8 + f.to.x) * 0.08;
    f.card.group.lookAt(camera.position);
    for (const m of f.card.sheens) { m.uniforms.uTime.value = state.t; m.uniforms.uTilt.value.set(f.card.inner.rotation.y, f.card.inner.rotation.x); }
  }
}
function resetAll() {
  story.on = false; story.heroNext = -1;
  voiceStop();
  $('story').classList.add('hidden');
  for (const c of CASES) { c.collected = false; c.marker.visible = true; c.card.group.visible = false; }
  state.collected = 0; state.finaleCards = []; state.cardAnim = null; state.focusCase = null; state.cam = null;
  setProgress(); hideGallery(); hidePanel();
  $('banner').classList.add('hidden');
  $('hud').classList.remove('hidden');
  state.pos.set(0, EYE, 36); state.yaw = 0; state.pitch = 0.03; state.vel.set(0, 0, 0);
  state.mode = 'explore'; stopTour();
}

// ---------- 粒子迸发 ----------
const BURST_N = 320;
const bPos = new Float32Array(BURST_N * 3), bVel = new Float32Array(BURST_N * 3), bLife = new Float32Array(BURST_N), bCol = new Float32Array(BURST_N * 3);
let burstCursor = 0, burstGeo, burstMat;
function buildBurst() {
  burstGeo = new T.BufferGeometry();
  burstGeo.setAttribute('position', new T.BufferAttribute(bPos, 3));
  burstGeo.setAttribute('aColor', new T.BufferAttribute(bCol, 3));
  burstGeo.setAttribute('aLife', new T.BufferAttribute(bLife, 1));
  burstMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uScale: { value: 600 } },
    vertexShader: `attribute vec3 aColor; attribute float aLife; uniform float uScale; varying float vL; varying vec3 vC;
      void main(){ vL=aLife; vC=aColor; vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_PointSize=(0.1+0.22*clamp(aLife,0.0,1.0))*uScale/max(-mv.z,0.1); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `varying float vL; varying vec3 vC;
      void main(){ float d=length(gl_PointCoord-0.5); float a=smoothstep(0.5,0.0,d)*clamp(vL,0.0,1.0); if(a<0.01) discard; gl_FragColor=vec4(vC*a,a); }`
  });
  const p = new T.Points(burstGeo, burstMat); p.frustumCulled = false; scene.add(p);
}
function burst(pos, color, n) {
  const c = new T.Color(color);
  for (let k = 0; k < (n || 70); k++) {
    const i = burstCursor++ % BURST_N;
    bPos[i * 3] = pos.x; bPos[i * 3 + 1] = pos.y; bPos[i * 3 + 2] = pos.z;
    const u = Math.random() * TAU, v = Math.acos(2 * Math.random() - 1), sp = 1.5 + Math.random() * 3.6;
    bVel[i * 3] = Math.sin(v) * Math.cos(u) * sp; bVel[i * 3 + 1] = Math.abs(Math.cos(v)) * sp + 1; bVel[i * 3 + 2] = Math.sin(v) * Math.sin(u) * sp;
    bLife[i] = 1; bCol[i * 3] = c.r; bCol[i * 3 + 1] = c.g; bCol[i * 3 + 2] = c.b;
  }
  burstGeo.attributes.position.needsUpdate = true;
  burstGeo.attributes.aColor.needsUpdate = true;
  burstGeo.attributes.aLife.needsUpdate = true;
}
function updateBurst(dt) {
  let any = false;
  for (let i = 0; i < BURST_N; i++) {
    if (bLife[i] <= 0) continue;
    any = true; bLife[i] -= dt * 0.75; bVel[i * 3 + 1] -= 3.2 * dt;
    const drag = 1 - 1.2 * dt;
    bVel[i * 3] *= drag; bVel[i * 3 + 1] *= drag; bVel[i * 3 + 2] *= drag;
    bPos[i * 3] += bVel[i * 3] * dt; bPos[i * 3 + 1] += bVel[i * 3 + 1] * dt; bPos[i * 3 + 2] += bVel[i * 3 + 2] * dt;
  }
  if (any) { burstGeo.attributes.position.needsUpdate = true; burstGeo.attributes.aLife.needsUpdate = true; }
}

// ---------- 界面 ----------
let isTouch = false, toastTimer = 0;
function showPrompt(t) { const p = $('prompt'); p.textContent = t; p.classList.add('on'); }
function hidePrompt() { $('prompt').classList.remove('on'); }
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2800); }
function showPanel(spec) {
  $('pNo').textContent = 'SPECIMEN No.' + spec.no;
  $('pName').textContent = spec.name;
  $('pLatin').textContent = spec.latin;
  $('pStars').textContent = '★'.repeat(spec.stars) + '☆'.repeat(5 - spec.stars);
  $('pRarity').textContent = spec.rarity;
  $('pPerson').textContent = spec.personality;
  $('pForm').textContent = spec.form; $('pTemp').textContent = spec.temp; $('pSize').textContent = spec.size;
  $('pNote').textContent = spec.note;
  $('panel').style.setProperty('--tint', spec.tint);
  $('panel').classList.remove('hidden');
}
function hidePanel() { $('panel').classList.add('hidden'); }
function buildTray() {
  const tray = $('tray');
  for (const c of CASES) {
    const d = document.createElement('div');
    d.className = 'slot'; d.style.setProperty('--tint', c.spec.tint); d.title = `No.${c.spec.no} ${c.spec.name}`;
    const img = document.createElement('img');
    img.src = crystalIcon(c.spec, c.prims, 96); img.alt = c.spec.name;
    d.appendChild(img); tray.appendChild(d); c.slot = d;
  }
}
function setProgress() {
  $('count').textContent = state.collected;
  for (const c of CASES) c.slot.classList.toggle('on', c.collected);
}
function buildGallery() {
  const grid = $('galleryGrid'); grid.innerHTML = '';
  galleryQueue = [];
  for (const c of CASES) {
    const d = document.createElement('figure');
    d.className = 'gcard' + (c.collected ? '' : ' locked'); d.style.setProperty('--tint', c.spec.tint);
    if (c.collected) {
      const img = document.createElement('img');
      img.alt = c.spec.name; img.decoding = 'async';
      d.appendChild(img); galleryQueue.push({ img, c });
    } else {
      const q = document.createElement('div'); q.className = 'q'; q.textContent = '？？？'; d.appendChild(q);
      const s = document.createElement('div'); s.className = 'qsub'; s.textContent = '尚未入藏'; d.appendChild(s);
    }
    const cap = document.createElement('figcaption');
    cap.textContent = `No.${c.spec.no} · ${c.collected ? c.spec.name : '未入藏'}`;
    d.appendChild(cap); grid.appendChild(d);
  }
  $('gCount').textContent = `${state.collected} / ${SPECS.length}`;
}
// 图鉴图片逐帧填充，避免一次生成 30 张卡面卡住画面
let galleryQueue = [];
function fillGallery() {
  const f = galleryQueue.shift(); if (!f) return;
  f.img.src = cardImage(f.c.spec, f.c.prims, 0.5);
}
function showGallery() { buildGallery(); $('gallery').classList.remove('hidden'); }
function hideGallery() { $('gallery').classList.add('hidden'); galleryQueue = []; }
function toggleSound() {
  sfx.muted = !sfx.muted;
  if (sfx.master) sfx.master.gain.value = sfx.muted ? 0 : 0.9;
  $('btnSound').textContent = sfx.muted ? '音效 关' : '音效 开';
}

// ---------- 声音（纯合成） ----------
const sfx = {
  ctx: null, master: null, muted: false,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.9; this.master.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.4; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 0.6;
    const wg = ctx.createGain(); wg.gain.value = 0;
    src.connect(bp); bp.connect(wg); wg.connect(this.master); src.start();
    wg.gain.setTargetAtTime(0.07, ctx.currentTime, 1.6);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12;
    const lg = ctx.createGain(); lg.gain.value = 0.035; lfo.connect(lg); lg.connect(wg.gain); lfo.start();
  },
  tone(freqs, gap, dur, vol) {
    if (!this.ctx) return;
    const ctx = this.ctx, t0 = ctx.currentTime;
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * gap;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
    });
  },
  enter() { this.tone([392, 523.25, 659.25], 0.12, 1.9, 0.11); },
  beat() { this.tone([587.33], 0, 0.9, 0.045); },
  chapter() { this.tone([392, 523.25, 783.99], 0.13, 2.2, 0.1); },
  open() { this.tone([659.25, 987.77], 0.1, 1.2, 0.09); },
  collect(stars) { this.tone([523.25, 659.25, 783.99, 1046.5, 1318.5, 1568].slice(0, 2 + stars), 0.09, 1.7, 0.12); },
  finale() { this.tone([523.25, 659.25, 783.99, 1046.5, 1318.5, 1568], 0.14, 2.8, 0.13); },
  click() { this.tone([880], 0, 0.22, 0.05); }
};

// ---------- 输入 ----------
const ray = new T.Raycaster(), ndc = new T.Vector2();
function pick(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(CASES.map(c => c.hit), false);
  return hits.length ? hits[0].object.userData.caseIndex : -1;
}
function bindInput() {
  canvas.addEventListener('pointerdown', e => {
    state.dragging = true; state.moved = 0; state.lastX = e.clientX; state.lastY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
  });
  canvas.addEventListener('pointermove', e => {
    state.mouseNX = (e.clientX / innerWidth) * 2 - 1; state.mouseNY = (e.clientY / innerHeight) * 2 - 1;
    if (!state.dragging) {
      if (state.mode === 'explore') canvas.style.cursor = pick(e.clientX, e.clientY) >= 0 ? 'pointer' : 'grab';
      return;
    }
    const dx = e.clientX - state.lastX, dy = e.clientY - state.lastY;
    state.lastX = e.clientX; state.lastY = e.clientY; state.moved += Math.abs(dx) + Math.abs(dy);
    if (state.mode === 'explore' && !state.cam) {
      state.yaw -= dx * 0.0028; state.pitch = clamp(state.pitch - dy * 0.0028, -0.85, 0.85);
    }
  });
  const up = e => {
    if (!state.dragging) return;
    state.dragging = false;
    if (state.moved < 8 && state.mode === 'explore' && !state.cam) {
      const i = pick(e.clientX, e.clientY);
      if (i >= 0) openCase(i);
    }
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', () => { state.dragging = false; });

  addEventListener('keydown', e => {
    if (state.mode === 'opening') cancelAuto();
    if (state.mode === 'story') {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'KeyK') { e.preventDefault(); toggleStoryPause(); }
      else if (e.code === 'Escape') endStory();
      else if (e.code === 'KeyM') toggleSound();
      return;
    }
    if (MOVE_KEYS.has(e.code)) {
      e.preventDefault();
      if (!e.repeat && state.tour && state.mode === 'explore') stopTour();
    }
    if (e.repeat) return;
    state.keys[e.code] = true;
    switch (e.code) {
      case 'KeyE': case 'Enter': case 'Space': interact(); break;
      case 'Escape': if (!$('gallery').classList.contains('hidden')) hideGallery(); else closeCard(); break;
      case 'KeyM': toggleSound(); break;
      case 'KeyT': startTour(); break;
      case 'KeyG': showGallery(); break;
      case 'KeyP': startStory(); break;
    }
  });
  addEventListener('keyup', e => { state.keys[e.code] = false; });
  addEventListener('blur', () => { state.keys = {}; });
  addEventListener('pointerdown', () => { if (state.mode === 'opening') cancelAuto(); unlockAudio(); }, true);
  addEventListener('keydown', unlockAudio, true);

  $('btnEnter').onclick = enter;
  $('btnTourOpen').onclick = () => { enter(); setTimeout(startTour, 2900); };
  $('btnStory').onclick = startStory;
  $('btnStoryHud').onclick = startStory;
  $('btnStoryReplay').onclick = startStory;
  $('btnStoryPause').onclick = toggleStoryPause;
  $('btnVoice').onclick = toggleVoice;
  $('btnVoiceSet').onclick = toggleVoiceSet;
  $('btnStorySkip').onclick = endStory;
  $('btnStoryExit').onclick = exitStory;
  $('btnTour').onclick = () => { if (state.tour) stopTour(); else startTour(); };
  $('btnGallery').onclick = () => { sfx.click(); showGallery(); };
  $('btnSound').onclick = toggleSound;
  $('btnCollect').onclick = () => collect();
  $('btnBack').onclick = () => closeCard();
  $('btnGalleryClose').onclick = hideGallery;
  $('btnRestart').onclick = resetAll;

  isTouch = matchMedia('(pointer: coarse)').matches;
  if (isTouch) {
    $('hint').textContent = '左下摇杆移动 · 拖动环顾 · 点击展柜查看';
    $('tipKeys').textContent = '左下摇杆移动 · 拖动环顾 · 点击展柜查看';
    const j = $('joystick'), k = $('knob'); j.classList.remove('hidden');
    let id = null, cx = 0, cy = 0;
    const move = e => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - cx, dy = e.clientY - cy; const len = Math.hypot(dx, dy), max = 42;
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      k.style.transform = `translate(${dx}px,${dy}px)`; joy.x = dx / max; joy.y = -dy / max;
    };
    j.addEventListener('pointerdown', e => {
      id = e.pointerId; try { j.setPointerCapture(id); } catch (_) { }
      const r = j.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(e);
    });
    j.addEventListener('pointermove', move);
    const end = e => { if (e.pointerId !== id) return; id = null; k.style.transform = ''; joy.x = 0; joy.y = 0; };
    j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end);
  }
}

// ---------- 主循环 ----------
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  state.storyFit = clamp(1.25 / camera.aspect, 1, 2.3);
  const scale = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  for (const m of WORLD.snowMats) m.uniforms.uScale.value = scale;
  WORLD.sparkleMat.uniforms.uScale.value = scale;
  if (burstMat) burstMat.uniforms.uScale.value = scale;
}
function updateWorld(dt) {
  const t = state.t;
  for (const m of WORLD.snowMats) { m.uniforms.uTime.value = t; m.uniforms.uCam.value.copy(camera.position); }
  WORLD.sparkleMat.uniforms.uTime.value = t;
  for (const c of CASES) {
    c.crystal.rotation.y += dt * (c.collected ? 0.25 : 0.6);
    c.crystal.rotation.x = 0.22 + Math.sin(t * 0.7 + c.i) * 0.08;
    c.crystal.position.y = 2.2 + Math.sin(t * 1.1 + c.i * 1.7) * 0.05;
    c.marker.rotation.y += dt * 1.4;
    c.marker.position.y = 3.75 + Math.sin(t * 2 + c.i) * 0.08;
  }
}
let lastNow = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - lastNow) / 1000 || 0.016); lastNow = now; state.t += dt;
  if (state.cam) updateCam(dt);
  else if (state.mode === 'opening' || state.mode === 'loading') updateOpening(state.t);
  else if (state.mode === 'explore') updateExplore(dt);
  else if (state.mode === 'story') updateStory(dt);
  updateCard(dt); updateFinaleCards(dt); updateHero(dt); updateWorld(dt); updateBurst(dt);
  if (galleryQueue.length) fillGallery();
  if (isTouch) $('joystick').classList.toggle('hidden', state.mode !== 'explore' && state.mode !== 'focus');
  for (const u of WORLD.updaters) u(state.t);
  renderer.render(scene, camera);
}

async function init() {
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('400 30px InstrumentSerif'), document.fonts.load('italic 400 30px InstrumentSerif'),
        document.fonts.load('400 20px JetBrainsMono'), document.fonts.load('700 20px JetBrainsMono')
      ]),
      new Promise(r => setTimeout(r, 2500))
    ]);
  } catch (_) { }
  GLOW = glowTexture();
  ENVMAP = buildEnv();
  buildSky(); buildLights(); buildGround(); buildHall(); buildWalls(); buildLanterns();
  buildPines(); buildSkyline(); buildSnowman(); buildSnow();
  buildCases(); buildHero(); buildBurst(); buildTray();
  bindInput(); resize(); addEventListener('resize', resize);
  setProgress();
  state.mode = 'opening';
  $('loading').classList.add('hidden');
  $('opening').classList.remove('hidden');
  startAuto();
  requestAnimationFrame(loop);
}

window.__snow = { state, story, STORY, VOICE, voice, CASES, camera, enter, openCase, collect, closeCard, startTour, stopTour, finale, resetAll, showGallery, hideGallery, syncFromCamera, startStory, endStory, exitStory, storyNext, toggleStoryPause, toggleVoice, toggleVoiceSet, cancelAuto };
init();
