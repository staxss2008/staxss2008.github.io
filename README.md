# STAXSS · 个人主页

手写的个人站点：深空底 + 霓虹网格，粒子场、可交互终端、命令面板、滚动入场和高亮卡片。没有框架，没有构建步骤，`index.html` 双击就能看。

## 目录

```
index.html          页面结构
assets/style.css    全部样式（含响应式与 prefers-reduced-motion）
assets/app.js       交互：粒子场 / 终端 / 命令面板 / 彩蛋
```

## 本地预览

直接双击 `index.html`，或在这个目录里起个静态服务：

```powershell
python -m http.server 8080
```

然后访问 http://localhost:8080

## 交互一览

- 首屏终端：`help` / `whoami` / `skills` / `projects` / `contact` / `goto work` / `date` / `matrix` / `clear`，↑↓ 翻历史
- `Ctrl/⌘ + K`：命令面板，直接跳区块
- `↑↑↓↓←→←→BA`：数据流彩蛋
- 卡片：跟随鼠标的光斑 + 轻微倾斜

## 部署

推到 `main` 分支后在仓库 Settings → Pages 里选 `Deploy from a branch`、`main` / `root` 即可，访问 `https://staxss2008.github.io`。

## 版权

页面里的文字和代码是自己写的；字体使用系统自带字体，未引入外部资源。