# 小宝的数学村 (Xiaobao's Math Village)

[![CI](https://github.com/Zhuzhenghao/xiaobao-math-village/actions/workflows/ci.yml/badge.svg)](https://github.com/Zhuzhenghao/xiaobao-math-village/actions/workflows/ci.yml)
[![Deploy Pages](https://github.com/Zhuzhenghao/xiaobao-math-village/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/Zhuzhenghao/xiaobao-math-village/actions/workflows/deploy-pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-4fae4c)](https://zhuzhenghao.github.io/xiaobao-math-village/)

> 🎮 **在线直接玩（支持手机 / iPad 添加到主屏幕离线畅玩）**：https://zhuzhenghao.github.io/xiaobao-math-village/

面向 **4 岁+ 学龄前儿童** 的开源数学兴趣启蒙互动游戏，基于 **Vite + TypeScript + PixiJS 8 + WebAudio + PWA** 构建。

核心理念不是“披着游戏皮的口算刷题”，而是遵循 **玩具优先（Toy-First）、零惩罚喜剧反馈、五格阵感数、音阶同构** 的儿童启蒙设计宪章（详见 [AGENTS.md](./AGENTS.md)），让孩子在玩耍与角色故事中自然爱上数字。

## 核心特色

1. **4 岁友好默认体验与年龄档位** (`src/core/mathEngine.ts`)
   - 默认开启 **4 岁启蒙档**：5 以内数字、零惩罚温柔模式、经济数值同步缩放（机器人 3 币、收获 5 苹果），避免过早引入抽象连加减造成挫败。
   - 家长中心支持一键切换 **4岁启蒙 / 5岁进阶 / 6岁幼小衔接**，以及中/英文界面与语音切换 (`src/i18n/`)。
2. **动手探索板（替代传统口算弹窗）** (`src/ui/QuestionModal.ts`)
   - **零剧透角标**：图标初始不预印答案数字，点一个才点亮并按实际点击顺序递增报数。
   - **五格阵（Five-frame）色块分组**：培养 4 岁一目了然（Subitizing）与合并感。
   - **亲手划掉减法**：减法题让孩子亲手点图标划掉，再数剩下的数量，配合 C 大调递增音阶（`SoundEngine.scalePop`）。
3. **插件化非算式数学玩具** (`src/toys/`)
   - **🐻🐰 小熊小兔分苹果派对**（`numberBondToy.ts`）：在两只带实时表情与搞笑台词的小动物之间分苹果，自然体验数的分合。
   - **🧺 装满小篮子**（`countPickToy.ts`）：按目标数量往五格阵篮子里装小鱼/棉花/稻子，支持拿出来玩，体会多退少补。
   - **🪙 硬币排排队**（`compareToy.ts`）：上下一一对应排列硬币，把集市“硬币不够”转化为直观的数量比较探索。
   - **🏠 可玩的秘密基地**：买回来的牛奶能咕咚喝、面包能咔哧吃、小皮球能按音阶拍着数数、随时放小烟花。
4. **100% 本地运行 · 零追踪 · 离线 PWA**
   - 零广告、零第三方统计、零儿童数据上传，支持平板/手机“添加到主屏幕”离线畅玩。

## 快速运行

```bash
npm install
npm run dev      # 启动本地开发服务（支持同 Wi-Fi 平板/手机访问）
npm test         # 运行全部 Vitest 单元测试
npm run build    # TypeScript 严格检查 + Vite PWA 生产构建
```

## 目录结构

```text
├── AGENTS.md                 # 儿童数学兴趣启蒙设计宪章 & 开源工程规范
├── CONTRIBUTING.md           # 开源贡献指南（含新增 Toy 插件与 i18n 教程）
├── LICENSE                   # MIT 开源协议
├── .github/workflows/ci.yml  # GitHub Actions CI（测试 + 类型检查 + 构建）
├── src/
│   ├── main.ts               # 应用主装配与路由编排
│   ├── core/                 # 纯 TS 核心逻辑（零 DOM 依赖）：数学、探索、自适应、存档
│   ├── i18n/                 # 多语言词典与本地化接口（zh-CN / en-US）
│   ├── toys/                 # 插件化非算式数学玩具（ToyPlugin 注册制）
│   ├── audio/                # WebAudio 五声音阶 BGM、递增音阶 SFX 与语音管理
│   ├── engine/               # PixiJS 8 60fps 舞台、粒子系统与手绘矢量场景
│   ├── ui/                   # HUD、场景覆盖层、动手探索板、家长看板
│   └── __tests__/            # Vitest 单元测试
```

## 开源协议与素材合规

- **代码与合成素材**：所有源代码、原创 SVG 图标（`src/ui/icons.ts`）、PixiJS 矢量场景（`src/engine/`）及 WebAudio 实时合成音乐/音效（`src/audio/`）均基于 [MIT License](./LICENSE) 开源。
- **角色插画**：`public/assets/xiaobao.png` 与 `public/assets/xiaobao-avatar.png` 为项目原创角色素材；引擎同时内置了纯矢量回退绘制（`artFactory.ts`），支持完全零位图部署。
- **质量门禁**：本项目启用 Biome 代码规范、Vitest 领域单测 + jsdom 玩具交互测试及 GitHub Actions 自动验证（`npm run lint && npm test && npm run build`）。
- **Windows 快速启动**：可直接运行 `scripts/play-windows.bat`。

欢迎家长、教育者与开发者一起贡献更多有趣的儿童数学玩具！
