# 今夜的雪花展览 ❄️

> 2026 年 12 月 6 日夜，北京下雪。雪落下来只有一次，落地就化。
> 所以我用 MiniMax M4，把今晚的雪花做成了 30 件收藏品，展办在祈年殿前。

这是一个**纯前端、单文件**的 3D 网页作品：北京雪夜的第一人称漫游 + 雪花标本馆 + 有声故事模式。

## 在线游玩

- 直接双击打开 `3d/雪花展览3D.html` 即可（离线可用，所有 three.js / 字体 / 配音都已内联）。
- 或访问 GitHub Pages（见仓库描述里的链接）。

## 玩法

| 模式 | 说明 |
| --- | --- |
| 播放故事 | 25 拍分镜自动运镜 + 打字机字幕 + 中英双语配音（女声 / 男声可切换），讲完 30 件标本的来历 |
| 自由漫游 | WASD 移动、拖动鼠标环顾、走近展柜按 E 或直接点击 |
| 自动导览 | 无人操作时按 T，镜头带你挨个看展 |
| 收藏 | 翻卡收藏 30 件标本，集齐触发终章：30 张卡升空 + 图鉴 |

## 30 件标本

每件都有名字、拉丁名、性格、形态 / 成雪温度 / 粒径、稀有度（常见 → 传世五档）：
蕨羽六出、六棱镜板、针芒、扇冠板、冠柱、霰粒、素枝星、羽枝星、密蕨、层台板、角棱板、窄扇板、阔扇板、星板、双层板、三瓣板、空心柱、冰柱、子弹晶、针簇、十二角星、放射枝、霜花、冻枝、偏心枝、冰丸、雪丸、单板柱、长针晶、双晶星。

雪晶几何全部由程序生成（`3d/src/03-crystals.js`）：22 种基元类型（枝晶、板晶、扇叶、柱晶、霰粒……）同时驱动 3D 网格与 2D 卡面绘制。

## 从源码构建

```bash
npm install        # 安装 three@0.160.0
npm run build      # 产出 3d/雪花展览3D.html（单文件，约 2.8 MB）
```

## 重新生成配音（可选）

仓库内的配音已内联进构建产物，无需重新生成。想换音色 / 语速时：

```bash
pip install --user sherpa-onnx numpy
# 下载模型 kokoro-multi-lang-v1_1（见 gen-voice.py 顶部注释，hf-mirror.com 可直连）
python3 3d/gen-voice.py            # 生成 voice/f（女声）与 voice/m（男声）
npm run build
```

默认女声 sid=10、男声 sid=100，语速 1.08，均可用环境变量调整（见 `gen-voice.py`）。

## 目录结构

```
snowflake-exhibition/
├── 3d/
│   ├── src/            # 源码（6 个模块 + HTML 模板）
│   ├── fonts/          # 字体（SIL OFL 1.1 许可）
│   ├── voice/          # 配音素材（f 女声 / m 男声，manifest.json 记录时长）
│   ├── build.mjs       # 构建脚本：内联 three / 字体 / 配音 → 单文件
│   ├── gen-voice.py    # 配音再生成（sherpa-onnx + Kokoro）
│   └── 雪花展览3D.html  # 构建产物，直接打开即玩
├── snowflake-exhibition.html  # 早期 2D 版本（同样是单文件）
└── package.json
```

## 技术要点

- three.js r160 前向渲染：祈年殿三重檐、红墙、灯笼、雪松、月光阴影、PMREM 环境反射冰晶
- 展柜静态部件按材质全局合并（30 个展柜只有石座 / 玻璃 / 棱线等几批 Mesh），卡面纹理懒创建
- 故事模式是一条分镜轨道：每拍含字幕、主角标本、镜头起止参数，换拍时相机位置 + 四元数平滑过渡
- 配音用 sherpa-onnx 本地合成，构建时转成 data URI 内联；每拍时长自动跟随配音时长
- 全部音效（脚步、收藏、终章）由 Web Audio 合成，无任何外部请求

## 许可

- 代码：[MIT](LICENSE)
- 字体 Instrument Serif / JetBrains Mono：SIL Open Font License 1.1
- three.js：MIT
- 配音由 Kokoro（Apache-2.0 权重）本地生成

A snow museum made with MiniMax M4, three.js, and one snowy night in Beijing.
