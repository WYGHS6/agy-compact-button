# agy-compact-button

Antigravity 输入框底栏**一键上下文压缩**扩展（独立插件版，零依赖汉化补丁，同时兼容 `chuanban-antigravity-theme-patch` 的 `user/` 挂载）。

## 功能特性

- **底栏一键触发与状态联动**：在输入框底栏右侧挂载带圆环描边的 `压缩` 按钮（悬停提示 `（压缩上下文）`）；当当前会话最后一轮刚压缩完且尚未发出新对话时，按钮自动显示带绿点与淡绿环的 `已压缩` 状态（切会话自动跟随）。
- **自动转换并提交 `/compact`**：自动写入 `/compact`、选中斜杠补全胶囊（兼容 `slashCommand:compact` 与旧版属性）并触发发送，无需手动补选和二次回车。
- **整轮隐藏 + 原位极简分割线**：自动隐藏纯 `/compact` 触发的用户气泡及其空响应/操作栏占位（`v2.0.1` 起：若压缩中途偶发服务端瞬时报错并自动重试恢复，仍可正常整轮折叠并在分割线悬停标注重试次数），并在原位替换为居中极简分割线胶囊（`上下文已压缩 · 时间`），兼顾整洁与可追溯性。
- **运行态生命周期提示**：
  - 点击按钮或手动输入 `/compact` 提交后，顶部弹出状态浮窗 `正在压缩上下文…`。
  - 实时追踪生成态按钮（`[data-testid="input-cancel-button"]`）与上下文指标变化（兼容原生上下文圆环 `aria-label` 与 `theme-patch v6.3.9` 新指标格式），避免压缩未完误报超时。
  - 若期间 `Ctx` 下降明显则直接提示压缩前后百分比；若 `Ctx` 需下轮对话刷新，则在运行完成后提示 `上下文压缩已完成（Ctx 指标将在下轮对话刷新）`。
- **独立免汉化 & 热重载安全**：自带 CDP 自动注入守护（零第三方 npm 依赖），独立运行不依赖其它插件；与 `agy-paste-card`、`agy-selection-translate` 完全隔离无冲突。

## 安装方式

### 方式一：作为独立 Antigravity 插件安装（零依赖汉化补丁）

1. 确保 Antigravity 启动时带有调试端口参数（如 `--remote-debugging-port=9222` 或已生成 `DevToolsActivePort`）。
2. 下载本仓库或 Release 中的 `AGY一键压缩插件_v2.0.1.zip` 并解压到 Antigravity 插件目录：
   - Windows 默认路径：`%USERPROFILE%\.gemini\config\plugins\agy-compact-button\`
   - 目录内需包含 `plugin.json`、`mcp_config.json`、`assets/`、`server/`、`custom.js`、`custom.css`。
3. 在 Antigravity 插件管理中启用 `agy-compact-button`（或重启 Antigravity），MCP 守护进程会自动每 2 秒检查并注入脚本与样式。

### 方式二：已有 `theme-patch` 用户直接挂载

若本机已安装 [chuanban-antigravity-theme-patch](https://github.com/Anarcadia/chuanban-antigravity-theme-patch)，也可直接将根目录的 `custom.js` 与 `custom.css` 放入 `theme-patch/user/` 目录（已启用其它 `user/` 脚本时直接合并追加即可）。

## 说明

- **适用版本**：Antigravity `2.36 ~ 2.39`（已在 `2.39.0` 与 `theme-patch v6.3.9` 实测通过）。
- 本插件仅作前端 UI 挂载与指令触发，不修改 Antigravity 核心二进制文件。

## License

MIT
