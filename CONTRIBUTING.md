# Contributing to 小宝的数学村 (Xiaobao's Math Village)

感谢你关注并参与开源儿童数学兴趣启蒙项目！在提交代码或新玩法前，请务必先阅读根目录的 [AGENTS.md](./AGENTS.md)（儿童数学兴趣启蒙设计宪章）。

## 核心设计原则速览

1. **玩具优先于题目**：每个新玩法先是一个 4 岁孩子 3 秒就能点出声音与动画的有趣玩具，数学是玩耍的副产品。
2. **零惩罚与喜剧反馈**：严禁在儿童探索模式里加入扣币、刺耳错误蜂鸣或红字警告，请用可爱的角色反应替代。
3. **100% 本地与零追踪**：绝不引入第三方统计 SDK、广告或云端儿童数据收集。
4. **严格逻辑/视图解耦**：纯规则逻辑放 `src/core/`，玩具 UI 插件放 `src/toys/`。

## 如何贡献一个新数学玩具（Toy Plugin）

1. 在 `src/core/exploreEngine.ts` 中定义纯 TypeScript 的挑战数据结构、生成函数与校验函数（零 DOM 依赖）。
2. 在 `src/toys/` 下新建独立文件（例如 `src/toys/magicJuiceToy.ts`），实现 `ToyPlugin` 接口：
   - `mode`: 唯一玩法 ID
   - `getOpeningSpeech(challenge)`: 开场语音
   - `mount(challenge, ctx)`: 渲染交互 UI，并使用 `ctx.scalePop(step)` 播放递增音阶、`ctx.boing()` 播放喜剧反馈、`ctx.finishSuccess(msg)` 庆祝完成。
3. 在 `src/toys/index.ts` 的 `TOY_REGISTRY` 中注册新玩具。
4. 在 `src/__tests__/` 中为纯逻辑补充 Vitest 单元测试。

## 如何贡献新语言翻译（i18n）

1. 在 `src/i18n/messages.ts` 中扩展 `Locale` 类型与 `MESSAGES` 字典。
2. 在 `src/audio/speech.ts` 中补充对应语言的 Web Speech API 语音优选逻辑。

## 本地开发与提交前检查

```bash
npm install
npm run dev      # 本地预览
npm test         # 运行全部 Vitest 单元测试
npm run build    # 运行 tsc --noEmit 严格类型检查 + Vite PWA 生产构建
```

PR 合并前必须保证 GitHub Actions CI（`npm test` 与 `npm run build`）全部通过。
