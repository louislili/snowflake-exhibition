// 构建：把 three.js、字体、脚本内联成单文件 HTML
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, 'src');
// three.js 默认从 npm 安装（package.json 锁定 0.160.0）；也可用参数指定别的构建文件
function findThree() {
  if (process.argv[2]) return process.argv[2];
  const candidates = [
    path.join(here, 'node_modules', 'three', 'build', 'three.min.js'),
    path.join(here, '..', 'node_modules', 'three', 'build', 'three.min.js')
  ];
  for (const p of candidates) if (fs.existsSync(p)) return p;
  throw new Error('找不到 three.min.js，请先在仓库根目录执行 npm install');
}
const threePath = findThree();
const fontDir = path.join(here, 'fonts');
const outFile = path.join(here, '雪花展览3D.html');

const b64 = f => fs.readFileSync(path.join(fontDir, f)).toString('base64');
let html = fs.readFileSync(path.join(src, 'index.template.html'), 'utf8');

const app = ['01-core.js', '02-world.js', '03-crystals.js', '04-cards.js', '05-cases.js', '06-game.js']
  .map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');

// 配音：voice/manifest.json 里每套音色（女声 f / 男声 m）每拍一个 m4a，内联成 data URI
const voiceDir = path.join(here, 'voice');
let voice = '{}';
const manFile = path.join(voiceDir, 'manifest.json');
if (fs.existsSync(manFile)) {
  const man = JSON.parse(fs.readFileSync(manFile, 'utf8'));
  const sets = man.sets || { f: { clips: man.clips || [] } };
  voice = JSON.stringify(Object.fromEntries(Object.entries(sets).map(([key, set]) => [key, set.clips.map(c => ({
    dur: c.dur,
    src: `data:${c.mime || 'audio/mp4'};base64,` + fs.readFileSync(path.join(voiceDir, c.file)).toString('base64')
  }))])));
}

html = html
  .replace('__FONT_ISR__', () => b64('InstrumentSerif-Regular.ttf'))
  .replace('__FONT_ISI__', () => b64('InstrumentSerif-Italic.ttf'))
  .replace('__FONT_JBM__', () => b64('JetBrainsMono-Regular.ttf'))
  .replace('__FONT_JBMB__', () => b64('JetBrainsMono-Bold.ttf'))
  .replace('/*__THREE__*/', () => fs.readFileSync(threePath, 'utf8'))
  .replace('/*__APP__*/', () => `(function(){\n'use strict';\nconst VOICE = ${voice};\n${app}\n})();`);

fs.writeFileSync(outFile, html);
console.log('built', outFile, (fs.statSync(outFile).size / 1024 / 1024).toFixed(2) + ' MB');
